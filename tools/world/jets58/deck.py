# deck.py [samples] : the airliners' flight deck, seen from the captain's seat. x to the nose, y up from the floor, z to the right. Light baked by Blender (zed/venv/bin/python).
# -> www/props/air/deck.bin, deck.json, deck_t.webp
import numpy as np,math,json,os,sys,time
from PIL import Image,ImageDraw,ImageFont,ImageFilter
T0=time.time();say=lambda *a:print('%4.0fs'%(time.time()-T0),*a,flush=True);V=lambda *a:np.array(a,float);S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=S+'/game57/assets/www/props/air'
PARTS=['deck','art','scr','colL','colR','yokeL','yokeR','lev0','lev1','lev2','lev3','flapl','spdl','gearl','trim','dog','dogh','lamp'];M={k:([],[],[],[],[],[]) for k in PARTS}
def quad(g,p,col,uv=None,nr=None,tess=.12):
    p=[np.array(q,float) for q in p];w=max(np.linalg.norm(p[1]-p[0]),np.linalg.norm(p[2]-p[3]));h=max(np.linalg.norm(p[3]-p[0]),np.linalg.norm(p[2]-p[1]));nu,nv=max(1,int(np.ceil(w/tess-1e-6))),max(1,int(np.ceil(h/tess-1e-6)));uv=[(0,0)]*4 if uv is None else uv
    P,U,C,F,N,_=M[g];b=len(P);L=lambda q,u,v:(q[0]*(1-u)+q[1]*u)*(1-v)+(q[3]*(1-u)+q[2]*u)*v;uv=[np.array(q,float) for q in uv]
    for j in range(nv+1):
        for i in range(nu+1):P.append(L(p,i/nu,j/nv));U.append(L(uv,i/nu,j/nv));C.append(col);N.append(None if nr is None else L([np.array(x,float) for x in nr],i/nu,j/nv))
    for j in range(nv):
        for i in range(nu):a=b+j*(nu+1)+i;F+=[(a,a+1,a+nu+2),(a,a+nu+2,a+nu+1)]
def face(g,p,col,to,**k):# turned so that it looks towards the point or direction given
    p=[np.array(q,float) for q in p];n=np.cross(p[1]-p[0],p[2]-p[0]);n=n if np.linalg.norm(n)>1e-9 else np.cross(p[2]-p[0],p[3]-p[0])
    if n@(np.array(to,float)-sum(p)/4)<0:
        p=p[::-1]
        if k.get('uv'):k['uv']=k['uv'][::-1]
        if k.get('nr'):k['nr']=k['nr'][::-1]
    quad(g,p,col,**k)
def box(g,lo,hi,col,f='xXyYzZ',tess=.12):
    (a,b,c),(d,e,h)=lo,hi;Q=dict(x=[(a,b,c),(a,b,h),(a,e,h),(a,e,c)],X=[(d,b,h),(d,b,c),(d,e,c),(d,e,h)],y=[(a,b,c),(d,b,c),(d,b,h),(a,b,h)],Y=[(a,e,h),(d,e,h),(d,e,c),(a,e,c)],z=[(d,b,c),(a,b,c),(a,e,c),(d,e,c)],Z=[(a,b,h),(d,b,h),(d,e,h),(a,e,h)])
    for k in f:quad(g,Q[k],col,tess=tess)
def bar(g,a,b,w,h,col,up=(0,1,0),tess=.12):# a square bar
    a,b=V(*a),V(*b);d=b-a;d/=np.linalg.norm(d);s=np.cross(d,V(*up));s/=np.linalg.norm(s);u=np.cross(s,d);c=(a+b)/2;K=[s*w/2+u*h/2,-s*w/2+u*h/2,-s*w/2-u*h/2,s*w/2-u*h/2]
    for i in range(4):p,q=K[i],K[(i+1)%4];face(g,[a+p,b+p,b+q,a+q],col,c+(p+q)*5,tess=tess)
    for e,s9 in((a,-1),(b,1)):face(g,[e+k for k in K],col,e+d*s9,tess=tess)
def cyl(g,a,b,r,col,n=8,r2=None,cap=True,tess=.12):
    a,b=V(*a),V(*b);d=b-a;d/=np.linalg.norm(d);u=np.cross(d,(0,1,0) if abs(d[1])<.9 else (1,0,0));u/=np.linalg.norm(u);w=np.cross(d,u);r2=r if r2 is None else r2;Q=[u*math.cos(t)+w*math.sin(t) for t in np.arange(n+1)/n*2*math.pi]
    for i in range(n):face(g,[a+Q[i]*r,a+Q[i+1]*r,b+Q[i+1]*r2,b+Q[i]*r2],col,(a+b)/2+(Q[i]+Q[i+1])*9,nr=[Q[i],Q[i+1],Q[i+1],Q[i]],tess=tess)
    if cap:
        for e,s,q in((a,-1,r),(b,1,r2)):
            for i in range(0,n,2):face(g,[e,e+Q[i]*q,e+Q[i+1]*q,e+Q[(i+2)%n]*q],col,e+d*s,tess=9)
def ball(g,c,r,col,n=10,m=7):
    c=V(*c);r=V(*r) if hasattr(r,'__len__') else V(r,r,r);D=lambda i,j:V(math.sin(math.pi*j/m)*math.cos(2*math.pi*i/n),math.cos(math.pi*j/m),math.sin(math.pi*j/m)*math.sin(2*math.pi*i/n))
    for j in range(m):
        for i in range(n):q=[D(i,j),D(i+1,j),D(i+1,j+1),D(i,j+1)];face(g,[c+x*r for x in q],col,c+sum(q)*9*r,nr=[x/r/np.linalg.norm(x/r) for x in q],tess=9)
def ring(g,c,ax,R,r,col,a0=0,a1=360,n=24,m=8,up=(0,1,0)):
    c,ax=V(*c),V(*ax);ax/=np.linalg.norm(ax);u=V(*up);u-=ax*(u@ax);u/=np.linalg.norm(u);w=np.cross(ax,u);f=lambda i,j:(lambda t,s:(c+(u*math.cos(t)+w*math.sin(t))*(R+r*math.cos(s))+ax*r*math.sin(s),(u*math.cos(t)+w*math.sin(t))*math.cos(s)+ax*math.sin(s)))(math.radians(a0+(a1-a0)*i/n),2*math.pi*j/m)
    for i in range(n):
        for j in range(m):q=[f(i,j),f(i+1,j),f(i+1,j+1),f(i,j+1)];face(g,[x[0] for x in q],col,sum(x[0]+x[1]*9 for x in q)/4,nr=[x[1] for x in q],tess=9)
GRY,LG,DK,BK,ALU,BRN,SHP,CRM,RED,ORG=(.23,.245,.26),(.36,.37,.375),(.085,.088,.095),(.022,.023,.026),(.55,.56,.58),(.17,.13,.095),(.60,.53,.42),(.62,.58,.48),(.52,.03,.03),(.75,.28,.02)
# ---- the flat artwork: overhead panel, pedestal, autopilot, breakers, notices
W9=1024;IM=Image.new('RGB',(W9,W9),(58,62,66));d=ImageDraw.Draw(IM);FD='/usr/share/fonts/opentype/inter/InterDisplay-';fb=lambda s:ImageFont.truetype(FD+'Bold.otf',s);rng=np.random.default_rng(3);CELL={}
def cell(k,x,y,w,h,bg):CELL[k]=(x/W9,y/W9,(x+w)/W9,(y+h)/W9);d.rectangle([x,y,x+w-1,y+h-1],fill=bg);return x,y,w,h
def txt(x,y,t,s,c=(232,234,236),a='mm'):d.text((x,y),t,font=fb(s),fill=c,anchor=a)
def knob(x,y,r,a=None):a=rng.uniform(-130,130) if a is None else a;d.ellipse([x-r-3,y-r-3,x+r+3,y+r+3],fill=(24,25,28));d.ellipse([x-r,y-r,x+r,y+r],fill=(70,74,80));d.ellipse([x-r*.72,y-r*.72,x+r*.72,y+r*.72],fill=(44,46,51));t=math.radians(a-90);d.line([x,y,x+math.cos(t)*r*.9,y+math.sin(t)*r*.9],fill=(240,240,240),width=3)
def tog(x,y,up=True):d.rounded_rectangle([x-7,y-7,x+7,y+7],7,fill=(150,154,160));d.rounded_rectangle([x-4,(y-20 if up else y),x+4,(y if up else y+20)],4,fill=(222,224,228))
def lit(x,y,w,h,t,c,on=True,s=11):d.rounded_rectangle([x,y,x+w,y+h],4,fill=(18,19,22),outline=(104,108,114));txt(x+w/2,y+h/2,t,s,c if on else (70,74,78))
x,y,w,h=cell('over',0,0,420,640,(72,78,84))
secs=[('FLT CONTROL',['WINGS','TAIL','NOSE','LUCK']),('FUEL PUMPS',['L TANK','R TANK','DUTY FREE','RED BULL']),('CABIN',['TOO HOT','TOO COLD','CRYING','SILENCE']),('ANTI-ICE',['WINGS','DRINKS','CREW','HEART']),('LIGHTS',['LANDING','TAXI','DISCO','MOOD']),('SIGNS',['BELTS','NO SMOKING','NO SINGING','APPLAUSE'])]
for i,(t,L) in enumerate(secs):
    X,Y=8+(i%2)*206,8+(i//2)*160;d.rounded_rectangle([X,Y,X+198,Y+152],6,outline=(150,156,162),width=2);txt(X+99,Y+13,t,14)
    for j,l in enumerate(L):
        u,v=X+27+j*48,Y+62;txt(u,v-28,l,8 if len(l)>8 else 9);(knob(u,v+4,14) if (i+j)%3==0 else tog(u,v+4,rng.random()<.75));lit(u-20,v+34,40,22,['ON','AUTO','FAULT','OFF'][int(rng.integers(0,4))] if (i*4+j)%5 else 'ON',[(120,220,130),(120,200,255),(255,176,40),(235,235,235)][int(rng.integers(0,4))])
for j in range(4):u=52+j*105;d.rounded_rectangle([u-44,494,u+44,560],6,outline=(150,156,162),width=2);txt(u,504,['ENG 1 START','ENG 2 START','APU','TEA URN'][j],9);knob(u,534,17,[0,0,-60,90][j])
for j in range(12):lit(12+j*34,572,30,20,['HYD','ELEC','BLEED','PACK','DOOR','GATE','CATS','VIBE','LUGG','GULL','QUEUE','TEA'][j],(255,176,40) if j in(7,9) else (120,220,130),j in(0,3,7,9,11),8)
txt(210,614,'IN CASE OF FIRE: DON\u2019T',18,(255,120,90))
x,y,w,h=cell('ped',428,0,260,420,(66,71,77))
for i in range(3):
    Y=8+i*92;d.rounded_rectangle([436,Y,680,Y+84],5,fill=(50,54,59),outline=(120,126,132));txt(558,Y+11,['COM 1','NAV 1','TRANSPONDER'][i],10);d.rectangle([448,Y+20,548,Y+46],fill=(8,10,10));txt(498,Y+33,['118.70','109.95','7 5 0 1'][i],19,(255,166,40));d.rectangle([568,Y+20,668,Y+46],fill=(8,10,10));txt(618,Y+33,['121.50','LUTON?','ALT ON'][i],17,(255,166,40));knob(468,Y+66,11);knob(528,Y+66,11);knob(588,Y+66,11);knob(648,Y+66,11)
d.rounded_rectangle([436,286,680,412],5,fill=(50,54,59),outline=(120,126,132));txt(558,298,'CABIN ANNOUNCEMENTS',11)
for j in range(8):lit(444+(j%4)*59,310+(j//4)*48,54,42,['BING','BONG','SCRATCH-','MEAL DEAL','SEATS UP','TURBULENCE','SORRY','CLAP NOW'][j],(235,235,235) if j<4 else (120,200,255),True,8)
x,y,w,h=cell('mcp',428,430,560,70,(60,65,70))
for j,(l,v) in enumerate([('SPD','250'),('HDG','090'),('ALT','10000'),('V/S','+0000')]):u=498+j*140-20;d.rectangle([u-44,446,u+44,472],fill=(6,8,8));txt(u,459,v,20,(255,166,40));txt(u,438,l,9);knob(u,486,10);lit(u+48,476,40,18,['A/THR','LNAV','ALT','CLB'][j],(120,220,130),j!=3,9)
x,y,w,h=cell('cb',696,0,320,420,(46,49,53))
for i in range(13):
    for j in range(12):u,v=712+j*26,18+i*31;d.ellipse([u-7,v-7,u+7,v+7],fill=(20,21,23),outline=(150,154,158),width=2);d.ellipse([u-3,v-3,u+3,v+3],fill=(210,214,216) if rng.random()<.93 else (230,60,40));(txt(u,v+13,['5A','10A','KETTLE','2A','WIFI','15A','DOOR?'][int(rng.integers(0,7))],7,(190,194,198)))
def sign(k,x,y,w,h,L,bg,fg):cell(k,x,y,w,h,bg);d.rectangle([x+3,y+3,x+w-4,y+h-4],outline=fg,width=2);[txt(x+w/2,y+h*(i+.5+.12)/(len(L)+.24),t,s,fg) for i,(t,s) in enumerate(L)]
sign('door',428,508,280,120,[('PASSENGERS',34),('PLEASE KNOCK. THEN GO AWAY.',15)],(230,232,234),(170,20,20));sign('bell',716,508,280,60,[('Bells: ignore first three',20)],(250,226,90),(20,20,20));sign('speed',716,574,280,60,[('IF IT RATTLES, TURN THE RADIO UP',15)],(24,26,30),(240,240,240));sign('mug',8,650,300,90,[('WORLD\u2019S OKAYEST PILOT',22)],(244,244,240),(20,60,140));sign('gear',320,650,130,130,[('GEAR',26),('up  \u2191  down \u2193',14),('(land with down)',12)],(24,26,30),(240,240,240))
sign('flap',460,650,130,240,[('UP',22),('1',22),('5',22),('15',22),('30',22),('FULL',22),('OH NO',18)],(30,32,36),(240,240,240));sign('thr',600,650,130,240,[('GO',26),('',10),('TAXI-ISH',16),('',10),('STOP',26)],(30,32,36),(240,240,240))
cell('wood',740,650,280,240,(70,74,80));IM.filter(ImageFilter.UnsharpMask(1,40,1)).save(OUT+'/deck_t.webp',quality=82,method=6)
def art(k,a,b,c,e,g='art',tess=.1):# corners: top left, top right, bottom right, bottom left as read
    x0,y0,x1,y1=CELL[k];quad(g,[e,c,b,a],(1,1,1),uv=[(x0,y1),(x1,y1),(x1,y0),(x0,y0)],tess=tess);P,U,C,F,N,_=M[g];p=[np.array(q,float) for q in(e,c,b,a)];n=np.cross(p[1]-p[0],p[2]-p[0]);return n/np.linalg.norm(n)
E=V(0,1.25,-.53)# the captain's eyes
# ---- windows: lower and upper corners, from the middle post round each side
LO=[(1.40,.985,0),(1.12,.985,.80),(.46,1.0,1.24),(-.36,1.03,1.33)];UP=[(.92,1.70,0),(.70,1.69,.64),(.20,1.65,1.02),(-.36,1.60,1.15)]
for s in(1,-1):
    m=lambda p:V(p[0],p[1],p[2]*s);c=V(.2,1.2,0)
    for i in range(4):
        a,b=m(LO[i]),m(UP[i])
        if i or s>0:bar('deck',a,b,.075 if i else .085,.06,GRY,up=(b-a)[[2,0,1]]+V(.3,0,0));
    for i in range(3):bar('deck',m(LO[i]),m(LO[i+1]),.07,.07,GRY);bar('deck',m(UP[i]),m(UP[i+1]),.08,.08,GRY)
    # walls under and behind the windows
    fl=[(1.40,0,0),(1.16,0,.72),(.46,0,1.08),(-.36,0,1.12),(-1.45,0,1.12)];lo=LO+[(-1.45,1.05,1.33)];up=UP+[(-1.45,1.62,1.13)]
    for i in range(1,4):face('deck',[m(fl[i]),m(fl[i+1]),m(lo[i+1]),m(lo[i])],GRY,c)
    face('deck',[m(LO[3]),m(lo[4]),m(up[4]),m(UP[3])],LG,c)
    tp=[(.92,1.76,.0),(.66,1.80,.42),(.12,1.88,.55),(-.36,1.92,.55),(-1.45,1.92,.55)]
    for i in range(4):face('deck',[m(up[i]),m(up[i+1]),m(tp[i+1]),m(tp[i])],LG,c)
    for i in range(4):face('deck',[m(tp[i]),m(tp[i+1]),(tp[i+1][0],tp[i+1][1],0),(tp[i][0],tp[i][1],0)],LG,c)
    # sun visor, grab handle, side console with tiller, cup and charts
    face('deck',[m((.66,1.655,.20)),m((.56,1.65,.56)),m((.50,1.56,.55)),m((.60,1.565,.19))],(.05,.09,.07),E,tess=.2);face('deck',[m((.66,1.655,.20)),m((.56,1.65,.56)),m((.50,1.56,.55)),m((.60,1.565,.19))],(.05,.09,.07),(3,1.6,.4*s),tess=.2)
    box('deck',(-.55,.0,min(s*.93,s*1.16)),(.72,.66,max(s*.93,s*1.16)),(.20,.21,.225),'xYzZ',tess=.09);box('deck',(-.55,.66,min(s*.925,s*1.16)),(.72,.685,max(s*.925,s*1.16)),(.13,.135,.145),'xYzZ',tess=.09)
    ring('deck',(.42,.75,s*.99),(.35,1,0),.055,.011,BK,0,360,14,6);cyl('deck',(.42,.68,s*.99),(.42,.745,s*.99),.018,DK,8)
    bar('deck',m((-.28,1.62,1.06)),m((.02,1.64,1.03)),.02,.03,BK)
    box('deck',(-.30,.685,min(s*.96,s*1.13)),(.02,.70,max(s*.96,s*1.13)),(.64,.62,.55),'xXYzZ');box('deck',(-.29,.70,min(s*.965,s*1.12)),(.0,.712,max(s*.965,s*1.12)),(.16,.22,.42),'xXYzZ')
    # seats
    z=s*.53;q=lambda a,b,c0,d0:(a,b,z+c0,d0);box('deck',(-.30,.10,z-.20),(.16,.40,z+.20),DK,'xXzZ');box('deck',(-.30,.40,z-.25),(.22,.54,z+.25),(.10,.16,.24),tess=.08);bar('deck',(-.28,.52,z),(-.46,1.12,z),.50,.13,(.10,.16,.24),up=(1,0,0),tess=.08);bar('deck',(-.215,.55,z),(-.385,1.10,z),.40,.045,SHP,up=(1,0,0),tess=.06);bar('deck',(-.44,1.14,z),(-.49,1.36,z),.30,.10,(.10,.16,.24),up=(1,0,0),tess=.08)
    for e in(1,-1):bar('deck',(-.34,.80,z+e*.29),(.06,.80,z+e*.29),.06,.045,DK);bar('deck',(-.20,.56,z+e*.285),(-.24,.78,z+e*.29),.03,.05,DK);bar('deck',(-.26,.60,z+e*.12),(-.37,1.10,z+e*.08),.045,.012,(.24,.03,.03),up=(1,0,0))
    # rudder pedals
    for e in(1,-1):bar('deck',(.86,.16,z+e*.13),(.80,.36,z+e*.13),.10,.02,ALU,up=(1,0,0));bar('deck',(.90,.02,z+e*.13),(.85,.18,z+e*.13),.03,.03,DK,up=(1,0,0))
face('deck',[(-1.45,0,-1.12),(-1.45,0,1.12),(1.4,0,1.12),(1.4,0,-1.12)],(.095,.10,.115),(0,3,0),tess=.14)
face('deck',[(1.36,0,-1.),(1.36,0,1.),(1.36,.98,1.),(1.36,.98,-1.)],DK,E,tess=.3)
# back wall and door
face('deck',[(-1.45,0,-1.12),(-1.45,0,1.12),(-1.45,1.05,1.33),(-1.45,1.05,-1.33)],LG,E);face('deck',[(-1.45,1.05,-1.33),(-1.45,1.05,1.33),(-1.45,1.92,.55),(-1.45,1.92,-.55)],LG,E);box('deck',(-1.45,.02,-.34),(-1.42,1.84,.34),CRM,'XYzZ');cyl('deck',(-1.42,.98,.27),(-1.37,.98,.27),.02,ALU);art('door',(-1.415,1.52,.24),(-1.415,1.52,-.24),(-1.415,1.31,-.24),(-1.415,1.31,.24))
art('cb',(-1.44,1.70,.98),(-1.44,1.70,.46),(-1.44,.96,.46),(-1.44,.96,.98));box('deck',(-1.44,.9,-1.05),(-1.18,1.5,-.55),(.20,.21,.225),'XYyzZ')
# ---- glareshield, autopilot panel, main panel
GS=(.034,.035,.038);zz=np.linspace(-1,1,9);prof=lambda z:.60+.10*(1-abs(z))**.6
for i in range(8):
    a,b=zz[i],zz[i+1];xa,xb=prof(a)+.0,prof(b)+.0;fx=lambda z:1.36-.27*abs(z)
    face('deck',[(xa,1.005,a),(xb,1.005,b),(fx(b),.985,b),(fx(a),.985,a)],GS,(0,9,0),tess=.09);ang=[(0,1,0),(-.8,.6,0),(-1,0,0)];Y=[(xa,1.005),(xa-.028,.992),(xa-.034,.965),(xa-.030,.915)];X=[(xb,1.005),(xb-.028,.992),(xb-.034,.965),(xb-.030,.915)];n=[(0,1,0),(-.7,.7,0),(-1,.1,0),(-1,0,0)]
    for j in range(3):face('deck',[(*Y[j],a),(*X[j],b),(*X[j+1],b),(*Y[j+1],a)],GS,E,nr=[n[j],n[j],n[j+1],n[j+1]],tess=.09)
    face('deck',[(xa-.030,.915,a),(xb-.030,.915,b),(xb+.14,.915,b),(xa+.14,.915,a)],DK,(0,-9,0),tess=.2)
box('deck',(.645,.925,-.40),(.70,1.0,.40),(.13,.14,.15),'xyzZ');art('mcp',(.640,.995,-.39),(.640,.995,.39),(.640,.930,.39),(.640,.930,-.39))
for z in(-.291,-.096,.099,.294):cyl('deck',(.640,.943,z),(.612,.943,z),.011,ALU,10)
art('bell',(.628,.985,-.90),(.628,.985,-.70),(.628,.942,-.70),(.628,.942,-.90)) if False else None
PA,PB=V(.80,.918,0),V(.705,.50,0);pp=lambda t,z:PA*(1-t)+PB*t+V(0,0,z)# main panel, leaning back
face('deck',[pp(0,-1.02),pp(0,1.02),pp(1,1.02),pp(1,-1.02)],(.165,.175,.19),E,tess=.07);nP=V(-.975,.222,0);nP/=np.linalg.norm(nP)
SC={}
def screen(k,z,t0,w,h,cellk):# a display: bezel, glass set back a touch
    L=np.linalg.norm(PB-PA);t1=t0+h/L;o=nP*.016
    for a,b,c,e in((t0-.05,t0,z-w/2-.02,z+w/2+.02),(t1,t1+.05,z-w/2-.02,z+w/2+.02),(t0,t1,z-w/2-.02,z-w/2),(t0,t1,z+w/2,z+w/2+.02)):face('deck',[pp(a,c)+o,pp(a,e)+o,pp(b,e)+o,pp(b,c)+o],BK,E,tess=.2)
    for c,e in((z-w/2-.02,-1),(z+w/2+.02,1)):face('deck',[pp(t0-.05,c)+o,pp(t1+.05,c)+o,pp(t1+.05,c),pp(t0-.05,c)],BK,pp(.4,c)+V(0,0,e),tess=.2)
    for t,e in((t0-.05,1),(t1+.05,-1)):face('deck',[pp(t,z-w/2-.02)+o,pp(t,z+w/2+.02)+o,pp(t,z+w/2+.02),pp(t,z-w/2-.02)],BK,pp(t,z)+V(0,e,0),tess=.2)
    x0,y0,x1,y1=cellk;o=nP*.008;quad('scr',[pp(t1,z-w/2)+o,pp(t1,z+w/2)+o,pp(t0,z+w/2)+o,pp(t0,z-w/2)+o],(1,1,1),uv=[(x0,y1),(x1,y1),(x1,y0),(x0,y0)],tess=.08);SC[k]=[round(float(v),4) for v in [*pp((t0+t1)/2,z),w,h]]
c1,c2,c3=(0,0,.334,.667),(.334,0,.667,.667),(.667,0,1,.667)
for k,z,c in(('pfdL',-.655,c1),('ndL',-.405,c2),('eng',-.125,c3),('eng2',.125,c3),('ndR',.405,c2),('pfdR',.655,c1)):screen(k,z,.14,.225,.225,c)
screen('strip',0,.80,.46,.07,(0,.70,1,1.))
art('gear',pp(.12,.275)+nP*.004,pp(.12,.285)+nP*.004,pp(.2,.285)+nP*.004,pp(.2,.275)+nP*.004) if False else None
for s in(1,-1):art('speed' if s<0 else 'bell',pp(.80,s*.62-.115)+nP*.003,pp(.80,s*.62+.115)+nP*.003,pp(.905,s*.62+.115)+nP*.003,pp(.905,s*.62-.115)+nP*.003)
for s in(1,-1):
    for j in range(4):cyl('deck',pp(.71,s*(.82+.0*j)+(j-1.5)*.045),pp(.71,s*.82+(j-1.5)*.045)+nP*.022,.010,ALU,8)
    cyl('deck',pp(.30,s*.88),pp(.30,s*.88)+nP*.012,.052,BK,16);cyl('deck',pp(.30,s*.88)+nP*.012,pp(.30,s*.88)+nP*.014,.045,(.70,.70,.66),16)
# undercarriage lever, to the right of the centre screens
g0=pp(.52,.265);cyl('gearl',V(0,0,0),nP*.075+V(0,.02,0),.008,ALU,8);cyl('gearl',nP*.075+V(0,.02,-.012),nP*.075+V(0,.02,.012),.022,(.85,.85,.82),14)
# ---- pedestal
PY=lambda x:.52+.12*np.clip((x+.30)/1.0,0,1)
face('deck',[(.70,PY(.70),-.235),(.70,PY(.70),.235),(-.42,PY(-.42),.235),(-.42,PY(-.42),-.235)],(.155,.165,.18),(0,9,0),tess=.07)
for s in(1,-1):face('deck',[(.72,0,s*.235),(-.42,0,s*.235),(-.42,PY(-.42),s*.235),(.72,PY(.72),s*.235)],(.19,.20,.215),(0,.3,9*s),tess=.1)
face('deck',[(-.42,0,-.235),(-.42,0,.235),(-.42,PY(-.42),.235),(-.42,PY(-.42),-.235)],(.19,.20,.215),(-9,.3,0),tess=.1)
art('ped',(.10,PY(.10)+.004,-.19),(.10,PY(.10)+.004,.19),(-.41,PY(-.41)+.004,.19),(-.41,PY(-.41)+.004,-.19))
for z in(-.15,-.07):
    for i in range(3):cyl('deck',(.0-.112*i-.045,PY(0)-.0,z+.0),(.0-.112*i-.045,PY(0)+.022,z),.011,DK,10)
Q0=V(.36,PY(.36)-.035,0)# throttle quadrant: a hump with slots
for i in range(8):
    a0,a1=math.radians(20+i*17.5),math.radians(20+(i+1)*17.5);p=lambda a,z:(Q0[0]+.135*math.cos(a),Q0[1]+.105*math.sin(a),z);face('deck',[p(a0,-.17),p(a0,.17),p(a1,.17),p(a1,-.17)],(.10,.105,.115),p((a0+a1)/2,0)+V(0,0,0)+V(math.cos(a0),math.sin(a0),0),nr=[(math.cos(a0),math.sin(a0),0)]*2+[(math.cos(a1),math.sin(a1),0)]*2,tess=.09)
for s in(1,-1):
    P=[(Q0[0]+.135*math.cos(math.radians(20+i*17.5)),Q0[1]+.105*math.sin(math.radians(20+i*17.5)),s*.17) for i in range(9)]
    for i in range(8):face('deck',[(Q0[0],Q0[1],s*.17),P[i],P[i+1],(Q0[0],Q0[1],s*.17)],(.12,.125,.135),(Q0[0],Q0[1],9*s),tess=9)
art('thr',(.505,PY(.5)+.004,-.215),(.505,PY(.5)+.004,-.172),(.25,PY(.25)+.004,-.172),(.25,PY(.25)+.004,-.215));art('flap',(.505,PY(.5)+.004,.172),(.505,PY(.5)+.004,.222),(.22,PY(.22)+.004,.222),(.22,PY(.22)+.004,.172))
for i,z in enumerate((-.066,-.022,.022,.066)):bar(f'lev{i}',(0,.05,z),(0,.185,z),.010,.024,ALU,up=(1,0,0));cyl(f'lev{i}',(0,.192,z-.017),(0,.192,z+.017),.019,(.80,.80,.78),12);cyl(f'lev{i}',(-.022,.165,z),(-.050,.150,z),.006,(.75,.1,.05),6)
bar('spdl',(0,.05,-.122),(0,.165,-.122),.010,.022,ALU,up=(1,0,0));box('spdl',(-.014,.162,-.140),(.014,.186,-.104),(.80,.80,.78));bar('flapl',(0,.05,.122),(0,.165,.122),.010,.022,ALU,up=(1,0,0));box('flapl',(-.010,.160,.098),(.010,.190,.146),(.80,.80,.78))
for s in(1,-1):cyl('trim',(0,0,s*.185),(0,0,s*.205),.115,BK,24);cyl('trim',(0,0,s*.206),(0,0,s*.208),.028,ALU,10);bar('trim',(0,.03,s*.207),(0,.112,s*.207),.012,.003,(.9,.9,.9),up=(0,0,1))
# ---- yokes: a column hinged at the floor, a wheel at its head
for k,z in(('L',-.53),('R',.53)):
    cyl('col'+k,(0,.0,0),(-.02,.60,0),.032,(.12,.125,.135),12);cyl('col'+k,(-.02,.58,0),(-.115,.645,0),.027,(.12,.125,.135),10);cyl('col'+k,(0,.0,0),(0,.10,0),.055,BK,12,r2=.040)
    g='yoke'+k;bar(g,(0,-.012,-.10),(0,-.012,.10),.032,.055,BK);box(g,(-.028,-.035,-.045),(.012,.022,.045),BK);box(g,(-.030,-.022,-.030),(-.027,.010,.030),(.60,.61,.63))
    for s in(1,-1):bar(g,(0,-.018,s*.09),(-.006,.028,s*.158),.030,.036,BK);bar(g,(-.006,.024,s*.156),(-.022,.128,s*.170),.034,.040,(.03,.031,.034));bar(g,(-.022,.126,s*.170),(-.030,.142,s*.150),.034,.034,BK);cyl(g,(-.036,.122,s*.166),(-.052,.124,s*.166),.008,(.55,.05,.04),8)
# ---- overhead panel, lamps
o0,o1=V(.56,1.735,0),V(-.30,1.875,0);nO=V(-.16,-.985,0);oo=lambda t,z,k=0:o0*(1-t)+o1*t+V(0,0,z)+nO*k
for a,b,c,e in((0,1,-.30,.30),):
    face('deck',[oo(a,c,.03),oo(a,e,.03),oo(b,e,.03),oo(b,c,.03)],DK,E,tess=.2)
    for z in(c,e):face('deck',[oo(a,z,.03),oo(b,z,.03),oo(b,z,-.08),oo(a,z,-.08)],DK,(0,1.7,z*9),tess=.2)
    face('deck',[oo(0,c,.03),oo(0,e,.03),oo(0,e,-.05),oo(0,c,-.05)],DK,(9,1.7,0),tess=.2)
art('over',oo(1,-.285,.033),oo(1,.285,.033),oo(0,.285,.033),oo(0,-.285,.033))
for i in range(3):
    for s in(-1,1):
        for j in range(4):
            t=1-(.105+.25*i);z=s*.142-.108+j*.0655+.0;cyl('deck',oo(t,z,.033),oo(t,z,.060),.0065,ALU,6)
for s in(1,-1):cyl('lamp',(-.62,1.90,s*.34),(-.62,1.885,s*.34),.055,(1,.95,.85),14)
# ---- mug of tea on the captain's console; the dog on the glareshield
cx,cz=.16,-1.045
for i in range(16):
    a0,a1=i/16*2*math.pi,(i+1)/16*2*math.pi;p=lambda a,y,r=.042:(cx+r*math.cos(a),y,cz+r*math.sin(a));n=lambda a:(math.cos(a),0,math.sin(a));x0,y0,x1,y1=CELL['mug'];u=lambda i:x0+(x1-x0)*((i+4)%16)/16
    face('art',[p(a0,.687),p(a1,.687),p(a1,.785),p(a0,.785)],(1,1,1),(p((a0+a1)/2,.73,9)),nr=[n(a0),n(a1),n(a1),n(a0)],uv=[(u(i),y1),(u(i)+(x1-x0)/16,y1),(u(i)+(x1-x0)/16,y0),(u(i),y0)]);face('deck',[p(a0,.785,.037),p(a1,.785,.037),p(a1,.75,.037),p(a0,.75,.037)],(.7,.7,.68),(cx,.77,cz),nr=[(-n(a0)[0],0,-n(a0)[2]),(-n(a1)[0],0,-n(a1)[2])]*1+[(-n(a1)[0],0,-n(a1)[2]),(-n(a0)[0],0,-n(a0)[2])]);face('deck',[p(a0,.785),p(a1,.785),p(a1,.785,.037),p(a0,.785,.037)],(.7,.7,.68),(cx,9,cz))
    if i%2==0:face('deck',[(cx,.765,cz),p(a0,.765,.037),p(a1,.765,.037),p(a1+math.pi/8,.765,.037)],(.30,.13,.05),(cx,9,cz))
ring('deck',(cx-.047,.735,cz),(0,0,1),.026,.006,(.7,.7,.68),0,360,12,6)
DG=(.42,.22,.08);ball('dog',(0,.028,0),(.050,.026,.024),DG);ball('dog',(.036,.034,0),(.022,.028,.018),DG)
for x in(-.03,.034):
    for s in(1,-1):cyl('dog',(x,.0,s*.014),(x,.026,s*.014),.0075,DG,6)
cyl('dog',(-.048,.034,0),(-.072,.056,0),.005,DG,6);ring('dog',(.044,.054,0),(.6,1,0),.0155,.0035,RED,0,360,10,5)
ball('dogh',(.012,.010,0),(.022,.019,.018),DG);ball('dogh',(.034,.004,0),(.014,.010,.010),(.55,.34,.16));ball('dogh',(.047,.008,0),(.004,.0035,.005),BK,6,4)
for s in(1,-1):ball('dogh',(.004,.006,s*.0185),(.008,.018,.004),(.22,.10,.03),6,5);ball('dogh',(.028,.017,s*.009),(.0035,.0035,.0035),BK,6,4)
PIV=dict(colL=(.62,.02,-.53),colR=(.62,.02,.53),yokeL=(.505,.665,-.53),yokeR=(.505,.665,.53),**{f'lev{i}':Q0.tolist() for i in range(4)},flapl=Q0.tolist(),spdl=Q0.tolist(),trim=(.36,PY(.36)-.045,0),gearl=g0.tolist(),dog=(.90,1.002,-.10),dogh=(.945,1.063,-.10))
say({k:(len(v[0]),len(v[3])) for k,v in M.items()})
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=int(sys.argv[1]) if len(sys.argv)>1 else 64;sc.cycles.max_bounces=4;OB={}
for k,(P,U,C,F,N,_) in M.items():
    o9=np.array(PIV.get(k,(0,0,0)));m=bpy.data.meshes.new(k);m.from_pydata([(p[0]+o9[0],-p[2]-o9[2],p[1]+o9[1]) for p in P],[],F);o=bpy.data.objects.new(k,m);sc.collection.objects.link(o);OB[k]=o;ca=m.color_attributes.new('alb','FLOAT_COLOR','POINT');ca.data.foreach_set('color',np.array([(*(c if k not in('art','scr') else (.12,.13,.14)),1) for c in C],'f').ravel());lb=m.color_attributes.new('lit','FLOAT_COLOR','POINT');m.color_attributes.active_color=lb
    mt=bpy.data.materials.new(k);mt.use_nodes=True;t=mt.node_tree;b=t.nodes['Principled BSDF'];a=t.nodes.new('ShaderNodeVertexColor');a.layer_name='alb';t.links.new(a.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.8;m.materials.append(mt)
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.80,.88,1,1);L2=[]
for s in(1,-1):l=bpy.data.lights.new('l','POINT');l.energy=9;l.color=(1,.86,.66);l.shadow_soft_size=.06;x=bpy.data.objects.new('l',l);x.location=(-.62,-s*.34,1.84);sc.collection.objects.link(x);L2.append(x)
LIT={}
for st in(0,1):
    bg.inputs[1].default_value=1.35 if st==0 else 0
    for x in L2:x.hide_render=st==0
    for k,o in OB.items():
        for x in bpy.data.objects:x.select_set(x==o)
        bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS');a=np.zeros(len(o.data.vertices)*4,'f');o.data.color_attributes['lit'].data.foreach_get('color',a);LIT[k,st]=a.reshape(-1,4)[:,:3].copy()
    say(st,LIT['deck',st].mean(0).round(3),np.percentile(LIT['deck',st],98).round(2))
B=b'';H=dict(eye=E.tolist(),mesh={},scr=SC,piv={k:[round(float(x),4) for x in v] for k,v in PIV.items()});enc=lambda a,t:np.round(np.sqrt(np.clip(a/t,0,1))*255)
for k,(P,U,C,F,N,_) in M.items():
    P,U,C,F=np.array(P),np.array(U),np.array(C,float),np.array(F);fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);vn=np.zeros_like(P);np.add.at(vn,F.ravel(),np.repeat(fn,3,0));vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-12
    for i,q in enumerate(N):
        if q is not None:q=np.array(q,float);vn[i]=q/np.linalg.norm(q)
    n=len(P);o=len(B);B+=P.astype('<f4').tobytes()+np.round(np.clip(U,0,1)*65535).astype('<u2').tobytes()+np.concatenate([np.round(vn*127),np.zeros((n,1))],1).astype('i1').tobytes()+np.concatenate([np.round(np.sqrt(np.clip(C[:,:3],0,1))*255),np.zeros((n,1))],1).astype('u1').tobytes()+np.concatenate([enc(LIT[k,0],2.),enc(LIT[k,1].mean(1),2.)[:,None]],1).astype('u1').tobytes()+F.astype('<u2').tobytes();B+=b'\0'*(-len(B)%4);H['mesh'][k]=dict(o=o,v=n,i=len(F)*3);assert n<65536
open(OUT+'/deck.bin','wb').write(B);json.dump(H,open(OUT+'/deck.json','w'),separators=(',',':'));say(len(B)//1024,'KB',os.path.getsize(OUT+'/deck_t.webp')//1024,'KB art')
if len(sys.argv)>2:# a picture from the captain's seat
    for k,o in OB.items():
        if k in('art',):
            t=o.data.materials[0].node_tree;im=t.nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load(OUT+'/deck_t.webp');uv=o.data.uv_layers.new();U=np.array(M[k][1]);F=np.array(M[k][3]);uv.data.foreach_set('uv',np.stack([U[F.ravel(),0],1-U[F.ravel(),1]],1).astype('f').ravel());t.links.new(im.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color'])
    bg.inputs[1].default_value=1.2;sc.cycles.samples=24;sc.cycles.use_denoising=True;cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.clip_start=.02;cam.angle=math.radians(102);from mathutils import Vector;fs=[]
    l=bpy.data.lights.new('s','SUN');l.energy=2.5;lo=bpy.data.objects.new('s',l);lo.rotation_euler=(math.radians(35),math.radians(20),0);sc.collection.objects.link(lo);sc.render.resolution_x,sc.render.resolution_y=1100,500
    for i,(c,t9) in enumerate((((0,1.25,-.53),(1,1.05,-.45)),((-.9,1.45,.1),(1,.95,-.1)),((0,1.25,-.53),(.35,.75,.25)),((0,1.25,-.53),(.30,1.9,-.1)))):C=Vector((c[0],-c[2],c[1]));T=Vector((t9[0],-t9[2],t9[1]));co.location=C;co.rotation_euler=(T-C).to_track_quat('-Z','Y').to_euler();sc.render.filepath='/tmp/claude-0/_dk%d.png'%i;bpy.ops.render.render(write_still=True);fs.append(sc.render.filepath)
    I=Image.new('RGB',(2200,1000));[I.paste(Image.open(f).convert('RGB'),((i%2)*1100,(i//2)*500)) for i,f in enumerate(fs)];I.save(sys.argv[2],quality=86)
