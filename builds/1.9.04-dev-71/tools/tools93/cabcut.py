# a section through the cabin at the driver's place: heights of every surface along x
import sys;sys.path.insert(0,'/tmp/claude-0/s/402911906921/scratchpad/qa')
import numpy as np, lhd3
from lhd3 import comps
lhd3.V='/tmp/claude-0/s/402911906921/scratchpad/veh93/new/'
for n in ('carpack','realcars'):
    j,b,L,P,I=lhd3.load(n)
    for c in j['cars']:
        p,i,l,k=comps(c,P,I);t=p[i.reshape(-1,3)];out=[];a,b2,c3=t[:,0],t[:,1],t[:,2]
        for x in np.arange(-.5,1.3,.1):
            Z=.36;ax,az=a[:,0]-x-.013,a[:,2]-Z;bx,bz=b2[:,0]-x-.013,b2[:,2]-Z;cx,cz=c3[:,0]-x-.013,c3[:,2]-Z
            d1=ax*bz-az*bx;d2=bx*cz-bz*cx;d3=cx*az-cz*ax;ins=((d1>=0)&(d2>=0)&(d3>=0))|((d1<=0)&(d2<=0)&(d3<=0));s=d1+d2+d3
            h=sorted({round(float((d2[q]*a[q,1]+d3[q]*b2[q,1]+d1[q]*c3[q,1])/s[q]),2) for q in np.where(ins&(abs(s)>1e-9))[0]})
            out.append(f"{x:.1f}:"+','.join(str(v) for v in h if v>.3))
        print(c['name'],c['H'],' '.join(out))
