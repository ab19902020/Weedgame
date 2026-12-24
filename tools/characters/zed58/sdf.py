# A small sculpting kit: a body is a list of rounded shapes blended in a grid of distances, turned into a mesh.
import numpy as np
from scipy import ndimage as ndi
class Clay:
    def __init__(s,lo,hi,h):
        s.lo=np.array(lo,float);s.h=h;s.n=np.ceil((np.array(hi)-s.lo)/h).astype(int)+1
        s.d=np.full(s.n,.12,np.float32);s.g=np.zeros(s.n,np.uint8);s.m=np.zeros(s.n,np.uint8)
    def block(s,lo,hi,pad):
        a=np.maximum(0,np.floor((np.array(lo)-pad-s.lo)/s.h).astype(int));b=np.minimum(s.n,np.ceil((np.array(hi)+pad-s.lo)/s.h).astype(int)+1)
        if (b<=a).any():return None
        sl=tuple(slice(i,j) for i,j in zip(a,b));ax=[s.lo[i]+s.h*np.arange(a[i],b[i],dtype=np.float32) for i in range(3)]
        return sl,ax[0][:,None,None].astype(np.float32),ax[1][None,:,None].astype(np.float32),ax[2][None,None,:].astype(np.float32)
    def put(s,sl,q,k,g,m):
        d=s.d[sl]
        if k>0:
            t=np.clip(.5+.5*(d-q)/k,0,1);r=d+(q-d)*t-k*t*(1-t)
        else:r=np.minimum(d,q)
        c=q<d;s.g[sl]=np.where(c,g,s.g[sl]);s.m[sl]=np.where(c,m,s.m[sl]);s.d[sl]=r
    def cut(s,sl,q,k,m=None,deep=.004):
        d=s.d[sl]
        if k>0:
            t=np.clip(.5-.5*(d+q)/k,0,1);r=d+(-q-d)*t+k*t*(1-t)
        else:r=np.maximum(d,-q)
        if m is not None:s.m[sl]=np.where(q<deep,m,s.m[sl])
        s.d[sl]=r
    # a rounded cone from a to b
    def cap(s,a,b,ra,rb,k=.01,g=1,m=1,cut=False,flat=None,sq=1,deep=.004):
        a=np.array(a,float);b=np.array(b,float);R=max(ra,rb)
        o=s.block(np.minimum(a,b)-R*max(1,1/sq),np.maximum(a,b)+R*max(1,1/sq),k+.03)
        if o is None:return
        sl,X,Y,Z=o;v=b-a;L=float(v@v) or 1e-9
        px,py,pz=X-a[0],Y-a[1],Z-a[2];t=np.clip((px*v[0]+py*v[1]+pz*v[2])/L,0,1)
        dx,dy,dz=px-t*v[0],py-t*v[1],pz-t*v[2]
        if flat is not None:# squeeze across a direction
            f=np.array(flat,float);f/=np.linalg.norm(f);e=dx*f[0]+dy*f[1]+dz*f[2];w=(1/sq-1);dx=dx+e*f[0]*w;dy=dy+e*f[1]*w;dz=dz+e*f[2]*w
        q=np.sqrt(dx*dx+dy*dy+dz*dz)-(ra+(rb-ra)*t)
        if flat is not None:q=q*min(1,sq)
        (s.cut(sl,q,k,m if cut is not True else m,deep) if cut else s.put(sl,q,k,g,m))
    def ell(s,c,r,k=.01,g=1,m=1,cut=False,rot=None,deep=.004,p=2):
        c=np.array(c,float);r=np.array(r,float);R=r.max() if rot is not None else r
        o=s.block(c-R,c+R,k+.03)
        if o is None:return
        sl,X,Y,Z=o;x,y,z=X-c[0],Y-c[1],Z-c[2]
        if rot is not None:
            M=euler(rot).T;x,y,z=M[0,0]*x+M[0,1]*y+M[0,2]*z,M[1,0]*x+M[1,1]*y+M[1,2]*z,M[2,0]*x+M[2,1]*y+M[2,2]*z
        if p==2:
            k0=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2);k1=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2);q=k0*(k0-1)/np.maximum(k1,1e-6)
        else:
            k0=(np.abs(x/r[0])**p+np.abs(y/r[1])**p+np.abs(z/r[2])**p)**(1/p);q=(k0-1)*r.min()
        (s.cut(sl,q,k,m,deep) if cut else s.put(sl,q.astype(np.float32),k,g,m))
    # skin stretched over what is there: gaps narrower than 2r are bridged
    def skin(s,lo,hi,r,k=.004,g=None,m=None):
        o=s.block(lo,hi,0)
        if o is None:return
        sl=o[0];d=s.d[sl];p=int(np.ceil(r/s.h))+2;D=np.pad(d,p,mode='edge');e=ndi.distance_transform_edt(D<r)*s.h;q=ndi.gaussian_filter((r-e).astype(np.float32),.9)[p:-p,p:-p,p:-p]+s.h*.35
        # fades out towards the block's own edges
        w=np.ones(d.shape,np.float32)
        for a in range(3):
            n=d.shape[a];t=np.minimum(np.arange(n),np.arange(n)[::-1])*s.h/.02;w*=np.clip(t,0,1).reshape([-1 if i==a else 1 for i in range(3)])
        q=np.where(w>=1,q,q+(1-w)*.02);t=np.clip(.5+.5*(d-q)/k,0,1);n=d+(q-d)*t-k*t*(1-t);c=(q<d)&(s.g[sl]==0)
        if g is not None:s.g[sl]=np.where(c,g,s.g[sl])
        s.m[sl]=np.where((q<d)&(s.m[sl]==0),1 if m is None else m,s.m[sl]);s.d[sl]=n.astype(np.float32)
    def fn(s,lo,hi,f):# f(X,Y,Z,d,g,m)-> new d
        o=s.block(lo,hi,0)
        if o is None:return
        sl,X,Y,Z=o;r=f(X,Y,Z,s.d[sl],s.g[sl],s.m[sl])
        if r is not None:s.d[sl]=r
    def mesh(s):
        from skimage.measure import marching_cubes
        v,f,n,_=marching_cubes(s.d,0,spacing=(s.h,)*3);return v+s.lo,f
    def at(s,p,a):
        return ndi.map_coordinates(a,((p-s.lo)/s.h).T,order=1,mode='nearest')
    def near(s,p,a):
        i=np.clip(np.rint((p-s.lo)/s.h).astype(int),0,s.n-1);return a[i[:,0],i[:,1],i[:,2]]
    def grad(s,p,e=None):
        e=e or s.h;g=np.stack([s.at(p+np.eye(3)[i]*e,s.d)-s.at(p-np.eye(3)[i]*e,s.d) for i in range(3)],1);return g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
def euler(r):
    a,b,c=np.radians(r);X=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]);Y=np.array([[np.cos(b),0,np.sin(b)],[0,1,0],[-np.sin(b),0,np.cos(b)]]);Z=np.array([[np.cos(c),-np.sin(c),0],[np.sin(c),np.cos(c),0],[0,0,1]]);return Y@X@Z
# value noise, any number of points
def _h(i,j,k,s):
    n=(i*374761393+j*668265263+k*2147483647%4294967291+s*1274126177).astype(np.int64)&0xffffffff
    n=((n^(n>>13))*1274126177)&0xffffffff;return ((n^(n>>16))&0xffff)/65535.
def noise(p,f=1.,s=0):
    q=np.asarray(p)*f+1000.;i=np.floor(q).astype(np.int64);u=q-i;u=u*u*(3-2*u);r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):
                r=r+_h(i[...,0]+a,i[...,1]+b,i[...,2]+c,s)*(u[...,0] if a else 1-u[...,0])*(u[...,1] if b else 1-u[...,1])*(u[...,2] if c else 1-u[...,2])
    return r
def fbm(p,f=1.,o=4,s=0,g=.5):
    r=0;a=1;t=0
    for i in range(o):r=r+a*noise(p,f*2**i,s+i*7);t+=a;a*=g
    return r/t
def ridge(p,f,o=3,s=0):
    r=0;a=1;t=0
    for i in range(o):r=r+a*(1-np.abs(2*noise(p,f*2**i,s+i*5)-1));t+=a;a*=.5
    return r/t
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
