# repaints a car's texture from what is where on the car, instead of the torn patches it came with
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from scipy import ndimage as nd
V="/tmp/claude-0/s/402911906921/scratchpad/dev56/tex_orig/"
F='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
class Car:
    def __init__(s,name):
        z=np.load(name+'.npz');s.name=name;s.K=z['K'];s.m=s.K>0;s.P=z['P'][s.m];s.N=z['N'][s.m];s.x,s.y,s.z=s.P.T;s.az=np.abs(s.z);s.nx,s.ny,s.nz=s.N.T
        s.old=np.array(Image.open(V+f'services_{name}.jpg').convert('RGB'))[s.m].astype(np.float32)
        s.omr=np.array(Image.open(V+f'services_{name}_mr.jpg').convert('RGB').resize(s.K.shape[::-1],3))[s.m].astype(np.float32)
        s.c=np.zeros_like(s.old);s.mr=np.zeros_like(s.old);s.flat=np.zeros(len(s.x),np.float32)
    def put(s,a,col,rough=.28,metal=0,glass=0):
        a=np.clip(np.asarray(a,np.float32),0,1)[:,None];s.c=s.c*(1-a)+np.asarray(col,np.float32)*a;s.mr=s.mr*(1-a)+np.array([glass,rough,metal],np.float32)*255*a
    def mul(s,a,k):a=np.clip(np.asarray(a,np.float32),0,1)[:,None];s.c=s.c*(1-a*(1-k))
    # a drawing on a plane (u,v in metres), 1.5 mm a dot
    def draw(s,u,v,box,f,mm=.0015,blur=1.):
        x0,y0,x1,y1=box;W,H=int((x1-x0)/mm)+1,int((y1-y0)/mm)+1;im=Image.new('L',(W,H));f(ImageDraw.Draw(im),lambda x,y:((x-x0)/mm,(y1-y)/mm),im);a=np.array(im.filter(ImageFilter.GaussianBlur(blur)),np.float32)/255
        r=nd.map_coordinates(a,[(y1-v)/mm,(u-x0)/mm],order=1,mode='constant',cval=0);return r
    def poly(s,u,v,pts,grow=0.,blur=1.5):
        xs,ys=zip(*pts);p=.06+grow;box=(min(xs)-p,min(ys)-p,max(xs)+p,max(ys)+p)
        def f(d,t,im):
            q=[t(*p) for p in pts];d.polygon(q,fill=255)
            if grow:d.line(q+[q[0],q[1]],fill=255,width=int(grow*2/.0015),joint='curve')
        return s.draw(u,v,box,f,blur=blur)
    def line(s,u,v,pts,w=.007,blur=1.):
        xs,ys=zip(*pts);return s.draw(u,v,(min(xs)-.03,min(ys)-.03,max(xs)+.03,max(ys)+.03),lambda d,t,im:d.line([t(*p) for p in pts],fill=255,width=max(1,round(w/.0015)),joint='curve'),blur=blur)
    def text(s,u,v,cx,cy,h,txt,w=None,font=F):
        mm=.0015;H=round(h/mm);ft=ImageFont.truetype(font,int(H*1.37));b=ft.getbbox(txt);im=Image.new('L',(b[2]-b[0],b[3]-b[1]));ImageDraw.Draw(im).text((-b[0],-b[1]),txt,font=ft,fill=255);W=round((w/mm) if w else im.width*H/im.height);im=im.resize((W,H),3).filter(ImageFilter.GaussianBlur(.8));a=np.array(im,np.float32)/255
        return nd.map_coordinates(a,[H/2-(v-cy)/mm,(u-cx)/mm+W/2],order=1,mode='constant',cval=0)
    # how much of the old paint round about belongs to a class: smooth edges instead of torn ones
    def field(s,cls,vox=.01,sig=1.3):
        o=s.P.min(0)-.05;q=(s.P-o)/vox;n=np.ceil(q.max(0)).astype(int)+6;i=np.round(q).astype(int);a=np.zeros(n,np.float32);b=np.zeros(n,np.float32);np.add.at(a,tuple(i.T),cls.astype(np.float32));np.add.at(b,tuple(i.T),1)
        a=nd.gaussian_filter(a,sig);b=nd.gaussian_filter(b,sig);return nd.map_coordinates(a,q.T,order=1)/np.maximum(nd.map_coordinates(b,q.T,order=1),1e-4)
    def save(s,q=88,extra=''):
        h,w=s.K.shape;out=[]
        for v,sz,nm in((s.c,2048,''),(s.mr,1024,'_mr')):
            im=np.zeros((h,w,3),np.float32);im[s.m]=v;idx=nd.distance_transform_edt(~s.m,return_distances=False,return_indices=True);im=im[tuple(idx)];o=Image.fromarray(np.clip(im+.5,0,255).astype(np.uint8))
            if sz!=w:o=o.resize((sz,sz),3)
            f=f'out_{s.name}{nm}.jpg';o.save(f,quality=q,subsampling=0 if not nm else 2,optimize=True,progressive=False);out.append(f)
        # the old relief held a maker's badge, a force crest and noise: flat instead (shape comes from the smoothed normals)
        f=f'out_{s.name}_n.jpg';Image.new('RGB',(256,256),(128,128,255)).save(f,quality=90,subsampling=0);out.append(f);return out
def st(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def cov(d,w=.003):return np.clip(d/w+.5,0,1)
YEL,BLU,WHI,BLK,DRK=(219,229,28),(18,64,150),(233,235,237),(17,18,20),(36,37,39)
def plate(c,u,v,cx,cy,w,h,txt,yellow,on):
    a=cov(np.minimum(w/2-np.abs(u-cx),h/2-np.abs(v-cy)))*on;c.put(cov(np.minimum(w/2+.008-np.abs(u-cx),h/2+.008-np.abs(v-cy)))*on,(20,20,21),.5);c.put(a,(236,196,34) if yellow else (238,238,234),.35);c.put(c.text(u,v,cx,cy,h*.66,txt,w*.86)*on,(14,14,16),.4);c.flat=np.maximum(c.flat,a)
def chevron(c,on,cy=0,p=.17):
    q=(c.y-cy+c.az)/p;f=q-np.floor(q/2)*2;a=np.minimum(np.abs(f-0),np.minimum(np.abs(f-1),np.abs(f-2)))*p*.7;r=(f<1).astype(np.float32);r=np.where(r>0,.5+np.minimum(a/.004,.5),.5-np.minimum(a/.004,.5));c.put(on,YEL,.34);c.put(on*r,(196,26,22),.34)
