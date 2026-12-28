# picture of every wheel, lit from above, straight from the light pieces
import json,numpy as np,sys
from PIL import Image,ImageDraw
from math import pi
J=json.load(open('alloy92.json'));b=open('alloy92.bin','rb').read();q=sys.argv[1] if len(sys.argv)>1 else 'a';W=int(sys.argv[2]) if len(sys.argv)>2 else 430
pick=sys.argv[3].split(',') if len(sys.argv)>3 else list(J)
COL={'y10':(.22,.23,.25),'star20':(.03,.03,.035),'twin5':(.62,.64,.67),'v10cut':(.03,.03,.035),'blade10':(.03,.10,.28),'w15':(.62,.33,.03),'v10':(.30,.20,.15),'twist10':(.42,.20,.09),'cross':(.03,.03,.035),'petal':(.2,.21,.23),'swirl':(.03,.03,.04),'mesh':(.33,.23,.12),'hex5':(.025,.025,.03),'star5':(.45,.47,.52)}
def ren(k):
    d=J[k];o=d[q];n=o[2];P=np.frombuffer(b,'<i2',n*4,o[0]).reshape(-1,4)/32000;N=np.frombuffer(b,'i1',n*4,o[1]).reshape(-1,4)/127;I=np.frombuffer(b,'<u2',o[4],o[3]).reshape(-1,3);M=P[:,3]*32000/128/255
    s=W*.47;Z=np.full((W,W),-9.);C=np.zeros((W,W,3))+.86;yy,xx=np.mgrid[0:W,0:W];rr=np.hypot(xx-W/2,yy-W/2)/s
    # rim and dark inside
    C[(rr<1.04)]=.03;ring=(rr>.955)&(rr<1.04);base=np.array(COL.get(k,(.55,.57,.6)));C[ring]=(base*.9+.05) if not d['face'] else .75;C[(rr<.955)]=.012
    di=(rr<.70)&(rr>.3);C[di]=.09
    L=np.array([-.35,.75,.62]);L/=np.linalg.norm(L);H=L+np.array([0,0,1]);H/=np.linalg.norm(H)
    for t in range(d['n']):
        c,sn=np.cos(2*pi/d['n']*t),np.sin(2*pi/d['n']*t);X=(P[:,0]*c+P[:,1]*sn);Y=(-P[:,0]*sn+P[:,1]*c);Nr=np.stack([N[:,0]*c+N[:,1]*sn,-N[:,0]*sn+N[:,1]*c,N[:,2]],-1)
        px=X*s+W/2;py=W/2-Y*s
        for f in I:
            x=px[f];y=py[f];x0,x1=int(x.min()),int(x.max())+1;y0,y1=int(y.min()),int(y.max())+1
            if x0<0 or y0<0 or x1>=W or y1>=W:continue
            den=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
            if abs(den)<1e-9:continue
            gx=xx[y0:y1+1,x0:x1+1];gy=yy[y0:y1+1,x0:x1+1]
            a=((y[1]-y[2])*(gx-x[2])+(x[2]-x[1])*(gy-y[2]))/den;e=((y[2]-y[0])*(gx-x[2])+(x[0]-x[2])*(gy-y[2]))/den;g=1-a-e;m=(a>=-.002)&(e>=-.002)&(g>=-.002)
            if not m.any():continue
            z=a*P[f[0],2]+e*P[f[1],2]+g*P[f[2],2];zz=Z[y0:y1+1,x0:x1+1];m&=z>zz;zz[m]=z[m]
            nn=a[...,None]*Nr[f[0]]+e[...,None]*Nr[f[1]]+g[...,None]*Nr[f[2]];nn/=np.linalg.norm(nn,axis=-1,keepdims=True)+1e-9
            mm=(a*M[f[0]]+e*M[f[1]]+g*M[f[2]])[...,None];ao=(a*N[f[0],3]+e*N[f[1],3]+g*N[f[2],3])[...,None]
            col=base*(1-mm)+np.array([.62,.63,.65])*mm;dif=np.clip(nn@L,0,1)[...,None];sp=np.clip(nn@H,0,1)[...,None]**40;env=np.clip(nn[...,1:2]*.5+.5,0,1)
            v=(col*(.35+.75*dif+.35*env)+sp*(.35+.3*mm))*ao;cc=C[y0:y1+1,x0:x1+1];cc[m]=v[m]
    return Image.fromarray((np.clip(C,0,1)**(1/2.2)*255).astype(np.uint8))
cols=6;rows=-(-len(pick)//cols);S=Image.new('RGB',(cols*W,rows*W))
for i,k in enumerate(pick):
    im=ren(k);ImageDraw.Draw(im).text((8,6),k,fill=(200,0,0));S.paste(im,(i%cols*W,i//cols*W))
S.save('prev_'+q+'.jpg',quality=88)
