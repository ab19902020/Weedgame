# view.py KIND [h] : sculpt one and draw it from the front, the side and close up
import sys,time,numpy as np;from PIL import Image
from body2 import build,JAW,HEAD
kind=sys.argv[1];h=float(sys.argv[2]) if len(sys.argv)>2 else .005;t=time.time();B=((-.13,1.5,-.16),(.13,1.95,.16)) if len(sys.argv)>3 else ((-.93,-.03,-.34),(.93,1.98,.42));c=build(kind,h,*B);v,f=c.mesh();n=c.grad(v);m=c.near(v-n*c.h*.6,c.m);print(kind,c.n,len(v),len(f),'%.1fs'%(time.time()-t))
COL=np.array([[1,0,1],[.6,.42,.32],[.40,.44,.36],[.25,.27,.30],[.13,.14,.13],[.42,.34,.22],[.12,.08,.05],[.7,.7,.68],[.09,.09,.1],[.05,.12,.2],[.6,.6,.62],[.07,.07,.08],[.8,.8,.8],[.6,.1,.1],[.2,.2,.22]])
def shot(cx,cy,w,ang,W=520,H=760):
    a=np.radians(ang);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);p=v@R.T;q=n@R.T;s=W/w;x=((p[:,0]-cx)*s+W/2);y=(H/2-(p[:,1]-cy)*s)
    im=np.zeros((H,W,3));zb=np.full((H,W),-9.);L=np.array([-.45,.6,.66]);L/=np.linalg.norm(L);sh=np.clip(q@L,0,1)*.85+.12+.35*np.clip(q@np.array([.9,.1,-.2]),0,1)*.5;col=COL[m]*sh[:,None]
    o=np.argsort(p[:,2]);k=max(1,int(np.ceil(s*c.h*1.3)))
    for dx in range(k):
        for dy in range(k):
            X=(x+dx-k/2).astype(int)[o];Y=(y+dy-k/2).astype(int)[o];g=(X>=0)&(X<W)&(Y>=0)&(Y<H);X,Y,oo=X[g],Y[g],o[g];z=p[oo,2];b=z>zb[Y,X]-1e-6;zb[Y[b],X[b]]=z[b];im[Y[b],X[b]]=col[oo[b]]
    return (np.clip(im,0,1)**.4545*255).astype(np.uint8)
hy=1.74 if kind!='boss' else 1.78
S=[shot(0,.95,1.36,0),shot(0,.95,1.36,55),shot(0,.95,1.36,180),shot(0,hy,.34,0),shot(.02,hy,.34,60)]
S=S[3:]+[shot(0,hy,.34,25)] if len(sys.argv)>3 else S
Image.fromarray(np.concatenate(S,1)).save(f'out/{kind}{"_h" if len(sys.argv)>3 else ""}.jpg',quality=88);print('%.1fs'%(time.time()-t))
