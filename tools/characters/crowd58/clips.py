#!/usr/bin/env python3
"""clips.py OUT_DIR : every recorded move on to one small shared skeleton (21 bones), as crowd58.bin / crowd58.json.
Sources: the CMU motion library, the 100STYLE walks (CC BY 4.0, Mason, Starke, Komura) and the game's own Meshy clips."""
import json,struct,sys,os,re,numpy as np
from scipy.spatial.transform import Rotation as Ro
B=['pelvis','spine','chest','neck','head','clavL','armL','foreL','handL','clavR','armR','foreR','handR','thighL','shinL','footL','toeL','thighR','shinR','footR','toeR']
PAR=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,15,0,17,18,19]
J=np.array([[0,.95,0],[0,1.06,-.008],[0,1.24,-.015],[0,1.495,-.02],[0,1.58,0],[.035,1.42,-.01],[.2,1.43,-.01],[.225,1.165,-.03],[.235,.905,0],[-.035,1.42,-.01],[-.2,1.43,-.01],[-.225,1.165,-.03],[-.235,.905,0],
 [.092,.93,0],[.098,.505,.012],[.1,.085,-.02],[.1,.03,.1],[-.092,.93,0],[-.098,.505,.012],[-.1,.085,-.02],[-.1,.03,.1]],float)
I={b:i for i,b in enumerate(B)}
HANDT=np.array([[.24,.75,.02],[-.24,.75,.02]])
CMU=dict(pelvis='root',spine='upperback',chest='thorax',neck='lowerneck',head='head',clavL='lclavicle',armL='lhumerus',foreL='lradius',handL='lhand',clavR='rclavicle',armR='rhumerus',foreR='rradius',handR='rhand',
 thighL='lfemur',shinL='ltibia',footL='lfoot',toeL='ltoes',thighR='rfemur',shinR='rtibia',footR='rfoot',toeR='rtoes',tipL='lfingers_end',tipR='rfingers_end')
STY=dict(pelvis='Hips',spine='Chest2',chest='Chest4',neck='Neck',head='Head',clavL='LeftCollar',armL='LeftShoulder',foreL='LeftElbow',handL='LeftWrist',clavR='RightCollar',armR='RightShoulder',foreR='RightElbow',handR='RightWrist',
 thighL='LeftHip',shinL='LeftKnee',footL='LeftAnkle',toeL='LeftToe',thighR='RightHip',shinR='RightKnee',footR='RightAnkle',toeR='RightToe',tipL='LeftWrist_end',tipR='RightWrist_end')
CAL=dict(pelvis='Hips',spine='Spine01',chest='Spine02',neck='Neck',head='Head',clavL='L_Clavicle',armL='L_Upperarm',foreL='L_Forearm',handL='L_Hand',clavR='R_Clavicle',armR='R_Upperarm',foreR='R_Forearm',handR='R_Hand',
 thighL='LeftUpLeg',shinL='LeftLeg',footL='LeftFoot',toeL='LeftToeBase',thighR='RightUpLeg',shinR='RightLeg',footR='RightFoot',toeR='RightToeBase',tipL='L_Mid3',tipR='R_Mid3')
TRI=dict(pelvis='Hip',spine='Spine01',chest='Spine02',neck='NeckTwist01',head='Head',clavL='L_Clavicle',armL='L_Upperarm',foreL='L_Forearm',handL='L_Hand',clavR='R_Clavicle',armR='R_Upperarm',foreR='R_Forearm',handR='R_Hand',
 thighL='L_Thigh',shinL='L_Calf',footL='L_Foot',toeL='L_ToeBase',thighR='R_Thigh',shinR='R_Calf',footR='R_Foot',toeR='R_ToeBase',tipL='L_Mid1',tipR='R_Mid1')
FPS=30
_g={}
def glb(f):
    if f in _g: return _g[f]
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bb=b[28+n:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1',5122:'<i2',5120:'i1'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        o=v.get('byteOffset',0)+a.get('byteOffset',0);z=np.dtype(d).itemsize*k;st=v.get('byteStride',0) or z
        x=(np.frombuffer(bb,d,a['count']*k,o) if st==z else np.lib.stride_tricks.as_strided(np.frombuffer(bb,'u1',st*(a['count']-1)+z,o),(a['count'],z),(st,1)).copy().view(d)).reshape(-1,k).astype(float)
        if a.get('normalized'): x=np.maximum(x/{5123:65535,5121:255,5122:32767,5120:127}[a['componentType']],-1)
        return x
    _g[f]=(j,acc);return j,acc
def glb_rest(f):
    j,acc=glb(f);N=j['nodes'];s=j['skins'][0];M=np.linalg.inv(acc(s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1))
    R={};P={}
    for i,m in zip(s['joints'],M):
        q=m[:3,:3];q=q/np.linalg.norm(q,axis=0);R[N[i]['name']]=q;P[N[i]['name']]=m[:3,3]
    return R,P
def glb_clip(f,name=None):
    j,acc=glb(f);N=j['nodes'];an=j['animations'][0] if name is None else next(a for a in j['animations'] if a['name']==name)
    par={c:i for i,n in enumerate(N) for c in n.get('children',[])};S=an['samplers'];T=max(acc(s['input']).max() for s in S);t=np.arange(0,T+1e-6,1/FPS);F=len(t);tr={}
    for c in an['channels']:
        s=S[c['sampler']];x=acc(s['input'])[:,0];y=acc(s['output']);k=c['target']['path'];i=c['target']['node']
        a=np.clip(np.searchsorted(x,t,'right')-1,0,len(x)-1);b=np.minimum(a+1,len(x)-1);w=np.where(x[b]>x[a],(t-x[a])/np.maximum(x[b]-x[a],1e-9),0).clip(0,1)[:,None]
        A,Bq=y[a],y[b]
        if k=='rotation': Bq=np.where((A*Bq).sum(1,keepdims=True)<0,-Bq,Bq)
        tr[i,k]=A+(Bq-A)*w
    W={}
    def world(i):
        if i in W: return W[i]
        n=N[i];sc=np.array(n.get('scale',[1,1,1]),float)
        if (i,'scale') in tr: sc=tr[i,'scale'][0]
        t3=tr.get((i,'translation'),np.tile(n.get('translation',[0,0,0]),(F,1)));q=tr.get((i,'rotation'),np.tile(n.get('rotation',[0,0,0,1]),(F,1)))
        L=Ro.from_quat(q).as_matrix()
        if i in par: pr,pp,ps=world(par[i])
        else: pr,pp,ps=np.tile(np.eye(3),(F,1,1)),np.zeros((F,3)),1.
        W[i]=(pr@L,pp+np.einsum('fij,fj->fi',pr,t3*ps),ps*sc[0]);return W[i]
    R={};P={}
    for i,n in enumerate(N):
        r,p,_=world(i);R[n.get('name')]=r;P[n.get('name')]=p
    return R,P,F
def bvh(f):
    if f in _g: return _g[f]
    L=open(f).read().split('MOTION')
    st=[];J_=[];cur=None;C=[]
    for ln in L[0].splitlines():
        w=ln.split()
        if not w: continue
        if w[0] in('ROOT','JOINT'): J_.append([w[1],st[-1] if st else -1,None,0]);cur=len(J_)-1
        elif w[0]=='End': J_.append([J_[st[-1]][0]+'_end',st[-1],None,0]);cur=len(J_)-1
        elif w[0]=='{': st.append(cur)
        elif w[0]=='}': st.pop()
        elif w[0]=='OFFSET': J_[cur][2]=np.array(list(map(float,w[1:4])))/100
        elif w[0]=='CHANNELS': J_[cur][3]=int(w[1]);C.append((cur,w[2:]))
    m=L[1].split('\n');ft=float([x for x in m[:4] if 'Frame Time' in x][0].split(':')[1]);D=np.array([list(map(float,x.split())) for x in m if len(x.split())>20]);k=max(1,round(1/FPS/ft));D=D[::k];F=len(D)
    loc=[np.tile(np.eye(3),(F,1,1)) for _ in J_];off=[np.tile(x[2],(F,1)) for x in J_];c=0
    for ji,ch in C:
        v={h:D[:,c+i] for i,h in enumerate(ch)};c+=len(ch)
        if 'Xposition' in v: off[ji]=np.stack([v['Xposition'],v['Yposition'],v['Zposition']],1)/100
        o=[h[0] for h in ch if h.endswith('rotation')];loc[ji]=Ro.from_euler(''.join(o),np.stack([v[a+'rotation'] for a in o],1),degrees=True).as_matrix()
    R={};P={};R0={};P0={}
    for i,(n,p,o,_) in enumerate(J_):
        if p<0: R[n]=loc[i];P[n]=off[i];P0[n]=o*0
        else: q=J_[p][0];R[n]=R[q]@loc[i];P[n]=P[q]+np.einsum('fij,fj->fi',R[q],off[i]);P0[n]=P0[q]+o
        R0[n]=np.eye(3)
    _g[f]=(R0,P0,R,P,F);return _g[f]
def arc(u,v):
    u=u/np.linalg.norm(u);v=v/np.linalg.norm(v);c=u@v;x=np.cross(u,v);s=np.linalg.norm(x)
    if s<1e-8: return np.eye(3)
    return Ro.from_rotvec(x/s*np.arctan2(s,c)).as_matrix()
KID=dict(armL='foreL',foreL='handL',handL='tipL',armR='foreR',foreR='handR',handR='tipR',thighL='shinL',shinL='footL',thighR='shinR',shinR='footR')
def fk(D,root):
    F=len(D);P=np.zeros((F,21,3));P[:,0]=root
    for i in range(1,21): p=PAR[i];P[:,i]=P[:,p]+np.einsum('fij,j->fi',D[:,p],J[i]-J[p])
    return P
def retarget(R0,P0,R,P,F,M):
    """model-space turns of every bone from the shared rest pose, and where the hips are"""
    D=np.zeros((F,21,3,3))
    for b,i in I.items():
        d=R[M[b]]@R0[M[b]].T
        if b in KID:
            k=KID[b];ds=P0[M[k]]-P0[M[b]];dt=(HANDT[0 if k=='tipL' else 1] if k[:3]=='tip' else J[I[k]])-J[i];d=d@arc(dt,ds)
        D[:,i]=d
    ln=lambda a,b:np.linalg.norm(P0[M[a]]-P0[M[b]])
    s=(np.linalg.norm(J[14]-J[13])+np.linalg.norm(J[15]-J[14]))/((ln('thighL','shinL')+ln('shinL','footL')+ln('thighR','shinR')+ln('shinR','footR'))/2)
    hip=(P[M['thighL']]+P[M['thighR']])/2*s;hc=(J[13]+J[17])/2-J[0];root=hip-np.einsum('fij,j->fi',D[:,0],hc)
    return D,root
def smooth(x,n):
    if n<2: return x
    k=np.hanning(n+2)[1:-1];k/=k.sum();y=np.pad(x,((n,n),(0,0)),'edge');return np.stack([np.convolve(y[:,i],k,'same') for i in range(x.shape[1])],1)[n:-n]
def yaw(D):
    f=D[:,0,:,2];return np.unwrap(np.arctan2(f[:,0],f[:,2]))
def turn(a):
    c,s=np.cos(a),np.sin(a);o=np.zeros_like(a);l=np.ones_like(a);return np.stack([np.stack([c,o,s],-1),np.stack([o,l,o],-1),np.stack([-s,o,c],-1)],-2)
def load(src):
    if src.startswith('cmu/'): R0,P0=glb_rest(src+'.glb');R,P,F=glb_clip(src+'.glb');return R0,P0,R,P,F,CMU
    if src.startswith('bvh/'): return (*bvh(src+'.bvh'),STY)
    f,c=src.split(':');f='/home/user/Weedgame/www/characters/'+f+'.glb';R0,P0=glb_rest(f);R,P,F=glb_clip(f,c);return R0,P0,R,P,F,(CAL if 'cal' in f else TRI)
def flat(D,root,ground=True):
    P=fk(D,root)
    if ground:
        lo=np.minimum(np.minimum(P[:,15,1]-J[15,1],P[:,16,1]-J[16,1]),np.minimum(P[:,19,1]-J[19,1],P[:,20,1]-J[20,1]));root=root.copy();root[:,1]-=np.percentile(lo,12)
    return root
def mats(q): return Ro.from_quat(q.reshape(-1,4)).as_matrix().reshape(*q.shape[:-1],3,3)
def quats(D):
    q=Ro.from_matrix(D.reshape(-1,3,3)).as_quat().reshape(*D.shape[:2],4)
    for f in range(1,len(q)): q[f]*=np.where((q[f]*q[f-1]).sum(-1,keepdims=True)<0,-1,1)
    return q
def nl(a,b,w):
    b=np.where((a*b).sum(-1,keepdims=True)<0,-b,b);x=a+(b-a)*w;return x/np.linalg.norm(x,axis=-1,keepdims=True)
def loop(Dl,ro,lo,hi,k,pen=None,step=1,mn=0,mx=None):
    """the best stretch to repeat: how alike its two ends are, pose and movement"""
    P=fk(Dl,ro-ro*[1,0,1]);X=P[:,[0,4,7,8,11,12,14,15,16,18,19,20]].reshape(len(P),-1);V=np.gradient(X,axis=0)*6;Z=np.c_[X,V];best=(1e9,0,0);mx=mx or len(Z)
    for L in range(lo,hi+1):
        a=np.arange(max(k,mn),min(len(Z),mx)-L-1,step)
        if not len(a): continue
        c=np.sqrt(((Z[a]-Z[a+L])**2).sum(1)/12)
        if pen is not None: c=c+pen[a+L]-pen[a] if pen.ndim==1 else c+pen[0][a,None][:,0]
        i=c.argmin()
        if c[i]<best[0]: best=(c[i],a[i],L)
    return best
def seam(q,ro,a,L,k):
    q0=q[a:a+L].copy();r0=ro[a:a+L].copy();w=(np.arange(1,k+1)/(k+1));w=(w*w*(3-2*w))
    q0[L-k:]=nl(q[a+L-k:a+L],q[a-k:a],w[:,None,None]);r0[L-k:]=r0[L-k:]*(1-w[:,None])+ro[a-k:a]*w[:,None];return q0,r0
OUT={}
def stretch(q,r,leg,arm):
    """a longer stride or a bigger arm swing: each limb's swing about its middle, more or less of it"""
    q=q.copy()
    def reach(p): z=p[:,15,2]-p[:,19,2];return np.percentile(z,97)-np.percentile(z,3)
    p0=fk(mats(q),r);d=reach(p0);lo=lambda p:np.minimum(p[:,15,1],p[:,19,1])
    for bs,k in(((13,14,17,18,15,19),leg),((6,7,10,11,8,12),arm)):
        for b in bs:
            x=q[:,b];m=x.mean(0);m/=np.linalg.norm(m);M=Ro.from_quat(m);e=(Ro.from_quat(x)*M.inv()).as_rotvec();kk=1+(k-1)*(.35 if b in(15,19) else 1);y=(Ro.from_rotvec(e*kk)*M).as_quat();q[:,b]=np.where((y*x).sum(1,keepdims=True)<0,-y,y)
    p1=fk(mats(q),r);r=r.copy();r[:,1]+=smooth((lo(p0)-lo(p1))[:,None],3)[:,0];return q,r,reach(p1)/d
def walk(name,src,lo,hi,t0=0,t1=None,leg=1,arm=1):
    """a walk or run: straight on, in step with itself, the ground taken out of it"""
    D,root=retarget(*load(src));root=flat(D,root);n=max(9,int(.55*(lo+hi)/2)|1);path=smooth(root[:,[0,2]],n);v=np.gradient(path,axis=0)*FPS;sp=np.linalg.norm(v,axis=1);h=np.unwrap(np.arctan2(v[:,0],v[:,1]))
    h=smooth(h[:,None],n)[:,0];Y=turn(-h);Dl=Y[:,None]@D;rel=np.c_[root[:,0]-path[:,0],root[:,1],root[:,2]-path[:,1]];rel=np.einsum('fij,fj->fi',Y,rel)
    top=np.percentile(sp,88);bad=np.maximum(0,np.abs(np.gradient(h))*FPS-.3)*.35+np.maximum(0,1-sp/top)*.5;cum=np.r_[0,np.cumsum(bad)][:len(bad)]/FPS*.5
    c,a,L=loop(Dl,rel,lo,hi,6,cum,1,int(t0*FPS),t1 and int(t1*FPS));q,r=seam(quats(Dl),rel,a,L,6);r[:,[0,2]]-=r[:,[0,2]].mean(0);k=1
    if leg!=1 or arm!=1: q,r,k=stretch(q,r,leg,arm)
    OUT[name]=dict(q=q,r=r,speed=float(sp[a:a+L].mean())*k,loop=1);print(f'{name:14s} {L/FPS:.2f}s speed {OUT[name]["speed"]:.2f} fit {c:.3f} at {a/FPS:.1f}')
def stand(name,src,lo,hi,t0=0,t1=None,k=10,face=True):
    """standing about: the feet stay where they are"""
    D,root=retarget(*load(src));root=flat(D,root);a0=int(t0*FPS);a1=int(t1*FPS) if t1 else len(D);y=np.median(yaw(D)[a0:a1]) if face else 0;Y=turn(np.full(len(D),-y));Dl=Y[:,None]@D;c0=np.median(root[a0:a1],0)*[1,0,1];rel=np.einsum('fij,fj->fi',Y,root-c0)
    P=fk(Dl,rel);Z=np.c_[P[:,[0,4,8,12,15,19]].reshape(len(P),-1)];best=(9,a0+k,0)
    for L in range(int(lo*FPS),int(hi*FPS)+1,2):
        a=np.arange(a0+k,a1-L-1,2)
        if len(a):
            c=np.sqrt(((Z[a]-Z[a+L])**2).sum(1)/6);i=c.argmin()
            if c[i]<best[0]: best=(c[i],a[i],L)
    c,a,L=best;q,r=seam(quats(Dl),rel,a,L,k);r[:,[0,2]]-=np.median(r[:,[0,2]],0);OUT[name]=dict(q=q,r=r,speed=0,loop=1);print(f'{name:14s} {L/FPS:.2f}s fit {c:.3f} at {a/FPS:.1f}')
def pair(n1,n2,s1,s2,lo,hi,t0=0,t1=None,k=14,rnd=1):
    """two people together, recorded together: both in one frame, its middle between them, +z from the first to the second"""
    A=retarget(*load(s1));Bb=retarget(*load(s2));N=min(len(A[0]),len(Bb[0]));t1=int((t1 or N/FPS)*FPS);t0=int(t0*FPS);S=[]
    pa=np.median(A[1][t0:t1],0);pb=np.median(Bb[1][t0:t1],0)
    if np.hypot(*(pb-pa)[[0,2]])<.7: w=np.hypot(*(Bb[1][:N]-A[1][:N])[:,[0,2]].T);f=t0+w[t0:t0+30].argmax();pa,pb=A[1][f],Bb[1][f]
    mid=(A[1][t0:t1].mean(0)+Bb[1][t0:t1].mean(0))/2*[1,0,1];y=np.arctan2(pb[0]-pa[0],pb[2]-pa[2]);Y=turn(np.full(N,-y))
    for D,root in(A,Bb): D=D[:N];root=flat(D,root[:N]);S.append((Y[:,None]@D,np.einsum('fij,fj->fi',Y,root-mid)))
    if rnd:
        Z=np.concatenate([fk(d,r)[:,[0,4,8,12,15,19]].reshape(N,-1) for d,r in S],1);best=(9,t0+k,0)
        for L in range(int(lo*FPS),int(hi*FPS)+1):
            a=np.arange(t0+k,t1-L-1)
            if len(a):
                c=np.sqrt(((Z[a]-Z[a+L])**2).sum(1)/12)-L/FPS*.012;i=c.argmin()
                if c[i]<best[0]: best=(c[i],a[i],L)
        c,a,L=best
    else: c,a,L=0,t0,t1-t0
    for n,(d,r) in zip((n1,n2),S):
        q,rr=seam(quats(d),r,a,L,k) if rnd else (quats(d)[a:a+L],r[a:a+L]);OUT[n]=dict(q=q,r=rr,speed=0,loop=rnd,pair=1);print(f'{n:14s} {L/FPS:.2f}s fit {c:.3f} at {a/FPS:.1f} wander {np.ptp(rr[:,0]):.1f} x {np.ptp(rr[:,2]):.1f}')
def once(name,src,t0=0,t1=None,ground=True,keep=False,face=None,loop_=0,speed=0,inplace=False):
    """played once: starts at the person's own spot"""
    D,root=retarget(*load(src));root=flat(D,root,ground);a0=int(t0*FPS);a1=int(t1*FPS)+1 if t1 else len(D);D=D[a0:a1];root=root[a0:a1];y=yaw(D)[0] if face is None else face;Y=turn(np.full(len(D),-y));D=Y[:,None]@D;r=np.einsum('fij,fj->fi',Y,root-root[0]*[1,0,1])
    if inplace: r[:,[0,2]]=0
    q=quats(D)
    if loop_: k=loop_;w=np.arange(1,k+1)/(k+1);L=len(q)-k;q2=q[:L].copy();r2=r[:L].copy();q2[:k]=nl(q[L:L+k],q[:k],w[:,None,None]);r2[:k]=r[L:L+k]*(1-w[:,None])+r[:k]*w[:,None];q,r=q2,r2
    OUT[name]=dict(q=q,r=r,speed=speed,loop=1 if loop_ else 0);print(f'{name:14s} {len(q)/FPS:.2f}s once' if not loop_ else f'{name:14s} {len(q)/FPS:.2f}s round')
def slow(*names):
    for n in names:
        if n in OUT: c=OUT[n];L=len(c['q'])//2*2;c['q']=c['q'][:L:2];c['r']=c['r'][:L:2];c['fps']=15
def save(out):
    m=[];b=b'';f=0
    for n,c in OUT.items():
        q=c['q'];r=c['r'];q=q/np.linalg.norm(q,axis=-1,keepdims=True);b+=np.concatenate([np.round(q*32767).astype('<i2').reshape(len(q),-1),np.round(r*8000).clip(-32767,32767).astype('<i2')],1).tobytes();m.append([n,f,len(q),round(c['speed'],3),c['loop'],c.get('fps',30),c.get('pair',0)]);f+=len(q)
    open(f'{out}/crowd58.bin','wb').write(b);json.dump(dict(fps=FPS,bones=B,parents=PAR,joints=J.round(4).tolist(),row=87,clips=m,credit=['The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.','100STYLE dataset, Ian Mason, Sebastian Starke and Taku Komura, CC BY 4.0']),open(f'{out}/crowd58.json','w'),separators=(',',':'));print(f'{len(m)} moves, {f/FPS:.0f} s, {len(b)/1e6:.2f} MB')
if __name__=='__main__':
    import pickle
    C=pickle.load(open('cache.pkl','rb')) if os.path.exists('cache.pkl') else {}
    def memo(fn):
        def g(*a,**k):
            key=(fn.__name__,a,tuple(sorted(k.items())))
            if key not in C:
                old=set(OUT)
                try: fn(*a,**k)
                except Exception as e: print('!!',a[0],type(e).__name__,str(e)[:120]);return
                C[key]={n:OUT[n] for n in OUT if n not in old}
            OUT.update({n:dict(v) for n,v in C[key].items()})
        return g
    walk,stand,pair,once=map(memo,(walk,stand,pair,once))
    exec(open('moves.py').read());pickle.dump(C,open('cache.pkl','wb'));save(sys.argv[1])
