# the clothing zones of the main character's body, from its shape and its first picture
import numpy as np,json,base64
from PIL import Image
from scipy import ndimage as nd
from glb import load,S
J,acc=load(S+'game57/assets/www/characters/cal.glb');p=J['meshes'][0]['primitives'][0]
P=acc(p['attributes']['POSITION']).astype('f8');I=acc(p['indices']).ravel().reshape(-1,3).astype(int);U=acc(p['attributes']['TEXCOORD_0']).astype('f8');Jn=acc(p['attributes']['JOINTS_0']).astype(int);Wt=acc(p['attributes']['WEIGHTS_0']);sk=[J['nodes'][i]['name'] for i in J['skins'][0]['joints']]
img=np.asarray(Image.open(S+'game57/assets/www/characters/looks/track.jpg').convert('RGB').resize((1024,1024),1)).astype('f8')
N=1024;tri=-np.ones((N,N),int);bar=np.zeros((N,N,2))
for t,(a,b,c) in enumerate(I):
    q=U[[a,b,c]]*N-.5;x0,y0=np.floor(q.min(0)).astype(int);x1,y1=np.ceil(q.max(0)).astype(int);x0=max(x0,0);y0=max(y0,0);x1=min(x1,N-1);y1=min(y1,N-1)
    X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));d=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
    if abs(d)<1e-9:continue
    u=((q[1,1]-q[2,1])*(X-q[2,0])+(q[2,0]-q[1,0])*(Y-q[2,1]))/d;v=((q[2,1]-q[0,1])*(X-q[2,0])+(q[0,0]-q[2,0])*(Y-q[2,1]))/d
    m=(u>=-.02)&(v>=-.02)&(u+v<=1.02);tri[Y[m],X[m]]=t;bar[Y[m],X[m],0]=u[m];bar[Y[m],X[m],1]=v[m]
free=tri<0;done=np.zeros(len(I),bool);done[np.unique(tri[tri>=0])]=True
for t in np.where(~done)[0]:
    q=U[I[t]]*N-.5
    for k,(uu,vv) in enumerate(((1/3,1/3),(1,0),(0,1),(0,0),(.5,.5),(.5,0),(0,.5))):
        c=q[0]*uu+q[1]*vv+q[2]*(1-uu-vv)
        for ox,oy in((0,0),(1,0),(0,1),(1,1)):
            i,j=int(np.floor(c[0]))+ox,int(np.floor(c[1]))+oy
            if 0<=i<N and 0<=j<N and free[j,i]:tri[j,i]=t;bar[j,i]=(uu,vv)
cov=tri>=0;T=I[np.where(cov,tri,0)];u,v=bar[...,0:1],bar[...,1:2];pos=P[T[...,0]]*u+P[T[...,1]]*v+P[T[...,2]]*(1-u-v)
bm=np.unpackbits(np.frombuffer(base64.b64decode(json.load(open(S+'game57/assets/www/faces/body.json'))['cal']['mask']),'u1'),bitorder='little')[:len(I)].astype(bool)
head=bm[np.where(cov,tri,0)]&cov
hand=np.zeros(len(P));fing=[i for i,n in enumerate(sk) if any(k in n for k in('Hand','Index','Mid','Ring','Pinky','Thumb'))]
for k in range(4):hand+=np.where(np.isin(Jn[:,k],fing),Wt[:,k],0)
r,g,b=img[...,0],img[...,1],img[...,2];L=r*.3+g*.59+b*.11;x,y,z=pos[...,0],pos[...,1],pos[...,2]
crim=(r>g*1.45)&(r-g>9)&(r-b>5)&(L<75);white=(L>120)&(r-b<62)&((r+1)/(g+1)<1.13);skin=(L>70)&(r>g*1.13)&(g>b*.95)&(r-b>30)&~white
dark=(L<62)&~crim
# votes per triangle, then smoothed over the body's surface
import collections
area=np.bincount(tri[cov],minlength=len(I)).astype('f8');fr=lambda m:np.bincount(tri[cov],weights=m[cov].astype('f8'),minlength=len(I))/np.maximum(area,1)
C=P[I].mean(1);hd=hand[I].mean(1);cx,cy,cz=np.abs(C[:,0]),C[:,1],C[:,2]
F={k:fr(m) for k,m in dict(c=crim,w=white,s=skin,d=dark).items()}
Z=np.zeros(len(I),int) # 0 none 1 jacket 2 tee 3 trousers 4 trainer 5 sole
up=cy>.98
Z[up]=1
Z[(cy<=1.06)&(F['d']>F['c'])&(F['d']>F['w'])]=3;Z[(cy<=.98)&(F['c']<=.4)]=3
Z[(cy<.98)&(cy>.8)&(F['c']>.45)]=1
Z[(cy<.16)&((F['w']>.35)|(cy<.075))]=4;Z[cy<.026]=5
Z[(cy>1.39)&(cx<.07)&(cz>-.02)&(F['w']>.55)&(F['c']<.25)]=2
print('waist whites',((cy>.9)&(cy<1.1)&(F['w']>.6)).sum())
print('sleeve ends',[(round(q,2),round(F['c'][(abs(cx-q)<.006)].mean(),2)) for q in np.arange(.64,.8,.012)]);Z[bm]=0;Z[(hd>.5)&(cx>.725)]=0;Z[(cx>.69)&(F['s']>.5)]=0
# neighbours vote (welded points)
k=np.round(P*4e3).astype(int);_,w=np.unique(k,axis=0,return_inverse=True);w=w.ravel();WI=w[I]
from scipy.sparse import coo_matrix
M=coo_matrix((np.ones(WI.size),(np.repeat(np.arange(len(I)),3),WI.ravel())),shape=(len(I),w.max()+1)).tocsr();A=(M@M.T)
fixed=bm.copy()
for it in range(6):
    V=np.stack([A@(Z==i).astype('f8') for i in range(6)],1);V[np.arange(len(I)),Z]+=1.5;n=V.argmax(1);n[fixed]=0;keep=(Z==0)&(hd<.5)&~bm;Z=np.where(bm,0,n)
Z[(Z==0)&~bm&(cx<.70)]=np.where(cy>.99,1,np.where(cy>.11,3,np.where(cy>.026,4,5)))[(Z==0)&~bm&(cx<.70)]
print(np.bincount(Z));np.save('Z.npy',Z)
zt=np.where(cov,Z[np.where(cov,tri,0)],0)
pip=(zt==1)&white
# folds: brightness against the cloth's own average nearby
fold=np.full((N,N),1.);
for zs in((1,),(2,),(3,),(4,5)):
    m=np.isin(zt,zs)
    if zs==(1,):m&=~nd.binary_dilation(white,iterations=2)
    w8=nd.gaussian_filter(m.astype('f8'),26);a=nd.gaussian_filter(np.where(m,L,0),26)/np.maximum(w8,1e-4);s1=nd.gaussian_filter(np.where(m,L,0),1.5)/np.maximum(nd.gaussian_filter(m.astype('f8'),1.5),1e-3)
    gm=np.median(L[m]);rt=(s1+4)/(a*.75+gm*.25+4);fold=np.where(m,rt,fold)
fold=np.clip(fold,.35,1.75)
# run the values out over the seams between the pieces
idx=nd.distance_transform_edt(~cov,return_distances=False,return_indices=True);out=np.stack([zt*40,pip*255,np.clip(fold*128,0,255)],-1).astype('u1');near=nd.distance_transform_edt(~cov)<7;ext=out[idx[0],idx[1]];out=np.where(cov[...,None],out,np.where(near[...,None],ext,0)).astype('u1')
Image.fromarray(np.stack([out[...,0],out[...,1],0*out[...,0]],-1)).save('cal_cloth.png',optimize=True);Image.fromarray(np.where(out[...,2]==0,128,out[...,2]).astype('u1')).save('cal_fold.jpg',quality=86)
import os;print(os.path.getsize('cal_cloth.png'),os.path.getsize('cal_fold.jpg'))
for nm,(cxx,cyy) in dict(red=(-.135,1.175),dash=(.1,1.365),pull=(0,1.43)).items():
    s=np.where((abs(C[:,0]-cxx)<.03)&(abs(C[:,1]-cyy)<.03)&(C[:,2]>.05))[0];print(nm,len(s),'Z',np.bincount(Z[s]),'area px min',area[s].min(),'zero',int((area[s]<1).sum()))
    b=[t for t in s if area[t]<1 or Z[t] not in(1,)][:4]
    for t in b:print('  ',t,Z[t],area[t],(U[I[t]]*1024).round(1).tolist(),C[t].round(3),F['c'][t],F['w'][t])
