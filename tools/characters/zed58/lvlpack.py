# lvlpack.py : the baked works as game files. works.bin: corners by material; works_l.webp: both sets of light, colour over strength
import numpy as np,json,os;from PIL import Image;from scipy import ndimage as ndi
OUT='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/interiors/works';os.makedirs(OUT,exist_ok=True)
g=np.load('lvl/geo.npz');r=np.load('lvl/raw.npz');M=json.load(open('lvl/meta.json'));P0,UV,LU,NR,F,mt,CI=[g[k] for k in('co','uv','lu','nr','F','mt','cid')];n=len(F);LM=r['a'].shape[0]
own=np.full((LM,LM),-1);pos=np.zeros((LM,LM,3));nr=np.zeros((LM,LM,3));px=LU[F]*LM-.5;tp=P0[F];tn=NR[F]
for t in range(n):
    a,b,c=px[t];x0,y0=np.maximum(np.floor(np.minimum(np.minimum(a,b),c)-.6),0).astype(int);x1,y1=np.minimum(np.ceil(np.maximum(np.maximum(a,b),c)+.6),LM-1).astype(int);X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));D=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(D)<1e-7:# a strip one texel wide
        k=np.ones(X.shape,bool);L=np.full((k.sum(),3),1/3.)
    else:
        l0=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/D;l1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/D;l2=1-l0-l1;e=-.55/max(1,min(x1-x0,y1-y0)-1);k=(l0>=e)&(l1>=e)&(l2>=e);L=np.stack([l0[k],l1[k],l2[k]],1)
    k=k&(own[y0:y1+1,x0:x1+1]<0) if False else k;own[Y[k],X[k]]=CI[F[t,0]];pos[Y[k],X[k]]=L@tp[t];nr[Y[k],X[k]]=L@tn[t]
on=own>=0;nr/=np.linalg.norm(nr,axis=-1,keepdims=True)+1e-9;print('light texels in use',on.mean().round(3))
def smooth(a):
    for st,sp in((1,.10),(2,.16),(1,.08)):
        num=np.zeros_like(a);den=np.zeros(a.shape[:2])
        for dy in(-2,-1,0,1,2):
            for dx in(-2,-1,0,1,2):
                s=(dy*st,dx*st);b=np.roll(a,s,(0,1));w=np.exp(-(dx*dx+dy*dy)/3.)*np.roll(on,s,(0,1))*(np.roll(own,s,(0,1))==own)*((np.roll(nr,s,(0,1))*nr).sum(-1)>.6)*np.exp(-((np.roll(pos,s,(0,1))-pos)**2).sum(-1)/(2*sp*sp));la=np.log(a.mean(-1)+.004);w=w*np.exp(-(np.log(b.mean(-1)+.004)-la)**2/(2*.5**2));num+=b*w[...,None];den+=w
        a=np.where((den>0)[...,None],num/np.maximum(den,1e-9)[...,None],a)
    i=ndi.distance_transform_edt(~on,return_distances=False,return_indices=True);return a[i[0],i[1]]
def rgbm(a,top=10.):
    m=np.clip(a.max(-1),1e-5,top);c=np.clip(a/m[...,None],0,1);s=(m/top)**(1/3.);return c**(1/2.),np.repeat(s[...,None],3,2)
A,B=smooth(r['a'].astype(float)),smooth(r['b'].astype(float));ca,ma=rgbm(A);cb,mb=rgbm(B);T=np.zeros((LM*2,LM*2,3));T[:LM,:LM]=ca;T[:LM,LM:]=cb;T[LM:,:LM]=ma;T[LM:,LM:]=mb
Image.fromarray((T[::-1]*255+.5).astype(np.uint8)).save(f'{OUT}/works_l.webp',quality=93,method=6);print('light',os.path.getsize(f'{OUT}/works_l.webp')//1024,'KB')
# open-air light: spread into the walls so that nothing near one goes black
GX,GZ,GS,NX,NZ=r['grid'];NX,NZ=int(NX),int(NZ);ins=np.zeros((NZ,NX),bool)
for k,v in M['rooms'].items():
    for iz in range(NZ):
        for ix in range(NX):
            x,z=GX+ix*GS,GZ+iz*GS
            if v[0]+.1<x<v[2]-.1 and v[1]+.1<z<v[3]-.1:ins[iz,ix]=True
for s in M['solid']:
    if s[1]<1.2<s[4]:
        for iz in range(NZ):
            for ix in range(NX):
                x,z=GX+ix*GS,GZ+iz*GS
                if s[0]-.02<x<s[3]+.02 and s[2]-.02<z<s[5]+.02:ins[iz,ix]=False
i=ndi.distance_transform_edt(~ins,return_distances=False,return_indices=True);P=[]
for k in('pa','pb'):
    a=r[k].reshape(6,NZ,NX,3);a=a[:,i[0],i[1]];P.append(a)
P=np.stack(P).astype('<f2')# set, side(+x -x +y -y +z -z), z, x, rgb
P.tofile(f'{OUT}/works_p.bin')
B=b'';L=[]
for k,name in enumerate(M['mats']):
    f=F[mt==k]
    if not len(f):continue
    v=np.unique(f);re=np.zeros(len(P0),int);re[v]=np.arange(len(v));ix=re[f].ravel();u=len(v);o=len(B)
    B+=np.concatenate([np.round(P0[v]*600),np.zeros((u,1))],1).astype('<i2').tobytes()+np.round(UV[v]*1200).astype('<i2').tobytes()+np.round(LU[v]*65535).astype('<u2').tobytes()+np.concatenate([np.round(NR[v]*127),np.zeros((u,1))],1).astype('i1').tobytes();ty='<u2' if u<65536 else '<u4';B+=ix.astype(ty).tobytes();B+=b'\0'*(-len(B)%4);L.append(dict(m=name,o=o,v=u,i=len(ix),big=int(ty=='<u4')))
open(f'{OUT}/works.bin','wb').write(B);M['mesh']=L;M['grid']=[GX,GZ,GS,NX,NZ]
rd=lambda o:round(o,3) if isinstance(o,float) else [rd(x) for x in o] if isinstance(o,(list,tuple)) else {k:rd(v) for k,v in o.items()} if isinstance(o,dict) else o
json.dump(rd(M),open(f'{OUT}/works.json','w'),separators=(',',':'));print({x['m']:(x['v'],x['i']//3) for x in L},len(B)//1024,'KB')
for k in ['blue','plast','brick','tile','floor','rust','steel','grate','flesh','wood','trim']:
    Image.open(f'lvl/{k}_a.webp').convert('RGB').save(f'{OUT}/{k}_a.webp',quality=80,method=6);Image.open(f'lvl/{k}_n.webp').convert('RGB').resize((1024,1024) if k in('tile','brick','floor','trim') else (512,512),Image.LANCZOS).save(f'{OUT}/{k}_n.webp',quality=80,method=6)
Image.open('lvl/blood.webp').save(f'{OUT}/blood.webp',quality=80,method=6);print(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT))//1024,'KB in all')
