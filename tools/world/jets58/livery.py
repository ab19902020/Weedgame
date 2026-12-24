# livery.py [keys] : paints the five airlines -> www/props/air/<key>.webp (colour) and <key>_m.webp (red: lit windows, green: bare metal)
import numpy as np,math,sys,os,time
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from fleet import F,REG,SW,body,OUT,ss
Q=2;TW,TH=2048*Q,1024*Q;rng=np.random.default_rng(7);FD='/usr/share/fonts/'
FT=dict(black='opentype/inter/InterDisplay-Black.otf',xbold='opentype/inter/InterDisplay-ExtraBold.otf',bold='opentype/inter/InterDisplay-Bold.otf',ital='opentype/inter/InterDisplay-BlackItalic.otf',boldi='opentype/inter/InterDisplay-BoldItalic.otf',med='opentype/inter/InterDisplay-Medium.otf',serif='truetype/crosextra/Caladea-Bold.ttf',serifr='truetype/crosextra/Caladea-Regular.ttf',car='truetype/crosextra/Carlito-BoldItalic.ttf',loma='opentype/tlwg/Loma-Bold.otf')
def font(k,s):return ImageFont.truetype(FD+FT[k],s)
def label(t,k,col,sp=0,s=220):# a line of words cut to its own size
    f=font(k,s);w=sum(f.getlength(c)+sp*s for c in t) if sp else f.getlength(t);im=Image.new('RGBA',(int(w)+s,int(s*1.7)),(*col,0));d=ImageDraw.Draw(im);x=s*.4
    if sp:
        for c in t:d.text((x,s*.2),c,font=f,fill=(*col,255));x+=f.getlength(c)+sp*s
    else:d.text((x,s*.2),t,font=f,fill=(*col,255))
    return im.crop(im.getchannel('A').getbbox())
def pol(d,c,r,a0,a1,w,col,n=40):# a thick arc with round ends
    p=[(c[0]+r*math.cos(math.radians(a0+(a1-a0)*i/n)),c[1]+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)];d.line(p,fill=col,width=int(w),joint='curve')
    for q in(p[0],p[-1]):d.ellipse([q[0]-w/2,q[1]-w/2,q[0]+w/2,q[1]+w/2],fill=col)
def wink(col=(255,255,255),bg=None):# the sleazy smirk
    im=Image.new('RGBA',(600,600));d=ImageDraw.Draw(im);c=(*col,255)
    if bg:d.ellipse([20,20,580,580],fill=(*bg,255))
    pol(d,(300,300),262,0,360,30,c,90);d.ellipse([172,196,244,280],fill=c);d.rectangle([170,190,246,226],fill=(0,0,0,0) if not bg else (*bg,255));d.line([(160,226),(256,226)],fill=c,width=22);pol(d,(400,262),52,200,340,26,c);pol(d,(400,206),80,215,325,22,c);pol(d,(318,322),140,18,120,34,c);pol(d,(232,372),62,215,318,24,c);pol(d,(338,372),62,222,325,24,c);return im
def peg(bg=(255,255,255)):# a holidaymaker with a peg on the nose
    im=Image.new('RGBA',(600,600));d=ImageDraw.Draw(im);R=(214,24,42,255);d.ellipse([60,70,540,550],fill=(*bg,255));pol(d,(300,310),236,0,360,30,R,90)
    for x in(188,412):s=1 if x<300 else -1;d.line([(x-44*s,216),(x+34*s,250),(x-44*s,284)],fill=R,width=26,joint='curve')
    pol(d,(300,488),92,212,328,30,R);W=(231,178,92,255);D=(150,98,38,255);d.polygon([(262,190),(296,186),(300,380),(276,384)],fill=W,outline=D,width=5);d.polygon([(338,190),(304,186),(300,380),(324,384)],fill=W,outline=D,width=5);d.rounded_rectangle([258,262,342,288],8,fill=(150,156,162,255),outline=(90,96,102,255),width=4);return im
def stink(col=(120,172,40)):
    im=Image.new('RGBA',(900,300));d=ImageDraw.Draw(im)
    for k,y in enumerate((60,150,240)):p=[(40+i*8,y+26*math.sin(i*.16+k*1.3)*(1-.3*i/100)) for i in range(100)];d.line(p,fill=(*col,235),width=26,joint='curve');[d.ellipse([q[0]-13,q[1]-13,q[0]+13,q[1]+13],fill=(*col,235)) for q in(p[0],p[-1])]
    return im
def gent(col=(255,255,255),band=(200,16,46)):# bowler hat and moustache
    im=Image.new('RGBA',(600,600));d=ImageDraw.Draw(im);c=(*col,255);d.pieslice([140,60,460,430],180,360,fill=c);d.rectangle([140,232,460,262],fill=(*band,255));d.rounded_rectangle([66,258,534,300],21,fill=c);p=[]
    for s in(-1,1):
        q=[(300,400),(300+s*60,372),(300+s*130,384),(300+s*186,430),(300+s*236,424),(300+s*252,384),(300+s*266,398),(300+s*258,446),(300+s*206,486),(300+s*120,480),(300+s*50,446),(300,440)];d.polygon(q,fill=c)
    return im.filter(ImageFilter.GaussianBlur(3)).point(lambda v:v) if False else im
def gull(col=(255,255,255)):# a gull making off with a chip
    im=Image.new('RGBA',(900,600));d=ImageDraw.Draw(im);c=(*col,255)
    d.polygon([(330,330),(200,150),(40,60),(150,210),(250,360)],fill=c);d.polygon([(420,300),(520,110),(690,20),(610,190),(520,340)],fill=c);d.ellipse([220,280,600,430],fill=c);d.ellipse([560,250,690,360],fill=c);d.polygon([(240,330),(90,400),(120,430),(260,400)],fill=c)
    d.polygon([(680,290),(770,308),(680,332)],fill=(244,166,30,255));d.ellipse([632,280,654,302],fill=(30,30,36,255));d.polygon([(744,250),(770,244),(792,372),(766,378)],fill=(252,206,84,255),outline=(196,140,30,255));d.polygon([(130,170),(40,60),(110,90)],fill=(90,94,104,255));d.polygon([(620,120),(690,20),(640,60)],fill=(90,94,104,255));return im
def wallet(col=(248,200,20),bg=(8,26,84)):# an empty wallet with wings, a moth leaving
    im=Image.new('RGBA',(800,600));d=ImageDraw.Draw(im);c=(*col,255);b=(*bg,255)
    for s in(-1,1):
        for k in range(4):x,y=400+s*150,250+k*46;d.polygon([(x,y),(x+s*(230-k*46),y-150+k*34),(x+s*(250-k*52),y-104+k*34),(x+s*(90-k*12),y+34)],fill=c)
    d.rounded_rectangle([236,250,564,480],34,fill=c);d.line([(236,318),(564,318)],fill=b,width=14);d.rounded_rectangle([470,350,590,410],20,fill=c,outline=b,width=12);d.ellipse([500,370,520,390],fill=b);f=font('black',96);d.text((280,344),'£0',font=f,fill=b)
    d.polygon([(400,180),(360,120),(330,150),(384,196)],fill=c);d.polygon([(400,180),(440,120),(470,150),(416,196)],fill=c);d.line([(400,170),(400,214)],fill=c,width=12);return im
A=dict(
 sleazy=dict(base=(246,246,244),tail=(255,92,0),acc=(255,92,0),belly=(255,92,0),wlet=(255,92,0),nac=(255,92,0)),
 ruin=dict(base=(247,247,246),tail=(8,26,84),acc=(248,200,20),belly=(8,26,84),wlet=(8,26,84),nac=(247,247,246)),
 pui=dict(base=(150,206,236),tail=(150,206,236),acc=(214,24,42),belly=(22,70,150),wlet=(214,24,42),nac=(22,70,150)),
 brutish=dict(base=(246,246,247),tail=(10,20,66),acc=(200,16,46),belly=(10,20,66),wlet=(10,20,66),nac=(10,20,66)),
 verging=dict(base=(226,228,234),tail=(206,10,34),acc=(206,10,34),belly=(196,200,208),wlet=(206,10,34),nac=(206,10,34)))
def paint(key):
    f,a=F[key],A[key];sec,ring,xt,Ln,Lt=body(f);W,H,L,xn=f['W'],f['H'],f['L'],f['xn'];IM=Image.new('RGB',(TW,TH),(128,128,128));MK=Image.new('RGB',(TW,TH),(0,0,0));wide=W>2.4
    hh,ww=320*Q,TW;U=(np.arange(ww)+.5)/ww;X=xt+U*L;PH=(np.arange(hh)+.5)/hh*math.pi;Y=np.zeros((hh,ww),'f');Z=np.zeros((hh,ww),'f')
    for i in range(ww):Y[:,i],Z[:,i]=ring(X[i],PH)
    XX=np.broadcast_to(X[None],(hh,ww));aa=lambda d,w=.02:np.clip(.5-d/w,0,1)[...,None];mix=lambda C,c,m:C*(1-m)+np.array(c,float)*m
    C=np.ones((hh,ww,3))*np.array(a['base'],float);s=(XX-xt)/L
    if key=='sleazy':
        C=mix(C,a['acc'],aa(XX-(xt+7.6+(Y+1.2)*1.15),.05));C=mix(C,a['acc'],aa(Y+1.30+.55*ss(xn-9,xn-1,XX),.03))
        for k in(0,1):C=mix(C,(255,190,150) if k else (255,142,70),aa(np.abs(XX-(xt+8.35+k*.62+(Y+1.2)*1.15))-.13,.04))
    elif key=='ruin':
        y=-.62-.55*ss(0,1,(XX-xt)/L)+1.9*(1-ss(0,.34,s))**1.6;C=mix(C,a['belly'],aa(Y-y,.03));C=mix(C,a['acc'],aa(np.abs(Y-y-.16)-.075,.03))
    elif key=='pui':
        y=-1.05+3.2*ss(.38,.02,s)-.5*ss(.7,1,s);C=mix(C,a['belly'],aa(Y-y,.05));C=mix(C,(255,255,255),aa(np.abs(Y-y-.17)-.10,.04));C=mix(C,(214,24,42),aa(np.abs(Y-y-.42)-.07,.04));C=mix(C,(246,250,252),aa(-(XX-(xn-11.5+(Y)*.8)),.06)*0)
    elif key=='brutish':
        C=mix(C,a['belly'],aa(Y+.62+.0*XX,.04));t=(XX-(xn-13.6))/9.2;y=.95+.75*t-.55*np.sin(t*3.1);C=mix(C,a['acc'],aa(np.abs(Y-y+.42)-(.17*np.sqrt(np.clip(t*(1.02-t)*4,0,1))),.04)*((t>0)&(t<1))[...,None]);C=mix(C,(22,44,120),aa(np.abs(Y-y+.02)-(.13*np.sqrt(np.clip(t*(1.02-t)*4,0,1))),.04)*((t>0)&(t<1))[...,None])
    else:
        C=mix(C,(238,240,244),aa(-(Y-.0),.6));C=mix(C,a['acc'],aa(XX-(xt+11.5+(Y+2)*1.7),.06));C=mix(C,(120,24,70),aa(np.abs(XX-(xt+12.5+(Y+2)*1.7))-.24,.06));C=mix(C,(186,190,200),aa(Y+1.55,.05))
    # joints between the panels, rivets' worth of dirt, the grime of the belly
    g=np.zeros((hh,ww));px=L/ww
    for x in np.arange(xt+2,xn-1.5,2.15 if not wide else 3.1):g=np.maximum(g,np.clip(1-np.abs(XX-x)/(px*1.1),0,1))
    for p in(.21,.40,.60,.79):g=np.maximum(g,np.clip(1-np.abs(PH[:,None]/math.pi-p)*hh/1.1,0,1)*(XX<xn-2.4))
    C*=1-.13*g[...,None];n=np.asarray(Image.fromarray((rng.random((20,256))*255).astype('u1')).resize((ww,hh),Image.BICUBIC)).astype('f')/255-.5;C*=1+(.035*n)[...,None];C*=1-(.16*ss(-H*.45,-H*1.0,Y)*(.6+.8*np.abs(n)))[...,None]
    M=np.zeros((hh,ww,3))
    # flight deck glass
    if 'hump' in f:sl,hd,xc,pm=3.18,3.92,f['hump']['x0']-6.4,100
    elif wide:sl,hd,xc,pm=.93,1.68,xn-3.9,96
    else:sl,hd,xc,pm=.52,1.14,xn-2.75,98
    psi=np.degrees(np.arctan2(Z,XX-xc));w=dict(d=np.maximum(sl+.10*ss(40,100,psi)-Y,Y-(hd-.06*ss(20,100,psi))));e=np.maximum(w['d'],(psi-pm)*.018);rad=np.hypot(Z,XX-xc)
    for p,wd in((0,.035),(36,.028),(68,.026)):e=np.maximum(e,wd-np.radians(np.abs(psi-p))*rad)
    e=np.where(XX>xc-1.2,e,9);C=mix(C,(70,74,80) if key!='verging' else (24,26,30),aa(e-.055,.02));gl=np.stack([26+34*ss(sl,hd,Y),32+42*ss(sl,hd,Y),42+52*ss(sl,hd,Y)],2);C=C*(1-aa(e,.015))+gl*aa(e,.015);M[...,0]=np.maximum(M[...,0],aa(e,.015)[...,0]*70)
    C=np.clip(C,0,255).astype('u1');base=Image.fromarray(C);mk=Image.fromarray(M.astype('u1'))
    sx=ww/L;cx=lambda x:(x-xt)*sx
    def cy(x,y):i=min(ww-1,max(0,int(cx(x))));return float(np.interp(-y,-Y[:,i],np.arange(hh)))
    arc=hh/(math.pi*(W+H)/2)
    d=ImageDraw.Draw(base);dm=ImageDraw.Draw(mk);wn=f['win'];dw,dh=(.27,.40) if not wide else (.30,.47);doors=[x for x,_ in f['doors']];fl=-.55 if not wide else -.45
    def rr(x,y,w,h,r,**k):X0,X1=cx(x-w/2),cx(x+w/2);Y1,Y0=cy(x,y-h/2),cy(x,y+h/2);k.setdefault('dr',d).rounded_rectangle([X0,Y0,X1,Y1],r*sx,**{q:v for q,v in k.items() if q!='dr'})
    dark=np.array(a['base']).mean()<130
    def window(x,y,w=dw,h=dh):
        rr(x,y,w+.09,h+.10,.10,fill=(206,209,213));b=rng.random();rr(x,y,w,h,.09,fill=(26,34,46))
        if b<.24:rr(x,y+h*(.5-(.2+b)*.5),w*.96,h*(.2+b),.05,fill=(188,190,190))
        else:rr(x,y+h*.26,w*.8,h*.34,.05,fill=(58,74,94))
        rr(x,y,w,h,.09,dr=dm,fill=(int(255 if rng.random()<.8 else 60),0,0))
    dwid=.86 if not wide else 1.08
    for x in np.arange(wn['a'],wn['b'],-wn['p']):
        if any(abs(x-q)<dwid/2+.22 for q in doors) or rng.random()<.012:continue
        window(x,wn['y'])
    if 'hump' in f:
        for x in np.arange(f['hump']['x0']-9.2,f['hump']['x1']-.2,-wn['p']):window(x,3.42)
    ln=(96,100,106)
    for x in doors:
        h=1.85 if not wide else 2.0;yy=fl+h/2+.0;rr(x,yy,dwid,h,.12,outline=ln,width=3 if not wide else 3);rr(x,yy+.42,.17,.24,.05,fill=(30,38,50));rr(x+.24,yy-.12,.16,.07,.02,fill=ln)
    for x in f['exits']:rr(x,wn['y']-.02,.52,.98,.08,outline=ln,width=3)
    right=base.copy();rm=mk.copy();dd,ds=d,dm;d=ImageDraw.Draw(right)
    for x,w in((xn-L*.27,1.85),(xt+L*.30,1.85)):rr(x,-H*.52,w,H*.42,.07,outline=ln if a['belly'][0]>90 else (70,84,130),width=3)
    left=base.transpose(Image.FLIP_LEFT_RIGHT);lm=mk.transpose(Image.FLIP_LEFT_RIGHT);S={1:right,-1:left};MKS={1:rm,-1:lm}
    def put(img,side,x,y,hm,align='c',rot=0,sq=1.):# picture or words, middle at x,y, hm metres high
        im=S[side]
        if rot:img=img.rotate(rot,expand=True,resample=Image.BICUBIC)
        w=img.width/img.height*hm*sq;q=img.resize((max(1,int(w*sx)),max(1,int(hm*arc))),Image.LANCZOS);px=cx(x);px=px if side>0 else ww-px;px-=q.width/2;im.paste(q,(int(px),int(cy(x,y)-q.height/2)),q);return w
    D9=dict(serif=0)
    for side in(1,-1):
        fw=side# towards the reader's right the nose lies on the right side, on the left side it is the other way round
        if key=='sleazy':put(label('sleazyJet','loma',(255,92,0)),side,3.6,1.28,1.06,sq=1.08);put(label('sleazyJet.con','bold',(255,255,255)),side,-14.8 if False else xt+4.1,.25,.40);put(label('come on, you know you want to','boldi',(120,120,120)),side,-7.6,-.42,.34);put(wink((255,92,0)),side,xn-3.7,-.15,.95) if False else None;put(label('G-SLZY','bold',(60,62,66)),side,xt+9.9,.98,.34)
        elif key=='ruin':put(label('RUINAIR','ital',(8,26,84)),side,5.4,1.26,.98,sq=1.12);put(label('LOW FARES. LOWER STANDARDS.','bold',(8,26,84)),side,-8.6,-.10,.27);put(label('EI-FEE','bold',(8,26,84)),side,xt+9.6,1.18,.34);put(label('WINGS €35 EXTRA','bold',(248,200,20)),side,.6,-1.32,.26);put(label('RUINAIR.CASH','black',(248,200,20)),side,xt+5.4,-.02,.42)
        elif key=='pui':put(label('PUI','black',(214,24,42),sp=.02),side,12.7,1.80,1.62);put(peg(),side,17.1,1.72,1.75);put(stink(),side,8.0,1.86,.95);put(label('something in the air','boldi',(22,70,150)),side,12.2,-.36,.44);put(label('G-PONG','bold',(22,70,150)),side,xt+15.6,1.75,.46)
        elif key=='brutish':put(label('BRUTISH AIRWAYS','serif',(10,20,66),sp=.05),side,1.4,2.05,1.10);put(label('G-TUTT','med',(10,20,66)),side,xt+14.2,1.95,.52);put(label('To Fly. To Swerve.','serifr',(70,78,110)),side,-15.4,1.95,.56);put(label('CITY OF QUEUES','serif',(10,20,66),sp=.1),side,xn-7.0,-.15,.26)
        else:put(label('verging','car',(206,10,34)),side,14.8 if side<0 else 9.4,1.60,1.44);put(label('atlantic','car',(96,60,120)),side,8.9 if side<0 else 15.0,1.42,1.02);put(gull((104,108,122)) if side>0 else gull((104,108,122)).transpose(Image.FLIP_LEFT_RIGHT),side,25.6,1.62,1.75);put(label('nearly there','boldi',(96,100,112)),side,22.6,-.52,.46);put(label('G-NRLY','bold',(255,255,255)),side,xt+8.2,1.45,.52);put(label('CHIP CHASER','bold',(206,10,34),sp=.06),side,25.6,-.42,.26)
        if key!='brutish':put(label({'sleazy':'Mind your head. And your wallet.','ruin':'Smile: £4','pui':'Hold your nose','verging':'Please do not feed the gulls'}[key],'med',(110,112,118)),side,doors[0]-(1.9 if not wide else 3.2),fl-.18,.13 if not wide else .2)
    for side in(1,-1):
        r=REG['right' if side>0 else 'left'];IM.paste(S[side],(0,r[1]*Q));MK.paste(MKS[side],(0,r[1]*Q))
    # ---- fin
    T=f['tail'];x0=T['x']+.6;x1=T['x']-T['sw']-T['c'][1]-.3;n=384*Q;V=1-(np.arange(n)+.5)/n;XF=x1+(np.arange(n)+.5)/n*(x0-x1);HF=V*T['h'];xx,yy=np.meshgrid(XF,HF);C=np.ones((n,n,3))*np.array(a['tail'],float);k=(yy/T['h']);mx=n/(x0-x1);my=n/T['h'];r9=(x0-x1)/T['h']
    if key=='sleazy':C=mix(C,(255,130,56),aa(np.abs(xx-(T['x']-T['sw']*k-.55))-.10,.04))
    if key=='ruin':C=mix(C,a['acc'],aa(yy-(.55+.35*(x0-xx)/(x0-x1)),.04));C=mix(C,(8,26,84),aa(yy-(.36+.35*(x0-xx)/(x0-x1)),.04))
    if key=='pui':C=mix(C,(22,70,150),aa(yy-(1.6+3.6*ss(0,1,(x0-xx)/(x0-x1))),.06));C=mix(C,(255,255,255),aa(np.abs(yy-(1.8+3.6*ss(0,1,(x0-xx)/(x0-x1))))-.13,.05))
    if key=='brutish':
        q=(x0-xx)/(x0-x1)
        for o,wd,c in((-.02,.115,(255,255,255)),(-.02,.060,(200,16,46)),(.24,.10,(255,255,255)),(.24,.05,(200,16,46)),(-.27,.085,(255,255,255)),(-.27,.042,(200,16,46)),(.47,.055,(120,140,190))):
            y=.12+o+.72*q+.055*np.sin(q*9+o*7);C=mix(C,c,aa(np.abs(k-y)-wd*(.75+.4*q),.012))
        C=mix(C,(10,20,66),aa(.60+.16*np.sin(0*q)-k+.0*q,.02)*(k>.0)[...,None])
    if key=='verging':C=mix(C,(150,8,40),aa(yy-(1.0+2.6*(x0-xx)/(x0-x1)),.08))
    C*=1-.10*np.maximum(np.clip(1-np.abs((yy/ T['h']*7)%1-.5)*T['h']/7*my/1.2+0,0,1)*0,np.clip(1-np.abs(k-.93)*n/1.3,0,1))[...,None];base=Image.fromarray(np.clip(C,0,255).astype('u1'))
    for side in(1,-1):
        im=base.copy() if side>0 else base.transpose(Image.FLIP_LEFT_RIGHT)
        def lay(img,h,k9,hm,rot=0):# at height h (share of the fin), k9 across the chord there
            if rot:img=img.rotate(rot*side,expand=True,resample=Image.BICUBIC)
            c=T['c'][0]+(T['c'][1]-T['c'][0])*h;x=T['x']-T['sw']*h-c*k9;w=img.width/img.height*hm;q=img.resize((int(w*mx),int(hm*my)),Image.LANCZOS);u=(x-x1)*mx;u=u if side>0 else n-u;im.paste(q,(int(u-q.width/2),int(n-h*T['h']*my-q.height/2)),q)
        if key=='sleazy':lay(wink(),.50,.50,2.05);lay(label('sleazyJet','loma',(255,255,255)),.16,.50,.62)
        elif key=='ruin':lay(wallet(),.52,.50,2.0)
        elif key=='pui':lay(peg(),.62,.48,2.7);lay(stink((150,200,60)),.87,.55,.62)
        elif key=='brutish':lay(gent(),.80,.47,2.7)
        else:lay(gull() if side>0 else gull().transpose(Image.FLIP_LEFT_RIGHT),.60,.47,2.9);lay(label('verging','car',(255,255,255)),.20,.50,1.5)
        r=REG['finR' if side>0 else 'finL'];IM.paste(im,(r[0]*Q,r[1]*Q))
    # ---- engines: across the picture runs round the engine (0 = top), down it runs from lip to nozzle
    nw,nh=512*Q,192*Q;C=np.ones((nh,nw,3))*np.array(a['nac'],float);v=(np.arange(nh)+.5)/nh;C[v<.075]=(196,200,204);C[(v>.075)&(v<.082)]*=.6;C[(v>.47)&(v<.476)]*=.72;C[(v>.93)]=(150,154,158);im=Image.fromarray(np.clip(C,0,255).astype('u1'));el,er=f['eng'][0][4]*.8,f['eng'][0][3];ax=nw/(2*math.pi*er);ay=nh/el
    def eng(img,hm,vv=.5):
        w=img.width/img.height*hm
        for u,rot in((.25,90),(.75,-90)):q=img.resize((int(w*ay),int(hm*ax)),Image.LANCZOS).rotate(rot,expand=True);im.paste(q,(int(u*nw-q.width/2),int(vv*nh-q.height/2)),q)
    if key=='sleazy':eng(label('sleazyJet','loma',(255,255,255)),.50,.52)
    elif key=='ruin':eng(label('INSERT €2','black',(8,26,84)),.34,.50);eng(wallet((8,26,84),(247,247,246)),.0001) if False else None
    elif key=='pui':eng(label('PUI','black',(255,255,255)),1.2,.5)
    elif key=='brutish':eng(gent(),1.35,.44)
    else:eng(gull(),1.2,.48)
    IM.paste(im,(768*Q,640*Q));m9=Image.new('RGB',(nw,nh));ImageDraw.Draw(m9).rectangle([0,0,nw,int(nh*.075)],fill=(0,255,0));MK.paste(m9,(768*Q,640*Q))
    # ---- winglet, fan, wing, plain patches
    im=Image.new('RGB',(192*Q,192*Q),a['wlet']);lg=dict(sleazy=wink(),ruin=wallet(),pui=peg(),brutish=gent(),verging=gull())[key];q=lg.resize((int(100*Q*lg.width/lg.height),100*Q),Image.LANCZOS);im.paste(q,((192*Q-q.width)//2-10,16*Q),q) if key in('pui','ruin') else None;IM.paste(im,(1280*Q,640*Q))
    n=256*Q;yy,xx=np.mgrid[0:n,0:n];xx=(xx+.5)/n*2-1;yy=(yy+.5)/n*2-1;r=np.hypot(xx,yy);t=np.arctan2(yy,xx);nb=22 if not wide else 24;q=((t+r*.9)/(2*math.pi)*nb)%1;c=(46+92*q**1.4)*(.55+.55*r)*np.where(r>.98,.4,1);C=np.stack([c*.98,c,c*1.05],2);sp=r<.31;C[sp]=(30,31,33);sw=(np.abs(((t+r*16)/(2*math.pi))%1-.5)<.10)&(r<.27)&(r>.03);C[sw]=(238,238,238);IM.paste(Image.fromarray(np.clip(C,0,255).astype('u1')),(1472*Q,640*Q))
    nw,nh=704*Q,192*Q;C=np.ones((nh,nw,3))*np.array((150,156,162),float);v=((np.arange(nh)+.5)/nh)[:,None]*np.ones((1,nw));u=((np.arange(nw)+.5)/nw)[None]*np.ones((nh,1));C*=1+.05*(np.asarray(Image.fromarray((rng.random((12,40))*255).astype('u1')).resize((nw,nh),Image.BICUBIC)).astype('f')/255-.5)[...,None]
    C[v<.105]=(196,200,205);
    for p in(.105,.60,.73):C[np.abs(v-p)<.004]*=.62
    for p in np.arange(.05,1,.057):C[(np.abs(u-p)<.0009)&(v>.105)]*=.78
    for p in np.arange(.12,.98,.095):C[(np.abs(u-p)<.0014)&(v<.105)]*=.70
    im=Image.fromarray(np.clip(C,0,255).astype('u1'));d=ImageDraw.Draw(im);d.line([(.10*nw,.18*nh),(.93*nw,.18*nh)],fill=(34,35,38),width=3);d.line([(.10*nw,.57*nh),(.93*nw,.57*nh)],fill=(34,35,38),width=3)
    for p in(.2,.42,.66,.86):q=label({'ruin':'NO STEP (€20)','sleazy':'WATCH YOUR STEP, DARLING','pui':'NO STEP','brutish':'KINDLY DO NOT STEP','verging':'NO STEP'}[key],'bold',(40,42,46));q=q.resize((int(q.width/q.height*13*Q*.8),7*Q),Image.LANCZOS);im.paste(q,(int(p*nw-q.width/2),int(.62*nh)),q)
    IM.paste(im,(768*Q,832*Q));m9=Image.new('RGB',(nw,nh));ImageDraw.Draw(m9).rectangle([0,0,nw,int(nh*.10)],fill=(0,220,0));MK.paste(m9,(768*Q,832*Q))
    P=dict(tyre=(24,24,25),hub=(186,190,194),strut=(150,155,160),dark=(16,17,19),belly=a['belly'],alu=(178,182,187),body=a['base'],accent=a['acc'],lamp=(255,252,240),grey=(158,164,170),well=(44,46,48),tail=a['tail'],under=(168,173,179),flap=(140,146,152),door=a['belly'])
    d=ImageDraw.Draw(IM);dm=ImageDraw.Draw(MK)
    for k,(x,y) in SW.items():
        b=[(x-32)*Q,(y-32)*Q,(x+32)*Q-1,(y+32)*Q-1];d.rectangle(b,fill=tuple(P[k]));dm.rectangle(b,fill=(255 if k=='lamp' else 0,255 if k in('hub','alu','strut') else 0,0))
    IM=IM.resize((2048,1024),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1,50,1));IM.save(OUT+'/'+key+'.webp',quality=84,method=6);MK.resize((1024,512),Image.LANCZOS).save(OUT+'/'+key+'_m.webp',quality=70,method=6);return IM
if __name__=='__main__':
    for k in sys.argv[1:] or list(F):t=time.time();paint(k);print(k,os.path.getsize(OUT+'/'+k+'.webp')//1024,os.path.getsize(OUT+'/'+k+'_m.webp')//1024,'KB','%.0fs'%(time.time()-t),flush=True)
