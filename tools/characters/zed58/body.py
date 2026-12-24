# The five kinds of infected, sculpted on the skeleton the game's people already have (x left, y up, z forward, metres).
import numpy as np
from scipy import ndimage as ndi
from sdf import Clay,noise,fbm,ridge,ss
import city;from city import CITY,VIS,JKT,GUT,HATM
SKIN,RAW,CLA,CLB,BONE,HAIR,NAIL,ARM,MOUTH,STRAP,EYE=range(1,12)
TOR,AL,AR,LL,LR,HEAD,JAW,HL,HR=range(1,10)
J={'Hips':(0,.884,-.024),'Spine':(0,1.017,-.024),'Spine 1':(0,1.184,-.052),'Chest':(0,1.36,-.062),'Neck':(0,1.562,-.043),'Head':(0,1.659,-.016),'Jaw':(0,1.676,.02),
 'Upper_Arm':(.194,1.525,-.025),'Lower_Arm':(.427,1.363,-.042),'hand':(.665,1.236,-.025),'Upper_Leg':(.11,.918,-.024),'Lower_Leg':(.162,.516,-.03),'Foot':(.206,.093,-.088),'Toes':(.217,.03,.004)}
FING={'Index':[(.776,1.163,.014),(.805,1.131,.018),(.824,1.109,.019)],'Middle':[(.784,1.165,-.016),(.812,1.135,-.016),(.828,1.116,-.016)],'Ring':[(.785,1.167,-.043),(.814,1.136,-.05),(.83,1.117,-.053)],'Pinky':[(.776,1.167,-.069),(.802,1.139,-.08),(.812,1.123,-.085)],'Thumb':[(.693,1.185,.024),(.711,1.165,.039),(.74,1.143,.05)]}
V=lambda *a:np.array(a,float)
def build(kind,h=.004,lo=(-.93,-.03,-.34),hi=(.93,1.98,.42)):
    boss=kind=='boss';fat=kind=='bloater';guard=kind=='guard';pat=kind=='patient';fl=kind=='flayed'
    c=Clay(lo,hi,h);E,C=c.ell,c.cap
    ct=kind in CITY;b=city.MEAT[kind] if ct else 1.55 if boss else 1.22 if guard else 1.12 if fat else .93 if pat else 1. # how much meat is on it
    for s in(1,-1):
        A,L,H=(AL,LL,HL) if s>0 else (AR,LR,HR);M=lambda p:V(p[0]*s,p[1],p[2])
        rng=np.random.default_rng(5 if s>0 else 9)
        # --- legs and bare feet
        hip,kn,an,to=[M(J[k]) for k in('Upper_Leg','Lower_Leg','Foot','Toes')]
        C(hip+V(s*.005,.02,0),kn+V(0,.05,.004),.068*b,.044*b,.03,L);C(hip+V(s*.02,-.06,.03),kn+V(s*.012,.06,.03),.032*b,.024*b,.03,L)# thigh, quadriceps
        E(kn+V(0,.005,.022),(.036*b**.5,.04,.03),.02,L);C(kn+V(0,-.01,0),an+V(0,.085,.004),.04*b,.0245*b**.5,.03,L);C(an+V(0,.10,.004),an+V(0,-.018,.006),.0245*b**.5,.026*b**.4,.02,L);C(an+V(0,.13,-.022*b**.5),an+V(0,-.045,-.026),.009,.012,.022,L)
        C(kn+V(0,-.03,.022),an+V(0,.05,.022),.012,.009,.012,L);E(kn+V(s*.004,-.12,-.03),(.034*b,.085,.032*b),.03,L)# shin edge, calf
        for q in(-1,1):E(an+V(q*.025,.004,.004),(.0105,.0135,.0125),.014,L)
        E(an+V(0,-.063,-.010),(.0235,.024,.032),.032,L);C(an+V(0,-.024,.020),to+V(0,.012,.03),.029,.02,.032,L,flat=(0,1,0),sq=.8);C(an+V(s*.010,-.068,.0),to+V(s*.012,.004,.01),.015,.013,.03,L)
        if guard:C(kn+V(0,-.20,0),an+V(0,-.02,.006),.053,.046,.012,L,STRAP);C(an+V(0,-.048,-.008),to+V(0,.018,.062),.043,.036,.02,L,STRAP,flat=(0,1,0),sq=.92);C(an+V(0,-.083,-.016),to+V(0,-.018,.066),.044,.039,.004,L,ARM,flat=(0,1,0),sq=.32)
        if ct:city.shoes(c,an,to,s,L,kind in('lass','lad'))
        for i in range(0 if guard or ct else 5):
            x=(-.03+.0155*i)*s;l=[.055,.06,.056,.048,.038][i];C(to+V(-x*.9,.006,.02),to+V(-x*1.15,-.008,.02+l),.0115 if i==0 else .0085,.0075,.006,L);E(to+V(-x*1.15,-.003,.024+l),(.006,.004,.008),.002,L,NAIL)
            C(an+V(-x*.5,-.012,.045),to+V(-x*.9,.018,.03),.004,.004,.007,L)# tendons
        # --- arms: long, thin, all sinew
        sh,el,wr=[M(J[k]) for k in('Upper_Arm','Lower_Arm','hand')];ax=(el-sh)/np.linalg.norm(el-sh);fx=(wr-el)/np.linalg.norm(wr-el);up=V(s*.57,.82,0)
        C(sh,el,.034*b,.0265*b**.7,.02,A);E((sh+el)/2+V(s*-.012,.0,.016),(.03*b,.026*b,.024*b),.03,A);E((sh+el)/2+V(s*.0,.012,-.02),(.034*b,.028*b,.022*b),.03,A)
        E(sh+V(s*.008,-.002,.002),(.043*b,.046*b,.043*b),.035,A);E(el+V(0,.0,-.014),(.024,.024,.022),.014,A)# shoulder, elbow
        if kind=='lad' and s<0:city.stump(c,el,wr);continue_arm=False
        else:continue_arm=True
        if continue_arm:C(el,wr,.0315*b,.0185*b**.4,.02,A,flat=(0,0,1),sq=.86)
        if continue_arm:C(el+V(0,.004,.018),el+fx*.13+V(0,.006,.012),.018*b,.01,.02,A);E(wr-fx*.012+V(0,.012,-.014),(.0105,.0105,.0105),.01,A)
        for q in((-1,0,1) if continue_arm else()):C(el+fx*.1+V(0,-.012,q*.012),wr+V(0,-.012,q*.007),.0045,.0038,.007,A)
        # --- hands: big knuckles, long bony fingers with torn nails
        kc=M((.735,1.2,-.022))
        if continue_arm:C(wr,kc,.0225,.027,.018,H,flat=np.cross(fx,(0,0,1)),sq=.55)
        for n,(k0,k1,k2) in(FING.items() if continue_arm else()):
            k0,k1,k2=M(k0),M(k1),M(k2);d=(k2-k1)/np.linalg.norm(k2-k1);t=n=='Thumb';tip=k2+d*(.03 if t else .033)+V(-s*.006,-.004,0)
            C(wr+(k0-wr)*(.1 if t else .25),k0,.0125,.0105,.012,H,flat=np.cross(fx,(0,0,1)),sq=.8);C(k0,k1,.0085,.0068,.006,H);C(k1,k2,.0068,.0062,.004,H);C(k2,tip,.0062,.0047,.003,H)
            for p,r in((k0,.0108),(k1,.0088),(k2,.0076)):E(p+V(s*.001,.002,0),(r,r,r),.004,H)
            C(tip-d*.004+V(s*.003,.003,0),tip+d*.011+V(s*.001,0,0),.004,.0016,.0015,H,NAIL,flat=np.cross(d,(0,0,1)),sq=.5)
            C(wr+V(s*.012,.012,(k0-wr)[2]*.4),k0+V(s*.004,.006,0),.003,.0035,.006,H)
        # --- shoulder girdle
        C((s*.018,1.507,.05),(s*.09,1.522,.045),.0105,.009,.012,TOR);C((s*.09,1.522,.045),(s*.185,1.548,-.012),.009,.012,.012,TOR)# collar bone
        E((s*.1,1.40,-.125*b**.4),(.05,.075,.018),.025,TOR,rot=(12,s*20,s*-8));C((s*.05,1.445,-.13),(s*.17,1.50,-.09),.009,.012,.014,TOR)# shoulder blade
        C((s*.03,1.63,-.055),(s*.16,1.54,-.045),.022*b,.024*b,.03,TOR);C((s*.052,1.70,-.012),(s*.02,1.515,.038),.0095,.0085,.01,TOR)# trapezius, neck cord
        E((s*.075,1.42,.045),(.07*b,.055*b,.03*b),.03,TOR,rot=(0,s*18,s*18));E((s*.12,1.38,-.045),(.05*b,.11,.055),.04,TOR)# chest, flank
        C((s*.10,1.475,.03),sh+V(s*.02,-.03,.02),.022*b,.02*b,.03,TOR)
        C((s*.085,.93,.03),(s*.125,1.005,.015),.012,.016,.02,TOR);C((s*.125,1.005,.02),(s*.06,1.0,-.09),.016,.016,.02,TOR)# hip bone
        E((s*.065,.86,-.075),(.065*b,.075,.055),.03,TOR)
    # --- trunk
    E((0,1.375,-.035),(.142*b**.6,.17,.098*b**.6),.03,TOR);E((0,1.47,-.045),(.12*b**.5,.075,.075),.04,TOR)
    if fat:
        E((0,1.14,.055),(.215,.225,.215),.05,TOR);E((.05,1.02,.11),(.13,.11,.13),.05,TOR);E((-.07,1.25,.1),(.11,.1,.11),.05,TOR);E((0,1.45,.03),(.1,.07,.07),.05,TOR)
        for i in range(34):
            r=np.random.default_rng(i);a,t=r.uniform(-1.5,1.5),r.uniform(-.9,.8);E((.21*np.sin(a)*np.cos(t),1.14+.22*np.sin(t),.055+.212*np.cos(a)*np.cos(t)),(q:=r.uniform(.008,.022),q,q*.8),.01,TOR,RAW if r.random()<.4 else SKIN)
    elif boss:
        E((0,1.17,.01),(.17,.16,.135),.05,TOR);E((0,1.04,.03),(.165,.13,.14),.05,TOR);E((0,1.44,-.08),(.2,.12,.1),.06,TOR);E((.09,1.52,-.06),(.13,.1,.1),.05,TOR)
    else:
        E((0,1.15,-.03),(.098*b,.15,.066*b),.04,TOR);C((0,1.20,.03),(0,1.02,.032),.03,.034,.04,TOR,flat=(0,0,1),sq=.6)
    E((0,.935,-.03),(.122*b**.6,.085,.085*b**.6),.04,TOR);C((0,1.0,-.075),(0,1.55,-.115),.02,.017,.03,TOR)
    for i in range(16):y=.98+i*.0375;E((0,y,-.105-.028*np.sin((y-.98)*3.2)+(.012 if y>1.4 else 0)),(.009,.011,.0125),.009,TOR)# spine
    C((0,1.49,-.045),(0,1.70,-.02),.043*b**.7,.044*b**.5,.03,TOR);C((0,1.52,.02),(0,1.655,.02),.013,.012,.014,TOR);E((0,1.592,.03),(.0125,.015,.0125),.01,TOR)
    if boss or fat:C((.03,1.50,.0),(.02,1.66,.02),.055,.05,.04,TOR)
    c.skin((-.3,1.33,-.24),(.3,1.74,.14),.019,.009,TOR)
    for s in(1,-1):C((s*.02,1.509,.053),(s*.09,1.526,.05),.0085,.0075,.009,TOR);C((s*.09,1.526,.05),(s*.18,1.552,-.008),.0075,.009,.009,TOR)
    # ribs pushing through the skin
    if not fat and not boss and not ct:
        am=.0062 if not guard else .003
        def ribs(X,Y,Z,d,g,m):
            fr=np.clip((Z+.13)/.2,0,1.2);ph=(Y+.055*fr*fr-.02*np.clip(np.abs(X)/.14,0,1))/.034
            w=ss(1.13,1.19,Y)*(1-ss(1.43,1.49,Y))*ss(.018,.045,np.abs(X))*(g==TOR)*(1-.75*ss(.03,.07,Z)*ss(1.36,1.40,Y))
            return d-am*w*(np.abs(np.sin(ph*np.pi))**.8-.55)
        c.fn((-.2,1.08,-.2),(.2,1.52,.14),ribs)
        C((0,1.47,.062),(0,1.25,.052),.013,.012,.016,TOR,flat=(0,0,1),sq=.6)
    head(c,kind)
    # --- wounds
    W=lambda p,r,k=.008,m=RAW,**q:E(p,r,k,0,m,cut=True,deep=.006,**q)
    if kind in('stray','patient','flayed'):
        W((.118,1.245,.045),(.035,.045,.03),rot=(0,40,10))
        for i in range(3):C((.085,1.222+i*.026,.062),(.128,1.232+i*.026,.004),.0062,.0062,.003,TOR,BONE)
        W((-.05,1.545,.02),(.026,.03,.022));W((.30,1.47,.0),(.03,.02,.02));W((-.55,1.31,.0),(.045,.016,.02),rot=(0,0,-28))
        for i in range(4):W((-.08+.02*i,1.36-.012*i,.075),(.0042,.05,.02),.003,rot=(0,0,16))
    if boss:
        for p,r in(((.16,1.42,.06),(.05,.03,.03)),((-.12,1.2,.13),(.04,.05,.03)),((-.3,1.46,.0),(.05,.02,.03))):W(p,r)
    if ct:city.after_head(c,kind);city.wounds(c,kind);city.dress(c,kind);return c
    dress(c,kind);return c
def head(c,kind):
    E,C=c.ell,c.cap;boss=kind=='boss';g=HEAD;nj=kind=='driver'
    def _s(f):
        def h(*a,**q):
            if nj and JAW in a[3:6]:return
            return f(*a,**q)
        return h
    E,C=_s(E),_s(C)
    if boss:return burst(c)
    E((0,1.80,-.008),(.069,.082,.089),.015,g);E((0,1.775,-.045),(.06,.058,.05),.03,g);E((0,1.803,.04),(.055,.046,.046),.03,g);E((0,1.73,.045),(.05,.05,.045),.025,g)
    for s in(1,-1):
        P=lambda x,y,z:(s*x,y,z)
        E(P(.077,1.785,.045),(.017,.03,.032),.022,0,None,cut=True)# temples
        C(P(.007,1.7665,.095),P(.03,1.7725,.092),.0085,.0085,.008,g);C(P(.03,1.7725,.092),P(.055,1.764,.066),.0085,.007,.01,g)
        C(P(.026,1.7255,.088),P(.054,1.735,.062),.0105,.0115,.012,g);C(P(.054,1.735,.062),P(.071,1.748,.0),.0105,.0065,.012,g)
        pass
        E(P(.012,1.7165,.1065),(.0075,.0068,.009),.006,g)
        C(P(.0585,1.72,-.004),P(.0525,1.662,.012),.0115,.0105,.014,JAW);C(P(.0525,1.662,.012),P(.02,1.6125,.077),.0105,.0115,.012,JAW)
        C(P(.05,1.715,.046),P(.043,1.652,.038),.0065,.006,.016,g,flat=(1,0,0),sq=.6);C(P(.044,1.70,.06),P(.036,1.655,.056),.0045,.0045,.008,g)
        for i in range(4):C(P(.004+.012*i,1.785+.009*i-.002*i*i,.0875-.0035*i*i*.7),P(.016+.012*i,1.7855+.009*i-.002*i*i,.0865-.004*i*i*.7),.0026,.0026,.004,g)# brow furrows
    C((0,1.766,.094),(0,1.735,.110),.0068,.0072,.008,g);E((0,1.7215,.1135),(.009,.0088,.0095),.007,g)
    E((0,1.703,.077),(.031,.02,.031),.014,g);E((0,1.6105,.084),(.02,.0145,.0155),.012,JAW)
    c.skin((-.12,1.585,-.14),(.12,1.90,.15),.0135,.006,g)
    def fix(X,Y,Z,d,G,m):# the skin's own share of head and jaw
        pass
    for s in(1,-1):
        P=lambda x,y,z:(s*x,y,z)
        E(P(.0655,1.692,.05),(.0205,.027,.029),.014,0,None,cut=True);C(P(.03,1.7275,.0885),P(.064,1.742,.05),.0072,.0082,.009,g)
        E(P(.078,1.744,-.014),(.0065,.03,.0185),.004,g,rot=(8,s*28,s*-8));E(P(.086,1.746,-.006),(.0045,.018,.01),.003,0,None,cut=True,rot=(8,s*28,0));C(P(.081,1.72,-.004),P(.079,1.712,.0),.004,.0045,.004,g)
        E(P(.033,1.748,.103),(.0205,.0155,.0265),.007,0,SKIN,cut=True);E(P(.0325,1.7475,.0785),(.0128,.0128,.0128),.0,g,EYE)
        C(P(.0185,1.7485,.0885),P(.032,1.7572,.0915),.0032,.0036,.004,g);C(P(.032,1.7572,.0915),P(.0475,1.7475,.0795),.0036,.003,.004,g)
        C(P(.019,1.7455,.088),P(.033,1.7385,.0895),.003,.0036,.004,g);C(P(.033,1.7385,.0895),P(.0475,1.7455,.0795),.0036,.003,.004,g)
        E(P(.0085,1.7125,.111),(.0036,.005,.0055),.002,0,MOUTH,cut=True)
    # the mouth: wide open, lips drawn back off the teeth
    E((0,1.655,.085),(.0265,.029,.048),.004,0,MOUTH,cut=True,deep=.009);E((0,1.66,.035),(.019,.02,.03),.006,0,MOUTH,cut=True,deep=.009)
    for s in(1,-1):
        C((0,1.6905,.1065),(s*.018,1.6865,.0985),.0044,.0042,.004,g,RAW);C((s*.018,1.6865,.0985),(s*.0295,1.668,.080),.0042,.0038,.004,g,RAW)
        C((0,1.6255,.099),(s*.016,1.6285,.0925),.0048,.0044,.004,JAW,RAW);C((s*.016,1.6285,.0925),(s*.0285,1.65,.077),.0044,.0036,.004,JAW,RAW)
    r=np.random.default_rng({'stray':1,'patient':2,'guard':3,'bloater':4,'flayed':6}.get(kind,1))
    for i in range(12):
        a=np.radians(-72+13.1*i);x,z=.0215*np.sin(a),.0735+.0265*np.cos(a);l=.0125+.0045*(i in(3,8))+r.uniform(-.0015,.0025)
        if r.random()>.1:C((x,1.6865,z),(x*1.02,1.6865-l,z+.001),.0031,.0021,.0008,g,BONE)
        a=np.radians(-66+12*i);x,z=.0195*np.sin(a),.07+.0245*np.cos(a);l=.011+.004*(i in(3,8))+r.uniform(-.0015,.002)
        if r.random()>.12:C((x,1.6325,z),(x*1.03,1.6325+l,z+.001),.0029,.0021,.0008,JAW,BONE)
    E((0,1.638,.062),(.0135,.0065,.029),.003,JAW,MOUTH,rot=(-8,0,0))
    if kind=='patient':
        for i in range(120):
            a=r.uniform(-2.35,2.35);t=r.uniform(.15,1.05);p=V(.071*np.sin(a)*np.cos(t),1.80+.084*np.sin(t),-.008-.091*np.cos(a)*np.cos(t));L=r.uniform(.12,.3)*(1 if t<.9 else .8);o=V(np.sin(a)*.022,0,-np.cos(a)*.018);q=p+o+V(0,-L*.45,0);w=q+V(r.uniform(-.012,.012),-L*.55,r.uniform(-.01,.012));rr=r.uniform(.0035,.0075)
            top=V(0,1.884,-.01)*.55+p*.45+V(0,.006,0);C(top,p+o*.4,.0045,rr,.004,g,HAIR);C(p+o*.4,q,rr,rr*.8,.004,g,HAIR);C(q,w,rr*.8,.0014,.003,g,HAIR)
def burst(c):
    # the butcher: its head has split open into a crown of flesh and teeth round a single maw
    E,C=c.ell,c.cap;g=HEAD;r=np.random.default_rng(3)
    E((0,1.70,.0),(.075,.075,.075),.03,g);E((0,1.77,.02),(.052,.06,.052),.02,g,RAW)
    for i in range(8):
        a=i/8*2*np.pi+r.uniform(-.16,.16)+.35;d=V(np.cos(a),0,np.sin(a));L=r.uniform(.15,.27);up=r.uniform(.75,1.25);p=V(0,1.735,.012)+d*.043;R=r.uniform(.026,.036);wv=r.uniform(-.5,.5)
        for j in range(7):
            dd=d*np.cos(wv*j*.2)+np.cross(d,(0,1,0))*np.sin(wv*j*.2);q=p+dd*L/7*(1.05-.06*j)+V(0,L/7*(up*1.25-.36*j),0);C(p,q,R,R*.86,.010,g,RAW if j>1 else SKIN)
            if j:
                for e in(-1,1):n=np.cross(dd,(0,1,0))*e*R*.72;f=r.uniform(.6,1.35);C(q+n+V(0,R*.35,0),q+n*1.12+V(0,R*.4+.024*f,0)-dd*.016*f,.0050,.0011,.002,g,BONE)
            p=q;R*=.86
    E((0,1.80,.018),(.043,.082,.043),.008,0,MOUTH,cut=True,deep=.012)
    for k,(ry,n_) in enumerate(((1.792,13),(1.765,11))):
        for i in range(n_):a=i/n_*2*np.pi+k*.3;C((.043*np.cos(a),ry,.018+.043*np.sin(a)),(.018*np.cos(a),ry+.018,.018+.018*np.sin(a)),.0055,.0012,.002,g,BONE)
    for s in(1,-1):C((s*.055,1.70,.03),(s*.03,1.63,.075),.018,.016,.02,JAW)
    E((0,1.625,.075),(.032,.02,.022),.02,JAW)
def strapy(c,s,t):# a point of the strap: over the shoulder and across the back, lying on the skin
    if t<.5:u=t/.5;p=V(s*(.105+.025*u),1.385+.25*u,.20-.17*u);d=V(0,.35+.65*u,1-.9*u)
    else:u=(t-.5)/.5;p=V(s*(.13-.24*u),1.635-.45*u,.03-.24*min(1,u*1.6));d=V(0,1-u,-.4-.6*u)
    d=d/np.linalg.norm(d);q=p+d*.12
    for _ in range(90):
        e=float(c.at(q[None],c.d)[0]);q=q-d*max(.0006,min(.01,e*.8))
        if e<.004:break
    return V(*q)+d*.003
def dress(c,kind):
    sig=.016/c.h;bl=ndi.gaussian_filter(np.maximum(c.d,-.03),sig).astype(np.float32);raw=c.d.copy();G0=c.g.copy()
    def shell(lo,hi,off,t,mask,mat,src=None,k=.0):# a layer of cloth: a surface at `off` from the smoothed body, cut by a mask
        o=c.block(lo,hi,0)
        if o is None:return
        sl,X,Y,Z=o;P=np.stack(np.broadcast_arrays(X,Y,Z),-1);d0=(bl if src is None else src)[sl];o=off(P,X,Y,Z);q=np.maximum(np.abs(d0-o)-t,mask(P,X,Y,Z));q=np.maximum(q,-(raw[sl]-.0012)*0+q)
        g=G0[sl];g=np.where((g==0)|(g>=HEAD),TOR,g);d=c.d[sl];w=q<d;c.g[sl]=np.where(w,g,c.g[sl]);c.m[sl]=np.where(w,mat,c.m[sl]);c.d[sl]=np.minimum(d,q)
        # whatever body lies under whole cloth goes, so it can never poke through
        un=(mask(P,X,Y,Z)<-.012)&(d0<o-t);c.d[sl]=np.where(un&(c.d[sl]>-.004)&(raw[sl]>-.012),np.minimum(c.d[sl],np.maximum(d0-o+t*0,-.004)),c.d[sl])
    fold=lambda P,f,s,sy=.35:fbm(P*np.array([1,sy,1]),f,3,s)
    legs=lambda P,X,Y,Z,lo,s:np.maximum(Y-.985-.006*np.sin(X*40),lo+.06*(fbm(P*np.array([1,.4,1]),26,3,s)-.5)*2-Y)
    if kind!='patient':
        lo={'stray':.27,'guard':.1,'bloater':.36,'flayed':.55,'boss':.16}[kind]
        hole=lambda P,s,t:(t-fbm(P,17,3,s))*.09
        def m(P,X,Y,Z):
            q=legs(P,X,Y,Z,lo,3);return np.maximum(q,-hole(P,8,.735 if kind!='guard' else .9))
        shell((-.36,.04,-.3),(.36,1.03,.32),lambda P,X,Y,Z:.0095+.014*(fold(P,13,2)-.35)+.007*np.abs(np.sin((Y*1.+np.abs(X)*.6)*58+fbm(P,9,2,4)*7))*ss(.62,.5,Y)*ss(.3,.42,Y)+.006*ss(.93,.975,Y),.0032,m,CLB)
    if kind=='stray':
        def m(P,X,Y,Z):
            ax=np.abs(X);q=np.maximum(ax-(.158-.05*ss(1.36,1.47,Y)),Y-1.56);q=np.maximum(q,.965+.05*(fbm(P,24,3,5)-.5)*2-Y)
            neck=.062-np.sqrt((X/1.0)**2+(np.maximum(0,np.where(Z>-.03,1.50,1.555)-Y)*.75)**2);q=np.maximum(q,np.where(Y>1.40,neck*1.0,-1))
            return np.maximum(q,-(.70-fbm(P,15,3,21))*.09)
        shell((-.2,.9,-.2),(.2,1.6,.16),lambda P,X,Y,Z:.0068+.009*(fold(P,16,6)-.4),.0028,m,CLA)
    if kind in('guard','boss'):
        E,C=c.ell,c.cap
    if kind=='guard':
        # boiler suit, then plates: chest, belly, shoulders, helmet with a lamp, a gas mask hanging at the neck
        def m(P,X,Y,Z):
            ax=np.abs(X);return np.maximum(np.maximum(Y-1.565,.93-Y),np.maximum(ax-.60+.05*fbm(P,30,2,2),-(.80-fbm(P,15,3,31))*.09))
        shell((-.72,.88,-.26),(.72,1.62,.24),lambda P,X,Y,Z:.0135+.012*(fbm(P,15,3,6)-.4)+.0045*np.abs(np.sin(np.abs(X)*75+fbm(P,10,2,3)*6))*ss(.26,.34,np.abs(X)),.0036,m,CLA)
        E((0,1.385,.02),(.155,.135,.115),.004,TOR,ARM,p=3.2);E((0,1.385,.0),(.16,.11,.13),.004,TOR,ARM,p=3.2)
        for i in range(3):E((0,1.225-.055*i,.012),(.135-.006*i,.034,.112),.002,TOR,ARM,p=3)
        for s in(1,-1):
            for i in range(3):E((s*(.205+.024*i),1.565-.035*i,-.02),(.078-.008*i,.040,.085-.008*i),.002,AL if s>0 else AR,ARM,rot=(0,0,s*-34),p=2.4)
            C((s*.09,1.50,.11),(s*.075,1.27,.122),.011,.011,.002,TOR,STRAP,flat=(0,0,1),sq=.4);E((s*.16,.515,.022),(.05,.06,.05),.004,LL if s>0 else LR,ARM,p=2.6)
            E((s*.09,1.16,.115),(.034,.04,.024),.003,TOR,STRAP,p=4)
        C((-.13,1.005,.0),(.13,1.005,.0),.0,.0,.0,TOR,STRAP);E((0,1.0,-.015),(.158,.021,.118),.002,TOR,STRAP,p=2.6)
        # helmet: a shell, open at the face
        o=c.block((-.13,1.7,-.14),(.13,1.94,.14),0)
        if o is None:return
        sl,X,Y,Z=o;k0=np.sqrt((X/.094)**2+((Y-1.80)/.098)**2+((Z+.004)/.112)**2);q=(k0-1)*.095;q=np.maximum(np.abs(q)-.0045,np.maximum(1.785-.03*ss(-.02,-.09,Z)-Y+.012*np.cos(Z*20),-9));d=c.d[sl];w=q<d;c.g[sl]=np.where(w,HEAD,c.g[sl]);c.m[sl]=np.where(w,ARM,c.m[sl]);c.d[sl]=np.minimum(d,q)
        C((-.08,1.79,.065),(.08,1.79,.065),.006,.006,.002,HEAD,ARM);E((0,1.835,.112),(.021,.021,.014),.002,HEAD,ARM);E((0,1.835,.124),(.016,.016,.006),.001,HEAD,EYE)
        E((.0,1.545,.085),(.045,.04,.035),.006,TOR,STRAP);E((.0,1.52,.125),(.024,.024,.024),.003,TOR,ARM)
        for s in(1,-1):E((s*.026,1.56,.108),(.0165,.0165,.01),.002,TOR,EYE)
        for i in range(13):a=i/12;p=V(.03+.09*np.sin(a*3.1),1.52-.24*a,.13-.01*a);E(p,(.0135,.0135,.0135),.004,TOR,STRAP)
    if kind=='patient':
        # a hospital gown, open at the back, hanging off the shoulders
        def off(P,X,Y,Z):return 0*X
        o=c.block((-.34,.42,-.3),(.34,1.58,.32),0)
        if o is None:return
        sl,X,Y,Z=o;P=np.stack(np.broadcast_arrays(X,Y,Z),-1);a=np.arctan2(X,Z+.02);t=np.clip((1.36-Y)/.92,0,1)
        rx=.158+.085*t**1.2;rz=.118+.085*t**1.1;f=np.sin(a*9+fbm(P*np.array([1,.25,1]),6,2,3)*9)*.013*t**.7+np.sin(a*17+Y*4)*.005*t;tube=(np.sqrt((X/rx)**2+((Z+.02)/rz)**2)-1)*np.minimum(rx,rz)-f
        MK=c.d[sl]>0;ED=ndi.gaussian_filter((ndi.distance_transform_edt(MK)-ndi.distance_transform_edt(~MK)).astype(np.float32)*c.h,.012/c.h);top=ED-.015-.007*(fbm(P,13,3,6)-.4);w=ss(1.30,1.42,Y);s0=tube*(1-w)+top*w;ax=np.abs(X)
        m=np.maximum(np.maximum(.50+.10*(fbm(P*np.array([1,.5,1]),19,3,5)-.5)*2-Y,Y-1.54),ax-.245);m=np.maximum(m,np.where(Y>1.36,.075-np.sqrt(X**2+(np.maximum(0,1.535-Y)*.8)**2),-1));m=np.maximum(m,-(.765-fbm(P,13,3,21))*.09);m=np.maximum(m,np.where((Z<-.05),(.03-ax)*1.,-1)-(1-ss(1.3,1.1,Y)))
        q=np.maximum(np.abs(s0)-.0062,m);g=np.where((Y<.95)&(ax>.03),np.where(X>0,LL,LR),TOR);d=c.d[sl];w=q<d;c.g[sl]=np.where(w,g,c.g[sl]);c.m[sl]=np.where(w,CLA,c.m[sl]);c.d[sl]=np.minimum(d,q)
    if kind=='boss':
        # a leather apron stiff with old blood, on crossed straps
        o=c.block((-.3,.3,-.25),(.3,1.5,.42),0)
        if o is None:return
        sl,X,Y,Z=o;P=np.stack(np.broadcast_arrays(X,Y,Z),-1);t=np.clip((1.05-Y)/.6,0,1);zz=.19+.02*np.cos(X*9)-.55*X*X-.05*ss(1.15,1.4,Y)-.03*t+.012*np.sin(X*46+fbm(P,7,2,2)*5)*t;s0=(Z-zz)*.8
        m=np.maximum(np.maximum(.42+.05*(fbm(P,18,3,5)-.5)*2-Y,Y-1.40),np.abs(X)-(.125+.11*ss(1.32,1.12,Y)));q=np.maximum(np.maximum(np.abs(s0)-.004,m),-(.8-fbm(P,14,3,2))*.09);d=c.d[sl];w=q<d;g=np.where((Y<.8)&(np.abs(X)>.02),np.where(X>0,LL,LR),TOR);c.g[sl]=np.where(w,g,c.g[sl]);c.m[sl]=np.where(w,STRAP,c.m[sl]);c.d[sl]=np.minimum(d,q)
        for s in(1,-1):[C(a,b,.0155,.0155,.002,TOR,STRAP) for a,b in zip(*(lambda q:(q[:-1],q[1:]))([strapy(c,s,t) for t in np.linspace(0,1,15)]))]
