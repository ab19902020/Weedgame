# hands2.py : paints and bakes the skin, weights the hand to its joints, sews the jacket sleeve, writes OUT.glb (both arms)
#   ../zed/venv/bin/python hands2.py OLD_fparms.glb CAL.glb OUT.glb
import sys,json,struct,io
from hcom import *
from scipy import ndimage as ndi
from PIL import Image
sys.path.insert(0,'.');from gl import load,mat
OLD,CAL,OUT=sys.argv[1:4];SC=.86;TS=1024;rng=np.random.default_rng(7)
# ------------------------------------------------ noise
def lat(seed):
    r=np.random.default_rng(seed);G=r.random((32,32,32)).astype(np.float32)
    def f(X):
        i=np.floor(X).astype(int);t=X-i;t=t*t*(3-2*t);i%=32;j=(i+1)%32;o=0
        for a in(0,1):
            for b in(0,1):
                for c in(0,1):o=o+np.where(a,t[...,0],1-t[...,0])*np.where(b,t[...,1],1-t[...,1])*np.where(c,t[...,2],1-t[...,2])*G[(j if a else i)[...,0],(j if b else i)[...,1],(j if c else i)[...,2]]
        return o*2-1
    return f
N1,N2,N3=lat(1),lat(2),lat(3)
def fbm(X,f=N1,o=4):
    s=0;a=1;n=0
    for k in range(o):s=s+a*f(X*2**k+k*7.3);n+=a;a*=.5
    return s/n
# ------------------------------------------------ raster in texture space
def raster(U,T,S):
    tri=np.full((S,S),-1,int);B=np.zeros((S,S,3),np.float32);uv=U*S;uv=np.stack([uv[...,0],S-uv[...,1]],-1)-.5
    for k,(a,b,c) in enumerate(uv):
        x0,y0=np.floor(np.minimum(np.minimum(a,b),c)).astype(int);x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int);x0=max(x0,0);y0=max(y0,0);x1=min(x1,S-1);y1=min(y1,S-1)
        d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(d)<1e-12 or x1<x0 or y1<y0:continue
        X=np.arange(x0,x1+1)[None]-a[0];Y=np.arange(y0,y1+1)[:,None]-a[1];v=(X*(c[1]-a[1])-Y*(c[0]-a[0]))/d;w=(Y*(b[0]-a[0])-X*(b[1]-a[1]))/d;u=1-v-w;m=(u>=-.02)&(v>=-.02)&(w>=-.02)
        if m.any():s=(slice(y0,y1+1),slice(x0,x1+1));tri[s][m]=k;B[s][m]=np.stack([u,v,w],-1)[m]
    return tri,B
def fill(I,m):
    i=ndi.distance_transform_edt(~m,return_distances=False,return_indices=True);return I[i[0],i[1]]
def grads(P,U,T,N):   # surface gradients of u and v on each triangle
    a,b,c=P[T[:,0]],P[T[:,1]],P[T[:,2]];e1,e2=b-a,c-a;d1,d2=U[:,1]-U[:,0],U[:,2]-U[:,0];n=np.cross(e1,e2);A=(n*n).sum(1,keepdims=True);g1,g2=np.cross(e2,n)/A,np.cross(n,e1)/A
    return g1*d1[:,:1]+g2*d2[:,:1],g1*d1[:,1:]+g2*d2[:,1:]
def tangent(nh,nl,gu,gv):    # the normal nh in the frame three.js derives (glTF convention)
    pu=gu-nl*(gu*nl).sum(-1,keepdims=True);pv=gv-nl*(gv*nl).sum(-1,keepdims=True);s=np.maximum(np.linalg.norm(pu,axis=-1),np.linalg.norm(pv,axis=-1))[...,None];M=np.stack([pu/s,pv/s,nl],-1);return nrm(np.linalg.solve(M,nh[...,None])[...,0])
# ------------------------------------------------ the skin
P,Q,N=D['l3P'],D['l3Q'],nrm(D['l3N']);cv=np.load('cav.npz');c1,c8=cv['c1'],cv['c8'];E3,W3,A3=edges(Q,len(P));T3=tris(Q);U3=np.r_[D['l3U'][:,[0,1,2]],D['l3U'][:,[0,2,3]]]
FV=np.full(len(P),PALM);np.maximum.at(FV,Q.ravel(),0);[FV.__setitem__(Q[D['l3F']==f].ravel(),f) for f in np.unique(D['l3F'])]
far=np.minimum.reduce([np.linalg.norm(P-(JT[k][2]*.4+JT[k][3]*.6),axis=1) for k in JT]);rg=np.abs(c1-W3@c1);rg=np.where(far>.018,rg,0)
for _ in range(4):rg=W3@rg
hot=rg>55;print('folded',hot.sum(),P[hot].mean(0).round(4) if hot.any() else '');calm=hot.astype(float)
for _ in range(14):calm=np.maximum(W3@calm,calm*.999)
calm=ss(.02,.35,calm);Ps,Ns=P.copy(),N.copy()
for _ in range(60):Ps=W3@Ps;Ns=nrm(W3@Ns)
N=nrm(N+(Ns-N)*calm[:,None]);c1=c1*(1-calm);c8=c8*(1-.7*calm);NBASE=N
pf=ss(-.30,.42,N@PN)                                                    # palm side
for _ in range(6):pf=W3@pf
nail=np.zeros(len(P));lun=np.zeros(len(P));edge=np.zeros(len(P));alongN=np.zeros(len(P))
for nm,j in JT.items():
    d=nrm(j[3]-j[2]);thumb=nm=='Thumb'
    near=np.linalg.norm(P-(j[2]*.38+j[3]*.62),axis=1)<.02;up=None
    # the nail's centre: the flattest calm spot on the back, ringed by creases: try seeds, keep the flood that stays small
    best=None;spot=j[2]*.35+j[3]*.65
    for lim,grow in((26,1),(16,1),(10,1),(6,1),(26,2),(14,2),(8,2),(5,3)):
        bad=((c1>lim)&near).astype(float)
        for _ in range(grow):bad=((A3@bad)>.5)|(bad>0);bad=bad.astype(float)
        cand=np.nonzero(near&(N@d<.6)&(N@d>-.55)&(bad<.5)&(((P-j[2])@d)>.2*np.linalg.norm(j[3]-j[2])))[0];n,l=sp.csgraph.connected_components(A3[cand][:,cand]);sizes=np.bincount(l)
        for k in np.argsort(-sizes)[:8]:
            q=cand[l==k]
            if len(q)<40:continue
            cen=P[q].mean(0);nn=nrm(N[q].mean(0));e_=np.cross(d,nn);ext=np.ptp((P[q]-cen)@d)*1e3;wid=np.ptp((P[q]-cen)@e_)*1e3;sc=np.linalg.norm(N[q].mean(0))
            if ext<19 and ext>5 and wid>4.5 and sc>.80 and nn@PN<.45 and np.linalg.norm(cen-spot)<.016 and (best is None or sc>best[4]):best=(len(q),q,cen,nn,sc,grow)
        if best:break
    if best is None:print('no nail on',nm,sizes[np.argsort(-sizes)[:6]]);continue
    q=best[1];m=np.zeros(len(P));m[q]=1;
    for _ in range(best[5]):m=(((A3@m)>0)|(m>0)).astype(float)
    q=np.nonzero(m)[0];t=(P-best[2])@d;L=np.percentile(np.abs(t[q]),97);print(nm,'nail',len(q),'long',round(2*L*1e3,1),'mm wide',round(2e3*np.percentile(np.abs((P[q]-best[2])@np.cross(d,best[3])),97),1))
    nail=np.maximum(nail,m);lun[q]=ss(-.45*L,-.85*L,t[q]);edge[q]=ss(.66*L,.90*L,t[q])
nail=W3@(W3@nail);nail=ss(.25,.7,nail)
# Cal's own skin
d0,b0,ac0=load(CAL);pr=d0['meshes'][0]['primitives'][0];jn=[d0['nodes'][j]['name'] for j in d0['skins'][0]['joints']];hd=[i for i,n in enumerate(jn) if n in('L_Hand','R_Hand')];ju=ac0(pr['attributes']['JOINTS_0']);wu=ac0(pr['attributes']['WEIGHTS_0']);uv=ac0(pr['attributes']['TEXCOORD_0'])
bi=lambda im:Image.open(io.BytesIO(b0[d0['bufferViews'][im['bufferView']].get('byteOffset',0):][:d0['bufferViews'][im['bufferView']]['byteLength']])).convert('RGB')
im=np.asarray(bi(d0['images'][0])).astype(float)/255;k=(np.isin(ju,hd)*wu).sum(1)>.8;px=im[(uv[k,1]*im.shape[0]).astype(int)%im.shape[0],(uv[k,0]*im.shape[1]).astype(int)%im.shape[1]];M=np.median(px,0);print('hand skin',(M*255).round())
M=M*np.array([.98,.985,1.0]);X=P*1000                                         # millimetres
C=np.repeat(M[None],len(P),0);mul=lambda c,w:C.__imul__(1+(np.array(c)-1)*np.clip(w,0,1)[:,None])
mul((1.13,1.05,1.04),pf)
for nm,j in JT.items():
    d=nrm(j[3]-j[2]);r=lambda c,s:np.exp(-((P-c)**2).sum(1)/s**2)
    if nm!='Thumb':mul((1.04,.87,.85),.8*r(j[0]-PN*.011,.011)*(1-pf))
    mul((1.03,.84,.82),.95*r(j[1]-PN*.007*(nm!='Thumb'),.0095)*(1-.6*pf));mul((1.03,.88,.86),.7*r(j[2],.0085)*(1-.5*pf));mul((1.05,.86,.84),.85*ss(-.012,.0,(P-j[3])@d)*(np.linalg.norm(P-j[3],axis=1)<.016))
n1=fbm(X/14,N1);n2=fbm(X/3.2,N2,3);n3=fbm(X/1.1+9,N3,2);C*=(1+.055*n1+.035*n2+.02*n3)[:,None];mul((1.05,.93,.92),ss(.1,.5,fbm(X/9+40,N2))*.7)
mul((.90,.78,.74),ss(.0001,.0008,c8)*.55);mul((.74,.56,.52),ss(25,190,c1)*(1-nail)*.9)
fw=nrm(np.mean([JT[k][0] for k in NAMES[:4]],0)-WR);ac=nrm(np.cross(fw,PN));a,b=(P-WR)@fw,(P-WR)@ac;dor=(1-pf)*ss(-.03,.0,a)*ss(.088,.066,a)*np.isin(FV,[PALM,FORE])
# veins on the back of the hand
vx=np.c_[b*1000/11+.55*fbm(X/26,N1)+a*1000/70,a*1000/62,0*a+3.3];vn=N3(vx);vein=np.exp(-(vn/.085)**2)*dor*ss(-.2,.3,fbm(X/30+5,N2)+.25)
mul((.94,.965,1.0),vein*.7);frk=ss(.62,.80,fbm(X/2.6+21,N1,2))*(1-pf)*(1-nail);mul((.90,.80,.75),frk*.35)
nc=np.array([1.10,.99,1.0])*M*1.03+.05;nc=np.where(lun[:,None]>0,nc+(np.array([.93,.80,.76])-nc)*(lun*.5)[:,None],nc);nc=nc+(np.array([.90,.83,.76])-nc)*(edge*.8)[:,None];C=C+(nc-C)*(nail*.85)[:,None]
# fine relief added to the sculpt (millimetres of height)
wr=np.zeros(len(P))
for nm,j in JT.items():
    for q,(s,amp) in {1:(.0085,.15),2:(.0055,.09)}.items():
        d=nrm(nrm(j[q]-j[q-1])+nrm(j[q+1]-j[q]));t=((P-j[q])@d)*1000;g=np.exp(-(((P-j[q])@d)/s)**2)*(np.linalg.norm(P-j[q],axis=1)<.017)*(1-pf);w=N2(np.c_[t*.95+.8*fbm(X/7,N1),X[:,0]/9,X[:,1]/9+q]);wr-=g*amp*np.exp(-(w/.22)**2)
H=vein*.22+wr+.022*n3*(1-nail)-.018*np.exp(-(N1(X/1.7+3)/.16)**2)*(1-nail)*(1-.3*pf)
mul((.93,.87,.85),ss(.05,.18,-wr))
rough=.50+.07*pf+.05*n2+.03*n3-.05*vein;rough=rough+(.27-rough)*nail;ao=1-.35*ss(.0001,.0007,c8)-.25*ss(30,200,c1)*(1-nail)
# height into the normals
def bump(P,N,T,H):   # normals after moving by H (metres) along N
    a,b,c=P[T[:,0]],P[T[:,1]],P[T[:,2]];R=P+N*H[:,None];n=np.cross(R[T[:,1]]-R[T[:,0]],R[T[:,2]]-R[T[:,0]]);o=np.zeros_like(P);[np.add.at(o,T[:,k],n) for k in range(3)];return nrm(o)
NB0=bump(P,N,T3,H*.001);NB1=bump(P,N,T3,H*0);NB=nrm(N+(NB0-NB1)+(NB1-N)*(1-calm)[:,None]*.0)
# bake
tri,B=raster(U3,T3,TS);m=tri>=0;ix=T3[tri[m]];bw=B[m];at=lambda F:(F[ix]*(bw[...,None] if F.ndim>1 else bw)).sum(1)
P1,Q1,NN1=D['l1P'],D['l1Q'],nrm(D['l1N']);T1=tris(Q1);U1=np.r_[D['l1U'][:,[0,1,2]],D['l1U'][:,[0,2,3]]];t1,B1=raster(U1,T1,TS);t1=fill(t1,t1>=0);B1=fill(B1,B1.sum(-1)>0);gu,gv=grads(P1,U1,T1,NN1);nl=nrm((NN1[T1[t1[m]]]*B1[m][...,None]).sum(1))
nt=tangent(nrm(at(NB)),nl,gu[t1[m]],gv[t1[m]]);print('skin normal z',np.percentile(nt[:,2],[1,50]).round(3))
def img(vals,ch=3):
    I=np.zeros((TS,TS,ch));I[m]=np.clip(vals,0,1);return Image.fromarray((fill(I,m)*255+.5).astype(np.uint8))
SA=img(at(C));SN=img(nt*.5+.5);SO=img(np.c_[at(ao),at(rough),0*at(rough)])
SA.save('sk_c.png');SN.save('sk_n.png')
# ------------------------------------------------ into the rig's space: the new wrist and knuckles on the old ones
d,bn,acc=load(OLD);ND=d['nodes'];par={c:i for i,n in enumerate(ND) for c in n.get('children',[])};idx={n.get('name'):i for i,n in enumerate(ND)}
def world(i):
    m_=mat(ND[i])
    while i in par:i=par[i];m_=mat(ND[i])@m_
    return m_
OW={n:world(i) for n,i in idx.items() if n};op=lambda n:OW[n][:3,3]
sw=lambda v:np.stack([v[...,0],v[...,2],-v[...,1]],-1)
def frame(w,k):F=nrm(k.mean(0)-w);X=k[0]-k[3];X=nrm(X-F*(X@F));return np.stack([F,X,np.cross(F,X)],1)
KN=np.array([sw(JT[n][0]) for n in('Index','Mid','Ring','Pinky')]);KO=np.array([op('L_'+n+'1') for n in('Index','Mid','Ring','Pinky')]);Rt=frame(op('L_Hand'),KO)@frame(sw(WR),KN).T
to=lambda p:(sw(p)-sw(WR))/SC@Rt.T+op('L_Hand')
HP=to(P1);HN=sw(NN1)@Rt.T;J={k:to(v) for k,v in JT.items()}
# straighten the wrist's stub along the forearm bone
fo=nrm(op('L_ForearmRoll')-op('L_Hand'));wk=np.isin(np.arange(len(P1)),Q1[D['l1F']==FORE]);far=HP[wk];s=(far-op('L_Hand'))@fo;now=nrm(far[s>np.percentile(s,80)].mean(0)-op('L_Hand'));axr=np.cross(now,fo);an=np.arcsin(min(1,np.linalg.norm(axr)));axr=nrm(axr);print('stub turned',round(np.degrees(an),1))
def rot(v,ax,a):a=np.asarray(a)[...,None];return v*np.cos(a)+np.cross(ax,v)*np.sin(a)+ax*(v@ax)[...,None]*(1-np.cos(a))
s=(HP-op('L_Hand'))@now;tt=an*ss(-.004,.045,s);HP=op('L_Hand')+rot(HP-op('L_Hand'),axr,tt);HN=rot(HN,axr,tt)
# ------------------------------------------------ joints and weights
JO=['L_Hand','L_ForearmRoll','L_Forearm','L_Upperarm'];BN=list(JO)
for n in NAMES:BN+=[f'L_{n}{k}' for k in(1,2,3)]+[f'L_{n}{k}h' for k in(1,2,3)]
bi_={n:i for i,n in enumerate(BN)};n1=len(HP);Wt=np.zeros((n1,len(BN)));F1=np.full(n1,PALM);[F1.__setitem__(Q1[D['l1F']==f].ravel(),f) for f in np.unique(D['l1F'])]
E1,W1,A1=edges(Q1,n1);own=np.zeros((n1,5));mm=.001/SC
ds=np.stack([np.minimum.reduce([seg(HP,j[k],j[k+1])[0] for k in range(3)]) for j in J.values()],1)
for i,c in enumerate(CH):own[np.isin(F1,c),i]=1
soft=(1/np.maximum(ds[:,:4],1e-4))**5;soft/=soft.sum(1,keepdims=True)
pal=np.isin(F1,[PALM,FORE]);own[pal,:4]=soft[pal]
for _ in range(5):o=W1@own;own=np.where((pal|(W1@pal.astype(float)>.05))[:,None],o,own)
own[:,:4]/=np.maximum(own.sum(1,keepdims=True),1e-9);own[:,4]/=np.maximum(own.sum(1),1e-9)*0+1
def spline(t):return (1-t)**2,2*t*(1-t),t*t
Wh=np.ones(n1);left=np.ones(n1)
for i,(nm,j) in sorted(enumerate(J.items()),key=lambda x:x[1][0]!='Thumb'):
    b=[nrm(j[1]-j[0]),nrm(j[2]-j[1]),nrm(j[3]-j[2])];hf=nrm(np.mean(KO,0)-op('L_Hand'));w=own[:,i].copy()
    if nm=='Thumb':
        dd,t=seg(HP,j[0],j[1]);import scipy.sparse.linalg as sl
        one=np.isin(F1,CH[4][1:])|(dd<.0125/SC)&(t>.35);zero=np.isin(F1,np.concatenate(CH[:4]))|np.isin(F1,[FORE])|(dd>.036/SC)&~np.isin(F1,CH[4])|(t<-.25);one&=~zero
        Lp=sp.eye(n1)-W1;Bi=(Lp.T@Lp).tocsr();fr=np.nonzero(~(one|zero))[0];fx=np.nonzero(one|zero)[0];t1_=one.astype(float);t1_[fr]=sl.spsolve(Bi[fr][:,fr].tocsc(),-Bi[fr][:,fx]@t1_[fx]);t1_=np.clip(t1_,0,1);w=np.ones(n1)
        T=[t1_]
        for k in(1,2):
            pl=nrm(b[k-1]+b[k]);x=(HP-j[k])@pl;ww=(9 if k==1 else 7)*mm;T.append(ss(-ww,ww,x)*(dd*0+1)*ss(.02,.3,t1_))
    else:
        pl=nrm(hf+b[0]*1.2);T=[ss(-13*mm,13*mm,(HP-j[0])@pl-1.5*mm)]
        for k in(1,2):pl=nrm(b[k-1]+b[k]);ww=(7.5 if k==1 else 6)*mm;T.append(ss(-ww,ww,(HP-j[k])@pl))
    rest=w*left
    A_=[spline(t) for t in T];p0,p1,p2=A_[0];q0,q1,q2=A_[1];r0,r1,r2=A_[2]
    if nm=='Thumb':left=p0.copy()
    Wh-=rest*(1-p0);Wt[:,bi_[f'L_{nm}1h']]+=rest*p1
    Wt[:,bi_[f'L_{nm}1']]+=rest*p2*q0;Wt[:,bi_[f'L_{nm}2h']]+=rest*p2*q1;Wt[:,bi_[f'L_{nm}2']]+=rest*p2*q2*r0;Wt[:,bi_[f'L_{nm}3h']]+=rest*p2*q2*r1;Wt[:,bi_[f'L_{nm}3']]+=rest*p2*q2*r2
hcf=lambda m:.42*ss(46,0,m)
s=(HP-op('L_Hand'))@fo;sm_=s/mm+6;tw=ss(-17,1,sm_)*(1-hcf(sm_));sh=1-.30*ss(-1,20,sm_);ax_=op('L_Hand')+fo*s[:,None];HP=ax_+(HP-ax_)*sh[:,None];Wt[:,0]=np.maximum(Wh,0)*(1-tw);Wt[:,1]+=np.maximum(Wh,0)*tw;Wt=np.maximum(Wt,0);Wt/=Wt.sum(1,keepdims=True)
for i,(nm,j) in enumerate(J.items()):
    k=np.isin(F1,CH[i][1:] if nm!='Thumb' else CH[i][1:]);r=[]
    for q in range(3):
        dd,t=seg(HP,j[q],j[q+1]);m_=np.isin(F1,CH[i])&(t>.25)&(t<.85);r.append(round(float(np.median(dd[m_]))*SC*1e3,1) if m_.sum()>4 else None)
    print(nm,'radius mm',r,'bones',(np.linalg.norm(np.diff(j,axis=0),axis=1)*SC*1e3).round(1))
# ------------------------------------------------ the sleeve: bomber jacket, ribbed cuff, white piping
S0,E0,W0=op('L_Upperarm'),op('L_Forearm'),op('L_Hand');NU,NV=48,72;TU,TV=1024,1024
up=nrm(E0-S0);fv=nrm(E0-W0);Lf=np.linalg.norm(E0-W0);Lu=np.linalg.norm(E0-S0);tot=Lf+Lu*1.38
import hashlib,os,pickle
src_=open('sleeve_part.py').read();hk='sl_'+hashlib.md5(src_.encode()).hexdigest()[:10]+'.pkl'
if os.path.exists(hk):globals().update(pickle.load(open(hk,'rb')))
else:G_=globals();exec(compile(src_,'sleeve_part.py','exec'),G_);pickle.dump({k:G_[k] for k in('CA','CN','CO','SP','SNr','SU','ST','NV','NU','s_','sv')},open(hk,'wb'))
sx=s_.reshape(-1);SW=np.zeros((len(SP),len(BN)));te=ss(Lf-.055,Lf+.055,sx);ro_=ss(.92*Lf,.12*Lf,sx);hd_=hcf(sx/mm);SW[:,3]=te;SW[:,2]=(1-te)*(1-ro_);SW[:,1]=(1-te)*ro_*(1-hd_);SW[:,0]=(1-te)*ro_*hd_
# ------------------------------------------------ skin mesh with its texture seams
key=np.c_[Q1.ravel(),np.round(D['l1U'].reshape(-1,2)*1e5).astype(int)];_,ii,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);vi=Q1.ravel()[ii];uvs=D['l1U'].reshape(-1,2)[ii];HQ=inv.reshape(-1,4);HQ=HQ[(((HP[vi][HQ]-op('L_Hand'))@fo)  .max(1)<.040)];HT=tris(HQ);hp_,hn_,hw=HP[vi],HN[vi],Wt[vi]
fn=np.cross(hp_[HT[:,1]]-hp_[HT[:,0]],hp_[HT[:,2]]-hp_[HT[:,0]]);HT=HT if (fn*hn_[HT[:,0]]).sum(1).mean()>0 else HT[:,::-1]
hn_=nrm(hn_)
# ------------------------------------------------ write the file: the old skeleton, its fingers moved to the new joints, half-turn joints added
nodes=[{k:v for k,v in n.items() if k not in('mesh','skin')} for n in ND];mx=lambda p:p*np.array([-1,1,1]);newW=dict(OW)
def setpos(name,p):
    i=idx[name];pw=newW[ND[par[i]]['name']];M_=mat(ND[i]);t=(np.linalg.inv(pw)@np.append(p,1))[:3];nodes[i]['translation']=[float(x) for x in t]
    if 'matrix' in nodes[i]:raise SystemExit('matrix node')
    M_[:3,3]=t;newW[name]=pw@M_
for sd,fx in(('L',lambda p:p),('R',mx)):
    for nm,j in J.items():
        for k in range(4):setpos(f'{sd}_{nm}{k+1}',fx(j[k]))
        for k in(1,2,3):
            nodes.append({'name':f'{sd}_{nm}{k}h',**{q:nodes[idx[f'{sd}_{nm}{k}']][q] for q in('translation','rotation') if q in nodes[idx[f'{sd}_{nm}{k}']]}});p=par[idx[f'{sd}_{nm}{k}']];nodes[p]=dict(nodes[p]);nodes[p]['children']=list(nodes[p].get('children',[]))+[len(nodes)-1];newW[f'{sd}_{nm}{k}h']=newW[f'{sd}_{nm}{k}'];idx[f'{sd}_{nm}{k}h']=len(nodes)-1
JN=BN+[n.replace('L_','R_') for n in BN];ibm=np.array([np.linalg.inv(newW[n]).T for n in JN],np.float32)
blob=b'';views=[];accs=[]
def add(a,ty,comp,tgt=None,mm_=False,norm=False):
    global blob;blob+=b'\0'*(-len(blob)%4);raw=a.tobytes();views.append({'buffer':0,'byteOffset':len(blob),'byteLength':len(raw),**({'target':tgt} if tgt else {})});blob+=raw;x={'bufferView':len(views)-1,'componentType':comp,'count':len(a),'type':ty}
    if mm_:x['min'],x['max']=a.min(0).tolist(),a.max(0).tolist()
    if norm:x['normalized']=True
    accs.append(x);return len(accs)-1
def pack(P_,N_,UV_,W_,T_):
    o=np.argsort(-W_,1)[:,:4];w=np.take_along_axis(W_,o,1);w/=w.sum(1,keepdims=True);n=len(P_);wq=np.floor(w*255+.5).astype(int);wq[:,0]+=255-wq.sum(1);o=np.where(wq>0,o,0)
    PP=np.r_[P_,mx(P_)].astype(np.float32);NN=np.r_[N_,mx(N_)];NN=np.c_[np.round(nrm(NN)*127),np.zeros(len(NN))].astype(np.int8);UU=np.r_[UV_,UV_].copy();UU[:,1]=1-UU[:,1]
    return {'attributes':{'POSITION':add(PP,'VEC3',5126,34962,True),'NORMAL':add(NN,'VEC3',5120,34962,False,True) if 0 else add(np.r_[N_,mx(N_)].astype(np.float32),'VEC3',5126,34962),'TEXCOORD_0':add(np.round(np.clip(UU,0,1)*65535).astype(np.uint16),'VEC2',5123,34962,False,True),'JOINTS_0':add(np.r_[o,o+len(BN)].astype(np.uint8),'VEC4',5121,34962),'WEIGHTS_0':add(np.r_[wq,wq].astype(np.uint8),'VEC4',5121,34962,False,True)},'indices':add(np.r_[T_,T_[:,::-1]+n].astype(np.uint16).ravel(),'SCALAR',5123,34963)}
prims=[{**pack(hp_,hn_,uvs,hw,HT),'material':0},{**pack(SP,SNr,SU,SW,ST),'material':1}];ib=add(ibm.reshape(-1,16),'MAT4',5126)
imgs=[]
for im_,q in((SA,86),(SN,88),(SO.resize((512,512)),80),(CA.resize((512,1024)) if 0 else CA,82),(CN,84),(CO.resize((512,512)),78)):
    f=io.BytesIO();im_.save(f,'WEBP',quality=q,method=6);r=f.getvalue();blob+=b'\0'*(-len(blob)%4);views.append({'buffer':0,'byteOffset':len(blob),'byteLength':len(r)});blob+=r;imgs.append({'bufferView':len(views)-1,'mimeType':'image/webp'});print('image',im_.size,len(r)//1024,'KB')
tex=[{'extensions':{'EXT_texture_webp':{'source':i}},'sampler':0} for i in range(6)];mt=lambda n,k,**x:{'name':n,'normalTexture':{'index':k+1},'occlusionTexture':{'index':k+2},'pbrMetallicRoughness':{'baseColorTexture':{'index':k},'metallicRoughnessTexture':{'index':k+2},'metallicFactor':0},**x}
mn=[i for i,n in enumerate(ND) if 'mesh' in n][0];nodes[mn]['mesh']=0;nodes[mn]['skin']=0
g_={'asset':{'version':'2.0','generator':'county hands2.py; hand: Blender Human Base Meshes (CC0)'},'extensionsUsed':['EXT_texture_webp'],'scene':0,'scenes':d['scenes'],'nodes':nodes,'meshes':[{'name':'Arms','primitives':prims}],'skins':[{'joints':[idx[n] for n in JN],'inverseBindMatrices':ib}],'materials':[mt('Skin',0),mt('Sleeve',3,doubleSided=True)],'textures':tex,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'images':imgs,'accessors':accs,'bufferViews':views}
blob+=b'\0'*(-len(blob)%4);g_['buffers']=[{'byteLength':len(blob)}];js=json.dumps(g_,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(OUT,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
print('verts',2*(len(hp_)+len(SP)),'tris',2*(len(HT)+len(ST)),'KB',(28+len(js)+len(blob))//1024,'joints',len(JN))
