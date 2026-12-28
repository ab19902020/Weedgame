# Sculpts animals from smoothly joined bones and muscles (a distance field), then makes a light mesh with joints, coat weights, hair and baked shade.
# x to the animal's left, y up, z forward, metres, feet at 0.
# Parts: 0 body, 1/2 front legs left/right, 3/4 hind legs, 5 neck and head, 6 tail, 7/8 spread wings, 9 folded wings, 11 bird tail. Every part but the body has up to 4 bones.
import numpy as np,json,math
from numba import njit,prange
from skimage.measure import marching_cubes
import fast_simplification as fs
import scipy.sparse as sp
from scipy.sparse.csgraph import connected_components
@njit(fastmath=True,cache=True)
def one(q,x,y,z):
    if q[13]>.5:x=abs(x)
    dx=x-q[1];dy=y-q[2];dz=z-q[3]
    u=dx*q[16]+dy*q[17]+dz*q[18];v=dx*q[19]+dy*q[20]+dz*q[21];w=dx*q[22]+dy*q[23]+dz*q[24]
    if q[0]<.5:
        L=q[25];t=min(max(w,0.),L);s=t/L if L>0 else 0.;r1=q[7]+(q[9]-q[7])*s;r2=q[8]+(q[10]-q[8])*s;r3=min(r1,r2)*q[15];w=w-t
    else:r1=q[7];r2=q[8];r3=q[9]
    a=u/r1;b=v/r2;c=w/r3;k0=math.sqrt(a*a+b*b+c*c)
    if k0<1e-6:return -min(r1,min(r2,r3))
    a/=r1;b/=r2;c/=r3;return k0*(k0-1.)/math.sqrt(a*a+b*b+c*c)
@njit(fastmath=True,cache=True)
def field(Q,x,y,z):
    d=1e9
    for i in range(Q.shape[0]):
        q=Q[i];e=one(q,x,y,z);k=q[11]
        if q[12]>0:
            if d>1e8:d=e
            else:
                h=max(k-abs(d-e),0.)/k;d=min(d,e)-h*h*k*.25
        else:
            h=max(k-abs(d+e),0.)/k;d=max(d,-e)+h*h*k*.25
    return d
@njit(parallel=True,fastmath=True,cache=True)
def grid(Q,X,Y,Z):
    # full detail only in blocks close to the skin
    o=np.empty((len(X),len(Y),len(Z)),np.float32);B=8;h=X[1]-X[0];nb=(len(X)+B-1)//B;R=h*B*2.4
    for bi in prange(nb):
        i0=bi*B;i1=min(len(X),i0+B)
        for j0 in range(0,len(Y),B):
            j1=min(len(Y),j0+B)
            for k0 in range(0,len(Z),B):
                k1=min(len(Z),k0+B);d=field(Q,X[i0]+h*(B-1)/2,Y[j0]+h*(B-1)/2,Z[k0]+h*(B-1)/2)
                if abs(d)>R:
                    for i in range(i0,i1):
                        for j in range(j0,j1):
                            for k in range(k0,k1):o[i,j,k]=d
                else:
                    for i in range(i0,i1):
                        for j in range(j0,j1):
                            for k in range(k0,k1):o[i,j,k]=field(Q,X[i],Y[j],Z[k])
    return o
@njit(parallel=True,fastmath=True,cache=True)
def at(Q,P):
    o=np.empty(len(P))
    for i in prange(len(P)):o[i]=field(Q,P[i,0],P[i,1],P[i,2])
    return o
@njit(parallel=True,fastmath=True,cache=True)
def each(Q,P):
    o=np.empty((len(P),Q.shape[0]))
    for i in prange(len(P)):
        for j in range(Q.shape[0]):o[i,j]=one(Q[j],P[i,0],P[i,1],P[i,2])
    return o
@njit(fastmath=True,cache=True)
def snap1(Q,x,y,z,h):
    gx=gy=gz=0.
    for i in range(13):
        d=field(Q,x,y,z);gx=(field(Q,x+h,y,z)-field(Q,x-h,y,z))/(2*h);gy=(field(Q,x,y+h,z)-field(Q,x,y-h,z))/(2*h);gz=(field(Q,x,y,z+h)-field(Q,x,y,z-h))/(2*h)
        if i==12:break
        k=d/max(gx*gx+gy*gy+gz*gz,.3)*.8;x-=k*gx;y-=k*gy;z-=k*gz
    return x,y,z,gx,gy,gz
def st(a,b,x):
    t=np.clip((np.asarray(x,float)-a)/(b-a),0,1);return t*t*(3-2*t)
def unit(v):
    v=np.asarray(v,float);n=np.linalg.norm(v,axis=-1,keepdims=True);return v/np.maximum(n,1e-12)
def hsh(i):
    i=np.asarray(i,np.int64);n=(i*374761393+668265263)&0xffffffff;n=((n^(n>>13))*1274126177)&0xffffffff;return ((n^(n>>16))&0xffffff)/0xffffff
def noise(P,f,s=0):
    p=P*f+17.3*s+100;i=np.floor(p).astype(np.int64);t=p-i;t=t*t*(3-2*t);o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):o=o+hsh((i[:,0]+a)*73856093^(i[:,1]+b)*19349663^(i[:,2]+c)*83492791)*(t[:,0] if a else 1-t[:,0])*(t[:,1] if b else 1-t[:,1])*(t[:,2] if c else 1-t[:,2])
    return o
class Model:
    def __init__(s,name):
        s.name=name;s.q=[];s.tag=[];s.bone=[];s.flow=[];s.k=.03;s.x=[];s.J={};s.hair=.01;s.paint=None;s.eyes=[];s.const={};s.fur=None;s.boost=2.;s.near=4200;s.far=420;s.hb=.5;s.div=330
    def _frame(s,w,e=None):
        w=np.array(w,float);n=np.linalg.norm(w);w=w/n if n>1e-9 else np.array([0,0,1.]);x=np.array([1.,0,0]) if e is None else np.array(e,float);u=x-w*(x@w)
        if np.linalg.norm(u)<.2:u=np.array([0,1.,0])-w*w[1]
        u/=np.linalg.norm(u);return u,np.cross(w,u),w,n
    def seg(s,a,b,ra,rb=None,part=0,bone=0,k=None,mir=False,cut=False,cap=1.,tag='',e=None,flow=None):
        rb=ra if rb is None else rb;ra=(ra,ra) if np.isscalar(ra) else ra;rb=(rb,rb) if np.isscalar(rb) else rb;u,v,w,n=s._frame(np.subtract(b,a),e)
        s.q.append([0,*a,*b,*ra,*rb,k or s.k,-1 if cut else 1,mir,part,cap,*u,*v,*w,n]);s.tag.append(tag);s.bone.append(bone);s.flow.append(flow if flow is not None else (-w if part in(0,5) else w));return s
    def chain(s,pts,part=0,bone=0,k=None,mir=False,tag='',cap=1.,flow=None):
        for i,(a,b) in enumerate(zip(pts[:-1],pts[1:])):s.seg(a[:3],b[:3],tuple(a[3:5]),tuple(b[3:5]),part,bone[i] if hasattr(bone,'__len__') else bone,(k or s.k)*(1 if i==0 else .3),mir,tag=tag,cap=cap,flow=flow)
        return s
    def ell(s,c,r,part=0,bone=0,k=None,mir=False,pitch=0,yaw=0,roll=0,cut=False,tag='',flow=None):
        cp,sp_,cy,sy,cr,sr=math.cos(pitch),math.sin(pitch),math.cos(yaw),math.sin(yaw),math.cos(roll),math.sin(roll)
        R=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cp,-sp_],[0,sp_,cp]])@np.array([[cr,-sr,0],[sr,cr,0],[0,0,1]]);r=(r,)*3 if np.isscalar(r) else r
        s.q.append([1,*c,0,0,0,r[0],r[1],r[2],0,k or s.k,-1 if cut else 1,mir,part,1,*R[:,0],*R[:,1],*R[:,2],0]);s.tag.append(tag);s.bone.append(bone);s.flow.append(flow if flow is not None else ((0,-.25,-1) if part in(0,5) else (0,-1,0) if part<5 else (0,0,-1)));return s
    def scale(s,f):
        # whole animal bigger or smaller, before the mesh is made
        for q in s.q:
            for i in(1,2,3,4,5,6,7,8,9,10,11,25):q[i]*=f
        for k,v in s.J.items():s.J[k]=[tuple(np.array(j)*f) for j in v]
        s.sc=getattr(s,'sc',1)*f;s.size*=f;s.head=tuple(np.array(s.head)*f);s.hair*=f**.5;return s
    def Q(s):return np.array(s.q,np.float64)
    def bounds(s,pad):
        lo=np.full(3,1e9);hi=-lo
        for q in s.Q():
            if q[12]<0:continue
            m=max(q[7:11].max(),q[15]*max(q[7],q[8])) if q[0]<.5 else q[7:10].max()
            for p in [q[1:4]]+([q[4:7]] if q[0]<.5 else []):
                for sx in((1,-1) if q[13]>.5 else (1,)):c=p*np.array([sx,1,1]);lo=np.minimum(lo,c-m);hi=np.maximum(hi,c+m)
        return lo-pad,hi+pad
    def grad(s,Q,P,h):
        g=np.empty_like(P)
        for i in range(3):e=np.zeros(3);e[i]=h;g[:,i]=(at(Q,P+e)-at(Q,P-e))/(2*h)
        return g
    def snap(s,p,dirn=None):
        # nearest point of the skin
        r=snap1(s.Q(),float(p[0]),float(p[1]),float(p[2]),s.size*.002);return np.array(r[:3]),unit(np.array(r[3:]))
    def body(s):
        Q=s.Q();cell=s.size/s.div;lo,hi=s.bounds(cell*3);A=[np.arange(lo[i],hi[i],cell) for i in range(3)];V=grid(Q,*A);v,f,_,_=marching_cubes(V,0.,spacing=(cell,)*3);v=v+lo;f=f[:,::-1]
        g=sp.coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(len(v),)*2);n,l=connected_components(g,False);f=f[l[f[:,0]]==np.argmax(np.bincount(l))];u,inv=np.unique(f,return_inverse=True);v=v[u];f=inv.reshape(-1,3);out=[]
        H,R=np.array(s.head[:3]),s.head[3];b0=s.boost
        for n,b in((s.near,b0),(s.far,1+(b0-1)*.6)):
            # the head is blown up before the triangles are shared out and shrunk back after, so it gets more of them
            r=np.linalg.norm(v-H,axis=1);r1=np.where(r<R,r*b,r+(b-1)*R);w=H+(v-H)*(r1/np.maximum(r,1e-9))[:,None]
            a,t=fs.simplify(w.astype(np.float32),f.astype(np.int32),target_count=int(n),agg=5)
            if len(t)>n*1.25 and out:a,t=fs.simplify(p0.astype(np.float32),t0.astype(np.int32),target_count=int(n),agg=7)
            if not out:p0,t0=a.copy(),t.copy()
            a=a.astype(float);r=np.linalg.norm(a-H,axis=1);r1=np.where(r<R*b,r/b,r-(b-1)*R);p=H+(a-H)*(r1/np.maximum(r,1e-9))[:,None]
            for _ in range(3):
                d=at(Q,p);g=s.grad(Q,p,cell);p=p-np.clip(d/np.maximum((g*g).sum(1),.3),-cell*2,cell*2)[:,None]*g
            out.append((p,t.astype(np.int64)))
        return out,cell
    def skin(s,P,F,far):
        # which part and which bones move a point, evened out over the mesh
        Q=s.Q();E=each(Q,P);ok=Q[:,12]>0;par=Q[:,14].astype(int);bon=np.array(s.bone);n=len(P);keys=sorted(set((int(p),int(b)) for p,b,o in zip(par,bon,ok) if o))
        D=np.stack([E[:,ok&(par==p)&(bon==b)].min(1) for p,b in keys],1);h=np.array([s.hb*np.median(Q[ok&(par==p)&(bon==b)][:,7]) for p,b in keys]);m=D.min(1,keepdims=True);W=np.exp(-np.clip((D-m)/np.maximum(h,s.size*.006),0,30))
        W/=W.sum(1,keepdims=True);i=np.r_[F[:,0],F[:,1],F[:,2]];j=np.r_[F[:,1],F[:,2],F[:,0]];A=sp.coo_matrix((np.ones(len(i)*2),(np.r_[i,j],np.r_[j,i])),(n,n)).tocsr();A.data[:]=1;dg=np.maximum(np.asarray(A.sum(1)).ravel(),1)
        for _ in range(1 if far else 4):W=.5*W+.5*(A@W)/dg[:,None]
        part=np.zeros(n,int);w4=np.zeros((n,4));tot={}
        for c,(p,b) in enumerate(keys):
            if p:tot[p]=tot.get(p,0)+W[:,c]
        ps=sorted(tot);T=np.stack([tot[p] for p in ps],1);best=T.argmax(1);bw=W[:,[c for c,(p,b) in enumerate(keys) if p==0]].sum(1)
        for c,(p,b) in enumerate(keys):
            if p:w4[:,b-1]+=np.where(np.array(ps)[best]==p,W[:,c],0)
        part=np.array(ps)[best];s_=w4.sum(1);w4/=np.maximum(s_+bw,1e-6)[:,None];low=s_<.004;part[low]=0;w4[low]=0
        part=np.where(np.isin(part,(1,3))&(P[:,0]<0),part+1,part);fl=np.array([np.asarray(f,float) for f in s.flow]);We=np.exp(-np.clip((E-E[:,ok].min(1,keepdims=True))/(s.size*.02),0,30))*ok;f=We@fl;return part,w4,unit(f),E
    def add(s,P,N,F,part,bone=3,C=None,hair=0.,eye=0.,pup=0.,flow=(0,0,-1),ao=1.,far=True,W=None):
        # extra pieces: ears, eyes, claws, feathers, hair
        n=len(P);g=lambda v:np.broadcast_to(np.asarray(v,float),(n,)).copy();w=np.zeros((n,4))
        if W is not None:w[:]=W
        elif bone:w[:,bone-1]=1
        s.x.append(dict(P=np.asarray(P,float),N=unit(N),F=np.asarray(F,int),part=np.full(n,part),W=w,C=np.zeros((n,4)) if C is None else np.broadcast_to(np.asarray(C,float),(n,4)).copy(),hair=g(hair),eye=g(eye),pup=g(pup),flow=np.broadcast_to(unit(flow),(n,3)).copy(),ao=g(ao),far=far))
def mirror(x,part=None):
    y={k:(v.copy() if isinstance(v,np.ndarray) else v) for k,v in x.items()}
    for k in('P','N','flow'):y[k][:,0]*=-1
    y['F']=y['F'][:,::-1]
    if part is not None:y['part'][:]=part
    return y
def bake_ao(m,P,N,size):
    Q=m.Q();o=np.zeros(len(P))
    for h,w in((.03,.3),(.08,.3),(.18,.4)):h*=size;o+=w*np.clip(1-at(Q,P+N*h)/h,0,1)
    g=np.clip(1-P[:,1]/(size*.5),0,1)*np.clip(-N[:,1],0,1)*.3;return np.clip(1-o*.9-g,0.15,1)
def sheet(C,S,Nn,wid,cup,thick,nt=7,ns=5):
    # a cupped leaf: centre line C(t), side S(t), normal Nn(t), half width wid(t), cup depth, thickness -> two skins
    t=np.linspace(0,1,nt);s=np.linspace(-1,1,ns);P=[];N=[];T=[];SS=[]
    for sd in(1,-1):
        for a in t:
            for b in s:
                w=wid(a);p=C(a)+S(a)*b*w+Nn(a)*(cup(a)*b*b*w)-Nn(a)*(thick*(1-b*b*.8)*(1-a*.7) if sd<0 else 0);n=unit(Nn(a)-S(a)*(2*cup(a)*b))*sd;P.append(p);N.append(n);T.append(a);SS.append(b)
    F=[]
    for q in(0,1):
        o=q*nt*ns
        for i in range(nt-1):
            for j in range(ns-1):
                a,b,c,d=o+i*ns+j,o+i*ns+j+1,o+(i+1)*ns+j,o+(i+1)*ns+j+1;F+=[[a,b,c],[b,d,c]] if q==0 else [[a,c,b],[b,c,d]]
    P=np.array(P);N=np.array(N);F=np.array(F);fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);fl=(fn*N[F[:,0]]).sum(1)<0;F[fl]=F[fl][:,::-1];return P,N,F,np.array(T),np.array(SS),np.r_[np.ones(nt*ns),np.zeros(nt*ns)]
def bez(a,b,c):
    a,b,c=(np.array(v,float) for v in(a,b,c));return (lambda t:a*(1-t)**2+b*2*t*(1-t)+c*t*t),(lambda t:unit((b-a)*(1-t)+(c-b)*t))
def ball(c,r,ax,n=8,m=5,ang=1.75):
    # eyeball cap around the axis; pup = 1 in the middle, 0 at the edge
    ax=unit(ax);u=unit(np.cross(ax,[0,1,0]));v=np.cross(u,ax)*1.;v=unit(v) if v[1]>0 else -unit(v);P=[np.array(c)+ax*r];N=[ax];pu=[1.]
    for i in range(1,m+1):
        a=ang*i/m
        for j in range(n):b=2*math.pi*j/n;d=ax*math.cos(a)+(u*math.cos(b)+v*math.sin(b))*math.sin(a);P.append(np.array(c)+d*r);N.append(d);pu.append(max(0,1-a/1.6))
    F=[[0,1+j,1+(j+1)%n] for j in range(n)]
    for i in range(m-1):
        for j in range(n):a,b=1+i*n+j,1+i*n+(j+1)%n;F+=[[a,a+n,b],[b,a+n,b+n]]
    P=np.array(P);N=np.array(N);F=np.array(F);fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);fl=(fn*N[F[:,0]]).sum(1)<0;F[fl]=F[fl][:,::-1];return P,N,F,np.array(pu)
def build(m):
    if getattr(m,'empty',False):
        out=[]
        for li in(0,1):
            o={};b=0;Fs=[]
            L=[x for x in m.x if (x['far'] if li else not x.get('faronly'))]
            for x in L:Fs.append(x['F']+b);b+=len(x['P'])
            for k in('P','N','part','W','C','hair','eye','pup','flow','ao'):o[k]=np.concatenate([x[k] for x in L])
            o['F']=np.concatenate(Fs);out.append(o)
        return out
    (nr,fr),cell=m.body();out=[]
    for li,(P,F) in enumerate((nr,fr)):
        N=unit(m.grad(m.Q(),P,cell*1.2));part,W,flow,E=m.skin(P,F,li);flow=unit(flow-N*(flow*N).sum(1)[:,None]);ao=bake_ao(m,P,N,m.size);hair=np.ones(len(P));C=np.zeros((len(P),4))
        ctx=dict(P=P,N=N,part=np.where(W.sum(1)>.3,part,0),W=W,E=E,tag=lambda t:(np.min([E[:,i] for i,x in enumerate(m.tag) if x==t],0) if t in m.tag else np.full(len(P),9.)),m=m)
        if m.paint:C,hair=m.paint(ctx)
        d=dict(P=P,N=N,F=F,part=part,W=W,C=np.clip(C,0,1),hair=np.clip(hair*np.ones(len(P)),0,1),eye=np.zeros(len(P)),pup=np.zeros(len(P)),flow=flow,ao=ao);L=[d]+[x for x in m.x if (x['far'] if li else not x.get('faronly'))];o={};b=0;Fs=[]
        for x in L:Fs.append(x['F']+b);b+=len(x['P'])
        for k in('P','N','part','W','C','hair','eye','pup','flow','ao'):o[k]=np.concatenate([x[k] for x in L])
        o['F']=np.concatenate(Fs);out.append(o)
    return out
# ---------- pictures to check a shape ----------
@njit(cache=True)
def rast(P,F,C,W,H,Z,I):
    for f in range(len(F)):
        a,b,c=P[F[f,0]],P[F[f,1]],P[F[f,2]];D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if D==0:continue
        for y in range(max(0,int(min(a[1],b[1],c[1]))),min(H-1,int(max(a[1],b[1],c[1]))+1)+1):
            for x in range(max(0,int(min(a[0],b[0],c[0]))),min(W-1,int(max(a[0],b[0],c[0]))+1)+1):
                u=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/D;v=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/D;w=1-u-v
                if u<-1e-4 or v<-1e-4 or w<-1e-4:continue
                z=w*a[2]+u*b[2]+v*c[2]
                if z>Z[y,x]:
                    Z[y,x]=z
                    for k in range(3):I[y,x,k]=w*C[F[f,0],k]+u*C[F[f,1],k]+v*C[F[f,2],k]
def shot(o,pal,yaw,pitch,W=520,H=420,span=None,mid=None,P=None,N=None):
    P=o['P'] if P is None else P;N=o['N'] if N is None else N;pal=(np.array(pal)/255.)**2.2;c=o['C'];C=np.repeat(pal[0][None],len(P),0)
    for i in range(4):C=C*(1-c[:,i:i+1])+pal[i+1]*c[:,i:i+1]
    e=o['eye'][:,None];C=C*(1-e)+e*np.where(o['pup'][:,None]>.55,.004,.07);C=C*o['ao'][:,None]
    cy,sy,cp,sp_=math.cos(yaw),math.sin(yaw),math.cos(pitch),math.sin(pitch);R=np.array([[cy,0,-sy],[-sy*sp_,cp,-cy*sp_],[sy*cp,sp_,cy*cp]]);q=P@R.T;lo,hi=q.min(0),q.max(0);mid=(lo+hi)/2 if mid is None else R@np.array(mid);sc=min(W/(hi[0]-lo[0]),H/(hi[1]-lo[1]))*.92 if span is None else W/span
    p=np.c_[(q[:,0]-mid[0])*sc+W/2,H/2-(q[:,1]-mid[1])*sc,q[:,2]];L=unit([.45,.75,.5]);n=N@R.T;n=np.where(n[:,2:]<0,-n,n) if False else n;c=np.clip(C*(.30+.25*(n[:,1]*.5+.5)+.85*np.clip(n@L,0,1))[:,None],0,1)**(1/2.2)*255
    Z=np.full((H,W),-1e9);I=np.zeros((H,W,3));I[:]=(150,160,168);rast(p,o['F'].astype(np.int64),c,W,H,Z,I);return I.astype(np.uint8)
