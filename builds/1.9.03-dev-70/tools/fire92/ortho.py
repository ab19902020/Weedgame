import json,sys,numpy as np
from PIL import Image
V=sys.argv[1];OUT=sys.argv[2]
J=json.load(open(V+'fireengine.json'));B=open(V+'fireengine.bin','rb').read();L=J['layout'];n=J['vertices']
P=np.frombuffer(B,'f4',n*3,L['position']['offset']).reshape(-1,3).astype(float);uv=np.frombuffer(B,'u2',n*2,L['uv']['offset']).reshape(-1,2)/65535;pt=np.frombuffer(B,'u1',n,L['part']['offset']);I=np.frombuffer(B,'u2',J['indices'],L['index']['offset']).reshape(-1,3);N=np.frombuffer(B,'i1',n*4,L['normal']['offset']).reshape(-1,4)[:,:3]/127.
T=np.asarray(Image.open(V+'fireengine.jpg').convert('RGB')).astype(float);S=T.shape[0]
def view(px,py,pz,W,H,dirv):
  im=np.zeros((H,W,3));z=np.full((H,W),-1e9)
  for a,b,c in I:
    X=px[[a,b,c]];Y=py[[a,b,c]];Z=pz[[a,b,c]];d=(Y[1]-Y[2])*(X[0]-X[2])+(X[2]-X[1])*(Y[0]-Y[2])
    if abs(d)<1e-9:continue
    x0,x1=int(max(0,X.min())),int(min(W-1,X.max()+1));y0,y1=int(max(0,Y.min())),int(min(H-1,Y.max()+1))
    if x1<x0 or y1<y0:continue
    gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
    u=((Y[1]-Y[2])*(gx-X[2])+(X[2]-X[1])*(gy-Y[2]))/d;v=((Y[2]-Y[0])*(gx-X[2])+(X[0]-X[2])*(gy-Y[2]))/d;w=1-u-v
    m=(u>=0)&(v>=0)&(w>=0);q=u*Z[0]+v*Z[1]+w*Z[2];s=z[y0:y1+1,x0:x1+1];m&=q>s
    if not m.any():continue
    s[m]=q[m];U=u*uv[a,0]+v*uv[b,0]+w*uv[c,0];VV=u*uv[a,1]+v*uv[b,1]+w*uv[c,1]
    col=T[np.clip((VV*S).astype(int),0,S-1),np.clip((U*S).astype(int),0,S-1)]
    if pt[a]==1:col=np.full(col.shape,[70,110,140.])
    nn=(N[a]+N[b]+N[c])/3;l=.55+.45*max(0,float(nn@dirv))+.12*nn[1]
    im[y0:y1+1,x0:x1+1][m]=col[m]*l
  return Image.fromarray(im.clip(0,255).astype('u1'))
s=230
a=view((P[:,0]+3.9)*s,(2.95-P[:,1])*s,P[:,2],int(7.8*s),int(2.6*s),np.array([0,0,1.]))
f=view((1.6-P[:,2])*s,(2.95-P[:,1])*s,P[:,0],int(3.2*s),int(2.6*s),np.array([1.,0,0]))
r=view((P[:,2]+1.6)*s,(2.95-P[:,1])*s,-P[:,0],int(3.2*s),int(2.6*s),np.array([-1.,0,0]))
o=Image.new('RGB',(a.width,a.height*2+6));o.paste(a,(0,0));o.paste(f,(0,a.height+6));o.paste(r,(f.width+20,a.height+6));o.save(OUT)
