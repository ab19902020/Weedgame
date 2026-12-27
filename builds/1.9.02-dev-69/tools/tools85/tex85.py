# Ground and wall pictures without the faults of the originals (Poly Haven, CC0): the tarmac had one big crack that came back every
# three metres, paving and pebbledash were far too brown. usage: tex85.py ORIG OUT
import sys,numpy as np
from PIL import Image
src,out=sys.argv[1:3];N=512
L=lambda k:np.asarray(Image.open(f'{src}/{k}.jpg').convert('RGB')).astype(np.float32)
def save(k,a,q):Image.fromarray(np.clip(a+.5,0,255).astype(np.uint8)).save(f'{out}/{k}.jpg',quality=q,subsampling=0 if k.endswith('_n') else 2,optimize=True)
def cut(e): # cheapest way through an error picture, top to bottom
    h,w=e.shape;c=e.copy()
    for y in range(1,h):
        p=np.pad(c[y-1],1,constant_values=1e18);c[y]+=np.minimum(np.minimum(p[:-2],p[1:-1]),p[2:])
    m=np.zeros((h,w),np.float32);x=int(c[-1].argmin())
    for y in range(h-1,-1,-1):
        m[y,x:]=1
        if y:
            a=max(0,x-1);x=a+int(c[y-1,a:x+2].argmin())
    return m
def quilt(S,ok,B=80,O=22,seed=5): # a new sheet that closes on itself, laid from patches of the good part
    R=np.random.default_rng(seed);st=B-O;n=N//st+1;W=n*st;T=np.zeros((W,W,S.shape[2]),np.float32);D=np.zeros((W,W),bool);h,w=S.shape[:2]
    C=[(y,x) for y in range(0,h-B,3) for x in range(0,w-B,3) if ok[y:y+B,x:x+B].all()];print('places',len(C),'tiles',n*n)
    for j in range(n):
        for i in range(n):
            iy=(np.arange(B)+j*st)%W;ix=(np.arange(B)+i*st)%W;G=np.ix_(iy,ix);t=T[G];d=D[G]
            P=[C[k] for k in R.choice(len(C),min(260,len(C)),False)];e=[(((S[y:y+B,x:x+B]-t)**2).sum(2)*d).sum() for y,x in P];g=np.argsort(e)[:6];y,x=P[int(g[R.integers(len(g))])]
            s=S[y:y+B,x:x+B];er=((s-t)**2).sum(2);m=np.ones((B,B),np.float32)
            if d[B//2,2]:m[:,:O]=np.minimum(m[:,:O],cut(er[:,:O]))
            if d[B//2,-3]:m[:,-O:]=np.minimum(m[:,-O:],1-cut(er[:,-O:]))
            if d[2,B//2]:m[:O]=np.minimum(m[:O],cut(er[:O].T).T)
            if d[-3,B//2]:m[-O:]=np.minimum(m[-O:],1-cut(er[-O:].T).T)
            m=np.where(d,m,1);k=(m+np.roll(m,1,0)+np.roll(m,-1,0)+np.roll(m,1,1)+np.roll(m,-1,1))/5;k=np.where(d,k,1)[...,None]
            T[G]=t*(1-k)+s*k;D[G]=True
    return T
def fit(T):return np.stack([np.asarray(Image.fromarray(T[...,c]).resize((N,N),Image.LANCZOS)) for c in range(T.shape[2])],2)
def blur(a,r):
    f=np.fft.rfft2(a,axes=(0,1));y=np.fft.fftfreq(a.shape[0])[:,None];x=np.fft.rfftfreq(a.shape[1])[None]
    g=np.exp(-2*(np.pi*r)**2*(x*x+y*y));return np.fft.irfft2(f*(g[...,None] if a.ndim==3 else g),s=a.shape[:2],axes=(0,1))
lum=lambda a:(a@np.array([.3,.59,.11],np.float32))[...,None]
# 0 tarmac
a,n=L('0_a'),L('0_n');l=lum(a)[...,0];bad=np.zeros((N,N),np.float32)
dark=blur((l<blur(l,14)-17).astype(np.float32),2.2)>.3;bad=blur(dark.astype(np.float32),4)>.06
ok=~bad;ok[:, :96]=False;print('tarmac good',ok.mean())
q=fit(quilt(np.concatenate([a,n],2),ok));al,no=q[...,:3],q[...,3:]
al=al-(blur(al,40)-al.mean((0,1)))*.55;al=lum(al)*np.array([1.012,1.,.972])*.8+al*.2;save('0_a',al,86);no[...,:2]=127.5+(no[...,:2]-no[...,:2].mean((0,1)));save('0_n',no,84)
# 1 paving: grey concrete slabs, every one a little different; 2 blocks: greyer; 9 pebbledash: pale stones in cement
a=L('1_a');g=lum(a);save('1_a',g*np.array([1.03,1.,.945])*.82+a*.18,86);save('1_n',L('1_n'),86)
a=L('2_a');g=lum(a);save('2_a',(g*np.array([1.05,1.,.93])*.7+a*.3)*1.06,86)
a=L('9_a');g=lum(a);z=(g-blur(g,9));R=np.random.default_rng(3);b=blur(R.normal(0,1,(N,N,1)).astype(np.float32),1.1);b=b/b.std();save('9_a',(133+z*.75+b*13)*np.array([1.035,1.,.915]),84)
# 13 metal cladding: painted steel, clean grey, so the paint gives the colour
a=L('13_a');g=lum(a);save('13_a',(g-blur(g,30)+g.mean())*np.array([.985,1.,1.012])*1.12,86)
