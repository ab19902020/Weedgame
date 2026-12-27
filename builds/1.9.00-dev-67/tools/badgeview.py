import sys,json,numpy as np
from badge68 import Pack
from PIL import Image,ImageDraw
D,out=sys.argv[1:3];R=int(sys.argv[4]) if len(sys.argv)>4 else 380;rows=[]
for spec in sys.argv[3].split(','):
    k,_,only=spec.partition(':');q=Pack(D,k)
    for c in q.J['cars']:
        if only and c['name']!=only: continue
        T=np.array(Image.open(f"{D}/{c.get('tex') or k+'.jpg'}").convert('RGB'));H,W=T.shape[:2];p=q.P[c['vStart']:c['vStart']+c['vCount']];uv=q.U[c['vStart']:c['vStart']+c['vCount']]/65535;t=q.I[c['iStart']:c['iStart']+c['iCount']].reshape(-1,3).astype(int);top=p[:,1].max();im=Image.new('RGB',(R*4,R))
        for s in (1,-1):
            hw,y0,y1=.62,.25,min(1.49,top);kx=R*2/(2*hw);h=R;img=np.zeros((h,R*2,3),np.uint8);dep=np.full((h,R*2),-9.);y1=y0+h/kx
            a=p[t];ex=(p[:,0]*s).max();A=a[(a[:,:,0]*s).max(1)>ex-1.1];tt=t[(a[:,:,0]*s).max(1)>ex-1.1]
            for tr,a in zip(tt,A):
                X=(-a[:,2]*s+hw)*kx;Y=(y1-a[:,1])*kx;x0,x1=int(max(0,X.min())),int(min(R*2-1,X.max()+1));v0,v1=int(max(0,Y.min())),int(min(h-1,Y.max()+1))
                if x0>x1 or v0>v1: continue
                d=(Y[1]-Y[2])*(X[0]-X[2])+(X[2]-X[1])*(Y[0]-Y[2])
                if abs(d)<1e-6: continue
                gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(v0,v1+1)+.5);l0=((Y[1]-Y[2])*(gx-X[2])+(X[2]-X[1])*(gy-Y[2]))/d;l1=((Y[2]-Y[0])*(gx-X[2])+(X[0]-X[2])*(gy-Y[2]))/d;l2=1-l0-l1;m=(l0>=-.01)&(l1>=-.01)&(l2>=-.01)
                if not m.any(): continue
                z=(l0*a[0,0]+l1*a[1,0]+l2*a[2,0])*s;sub=dep[v0:v1+1,x0:x1+1];m&=z>sub;sub[m]=z[m];u=l0*uv[tr[0],0]+l1*uv[tr[1],0]+l2*uv[tr[2],0];v=l0*uv[tr[0],1]+l1*uv[tr[1],1]+l2*uv[tr[2],1];n=np.cross(a[1]-a[0],a[2]-a[0]);n/=np.linalg.norm(n)+1e-9;sh=.5+.4*abs(n[0])+.1*n[1]
                img[v0:v1+1,x0:x1+1][m]=(np.clip(T[np.clip((v*H).astype(int),0,H-1),np.clip((u*W).astype(int),0,W-1)]*sh*1.25+8,0,255))[m]
            im.paste(Image.fromarray(img),(0 if s>0 else R*2,0))
        ImageDraw.Draw(im).text((6,4),c['name'],fill=(255,255,0));rows.append(im)
S=Image.new('RGB',(R*4,R*len(rows)));[S.paste(r,(0,i*R)) for i,r in enumerate(rows)];S.save(out,quality=88)
