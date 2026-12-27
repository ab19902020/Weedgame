# straight views of the car made of its texture dots: side, front, back, top
import numpy as np,sys
from PIL import Image
def views(P,N,K,rgb,mm=.0035,only=None):
    m=K>0
    if only is not None:m&=only
    p=P[m];n=N[m];c=rgb[m];out=[]
    for ax,ay,s,fl in((0,1,2,1),(0,1,2,-1),(2,1,0,1),(2,1,0,-1),(0,2,1,1)):
        k=n[:,s]*fl>.05;q=p[k];cc=c[k];d=q[:,s]*fl;o=np.argsort(d);q=q[o];cc=cc[o]
        X=((q[:,ax]-p[:,ax].min())/mm).astype(int);Y=((q[:,ay]-p[:,ay].min())/mm).astype(int);W,H=X.max()+2,Y.max()+2;im=np.zeros((H,W,3),np.uint8)+90
        for dx in(0,1):
            for dy in(0,1): im[H-1-np.minimum(Y+dy,H-1),np.minimum(X+dx,W-1)]=cc
        out.append(Image.fromarray(im))
    return out
def sheet(V,f):
    W=max(V[0].width+V[2].width,V[4].width+V[3].width)+20;H=V[0].height+V[1].height+V[4].height+20;o=Image.new('RGB',(W,H),(90,90,90));o.paste(V[0],(0,0));o.paste(V[1],(0,V[0].height+10));o.paste(V[4],(0,V[0].height*2+20));o.paste(V[2],(V[0].width+20,0));o.paste(V[3],(V[0].width+20,V[0].height+10));o.save(f);return o.size
if __name__=='__main__':
    nm=sys.argv[1];z=np.load(nm+'.npz');src=sys.argv[2] if len(sys.argv)>2 else '/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/vehicles/services_%s.jpg'%nm
    print(sheet(views(z['P'],z['N'],z['K'],np.array(Image.open(src).convert('RGB'))),'../shots/ortho_%s.jpg'%nm))
