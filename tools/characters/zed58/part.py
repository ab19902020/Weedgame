# part.py KIND x0 y0 z0 x1 y1 z1 h : close look at one part, three sides
import sys,numpy as np;from PIL import Image;from body import build
k=sys.argv[1];b=[float(x) for x in sys.argv[2:8]];h=float(sys.argv[8]);c=build(k,h,tuple(b[:3]),tuple(b[3:]));v,f=c.mesh();n=c.grad(v);m=c.near(v-n*c.h*.6,c.m)
COL=np.array([[1,0,1],[.72,.66,.55],[.45,.08,.06],[.78,.75,.68],[.25,.24,.2],[.85,.8,.62],[.12,.1,.08],[.35,.3,.2],[.45,.46,.4],[.2,.03,.03],[.24,.16,.1],[.9,.9,.8]]);ce=(np.array(b[:3])+b[3:])/2;w=max(np.array(b[3:])-b[:3])*1.1;S=[]
for ang in(0,55,90,180):
    W=H=560;a=np.radians(ang);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);p=(v-ce)@R.T;q=n@R.T;s=W/w;x=p[:,0]*s+W/2;y=H/2-p[:,1]*s;im=np.zeros((H,W,3));zb=np.full((H,W),-9.);L=np.array([-.45,.6,.66]);L/=np.linalg.norm(L);col=COL[m]*(np.clip(q@L,0,1)*.85+.12)[:,None];o=np.argsort(p[:,2]);kk=max(1,int(np.ceil(s*h*1.3)))
    for dx in range(kk):
        for dy in range(kk):
            X=(x+dx-kk/2).astype(int)[o];Y=(y+dy-kk/2).astype(int)[o];g=(X>=0)&(X<W)&(Y>=0)&(Y<H);X,Y,oo=X[g],Y[g],o[g];z=p[oo,2];t=z>zb[Y,X]-1e-6;zb[Y[t],X[t]]=z[t];im[Y[t],X[t]]=col[oo[t]]
    S.append((np.clip(im,0,1)**.4545*255).astype(np.uint8))
Image.fromarray(np.concatenate(S,1)).save('out/part.jpg',quality=88)
