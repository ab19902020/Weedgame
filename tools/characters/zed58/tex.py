# The works' surfaces, all made here: each tiles over 3 m. NAME_a = colour, NAME_n = normal x, y and roughness.
import numpy as np,sys;from PIL import Image,ImageDraw,ImageFont;from scipy import ndimage as ndi
W=1024;rng=np.random.default_rng(7)
def per(f,o=5,s=0,g=.55,ax=1.):# noise that repeats at the edges
    y,x=np.mgrid[0:W,0:W]/W;r=0;a=1;t=0
    for i in range(o):
        n=max(1,int(round(f*2**i)));ny=max(1,int(round(n*ax)));G=np.random.default_rng(s*31+i).random((ny,n));X,Y=x*n,y*ny;i0,j0=X.astype(int),Y.astype(int);u,v=X-i0,Y-j0;u=u*u*(3-2*u);v=v*v*(3-2*v);i1,j1=(i0+1)%n,(j0+1)%ny
        r=r+a*((G[j0,i0]*(1-u)+G[j0,i1]*u)*(1-v)+(G[j1,i0]*(1-u)+G[j1,i1]*u)*v);t+=a;a*=g
    return r/t
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));C=lambda *c:np.array(c,float);mix=lambda a,b,t:a+(b-a)*t[...,None]
blur=lambda a,s:ndi.gaussian_filter(a,s,mode='wrap')
def save(n,col,h,rough,k=1.):# h in texels
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*k;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5*k;l=np.sqrt(gx*gx+gy*gy+1);N=np.stack([-gx/l*.5+.5,gy/l*.5+.5,np.clip(rough,.04,1)],-1)
    cav=np.clip(1+(h-blur(h,9))*.05*k,.55,1.25);col=np.clip(col*cav[...,None],0,1)
    Image.fromarray((col**(1/2.2)*255).astype(np.uint8)).save(f'lvl/{n}_a.webp',quality=82);Image.fromarray((np.clip(N,0,1)*255).astype(np.uint8)).save(f'lvl/{n}_n.webp',quality=86);print(n)
def run(s,f=40,l=3):return per(f,3,s,ax=l/f)# long runs down a wall
def bricks(nx,ny,j=3,seed=1):
    y,x=np.mgrid[0:W,0:W];bh=W/ny;r=(y//bh).astype(int);bw=W/nx;xx=(x+(r%2)*bw/2)%W;c=(xx//bw).astype(int);dx=np.minimum(xx%bw,bw-xx%bw);dy=np.minimum(y%bh,bh-y%bh);w=per(24,2,seed+50)*2.5;e=np.minimum(dx,dy)-w;T=np.random.default_rng(seed).random((ny,nx));return ss(j*.4,j*1.6,e),T[r%ny,c%nx]
def brick_col(seed=1):
    m,t=bricks(12,36,3.2,seed);n=per(30,4,seed+3);b=mix(np.ones((W,W,3))*C(.20,.062,.038),C(.095,.034,.026),ss(.2,.9,t));b*=(.55+.9*n)[...,None];return mix(np.ones((W,W,3))*C(.115,.10,.082)*(.6+.8*per(60,3,seed+5))[...,None],b,m),m*6+per(60,3,seed+9)*4
def peel(n,paint,paint2,seed,cover):# paint and plaster falling off brick
    bc,bh=brick_col(seed);f=per(5,6,seed+11,.6);r=run(seed+12,34,2);pl=ss(.0,.014,f+.10*(r-.5)-cover);pa=ss(.0,.01,per(9,6,seed+13,.62)+.07*(r-.5)-cover+.035)*pl
    plaster=np.ones((W,W,3))*C(.27,.245,.205)*(.55+.8*per(16,5,seed+14))[...,None];P=mix(np.ones((W,W,3))*C(*paint),C(*paint2),ss(.3,.7,per(7,5,seed+15)));P*=(.65+.6*per(50,3,seed+16))[...,None]
    c=mix(bc,plaster,pl);c=mix(c,P,pa);d=run(seed+17,46,2.2);st=ss(.55,.78,d)*.75;c=mix(c,c*C(.24,.2,.15),st);c=mix(c,C(.13,.05,.018),ss(.66,.82,run(seed+18,30,2))*.6)
    cr=1-np.abs(per(6,5,seed+19)*2-1);c=mix(c,C(.02,.018,.015),ss(.985,.998,cr)*pl*.8);h=bh*(1-pl)+pl*(15+per(18,4,seed+20)*3)+pa*(2.6+per(40,3,seed+21)*1.4)-ss(.985,.998,cr)*pl*4;e=ss(0,.03,f+.10*(r-.5)-cover)*(1-ss(.03,.09,f+.10*(r-.5)-cover))
    save(n,c,h+e*1.2,.86-.28*pa*(1-st)-.25*st*per(12,3,seed+22),.55)
def tiles():
    k=20;y,x=np.mgrid[0:W,0:W];s=W/k;i,j=(x//s).astype(int),(y//s).astype(int);dx=np.minimum(x%s,s-x%s);dy=np.minimum(y%s,s-y%s);e=np.minimum(dx,dy);T=np.random.default_rng(4).random((k,k,4));t=T[j%k,i%k];big=per(4,4,60)
    gone=((t[...,0]*.55+big*.75)>.80);m=ss(1.2,3.6,e)*(~gone);tl=mix(np.ones((W,W,3))*C(.40,.43,.37),C(.25,.30,.255),t[...,1]);tl*=(.8+.35*t[...,2])[...,None];cr=1-np.abs(per(14,4,61)*2-1);tl=mix(tl,C(.05,.05,.04),ss(.975,.995,cr)*(t[...,3]>.6)*.9)
    gr=np.ones((W,W,3))*C(.045,.042,.032);b=np.ones((W,W,3))*C(.15,.135,.11)*(.4+.9*per(30,4,62))[...,None];c=mix(np.where(gone[...,None],b,gr),tl,m);d=run(63,50,2.4);c=mix(c,C(.055,.05,.032),ss(.48,.76,d)*.8);c=mix(c,C(.12,.05,.02),ss(.66,.8,run(64,36,2))*.55);c=mix(c,c*.45,ss(.45,.7,per(6,5,65))*.6)
    h=m*(7+t[...,2]*1.6+(x%s-s/2)/s*(t[...,1]-.5)*3)+gone*per(26,4,66)*4;save('tile',c,h,np.where(m>.5,.16+.55*ss(.4,.75,d)+.25*per(20,3,67),.92),.6)
def floor():
    n=per(5,6,70);f=per(40,5,71);c=mix(np.ones((W,W,3))*C(.105,.10,.088),C(.045,.042,.036),ss(.3,.7,n));c*=(.6+.8*f)[...,None];wet=ss(.50,.60,per(4,5,72)+.05*(f-.5));c=mix(c,c*C(.42,.42,.44),wet);cr=1-np.abs(per(4,6,73)*2-1);c=mix(c,C(.01,.01,.009),ss(.985,.997,cr)*.9)
    r2=np.random.default_rng(5);h=f*3.5*(1-wet)-ss(.985,.997,cr)*6
    for _ in range(420):# rubble, tile chips and scraps of paper
        x,y,r=r2.integers(0,W),r2.integers(0,W),r2.uniform(1.5,7);Y,X=np.ogrid[-9:10,-9:10];a=r2.uniform(0,6.3);u,v=X*np.cos(a)+Y*np.sin(a),-X*np.sin(a)+Y*np.cos(a);k=(np.maximum(np.abs(u)/r,np.abs(v)/(r*r2.uniform(.4,1)))<1);yy,xx=(np.arange(-9,10)+y)%W,(np.arange(-9,10)+x)%W;ix=np.ix_(yy,xx);h[ix]=np.where(k,h[ix].max()+r*.7,h[ix]);tone=r2.choice([.05,.09,.16,.27])*r2.uniform(.7,1.2);c[ix]=np.where(k[...,None],C(1,.95,.82)*tone,c[ix]);wet[ix]=np.where(k,0,wet[ix])
    save('floor',c,h,np.where(wet>.5,.07+.1*f,.82),.55)
def metal(n,base,base2,seed,rust,grid=None):
    f=per(6,6,seed,.6);r=ss(rust,rust+.06,f+.07*(run(seed+1,40,3)-.5));c=mix(np.ones((W,W,3))*C(*base),C(*base2),per(5,4,seed+2));c*=(.65+.6*per(60,3,seed+3))[...,None];ru=mix(np.ones((W,W,3))*C(.17,.058,.018),C(.055,.022,.012),ss(.3,.7,per(24,5,seed+4)));c=mix(c,ru,r);c=mix(c,c*.35,ss(.55,.8,run(seed+5,44,2.5))*.6);h=r*(per(50,4,seed+6)*4-1.5)+(1-r)*per(90,2,seed+7);rg=.42+.45*r
    save(n,c,h,rg,.6)
def grate():
    k=48;y,x=np.mgrid[0:W,0:W];s=W/k;b=(x%s)<s*.26;cx=(y%(s*4))<s*.42;m=b|cx;f=per(30,4,90);c=np.ones((W,W,3))*C(.16,.15,.135)*(.4+.9*f)[...,None];c=mix(c,C(.14,.05,.018),ss(.5,.65,per(7,5,91))*.8);c=np.where(m[...,None],c,C(.006,.006,.006));save('grate',c,blur(m*12.,.8),np.where(m,.38,.95),.5)
def flesh():
    y,x=np.mgrid[0:W,0:W]/W;w=per(4,4,100);r=1-np.abs(per(5,5,101)*2-1);v=1-np.abs(per(9,4,102)*2-1);c=mix(np.ones((W,W,3))*C(.20,.022,.02),C(.065,.008,.012),ss(.3,.7,w));c=mix(c,C(.36,.15,.10),ss(.55,.75,per(12,4,103))*.7);c=mix(c,C(.05,.006,.02),ss(.94,.985,v)*.85);save('flesh',c,r*16+per(30,4,104)*6,.10+.3*per(20,3,105),.55)
def wood():
    k=6;y,x=np.mgrid[0:W,0:W];s=W/k;i=(x//s).astype(int);t=np.random.default_rng(8).random(k)[i%k];g=per(70,4,110,ax=.06);c=mix(np.ones((W,W,3))*C(.115,.078,.046),C(.045,.032,.022),ss(.3,.7,g));c*=(.6+.7*t)[...,None];e=np.minimum(x%s,s-x%s);c=mix(C(.005,.005,.005)*np.ones((W,W,3)),c,ss(1,5,e));c=mix(c,c*.4,ss(.5,.7,per(5,5,111))*.7);save('wood',c,ss(1,6,e)*8+g*5,.8+0*g,.5)
def F(s,b=1):
    return ImageFont.load_default(s)
def trim():# posters, warning stripes, papers, signs, gauges, drum paint: one sheet, cut up by place
    S=Image.new('RGB',(W,W),(40,38,34));d=ImageDraw.Draw(S)
    def cell(x,y,w,h,f):
        i=Image.new('RGB',(w,h),(0,0,0));f(ImageDraw.Draw(i),w,h,i);S.paste(i,(x,y))
    def hz(d,w,h,i):
        d.rectangle((0,0,w,h),fill=(196,140,18))
        for k in range(-h,w+h,64):d.polygon([(k,h),(k+32,h),(k+32+h,0),(k+h,0)],fill=(18,17,15))
    cell(0,0,1024,96,hz)
    def poster1(d,w,h,i):
        d.rectangle((0,0,w,h),fill=(150,28,20));cx,cy=w/2,h*.44
        for a in range(0,360,15):
            q=np.radians(a);d.line((cx+np.cos(q)*50,cy+np.sin(q)*50,cx+np.cos(q)*w*.48,cy+np.sin(q)*w*.48),fill=(222,205,170),width=4)
        d.ellipse((cx-58,cy-34,cx+58,cy+34),fill=(222,205,170));d.ellipse((cx-30,cy-30,cx+30,cy+30),fill=(150,28,20));d.ellipse((cx-13,cy-13,cx+13,cy+13),fill=(12,10,9));d.text((w/2,34),'WASH IT OFF',font=F(33),fill=(238,225,196),anchor='mm');d.text((w/2,h-50),'BLACKMOOR',font=F(38),fill=(238,225,196),anchor='mm');d.text((w/2,h-20),'BY-PRODUCTS LTD',font=F(17),fill=(238,225,196),anchor='mm')
    cell(0,96,256,360,poster1)
    def poster2(d,w,h,i):
        d.rectangle((0,0,w,h),fill=(214,204,176));d.rectangle((14,14,w-14,h-14),outline=(120,30,22),width=7);d.text((w/2,46),'CLEAN HANDS',font=F(31),fill=(120,30,22),anchor='mm')
        d.rounded_rectangle((86,170,170,268),20,fill=(150,40,30))
        for k in range(4):d.rounded_rectangle((86+k*22,92+abs(k-1.4)*9,103+k*22,190),8,fill=(150,40,30))
        d.rounded_rectangle((58,180,96,206),10,fill=(150,40,30));d.text((w/2,h-62),'ALWAYS.',font=F(42),fill=(30,28,26),anchor='mm');d.text((w/2,h-28),'EVERY SHIFT. EVERY TIME.',font=F(16),fill=(30,28,26),anchor='mm')
    cell(256,96,256,360,poster2)
    def sign(txt,sub,bg,fg):
        def f(d,w,h,i):d.rectangle((0,0,w,h),fill=bg);d.rectangle((6,6,w-6,h-6),outline=fg,width=4);d.text((w/2,h*.4),txt,font=F(34 if len(txt)<12 else 26),fill=fg,anchor='mm');d.text((w/2,h*.77),sub,font=F(16),fill=fg,anchor='mm')
        return f
    cell(512,96,256,90,sign('NO WAY OUT','THIS DOOR IS ALARMED',(140,20,16),(236,226,205)));cell(768,96,256,90,sign('COLD STORE 3','KEEP SHUT',(26,66,60),(226,226,205)));cell(512,186,256,90,sign('BOILERS','EAR PROTECTION',(190,140,24),(22,20,18)));cell(768,186,256,90,sign('LOADING','VEHICLES REVERSING',(30,52,96),(230,226,205)))
    def tri(d,w,h,i):d.rectangle((0,0,w,h),fill=(52,50,46));d.polygon([(w/2,10),(w-10,h-14),(10,h-14)],fill=(206,150,20));d.polygon([(w/2,34),(w-32,h-27),(32,h-27)],fill=(20,18,16));d.polygon([(w/2+12,44),(w/2-18,h*.62),(w/2-2,h*.62),(w/2-12,h-34),(w/2+20,h*.54),(w/2+4,h*.54)],fill=(206,150,20))
    cell(512,276,180,180,tri)
    def gauge(d,w,h,i):
        d.rectangle((0,0,w,h),fill=(34,36,34));d.ellipse((8,8,w-8,h-8),fill=(18,18,18));d.ellipse((18,18,w-18,h-18),fill=(205,198,172))
        for a in range(-130,131,20):q=np.radians(a-90);d.line((w/2+np.cos(q)*w*.32,h/2+np.sin(q)*w*.32,w/2+np.cos(q)*w*.39,h/2+np.sin(q)*w*.39),fill=(20,20,20),width=4)
        q=np.radians(35);d.line((w/2,h/2,w/2+np.cos(q)*w*.33,h/2+np.sin(q)*w*.33),fill=(150,20,14),width=6)
    cell(692,276,180,180,gauge)
    def paper(seed):
        def f(d,w,h,i):
            r=np.random.default_rng(seed);d.rectangle((0,0,w,h),fill=(206,192,156));y=16;d.line((14,y,w*.6,y),fill=(40,36,30),width=5)
            while y<h-14:y+=9;d.line((12,y,12+(w-24)*r.uniform(.55,1),y),fill=(92,84,70),width=2)
        return f
    cell(872,276,152,180,paper(1));cell(0,456,152,200,paper(2));cell(152,456,152,200,paper(3))
    def drum(c):
        def f(d,w,h,i):
            d.rectangle((0,0,w,h),fill=c);d.rectangle((0,h*.33,w,h*.335+3),fill=tuple(int(v*.4) for v in c));d.rectangle((0,h*.66,w,h*.665+3),fill=tuple(int(v*.4) for v in c));d.rectangle((w*.36,h*.4,w*.64,h*.6),fill=(200,190,160));d.text((w/2,h*.5),'HARMFUL',font=F(19),fill=(140,20,16),anchor='mm')
        return f
    cell(304,456,360,200,drum((132,34,22)));cell(664,456,360,200,drum((38,66,84)))
    def panel(d,w,h,i):
        d.rectangle((0,0,w,h),fill=(74,78,68));d.rectangle((10,10,w-10,h-10),outline=(36,38,34),width=5)
        for a in range(4):
            for b in range(3):x,y=34+a*56,36+b*50;d.ellipse((x,y,x+26,y+26),fill=[(150,26,18),(190,150,30),(40,90,50),(30,30,30)][(a*3+b)%4]);d.ellipse((x+6,y+5,x+13,y+12),fill=(236,226,205))
        d.rectangle((26,190,w-26,h-28),fill=(20,24,22));[d.line((34,202+k*10,34+(w-80)*((k*37%10)/10+.1),202+k*10),fill=(60,120,70),width=3) for k in range(8)]
    cell(0,656,256,300,panel)
    def shut(d,w,h,i):
        for y in range(0,h,20):v=96+((y//20)*31%17);d.rectangle((0,y,w,y+19),fill=(v,v,int(v*.94)));d.line((0,y,w,y),fill=(28,28,26),width=3);d.line((0,y+4,w,y+4),fill=(min(v+34,255),)*3,width=2)
    cell(256,656,384,300,shut)
    def cloth(d,w,h,i):d.rectangle((0,0,w,h),fill=(112,106,90))
    cell(640,656,192,300,cloth)
    def door(d,w,h,i):
        d.rectangle((0,0,w,h),fill=(96,28,20));d.rectangle((12,12,w-12,h-12),outline=(52,14,10),width=6);d.rectangle((40,44,w-40,110),fill=(24,28,28));d.rectangle((w-44,150,w-24,196),fill=(30,28,26))
        [d.ellipse((x,y,x+8,y+8),fill=(46,14,10)) for x in(18,w-26) for y in range(20,h-10,40)]
    cell(832,656,192,300,door);d.rectangle((0,956,1024,1024),fill=(236,232,214))
    a=(np.asarray(S)/255.)**2.2;f=per(7,6,120,.6);r=ss(.58,.66,f);a=a*(.45+.75*per(40,4,121))[...,None];g=np.ones((W,W),bool);g[956:]=False;a=np.where((g)[...,None],mix(a,C(.11,.045,.018)*(.5+per(50,3,122))[...,None],r*.85),a);a=np.where(g[...,None],mix(a,a*C(.3,.26,.2),ss(.5,.75,run(123,40,3))*.7),a);save('trim',a,r*per(50,4,124)*4+per(80,2,125)*1.2,.45+.4*r,.6)
def decal():# blood and dirt, laid over floors and walls; alpha
    S=np.zeros((W,W,4));r=np.random.default_rng(12)
    from sdf import fbm
    y,x=np.mgrid[0:512,0:512]/512.
    for q in range(4):
        cx,cy=.5,.5 if q<2 else .24;P=np.stack([x*7+q*9,y*7,x*0+q],-1);n=fbm(P,1,5,q);d=np.hypot(x-cx,(y-cy)*(1 if q<2 else 1.0));v=ss(.34,.12,d+.5*(n-.5));
        for _ in range(70 if q<3 else 30):
            a=r.uniform(0,6.3);l=r.uniform(.12,.46);s=r.uniform(.002,.013);dx,dy=x-cx-np.cos(a)*l,y-cy-np.sin(a)*l;u,w=dx*np.cos(a)+dy*np.sin(a),-dx*np.sin(a)+dy*np.cos(a);v=np.maximum(v,ss(1.1,.8,np.hypot(u/(s*r.uniform(1,4)),w/s)))
        if q>=2:
            for _ in range(16):
                X=cx+r.normal(0,.12);L=r.uniform(.15,.62);w=r.uniform(.004,.011);v=np.maximum(v,ss(w,w*.5,np.abs(x-X-.008*np.sin(y*9+X*50)))*(y>cy)*ss(cy+L+.01,cy+L-.02,y))
        fd=np.clip(np.minimum(np.minimum(x,1-x),np.minimum(y,1-y))/.04,0,1);v=v*fd;t=fbm(P,2.2,3,q+9);c=mix(np.ones((512,512,3))*C(.075,.004,.004),C(.022,.003,.003),t);j,i=divmod(q,2);S[j*512:j*512+512,i*512:i*512+512,:3]=c**(1/2.2);S[j*512:j*512+512,i*512:i*512+512,3]=v*.94
    Image.fromarray((np.clip(S,0,1)*255).astype(np.uint8)).save('lvl/blood.webp',quality=84);print('blood')
if __name__=='__main__':
    todo={'blue':lambda:peel('blue',(.035,.085,.145),(.06,.115,.135),201,.40),'plast':lambda:peel('plast',(.36,.235,.055),(.23,.14,.045),301,.42),'brick':lambda:(lambda b:save('brick',mix(b[0],b[0]*C(.3,.28,.25),ss(.5,.75,run(33,40,3))*.8),b[1],.88+0*b[1],.6))(brick_col(5)),'tile':tiles,'floor':floor,'rust':lambda:metal('rust',(.085,.115,.105),(.13,.125,.095),401,.47),'steel':lambda:metal('steel',(.17,.17,.155),(.09,.095,.09),501,.60),'grate':grate,'flesh':flesh,'wood':wood,'trim':trim,'blood':decal}
    for k in sys.argv[1:] or todo:todo[k]()
