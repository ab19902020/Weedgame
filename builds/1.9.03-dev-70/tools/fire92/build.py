# the fire engine: new texture layout (flat views, no mirrored letters), painted grille, lamps, doors; real slats, lamps, wipers and plates
import json,sys,math,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
D='/tmp/claude-0/s/402911906921/scratchpad/fire92/';V='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/vehicles/'
J=json.load(open(D+'fireengine.json'));B=open(D+'fireengine.bin','rb').read();L=J['layout'];n=J['vertices']
P=np.frombuffer(B,'f4',n*3,L['position']['offset']).reshape(-1,3).copy();uv=np.frombuffer(B,'u2',n*2,L['uv']['offset']).reshape(-1,2)/65535;pt=np.frombuffer(B,'u1',n,L['part']['offset']).copy();I=np.frombuffer(B,'u2',J['indices'],L['index']['offset']).copy();N=np.frombuffer(B,'i1',n*4,L['normal']['offset']).reshape(-1,4).copy()
S=2048;RED=(170,14,20);YEL=(247,208,0);WHT=(236,238,232);BLK=(17,17,19)
u,v=uv[:,0],uv[:,1];R=lambda a,b,c,d:(u>a)&(u<b)&(v>c)&(v<d)
sA=R(.5,1.01,.005,.1875);sB=R(.5,1.01,.1875,.375);fr=R(.5,.75,.375,.625);re=R(.75,1.01,.375,.625);ro=R(.5,1.01,.625,.8125);sh=R(-.01,.25,.5,.75)
q=uv*S;SS=284;FS=320
def side(x,y,o):return (x+3.6)*SS+10,o+(2.5-y)*SS
q[sA]=np.stack([(P[sA,0]+3.6)*SS+10,16+(2.5-P[sA,1])*SS],1)
q[sB]=np.stack([(3.45-P[sB,0])*SS+10,612+(2.5-P[sB,1])*SS],1)
q[fr]=np.stack([(1.2-P[fr,2])*FS+4,1212+(2.55-P[fr,1])*FS],1)
q[re]=np.stack([(1.2+P[re,2])*FS+780,1212+(2.55-P[re,1])*FS],1)
q[sh]=np.stack([1556+uv[sh,0]*S-.02*S,1216+uv[sh,1]*S-.5*S],1)
q[ro]=np.stack([1556+(uv[ro,0]-.51)*S*.5,1760+(uv[ro,1]-.63)*S*.7],1)
print('ranges',[(k,q[m].min(0).round().tolist(),q[m].max(0).round().tolist()) for k,m in dict(sA=sA,sB=sB,fr=fr,re=re,sh=sh,ro=ro).items()])
# ---- paint, at twice the size, then reduced
old=Image.open(D+'fireengine.jpg').convert('RGB')
im=Image.new('RGB',(S*2,S*2),BLK);d=ImageDraw.Draw(im)
F=lambda s,f='/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf':ImageFont.truetype(f,int(s))
def rect(x0,y0,x1,y1,c,r=0,w=None,o=None):
  a=[min(x0,x1)*2,min(y0,y1)*2,max(x0,x1)*2,max(y0,y1)*2]
  (d.rounded_rectangle(a,r*2,fill=c,outline=o,width=w or 1) if r else d.rectangle(a,fill=c,outline=o,width=w or 1))
def text(x,y,s,h,c,anchor='mm',maxw=None):
  f=F(h*2/.727)
  if maxw:
    while f.getlength(s)>maxw*2:h*=.97;f=F(h*2/.727)
  d.text((x*2,y*2),s,font=f,fill=c,anchor=anchor)
def crest(x,y,h):
  w=h*.8;p=lambda k:[((x+a*w*k)*2,(y+b*h*k)*2) for a,b in[(-.5,-.5),(.5,-.5),(.5,.02),(.36,.26),(0,.5),(-.36,.26),(-.5,.02)]]
  d.polygon(p(1),fill=YEL);d.polygon(p(.88),fill=(12,82,44));
  for k in range(8):
    a=k*math.pi/4;d.polygon([((x+math.cos(a)*h*.29)*2,(y-h*.06+math.sin(a)*h*.29)*2),((x+math.cos(a+.36)*h*.13)*2,(y-h*.06+math.sin(a+.36)*h*.13)*2),((x+math.cos(a-.36)*h*.13)*2,(y-h*.06+math.sin(a-.36)*h*.13)*2)],fill=(232,236,240))
  d.ellipse([(x-h*.15)*2,(y-h*.21)*2,(x+h*.15)*2,(y+h*.09)*2],fill=(150,14,20),outline=(232,236,240),width=3);text(x,y-h*.06,'GC',h*.13,WHT)
def line(pts,c,w):d.line([(a*2,b*2) for a,b in pts],fill=c,width=int(w*2),joint='curve')
DK=(74,4,8);LT=(214,60,60)
def gap(pts):line([(a+1,b+1) for a,b in pts],LT,.8);line(pts,DK,1.8)
for o,fl in((16,0),(612,1)):
  X=(lambda x:(3.45-x)*SS+10) if fl else (lambda x:(x+3.6)*SS+10);Y=lambda y:o+(2.5-y)*SS
  rect(0,o-14,S,o+588,RED)
  # yellow band above and below, the chequers between
  y0,y1=Y(1.27),Y(.87);h=(y1-y0)/2;w=h*1.25
  k=0;x=0
  while x<S:
    rect(x,y0,x+w,y0+h,YEL if k%2==0 else RED);rect(x,y0+h,x+w,y0+2*h,RED if k%2==0 else YEL);x+=w;k+=1
  line([(0,y0-3),(S,y0-3)],WHT,2.4);line([(0,y1+3),(S,y1+3)],WHT,2.4)
  # letters: on the body, over the lockers; on the cab, under the windows
  text((X(-3.45)+X(.25))/2,Y(2.33),'GREEN COUNTY FIRE & RESCUE SERVICE',.10*SS,WHT,maxw=3.45*SS)
  text((X(.62)+X(2.06))/2,Y(1.62),'FIRE & RESCUE',.17*SS,WHT,maxw=1.36*SS)
  crest(X(2.58),Y(1.49),.33*SS)
  # doors of the cab, with shut lines, grab rail, hinges
  for a,b,yb in((.50,1.62,.80),(2.10,3.17,.96)):
    gap([(X(a),Y(yb)),(X(a),Y(2.425)),(X(b),Y(2.425)),(X(b),Y(yb))])
    for hy in(2.2,1.45,1.1):rect(X(b if a>2 else a)-3,Y(hy)-7,X(b if a>2 else a)+3,Y(hy)+7,(120,8,14))
  gap([(X(.42),Y(.6)),(X(.42),Y(2.5))])
  # lockers: black rubber round each shutter, small plates
  for a,b,yb,yt in((-3.44,-2.49,.62,2.18),(-2.40,-1.19,1.335,2.18),(-1.07,.23,.62,2.18)):rect(X(a)-3,Y(yt)-3,X(b)+3,Y(yb)+3,(24,22,24),4)
  for a in(-2.44,-1.13):line([(X(a),Y(.6)),(X(a),Y(2.28))],(120,8,14),1.2)
  text(X(-1.8),Y(1.30)+0,'',8,WHT)
  # road dirt towards the sills
  for k in range(46):
    t=k/46;yy=Y(.46)-k*1.1;im.paste(Image.blend(im.crop((0,int(yy*2),S*2,int(yy*2)+3)),Image.new('RGB',(S*2,3),(58,46,38)),.42*(1-t)**1.6),(0,int(yy*2)))
# front
X=lambda z:(1.2-z)*FS+4;Y=lambda y:1212+(2.55-y)*FS
rect(0,1206,772,1206+720,RED);rect(0,1206,772,Y(2.345),WHT);text(X(0),Y(2.396),'FIRE & RESCUE',.070*FS,(150,12,18),maxw=1.9*FS)
rect(X(1.05),Y(1.53),X(-1.05),Y(1.462),(16,16,18),4)                                  # cowl under the screen
for z in(-.8,-.4,0,.4,.8):
  for k in range(9):rect(X(z)-26+k*6,Y(1.51),X(z)-23+k*6,Y(1.478),(44,44,47))
rect(X(.63),Y(1.36),X(-.63),Y(1.02),(12,12,13),10);rect(X(.63),Y(1.36),X(-.63),Y(1.02),None,10,w=7,o=(150,152,156))
gap([(X(1.12),Y(1.445)),(X(-1.12),Y(1.445))]);gap([(X(1.12),Y(.985)),(X(-1.12),Y(.985))]);gap([(X(.70),Y(1.44)),(X(.70),Y(.99))]);gap([(X(-.70),Y(1.44)),(X(-.70),Y(.99))])
for s in(1,-1):rect(X(s*.73),Y(1.27),X(s*1.09),Y(1.03),(14,14,16),12)
y0,y1=Y(.965),Y(.715);w=(X(-1.2)-X(1.2))/12
for k in range(12):rect(X(1.2)+k*w,y0,X(1.2)+(k+1)*w,(y0+y1)/2,YEL if k%2==0 else RED);rect(X(1.2)+k*w,(y0+y1)/2,X(1.2)+(k+1)*w,y1+40,RED if k%2==0 else YEL)
# back
X=lambda z:(1.2+z)*FS+780;Y=lambda y:1212+(2.55-y)*FS
rect(774,1206,1548,1206+720,RED);x0,x1=X(-1.2),X(1.2);yt,yb=Y(1.72),Y(.40)
ch=Image.new('RGB',(int((x1-x0)*2),int((yb-yt)*2)),RED);cd=ImageDraw.Draw(ch);W2=ch.width;st=.15*FS*2*1.414
for k in range(-2,16):
  a=k*2*st;cd.polygon([(0,a),(W2/2,a+W2/2),(W2/2,a+W2/2+st),(0,a+st)],fill=YEL);cd.polygon([(W2,a),(W2/2,a+W2/2),(W2/2,a+W2/2+st),(W2,a+st)],fill=YEL)
im.paste(ch,(int(x0*2),int(yt*2)));line([(x0,yt),(x1,yt)],WHT,2.6)
text(X(0),Y(1.862),'KEEP BACK',.125*FS,WHT,maxw=1.0*FS);text(X(-.83),Y(1.92),'FIRE',.13*FS,WHT,maxw=.42*FS);
rect(X(-.57),Y(1.785),X(.57),Y(.875),(24,22,24),4);crest(X(-.83),Y(2.24),.25*FS)
gap([(X(-1.14),Y(2.05)),(X(-.58),Y(2.05))]);gap([(X(.58),Y(2.05)),(X(1.14),Y(2.05))])
# shutter: finer slats with a light edge each
for k in range(64):
  y=1212+k*8;rect(1552,y,2048,y+8,(152,155,160));rect(1552,y,2048,y+1.6,(196,199,204));rect(1552,y+5.6,2048,y+8,(98,101,106))
# roof with its call sign, plates, small colours
rect(1552,1740,2048,2048,(214,216,210));text(1556+(.915-.51)*S*.5+0,1760+(.717-.63)*S*.7,'G21',70,BLK) if 0 else text(1863,1880,'G21',92,BLK,maxw=210)
PL=(20,1950)
rect(PL[0],PL[1],PL[0]+200,PL[1]+44,(244,244,240),5,3,(20,20,20));text(PL[0]+100,PL[1]+22,'GC21 FRS',26,(14,14,16));rect(PL[0]+220,PL[1],PL[0]+420,PL[1]+44,(248,204,20),5,3,(20,20,20));text(PL[0]+320,PL[1]+22,'GC21 FRS',26,(14,14,16))
sw={}
def swatch(k,x,y,c,r=0):
  rect(x,y,x+44,y+44,c);sw[k]=(x+22,y+22)
swatch('chrome',480,1950,(196,199,204));swatch('slat',530,1950,(46,46,50));swatch('amber',580,1950,(236,122,6));swatch('black',630,1950,(14,14,16))
# lens: a round lamp with a bright middle, 48 px
lx,ly=720,1976
for r,c in((25,(120,124,130)),(22,(176,182,190)),(17,(214,220,228)),(10,(246,248,250)),(5,(255,255,255))):d.ellipse([(lx-r)*2,(ly-r)*2,(lx+r)*2,(ly+r)*2],fill=c)
sw['lens']=(lx,ly)
im=im.resize((S,S),Image.LANCZOS)
im.paste(old.crop((0,0,72,8)),(0,0))
# ---- added shapes
nv,nn,nq,np9,ni=[],[],[],[],[]
def quad(a,b,c,e,nrm,t):
  k=n+len(nv);nv.extend([a,b,c,e]);nn.extend([nrm]*4);nq.extend(t if isinstance(t,list) else [t]*4);np9.extend([0]*4);ni.extend([k,k+1,k+2,k,k+2,k+3])
T=P[I.reshape(-1,3)]
def xf(y,z,sg=1):
  a,b,c=T[:,0],T[:,1],T[:,2];d9=(b[:,1]-c[:,1])*(a[:,2]-c[:,2])+(c[:,2]-b[:,2])*(a[:,1]-c[:,1]);ok=np.abs(d9)>1e-9;d9=np.where(ok,d9,1)
  U=((b[:,1]-c[:,1])*(z-c[:,2])+(c[:,2]-b[:,2])*(y-c[:,1]))/d9;W=((c[:,1]-a[:,1])*(z-c[:,2])+(a[:,2]-c[:,2])*(y-c[:,1]))/d9;Q=1-U-W;m=ok&(U>=-1e-6)&(W>=-1e-6)&(Q>=-1e-6);x=(U*a[:,0]+W*b[:,0]+Q*c[:,0])[m];x=x[(x*sg>2.6)];return (x.max() if sg>0 else x.min())
def bar(y,z0,z1,h,dp,t,lift=.004):   # a bar across the front, following it
  zs=np.linspace(z0,z1,5)
  for i in range(4):
    a,b=zs[i],zs[i+1];xa,xb=xf(y,a)+lift,xf(y,b)+lift
    quad([xa+dp,y-h/2,a],[xb+dp,y-h/2,b],[xb+dp*.7,y+h/2,b],[xa+dp*.7,y+h/2,a],[124,20,0],t)
    quad([xa+dp*.7,y+h/2,a],[xb+dp*.7,y+h/2,b],[xb-.01,y+h/2,b],[xa-.01,y+h/2,a],[0,127,0],t);quad([xa-.01,y-h/2,a],[xb-.01,y-h/2,b],[xb+dp,y-h/2,b],[xa+dp,y-h/2,a],[0,-127,0],t)
for k in range(6):bar(1.075+k*.046,.60,-.60,.024,.030,sw['slat'])
bar(1.362,.645,-.645,.020,.036,sw['chrome']);bar(1.018,.645,-.645,.020,.036,sw['chrome'])
def disc(y,z,r,x9,t,ring):   # lamp: chrome ring standing out, lens inside
  M=14
  for i in range(M):
    a,b=i/M*2*math.pi,(i+1)/M*2*math.pi;p=lambda g,R9,dx:[x9+dx,y+math.sin(g)*R9,z-math.cos(g)*R9]
    k=n+len(nv);nv.extend([p(a,r*.86,.012),p(b,r*.86,.012),[x9+.020,y,z]]);nn.extend([[127,0,0]]*3);np9.extend([0]*3)
    nq.extend([(t[0]-math.cos(a)*21,t[1]-math.sin(a)*21),(t[0]-math.cos(b)*21,t[1]-math.sin(b)*21),t] if ring else [t]*3);ni.extend([k,k+1,k+2])
    if ring:
      quad(p(a,r,.026),p(b,r,.026),p(b,r*.86,.014),p(a,r*.86,.014),[110,0,0],sw['chrome']);quad(p(a,r*1.02,-.02),p(b,r*1.02,-.02),p(b,r,.026),p(a,r,.026),[40,int(math.sin((a+b)/2)*118),int(-math.cos((a+b)/2)*118)],sw['chrome'])
for s in(1,-1):
  x=max(xf(1.15,s*.82),xf(1.15,s*.98))
  disc(1.15,s*.815,.078,x,sw['lens'],True);disc(1.15,s*.975,.062,min(x,xf(1.15,s*.975)+.012),sw['lens'],True)
  x=xf(1.055,s*.90)+.004;quad([x+.01,1.040,s*.90+.13],[x+.01,1.040,s*.90-.13],[x+.01,1.068,s*.90-.13],[x+.01,1.068,s*.90+.13],[127,0,0],sw['amber'])
# wipers on the screen
for z0,z1 in((.72,.10),(-.12,-.74)):
  a=np.array([xf(1.545,z0)+.022,1.545,z0]);b=np.array([xf(1.80,z1)+.022,1.80,z1]);w=np.array([0,.012,.005])
  quad((a-w).tolist(),(b-w).tolist(),(b+w).tolist(),(a+w).tolist(),[124,24,0],sw['black']);c=(a+b)/2;e=np.array([xf(1.50,(z0+z1)/2-.02)+.02,1.50,(z0+z1)/2-.02]);w2=np.array([0,0,.012]);quad((e+w2).tolist(),(e-w2).tolist(),(c-w2+[.008,0,0]).tolist(),(c+w2+[.008,0,0]).tolist(),[124,24,0],sw['black'])
# number plates
xp=xf(.585,0)+.006;pl=lambda x0:[(x0,PL[1]+44),(x0+200,PL[1]+44),(x0+200,PL[1]),(x0,PL[1])]
quad([xp,.53,.26],[xp,.53,-.26],[xp,.645,-.26],[xp,.645,.26],[127,0,0],pl(PL[0]))
xp=xf(.79,0,-1)-.006;quad([xp,.735,-.26],[xp,.735,.26],[xp,.85,.26],[xp,.85,-.26],[-127,0,0],pl(PL[0]+220))
# the two small lamps under the screen are amber
t=I.reshape(-1,3);st=sh[t].all(1);c=P[t].mean(1);lk=(c[:,1]>.60)&(c[:,1]<2.3)&(((c[:,0]>-3.46)&(c[:,0]<-2.47))|((c[:,0]>-1.09)&(c[:,0]<.25))|((c[:,0]>-2.42)&(c[:,0]<-1.17)&(c[:,1]>1.30))|(c[:,0]<-3.5))&((np.abs(c[:,2])>1.0)|(c[:,0]<-3.5));lk|=(c[:,1]>1.25)|(c[:,0]<-3.5)
keep=np.zeros(n,bool);keep[np.unique(t[st&lk])]=True;dark=np.zeros(n,bool);dark[np.unique(t[st&~lk])]=True;dark&=~keep;print('dark',dark.sum(),'locker',keep.sum());q[dark]=sw['black']
m=(P[:,0]>3.2)&(np.abs(P[:,2])>.7)&(P[:,1]>1.34)&(P[:,1]<1.46)&(uv[:,1]<.004);print('amber',m.sum());q[m]=sw['amber']
P2=np.vstack([P,np.array(nv,'f4')]).astype('f4');N2=np.vstack([N,np.array([[*map(int,a),0] for a in nn],'i1')]).astype('i1');Q2=np.vstack([q,np.array(nq,float)]);U2=(Q2/S*65535).round().clip(0,65535).astype('u2');T2=np.concatenate([pt,np.array(np9,'u1')]).astype('u1');I2=np.concatenate([I,np.array(ni,'u2')]).astype('u2')
if '--check' in sys.argv:print('winding of the old',)
out=b'';lay={}
for k,a in(('position',P2),('normal',N2),('uv',U2),('part',T2),('index',I2)):
  b=a.tobytes();b+=b'\0'*(-len(b)%4) if k!='index' else b'';lay[k]={'offset':len(out),'bytes':a.nbytes};out+=b
J['layout']=lay;J['vertices']=len(P2);J['indices']=len(I2);J['cars'][0]['vCount']=len(P2);J['cars'][0]['iCount']=len(I2)
open(V+'fireengine.bin','wb').write(out) if False else None
import os
for f,w in(('bin',lambda p:open(p,'wb').write(out)),('json',lambda p:json.dump(J,open(p,'w'),separators=(',',':'))),('jpg',lambda p:im.save(p,quality=88,optimize=True))):
  p=V+'fireengine.'+f;t=p+'.new';im.save(t,'JPEG',quality=88,optimize=True) if f=='jpg' else w(t);os.replace(t,p)
# way round of the triangles: all of the front must agree with the old ones
t=I.reshape(-1,3);g=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]);print('old agrees',float(((g*N[t].mean(1)[:,:3]).sum(1)>0).mean()));t=np.array(ni).reshape(-1,3);g=np.cross(P2[t[:,1]]-P2[t[:,0]],P2[t[:,2]]-P2[t[:,0]]);bad=(g*N2[t].astype(float).mean(1)[:,:3]).sum(1)<=0;print('new agrees',float((~bad).mean()),len(t));print(J['vertices'],J['indices'],[os.path.getsize(V+'fireengine.'+f) for f in('bin','jpg')])
