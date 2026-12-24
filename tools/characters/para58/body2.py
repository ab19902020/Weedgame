# The people you jump with: a paratrooper in full kit and a lad in a puffer jacket, sculpted on the game's skeleton (x left, y up, z forward, metres).
import numpy as np
from sdf import Clay,noise,fbm,ridge,ss
SKIN,JAC,TRO,HARD,WEB,BOOT,SOLE,GLOVE,LENS,METAL,MASK,EYE,PATCH,MAG=range(1,15)
TOR,AL,AR,LL,LR,HEAD,JAW,HL,HR=range(1,10)
J={'Hips':(0,.884,-.024),'Spine':(0,1.017,-.024),'Spine 1':(0,1.184,-.052),'Chest':(0,1.36,-.062),'Neck':(0,1.562,-.043),'Head':(0,1.659,-.016),'Jaw':(0,1.676,.02),
 'Upper_Arm':(.194,1.525,-.025),'Lower_Arm':(.427,1.363,-.042),'hand':(.665,1.236,-.025),'Upper_Leg':(.11,.918,-.024),'Lower_Leg':(.162,.516,-.03),'Foot':(.206,.093,-.088),'Toes':(.217,.03,.004)}
FING={'Index':[(.776,1.163,.014),(.805,1.131,.018),(.824,1.109,.019)],'Middle':[(.784,1.165,-.016),(.812,1.135,-.016),(.828,1.116,-.016)],'Ring':[(.785,1.167,-.043),(.814,1.136,-.05),(.83,1.117,-.053)],'Pinky':[(.776,1.167,-.069),(.802,1.139,-.08),(.812,1.123,-.085)],'Thumb':[(.693,1.185,.024),(.711,1.165,.039),(.74,1.143,.05)]}
V=lambda *a:np.array(a,float)
def grid(c,lo,hi):
    o=c.block(lo,hi,0)
    if o is None:return None
    sl,X,Y,Z=o;return sl,X,Y,Z,np.stack(np.broadcast_arrays(X,Y,Z),-1)
def put(c,o,q,g,m,k=0):c.put(o[0],q.astype(np.float32),k,g,m)
def dent(c,mats,f,lo=None,hi=None):# push the surface of some materials in or out
    o=grid(c,c.lo if lo is None else lo,(c.lo+c.h*c.n) if hi is None else hi)
    if o is None:return
    sl,X,Y,Z,P=o;d=c.d[sl];k=np.isin(c.m[sl],mats)&(np.abs(d)<.05)
    if k.any():d[k]-=f(P[k]).astype(np.float32);c.d[sl]=d
def ring(c,p,axis,r,w,t,g,m):# a strap round a limb: centre, axis, radius, half width, thickness
    p,a=V(*p),V(*axis);a=a/np.linalg.norm(a);R=r+.03;o=grid(c,p-R,p+R)
    if o is None:return
    q=o[4]-p;h=q@a;q=q-h[...,None]*a;put(c,o,np.maximum(np.linalg.norm(q,axis=-1)-r-t,np.abs(h)-w),g,m)
def segd(P,a,b):a,b=V(*a),V(*b);v=b-a;t=np.clip((P-a)@v/(v@v),0,1);return np.linalg.norm(P-a-t[...,None]*v,axis=-1),t
def band(c,pts,w,t,g,m,ref):# webbing laid along points, flat against the body; ref: outward direction at each point
    for (a,na),(b,nb) in zip(zip(pts,ref),zip(pts[1:],ref[1:])):
        a,b=V(*a),V(*b);o=grid(c,np.minimum(a,b)-w-.02,np.maximum(a,b)+w+.02)
        if o is None:continue
        v=b-a;L=np.linalg.norm(v);v/=L;q=o[4]-a;u=q@v;n=V(*na)+V(*nb);n-=v*(n@v);n/=np.linalg.norm(n);s=np.cross(v,n);e=lambda x:np.abs(x);put(c,o,np.maximum(np.maximum(np.abs(q@n)-t,np.abs(q@s)-w),np.maximum(-u-.003,u-L-.003)),g,m)
def HX(c,lad):# the head and all on it 6% larger, 12 mm lower
    k=1.06;o=grid(c,(-.22,1.60,-.26),(.22,1.99,.24))
    if o is None:return
    from scipy import ndimage as ndi
    sl,X,Y,Z,P=o;p0=V(0,1.68,-.01);src=(P-p0-V(0,-.012,0))/k+p0;w=ss(1.615,1.665,P[...,1])[...,None];src=P+(src-P)*w;I=np.moveaxis((src-c.lo)/c.h,-1,0);ns=[ndi.map_coordinates(c.d,I,order=1,mode='nearest')]+[ndi.map_coordinates(a,np.rint(I),order=0,mode='nearest') for a in(c.g,c.m)];c.d[sl]=ns[0]*(1+(k-1)*w[...,0]);c.g[sl]=ns[1];c.m[sl]=ns[2]
def build(kind,h=.004,lo=(-.93,-.03,-.36),hi=(.93,1.98,.42)):
    lad=kind=='lad';c=Clay(lo,hi,h);E,C=c.ell,c.cap
    cl=.0
    for s in(1,-1):
        A,L,H=(AL,LL,HL) if s>0 else (AR,LR,HR);M=lambda p:V(p[0]*s,p[1],p[2])
        hip,kn,an,to=[M(J[k]) for k in('Upper_Leg','Lower_Leg','Foot','Toes')];sh,el,wr=[M(J[k]) for k in('Upper_Arm','Lower_Arm','hand')]
        # --- legs
        if lad:
            C(hip+V(s*.004,.02,0),kn+V(0,.02,.0),.098,.071,.035,L,TRO);C(kn,an+V(0,.13,.0),.069,.052,.03,L,TRO);E(kn+V(0,-.13,-.028),(.05,.1,.045),.03,L,TRO);ring(c,an+V(0,.115,.0),(0,1,0),.046,.022,.003,L,TRO)
            C(an+V(0,.10,.002),an+V(0,-.02,.002),.036,.036,.01,L,MASK)# sock
            C(an+V(0,-.012,-.006),to+V(0,.030,.055),.045,.036,.03,L,BOOT,flat=(0,1,0),sq=.95);E(an+V(0,-.03,-.03),(.044,.05,.042),.02,L,BOOT);ring(c,an+V(0,.032,.0),(0,1,.25),.041,.012,.004,L,BOOT)
            C(an+V(0,-.078,-.028),to+V(0,-.012,.056),.050,.047,.004,L,SOLE,flat=(0,1,0),sq=.46);E(an+V(0,-.062,-.052),(.046,.036,.036),.012,L,SOLE)
            C(an+V(s*.047,-.028,.02),to+V(s*.046,.022,-.012),.010,.006,.006,L,SOLE)# side flash
            for i in range(5):t=i/4;p=an*(1-t)+to*t;C(p+V(-.022,.045-.048*t,.036+.024*t),p+V(.022,.045-.048*t,.036+.024*t),.0042,.0042,.002,L,SOLE)
            E(hip+V(s*.088,-.13,.01),(.013,.075,.06),.012,L,TRO,p=4)
        else:
            C(hip+V(s*.004,.02,0),kn+V(0,.02,.0),.097,.069,.035,L,TRO);C(kn,an+V(0,.17,.0),.067,.062,.03,L,TRO);E(kn+V(0,-.12,-.026),(.053,.1,.048),.03,L,TRO);E(an+V(0,.175,-.002),(.068,.042,.072),.02,L,TRO)
            E(hip+V(s*.090,-.20,.0),(.020,.078,.063),.010,L,TRO,p=5);E(hip+V(s*.098,-.143,.0),(.019,.022,.067),.004,L,TRO,p=5)# cargo pocket and flap
            E(kn+V(0,.0,.045),(.062,.092,.036),.004,L,HARD,p=3);E(kn+V(0,.012,.066),(.042,.052,.024),.004,L,HARD,p=3);C(kn+V(-.035,-.045,.070),kn+V(.035,-.045,.070),.007,.007,.004,L,HARD)
            for y,r in((.062,.071),(-.066,.066)):ring(c,kn+V(0,y,-.004),(0,1,.05*np.sign(y)),r,.011,.004,L,WEB)
            C(an+V(0,.155,-.002),an+V(0,-.01,.002),.052,.047,.012,L,BOOT);C(an+V(0,-.035,-.008),to+V(0,.022,.062),.046,.037,.03,L,BOOT,flat=(0,1,0),sq=.93);E(to+V(0,.014,.055),(.039,.030,.038),.012,L,BOOT)
            C(an+V(0,-.083,-.022),to+V(0,-.018,.061),.046,.043,.003,L,SOLE,flat=(0,1,0),sq=.36);E(an+V(0,-.074,-.045),(.041,.024,.032),.008,L,SOLE)
            C(an+V(0,.13,.046),to+V(0,.044,.006),.016,.014,.010,L,BOOT)# tongue
            for i in range(8):
                t=i/7;p=(an+V(0,.13,.056))*(1-t)+(to+V(0,.050,.012))*t;w=.021;C(p+V(-w,-.004,-.004),p+V(w,.004,-.004),.0042,.0042,.0015,L,WEB)
            ring(c,an+V(0,.158,-.002),(0,1,0),.052,.012,.004,L,BOOT)
        # --- arms
        ax=(el-sh)/np.linalg.norm(el-sh);fx=(wr-el)/np.linalg.norm(wr-el);b=1.18 if lad else 1.
        E(sh+V(s*-.004,-.004,0),(.074*b,.078*b,.072*b),.04,A,JAC);C(sh,el,.067*b,.055*b,.03,A,JAC);C(el,wr-fx*.035,.055*b,.041*b,.025,A,JAC)
        if not lad:
            E(el-V(0,.016,.040),(.044,.046,.026),.006,A,HARD,p=3);ring(c,sh+ax*.085,ax,.066,.012,.003,A,WEB);ring(c,wr-fx*.03,fx,.040,.013,.004,A,JAC)
            E(sh+ax*.045+V(s*.050,.042,0),(.030,.034,.040),.003,A,PATCH,p=5) if s>0 else None
        else:ring(c,wr-fx*.035,fx,.043,.015,.004,A,JAC)
        # --- gloved hands
        k=[M(FING[f][0]) for f in('Index','Middle','Ring','Pinky')];mid=sum(k)/4;hx=(mid-wr)/np.linalg.norm(mid-wr);bk=V(s*.54,.84,0);bk=bk-hx*(bk@hx);bk/=np.linalg.norm(bk)
        C(wr-fx*.03,wr+hx*.02,.031,.030,.015,H,GLOVE);C(wr+hx*.025,mid-hx*.012+V(0,0,.004),.034,.042,.02,H,GLOVE,flat=bk,sq=.50)
        for f in FING:
            a,b2,d=[M(x) for x in FING[f]];tip=d+(d-b2)*(.95 if f!='Thumb' else 1.05);r=.0128 if f=='Thumb' else .0108 if f=='Pinky' else .0118;C(a-hx*.012*(f!='Thumb'),b2,r*1.06,r,.007,H,GLOVE);C(b2,d,r,r*.96,.004,H,GLOVE);C(d,tip,r*.96,r*.86,.004,H,GLOVE)
        C(wr+hx*.02-bk*.006+V(0,0,.012),M(FING['Thumb'][0]),.021,.015,.02,H,GLOVE);C(k[0]+bk*.013-hx*.004,k[3]+bk*.011-hx*.004,.010,.009,.004,H,HARD if not lad else GLOVE);ring(c,wr+hx*.004,hx,.031,.012,.004,H,WEB if not lad else GLOVE)
    # --- trunk
    if lad:
        E((0,.925,-.035),(.165,.10,.122),.04,TOR,TRO);E((0,1.13,-.035),(.198,.19,.152),.03,TOR,JAC);E((0,1.33,-.042),(.205,.21,.158),.05,TOR,JAC);C((-.13,1.485,-.04),(.13,1.485,-.04),.088,.088,.05,TOR,JAC);ring(c,(0,.985,-.035),(0,1,0),.001,.001,.001,TOR,JAC)
        o=grid(c,(-.23,.92,-.23),(.23,1.02,.17));
        if o is not None:sl,X,Y,Z,P=o;put(c,o,np.maximum((np.sqrt((X/.213)**2+((Z+.035)/.158)**2)-1)*.158,np.abs(Y-.968)-.034),TOR,JAC,.006)# hem
    else:
        E((0,.925,-.035),(.165,.10,.125),.04,TOR,TRO);E((0,1.08,-.032),(.158,.16,.118),.03,TOR,JAC);E((0,1.31,-.045),(.178,.21,.130),.04,TOR,JAC);C((-.13,1.49,-.038),(.13,1.49,-.038),.071,.071,.05,TOR,JAC)
        o=grid(c,(-.23,.88,-.23),(.23,1.36,.17))
        if o is not None:
            sl,X,Y,Z,P=o;el2=lambda a,b,z0:(np.sqrt((X/a)**2+((Z-z0)/b)**2)-1)*b
            put(c,o,np.maximum(el2(.180,.139,-.035),np.abs(Y-1.002)-.023),TOR,WEB,.0)# skirt of the jacket, belt
            put(c,o,np.maximum(el2(.196,.152,-.042),np.abs(Y-1.225)-.072),TOR,WEB,.0)# cummerbund
        E((0,1.002,.108),(.026,.021,.010),.002,TOR,METAL,p=5)
        E((0,1.315,.078),(.138,.158,.034),.003,TOR,WEB,p=5);E((0,1.325,-.172),(.143,.168,.034),.003,TOR,WEB,p=5)# plates
        for s in(1,-1):
            band(c,[(s*.098,1.43,.098),(s*.105,1.515,.060),(s*.108,1.562,-.010),(s*.108,1.560,-.075),(s*.102,1.46,-.185)],.025,.009,TOR,WEB,[(0,.2,1),(0,.8,.7),(0,1,.1),(0,1,-.4),(0,.2,-1)])
            E((s*.176,.972,.035),(.022,.047,.043),.003,TOR,WEB,p=5);E((s*.178,1.005,.035),(.025,.014,.046),.002,TOR,WEB,p=5)
            E((s*.186,1.20,-.02),(.020,.050,.040),.003,TOR,WEB,p=5)
        for x in(-.082,0,.082):E((x,1.185,.128),(.0365,.064,.022),.003,TOR,WEB,p=6);E((x,1.255,.128),(.029,.028,.0125),.002,TOR,MAG,p=6);C((x-.004,1.262,.150),(x+.004,1.225,.153),.006,.006,.002,TOR,WEB)
        E((.028,1.372,.119),(.074,.040,.016),.003,TOR,WEB,p=6);E((.028,1.402,.122),(.077,.014,.018),.002,TOR,WEB,p=6);E((-.088,1.375,.122),(.028,.056,.021),.003,TOR,HARD,p=5);C((-.099,1.42,.122),(-.115,1.62,.088),.0045,.003,.001,TOR,HARD)
        E((.0,1.03,-.185),(.075,.055,.034),.004,TOR,WEB,p=4);E((0,1.33,-.215),(.095,.115,.026),.004,TOR,WEB,p=5);E((0,1.44,-.208),(.098,.020,.034),.003,TOR,WEB,p=5)# medical pack, hydration pack
        E((-.200,.775,-.018),(.021,.088,.040),.003,LR,HARD,p=4);C((-.206,.865,-.036),(-.208,.90,-.052),.014,.016,.004,LR,MAG);ring(c,(-.125,.735,-.028),(-.13,1,0),.088,.012,.004,LR,WEB);band(c,[(-.196,.985,-.02),(-.206,.86,-.02)],.016,.005,LR,WEB,[(-1,0,0),(-1,0,0)])
    C((0,1.50,-.045),(0,1.63,-.028),.070,.066,.02,TOR,MASK)
    if not lad:
        o=grid(c,(-.14,1.50,-.18),(.14,1.63,.10))
        if o is not None:sl,X,Y,Z,P=o;q=(np.sqrt((X/.094)**2+((Z+.040-.16*(Y-1.56))/.088)**2)-1)*.088;put(c,o,np.maximum(np.abs(q)-.006,np.abs(Y-1.563-.12*(-Z-.04))-.036),TOR,JAC,.010)
    # --- head
    E((0,1.768,-.004),(.079,.104,.097),.02,HEAD,MASK);E((0,1.695,.032),(.058,.078,.066),.04,HEAD,MASK);C((0,1.742,.092),(0,1.704,.107),.008,.0135,.02,HEAD,MASK);E((0,1.640,.055),(.030,.024,.030),.025,HEAD,MASK);E((0,1.668,.088),(.028,.012,.012),.012,HEAD,MASK)
    for s in(1,-1):E((s*.078,1.735,-.010),(.012,.030,.018),.012,HEAD,MASK)
    if lad:
        for s in(1,-1):
            e=V(s*.0325,1.7475,.0800);E(e+V(s*.001,.001,.016),(.021,.0125,.020),.010,HEAD,MASK,cut=True,deep=.012);E(e+V(-s*.0005,.0255,.0055),(.0185,.0055,.0085),.014,HEAD,SKIN)
            c.ell(tuple(e),(.0135,.0135,.0135),.0,HEAD,EYE)
            o=grid(c,e-.022,e+.022)
            if o is not None:
                sl,X,Y,Z,P=o;r=np.sqrt((X-e[0])**2+(Y-e[1])**2+(Z-e[2])**2);u=(X-e[0])/.0165;op=np.abs(Y-e[1]-.0006+.0012*u*s)-(.0060-.0012*(Y<e[1]))*np.sqrt(np.clip(1-u*u,0,1));put(c,o,np.maximum(np.maximum(np.abs(r-.0148)-.0016,-op),e[2]-.004-Z),HEAD,SKIN,.0035)
        # the hood, up, open round the face
        o=grid(c,(-.17,1.50,-.24),(.17,1.96,.20))
        if o is not None:
            sl,X,Y,Z,P=o;r1=(np.sqrt((X/.127)**2+((Y-1.770)/.142)**2+((Z+.030)/.142)**2)-1)*.127;r1=np.minimum(r1,(np.sqrt((X/.140)**2+((Y-1.60)/.095)**2+((Z+.045)/.125)**2)-1)*.095);r1-=.0045*np.sin(P[...,1]*42+np.abs(X)*20+Z*26)
            op=(np.sqrt((X/.080)**2+((Y-1.735)/.118)**2)-1)*.080;op=np.maximum(op,.018-Z);q=np.maximum(r1,-op);put(c,o,q,HEAD,JAC,.0)
            rim=np.sqrt((op)**2+np.maximum(0,np.abs(r1+.006))**2)-.0125;put(c,o,np.where((Z>.03),rim,1.),HEAD,JAC,.004)
        for s in(1,-1):C((s*.052,1.612,.118),(s*.050,1.47,.128),.0034,.0034,.001,TOR,SOLE);C((s*.050,1.47,.128),(s*.050,1.445,.128),.006,.0055,.001,TOR,METAL)
        C((0,1.60,.085),(0,.955,.118),.006,.006,.001,TOR,METAL)# zip
        # little bag on a strap
        E((.075,1.165,.142),(.085,.062,.030),.004,TOR,WEB,p=4);E((.075,1.150,.166),(.064,.036,.012),.004,TOR,WEB,p=4);C((.010,1.205,.166),(.140,1.205,.160),.0045,.0045,.001,TOR,METAL)
        band(c,[(.020,1.215,.150),(-.045,1.345,.135),(-.105,1.475,.085),(-.125,1.572,-.010),(-.11,1.53,-.12),(-.03,1.38,-.212),(.09,1.22,-.200),(.185,1.13,-.09),(.19,1.13,.04),(.145,1.16,.125)],.018,.0075,TOR,WEB,[(0,0,1),(0,.1,1),(0,.6,.8),(0,1,0),(0,.6,-.8),(0,.1,-1),(.3,0,-1),(1,0,-.3),(1,0,.4),(.5,0,1)])
    else:
        E((0,1.748,.079),(.084,.040,.036),.004,HEAD,WEB,p=4);E((0,1.748,.0925),(.0745,.0305,.031),.0015,HEAD,LENS,p=3.4)
        o=grid(c,(-.15,1.66,-.18),(.15,1.93,.17))
        if o is not None:
            sl,X,Y,Z,P=o;q=(np.sqrt((X/.114)**2+((Y-1.782)/.116)**2+((Z+.006)/.138)**2)-1)*.114;yb=1.783-.030*ss(.02,-.13,Z)+.012*ss(.09,.04,np.abs(Z+.005))*ss(.07,.10,np.abs(X))-.004*ss(.09,.13,Z);put(c,o,np.maximum(q,yb-Y),HEAD,HARD,.0)
            put(c,o,np.maximum(np.maximum(q-.003,yb-Y-.002),Y-yb-.007),HEAD,WEB,.0)
        ring2=lambda y,a,b,w:None
        o=grid(c,(-.15,1.70,-.18),(.15,1.86,.12))
        if o is not None:sl,X,Y,Z,P=o;q=(np.sqrt((X/.1155)**2+((Z+.006)/.1395)**2)-1)*.1155;put(c,o,np.maximum(np.maximum(np.abs(q+.001)-.005,np.abs(Y-1.790-.10*np.clip(-Z,0,.2)*.0)-.012),Z-.105),HEAD,WEB,.0)
        for s in(1,-1):
            E((s*.112,1.815,-.012),(.0075,.0115,.058),.002,HEAD,HARD,p=5);E((s*.093,1.738,-.006),(.024,.042,.035),.003,HEAD,HARD,p=3);E((s*.112,1.738,-.006),(.008,.028,.022),.002,HEAD,HARD,p=3);C((s*.080,1.765,.045),(s*.050,1.655,.060),.006,.006,.002,HEAD,WEB);C((s*.050,1.655,.060),(0,1.622,.072),.007,.007,.002,HEAD,WEB)
        C((.098,1.715,.020),(.064,1.672,.092),.0035,.0035,.001,HEAD,HARD);E((.052,1.668,.100),(.013,.008,.008),.002,HEAD,HARD);E((0,1.832,.123),(.023,.023,.012),.002,HEAD,HARD,p=5);E((0,1.835,.133),(.012,.013,.008),.001,HEAD,METAL,p=5);E((0,1.80,-.142),(.030,.022,.010),.003,HEAD,WEB,p=5)
    HX(c,lad)
    # --- cloth: creases where it bends, soft bulges elsewhere
    kn=[V(x*J['Lower_Leg'][0],J['Lower_Leg'][1],J['Lower_Leg'][2]) for x in(1,-1)];el=[V(x*J['Lower_Arm'][0],J['Lower_Arm'][1],J['Lower_Arm'][2]) for x in(1,-1)]
    def trousers(P):
        nk=np.minimum(np.linalg.norm((P-kn[0])*V(1,.7,1),axis=1),np.linalg.norm((P-kn[1])*V(1,.7,1),axis=1));w=ss(.17,.04,nk)*1.+ss(.80,.93,P[:,1])*.9+ss(.33,.22,P[:,1])*1.1+.35
        q=np.stack([np.abs(P[:,0])*7+np.sin(P[:,1]*9)*.4+(P[:,0]>0)*3.3,P[:,1]*17+np.abs(P[:,0])*9,P[:,2]*7],1);r=ridge(q,1.,2,3);r2=ridge(q*V(1.6,1.9,1.6)+3.1,1.,2,7);return (r-.62)*.017*np.minimum(w,1.25)+(r2-.62)*.007*w
    dent(c,(TRO,),trousers)
    if lad:
        sh=[V(x*J['Upper_Arm'][0],J['Upper_Arm'][1],J['Upper_Arm'][2]) for x in(1,-1)];wr=[V(x*J['hand'][0],J['hand'][1],J['hand'][2]) for x in(1,-1)]
        def puff(P):# quilted baffles: bands down the body, rings along the sleeves
            arm=np.abs(P[:,0])-(.205-.10*(1.50-P[:,1]).clip(-.2,.6));out=ss(-.03,.05,arm)*(P[:,1]>1.02);i=np.where(P[:,0]>0,0,1);S,L=np.array(sh)[i],np.array(el)[i];W=np.array(wr)[i];u1=((P-S)*(L-S)).sum(1)/((L-S)**2).sum(1);u2=((P-L)*(W-L)).sum(1)/((W-L)**2).sum(1);l1=np.linalg.norm(L-S,axis=1);l2=np.linalg.norm(W-L,axis=1);al=np.where(u1<1,u1*l1,l1+np.clip(u2,0,2)*l2)
            t=np.where(out>.5,al/.066,(P[:,1]-.998)/.074);wob=(fbm(P,9,2,4)-.5)*.35;f=np.abs(np.sin(np.pi*(t+wob*.5)));hd=(P[:,1]>1.63)|(P[:,1]<1.0);a=np.where(hd,0,1.);return a*((f**.55)-.72)*.024+(ridge(P*V(1,1.5,1),15,1,8)-.6)*.0075*(.5+a)
        dent(c,(JAC,),puff)
    else:
        def coat(P):
            ne=np.minimum(np.linalg.norm(P-el[0],axis=1),np.linalg.norm(P-el[1],axis=1));w=ss(.16,.03,ne)*1.1+ss(1.18,1.0,P[:,1])*.8+.45;q=np.stack([P[:,0]*11,P[:,1]*15+np.abs(P[:,0])*10,P[:,2]*9],1);return (ridge(q,1.,2,5)-.62)*.014*np.minimum(w,1.3)+(ridge(q*2.1+1.7,1.,2,9)-.62)*.005
        dent(c,(JAC,),coat);dent(c,(WEB,),lambda P:(fbm(P,24,2,3)-.5)*.004)
    dent(c,(MASK,),lambda P:(ridge(P*V(.8,2.4,.8),13,2,6)-.6)*(.010*ss(1.68,1.62,P[:,1])+.0018))
    return c
