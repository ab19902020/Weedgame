# sheet.py KIND OUT clip:frames[:side] ... : the painted creature in its moves, frame by frame
import sys,numpy as np;from PIL import Image,ImageDraw;from anim import *
kind=sys.argv[1];d=np.load(f'out/{kind}.npz');nm=[str(x) for x in d['names']]
def up(n):# which kept joint carries this one
    if n in IX:return IX[n]
    s=n.split('_')[-1];return IX['hand_'+s]
MAP=np.array([up(n) for n in nm]);P,I,J,Wt,UV=d['P'],d['I'],d['J'],d['W'],d['UV'];tx=(np.asarray(Image.open(f'out/{kind}_a.png'))/255.)**2.2;r=np.random.default_rng(1);A_,B_,C_=P[I[:,0]],P[I[:,1]],P[I[:,2]];ar=np.linalg.norm(np.cross(B_-A_,C_-A_),axis=1);N=90000;t=r.choice(len(I),N,p=ar/ar.sum());u,v=r.random(N),r.random(N);k=u+v>1;u[k],v[k]=1-u[k],1-v[k];b=np.stack([1-u-v,u,v],1)
X=np.einsum('ij,ijk->ik',b,P[I[t]]);NR=np.einsum('ij,ijk->ik',b,d['N'][I[t]]);uv=np.einsum('ij,ijk->ik',b,UV[I[t]]);col=tx[((1-uv[:,1])*1023).astype(int).clip(0,1023),(uv[:,0]*1023).astype(int).clip(0,1023)]
W4=np.zeros((N,NJ))
for q in range(4):
    for c in range(3):np.add.at(W4,(np.arange(N),MAP[J[I[t,c]]][:,q]),b[:,c]*Wt[I[t,c]][:,q])
def draw(Q,H,ang=35,S=300,span=2.15,cy=.95,cz=0.):
    W,P=fk(Q[None],H[None]);x=np.zeros((N,3));n=np.zeros((N,3))
    for j in range(NJ):
        k=W4[:,j]>1e-3
        if k.any():x[k]+=W4[k,j:j+1]*(qr(np.broadcast_to(W[0,j],(k.sum(),4)),X[k]-P0[j])+P[0,j]);n[k]+=W4[k,j:j+1]*qr(np.broadcast_to(W[0,j],(k.sum(),4)),NR[k])
    a=np.radians(ang);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);x=x-V(0,0,cz);p=x@R.T;q=n@R.T;s=S/span;px=(p[:,0]*s+S/2);py=(S/2-(p[:,1]-cy)*s);im=np.full((S,S,3),.03);gy=int(S/2+cy*s);im[gy:]=.055;zb=np.full((S,S),-9.);L=V(-.5,.7,.5);L/=np.linalg.norm(L);c=col*(np.clip(q@L,0,1)*2.2+.35+.9*np.clip(q@V(.9,.2,-.3),0,1))[:,None];o=np.argsort(p[:,2])
    for dx in(0,1):
        for dy in(0,1):
            i,j=(px+dx-.5).astype(int)[o],(py+dy-.5).astype(int)[o];g=(i>=0)&(i<S)&(j>=0)&(j<S);i,j,oo=i[g],j[g],o[g];w=p[oo,2]>zb[j,i]-1e-6;zb[j[w],i[w]]=p[oo[w],2];im[j[w],i[w]]=c[oo[w]]
    return (np.clip(im,0,1)**.4545*255).astype(np.uint8)
if __name__=='__main__':
    C=np.load('out/clips.npz');rows=[]
    for a in sys.argv[3:]:
        a=a.split(':');Q,H=C[a[0]+'_q'],C[a[0]+'_h'];n=int(a[1]);ang=float(a[2]) if len(a)>2 else 40;row=[draw(Q[i],H[i]*V(1,1,0),ang) for i in np.linspace(0,len(Q)-1,n).astype(int)];im=Image.fromarray(np.concatenate(row,1));ImageDraw.Draw(im).text((6,4),a[0],fill=(255,255,255));rows.append(np.asarray(im))
    m=max(r.shape[1] for r in rows);rows=[np.pad(r,((0,0),(0,m-r.shape[1]),(0,0))) for r in rows];Image.fromarray(np.concatenate(rows)).save(sys.argv[2],quality=86)
