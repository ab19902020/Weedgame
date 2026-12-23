#!/usr/bin/env python3
"""cast2.py : parts of every body (skin, top, legs, shoes, hair), one atlas, and new people from one body and another's head -> cast/cast.jpg, cast/mesh.json + .bin"""
import pickle,json,numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
C=pickle.load(open('cast/raw.pkl','rb'));by={c['name']:c for c in C}
sys_lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,0)**(1/2.4)-.055)
AW,AH=4096,2176;A=Image.new('RGB',(AW,AH),(70,66,62));cur=[]
rows=[(0,512),(512,448),(960,448),(1408,384),(1792,384)];X={r:0 for r,_ in rows}
def put(im,w):
    for y,h in rows:
        if h>=w and X[y]+w<=AW:
            if h>=2*w: # two small ones, one above the other
                k=('s',y)
                if k in X: x,y2=X.pop(k),y+w;A.paste(im.resize((w,w),Image.LANCZOS),(x,y2));return x,y2
                X[k]=X[y]
            x=X[y];X[y]+=w;A.paste(im.resize((w,w),Image.LANCZOS),(x,y));return x,y
    raise SystemExit('atlas full')
def tile(c,im,box,w,m):
    x,y=put(im.crop(box),w);bw=box[2]-box[0];u=c['px'][m];U=np.empty_like(u);U[:,0]=(x+np.clip((u[:,0]-box[0])/bw*w,.6,w-.6))/AW;U[:,1]=(y+np.clip((u[:,1]-box[1])/bw*w,.6,w-.6))/AH;c['uv'][m]=U
order=[c for c in C if 'tex' in c]+[c for c in C if 'tex' not in c and not c['night']]+[c for c in C if c.get('night')]
for c in order:
    c['uv']=np.zeros((len(c['P']),2))
    if 'tex' in c:
        i=c['vt'][0];im=c['tex'][i];c['px']=np.c_[(c['U'][:,0]%1.0000001)*im.width,(c['U'][:,1]%1.0000001)*im.width];im=im.resize((im.width,im.width));c['img']=im;tile(c,im,(0,0,im.width,im.width),512,slice(None))
    else:
        im=c['img'];c['px']=c['U']*[im.width,im.height];k=int(c['name'])
        if c['night']: i=k-22;tile(c,im,(i%4*384,i//4*384,i%4*384+384,i//4*384+384),384,slice(None))
        else:
            hd=c['px'][:,1]>=2048;tile(c,im,(k%4*512,k//4*512,k%4*512+512,k//4*512+512),448,~hd);y=2048+k//8*256;tile(c,im,(k%8*256,y,k%8*256+256,y+256),256,hd)
def split(c):
    """each triangle's part, from where it is and what colour it is"""
    a=np.asarray(c['img']).astype(float)/255;px=c['px'];T=c['T'];P=c['P'];w=c['w'];K=[]
    for q in((1/3,1/3,1/3),(.6,.2,.2),(.2,.6,.2),(.2,.2,.6)):
        u=sum(px[T[:,i]]*q[i] for i in range(3));K.append(a[np.clip(u[:,1].astype(int),0,a.shape[0]-1),np.clip(u[:,0].astype(int),0,a.shape[1]-1)])
    K=sys_lin(np.stack(K,1));col=np.median(K,1);G=P[T].mean(1);W=w[T].mean(1);x,y,z=G.T;ax=np.abs(x);area=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1)/2
    L=lambda k:k@[.2126,.7152,.0722]
    def med(m):
        if m.sum()<3: return None
        k=K[m].reshape(-1,3);o=np.argsort(L(k));g=np.repeat(area[m],4)[o];cs=np.cumsum(g)/g.sum();i=np.searchsorted(cs,.5);i0,i1=max(0,i-len(k)//6),i+len(k)//6+1;return k[o[i0:i1]].mean(0)
    hw=W[:,4]+W[:,3];face=(W[:,4]>.8)&(z>.045)&(ax<.05)&(y>1.58)&(y<1.72);sk=med(face)
    def like(k,m,t=.42,lo=.4,hi=2.3):
        r=L(k)/max(L(m),1e-4);ch=np.linalg.norm(k/np.maximum(L(k),1e-4)[...,None]-m/max(L(m),1e-4),axis=-1);return (ch<t)&(r>lo)&(r<hi)
    skin=(like(K,sk).mean(1)>.45);R=np.full(len(T),1)
    top=med((W[:,1]+W[:,2]>.6)&(y>1.1)&(y<1.4)&(ax>.05));leg=med((W[:,13]+W[:,17]>.4)&(y<.78)&(y>.5)&~skin)
    if leg is None: leg=med((W[:,13]+W[:,17]>.4)&(y<.95)&(y>.6))
    dist=lambda k,m:np.linalg.norm(srgb(k)-srgb(m),axis=-1)
    legs=(W[:,13:15].sum(1)+W[:,17:19].sum(1)+W[:,0])>.5;R[legs&(y<.8)]=2;mid=legs&(y>=.8)|((W[:,1]>.4)&(y<1.02));near=(dist(K,leg).mean(1)<dist(K,top).mean(1)) if top is not None else np.ones(len(T),bool);R[mid&near]=2;R[mid&(y<.9)&(W[:,0]<.5)&(ax>.02)&near]=2
    arm=W[:,6:9].sum(1)+W[:,10:13].sum(1)>.5;R[arm]=1
    R[skin&(arm|(legs&(y<.75))|((y>1.36)&(hw<.5)))]=6;R[(W[:,8]+W[:,12]>.6)]=6
    ft=(W[:,15:17].sum(1)+W[:,19:21].sum(1)>.45)|(y<.1);R[ft]=3
    h=(hw>.5)&(y>1.47);R[h]=4;R[h&skin]=0;R[h&(z>.05)&(ax<.062)&(y>1.53)&(y<1.715)]=0
    lowhair=(hw<=.5)&(y>1.3)&False;R[lowhair]=4
    n_=c['name']
    if n_ in('24','37'): R[(R==6)&legs]=2
    if n_ in('24','35','37'): R[(R==6)&(W[:,8]+W[:,12]<.5)&(~arm|(n_=='35'))&(y>.8)&(y<1.5)&(hw<.5)]=1
    if n_=='8': R[(R==6)&~arm&(y>.9)&(y<1.42)]=1
    m={r:med(R==r) for r in range(7)};m[0]=sk;c['skin']=skin;c['L']=L(col);c['hair']=like(K,m[4],.5,.25,3).mean(1)>.4 if m[4] is not None else skin&False;crown=med((W[:,4]>.8)&(y>1.7)&(z<.03));c['lock']=like(K,crown,.5 if n_=='sophia' else .26,.15,3).mean(1)>.6 if crown is not None else skin&False
    if m[6] is None: m[6]=sk
    c['R']=R;c['mean']=m;return c
def unweb(c):
    """legs that were modelled touching come apart when they walk: cut what joins them"""
    w=c['w'];l=w[:,13:17].sum(1)-w[:,17:21].sum(1);T=c['T'];y=c['P'][T][:,:,1];a=l[T];R=c['R']
    skirt=c['name'] in('1','4','6','8','12','35');cut=(a.max(1)>.45)&(a.min(1)<-.45)&(y.max(1)<np.where(R==2,.5 if skirt else .8,.66 if skirt else .8));c['T']=T[~cut]
    for k in('R','skin','L','hair','lock'):
        if k in c: c[k]=c[k][~cut]
    if cut.sum(): print(c['name'],'cut',int(cut.sum()),end='; ')
for c in C: split(c);unweb(c)
from PIL import ImageDraw
def plain(c,sel,col,keep=.4,tol=.36):
    """paint out a print: the cloth's own colour, its folds kept"""
    w=Image.new('L',(AW,AH));d=ImageDraw.Draw(w)
    for t in c['T'][sel]: d.polygon([(u*AW,v*AH) for u,v in c['uv'][t]],fill=255,outline=255)
    x0,y0,x1,y1=w.getbbox();bx=(max(0,x0-2),max(0,y0-2),x1+2,y1+2);m=np.asarray(w.crop(bx))>0;a=np.asarray(A.crop(bx)).astype(float);L=a@[.3,.59,.11];sk=srgb(c['mean'][0])*255;ls=sk@[.3,.59,.11];la=np.maximum(L,1);m=m&~((np.linalg.norm(a/la[...,None]-sk/ls,axis=-1)<tol)&(la>.3*ls))
    g=np.where(m,L,0.);f=gaussian_filter(g,5)/np.maximum(gaussian_filter(m.astype(float),5),.02);sh=np.clip(f/np.median(f[m]),.7,1.35)**keep;n=1+np.random.default_rng(3).normal(0,.03,L.shape);A.paste(Image.fromarray(np.where(m[...,None],np.clip(np.array(col,float)*sh[...,None]*n[...,None],0,255),a).astype('u1')),bx[:2]);print(c['name'],'painted',int(m.sum()))
LONG={'29':1.3,'35':1.475,'sophia':1.47,'4':1.3,'6':1.3}
def neck(c):
    G=c['P'][c['T']].mean(1);W=c['w'][c['T']].mean(1);m=((c['R']==0)|(c['R']==6)|c['skin'])&(G[:,1]>1.465)&(G[:,1]<1.55)&(W[:,3]+W[:,4]>.25)&(np.abs(G[:,0])<.085);v=np.unique(c['T'][m]);p=c['P'][v]
    return np.array([(p[:,0].max()+p[:,0].min())/2,0,(np.percentile(p[:,2],95)+np.percentile(p[:,2],5))/2]) if len(v)>5 else np.array([0,0,-.01])
def islands(P,T,keep,small=.0035):
    """drops loose scraps low on the neck"""
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    k=np.where(keep)[0];q=np.unique(np.round(P*2000).astype(int),axis=0,return_inverse=True)[1].reshape(-1);t=q[T[k]];n=q.max()+1;g=coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),(n,n));l=cc(g,False)[1][t[:,0]];ar=np.linalg.norm(np.cross(P[T[k,1]]-P[T[k,0]],P[T[k,2]]-P[T[k,0]]),axis=1)/2;y=P[T[k]].mean(1)[:,1];out=keep.copy()
    for c in np.unique(l):
        m=l==c
        if ar[m].sum()<small and y[m].max()<1.6: out[k[m]]=False
    return out
def head(b,h,name):
    """b's body, its own neck kept inside its collar, under h's head"""
    P,T,R=h['P'],h['T'],h['R'];G=P[T].mean(1);hn=neck(h);bn=neck(b);x,y,z=G.T;rad=np.hypot(x-hn[0],z-hn[2]);fat=1.5 if h['name'] in('31','33') else 1
    keep=((R==0)|(R==4)|((R==6)&(y>1.47)))&((y>1.6)|((y>1.555)&(z<hn[2]+.03)&(R==4)&h['hair']&(np.abs(x-hn[0])<.05*fat))|((z>hn[2]+.012)&(y>1.522)&(np.abs(x-hn[0])<.064*fat))|((y>1.475)&h['skin']&(rad<.066*fat)))&~((y<1.6)&(h['L']>.42))
    keep&=(y>1.6)|(rad<(.085 if h['f'] else .066)*fat)|((y>1.55)&(z>hn[2]-.02)&(np.abs(x-hn[0])<.08*fat)&(h['skin']|h['hair']))|((z>hn[2]+.03)&(np.abs(x-hn[0])<.06*fat))
    if h['name'] in LONG: keep|=(y>LONG[h['name']])&(y<1.6)&(np.abs(x)<.17)&h['lock']
    keep=islands(P,T,keep)
    BT,BR,BG=b['T'],b['R'].copy(),b['P'][b['T']].mean(1);bw=b['w'][BT].mean(1);top=(BG[:,1]>1.535)&(bw[:,3]+bw[:,4]>.4);part=(b['S'][BT[:,0],2]==0) if 'S' in b and not b['night'] else np.ones(len(BT),bool);bk=~top&~((BG[:,1]>1.25)&part&(b['lock']|b['hair']&((BR==4)|(BG[:,1]>1.45)|('S' in b and not b['night']))) if b['f'] else (BR==4)&b['hair']);BR[(BR==0)]=6
    n=len(b['P']);J=b['J'].copy();M=dict(b['mean']);M[0]=h['mean'][0];M[4]=h['mean'][4];sh=(bn-hn)*[1,0,1]
    return dict(name=name,desc=b['desc']+' / '+h['name'],f=b['f'],P=np.r_[b['P'],P+sh],N=np.r_[b['N'],h['N']],uv=np.r_[b['uv'],h['uv']],w=np.r_[b['w'],h['w']],T=np.r_[BT[bk],T[keep]+n],R=np.r_[BR[bk],R[keep]],mean=M,J=J,mix=1)
def zone(c): G=c['P'][c['T']].mean(1);return G,c['R']
G,R_=zone(by['32']);plain(by['32'],R_==2,(96,98,104))
plain(by['28'],zone(by['28'])[1]==1,(38,48,82),tol=.3);plain(by['33'],zone(by['33'])[1]==1,(44,52,70),tol=.1)
MIX=[('0','track'),('3','26'),('5','24'),('7','ollie'),('9','31'),('10','25'),('11','track'),('2','34'),('0','24'),('3','25'),('5','33'),('7','26'),('22','ollie'),
     ('1','29'),('4','28'),('6','sophia'),('8','35'),('12','lace'),('13','38'),('1','lace'),('4','29'),('28','lace')]
C+=[head(by[a],by[b],a+'+'+b) for a,b in MIX if a in by and b in by]
AT=np.asarray(A).astype(float);bin_=[];meta=[];off=0
for c in C:
    # vertices split where two parts meet
    T=c['T'];key=T*8+c['R'][:,None];uq,inv=np.unique(key,return_inverse=True);v=uq//8;r=uq%8;T=inv.reshape(-1,3);w=c['w'][v];o=np.argsort(-w,1)[:,:3];ww=np.take_along_axis(w,o,1);ww/=ww.sum(1,keepdims=True)
    N=c['N'][v];N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9)
    f=np.c_[c['P'][v],N,c['uv'][v],o,ww,r].astype('<f4');u=c['uv'][v][T];K=np.zeros((len(T),3))
    for q in((1/3,1/3,1/3),(.6,.2,.2),(.2,.6,.2),(.2,.2,.6)): z_=(u*np.array(q)[None,:,None]).sum(1);K+=sys_lin(AT[np.clip((z_[:,1]*AH).astype(int),0,AH-1),np.clip((z_[:,0]*AW).astype(int),0,AW-1)]/255.)/4
    b=f.tobytes()+T.astype('<u4').tobytes()+K.astype('<f4').tobytes();bin_.append(b)
    def pk(m): return None if m is None else [round(float(q),4) for q in m]
    meta.append(dict(name=c['name'],desc=c['desc'],f=int(c['f']),v=len(v),t=len(T),off=off,J=np.round(c['J'],4).tolist(),mean={str(k):pk(m) for k,m in c['mean'].items()},mix=c.get('mix',0)));off+=len(b)
open('cast/mesh.bin','wb').write(b''.join(bin_));json.dump(meta,open('cast/mesh.json','w'));A.save('cast/cast.jpg',quality=88);print(len(meta),'people',{k:v for k,v in X.items()},off/1e6)
