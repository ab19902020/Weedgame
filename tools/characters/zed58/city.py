# city.py : the people of the night bus. Driver, office worker, a woman in a puffer jacket, a lad in a football shirt, a bobby.
import numpy as np
from scipy import ndimage as ndi
from sdf import noise,fbm,ridge,ss
SKIN,RAW,CLA,CLB,BONE,HAIR,NAIL,ARM,MOUTH,STRAP,EYE=range(1,12)
VIS,JKT,GUT,HATM=range(12,16)
TOR,AL,AR,LL,LR,HEAD,JAW,HL,HR=range(1,10)
CITY=('driver','suit','lass','lad','bobby')
MEAT=dict(driver=1.24,suit=1.06,lass=.92,lad=1.16,bobby=1.2)
CUTARM=-1 # the lad's right arm ends below the elbow
V=lambda *a:np.array(a,float);U=lambda r:r.uniform(-.35,.35)
def lay(c,x,y,z0=.35,back=False,off=.003):# a point pressed onto what is there, from the front or the back
    s=-1 if back else 1;q=V(x,y,z0*s);d=V(0,0,-s)
    for _ in range(110):
        e=float(c.at(q[None],c.d)[0]);q=q+d*max(.0006,min(.01,e*.8))
        if e<.003:break
    return q-d*off
def rope(c,P,r,k,g,m,**q):
    for a,b in zip(P,P[1:]):c.cap(a,b,r,r,k,g,m,**q)
def shoes(c,an,to,s,L,trainer):
    C,E=c.cap,c.ell;p=lambda x,y,z:V(x*s,y,z)
    C(an+V(0,.02,0),an+V(0,-.045,-.004),.046,.045,.012,L,STRAP);C(an+V(0,-.050,-.010),to+V(0,.014,.060),.042,.036,.02,L,STRAP,flat=(0,1,0),sq=.95);C(an+V(0,-.074,-.020),to+V(0,-.011,.064),.0435,.0385,.006,L,ARM if trainer else STRAP,flat=(0,1,0),sq=.50 if trainer else .40)
    for i in range(5):t=i/4;q=an*(1-t)+to*t+V(0,.020-.012*t,.030+.004*i);C(q+V(-.018,0,0),q+V(.018,0,.004),.0032,.0032,.002,L,ARM if trainer else STRAP)
def after_head(c,kind):
    E,C=c.ell,c.cap;r=np.random.default_rng(7)
    def peel(lo,hi,f,deep,mats):# the skin gone from a patch; what lies below shows
        def g(X,Y,Z,d,G,m):
            P=np.stack(np.broadcast_arrays(X,Y,Z),-1);w=f(P,X,Y,Z);k=ss(-.004,.004,w);b=fbm(P,120,2,4);sel=(w>0)&(np.abs(d)<.014)&np.isin(G,(HEAD,JAW,TOR))&(m==SKIN);m[...]=np.where(sel,np.where((w>.006+.006*b),mats[0],mats[1]),m);return d+deep*k*(.7+.6*b)
        c.fn(lo,hi,g)
    if kind=='driver':# the lower jaw is gone: the tongue hangs, shreds of cheek
        for s in(1,-1):
            rope(c,[V(s*.052,1.690,.030),V(s*.048,1.655,.046),V(s*.040,1.625,.058)],.0065,.008,HEAD,RAW);rope(c,[V(s*.034,1.690,.066),V(s*.033,1.668,.075),V(s*.030,1.640+.012*s,.079)],.0042,.006,HEAD,RAW);C((s*.054,1.70,.0),(s*.047,1.668,.018),.009,.006,.010,HEAD,BONE)
        T=[V(0,1.668,.040),V(.002,1.648,.066),V(.004,1.618,.080),V(.007,1.585,.084),V(.010,1.556,.080)]
        for i,(a,b) in enumerate(zip(T,T[1:])):C(a,b,.0155-.0018*i,.0145-.0022*i,.006,HEAD,RAW,flat=(0,.3,1),sq=.6)
        E((0,1.640,.028),(.036,.030,.030),.016,TOR,RAW);E((0,1.655,.050),(.018,.016,.024),.004,HEAD,MOUTH,cut=True,deep=.006)
        for i in range(7):a=-1.2+.4*i;C((.030*np.sin(a),1.682,.050+.026*np.cos(a)),(.031*np.sin(a),1.655-r.uniform(0,.02),.050+.030*np.cos(a)),.0034,.0012,.003,HEAD,RAW)
    if kind=='suit':# the skull broken open over the left eye
        at=V(.040,1.862,.012)
        E(at,(.050,.040,.056),.004,0,RAW,cut=True,rot=(0,0,-34),deep=.007)
        for i in range(26):
            a=r.uniform(0,6.28);q=r.uniform(0,1)**.5;p=at+V(.034*np.cos(a)*q-.012,-.010-.010*np.cos(a)*q,.040*np.sin(a)*q);C(p,p+V(r.uniform(-.014,.014),r.uniform(-.002,.006),r.uniform(-.014,.014)),.0085,.0075,.003,HEAD,GUT)
        for i in range(11):
            a=(i+U(r))/11*6.283;M=V(np.cos(a)*.047,0,np.sin(a)*.053);sn,cs=np.sin(np.radians(-34)),np.cos(np.radians(-34));p=at+V(M[0]*cs,M[0]*sn,M[2])+V(-.004,-.004,0);t=V(-np.sin(a),0,np.cos(a))*r.uniform(.006,.013);w=V(np.cos(a)*r.uniform(-.004,.010),r.uniform(-.002,.010),np.sin(a)*.004);C(p-t,p+t*.6+w,.0050,.0034,.002,HEAD,BONE,flat=(np.cos(a),0,np.sin(a)),sq=.55)
        rope(c,[V(.052,1.845,.066),V(.060,1.815,.070),V(.063,1.785,.066)],.0048,.004,HEAD,RAW)
    if kind=='lass':# cheek bitten through on the right, that eye gone
        E((-.050,1.672,.052),(.030,.027,.034),.003,0,RAW,cut=True,rot=(0,30,0),deep=.008);E((-.034,1.671,.050),(.020,.018,.030),.004,HEAD,MOUTH)
        for i in range(6):z=.040+.0088*i;x=-.036+.0012*i*i*.5;C((x,1.686,z),(x-.0012,1.6725,z),.0040,.0030,.0008,HEAD,BONE);C((x,1.654,z),(x-.0012,1.6675,z),.0038,.0030,.0008,JAW,BONE)
        E((-.0325,1.7475,.088),(.0165,.0140,.019),.002,0,MOUTH,cut=True,deep=.004);E((-.0325,1.7475,.0785),(.0128,.0128,.0128),.0,HEAD,MOUTH)
        for i in range(4):C((-.030-.012*i,1.700-.002*i,.086-.013*i),(-.032-.012*i,1.688-r.uniform(0,.012),.086-.013*i),.0036,.0014,.003,HEAD,RAW)
        for i in range(185):
            a=r.uniform(-2.45,2.45);t=r.uniform(.05,1.1);p=V(.073*np.sin(a)*np.cos(t),1.80+.085*np.sin(t),-.008-.093*np.cos(a)*np.cos(t));L=r.uniform(.14,.30);o=V(np.sin(a)*.026,0,-np.cos(a)*.022);q=p+o+V(0,-L*.45,0);w=q+V(r.uniform(-.014,.014),-L*.55,r.uniform(-.012,.014));rr=r.uniform(.0050,.0095);top=V(-.012,1.887,-.004)*.55+p*.45+V(0,.007,0)
            C(top,p+o*.4,.0060,rr,.005,HEAD,HAIR);C(p+o*.4,q,rr,rr*.85,.005,HEAD,HAIR);C(q,w,rr*.8,.0016,.004,HEAD,HAIR)
        for i in range(26):
            x=r.uniform(-.055,.05);z=.010+.060*(1-(x/.07)**2);p=V(x*.5,1.886-.10*x*x,z-.055);q=V(x,1.845-r.uniform(0,.03),.078-3.2*x*x);w=q+V(x*.35+r.uniform(-.008,.008),-r.uniform(.03,.13),.008-abs(x)*.25);C(p,q,.0050,.0042,.004,HEAD,HAIR);C(q,w,.0040,.0012,.003,HEAD,HAIR)
    if kind=='lad':# half the face has come away
        def f(P,X,Y,Z):return np.minimum(-X-.006,np.minimum(Y-1.688,Z+.012))+.020*(fbm(P,40,3,9)-.5)
        peel((-.12,1.66,-.05),(.02,1.90,.14),f,.0045,(BONE,RAW))
        for i in range(5):C((-.030-.008*i,1.742-.006*i,.090-.012*i),(-.034-.008*i,1.690-.004*i,.084-.012*i),.0042,.0036,.004,HEAD,RAW)
        for i in range(420):# cropped hair on the good side
            a=r.uniform(-3.1,.35);t=r.uniform(.25,1.45);p=V(-.071*np.sin(a)*np.cos(t),1.80+.084*np.sin(t),-.008-.091*np.cos(a)*np.cos(t))
            if p[2]>.045 and p[1]<1.862:continue
            if p[0]>-.012:C(p,p+V(0,.004,-.006),.0052,.0030,.003,HEAD,HAIR)
    if kind=='bobby':
        E((.052,1.700,.062),(.012,.020,.010),.004,0,RAW,cut=True,rot=(0,0,30),deep=.004)
        for i in range(3):C((.022+.012*i,1.722-.004*i,.099-.012*i),(.040+.012*i,1.672-.004*i,.084-.012*i),.0020,.0020,.002,HEAD,None or RAW)
def guts(c,kind):# what hangs out, laid over the clothes
    C,E=c.cap,c.ell;r=np.random.default_rng(12);at=V(.02,1.105,.05) if kind=='suit' else V(-.045,1.13,.05)
    n=[(0,.36),(1,.27),(2,.21)] if kind=='suit' else [(0,.25),(1,.16)]
    for j,L in n:
        P=[];x0=at[0]+(-.03+.03*j);w=r.uniform(0,6)
        for i in range(15):
            t=i/14;y=at[1]-.012*j-L*t+.045*np.sin(t*3.14)*(t<.15);x=x0+.030*np.sin(t*7+w)*(.4+t)+.008*np.sin(t*19);z=lay(c,x,max(y,.80),off=.012)[2] if y>.80 else P[-1][2]-.001
            P.append(V(x,y,max(z,at[2]+.045)))
        for i,(a,b) in enumerate(zip(P,P[1:])):R=.0145+.0032*np.sin(i*2.3+j)-.003*(i>11);C(a,b,R,R*.96,.004,TOR,GUT)
    for i in range(16):a=r.uniform(0,6.28);q=r.uniform(.2,1)**.5*.046;p=at+V(np.cos(a)*q,np.sin(a)*q*.9,.030+r.uniform(0,.012));C(p,p+V(r.uniform(-.03,.03),r.uniform(-.02,.02),.004),.0125,.0115,.003,TOR,GUT)
def wounds(c,kind):# before the clothes go on
    E,C=c.ell,c.cap;W=lambda p,r,k=.008,m=RAW,**q:E(p,r,k,0,m,cut=True,deep=.008,**q)
    if kind in('suit','lad'):
        x=.02 if kind=='suit' else -.045
        W((x,1.10,.060),(.078,.085,.070));E((x,1.10,.0),(.075,.085,.040),.01,TOR,RAW)
        for i in range(3):
            y=1.178+.026*i
            for s in(1,-1):C((x+s*.016,y-.004,.074),(x+s*.066,y-.016+.004*i,.054),.0066,.0060,.002,TOR,BONE)
    if kind=='driver':W((.095,1.475,.045),(.045,.040,.040));C((.055,1.505,.058),(.14,1.515,.045),.0085,.0080,.002,TOR,BONE);W((.33,1.455,0),(.040,.022,.026))
    if kind=='lass':W((.050,1.555,.030),(.034,.040,.034));W((-.52,1.33,.0),(.050,.018,.024),rot=(0,0,-28));C((-.48,1.345,-.012),(-.565,1.30,-.012),.0072,.0068,.002,AR,BONE)
    if kind=='bobby':W((.060,1.560,.030),(.030,.034,.030));W((-.30,1.47,0),(.036,.022,.024))
def stump(c,el,wr):# the lad: cut off below the elbow
    C,E=c.cap,c.ell;a=el;fx=(wr-el)/np.linalg.norm(wr-el);e=el+fx*.105
    C(a,e,.037,.032,.02,AR);E(e,(.031,.031,.031),.008,AR,RAW);r=np.random.default_rng(4)
    C(e-fx*.02+V(0,.008,-.006),e+fx*.062+V(0,.010,-.006),.0088,.0072,.002,AR,BONE);C(e-fx*.02+V(0,-.010,.007),e+fx*.030+V(0,-.012,.008),.0072,.0058,.002,AR,BONE)
    for i in range(11):t=i/11*6.283;o=V(0,np.cos(t),np.sin(t))*.027;q=e+o;w=q+fx*r.uniform(.01,.045)+V(0,-r.uniform(.004,.03),0);C(q-fx*.01,w,.0068,.0022,.005,AR,RAW)
def far(c):# true distance to the body, rounded off a little: the blended field stops short of what thick cloth needs
    m=c.d[::2,::2,::2]>0;h=c.h*2;e=(ndi.distance_transform_edt(m)-ndi.distance_transform_edt(~m)).astype(np.float32)*h
    e=ndi.gaussian_filter(e,.0125/h)
    for a in range(3):# back to full size, a straight line between neighbours
        n=c.n[a];o=np.empty(e.shape[:a]+(n,)+e.shape[a+1:],np.float32);A=np.moveaxis(o,a,0);B=np.moveaxis(e,a,0);A[::2]=B[:(n+1)//2];k=n//2;j=np.minimum(np.arange(k)+1,B.shape[0]-1);A[1::2]=(B[:k]+B[j])*.5;e=o
    return e
def dress(c,kind):
    E,C=c.ell,c.cap;bl=far(c);raw=c.d.copy();G0=c.g.copy();lad=kind=='lad';lass=kind=='lass'
    fold=lambda P,f,s,sy=.35:fbm(P*np.array([1,sy,1]),f,3,s)
    def shell(lo,hi,off,t,mask,mat,under=True):
        o=c.block(lo,hi,0)
        if o is None:return
        sl,X,Y,Z=o;P=np.stack(np.broadcast_arrays(X,Y,Z),-1);d0=bl[sl];O=off(P,X,Y,Z);M=mask(P,X,Y,Z);q=np.maximum(np.abs(d0-O)-t,M);g=G0[sl];g=np.where((g==0)|(g==HEAD)|(g==JAW),TOR,g);d=c.d[sl];w=q<d;c.g[sl]=np.where(w,g,c.g[sl]);c.m[sl]=np.where(w,mat,c.m[sl]);c.d[sl]=np.minimum(d,q)
        if under:un=(M<-.012)&(d0<O-t);c.d[sl]=np.where(un&(c.d[sl]>-.004)&(raw[sl]>-.012),np.minimum(c.d[sl],np.maximum(d0-O,-.004)),c.d[sl])
    rag=lambda P,f,s,t:-(t-fbm(P,f,3,s))*.09 # >0 in a hole
    wc={'suit':V(.02,1.10,.09),'lad':V(-.045,1.12,.09)}.get(kind)
    def tear(P,q,R=.082):
        if wc is None:return q
        e=np.linalg.norm((P-wc)*V(1,.85,.55),axis=-1);return np.maximum(q,R+.030*(fbm(P,34,3,6)-.5)-e)
    def neck(X,Y,Z,f=1.505,b=1.560,r=.060):return r-np.sqrt(X**2+(np.maximum(0,np.where(Z>-.03,f,b)-Y)*.8)**2)
    armlen=lambda P,X,l,s:np.abs(X)-(l+.035*(fbm(P,26,3,s)-.5)*2)
    # trousers to the shoe
    def m(P,X,Y,Z):
        lo=.108 if not lass else .125;q=np.maximum(Y-.992,lo+.020*(fbm(P*V(1,.4,1),26,3,3)-.5)*2-Y);return np.maximum(q,rag(P,15,8,.80 if not lad else .86))
    tight=.0065 if lass else .0125
    shell((-.36,.02,-.3),(.36,1.03,.32),lambda P,X,Y,Z:tight+.013*(fold(P,13,2)-.35)*(.5 if lass else 1)+.0065*np.abs(np.sin((Y+np.abs(X)*.6)*62+fbm(P,9,2,4)*7))*(ss(.62,.5,Y)*ss(.34,.44,Y)+ss(.24,.12,Y)),.0032,m,CLB)
    E((0,.985,-.018),(.139 if not lass else .124,.018,.104),.003,TOR,STRAP,p=2.4)
    # shirt
    if kind!='bobby':
        sl={'driver':.335,'suit':.20,'lass':.17,'lad':.350}[kind];bot={'driver':.90,'suit':.95,'lass':.955,'lad':.865}[kind]
        def m(P,X,Y,Z):
            q=np.maximum(np.maximum(armlen(P,X,sl,5),Y-1.610),bot+.030*(fbm(P,22,3,15)-.5)*2-Y);q=np.maximum(q,neck(X,Y,Z,1.49 if not lass else 1.44,1.56,.056 if not lass else .080));q=np.maximum(q,rag(P,14,21,.745));return tear(P,q)
        shell((-.46,.82,-.26),(.46,1.62,.24),lambda P,X,Y,Z:.0085+.013*(fold(P,14,6)-.4)+.0035*np.abs(np.sin(np.abs(X)*70+fbm(P,10,2,3)*6))*ss(.2,.28,np.abs(X))+.010*ss(.31,.35,np.abs(X))*(sl>.3),.0030,m,CLA)
        if kind in('driver','suit'):# collar and a tie pulled loose
            for s in(1,-1):
                rope(c,[V(s*.012,1.505,.052),V(s*.044,1.545,.020),V(s*.052,1.570,-.030),V(s*.026,1.585,-.070)],.0062,.004,TOR,CLA,flat=(0,.4,1),sq=.7);C((s*.016,1.507,.056),(s*.046,1.480,.060),.012,.006,.002,TOR,CLA,flat=(0,0,1),sq=.35)
            T=[lay(c,x,y,off=.005) for x,y in((.006,1.478),(.012,1.43),(.020,1.37),(.030,1.31),(.040,1.25),(.044,1.20))];E(T[0]+V(0,.006,.002),(.0135,.0150,.0095),.002,TOR,JKT if kind=='driver' else STRAP)
            for i,(a,b) in enumerate(zip(T,T[1:])):C(a,b,.0115+.0026*i,.0135+.0028*i,.001,TOR,JKT if kind=='driver' else STRAP,flat=(0,0,1),sq=.30)
    # what goes over it
    if kind=='driver':# a high-visibility waistcoat, hanging open
        def m(P,X,Y,Z):
            ax=np.abs(X);q=np.maximum(np.maximum(ax-(.172-.030*ss(1.40,1.50,Y)),Y-1.632),.915+.035*(fbm(P,22,3,35)-.5)*2-Y);q=np.maximum(q,neck(X,Y,Z,1.44,1.565,.070));q=np.maximum(q,np.where(Z>.0,(.058+.030*ss(1.2,1.5,Y)+.016*(fbm(P,14,2,8)-.5))-ax,-1));return np.maximum(q,rag(P,13,41,.775))
        shell((-.24,.86,-.28),(.24,1.66,.26),lambda P,X,Y,Z:.0205+.013*(fold(P,11,16)-.4),.0032,m,VIS)
    if kind=='suit':
        def m(P,X,Y,Z):
            ax=np.abs(X);q=np.maximum(np.maximum(armlen(P,X,.625,45),Y-1.635),.800+.022*(fbm(P,20,3,35)-.5)*2-Y);q=np.maximum(q,neck(X,Y,Z,1.46,1.565,.066));op=.020+.052*ss(1.12,1.47,Y)+.055*ss(1.12,.85,Y);q=np.maximum(q,np.where(Z>.0,op-ax,-1));q=np.maximum(q,rag(P,13,41,.80));return tear(P,q,.090)
        shell((-.70,.76,-.30),(.70,1.64,.28),lambda P,X,Y,Z:.0190+.012*(fold(P,11,16)-.4)+.0050*np.abs(np.sin(np.abs(X)*64+fbm(P,9,2,3)*6))*ss(.26,.34,np.abs(X))+.022*ss(.98,.82,Y)*(np.abs(X)<.26),.0036,m,JKT)
        for s in(1,-1):
            L=[lay(c,s*x,y,off=.004) for x,y in((.064,1.505),(.066,1.44),(.056,1.36),(.040,1.27),(.024,1.17))]
            for i,(a,b) in enumerate(zip(L,L[1:])):C(a,b,(.017,.025,.024,.017)[i],(.025,.024,.017,.008)[i],.001,TOR,JKT,flat=(0,0,1),sq=.24)
    if lass:# the puffer jacket: rolls of down
        def m(P,X,Y,Z):
            ax=np.abs(X);q=np.maximum(np.maximum(armlen(P,X,.635,45),Y-1.640),.925+.010*(fbm(P,20,3,35)-.5)*2-Y);q=np.maximum(q,neck(X,Y,Z,1.47,1.575,.060));q=np.maximum(q,np.where(Z>.0,.012+.060*ss(1.18,1.5,Y)-ax,-1));return np.maximum(q,rag(P,12,41,.80))
        def off(P,X,Y,Z):
            ax=np.abs(X);u=np.where(ax<.205,Y*1.0,ax*.95);w=np.abs(np.sin(u*np.pi/.062))**.55;return .0165+.0165*w+.008*(fbm(P,24,3,16)-.5)
        shell((-.72,.86,-.30),(.72,1.66,.28),off,.0040,m,JKT)
        for s in(1,-1):rope(c,[V(s*.030,1.485,.070),V(s*.066,1.545,.030),V(s*.070,1.590,-.030),V(s*.036,1.602,-.092),V(0,1.600,-.104)],.0180,.006,TOR,JKT)
    if lad:# collar band
        for s in(1,-1):rope(c,[V(0,1.495,.058),V(s*.036,1.520,.040),V(s*.055,1.555,-.02),V(s*.030,1.572,-.068),V(0,1.575,-.078)],.0052,.003,TOR,CLA)
    if kind=='bobby':
        def m(P,X,Y,Z):
            q=np.maximum(np.maximum(armlen(P,X,.625,45),Y-1.620),.93-Y);q=np.maximum(q,neck(X,Y,Z,1.50,1.56,.054));return np.maximum(q,rag(P,14,31,.80))
        shell((-.70,.88,-.26),(.70,1.62,.24),lambda P,X,Y,Z:.0110+.012*(fbm(P,15,3,6)-.4)+.0045*np.abs(np.sin(np.abs(X)*70+fbm(P,10,2,3)*6))*ss(.26,.34,np.abs(X)),.0034,m,JKT)
        def m(P,X,Y,Z):
            ax=np.abs(X);q=np.maximum(np.maximum(ax-(.176-.060*ss(1.36,1.50,Y)),Y-1.545),1.015-Y);return np.maximum(q,neck(X,Y,Z,1.45,1.53,.080))
        shell((-.24,.96,-.30),(.24,1.60,.30),lambda P,X,Y,Z:.0310+.0025*(fbm(P,18,2,16)-.4),.0075,m,ARM)
        for x,y,w,h in((-.090,1.13,.038,.045),(.085,1.13,.034,.040),(.088,1.36,.024,.040)):
            p=lay(c,x,y);E(p,(w,h,.020),.002,TOR,STRAP,p=4)
        p=lay(c,.092,1.405);C(p+V(0,0,.012),p+V(.012,.085,-.02),.0052,.0040,.002,TOR,STRAP)# radio aerial
        E((0,1.0,-.018),(.160,.026,.124),.002,TOR,STRAP,p=2.6)
        for a in(-1.3,-.8,.75,1.25,2.6,-2.7):E((.158*np.sin(a),.985,-.018+.124*np.cos(a)),(.026,.040,.024),.002,TOR,STRAP,p=3.4)
        for s in(1,-1):
            for i in range(3):p=lay(c,s*(.155+.013*i),1.60,.0)if 0 else V(s*(.125+.022*i),1.588-.010*i,-.035);E(p,(.012,.004,.032),.001,TOR,ARM,p=3)
        # the helmet every bobby wears
        o=c.block((-.16,1.79,-.18),(.16,2.03,.18),0)
        if o is not None:
            sl,X,Y,Z=o;t=np.clip((Y-1.812)/.170,0,1);k0=np.sqrt((X/.0985)**2+((Y-1.812)/.172)**2+((Z+.006)/.1165)**2);q=(k0-1)*.098;q=np.maximum(np.abs(q)-.0050,1.812-Y);d=c.d[sl];w=q<d;c.g[sl]=np.where(w,HEAD,c.g[sl]);c.m[sl]=np.where(w,HATM,c.m[sl]);c.d[sl]=np.minimum(d,q)
            E((0,1.8135,.0),(.118,.0060,.142),.002,HEAD,HATM);E((0,1.832,-.006),(.1035,.0085,.1215),.002,HEAD,STRAP,p=2.2);E((0,1.986,-.006),(.017,.012,.017),.003,HEAD,ARM)
            for i in range(8):a=i/8*6.283;p=V(.0,1.892,.103);C(p,p+V(np.sin(a)*.030,np.cos(a)*.034,-.004),.0075,.0022,.002,HEAD,ARM)
            E((0,1.892,.106),(.0150,.0165,.0070),.001,HEAD,ARM);[C((s*.093,1.812,.010),(s*.047,1.606,.066),.0036,.0036,.002,HEAD,STRAP,flat=(1,0,0),sq=.6) for s in(1,-1)]
    if kind=='driver':# a peaked cap, knocked sideways
        R=(-4,8,9);E((.003,1.870,-.012),(.1080,.0300,.1160),.003,HEAD,HATM,rot=R,p=2.6);E((.0,1.840,-.004),(.0860,.0230,.1010),.003,HEAD,HATM,rot=R,p=2.4);E((.010,1.823,.096),(.0640,.0075,.0480),.002,HEAD,STRAP,rot=(20,8,9));E((.012,1.850,.101),(.0140,.0140,.0070),.001,HEAD,ARM)
    if kind in('suit','lad'):guts(c,kind)
