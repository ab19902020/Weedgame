# tiling detail for the guns: parkerised grain, moulded grip stipple, oiled walnut
import numpy as np,os
from PIL import Image
os.makedirs('tex',exist_ok=True);rng=np.random.default_rng(3)
def noise(n,beta,ax=(1,1),seed=0):
    r=np.random.default_rng(seed);f=np.fft.fftfreq(n);fx,fy=np.meshgrid(f*ax[0],f*ax[1]);k=np.sqrt(fx**2+fy**2);k[0,0]=1;S=np.fft.fft2(r.standard_normal((n,n)))/k**beta;S[0,0]=0;x=np.fft.ifft2(S).real;return (x-x.mean())/x.std()
def nrm(h,k): gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;q=np.sqrt(gx*gx+gy*gy+1);return np.stack([-gx/q,-gy/q,1/q],2)*.5+.5
sv=lambda a,n,q=88:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'tex/{n}.webp',quality=q,method=6)
n=256;h=noise(n,.35,seed=1)*.55+noise(n,1.1,(1,6),2)*.35;sv(nrm(h,.16),'metal_n')
# stipple: rounded pyramids on a hex-ish grid, softly irregular
y,x=np.mgrid[0:n,0:n]/n*2*np.pi*22;b=np.cos(x+y)+np.cos(x-y);h=np.clip(b/2+.15+noise(n,1.5,seed=5)*.12,-.35,.75)+noise(n,.5,seed=6)*.06;sv(nrm(h,.75),'grip_n')
n=512;y,x=np.mgrid[0:n,0:n]/n;w=noise(n,1.9,(1,1),8)*.5;gr=noise(n,1.25,(2.2,.12),9);fl=noise(n,.9,(3,.05),10);ring=np.sin(2*np.pi*(y*5+w*.22+.10*np.sin(2*np.pi*x)))
v=.66+.055*ring+.085*gr+.05*w;pore=np.clip(fl-1.25,0,1);v=v*(1-.55*pore);c=np.stack([v*1.02,v*.96,v*.88],2)**1.0;sv(c,'wood_c',84);sv(nrm(gr*.25-pore*1.2,.35),'wood_n',84)
print({f:os.path.getsize('tex/'+f) for f in os.listdir('tex')})
