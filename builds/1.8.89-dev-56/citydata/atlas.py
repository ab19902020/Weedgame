# atlas.py : all the islands in their places, with the county, to check the gaps between them
import sys,json,numpy as np,os
sys.path.insert(0,'/home/user/Weedgame/tools/pipeline/cities');import city as C
from PIL import Image,ImageDraw
S=8.;X0,Z0,X1,Z1=-16400,-19500,12600,3500;W,H=int((X1-X0)/S),int((Z1-Z0)/S);im=np.zeros((H,W,3),np.uint8);im[:]=(38,84,120);L=np.zeros((H,W),np.uint8)
xs=X0+(np.arange(W)+.5)*S;zs=Z0+(np.arange(H)+.5)*S
# the county
sys.path.insert(0,'.');from gct import read
B='../basewww/world/tiles/'
for f in os.listdir(B):
    ix,iz=map(int,f[:-4].split('_'));i0=int((ix*256-X0)/S);j0=int((iz*256-Z0)/S)
    if not(0<=i0<W-32 and 0<=j0<H-32): continue
    h,a=read(B+f);n=int(len(a['h'])**.5);y=a['h'].reshape(n,n)/100+h['hmin'];k=np.linspace(0,n-1,32).astype(int);q=y[np.ix_(k,k)];m=q>12.05;im[j0:j0+32,i0:i0+32][m]=(196,214,170);L[j0:j0+32,i0:i0+32][m]=9
for n,(k,c) in enumerate(C.CITIES.items()):
    if not os.path.exists(f'{k}/shore.npy'): continue
    s=np.load(f'{k}/shore.npy');t=json.load(open(f'{k}/terrain_meta.json'));E0,N0=C.origin(c)
    ci=np.floor((xs*C.K+E0-t['e_min'])/4).astype(int);ri=np.floor((t['n_max']-(N0-zs*C.K))/4).astype(int);oc=(ci>=0)&(ci<s.shape[2]);ok=(ri>=0)&(ri<s.shape[1])
    v=s[0][np.ix_(np.clip(ri,0,s.shape[1]-1),np.clip(ci,0,s.shape[2]-1))];v=np.where(ok[:,None]&oc[None,:],v,0)
    for q,col in((1,[(226,186,160),(222,206,150),(214,150,150),(200,170,214)][n]),(2,(170,204,140)),(3,(120,122,128))): im[v==q]=col
    L[v>0]=n+1
from scipy import ndimage
for a,b,nm in((1,3,'Liverpool-London'),(1,4,'Liverpool-Bristol'),(2,3,'Manchester-London'),(9,3,'county-London'),(9,4,'county-Bristol'),(1,2,'Liverpool-Manchester')):
    if not(L==a).any() or not(L==b).any(): continue
    d,(r,c)=ndimage.distance_transform_edt(L!=a,return_indices=True);q=np.where(L==b,d,1e9);j,i=np.unravel_index(q.argmin(),q.shape);print(nm,'gap',round(q.min()*S),'m at',[round(xs[i]),round(zs[j])],'and',[round(xs[c[j,i]]),round(zs[r[j,i]])],'under 400 m wide along',int((q<400/S).sum()*S/ (400/S) ),'m')
p=Image.fromarray(im);d=ImageDraw.Draw(p)
for k,c in C.CITIES.items():
    for t in c['tiles']: d.rectangle([(t[0]*256-X0)/S,(t[1]*256-Z0)/S,((t[2]+1)*256-X0)/S,((t[3]+1)*256-Z0)/S],outline=(255,255,255))
    E0,N0=C.origin(c)
    for l in c['landings']:
        x,z=(l[1][0]-E0)/C.K,-(l[1][1]-N0)/C.K;q=((x-X0)/S,(z-Z0)/S);d.ellipse([q[0]-7,q[1]-7,q[0]+7,q[1]+7],fill=(255,60,40) if l[2] is not None else (255,220,40));d.text((q[0]+9,q[1]-6),l[0],fill=(0,0,0))
p.resize((W//2,H//2),Image.LANCZOS).save('atlas.png');p.save('atlas_big.png');print(p.size)
