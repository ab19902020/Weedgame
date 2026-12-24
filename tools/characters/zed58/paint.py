# Skin, blood, bone and rags, painted straight onto the sculpt as a function of place. Colours are linear.
import numpy as np
from sdf import noise,fbm,ridge,ss
from body import *
C=lambda *a:np.array(a,float)
def mix(a,b,t):t=np.asarray(t)[:,None] if np.ndim(t)==1 else t;return a+(b-a)*t
TONE={'stray':((.50,.41,.32),(.30,.27,.235),(.42,.24,.22)),'patient':((.47,.43,.38),(.27,.27,.26),(.36,.24,.26)),'guard':((.42,.33,.25),(.25,.21,.17),(.38,.17,.14)),'bloater':((.50,.44,.29),(.29,.29,.17),(.44,.2,.17)),'flayed':((.30,.055,.035),(.17,.025,.02),(.42,.13,.09)),'driver':((.52,.41,.33),(.33,.27,.245),(.42,.21,.18)),'suit':((.47,.45,.38),(.27,.29,.26),(.38,.22,.22)),'lass':((.54,.45,.39),(.34,.30,.29),(.44,.24,.24)),'lad':((.43,.42,.34),(.25,.28,.23),(.40,.20,.17)),'bobby':((.36,.26,.19),(.21,.165,.135),(.34,.13,.10)),'boss':((.47,.35,.29),(.28,.2,.175),(.42,.13,.11))}
# where each of the city's dead bleeds most
CW={'driver':((.095,1.475,.045),(.33,1.455,0),(0,1.60,.07)),'suit':((.02,1.10,.09),(.055,1.82,.05)),'lass':((.05,1.555,.03),(-.52,1.33,0),(-.05,1.65,.06)),'lad':((-.045,1.12,.09),(-.50,1.31,-.03),(-.04,1.70,.07)),'bobby':((.06,1.56,.03),(-.30,1.47,0))}
def word(t,p,x0,y0,w,h,inv=False):# lettering pressed on cloth: how much ink there is at each point
    from PIL import Image,ImageDraw,ImageFont
    import glob
    f=[x for x in glob.glob('/usr/share/fonts/**/*Bold.ttf',recursive=True) if 'Sans' in x] or glob.glob('/usr/share/fonts/**/*.ttf',recursive=True);F=ImageFont.truetype(f[0],120);i=Image.new('L',(900,200));d=ImageDraw.Draw(i);b=d.textbbox((0,0),t,font=F);d.text((10-b[0],10-b[1]),t,font=F,fill=255);i=np.asarray(i.crop((0,0,b[2]-b[0]+20,b[3]-b[1]+20)),float)/255
    u=(p[:,0]-x0)/w+.5;v=(y0-p[:,1])/h+.5;u=1-u if inv else u;ok=(u>0)&(u<1)&(v>0)&(v<1);r=np.zeros(len(p));r[ok]=i[(v[ok]*(i.shape[0]-1)).astype(int),(u[ok]*(i.shape[1]-1)).astype(int)];return r
def citycloth(kind,p,n,a,b,c):
    N=len(p);T=lambda *x:np.tile(C(*x),(N,1));cr=(.72+.55*c)[:,None];x,y,z=p.T
    if kind=='driver':top=T(.36,.43,.52);top=mix(top,C(.22,.27,.33),ss(.4,.7,a));tro=T(.028,.032,.045)
    elif kind=='suit':top=mix(T(.50,.50,.49),C(.27,.27,.25),ss(.4,.7,a));tro=T(.050,.052,.060)
    elif kind=='lass':top=mix(T(.055,.05,.055),C(.03,.028,.03),ss(.4,.7,a));tro=mix(T(.085,.12,.20),C(.17,.21,.29),ss(.35,.65,b)*ss(.10,.14,np.abs(z+.02)+.1*a))
    elif kind=='lad':
        top=T(.50,.50,.50);st=ss(.4,.6,.5+.5*np.sin(x*150))*(np.abs(x)<.17);top=mix(top,C(.22,.22,.22),st*.75);top=mix(top,C(.30,.30,.30),ss(.4,.7,a)*.6)
        w=word('9',p,.0,1.30,.13,.17,True)*(z<-.02);top=mix(top,C(.75,.75,.72),w);w=word('PASTY BET',p,.0,1.30,.20,.030)*(z>.0);top=mix(top,C(.78,.78,.74),w);tro=T(.030,.030,.036);tro=mix(tro,C(.55,.55,.53),((np.abs(np.abs(x)-.205+.09*ss(.2,.95,y)*0)<.0)*1.))
        s=np.abs(z+.028);tro=mix(tro,C(.52,.52,.50),((np.abs(s-.012)<.0045)&(n[:,0]*np.sign(x)>.55))*.9)
    else:top=T(.02,.02,.025);tro=mix(T(.018,.018,.022),C(.034,.032,.030),ss(.4,.7,a))
    top=mix(top,C(.10,.08,.055),ss(.52,.72,b)*.5);tro=mix(tro,C(.11,.09,.06),ss(.40,.10,y)*ss(.35,.62,b)*.75);return top*cr,tro*cr
def cityextra(kind,p,n,a,b,c):
    N=len(p);T=lambda *x:np.tile(C(*x),(N,1));cr=(.72+.55*c)[:,None];x,y,z=p.T
    vis=mix(T(.62,.80,.04),C(.38,.42,.05),ss(.40,.72,a));vis=mix(vis,C(.12,.10,.05),ss(.52,.74,b)*.7);bd=((np.abs(y-1.085)<.024)|(np.abs(y-1.205)<.024)|((np.abs(np.abs(x)-.105)<.022)&(y>1.205)));vis=mix(vis,C(.55,.56,.55),bd*(.95-.5*ss(.45,.7,b)))
    w=word('NIGHT BUS',p,0,1.36,.21,.042,True)*(z<-.03);vis=mix(vis,C(.03,.03,.03),w)
    jk=T(*{'suit':(.060,.066,.085),'driver':(.05,.055,.10),'lass':(.50,.50,.50),'bobby':(.016,.017,.022)}.get(kind,(.1,.1,.1)));jk=mix(jk,jk[0]*.45,ss(.38,.70,a));jk=mix(jk,C(.10,.085,.065),ss(.58,.76,b)*(.55 if kind!='lass' else .35))
    hat=mix(T(.014,.016,.026),C(.035,.034,.036),ss(.4,.7,a));gut=mix(T(.44,.17,.13),C(.30,.07,.06),ss(.35,.65,b));gut=mix(gut,C(.52,.36,.25),ss(.60,.80,fbm(p,60,2,91))*.7);gut=mix(gut,C(.16,.02,.02),ss(.86,.96,ridge(p,48,2,92))*.9);gut*=(.7+.5*c)[:,None]
    arm=mix(T(.026,.027,.030),C(.055,.054,.052),ss(.45,.70,a)) if kind=='bobby' else mix(T(.55,.55,.53),C(.22,.20,.17),ss(.40,.70,a))
    if kind=='bobby':
        for s,q in((1,z>.0),(-1,z<-.05)):arm=mix(arm,C(.72,.73,.70),word('POLICE',p,0,1.335 if s>0 else 1.36,.19 if s>0 else .24,.040 if s>0 else .055,s<0)*q)
        k=((np.floor(x/.022)+np.floor(y/.022))%2)*(np.abs(y-1.262)<.022);arm=mix(arm,C(.70,.72,.70),k*.9);arm=np.where((y>1.79)[:,None],C(.52,.52,.50),arm)
    return[(VIS,vis*cr,.90),(JKT,jk*cr,.93 if kind!='lass' else .90),(HATM,hat*cr,.92),(GUT,gut,.13),(ARM,arm,.55)]
def drips(p,y0,y1,s,f=70):# runs of something wet downwards from y0 to about y1
    a=np.stack([p[:,0]*f,p[:,1]*2.6,p[:,2]*f],1);n=noise(a,1,s)*.65+noise(a*C(2.1,1.6,2.1),1,s+3)*.35;reach=y1+(y0-y1)*(1-n**1.5*1.3);return ss(reach-.01,reach+.02,p[:,1])*ss(y0+.02,y0-.004,p[:,1])*ss(.40,.52,n)
def paint(kind,p,n,m,g,ao):
    N=len(p);base,dark,red=[C(*x) for x in TONE[kind]];up=n[:,1]
    a=fbm(p,14,4,1);b=fbm(p,42,3,2);c=fbm(p,150,2,3)
    skin=mix(np.tile(base,(N,1)),dark,ss(.40,.68,a)*.85);skin=mix(skin,C(.33,.24,.27),ss(.56,.72,fbm(p,9,3,8))*.42);skin=mix(skin,red,ss(.55,.75,b)*.4)
    skin*=(.80+.42*c)[:,None]
    # veins: blue-black threads under the skin, thickest on arms, neck and temples
    wob=np.stack([fbm(p,24,2,11),fbm(p,24,2,12),fbm(p,24,2,13)],1);v=ridge(p+wob*.05,23,2,14);v2=ridge(p+wob*.03,52,2,15);vn=np.maximum(ss(.885,.965,v),.6*ss(.9,.97,v2));lim=np.where(np.isin(g,(AL,AR,HL,HR)),1.,np.where(np.isin(g,(HEAD,JAW)),.75,.5));vein=vn*lim*(kind!='flayed')
    skin=mix(skin,C(.17,.13,.20),vein*.62)
    h=np.isin(g,(HEAD,JAW))
    if kind!='boss':
        e=np.minimum(np.linalg.norm((p-C(.033,1.747,.088))*C(1,1.25,1),axis=1),np.linalg.norm((p-C(-.033,1.747,.088))*C(1,1.25,1),axis=1))
        skin=mix(skin,C(.20,.055,.05),h*ss(.032,.013,e)*.88);skin=mix(skin,C(.09,.05,.06),h*ss(.04,.024,e)*.3)
        mo=np.linalg.norm((p-C(0,1.655,.09))*C(1,.85,.8),axis=1);skin=mix(skin,C(.24,.05,.04),h*ss(.052,.028,mo)*.7*ss(.3,.6,b+.15))
    # knuckles, elbows, knees, feet: raw and dirty
    hand=np.isin(g,(HL,HR));foot=np.isin(g,(LL,LR))&(p[:,1]<.2);skin=mix(skin,C(.30,.12,.10),hand*ss(.45,.7,b)*.6);skin=mix(skin,C(.06,.05,.04),hand*ss(.80,.89,np.abs(p[:,0]))*.6);skin=mix(skin,C(.055,.045,.035),foot*ss(.22,.03,p[:,1])*ss(.2,.55,a+.1)*.92)
    if kind=='flayed':
        f=np.sin((p@C(140,60,90))+fbm(p,20,2,5)*9);skin=mix(skin,C(.50,.30,.22),ss(.75,.98,f)*.55);skin=mix(skin,C(.55,.47,.33),ss(.66,.74,fbm(p,16,3,33))*.8)
    if kind=='bloater':
        d=np.linalg.norm(p-C(0,1.14,.055),axis=1);bl=ss(.36,.2,d)*(g==TOR);skin=mix(skin,C(.46,.30,.12),bl*.5);skin=mix(skin,C(.30,.03,.05),bl*ss(.9,.97,ridge(p+wob*.06,11,2,41))*.85);skin=mix(skin,C(.40,.42,.10),bl*ss(.6,.75,b)*.5)
    rough=np.full(N,.52)-.12*ss(.5,.8,c)
    raw=mix(np.tile(C(.27,.022,.016),(N,1)),C(.09,.008,.008),ss(.35,.7,b));raw=mix(raw,C(.48,.20,.12),ss(.62,.78,fbm(p,95,2,9))*.6)
    bone=mix(np.tile(C(.50,.40,.22),(N,1)),C(.23,.13,.05),ss(.35,.75,fbm(p,120,2,4)));
    if kind!='boss':bone=mix(bone,C(.13,.03,.015),np.where(p[:,1]>1.655,ss(1.674,1.684,p[:,1]),ss(1.643,1.634,p[:,1]))*.85*h)
    mouth=mix(np.tile(C(.085,.006,.008),(N,1)),C(.012,.001,.002),ss(.095,.055,p[:,2])*h);tg=(g==JAW)&(m==MOUTH);mouth=mix(mouth,C(.17,.035,.04),tg*.8)
    vest=mix(np.tile(C(.40,.37,.30),(N,1)),C(.21,.18,.12),ss(.38,.7,a));vest=mix(vest,C(.09,.075,.055),ss(.45,.68,b)*.55);vest=mix(vest,C(.07,.055,.04),ss(1.10,.95,p[:,1])*.6)
    if kind=='guard':vest=mix(np.tile(C(.13,.115,.075),(N,1)),C(.065,.058,.042),ss(.35,.7,a));vest*=(.7+.6*b)[:,None]
    if kind=='patient':vest=mix(np.tile(C(.38,.40,.38),(N,1)),C(.20,.205,.17),ss(.4,.7,a));vest=mix(vest,C(.24,.30,.33),(np.sin(np.arctan2(p[:,0],p[:,2]+.02)*46)>.86)*.45);vest=mix(vest,C(.09,.075,.05),ss(.80,.50,p[:,1])*ss(.3,.6,b)*.85)
    tro=mix(np.tile({'stray':C(.085,.075,.06),'guard':C(.10,.09,.06),'bloater':C(.09,.08,.075),'flayed':C(.06,.055,.05),'boss':C(.075,.07,.07)}.get(kind,C(.08,.08,.08)),(N,1)),C(.035,.03,.024),ss(.35,.7,a));tro=mix(tro,C(.13,.105,.07),ss(.42,.12,p[:,1])*ss(.4,.65,b)*.7);tro*=(.65+.7*c)[:,None]
    if kind in CITY:vest,tro=citycloth(kind,p,n,a,b,c)
    arm=mix(np.tile(C(.26,.235,.155),(N,1)),C(.10,.10,.085),ss(.45,.62,b));arm=mix(arm,C(.13,.055,.025),ss(.56,.72,fbm(p,33,3,20))*.8)
    strap=mix(np.tile(C(.085,.05,.028) if kind=='boss' else C(.42,.41,.38) if kind=='lass' else C(.03,.03,.034) if kind in CITY else C(.045,.038,.03),(N,1)),C(.025,.017,.012),ss(.35,.7,a));strap*=(.6+.8*b)[:,None]
    hair=np.tile(C(.022,.018,.015),(N,1))*(.5+1.3*fbm(p*C(1,.1,1),230,2,2))[:,None];nail=mix(np.tile(C(.17,.13,.07),(N,1)),C(.03,.02,.015),ss(.4,.7,b))
    # eyes: clouded over, a pinprick left of the pupil, blood in the white
    ey=np.tile(C(.46,.43,.35),(N,1));o=np.where(p[:,0:1]>0,C(.0325,1.7475,.0785),C(-.0325,1.7475,.0785));d=p-o;d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9;an=np.degrees(np.arccos(np.clip(d@C(0,.02,1),-1,1)));ey=mix(ey,C(.30,.03,.02),ss(20,46,an)*(.35+.65*ss(.5,.8,ridge(p,160,2,3))));ey=mix(ey,C(.36,.40,.36),ss(27,24,an));ey=mix(ey,C(.17,.19,.17),ss(27,25,an)*ss(21,24,an));ey=mix(ey,C(.02,.02,.02),ss(7.5,5.5,an)*.92)
    if kind=='guard':gl=(p[:,1]>1.8)|(p[:,1]<1.6);ey=np.where(gl[:,None],np.where((p[:,1]>1.8)[:,None],C(.62,.55,.38),C(.02,.022,.02)),ey)
    col=np.zeros((N,3))
    for k,x,r in((SKIN,skin,rough),(RAW,raw,.2),(CLA,vest,.93),(CLB,tro,.95),(BONE,bone,.33),(HAIR,hair,.42),(NAIL,nail,.45),(ARM,arm,.5),(MOUTH,mouth,.14),(STRAP,strap,.6),(EYE,ey,.08))+(tuple(cityextra(kind,p,n,a,b,c)) if kind in CITY else()):
        s=m==k;col[s]=x[s];rough[s]=r[s] if np.ndim(r) else r
    # blood: down the chin and chest, over the hands, out of every wound
    CL=(CLA,CLB,STRAP,VIS,JKT,HATM);cloth=np.isin(m,CL);B=np.zeros(N)
    if kind!='boss':
        fr=ss(-.02,.04,p[:,2])*ss(.115,.05,np.abs(p[:,0]));k={'stray':1,'patient':.95,'guard':.8,'bloater':.8,'flayed':.4}.get(kind,1.)
        B=np.maximum(B,k*fr*drips(p,1.652,1.25,21)*(p[:,1]>1.0));B=np.maximum(B,k*ss(.62,.40,b)*ss(.055,.03,np.linalg.norm((p-C(0,1.635,.09))*C(1,.7,.7),axis=1))*.95)
        B=np.maximum(B,k*cloth*ss(.44,.60,a+.24*ss(.20,.05,np.linalg.norm((p-C(.02,1.36,.08))*C(1,.7,.6),axis=1))-.02)*fr)
    ha=np.where(np.isin(g,(AL,AR,HL,HR)),np.abs(p[:,0]),0);B=np.maximum(B,ss(.50,.66,ha*.55+b*.42+a*.2)*{'patient':.55,'bloater':.4}.get(kind,.9))
    for w in ((.118,1.245,.045),(-.05,1.545,.02),(.30,1.47,0),(-.55,1.31,0)) if kind in('stray','patient','flayed') else ((.16,1.42,.06),(-.12,1.2,.13),(-.3,1.46,0),(0,1.72,.03)) if kind=='boss' else CW.get(kind,()):
        d=np.linalg.norm(p-C(*w),axis=1);B=np.maximum(B,ss(.075,.03,d+.05*(b-.5)));B=np.maximum(B,drips(p,w[1],w[1]-.28,int(abs(w[0])*100))*ss(.07,.03,np.hypot(p[:,0]-w[0],p[:,2]-w[2]))*.95)
    if kind=='boss':B=np.maximum(B,(m==STRAP)*ss(.42,.6,a+.12*ss(.7,1.2,p[:,1])));B=np.maximum(B,ss(.5,.66,fbm(p,11,3,51))*.6);B=np.maximum(B,h*.55*ss(.35,.6,b))
    B=np.where(np.isin(m,(EYE,MOUTH,RAW,GUT)),0,B);B=np.where(m==BONE,B*.45,B)
    old=ss(.4,.7,fbm(p,30,2,61));blood=mix(np.tile(C(.125,.008,.006),(N,1)),C(.05,.007,.005),old);blood=np.where(cloth[:,None],blood*.8+C(.02,.006,.004),blood)
    col=mix(col,blood,B*.93);rough=rough*(1-B)+B*np.where(cloth,.72,.2+.3*old)
    # grime in every hollow
    ao=np.where(np.isin(m,CL),.35+.65*ao,ao);d=ss(.75,.25,ao);col=mix(col,col*C(.42,.34,.30),d*(~np.isin(m,(EYE,)))*.9);col*=(.55+.45*ao)[:,None]
    rough=np.clip(rough+.12*d*(rough>.3),.06,1)
    def height(q):# metres
        c2=fbm(q,330,2,70);z=np.zeros(len(q));s=(m==SKIN)
        fh=h&(q[:,1]>1.765)&(q[:,2]>.0)
        sk=.00055*c2+.0007*fbm(q,95,2,71)+.0011*vein_h(q)
        if kind!='boss':sk=sk+fh*ss(.015,.055,q[:,2])*ss(1.86,1.81,q[:,1])*.00085*np.abs(np.sin(q[:,1]*330+3*fbm(q,30,2,72)+22*np.abs(q[:,0])))+(h&~fh)*ss(1.755,1.725,q[:,1])*.0008*np.abs(np.sin((q[:,1]-1.9*np.abs(q[:,0]))*300+5*fbm(q,34,2,73)))*ss(.02,.05,np.abs(q[:,0]))
        nk=(q[:,1]>1.53)&(q[:,1]<1.64)&~h;sk=sk+nk*.0011*np.abs(np.sin(q[:,1]*170+4*fbm(q,18,2,74)))
        li=np.isin(g,(AL,AR,LL,LR));sk=sk+li*.0007*np.abs(np.sin(fbm(q*C(.28,.28,1),52,2,75)*16))
        if kind=='flayed':sk=sk+.0022*np.abs(np.sin((q@C(140,60,90))*.5+fbm(q,20,2,5)*4.5))
        z=np.where(s,sk,z);z=np.where(m==RAW,.0032*fbm(q,120,3,76),z);z=np.where(m==MOUTH,.0016*fbm(q,190,2,77),z)
        z=np.where(m==CLA,.0020*fbm(q,58,3,78)+.00045*c2,z);z=np.where(m==CLB,.0026*fbm(q,46,3,79)+.0005*c2,z);z=np.where(m==HAIR,.0016*noise(q*C(1,.08,1),420,80),z);z=np.where(np.isin(m,(VIS,JKT)),.0018*fbm(q,58,3,78)+.0004*c2,z);z=np.where(m==HATM,.0005*c2,z);z=np.where(m==GUT,.0009*fbm(q,130,2,85),z)
        z=np.where(m==ARM,.0011*fbm(q,75,3,81)+.0012*ss(.56,.7,fbm(q,33,3,20)),z);z=np.where(m==STRAP,.0019*fbm(q,85,3,82),z);z=np.where(m==BONE,.0006*fbm(q,240,2,83),z);return z+B*(~cloth)*.0004*fbm(q,140,2,84)
    def vein_h(q):
        w=np.stack([fbm(q,24,2,11),fbm(q,24,2,12),fbm(q,24,2,13)],1);return ss(.86,.965,ridge(q+w*.05,23,2,14))*lim*(kind!='flayed')
    return col,rough,height
