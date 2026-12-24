# rig2.py : the two figures on the soldier's skeleton, with its movements re-timed for longer limbs -> characters/para.glb + pictures
import json,struct,sys,os,numpy as np;from PIL import Image
from body2 import J,FING
WWW='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/characters/'
D=json.load(open('sol.json'));NM=[n.replace('mixamorig','') for n in D['names']];IX={n:i for i,n in enumerate(NM)};PAR=[]
par={x['n'].replace('mixamorig',''):(x.get('p') or '').replace('mixamorig','') for x in D['N']};PAR=[IX.get(par[n],-1) for n in NM]
B=np.array(D['B']);X0=B[:,:3];Q0=B[:,3:7]
def qm(q):x,y,z,w=np.moveaxis(q,-1,0);return np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1).reshape(q.shape[:-1]+(3,3))
def mq(m):# rotation matrix -> quaternion, whole arrays
    m=np.asarray(m);t=np.stack([1+m[...,0,0]-m[...,1,1]-m[...,2,2],1-m[...,0,0]+m[...,1,1]-m[...,2,2],1-m[...,0,0]-m[...,1,1]+m[...,2,2],1+m[...,0,0]+m[...,1,1]+m[...,2,2]],-1);k=t.argmax(-1)
    x=np.stack([t[...,0],m[...,0,1]+m[...,1,0],m[...,0,2]+m[...,2,0],m[...,2,1]-m[...,1,2]],-1);y=np.stack([m[...,0,1]+m[...,1,0],t[...,1],m[...,1,2]+m[...,2,1],m[...,0,2]-m[...,2,0]],-1);z=np.stack([m[...,0,2]+m[...,2,0],m[...,1,2]+m[...,2,1],t[...,2],m[...,1,0]-m[...,0,1]],-1);w=np.stack([m[...,2,1]-m[...,1,2],m[...,0,2]-m[...,2,0],m[...,1,0]-m[...,0,1],t[...,3]],-1)
    q=np.take_along_axis(np.stack([x,y,z,w],-2),k[...,None,None],-2)[...,0,:];return q/np.linalg.norm(q,axis=-1,keepdims=True)
def arc(a,b):# shortest turn from a to b
    a=a/np.linalg.norm(a,axis=-1,keepdims=True);b=b/np.linalg.norm(b,axis=-1,keepdims=True);v=np.cross(a,b);c=(a*b).sum(-1);K=np.zeros(v.shape[:-1]+(3,3));K[...,0,1]=-v[...,2];K[...,0,2]=v[...,1];K[...,1,0]=v[...,2];K[...,1,2]=-v[...,0];K[...,2,0]=-v[...,1];K[...,2,1]=v[...,0];return np.eye(3)+K+K@K/(1+c)[...,None,None]
R0=qm(Q0)
# where the joints are in the new body
T=np.array(X0);S=lambda n:np.array(J[n],float)
for n,z in (('Hips','Hips'),('Spine','Spine'),('Spine1','Spine 1'),('Spine2','Chest'),('Neck','Neck'),('Head','Head')):T[IX[n]]=S(z)
T[IX['headfront']]=S('Head')+(0,.0,.13);T[IX['HeadTop_End']]=S('Head')+(0,.24,0)
for s,k in((1,'Left'),(-1,'Right')):
    M=lambda p:np.array(p,float)*(s,1,1);T[IX[k+'Shoulder']]=M((.035,1.50,-.045))
    for n,z in(('Arm','Upper_Arm'),('ForeArm','Lower_Arm'),('Hand','hand'),('UpLeg','Upper_Leg'),('Leg','Lower_Leg'),('Foot','Foot'),('ToeBase','Toes')):T[IX[k+n]]=M(J[z])
    T[IX[k+'Toe_End']]=T[IX[k+'ToeBase']]+(0,0,.02);m=[M(p) for p in FING['Middle']];t=[M(p) for p in FING['Thumb']]
    for i in range(3):T[IX[f'{k}HandMiddle{i+1}']]=m[i];T[IX[f'{k}HandThumb{i+1}']]=t[i]
    T[IX[k+'HandMiddle4']]=m[2]*2-m[1];T[IX[k+'HandThumb4']]=t[2]*2-t[1];b='Bone_045' if s>0 else 'Bone_046';T[IX[b]]=T[IX[k+'Hand']]+(T[IX[k+'HandMiddle1']]-T[IX[k+'Hand']])*1.9
A=np.tile(np.eye(3),(len(NM),1,1))
for k in('Left','Right'):
    for a,b in(('UpLeg','Leg'),('Leg','Foot'),('Arm','ForeArm'),('ForeArm','Hand'),('Hand','HandMiddle1'),('HandMiddle1','HandMiddle2'),('HandMiddle2','HandMiddle3'),('HandMiddle3','HandMiddle4'),('HandThumb1','HandThumb2'),('HandThumb2','HandThumb3'),('HandThumb3','HandThumb4')):
        i,j=IX[k+a],IX[k+b];A[i]=arc(X0[j]-X0[i],T[j]-T[i])
R1=A@R0;NB=len(NM);off0=np.zeros((NB,3));off1=np.zeros((NB,3));rq=np.zeros((NB,4))
for i,p in enumerate(PAR):
    if p<0:off0[i]=X0[i];off1[i]=T[i];rq[i]=mq(R1[i])
    else:off0[i]=R0[p].T@(X0[i]-X0[p]);off1[i]=R1[p].T@(T[i]-T[p]);rq[i]=mq(R1[p].T@R1[i])
order=[];
def walk(i):order.append(i);[walk(j) for j in range(NB) if PAR[j]==i]
walk(IX['Hips'])
def fk(Rl,hip,off):# local turns (frames,bones,3,3), place of the hips -> world turns and places
    n=len(Rl);W=np.zeros((n,NB,3,3));P=np.zeros((n,NB,3))
    for i in order:
        p=PAR[i]
        if p<0:W[:,i]=Rl[:,i];P[:,i]=hip
        else:W[:,i]=W[:,p]@Rl[:,i];P[:,i]=P[:,p]+(W[:,p]@off[i][:,None])[...,0]
    return W,P
rp,rqt=np.array(D['rifle'][:3]),qm(np.array(D['rifle'][3:7]));I=IX
rad=np.full(NB,-9.)# how far each joint keeps off the ground
for n,r in(('Hips',.12),('Spine2',.13),('Head',.10),('LeftLeg',.06),('RightLeg',.06),('LeftHand',.03),('RightHand',.03),('LeftForeArm',.05),('RightForeArm',.05)):rad[I[n]]=r
def clear(P,bind):
    r=rad.copy()
    for k in('Left','Right'):
        for n in('Foot','ToeBase'):r[I[k+n]]=bind[I[k+n],1]
    u=r>-9;return (P[:,u,1]-r[u]).min(1)
def two(W,P,Rl,a,b,c,tgt,wrot):# bend the arm so the hand arrives, the elbow keeping its side
    pa,pb,pc=P[:,a],P[:,b],P[:,c];la=np.linalg.norm(off1[b]);lb=np.linalg.norm(off1[c]);d=tgt-pa;L=np.linalg.norm(d,axis=1);L=np.clip(L,abs(la-lb)+.01,(la+lb)*.995);d/=np.linalg.norm(d,axis=1,keepdims=True)
    pole=pb-pa;pole-=(pole*d).sum(1)[:,None]*d;pole/=np.linalg.norm(pole,axis=1,keepdims=True)+1e-9;ca=(la*la+L*L-lb*lb)/(2*la*L);e=pa+d*(ca*la)[:,None]+pole*(np.sqrt(np.clip(1-ca*ca,0,1))*la)[:,None];h=pa+d*L[:,None]
    W[:,a]=arc(pb-pa,e-pa)@W[:,a];p2=e+(W[:,a]@Rl[:,b]@off1[c][:,None])[...,0]-0;W2=W[:,a]@Rl[:,b];W[:,b]=arc(p2-e,h-e)@W2;W[:,c]=wrot;return W
clips=[]
for an in D['A']:
    n=an['n'];tr={t['n'].replace('mixamorig',''):t for t in an['t']};K=max(len(t['k']) for t in an['t']);tm=np.array(next(t['k'] for t in an['t'] if len(t['k'])==K));Rl=np.tile(np.eye(3),(K,NB,1,1));lq=np.zeros((K,NB,4));o=off0.copy()
    for i,b in enumerate(NM):
        t=tr.get(b+'.quaternion')
        if t is None:lq[:,i]=mq(R0[PAR[i]].T@R0[i]) if PAR[i]>=0 else mq(R0[i])
        else:
            v=np.array(t['v']).reshape(-1,4);k=np.array(t['k']);j=np.clip(np.searchsorted(k,tm),1,len(k)-1) if len(k)>1 else np.zeros(K,int)
            if len(k)>1:f=np.clip((tm-k[j-1])/(k[j]-k[j-1]),0,1)[:,None];a,c=v[j-1],v[j];c=np.where((a*c).sum(1)[:,None]<0,-c,c);q=a+(c-a)*f
            else:q=np.repeat(v[:1],K,0)
            lq[:,i]=q/np.linalg.norm(q,axis=1,keepdims=True)
        t=tr.get(b+'.position')
        if t is not None and b!='Hips' and not b.startswith('Bone'):o[i]=np.array(t['v']).reshape(-1,3)[0]
    Rl=qm(lq);hp=np.array(tr['Hips.position']['v']).reshape(-1,3);hk=np.array(tr['Hips.position']['k']);hip=np.stack([np.interp(tm,hk,hp[:,c]) for c in range(3)],1)
    W,P=fk(Rl,hip,o);k=.812/.682;h1=hip*k;W1,P1=fk(Rl,h1,off1);h1[:,1]+=clear(P,X0)-clear(P1,T);W1,P1=fk(Rl,h1,off1)
    # hands: right one as far from its shoulder as before, left one on the gun
    ra,rf,rh,la,lf,lh=[I[x] for x in('RightArm','RightForeArm','RightHand','LeftArm','LeftForeArm','LeftHand')];g0=P[:,rh]+(W[:,rh]@rp[:,None])[...,0];G0=W[:,rh]@rqt;rel=np.einsum('nji,nj->ni',G0,P[:,lh]-g0);spread=np.linalg.norm(rel-np.median(rel,0),axis=1);HG=np.swapaxes(G0,1,2)@W[:,lh]
    if n=='crouch':m0=spread.argmin();REL,HREL=np.median(rel,0),HG[m0];print('left hand sits at',REL.round(3))
    hold=np.full(K,0. if 'death' in n or n=='hit' else 1.)
    tgt=P1[:,ra]+(P[:,rh]-P[:,ra])*1.10;W1=two(W1,P1,Rl,ra,rf,rh,tgt,W1[:,rh].copy())
    def rebuild(W1):
        R=Rl.copy()
        for b in(ra,rf,rh,la,lf,lh):R[:,b]=np.swapaxes(W1[:,PAR[b]],1,2)@W1[:,b]
        return R
    for c in range(NB):# everything under the right hand follows it
        pass
    R=Rl.copy()
    for b in(ra,rf,rh):R[:,b]=np.swapaxes(W1[:,PAR[b]],1,2)@W1[:,b]
    W1,P1=fk(R,h1,off1);g1=P1[:,rh]+(W1[:,rh]@rp[:,None])[...,0];G1=W1[:,rh]@rqt;wl=g1+G1@REL;wl=P1[:,lh]+(wl-P1[:,lh])*hold[:,None];W1=two(W1,P1,R,la,lf,lh,wl,G1@HREL if hold[0] else W1[:,lh].copy())
    for b in(la,lf,lh):R[:,b]=np.swapaxes(W1[:,PAR[b]],1,2)@W1[:,b]
    W1,P1=fk(R,h1,off1);print('%-12s frames %3d  hand on gun %.2f  left hand off by %.3f m  hips %.2f..%.2f'%(n,K,hold.mean(),np.linalg.norm(P1[:,lh]-wl,axis=1).max(),h1[:,1].min(),h1[:,1].max()))
    step=2 if n in('idle','crouch','crouch_walk') else 1;sel=np.unique(np.r_[np.arange(0,K,step),K-1]);q=mq(R[sel])
    for f in range(1,len(q)):q[f]=np.where((q[f]*q[f-1]).sum(1)[:,None]<0,-q[f],q[f])
    clips.append((n,tm[sel],h1[sel],q))
# --- poses the soldier never had: seated, holding the cable, falling, hanging under a canopy (x left, y up, z ahead)
nz=lambda v:np.asarray(v,float)/np.linalg.norm(v)
def rx(a):c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a):c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def look(z,up):z=nz(z);x=nz(np.cross(up,z));return np.stack([x,np.cross(z,x),z],1)
def posed(name,dur,n,f):# f(phase) -> what each part does; limbs by direction in the body's own frame
    Rs=[];hs=[]
    for k in range(n+1):
        o=f(2*np.pi*k/n);B0=o.get('body',np.eye(3));W=np.zeros((1,NB,3,3));bend=o.get('bend',np.eye(3));acc={-1:B0}
        for i in order:
            b=NM[i];M=acc[PAR[i]]
            if b in('Spine','Spine1','Spine2'):M=M@bend
            if b=='Neck':M=M@o.get('neck',np.eye(3))
            if b=='Head':M=M@o.get('head',np.eye(3))
            for s,k2 in((1,'Left'),(-1,'Right')):
                for part,ch in(('Arm','ForeArm'),('ForeArm','Hand'),('UpLeg','Leg'),('Leg','Foot'),('Hand','HandMiddle1'),('Foot','ToeBase')):
                    if b==k2+part and (part,s) in o:d=nz(o[(part,s)])*(s,1,1);M=arc(M@nz(T[IX[k2+ch]]-T[i]),(B0@d))@M
                if o.get('grip') and b.startswith(k2+'HandMiddle') and b[-1] in'123':M=M@(R1[IX[k2+'Hand']]@rx(0)@R1[IX[k2+'Hand']].T)
            acc[i]=M;W[0,i]=M@R1[i]
        R=np.stack([np.eye(3)]*NB)[None].copy()
        for i in order:R[0,i]=np.swapaxes(W[0,PAR[i]],0,1)@W[0,i] if PAR[i]>=0 else W[0,i]
        hip=np.array(o['hip'],float)[None];W,P=fk(R,hip,off1);ra,rf,rh,la,lf,lh=[I[x] for x in('RightArm','RightForeArm','RightHand','LeftArm','LeftForeArm','LeftHand')]
        if 'gun' in o:# the grip's place and the way the gun points
            g,z,up=o['gun'];Gm=look(z,up);wr=Gm@rqt.T;W=two(W,P,R,ra,rf,rh,(np.array(g,float)-wr@rp)[None],wr[None])
            for b in(ra,rf,rh):R[:,b]=np.swapaxes(W[:,PAR[b]],1,2)@W[:,b]
            W,P=fk(R,hip,off1)
            if o.get('both',1):
                g1=P[:,rh]+(W[:,rh]@rp[:,None])[...,0];G1=W[:,rh]@rqt;W=two(W,P,R,la,lf,lh,g1+G1@REL,G1@HREL)
                for b in(la,lf,lh):R[:,b]=np.swapaxes(W[:,PAR[b]],1,2)@W[:,b]
        Rs.append(R[0]);hs.append(hip[0])
    q=mq(np.array(Rs))
    for f2 in range(1,len(q)):q[f2]=np.where((q[f2]*q[f2-1]).sum(1)[:,None]<0,-q[f2],q[f2])
    clips.append((name,np.linspace(0,dur,n+1),np.array(hs),q));print('%-12s made'%name)
s_,c_=np.sin,np.cos
posed('sit',4.2,12,lambda p:{'hip':(0,.575+.003*s_(p),0),'body':rx(-.10+.012*s_(p))@rz(.012*s_(p+1)),'bend':rx(.055+.012*s_(p)),'neck':ry(.10*s_(p)),'head':rx(.10+.05*s_(p+2)),('UpLeg',1):(.20,.02,1),('UpLeg',-1):(.17,.03,1),('Leg',1):(.05,-1,.16),('Leg',-1):(.02,-1,.04),('Foot',1):(.15,-.42,1),('Foot',-1):(.12,-.42,1),('Arm',1):(.25,-1,.4),('Arm',-1):(.35,-1,.15),'gun':((-.17,.745+.003*s_(p),.215),(.90,.34,.20),(0,1,.35))})
posed('hook',3.6,12,lambda p:{'hip':(.02*s_(p),.925+.004*s_(2*p),0),'body':rz(-.03*s_(p))@rx(.03),'bend':rx(.03+.01*s_(p)),'neck':ry(.12*s_(p+1)),'head':rx(.05),('UpLeg',1):(.16+.02*s_(p),-1,.14),('UpLeg',-1):(.16-.02*s_(p),-1,-.06),('Leg',1):(.05,-1,-.10),('Leg',-1):(.05,-1,-.16),('Foot',1):(.2,-.42,1),('Foot',-1):(.25,-.42,1),('Arm',1):(.42+.03*s_(p),.72,.25),('ForeArm',1):(-.05,1,.12),('Hand',1):(-.1,1,.2),'gun':((-.27,1.02,.17),(.25,-.72,.62),(0,.6,.6)),'both':0})
posed('fall',2.4,12,lambda p:{'hip':(0,.98,0),'body':rz(.05*s_(p))@rx(1.32+.04*s_(2*p)),'bend':rx(-.10+.02*s_(p)),'neck':rx(-.30),'head':rx(-.35),('UpLeg',1):(.42,-1,.10+.05*s_(p)),('UpLeg',-1):(.42,-1,.10-.05*s_(p)),('Leg',1):(.22,-.80,-.85+.10*s_(2*p)),('Leg',-1):(.22,-.80,-.85-.10*s_(2*p+1)),('Foot',1):(.1,-1,-.6),('Foot',-1):(.1,-1,-.6),('Arm',1):(1,.22+.05*s_(p),-.20+.06*s_(2*p)),('Arm',-1):(1,.22-.05*s_(p),-.20+.06*s_(2*p+2)),('ForeArm',1):(.35,1,-.10+.07*s_(3*p)),('ForeArm',-1):(.35,1,-.10+.07*s_(3*p+1)),('Hand',1):(.2,1,-.25),('Hand',-1):(.2,1,-.25)})
posed('hang',3.4,12,lambda p:{'hip':(0,.95,-.02),'body':rz(.05*s_(p))@rx(-.10+.03*s_(p+1)),'bend':rx(.03),'neck':rx(.05),'head':rx(.22+.06*s_(p)),('UpLeg',1):(.14,-1,.30+.07*s_(p)),('UpLeg',-1):(.14,-1,.18-.07*s_(p)),('Leg',1):(.03,-1,-.22+.10*s_(p+1)),('Leg',-1):(.03,-1,-.34-.10*s_(p+1)),('Foot',1):(.1,-1,.7),('Foot',-1):(.1,-1,.7),('Arm',1):(.52,.62,.16),('Arm',-1):(.52,.62,.16),('ForeArm',1):(-.12,1,.02),('ForeArm',-1):(-.12,1,.02),('Hand',1):(-.1,1,.05),('Hand',-1):(-.1,1,.05)})
if len(sys.argv)>1 and sys.argv[1]=='dry':sys.exit()
# --- the file
MAP={'Spine 1':'Spine1','Chest':'Spine2','Jaw':'Head'}
def bone(z):
    if z in IX:return IX[z]
    if z in MAP:return IX[MAP[z]]
    p=z.split('_');k={'L':'Left','R':'Right'}[p[-1]];h=p[0]
    if h in('Index','Middle','Ring','Pinky','Thumb'):return IX[f"{k}Hand{'Thumb' if h=='Thumb' else 'Middle'}{1 if len(p)==2 else int(p[1])+1}"]
    return IX[k+{'Shoulder':'Shoulder','Upper_Arm':'Arm','Lower_Arm':'ForeArm','hand':'Hand','Upper_Leg':'UpLeg','Lower_Leg':'Leg','Foot':'Foot','Toes':'ToeBase'}['_'.join(p[:-1])]]
blob=bytearray();views=[];acc=[]
def add(a,ct,ty,norm=False,tgt=None,mm=False):
    while len(blob)%4:blob.append(0)
    v=dict(buffer=0,byteOffset=len(blob),byteLength=a.nbytes)
    if tgt:v['target']=tgt
    if tgt==34962:v['byteStride']=a.nbytes//len(a)
    blob.extend(a.tobytes());views.append(v);x=dict(bufferView=len(views)-1,componentType=ct,count=len(a),type=ty)
    if norm:x['normalized']=True
    if mm:x['min']=np.atleast_1d(a.min(0)).tolist();x['max']=np.atleast_1d(a.max(0)).tolist()
    acc.append(x);return len(acc)-1
meshes=[];nodes=[];kinds=[]
for i,n in enumerate(NM):nodes.append(dict(name='mixamorig'+n if not n.startswith(('Bone','headfront')) else n,translation=[float(x) for x in off1[i]],rotation=[float(x) for x in rq[i]]))
for i,p in enumerate(PAR):
    if p>=0:nodes[p].setdefault('children',[]).append(i)
ib=np.zeros((NB,4,4),'<f4');
for i in range(NB):m=np.eye(4);m[:3,:3]=R1[i].T;m[:3,3]=-R1[i].T@T[i];ib[i]=m.T
skin=dict(joints=list(range(NB)),inverseBindMatrices=add(ib.reshape(NB,16),5126,'MAT4'),skeleton=I['Hips']);roots=[I['Hips']]
for kind in('para','lad'):
    if not os.path.exists(f'out/{kind}.npz'):continue
    d=np.load(f'out/{kind}.npz');mp=np.array([bone(str(x)) for x in d['names']])
    for l in('','1','2'):
        P,N,UV,F,Jx,W=[d[q+l] for q in('P','N','UV','I','J','W')];Jx=mp[Jx];n=len(P);assert n<65536
        w=np.zeros((n,NB));np.add.at(w,(np.arange(n)[:,None],Jx),W);top=np.argsort(-w,1)[:,:4];tw=np.take_along_axis(w,top,1);tw/=tw.sum(1,keepdims=True);q=np.round(tw*255).astype(int);q[:,0]+=255-q.sum(1)
        uv=UV
        at=dict(POSITION=add(P.astype('<f4'),5126,'VEC3',tgt=34962,mm=True),NORMAL=add(np.concatenate([np.round(np.clip(N,-1,1)*127),np.zeros((n,1))],1).astype('i1'),5120,'VEC3',True,34962),TEXCOORD_0=add(np.round(np.clip(uv,0,1)*65535).astype('<u2'),5123,'VEC2',True,34962),JOINTS_0=add(top.astype('u1'),5121,'VEC4',False,34962),WEIGHTS_0=add(q.astype('u1'),5121,'VEC4',True,34962))
        meshes.append(dict(name=kind+(l or '0'),primitives=[dict(attributes=at,indices=add(F.astype('<u2').ravel(),5123,'SCALAR',tgt=34963),material=0)]));nodes.append(dict(name=kind+(l or '0'),mesh=len(meshes)-1,skin=0));roots.append(len(nodes)-1);print(kind,l,n,len(F))
    a=Image.open(f'out/{kind}_a.png');a.save(WWW+kind+'_a.webp',quality=84,method=6,exact=True,alpha_quality=80);Image.open(f'out/{kind}_n.png').convert('RGB').save(WWW+kind+'_n.webp',quality=82,method=6)
# the rifle in the right hand
pr=[]
for g,(cx,mt,ro) in zip(D['G'],((.055,.42,.54),(.105,.62,.4),(.2,.6,.4),(.03,.1,.6))):
    v=np.array(g['v'],'<f4').reshape(-1,3);ix=np.array(g['i'] if g['i'] else range(len(v)))
    k=np.round(v,4);u,inv=np.unique(k,axis=0,return_inverse=True);f=inv.ravel()[ix].reshape(-1,3);f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])];fn=np.cross(u[f[:,1]]-u[f[:,0]],u[f[:,2]]-u[f[:,0]]);p=u[f].reshape(-1,3);nn=np.repeat(fn/(np.linalg.norm(fn,axis=1,keepdims=True)+1e-12),3,0)
    key=np.concatenate([np.round(p,4),np.round(nn,1)],1);_,fi,iv=np.unique(key,axis=0,return_index=True,return_inverse=True);p,nn=p[fi],nn[fi];iv=iv.ravel()
    c=[((g['c']>>s)&255)/255 for s in(16,8,0)];pr.append(dict(attributes=dict(POSITION=add(p.astype('<f4'),5126,'VEC3',tgt=34962,mm=True),NORMAL=add(np.concatenate([np.round(nn*127),np.zeros((len(p),1))],1).astype('i1'),5120,'VEC3',True,34962)),indices=add(iv.astype('<u2') if len(p)<65536 else iv.astype('<u4'),5123 if len(p)<65536 else 5125,'SCALAR',tgt=34963),material=len(pr)+1))
meshes.append(dict(name='rifle',primitives=pr));nodes.append(dict(name='rifle',mesh=len(meshes)-1,translation=[float(x) for x in rp],rotation=D['rifle'][3:7],scale=[D['rifle'][7]]*3));nodes[I['RightHand']].setdefault('children',[]).append(len(nodes)-1)
mats=[dict(name='para',pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.9))]+[dict(name=f'gun{i}',pbrMetallicRoughness=dict(baseColorFactor=[c,c,c*1.03,1],metallicFactor=m,roughnessFactor=r)) for i,(c,m,r) in enumerate(((.055,.42,.54),(.105,.62,.4),(.2,.6,.4),(.03,.1,.6)))]
anims=[]
for n,t,h,q in clips:
    ti=add(t.astype('<f4'),5126,'SCALAR',mm=True);s=[dict(input=ti,output=add(h.astype('<f4'),5126,'VEC3'),interpolation='LINEAR')];c=[dict(sampler=0,target=dict(node=I['Hips'],path='translation'))]
    for i in range(NB):
        if NM[i].startswith(('Bone','headfront','HeadTop')) or NM[i].endswith(('Toe_End','4')):continue
        a=np.round(q[:,i]*32767).astype('<i2')
        if np.abs(a-a[0]).max()<30:s.append(dict(input=add(t[[0,-1]].astype('<f4'),5126,'SCALAR',mm=True),output=add(a[[0,0]],5122,'VEC4',True)))
        else:s.append(dict(input=ti,output=add(a,5122,'VEC4',True)))
        c.append(dict(sampler=len(s)-1,target=dict(node=i,path='rotation')))
    anims.append(dict(name=n,samplers=s,channels=c))
while len(blob)%4:blob.append(0)
j=json.dumps(dict(asset=dict(version='2.0',generator='rig2'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=roots)],nodes=nodes,meshes=meshes,skins=[skin],materials=mats,animations=anims,buffers=[dict(byteLength=len(blob))],bufferViews=views,accessors=acc),separators=(',',':')).encode();j+=b' '*(-len(j)%4)
open(WWW+'para.glb','wb').write(struct.pack('<4sII',b'glTF',2,20+len(j)+8+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
print({f:os.path.getsize(WWW+f)//1024 for f in sorted(os.listdir(WWW)) if f.startswith(('para','lad'))})
