# grit65.py OUT: draws the pictures of the zombie screens (all made here, nothing copied): grime, blood, smear, worn lettering, torn card, painted button
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
O=sys.argv[1]+'/';R=np.random.default_rng(65)
def noise(w,h,cell,oct=5,p=.55,sx=1):
    a=np.zeros((h,w));k=1;t=0
    for i in range(oct):
        c=max(1,cell/2**i);g=R.random((int(h/c)+3,int(w/(c*sx))+3)).astype('f4')
        a+=k*np.asarray(Image.fromarray(g).resize((w,h),Image.BICUBIC));t+=k;k*=p
    a/=t;return (a-a.min())/(a.max()-a.min())
sm=lambda a,x,y:np.clip((a-x)/(y-x),0,1)**2*(3-2*np.clip((a-x)/(y-x),0,1))
def blur(a,r):return np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(r)))/255.
def lines(w,h,n,long,wide=(1,2),steep=.25,v=(60,255)):
    im=Image.new('L',(w,h));d=ImageDraw.Draw(im)
    for _ in range(n):
        x,y=R.random()*w,R.random()*h;a=(R.normal(0,steep) if R.random()<.7 else R.random()*3.1);l=long*R.random()**2+8;P=[(x,y)]
        for i in range(5):a+=R.normal(0,.05);x+=np.cos(a)*l/5;y+=np.sin(a)*l/5;P.append((x,y))
        d.line(P,fill=int(R.integers(*v)),width=int(R.integers(wide[0],wide[1]+1)))
    return np.asarray(im)/255.
def save(n,rgb,a=None,q=60):
    m=(np.clip(rgb,0,1)*255).astype('u1')
    if a is not None:m=np.dstack([m,(np.clip(a,0,1)*255).astype('u1')])
    Image.fromarray(m).save(O+n,quality=q,method=6,alpha_quality=70)
mixc=lambda a,b,t:a*(1-t[...,None])+np.array(b)*t[...,None]
# 1. grime: a wall in a cellar, wet, rusted, scratched
w,h=960,540;n=noise(w,h,240);f=noise(w,h,18,4);st=noise(w,h,70,4,sx=.16)*np.linspace(1,.55,h)[:,None]
c=np.ones((h,w,3))*np.array([.122,.113,.098]);c*=(.5+1.0*n)[...,None];c+=(f-.5)[...,None]*.045
c=mixc(c,(.235,.105,.045),sm(noise(w,h,150),.56,.86)*(.35+.65*f)*.75);c=mixc(c,(.02,.018,.015),sm(st,.5,.8)*.75)
c+=lines(w,h,90,190)[...,None]*np.array([.12,.11,.09])*sm(noise(w,h,200),.35,.7)[...,None];c-=lines(w,h,60,240,(1,3))[...,None]*.05
p=noise(w,h,60,4);e=np.abs(p-.47);c+=(np.clip(.012-e,0,1)/.012*.055)[...,None];save('grit65.webp',c,q=52)
# 2. blood: one hit on the wall with drops round it and runs under it
w,h=760,560;im=Image.new('L',(w,h));d=ImageDraw.Draw(im);cx,cy=w*.6,h*.3
def blob(x,y,r,k=.28,n=30):
    a=np.linspace(0,2*np.pi,n,endpoint=False);q=r*(1+R.normal(0,k,n));d.polygon([(x+np.cos(t)*u,y+np.sin(t)*u) for t,u in zip(a,q)],fill=255)
for i in range(16):blob(cx+R.normal(0,52),cy+R.normal(0,30),R.uniform(20,56),.12)
for i in range(250):
    t=R.random()*2*np.pi;D=70+R.exponential(95);s=max(1.,R.exponential(7)*(1-D/620));x,y=cx+np.cos(t)*D*1.25,cy+np.sin(t)*D*.8
    L=R.uniform(0,1)**2*s*7  # flung outwards: round in front, a thin tail behind
    for k in np.linspace(0,1,int(L)+2):q=s*(1-k)**1.6*.95+.35;X,Y=x-np.cos(t)*L*k,y-np.sin(t)*L*k*.8;d.ellipse([X-q,Y-q*.85,X+q,Y+q*.85],fill=255)
for i in range(15):
    x=cx+R.normal(0,78);y=cy+R.uniform(0,50);l=R.uniform(60,300)*R.random()**.5;u=R.uniform(1.6,4.6)
    for k in range(int(l)):d.ellipse([x-u*(1-.45*k/l),y+k-2,x+u*(1-.45*k/l),y+k+2],fill=255);x+=R.normal(0,.16)
    d.ellipse([x-u*1.35,y+l-u*2.4,x+u*1.35,y+l+u*1.2],fill=255)
a=np.asarray(im)/255.;soft=blur(a,1.1);a=sm(soft+(noise(w,h,9,3)-.5)*.42,.38,.62);dp=blur(a,9);n=noise(w,h,60)
c=np.ones((h,w,3))*np.array([.36,.022,.016]);c=mixc(c,(.115,.008,.008),sm(dp*(.5+n),.42,.98));c=mixc(c,(.60,.07,.045),sm(blur(a,2)-np.roll(np.roll(blur(a,2),-3,0),-2,1),.16,.6)*.8)
save('blood65.webp',c,a*(.80+.2*n),q=62)
# 3. smear: a hand dragged across; wide, dry at the end
w,h=1000,250;y=np.linspace(-1,1,h)[:,None];x=np.linspace(0,1,w)[None];br=noise(w,h,14,4,sx=26);n=noise(w,h,90)
edge=.62+.2*noise(w,1,120,4)-.10*x+.10*(br-.5);b=sm(edge-np.abs(y+.06*np.sin(x*7)),-.015,.10)
a=b*sm(x+(br-.5)*.22,.015,.055)*sm(1.02-x+(br-.5)*.62,.02,.30)*(1-.92*sm(br+x*.18,.66,.80));c=np.ones((h,w,3))*np.array([.30,.018,.014]);c=mixc(c,(.09,.006,.006),sm(n+br*.4,.5,1.15));save('smear65.webp',c,a*.93,q=52)
# 4. wear: what is left of painted letters (only its transparency is used)
w,h=720,240;a=1-sm(noise(w,h,20,5,.7),.655,.72)*.95;a*=1-sm(noise(w,h,5,2),.80,.93)*.85;a*=1-np.clip(lines(w,h,70,150,(1,2),.5),0,1)*.9;save('wear65.webp',np.ones((h,w,3)),a,q=20)
# 5. torn card, 6. painted button: transparency only
def rough(w,h,m,am,cell):
    X=np.minimum(np.arange(w),np.arange(w)[::-1])[None]*np.ones((h,1));Y=np.minimum(np.arange(h),np.arange(h)[::-1])[:,None]*np.ones((1,w))
    D=np.minimum(X,Y);return sm(D-m-am*(noise(w,h,cell,5,.62)-.5)*2,-.8,1.2)
save('torn65.webp',np.ones((560,1000,3)),rough(1000,560,7,7,46),q=20)
a=rough(560,112,6,6,22);br=noise(560,112,8,3,sx=22);a*=1-.8*sm(br+np.linspace(-.1,.12,560)[None],.78,.88);save('paint65.webp',np.ones((112,560,3)),a,q=20)
