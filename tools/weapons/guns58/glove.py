# The first-person arms: the pack's hand and sleeve mesh (fparms.glb), smoothed, thickened into tactical gloves with a
# knuckle guard, and painted by where each texel sits on the hand (leather, woven fabric, rubber, stitching, ribbed cuff).
#   bl/bin/python glove.py IN.glb OUT.glb
import bpy,bmesh,sys,json,struct,io,numpy as np
sys.path.insert(0,'/tmp/claude-0/s/402911906921/scratchpad/fp')
from gl import load,mat
from PIL import Image
IN,OUT=sys.argv[-2:]
TS=1024
d,binb,acc=load(IN)
# ---- rest-pose geometry, right side only, in three's axes, world units (m)
skin=d['skins'][0];J=skin['joints'];names=[d['nodes'][j]['name'] for j in J];IBM=acc(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float)
par={c:i for i,n in enumerate(d['nodes']) for c in n.get('children',[])}
def world(i):
    M=mat(d['nodes'][i])
    while i in par: i=par[i];M=mat(d['nodes'][i])@M
    return M
WB=np.array([world(j) for j in J]);BIND=np.array([WB[k]@IBM[k] for k in range(len(J))])
head={n:WB[k][:3,3] for k,n in enumerate(names)}
prim=d['meshes'][0]['primitives'];parts=[]
for p in prim:
    P=acc(p['attributes']['POSITION']).astype(float);jo=acc(p['attributes']['JOINTS_0']).astype(int);w=acc(p['attributes']['WEIGHTS_0']).astype(float);I=acc(p['indices']).reshape(-1,3).astype(int)
    M=np.einsum('vk,vkij->vij',w,BIND[jo]);PW=np.einsum('vij,vj->vi',M,np.c_[P,np.ones(len(P))])[:,:3]
    Wd=np.zeros((len(P),len(J)));[np.add.at(Wd,(np.arange(len(P)),jo[:,k]),w[:,k]) for k in range(4)]
    parts.append((PW,Wd,I))
def weld(P,W,I):
    u,ix,inv=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();I=inv[I];I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])];return P[ix],W[ix],I
def right(P,W,I):
    k=(P[I][:,:,0]<0).all(1);I=I[k];u,inv=np.unique(I,return_inverse=True);return P[u],W[u],inv.reshape(-1,3)
def sub(P,W,I,lev,keep=None):
    me=bpy.data.meshes.new('m');me.from_pydata(P.tolist(),[],I.tolist());me.update();o=bpy.data.objects.new('o',me);bpy.context.scene.collection.objects.link(o)
    for g in range(W.shape[1]): o.vertex_groups.new(name=str(g))
    for g in range(W.shape[1]):
        for v in np.nonzero(W[:,g]>0)[0]: o.vertex_groups[g].add([int(v)],float(W[v,g]),'REPLACE')
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.tris_convert_to_quads(face_threshold=1.0,shape_threshold=1.0);bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
    m=o.modifiers.new('s','SUBSURF');m.levels=lev;m.boundary_smooth='PRESERVE_CORNERS';bpy.ops.object.modifier_apply(modifier='s')
    return o
def arrays(o,nj):
    me=o.data;P=np.array([v.co for v in me.vertices]);W=np.zeros((len(P),nj))
    for v in me.vertices:
        for g in v.groups: W[v.index,int(o.vertex_groups[g.group].name)]=g.weight
    return P,W
bpy.ops.wm.read_factory_settings(use_empty=True)
hand=right(*weld(*parts[0]));slv=right(*weld(*parts[1]))
# the bare forearm under the sleeve is never seen: keep the hand and a little wrist
H=lambda n:head['R_'+n]
wr=H('Hand');kn=(H('Index1')+H('Mid1')+H('Ring1')+H('Pinky1'))/4;F=kn-wr;L=np.linalg.norm(F);F/=L
X=H('Index1')-H('Pinky1');X-=F*X.dot(F);X/=np.linalg.norm(X);N=np.cross(F,X);  # palm side: down at rest
N/=np.linalg.norm(N)
if N[1]>0: N=-N
print('hand length',L,'F',F,'X',X,'N',N)
P,W,I=hand;c=(P[I].mean(1)-wr)@F;k=c>-.045;I=I[k];u,inv=np.unique(I,return_inverse=True);hand=(P[u],W[u],inv.reshape(-1,3))
oh=sub(*hand,2);os_=sub(*slv,1)
# ---- glove shape
P,W=arrays(oh,len(J));me=oh.data;Nn=np.array([v.normal for v in me.vertices])
def seg(P,a,b):
    ab=b-a;t=((P-a)@ab)/(ab@ab);tc=np.clip(t,0,1);return np.linalg.norm(P-(a+tc[:,None]*ab),axis=1),t,np.sqrt(ab@ab)
FN=['Thumb','Index','Mid','Ring','Pinky']
def coords(P,Nr):
    # nearest finger (or the hand itself), how far along it from its first knuckle (m), and how dorsal the point is
    best=np.full(len(P),1e9);fi=np.full(len(P),-1);s=np.zeros(len(P));LN=np.zeros(len(P));jt=np.zeros((len(P),4))
    for f,n in enumerate(FN):
        pts=[H(n+str(i)) for i in (1,2,3,4)];pts[3]=pts[3]+(pts[3]-pts[2])*.35;acc_=0;js=[0]
        for i in range(3):
            dd,t,l=seg(P,pts[i],pts[i+1]);hit=(dd<best)&((t>0)|(i>0)|(dd<.0))
            best=np.where(hit,dd,best);fi=np.where(hit,f,fi);s=np.where(hit,acc_+np.clip(t,-.2,1.2)*l,s);acc_+=l;js.append(acc_)
        LN=np.where(fi==f,acc_,LN);jt[fi==f]=js
    a=(P-wr)@F;x=(P-kn)@X
    onhand=(a<L*.96)&~((fi==0));
    return fi,s,LN,jt,a,x,best
def smooth(e0,e1,x): t=np.clip((x-e0)/(e1-e0),0,1);return t*t*(3-2*t)
def shape(P,Nn):
    fi,s,LN,jt,a,x,b=coords(P,Nn);dors=-(Nn@N);h=np.full(len(P),.0016)
    # the knuckle guard: a shell over the back of the four knuckles, a dome over each, a valley between
    ks=[H(n+'1') for n in FN[1:]];g=np.zeros(len(P));dome=np.zeros(len(P))
    for q in ks:
        r=np.sqrt((((P-q)@F-.001)/.0165)**2+((P-q)@X/.0118)**2);dome=np.maximum(dome,np.clip(1-r**2,0,1)**.6)
    ks_=((ks[3]-kn)@X,(ks[0]-kn)@X);al=(P-kn)@F;off=np.interp(x,[(q-kn)@X for q in ks[::-1]],[(q-kn)@F for q in ks[::-1]]);band=smooth(-.026,-.021,al-off)*(1-smooth(.012,.016,al-off))*smooth(ks_[0]-.012,ks_[0]-.008,x)*(1-smooth(ks_[1]+.008,ks_[1]+.012,x))
    g=band*smooth(.1,.35,dors);h+=g*.0016+g*dome*.0052
    # padded finger backs between the joints
    for f in range(1,5):
        m=fi==f
        for i in range(0,2):
            c=(jt[:,i]+jt[:,i+1])/2;w=(jt[:,i+1]-jt[:,i])*.36;h+=m*(al-off>.017)*np.clip(1-((s-c)/np.maximum(w,1e-4))**2,0,1)*smooth(.35,.75,dors)*.0011
    # the wrist strap, and the mouth of the glove a little wider than the wrist
    st=smooth(-.004,.0,a)*(1-smooth(.02,.024,a));h+=st*.0014;h+=(1-smooth(-.02,-.004,a))*.0012
    return h,g,dome,st
h,_,_,_=shape(P,Nn)
for v,p in zip(me.vertices,P+Nn*h[:,None]): v.co=p
me.update()
bpy.ops.object.select_all(action='DESELECT');oh.select_set(True);bpy.context.view_layer.objects.active=oh;dm=oh.modifiers.new('d','DECIMATE');dm.ratio=.36;bpy.ops.object.modifier_apply(modifier='d');me=oh.data
# the sleeve: folds that run round the arm, tighter at the elbow and above the cuff
S,SW=arrays(os_,len(J));sm=os_.data;SN=np.array([v.normal for v in sm.vertices]);el=H('Forearm');ax=wr-el;AL=np.linalg.norm(ax);ax/=AL
rng=np.random.default_rng(5)
def noise(P,f,seed=0):
    # value noise in 3-D
    Q=P*f+seed*17.3;i=np.floor(Q).astype(np.int64);u=Q-i;u=u*u*(3-2*u)
    def h(x,y,z): n=(x*374761393+y*668265263+z*2147483647+seed*974634)&0xffffffff;n=((n^(n>>13))*1274126177)&0xffffffff;return ((n^(n>>16))&0xffff)/65535
    r=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1): r=r+h(i[...,0]+a,i[...,1]+b,i[...,2]+c)*(u[...,0] if a else 1-u[...,0])*(u[...,1] if b else 1-u[...,1])*(u[...,2] if c else 1-u[...,2])
    return r
def fbm(P,f,seed=0,o=4): return sum(noise(P,f*2**k,seed+k)*.5**k for k in range(o))/sum(.5**k for k in range(o))
def fold(P):
    t=(P-el)@ax;r=P-el-t[:,None]*ax;u1=np.cross(ax,[0,1,0]);u1/=np.linalg.norm(u1);u2=np.cross(ax,u1);th=np.arctan2(r@u2,r@u1);z=np.zeros(len(P))
    q=np.stack([t*34+5,np.cos(th)*1.1+np.sin(th*2+t*30)*.25,np.sin(th)*1.1+t*9],1);z=(fbm(q,1,21,3)-.5)*5;q2=np.stack([t*85,np.cos(th)*1.6+t*30,np.sin(th)*1.6],1);z+=(fbm(q2,1,31,2)-.5)*2.4
    return t,th,z
rng2=[(rng.uniform(60,190),rng.uniform(0,6.28),rng.integers(1,3),rng.uniform(0,6.28),rng.uniform(.6,1.7),rng.uniform(.3,1)) for _ in range(9)]
t,th,z=fold(S);CUFF=AL-.075
amp=.0042*smooth(-.1,.02,t)*(1-smooth(CUFF-.012,CUFF,t))+.0016*(t<-.1)
S2=S+SN*(z/2.2*amp)[:,None]+SN*(.004*(1-smooth(.0,.012,np.abs(t-(CUFF-.008)))))[:,None]
for v,p in zip(sm.vertices,S2): v.co=p
sm.update()
# ---- one mesh, one atlas
bpy.ops.object.select_all(action='DESELECT')
def unwrap(o,ang):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=ang,island_margin=.012);bpy.ops.object.mode_set(mode='OBJECT')
unwrap(oh,1.25);unwrap(os_,1.25)
def tris(o,kind):
    me=o.data;me.calc_loop_triangles();uv=me.uv_layers.active.data;P,W=arrays(o,len(J));N_=np.array([v.normal for v in me.vertices])
    V={};out=[];idx=[]
    for t in me.loop_triangles:
        for l in t.loops:
            vi=me.loops[l].vertex_index;q=uv[l].uv;k=(vi,round(q[0],5),round(q[1],5))
            if k not in V: V[k]=len(out);out.append(k)
            idx.append(V[k])
    vi=np.array([k[0] for k in out]);UV=np.array([k[1:] for k in out]);return P[vi],N_[vi],UV,W[vi],np.array(idx).reshape(-1,3)
A=tris(oh,0);B=tris(os_,1)
# hand gets the left 66% of the atlas, sleeve the rest
A[2][:]=A[2]*[.655,1]+[.002,0];B[2][:]=B[2]*[.335,1]+[.663,0]
P=np.vstack([A[0],B[0]]);NN=np.vstack([A[1],B[1]]);UV=np.vstack([A[2],B[2]]);WW=np.vstack([A[3],B[3]]);I=np.vstack([A[4],B[4]+len(A[0])]);cls=np.r_[np.zeros(len(A[4])),np.ones(len(B[4]))]
print('right side: verts',len(P),'tris',len(I))
# ---- paint: position and normal of every texel
S_=TS*2
pos=np.zeros((S_,S_,3));nor=np.zeros((S_,S_,3));kind=np.full((S_,S_),-1);dPu=np.zeros((S_,S_,3));dPv=np.zeros((S_,S_,3))
for ti,(a,b,c) in enumerate(I):
    q=UV[[a,b,c]]*S_;lo=np.floor(q.min(0)-1.5).astype(int);hi=np.ceil(q.max(0)+1.5).astype(int);lo=np.maximum(lo,0);hi=np.minimum(hi,S_)
    xs,ys=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5);D=(q[1,0]-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(q[1,1]-q[0,1])
    if abs(D)<1e-9: continue
    l1=((xs-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(ys-q[0,1]))/D;l2=((q[1,0]-q[0,0])*(ys-q[0,1])-(xs-q[0,0])*(q[1,1]-q[0,1]))/D;l0=1-l1-l2
    # texels just outside a triangle still get its plane (no seams), the inside ones win
    ins=np.minimum(np.minimum(l0,l1),l2);e=1.4/np.sqrt(abs(D));m=ins>-e*1.5;yy=ys.astype(int);xx=xs.astype(int)
    cur=kind[yy,xx];ok=m&((ins>=0)|(cur<0));yy=yy[ok];xx=xx[ok];w=np.stack([l0[ok],l1[ok],l2[ok]],1)
    pos[yy,xx]=w@P[[a,b,c]];nor[yy,xx]=w@NN[[a,b,c]];kind[yy,xx]=cls[ti]
    e1=P[b]-P[a];e2=P[c]-P[a];du1,dv1=(q[1]-q[0]);du2,dv2=(q[2]-q[0]);dPu[yy,xx]=(e1*dv2-e2*dv1)/D;dPv[yy,xx]=(e2*du1-e1*du2)/D
nor/=np.maximum(np.linalg.norm(nor,axis=2,keepdims=True),1e-9)
col=np.zeros((S_,S_,3));hgt=np.zeros((S_,S_));rgh=np.full((S_,S_),.8);met=np.zeros((S_,S_))
hx=lambda s:np.array([int(s[i:i+2],16)/255 for i in (0,2,4)])
# -- the glove
m=kind==0;p=pos[m];n=nor[m];fi,s,LN,jt,a,x,b=coords(p,n);dors=-(n@N);_,g,dome,st=shape(p,n)
al=(p-kn)@F;ks=[H(q+'1') for q in FN[1:]];off=np.interp(x,[(q-kn)@X for q in ks[::-1]],[(q-kn)@F for q in ks[::-1]]);alo=al-off
finger=(fi>=1)&(alo>.004);thumb=(fi==0)&(s>.012)
# signed distances (m, positive inside) to the leather patches
big=np.full(len(p),-1.)
rad=.0085
L1=np.where(finger,np.minimum(s-(jt[:,2]+.002),1),-1)                        # finger ends: leather caps
L2=np.where(finger,np.minimum(jt[:,1]-.0045-s,alo-.0165),-1)                  # first joint of each finger: leather
L2=np.where(finger,np.maximum(L2,-1),L2)
L3=np.where(finger,np.minimum((-dors-.05)*rad*1.3,1),-1)                      # finger undersides: leather all along
L4=np.where(~finger&~(thumb&(s>jt[:,1]-.004)),np.minimum(((-dors)-.02)*.012,np.minimum(a-.026,1)),-1)   # palm
tb=H('Thumb1');tm=H('Thumb2');webd=np.linalg.norm(p-(tb*.6+tm*.4),axis=1)
L5=np.where((fi==0)|(webd<.05),.030-webd,-1)                                  # over the root of the thumb and its web
L6=np.where(fi==0,np.minimum(s-(jt[:,2]-.001),1),-1)                         # thumb end
L7=np.where(~finger&(dors>0),np.minimum(-x-.020,np.minimum(a-.03,.056-a)),-1) # outer edge of the hand
sd=np.maximum.reduce([L1,L2,L3,L4,L5,L6,L7]);sd=np.where(g>.5,-np.abs(sd),sd)
lea=smooth(-.0002,.0002,sd)*(1-smooth(.3,.7,g))
c1,c2=hx('7c5636')**2.2,hx('98704a')**2.2;v=fbm(p,120,1);fine=fbm(p,1400,2,2);cr=np.abs(fbm(p,420,3,3)-.5)*2
tan=c1+(c2-c1)*v[:,None];tan=tan*(.78+.3*fine[:,None])*(.82+.18*smooth(.02,.12,cr))[:,None]
# worn darker on the finger ends and the palm
use=np.clip(np.where(finger,smooth(0,.02,s-jt[:,2]),0)*(dors<.2)+(~finger&(dors<-.3))*.6,0,1);tan*=(1-.42*use*(.5+.6*fbm(p,240,4)))[:,None]
# woven black fabric
uvx=(p@F)*1000;uvy=(p@X)*1000;uvz=(p@N)*1000;wv=np.where(np.abs(n@N)>.5,np.sin(uvx*5.2)*np.sin(uvy*5.2),np.sin(uvx*5.2)*np.sin(uvz*5.2+uvy*1.5))
fab=(hx('26282b')**2.2)*(1+.35*wv[:,None])*(.75+.5*fbm(p,160,5)[:,None])
col_=fab*(1-lea[:,None])+tan*lea[:,None]
hh=(wv*.00006)*(1-lea)+lea*(.00055+(fine-.5)*.00022+(smooth(.0,.10,cr)-1)*.00022)
rr=.88*(1-lea)+lea*(.62-.14*use+.12*(fine-.5))
# seams: a groove along each patch's edge, a row of stitches just inside it
seam=np.exp(-(sd/.0005)**2)*(sd>-.2)*(1-smooth(.2,.5,g));hh-=seam*.0004;col_*=(1-.55*seam)[:,None]
run=np.where(finger|thumb,np.arctan2(n@N,n@X)*.0085,x+a*.7);std=np.exp(-((sd-.0019)/.00042)**2)*(np.sin(run/.0024*6.283)>-.35)*(1-smooth(.2,.5,g))*(sd>0)
col_=col_*(1-std[:,None])+(hx('d8b98c')**2.2)*std[:,None]*.75;hh+=std*.00028
# creases at the joints
for i in (1,2):
    q=np.where(finger|(fi==0),s-jt[:,i],1);hh-=(np.exp(-((q-.0016)/.0007)**2)+np.exp(-((q+.0016)/.0007)**2))*.00035*(.4+.6*(dors<0))*(np.abs(q)<.01)
# the guard: moulded rubber, matt with a sheen on the domes, a raised rib and vents between
gm=smooth(.45,.55,g);gr=(hx('17191b')**2.2)*(.9+.25*fbm(p,900,6,2)[:,None]);col_=col_*(1-gm[:,None])+gr*gm[:,None]
edge=np.exp(-((g-.5)/.16)**2);valley=np.exp(-(dome/.2)**2)*gm;hh=hh*(1-gm)+gm*(.0011+(fbm(p,3000,7,1)-.5)*.00007-valley*.0009);rr=rr*(1-gm)+gm*(.46-.16*smooth(.4,.9,dome));hh-=edge*.0006;col_*=(1-.5*edge*(1-gm))[:,None]
# the wrist strap: webbing with a tab
sm_=smooth(.3,.7,st);web=np.sin(uvx*3.4)*.5+.5;col_=col_*(1-sm_[:,None])+(hx('1c1d1f')**2.2)*(.7+.6*web[:,None])*sm_[:,None];hh=hh*(1-sm_)+sm_*(.0008+web*.00012);rr=rr*(1-sm_)+.8*sm_
tab=sm_*smooth(.012,.013,x)*(1-smooth(.034,.035,x))*(dors>.2);col_=col_*(1-tab[:,None])+tan*tab[:,None];hh+=tab*.0005
col[m]=col_;hgt[m]=hh;rgh[m]=rr
PIPE=float(__import__('os').environ.get('PIPE','1.57'))
# -- the sleeve: Cal's burgundy track jacket, a white piped seam down the arm, a ribbed knit cuff
m=kind==1;p=pos[m];n=nor[m];t,th,z=fold(p);cu=smooth(CUFF-.001,CUFF+.001,t);r=.036
rib=np.cos(th*46);purl=np.cos((t*1000)*3.6+np.sign(rib)*1.2)
ol=(hx('43191f')**2.2);tw=np.sin((t*1000)*4.2+th*r*1000*4.2);cl=ol*(1+.16*tw[:,None])*(.72+.5*fbm(p,60,11)[:,None])*(1+.22*np.clip(z,-1.5,1.5)[:,None]/1.5)
kc=(hx('2e1217')**2.2)*(.62+.5*smooth(-1,1,rib))[:,None]*(1+.18*purl[:,None])*(.8+.35*fbm(p,300,12)[:,None])
col[m]=cl*(1-cu[:,None])+kc*cu[:,None];hgt[m]=(tw*.00006+z*.0004)*(1-cu)+cu*(np.maximum(rib,-.4)*.0007+purl*.00016*(rib>0));rgh[m]=.86+.06*cu
dt=np.abs(np.angle(np.exp(1j*(th-PIPE))))*r;pi_=(1-smooth(.0022,.0028,dt))*(1-cu);col[m]=col[m]*(1-pi_[:,None])+(hx('d9d6d2')**2.2)*(.9+.2*fbm(p,200,13)[:,None])*pi_[:,None];hgt[m]+=pi_*.0009*np.sqrt(np.clip(1-(dt/.0028)**2,0,1))
e=np.exp(-((t-CUFF)/.0009)**2);col[m]*=(1-.5*e)[:,None];hgt[m]-=e*.0009
for o_ in (.004,.0075):
    q=np.exp(-((t-(CUFF-o_))/.00045)**2)*(np.sin(th*r/.0026*6.283)>-.3);hgt[m]+=q*.0002;col[m]*=(1+.5*q)[:,None]
# ---- height to normal map (three takes the tangent frame from the UVs)
inside=kind>=0
def dif(a,ax):
    f=np.roll(a,-1,ax)-a;b_=a-np.roll(a,1,ax);kf=np.roll(inside,-1,ax)&inside;kb=np.roll(inside,1,ax)&inside;return np.where(kf&kb,(f+b_)/2,np.where(kf,f,np.where(kb,b_,0)))
gu=dif(hgt,1);gv=dif(hgt,0);lu=np.maximum(np.linalg.norm(dPu,axis=2),1e-7);lv=np.maximum(np.linalg.norm(dPv,axis=2),1e-7)
nx=-np.clip(gu/lu,-1.4,1.4);ny=-np.clip(gv/lv,-1.4,1.4);nz=np.ones_like(nx);q=np.sqrt(nx*nx+ny*ny+1);nm=np.stack([nx/q,ny/q,nz/q],2)*.5+.5
occ=np.clip(1+np.minimum(0,(hgt-0.0002))*500,.45,1)
def fill(img,inside,it=14):
    img=img.copy();k=inside.copy()
    for _ in range(it):
        for ax,sh in ((0,1),(0,-1),(1,1),(1,-1)):
            r=np.roll(img,sh,ax);kr=np.roll(k,sh,ax);w=kr&~k;img[w]=r[w];k|=w
    return img
nm[~inside]=[.5,.5,1]
def down(a): a=a.reshape(TS,2,TS,2,-1).mean((1,3));return a
colF=fill(col,inside);nmF=fill(nm,inside);orm=fill(np.stack([occ,np.clip(rgh,.2,1),met],2),inside)
im=lambda a:Image.fromarray((np.clip(a[::-1],0,1)*255+.5).astype(np.uint8))
C=im(np.clip(down(colF),0,1)**(1/2.2));nmd=down(nmF)*2-1;nmd/=np.maximum(np.linalg.norm(nmd,axis=2,keepdims=True),1e-6);NMI=im(nmd*.5+.5);O=im(down(orm))
def jpg(i,q): b=io.BytesIO();i.save(b,'WEBP',quality=q,method=6);return b.getvalue()
imgs=[jpg(C,84),jpg(NMI,86),jpg(O.resize((512,512)),80)];C.save('glove_c.png');NMI.save('glove_n.png');print('images',[len(i) for i in imgs])
# ---- both sides, back through the bind pose, into the same skeleton
def side(mir):
    P2=P*[-1,1,1] if mir else P;N2=NN*[-1,1,1] if mir else NN;I2=I[:,::-1] if mir else I;W2=WW
    if mir:
        sw=[names.index(('L' if n[0]=='R' else 'R')+n[1:]) if n[:2] in('R_','L_') else i for i,n in enumerate(names)];W2=WW[:,sw]
    top=np.argsort(-W2,1)[:,:4];w=np.take_along_axis(W2,top,1);w/=w.sum(1,keepdims=True);w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1);w=w8/255
    M=np.einsum('vk,vkij->vij',w,BIND[top]);Mi=np.linalg.inv(M);Pb=np.einsum('vij,vj->vi',Mi,np.c_[P2,np.ones(len(P2))])[:,:3];Nb=np.einsum('vji,vj->vi',M[:,:3,:3],N2);Nb/=np.linalg.norm(Nb,axis=1,keepdims=True)
    return Pb,Nb,UV,top,w8,I2
R=side(False);Lf=side(True);n0=len(P)
Pb=np.vstack([R[0],Lf[0]]).astype('<f4');Nb=np.vstack([R[1],Lf[1]]);Ub=np.vstack([UV,UV])*[1,-1]+[0,1];Jb=np.vstack([R[3],Lf[3]]);Wb=np.vstack([R[4],Lf[4]]);Ib=np.vstack([R[5],Lf[5]+n0])
buf=b'';views=[];accs=[]
def add(a,ct,ty,target=None,norm=False,mm=False,stride=None):
    global buf
    raw=a.tobytes();views.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(raw),**({'target':target} if target else {}),**({'byteStride':stride} if stride else {})});buf+=raw+b'\0'*(-len(raw)%4)
    A_={'bufferView':len(views)-1,'componentType':ct,'count':len(a),'type':ty}
    if norm:A_['normalized']=True
    if mm:A_['min']=a.min(0).tolist();A_['max']=a.max(0).tolist()
    accs.append(A_);return len(accs)-1
pi=add(Pb,5126,'VEC3',34962,mm=True);ni=add(np.c_[np.round(Nb*127),np.zeros(len(Nb))].astype('i1'),5120,'VEC3',34962,True,stride=4);ui=add(np.round(np.clip(Ub,0,1)*65535).astype('<u2'),5123,'VEC2',34962,True)
ji=add(Jb.astype('u1'),5121,'VEC4',34962);wi=add(Wb.astype('u1'),5121,'VEC4',34962,True);ii=add(Ib.reshape(-1,1).astype('<u2'),5123,'SCALAR',34963);bi=add(acc(skin['inverseBindMatrices']).astype('<f4'),5126,'MAT4')
ims=[]
for b_ in imgs: views.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(b_)});ims.append({'bufferView':len(views)-1,'mimeType':'image/webp'});buf+=b_+b'\0'*(-len(b_)%4)
G={k:v for k,v in d.items() if k in('asset','scene','scenes','nodes')};s2=dict(skin);s2['inverseBindMatrices']=bi
G.update(skins=[s2],meshes=[{'name':'ArmsSleeve','primitives':[{'attributes':{'POSITION':pi,'NORMAL':ni,'TEXCOORD_0':ui,'JOINTS_0':ji,'WEIGHTS_0':wi},'indices':ii,'material':0}]}],
 materials=[{'name':'Gloves','doubleSided':True,'normalTexture':{'index':1},'occlusionTexture':{'index':2},'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicRoughnessTexture':{'index':2}}}],
 textures=[{'sampler':0,'extensions':{'EXT_texture_webp':{'source':i}}} for i in range(3)],images=ims,samplers=[{'magFilter':9729,'minFilter':9987}],accessors=accs,bufferViews=views,buffers=[{'byteLength':len(buf)}],extensionsUsed=['EXT_texture_webp','KHR_mesh_quantization'],extensionsRequired=['EXT_texture_webp','KHR_mesh_quantization'])
js=json.dumps(G,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
open(OUT,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+buf)
print('OUT',len(Pb),'verts',len(Ib),'tris',round((28+len(js)+len(buf))/1e6,2),'MB')
