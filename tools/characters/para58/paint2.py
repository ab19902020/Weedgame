# Cloth, webbing, plastic and leather, painted straight onto the sculpt. Colours are linear; the last thing returned says what takes the team's colour.
import numpy as np
from sdf import noise,fbm,ridge,ss
from body2 import *
C=lambda *a:np.array(a,float)
def mix(a,b,t):t=np.asarray(t)[:,None] if np.ndim(t)==1 else t;return a+(b-a)*t
def camo(p,s,f=1.):# four colours in soft-edged patches, the way the army prints them: pale ground, then brown, green, black
    q=p*C(1,.62,1)*f+np.stack([fbm(p,9,2,s+1),fbm(p,9,2,s+2),fbm(p,9,2,s+3)],1)*.05;t=lambda a,k,o:ss(a,a+.018,fbm(q,k,3,s+o));return t(.52,13,11),t(.53,15,17),t(.60,21,23)
def paint(kind,p,n,m,g,ao):
    p=p.copy();w=ss(1.615,1.665,p[:,1])[:,None];p0=C(0,1.68,-.01);p=p+((p-p0-C(0,-.012,0))/1.06+p0-p)*w# painted as if the head had not been enlarged
    N=len(p);lad=kind=='lad';a=fbm(p,14,4,1);b=fbm(p,42,3,2);c=fbm(p,150,2,3);d=fbm(p,420,2,4);one=lambda *q:np.tile(C(*q),(N,1));col=one(.2,.2,.2);rough=np.full(N,.9);msk=np.zeros(N)
    c1,c2,c3=camo(p,5)
    if lad:
        jac=one(.30,.30,.31)*(.92+.16*b)[:,None];tro=one(.060,.062,.068)*(.85+.3*b)[:,None];mask=one(.016,.016,.018);boot=one(.62,.62,.60)*(.85+.2*b)[:,None];web=one(.022,.022,.025);sole=one(.66,.66,.64)
    else:
        jac=mix(mix(mix(one(.37,.36,.31),C(.235,.21,.16),c1),C(.17,.19,.13),c2),C(.055,.055,.048),c3);tro=jac*.90;mask=one(.075,.078,.066)*(.8+.4*b)[:,None];boot=mix(one(.15,.098,.056),C(.085,.055,.032),ss(.4,.65,a));web=one(.185,.150,.098)*(.82+.36*b)[:,None];sole=one(.022,.021,.020)
    hard=one(.030,.032,.030) if lad else np.where(((g==HEAD)&(p[:,1]>1.765))[:,None],mix(mix(one(.33,.32,.27),C(.20,.18,.135),c1),C(.075,.078,.06),c3),one(.034,.036,.033))
    skin=mix(one(.47,.30,.215),C(.40,.215,.155),ss(.4,.7,b)*.7)
    eye=one(.60,.58,.54);o=np.where(p[:,0:1]>0,C(.0325,1.7475,.0800),C(-.0325,1.7475,.0800));q=p-o;q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9;an=np.degrees(np.arccos(np.clip(q@C(0,.02,1),-1,1)));eye=mix(eye,C(.17,.09,.045),ss(31,28,an));eye=mix(eye,C(.006,.006,.006),ss(13.5,11.5,an));eye=mix(eye,C(.03,.02,.015),ss(26,29,an)*ss(33,30,an)*.6)
    if lad:# the slit in the balaclava
        w=ss(.0,.004,.064-np.abs(p[:,0]))*ss(0,.004,.0245-np.abs(p[:,1]-1.7555))*(p[:,2]>.045)*(m==MASK);mask=mix(mask,skin,w);br=ss(.0,.003,.0045-np.abs(p[:,1]-(1.7755-.10*np.abs(np.abs(p[:,0])-.036))))*ss(.012,.016,np.abs(p[:,0]))*ss(.056,.050,np.abs(p[:,0]));mask=mix(mask,C(.035,.022,.014),br*w*.85);slit=w
    else:slit=np.zeros(N)
    R={SKIN:(skin,.55,0),JAC:(jac,.58 if lad else .93,1),TRO:(tro,.95,.30 if lad else .85),HARD:(hard,.62,0),WEB:(web,.92 if not lad else .55,0),BOOT:(boot,.55,0),SOLE:(sole,.85,0),GLOVE:(one(.028,.028,.029)*(.7+.6*b)[:,None] if lad else one(.10,.088,.062)*(.7+.6*b)[:,None],.8,0),LENS:(one(.030,.022,.014),.07,0),METAL:(one(.30,.30,.30),.34,0),MASK:(mask,.93,0),EYE:(eye,.06,0),PATCH:(one(.12,.12,.10),.9,0),MAG:(one(.030,.031,.032),.5,0)}
    for k,(x,r,t) in R.items():
        s=m==k;col[s]=x[s];rough[s]=r;msk[s]=t
    if not lad:msk=np.where((m==HARD)&(g==HEAD)&(p[:,1]>1.765)&(p[:,1]<1.93)&(np.abs(p[:,0])<.1125)&(p[:,2]<.118),.85,msk)
    rough=np.where((m==MASK)&(slit>.5),.5,rough)
    # goggles: a dark lens with the sky in it
    s=m==LENS;col[s]=mix(one(.012,.010,.009)[s],C(.10,.055,.02),ss(1.735,1.775,p[s,1])*.8)
    if not lad:# a flag on the arm, stitched in: white and red cross on blue, quietly coloured
        s=m==PATCH;u,v=(p[:,2]+.025)/.040,(p[:,1]-(1.535))/.034;u=np.clip(u,-1,1);w=np.maximum(ss(.36,.30,np.abs(u)),ss(.36,.30,np.abs(v)));r=np.maximum(ss(.20,.15,np.abs(u)),ss(.20,.15,np.abs(v)));f=mix(mix(one(.03,.045,.13),C(.42,.42,.40),w),C(.32,.02,.025),r);dg=np.abs(np.abs(u)-np.abs(v));f=mix(f,C(.36,.36,.36),ss(.16,.12,dg)*(1-w));f=mix(f,C(.28,.025,.03),ss(.06,.04,dg)*(1-w));col[s]=f[s]
    # sewn webbing: rows of loops across the carrier, stitches along the edges
    y=p[:,1];rows=np.abs(((y-1.02)/.0385)%1-.5);front=(m==WEB)&(g==TOR)&(y>1.02)&(np.abs(n[:,2])>.55);mol=front*ss(.20,.24,rows)*(not lad)
    col=mix(col,col*.80,mol*.8)
    if lad:# trainers: white with a coloured flash; stitched bag, gold-coloured zip pulls
        s=(m==SOLE)&(np.abs(n[:,1])<.5)&(y>.045)&(np.isin(g,(LL,LR)));col[s]=C(.55,.03,.03)*.6;st=(m==BOOT)&(ss(.45,.6,noise(p,34,2))>.5)&(p[:,2]>-.02);col[st]=col[st]*C(.36,.37,.40)
        s=(m==TRO)&(np.abs(np.abs(p[:,2]+.026)-.008)<.0032)&(np.abs(n[:,0])>.75)&(y<.9);col[s]=C(.42,.42,.42)
    # wear: edges rubbed pale, hollows dark, dust from the ground up
    cloth=np.isin(m,(JAC,TRO,WEB,MASK,GLOVE));edge=ss(.90,1.0,ao)*ss(.45,.7,b)
    col=mix(col,col*1.35+.012,edge*np.where(np.isin(m,(HARD,BOOT,WEB)),.55,.12)*(slit<.5))
    col*=(.90+.20*c)[:,None];col*=mix(one(.50,.48,.46),C(1,1,1),ss(.15,.95,ao))
    mud=ss(.42,.05,y)*ss(.35,.62,a+.25*ss(.30,.05,y))*np.isin(m,(BOOT,TRO,SOLE))*(.35 if lad else .85);col=mix(col,C(.17,.135,.095),mud*.75);rough=np.maximum(rough,mud*.9)
    col=mix(col,C(.15,.13,.10),ss(.55,.75,fbm(p,7,3,71))*cloth*.20*(slit<.5)*(0 if lad else 1))
    rough=np.clip(rough+(b-.5)*.18*(rough<.9),.05,1)
    MK=m
    def hf(q):# fine relief in metres
        cl=np.isin(MK,(JAC,TRO,MASK,GLOVE)) if len(q)==len(MK) else np.zeros(len(q),bool);wv=(np.sin((q[:,0]+q[:,1])*2100)*np.sin((q[:,2]-q[:,1])*2100))*.00012
        yy=q[:,1];rw=np.abs(((yy-1.02)/.0385)%1-.5);h=np.where(cl&(slit<.3 if len(q)==len(slit) else True),wv+(fbm(q,130,2,3)-.5)*.0014,(fbm(q,190,2,9)-.5)*.0005)
        h=h+front*(not lad)*(.0016*ss(.19,.25,rw)-.0008*ss(.93,1.,np.cos(q[:,0]*2*np.pi/.0385))*ss(.19,.25,rw))
        lt=(MK==BOOT);h=h+lt*(ridge(q,95,2,5)-.6)*.0009
        if lad:h=np.where((MK==JAC),(ridge(q,38,2,31)-.6)*.0011+(fbm(q,300,1,3)-.5)*.0002,h)
        return h
    return col,rough,hf,msk
