import json,numpy as np
from PIL import Image
V='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/vehicles/'
J=json.load(open(V+'trucks.json'));B=open(V+'trucks.bin','rb').read();L=J['layout'];C=J['cars'][0];n=C['vCount']
P=np.frombuffer(B,'f4',n*3,0).reshape(-1,3).astype(float);pt=np.frombuffer(B,'u1',n,L['part']['offset']);N=np.frombuffer(B,'i1',n*4,L['normal']['offset']).reshape(-1,4)[:,:3]/127.
I=np.frombuffer(B,'u2',C['iCount'],L['index']['offset']).reshape(-1,3);I=I[(P[I][:,:,0].min(1)>.9)]
s=300
def view(px,py,pz,W,H,d):
  im=np.zeros((H,W,3));z=np.full((H,W),-9.)
  for a,b,c in I:
    X=px[[a,b,c]];Y=py[[a,b,c]];Z=pz[[a,b,c]];D=(Y[1]-Y[2])*(X[0]-X[2])+(X[2]-X[1])*(Y[0]-Y[2])
    if abs(D)<1e-9:continue
    x0,x1=int(max(0,X.min())),int(min(W-1,X.max()+1));y0,y1=int(max(0,Y.min())),int(min(H-1,Y.max()+1))
    if x1<x0 or y1<y0:continue
    gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);u=((Y[1]-Y[2])*(gx-X[2])+(X[2]-X[1])*(gy-Y[2]))/D;v=((Y[2]-Y[0])*(gx-X[2])+(X[0]-X[2])*(gy-Y[2]))/D;w=1-u-v
    m=(u>=0)&(v>=0)&(w>=0);q=u*Z[0]+v*Z[1]+w*Z[2];S=z[y0:y1+1,x0:x1+1];m&=q>S
    if not m.any():continue
    S[m]=q[m];col=np.array([90,150,230.]) if pt[a]==3 else np.array([230,120,60.])
    nn=(N[a]+N[b]+N[c])/3;k=.35+.65*abs(float(nn@d));sh=np.clip((q[m]-.4)/.8,0.15,1) if d[2] else np.clip((q[m]-1.8)/1.4,.15,1)
    im[y0:y1+1,x0:x1+1][m]=(col*k)[None]*sh[:,None]
  return im,z
A,za=view((P[:,0]-.9)*s,(2.5-P[:,1])*s,P[:,2],int(2.4*s),int(2.2*s),np.array([0,0,1.]))
F,zf=view((1.3-P[:,2])*s,(2.5-P[:,1])*s,P[:,0],int(2.6*s),int(2.2*s),np.array([1.,0,0]))
o=np.concatenate([A,np.zeros((A.shape[0],10,3)),F],1);im=Image.fromarray(o.clip(0,255).astype('u1'))
from PIL import ImageDraw
d=ImageDraw.Draw(im)
for k in range(0,24):
  x=k*.1*s;d.line([(x,0),(x,6)],fill=(255,255,0));d.text((x,6),'%.1f'%(.9+k*.1),fill=(255,255,0))
for k in range(0,26,2):
  x=A.shape[1]+10+k*.1*s;d.text((x,6),'%.1f'%(1.3-k*.1),fill=(255,255,0))
for k in range(0,22):
  y=k*.1*s;d.line([(0,y),(6,y)],fill=(255,255,0));d.text((8,y-5),'%.1f'%(2.5-k*.1),fill=(255,255,0))
im.save('/tmp/claude-0/s/402911906921/scratchpad/shots/tr2.png')
np.save('/tmp/claude-0/s/402911906921/scratchpad/fire92/za.npy',za);np.save('/tmp/claude-0/s/402911906921/scratchpad/fire92/zf.npy',zf)
for y in(2.25,2.2,2.1,2.0,1.9,1.8,1.7,1.65,1.6,1.5,1.45):
  r=za[int((2.5-y)*s)];print(y,[ '%.2f:%.2f'%(.9+i/s,r[i]) for i in range(0,int(2.2*s),30) if r[i]>-5])
