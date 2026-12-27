# the four-legged animals
from core import *
def limbs(m,r,x,fr,hd,paw=None,hoof=None,k=.05,th=(1.75,.95),sh=(1.7,.8)):
    # fr/hd: joints (y,z) shoulder,elbow,carpus,pastern / hip,stifle,hock,pastern; r = half thickness of the forearm
    fx,hx=x;(a,b,c,d),(e,f,g,h)=fr,hd;v=lambda X,p:(X,p[0],p[1]);nv='f'
    m.ell((fx*.90,(a[0]*.55+b[0]*.45),(a[1]*.5+b[1]*.5)+r*.2),(r*sh[0],abs(a[0]-b[0])*.62,r*sh[0]*1.65),1,1,k*1.3,True,pitch=-math.atan2(a[1]-b[1],a[0]-b[0])*.8,tag='shoulder')
    m.seg(v(fx,(a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25)),v(fx,b),(r*sh[0]*.85,r*sh[0]*1.1),(r*1.15,r*1.5),1,1,k,True);m.ell(v(fx,(b[0]+r*.45,b[1]-r*.75)),(r*.7,r*.95,r*.85),1,1,k*.5,True)
    m.seg(v(fx,b),v(fx,c),(r*1.15,r*1.35),(r*.70,r*.78),1,2,k*.5,True);m.ell(v(fx,(c[0],c[1]+r*.10)),(r*.80,r*1.1,r*.86),1,2,k*.3,True);m.seg(v(fx,c),v(fx,d),(r*.62,r*.70),(r*.66,r*.76),1,3,k*.3,True)
    m.ell((hx*.93,(e[0]*.47+f[0]*.53),(e[1]*.5+f[1]*.5)-r*.2),(r*th[0],abs(e[0]-f[0])*.72,r*th[0]*1.62),3,1,k*1.7,True,pitch=math.atan2(f[1]-e[1],e[0]-f[0])*.55,tag='thigh')
    m.seg(v(hx,(e[0]*.8+f[0]*.2,e[1]*.8+f[1]*.2)),v(hx,f),(r*th[0]*.9,r*th[0]*1.5),(r*1.15,r*1.75),3,1,k,True);m.ell(v(hx,(f[0],f[1]+r*.35)),(r*.95,r*1.15,r*1.0),3,1,k*.6,True)
    m.seg(v(hx,f),v(hx,g),(r*1.10,r*1.75),(r*.52,r*.66),3,2,k*.5,True);m.ell(v(hx,(g[0]+r*.25,g[1]-r*.42)),(r*.56,r*.95,r*.60),3,2,k*.25,True);m.seg(v(hx,g),v(hx,h),(r*.60,r*.80),(r*.66,r*.78),3,3,k*.3,True)
    if hoof:
        w,hh,l,cl=hoof
        for X,p,P in((fx,d,1),(hx,h,3)):
            m.ell((X,p[0],p[1]),(r*.86,r*.95,r*.95),P,3,k*.3,True);y0,z0=p
            if cl:
                for s in(-1,1):m.seg((X+s*w*.42,y0*.86,z0+l*.18),(X+s*w*.52,hh*.62,z0+l*.62),(w*.44,l*.42),(w*.50,l*.60),P,4,k*.12,True,tag='hoof',cap=.62,flow=(0,-1,.3))
            else:m.seg((X,y0*.86,z0+l*.12),(X,hh*.62,z0+l*.55),(w*.74,l*.48),(w,l*.80),P,4,k*.15,True,tag='hoof',cap=.62,flow=(0,-1,.3))
    else:
        w,h2,l=paw
        for X,p,P in((fx,d,1),(hx,h,3)):
            m.ell((X,h2*1.02,p[1]+l*.22),(w*.90,h2*.98,l*.62),P,4,k*.25,True,tag='paw',flow=(0,-.3,1))
            for tx,tz in((-.60,.62),(-.21,.86),(.21,.86),(.60,.62)):m.ell((X+tx*w,h2*.72,p[1]+l*tz),(w*.265,h2*.70,l*.33),P,4,w*.10,True,tag='toe',flow=(0,-.3,1))
    m.J[1]=fr;m.J[3]=hd
def eye(m,p,r,out=.36,far=False,lid=.10,tilt=.0,rim=1.,fwd=.45,side=.25):
    # eyeball set into the skin, with an upper lid; lid = how much of it covers the eye
    s,n0=m.snap(p);n=unit(n0+np.array([side,0,fwd]));c=s-n0*r*(1-out);P,N,F,pu=ball(c,r,n,10,5,1.8);up=unit(np.array([0,1.,0])+np.array([0,0,tilt]));ax=unit(up-n*(up@n));e2=np.cross(ax,n);LP=[];LN=[];R=r*1.10
    for i in range(6):
        for j in range(9):
            th=math.pi*(.5+lid*.5)*(1-i/5)+(-.25)*(i/5);th=math.pi*(.62-.62*lid)+i/5*1.55;ph=(j/8-.5)*2.7;d=unit(n*math.cos(ph)*math.cos(math.pi/2-th) if False else n*(math.sin(1.0-(i/5)*1.5+(.42-lid)*0)*math.cos(ph))+e2*math.sin(ph)*.98+ax*(.30+(.42-lid)*1.1+(i/5)*1.2)*(1-.35*abs(j/8-.5)*2));LP.append(c+d*R*(1 if i else 1.03));LN.append(d)
    LF=[]
    for i in range(5):
        for j in range(8):a,b=i*9+j,i*9+j+1;LF+=[[a,b,a+9],[b,b+9,a+9]]
    LP=np.array(LP);LN=np.array(LN);LF=np.array(LF);fn=np.cross(LP[LF[:,1]]-LP[LF[:,0]],LP[LF[:,2]]-LP[LF[:,0]]);fl=(fn*LN[LF[:,0]]).sum(1)<0;LF[fl]=LF[fl][:,::-1];dk=np.repeat([rim,rim*.55,.1,0,0,0],9)
    for sx in(1,-1):
        f=lambda F:F if sx>0 else F[:,::-1]
        m.add(P*[sx,1,1],N*[sx,1,1],f(F),5,3,eye=1,pup=pu,far=far);C=np.zeros((54,4));C[:,2]=dk;m.lids=getattr(m,'lids',[]);m.lids.append(len(m.x));m.add(LP*[sx,1,1],LN*[sx,1,1],f(LF),5,3,C=C,hair=.15,far=False,ao=.85)
    m.eyes.append((s,r))
def line(m,pts,w,part=5,bone=3,C=(0,0,1,0),n=9,mir=True,lift=.0020):
    # a thin line on the skin (mouth, nose)
    pts=np.array(pts,float);t=np.linspace(0,len(pts)-1,n);P=[];N=[]
    for q in t:
        i=min(int(q),len(pts)-2);p,nn=m.snap(pts[i]+(pts[i+1]-pts[i])*(q-i));P.append(p);N.append(nn)
    P=np.array(P);N=np.array(N);T=unit(np.gradient(P,axis=0));S=unit(np.cross(N,T));k=np.interp(np.linspace(0,1,n),[0,.15,.75,1],[.7,1,1,.2])[:,None]*w/2;V=np.r_[P+S*k,P-S*k]+np.r_[N,N]*lift*m.size/.6;NN=np.r_[N,N];F=[]
    for i in range(n-1):F+=[[i,i+n,i+1],[i+1,i+n,i+n+1]]
    F=np.array(F);fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);fl=(fn*NN[F[:,0]]).sum(1)<0;F[fl]=F[fl][:,::-1]
    for sx in((1,-1) if mir else (1,)):m.add(V*[sx,1,1],NN*[sx,1,1],F if sx>0 else F[:,::-1],part,bone,C=C,hair=0,far=False)
def strands(m,roots,dirs,length,width,part,bones,C=(0,0,0,0),seed=1,droop=.6,curl=.15,far=False,hair=.35,seg=4,lenv=.3):
    # tapering locks of hair: manes and tails
    R=np.random.RandomState(seed);P=[];N=[];F=[];W=[];b=0;AO=[]
    for i,(r,d) in enumerate(zip(roots,dirs)):
        r=np.array(r,float);d=unit(np.array(d,float)+R.normal(0,.10,3));L=length(i) if callable(length) else length;L*=1+R.uniform(-lenv,lenv*.4);w=(width(i) if callable(width) else width)*R.uniform(.75,1.2);p=r.copy();v=d.copy();out=unit(np.array([d[0]*1.0+(1e-3),.15,0]) if abs(d[0])>.05 else np.array([R.uniform(-1,1),0,R.uniform(-1,1)*.4]));sd=unit(np.cross(v,out));bw=bones(i)
        for j in range(seg+1):
            t=j/seg;ww=w*(1-t**1.8*.92);P+=[p-sd*ww,p+sd*ww];N+=[unit(out-sd*.45),unit(out+sd*.45)];W+=[bw,bw];AO+=[.55+.45*t]*2;v=unit(v+np.array([0,-droop/seg,0])+R.normal(0,curl/seg,3));p=p+v*L/seg
        for j in range(seg):a=b+j*2;F+=[[a,a+1,a+2],[a+1,a+3,a+2]]
        b+=(seg+1)*2
    P=np.array(P);N=np.array(N);F=np.array(F);fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);fl=(fn*N[F[:,0]]).sum(1)<0;F[fl]=F[fl][:,::-1];m.add(P,N,F,part,0,C=C,hair=hair,flow=(0,-1,-.2),ao=np.array(AO),W=np.array(W),far=far)
def ear(m,base,mid,tip,side,w,cup=.6,th=.006,prof=None,inner=(0,0,.0,0),outer=(0,0,0,0),nt=8,ns=5,hair=.5,face=None,far=True):
    # base->mid->tip centre line, side = direction across, prof(t) = width along the ear
    C,T=bez(base,mid,tip);prof=prof or (lambda t:math.sin(math.pi*min(1,.24+t*.76))**.8);sd=np.array(side,float)
    S=lambda t:unit(sd-T(t)*(sd@T(t)));Nn=lambda t:np.cross(T(t),S(t))*1.
    if face is not None and Nn(.4)@np.array(face,float)<0:Nn=lambda t:-np.cross(T(t),S(t))
    P,N,F,t,s,inn=sheet(C,S,Nn,lambda t:w*max(prof(t),.04),lambda t:cup*(1-t*.55),th,nt,ns);n=len(P);fl=np.array([T(a) for a in t]);ao=np.where(inn>0,.30+.52*np.clip(t*1.2+np.abs(s)*.35,0,1),.92)
    inner=np.array(inner,float)*[1,.5,1,1];Ci=np.where(inn[:,None]>0,inner*(.45+.55*(1-t))[:,None],np.array(outer,float))
    for sx in(1,-1):m.add(P*[sx,1,1],N*[sx,1,1],F if sx>0 else F[:,::-1],5,3,C=Ci,hair=np.where(inn>0,.15,hair)*(1-.6*t),flow=fl[0]*[sx,1,1],ao=ao,far=far)
def nose_line(c,m,z,y,w):return 0
def bands(x,*p):
    o=0
    for a,b in p:o=np.maximum(o,st(a-.5*b,a,x)*(1-st(a,a+.5*b,x)))
    return o
def tailj(m,t,b,pre=False):
    # joints of a tail: where each bone starts, and the tip
    pts=[a[:2] for a in t];f=lambda k:next((i for i,x in enumerate(b) if x==k),None);J=[]
    for k in(1,2,3,4):i=f(k);J.append(tuple(pts[-1] if i is None else pts[max(0,i-(1 if pre else 0))]))
    m.J[6]=J
def dog(name,H=.57,len_=1.,chest=(.185,.25),waist=(.145,.165),rump=(.155,.18),tuck=.0,r=.047,leg=1.,neck=((.80,.42),(1.09,.67)),nr=((.135,.19),(.105,.115)),hs=1.,skull=(.105,.095,.125),muz=(.20,.066,.060),mdrop=.028,stop=.0,jowl=1.,ears='drop',ew=1.,tail='otter',paws=1.,hair=.010,wide=1.,bk=0.,eh=1.):
    # everything in withers heights, then scaled to metres
    m=Model(name);m.k=.075;m.size=1.;L=len_;zf,zh=.42*L,-.42*L;lg=leg;dy=(lg-1)*.5;cy=.72+dy;Y=lambda y:y+dy
    m.chain([(0,Y(.755),zh-.10,rump[0]*.80,rump[1]*.82),(0,Y(.752+bk*.3),zh+.06,rump[0],rump[1]),(0,Y(.752+tuck*.5+bk),-.08*L,waist[0],waist[1]),(0,Y(.728+tuck*.15+bk*.5),.17*L,chest[0]*.97,chest[1]*.95),(0,Y(.722),.36*L,chest[0],chest[1]),(0,Y(.765),.49*L,chest[0]*.70,chest[1]*.72)],0,0,.08)
    m.ell((0,Y(.915),.36*L),(.075,.06,.16),0,0,.09);m.ell((0,Y(.60),.50*L),(.085,.12,.07),0,0,.08)
    nb,nt=(Y(neck[0][0]),neck[0][1]*L+(0 if L<=1 else 0)),(Y(neck[1][0]),neck[1][1]-.42+.42*L);n2=((nb[0]*.45+nt[0]*.55),(nb[1]*.5+nt[1]*.5));q0,q1=nr
    m.chain([(0,nb[0]-.02,nb[1]-.03,q0[0],q0[1]),(0,n2[0],n2[1],(q0[0]+q1[0])/2,(q0[1]+q1[1])/2),(0,nt[0],nt[1],q1[0],q1[1])],5,(1,2),.09,tag='neck')
    hy,hz=nt[0]+.035,nt[1]+.055;s=hs;sk=np.array(skull)*s;ml,mw,mh=muz;ml*=s;mw*=s;mh*=s;zs=hz+sk[2]*.62;ze=zs+ml;ym=hy-.030*s-stop*s
    m.ell((0,hy,hz),tuple(sk),5,3,.05,tag='skull');m.ell((sk[0]*.52,hy-.035*s,hz+.01),(sk[0]*.58,sk[1]*.72,sk[2]*.68),5,3,.05,True,tag='cheek')
    m.seg((0,ym,zs),(0,ym-mdrop*s,ze),(mw*1.08,mh*1.05),(mw*.86,mh*.84),5,3,.045,tag='muz');m.seg((0,ym-mh*.85,zs-.02),(0,ym-mdrop*s-mh*.72,ze-.035*s),(mw*.78,mh*.55),(mw*.58,mh*.42),5,4,.022,tag='jaw')
    m.ell((mw*.45,ym-mdrop*s*.8-mh*.38,ze-.05*s),(mw*.52,mh*.62*jowl,.062*s),5,3,.022,True,tag='lip');m.ell((sk[0]*.46,hy+sk[1]*.42,hz+sk[2]*.60),(.030*s,.020*s,.034*s),5,3,.03,True,tag='brow')
    m.ell((0,ym-mdrop*s+mh*.42,ze+mw*.62),(mw*.50,mh*.40,mw*.36),5,3,.008,tag='nose');m.ell((mw*.22,ym-mdrop*s+mh*.40,ze+mw*.97),(mw*.12,mh*.11,mw*.16),5,3,.006,True,cut=True)
    ep=(sk[0]*.62,hy+sk[1]*.16,hz+sk[2]*.80);m.ell(ep,(.021*s,.017*s,.022*s),5,3,.014,True,cut=True)
    x=(chest[0]*.70*wide,rump[0]*.80*wide);limbs(m,r,x,[(Y(.82),zf-.06),(Y(.50) if lg>=1 else .5*lg,zf-.15),(.245*lg,zf-.105),(.075,zf-.085)],[(Y(.775),zh),(.50*lg,zh+.15),(.265*lg,zh-.155),(.070,zh-.095)],paw=(.052*paws,.042*paws,.085*paws),k=.075)
    tb=(Y(.845),zh-.155);tl={'otter':[(0,0,.060,.062),(-.03,-.17,.052,.056),(-.13,-.36,.040,.044),(-.26,-.52,.018,.02)],'thin':[(0,0,.040,.042),(-.08,-.16,.028,.03),(-.22,-.31,.019,.02),(-.33,-.47,.008,.009)],'up':[(0,.02,.040,.042),(.10,-.05,.032,.034),(.20,-.07,.024,.026),(.27,-.05,.012,.013)],
        'bush':[(0,0,.055,.06),(-.12,-.13,.070,.075),(-.32,-.23,.075,.08),(-.52,-.24,.028,.03)],'curl':[(0,.02,.045,.05),(.09,-.03,.055,.06),(.15,.06,.055,.06),(.10,.13,.02,.02)],'stub':[(0,.0,.045,.05),(.03,-.05,.035,.04),(.05,-.09,.025,.03),(.06,-.11,.012,.012)]}[tail]
    tp=[(0,tb[0]+a,tb[1]+b,c,d) for a,b,c,d in tl];m.chain([(0,tb[0]-.02,tb[1]+.09,tl[0][2],tl[0][3])]+tp,6,(1,1,2,3),.05,tag='tail');m.J[6]=[tp[0][1:3],tp[1][1:3],tp[2][1:3],tp[3][1:3]];m.J[5]=[nb,n2,nt,(ym-mh*.5,zs-.03*s)]
    m.head=(0,hy-.02,hz+.10*s,.20*s);m.nose=(ym-mdrop*s-mh*.6,ze+.02);m.hair=hair;m.eyep=(ep,.0165*s);m.mo=(ym,mdrop*s,mw,mh,zs,ze);m.earp=(hy,hz,sk,s,ears,ew);m.eh=eh*.84;return m
def finish_dog(m,ink=1):
    # ears and eyes need the finished skin, so after scaling
    f=m.sc;(p,r)=m.eyep;hy,hz,sk,s,kind,w=m.earp;eye(m,np.array(p)*f,r*f*1.12,.36,lid=m.lid if hasattr(m,'lid') else .12);ym,md,mw,mh,zs,ze=m.mo;yl=lambda t:ym-md*t-mh*(.30+.18*math.sin(math.pi*min(1,t)))-(.10*mh if t<.2 else 0);line(m,[np.array(q)*f for q in((0,ym-md-mh*.18,ze+mw*1.1),(mw*.45,yl(.95)-mh*.10,ze+mw*.45),(mw*.95,yl(.7),zs+(ze-zs)*.62),(mw*1.05,yl(.3)-mh*.02,zs+(ze-zs)*.30),(mw*1.12,yl(.1)+mh*.05,zs+(ze-zs)*.06))],.0050*sk[2]/.125*f);line(m,[np.array(q)*f for q in((0,ym-md+mh*.14,ze+mw*1.05),(0,ym-md-mh*.20,ze+mw*1.0))],.0045*f*sk[2]/.125,n=4,mir=False);v=lambda *a:np.array(a)*f;a,b,c=sk;e=lambda *q,**k:ear(m,*q,**k)
    if kind=='drop':e(v(a*.70,hy+b*.66,hz-c*.12),v(a*1.38,hy+b*.62,hz-c*.10),v(a*1.22,hy-b*1.12,hz+c*.22),(.10,.15,1),.062*s*f*w,.20,.010*f,lambda t:.62+.55*math.sin(math.pi*min(1,t*.95+.05))-.50*t**5,(0,.75,0,0),face=(-1,0,0),hair=.7)
    if kind=='long':e(v(a*.80,hy+b*.42,hz-c*.10),v(a*1.45,hy+b*.10,hz-c*.12),v(a*1.20,hy-b*1.9,hz+c*.16),(.05,.1,1),.070*s*f*w,.18,.010*f,lambda t:.55+.62*math.sin(math.pi*min(1,t*.8+.12))-.45*t**6,(0,.75,0,0),face=(-1,0,0),hair=.8)
    if kind=='erect':e(v(a*.56,hy+b*.62,hz-c*.10),v(a*(.56+.24*m.eh),hy+b*(.62+.83*m.eh),hz-c*.10),v(a*(.60+.14*m.eh),hy+b*(.62+1.93*m.eh),hz-c*.02),(1,-.15,-.35),.058*s*f*w,.75,.008*f,lambda t:(1-t**1.7)*.98+.03,(0,.7,0,0),face=(.25,.1,1),hair=.6)
    if kind=='fold':
        e(v(a*.62,hy+b*.66,hz-c*.08),v(a*.92,hy+b*1.62,hz-c*.02),v(a*1.02,hy+b*.74,hz+c*.52),(1,-.2,-.35),.048*s*f*w,.30,.009*f,lambda t:(1-t**2.2)*.95+.05,(0,.75,0,0),face=(-.2,-.2,-1),hair=.6)
    if kind=='rose':e(v(a*.74,hy+b*.56,hz-c*.22),v(a*1.25,hy+b*.98,hz-c*.40),v(a*1.42,hy+b*.42,hz-c*.62),(0,.55,.9),.036*s*f*w,.35,.009*f,lambda t:(1-t**2)*.95+.05,(0,.75,0,0),face=(.2,-.3,1),hair=.5)
    return m
def dogpaint(kind,c):
    P,N,m=c['P'],c['N'],c['m'];f=m.sc;H=1.;q=P/f;x,y,z=np.abs(q[:,0]),q[:,1],q[:,2];n=len(P);C=np.zeros((n,4));hr=np.ones(n);w=(noise(q,14,3)-.5)*.05;jz=m.J[5][2][1]/f;head=c['part']==5;leg=np.isin(c['part'],(1,2,3,4))
    nose=st(.010*f,.002*f,c['tag']('nose'));er=min(np.linalg.norm(np.abs(P)*[1,1,1]-m.eyes[0][0],axis=1),key=lambda v:0) if False else np.linalg.norm(np.c_[np.abs(P[:,0]),P[:,1:]]-m.eyes[0][0],axis=1)/m.eyes[0][1]
    hw=c['W'][:,2]+c['W'][:,3];mz=np.clip((q[:,2]-(m.head[2]/f))/(.2*m.earp[3]),-1,2);under=st(.15,-.55,N[:,1]);lip=st(.006*f,.0,np.abs(c['tag']('jaw')-c['tag']('lip')))*st(.02*f,.0,c['tag']('lip'))*head*(mz>.2)
    dark=np.maximum(nose,np.maximum(st(1.62,1.15,er)*.9,lip*.0));toe=st(.02*f,.0,c['tag']('toe'))
    if kind=='plain':C[:,0]=np.clip(under*.65*(~head)+st(.30,.05,y+w)*.25+st(.55,.9,mz+w*3)*.25*head,0,1);hr=1-.6*leg*st(.5,.2,y)-.55*hw
    if kind=='collie':
        blaze=st(.030,.012,x+w*.4)*head*hw;C[:,0]=np.clip(np.maximum.reduce([blaze,st(.25,.75,mz+w*3)*head*hw,st(.10,-.10,z-(m.J[5][0][1]/f+.02)+(.92-y)*.30+w)*st(-.16,-.02,z-(m.J[5][0][1]/f+.02)+(.92-y)*.30+w)*(~leg),under*st(.55,.40,y+w)*(~head),st(.36,.24,y+w)*leg,(c['part']==6)*st(.35,.5,c['W'][:,2]+c['W'][:,3])]),0,1);hr=1-.75*leg*st(.42,.25,y)-.72*hw;hr=np.maximum(hr*.75,st(.0,.25,(~head)*(z>.15)*(y<.85)*1.)*.95*(1-leg)+(c['part']==6)*1.)
    if kind=='shep':
        sad=st(.60,.74,y+w*1.5+x*.12)*(~head)*(c['part']!=5)*1.;sad=np.maximum(sad,(c['part']==5)*(1-hw)*st(.0,.6,N[:,1]+.35+w*4));msk=np.maximum(st(.15,.55,mz+w*3)*hw,0);C[:,3]=np.clip(np.maximum.reduce([sad*.97,msk,(c['part']==6)*st(.4,.0,-N[:,1])*.8,head*hw*st(.4,.9,N[:,1]+w*3)*.7]),0,1);C[:,0]=np.clip(under*.55*(1-C[:,3]),0,1);hr=.75-.45*leg*st(.42,.25,y)-.45*hw+.3*(c['part']==6)
    if kind=='jack':
        pt=np.maximum(head*hw*st(.022,.040,x+w*.35)*st(.62,.30,mz+w*3),st(.52,.60,noise(q,3.2,9))*(c['part']!=6)*(~leg)*(1-hw)*.0);C[:,0]=1-np.clip(np.maximum(pt,st(.12,.06,np.hypot(z+.42*1.,(y-.86)*1.3)+w)*1.),0,1);hr=.8-.45*leg*st(.5,.25,y)-.5*hw
    if kind=='tan':
        # black and tan: brows, muzzle sides, chest, legs
        br=st(.030,.012,np.linalg.norm(np.c_[np.abs(P[:,0]),P[:,1:]]-m.eyes[0][0]-np.array([-.004,.030,-.004])*f*m.earp[3]/1.,axis=1)/f)*1.;C[:,0]=np.clip(np.maximum.reduce([br,hw*st(.20,.55,mz+w*2)*st(.35,.0,N[:,1]+w*3)*head,under*st(.56,.44,y+w)*(~head)*.9,st(.38,.24,y+w)*leg,st(.09,.04,np.hypot(x-.07,y-.60)+w*.6)*(z>.35*1.)]),0,1);hr=.7-.4*leg*st(.5,.25,y)-.45*hw
    if kind=='staff':C[:,0]=np.clip(np.maximum.reduce([st(.085,.04,x+w*.8)*st(.35,.45,z)*st(.86,.74,y)*(~head),st(.12,.04,y+w*.7)*leg,st(.012,.004,x+w*.2)*hw*head*st(-.6,.1,mz)*.0]),0,1);hr=.5-.25*hw
    if kind=='curly':hr=1-.35*leg*st(.18,.08,y)-.35*hw*st(.3,.9,mz);C[:,0]=np.clip(st(.2,.7,mz+w*3)*hw*.6+under*.3,0,1)
    C[:,2]=dark;hr=np.clip(hr*(1-dark)*(1-.7*toe),0,1);C[:,0]*=1-dark;C[:,3]*=1-dark;return C,hr
DOGS=dict(
 dog_lab=(dict(H=.57,ears='drop',tail='otter',hair=.011),'plain'),
 dog_shepherd=(dict(H=.63,len_=1.08,chest=(.165,.255),waist=(.135,.165),r=.044,neck=((.82,.42),(1.14,.68)),nr=((.135,.19),(.105,.12)),skull=(.092,.082,.122),muz=(.215,.056,.052),mdrop=.030,jowl=.6,ears='erect',ew=1.06,tail='bush',hair=.020,bk=.01),'shep'),
 dog_collie=(dict(H=.52,len_=1.06,chest=(.17,.235),waist=(.14,.165),r=.042,neck=((.80,.42),(1.06,.70)),nr=((.14,.19),(.105,.12)),skull=(.092,.080,.120),muz=(.195,.050,.046),mdrop=.030,jowl=.5,ears='fold',ew=1.15,tail='bush',hair=.034),'collie'),
 dog_terrier=(dict(H=.32,len_=1.02,chest=(.175,.225),waist=(.14,.165),r=.050,skull=(.128,.112,.145),muz=(.215,.072,.064),mdrop=.024,neck=((.82,.42),(1.17,.64)),nr=((.135,.175),(.112,.125)),ears='fold',ew=1.35,tail='up',hair=.010,paws=1.1),'jack'),
 dog_staffie=(dict(H=.38,len_=1.04,chest=(.255,.265),waist=(.185,.175),rump=(.185,.19),r=.062,wide=1.02,neck=((.80,.42),(1.10,.62)),nr=((.19,.21),(.155,.155)),skull=(.165,.135,.155),muz=(.150,.105,.082),mdrop=.018,stop=.012,jowl=1.25,ears='rose',tail='thin',hair=.006,paws=1.15),'staff'),
 dog_dachs=(dict(H=.27,len_=1.95,leg=.52,chest=(.23,.27),waist=(.19,.215),rump=(.19,.215),r=.066,neck=((.80,.42),(1.20,.72)),nr=((.17,.21),(.13,.145)),skull=(.140,.122,.165),muz=(.30,.072,.062),mdrop=.045,ears='long',ew=1.25,tail='thin',hair=.008,paws=1.25),'tan'),
 dog_whippet=(dict(H=.50,len_=1.02,chest=(.125,.255),waist=(.095,.115),rump=(.125,.165),tuck=.06,r=.036,neck=((.84,.40),(1.20,.66)),nr=((.095,.14),(.072,.085)),skull=(.075,.068,.105),muz=(.215,.044,.040),mdrop=.032,jowl=.5,ears='rose',ew=1.25,tail='thin',hair=.005,paws=.9,bk=.03),'staff'),
 dog_cockapoo=(dict(H=.36,len_=1.02,chest=(.20,.235),waist=(.175,.19),rump=(.18,.19),r=.062,skull=(.150,.135,.150),muz=(.165,.092,.078),mdrop=.018,neck=((.82,.42),(1.14,.62)),nr=((.155,.18),(.130,.14)),ears='long',ew=1.25,tail='curl',hair=.036,paws=1.35),'curly'))
def make_dog(name):
    o,k=DOGS[name];H=o.pop('H') if 'H' in o else .5;m=dog(name,**o);o['H']=H;m.boost=2.7;m.near=4800;m.scale(H);finish_dog(m);m.paint=lambda c:dogpaint(k,c);return m

# ---------- hoofed animals ----------
def headax(m,p0,ang,HL,prof,k,ztag='muz'):
    # skull and muzzle as a tapered chain along an axis pointing forward and down; prof: (t, half width, half depth, offset up)
    d=np.array([0,-math.sin(ang),math.cos(ang)]);u=np.array([0,math.cos(ang),math.sin(ang)]);A=lambda t,x=0,o=0:tuple(np.array(p0)+d*HL*t+u*o*HL+np.array([x*HL,0,0]));pts=[(*A(t,0,o),w*HL,h*HL) for t,w,h,o in prof];m.chain(pts,5,3,k,tag='head');return A,d,u
def hoofed(name,o):
    m=Model(name);m.k=.07;m.size=1.;g=o.get;zf,zh=g('zf',.40),g('zh',-.42);ch,wa,ru=o['chest'],o['waist'],o['rump'];cy=o['cy']
    m.chain([(0,cy+ru[2],zh-.13,ru[0]*.70,ru[1]*.78),(0,cy+ru[2],zh+.04,ru[0],ru[1]),(0,cy+wa[2],-.03,wa[0],wa[1]),(0,cy+ch[2],.22,ch[0],ch[1]),(0,cy+ch[2]+.01,.38,ch[0]*.88,ch[1]*.95),(0,cy+ch[2]+.05,.50,ch[0]*.55,ch[1]*.62)],0,0,.09)
    m.ell((0,g('wy',.93),.33),(.055,.06,.17),0,0,.09);m.ell((ru[0]*.92,cy+ru[2]+ru[1]*.62,zh+.10),(.035,.035,.06),0,0,.09,True) if g('hips') else 0
    nb,n2,nt=o['neck'];q=o['nr'];m.chain([(0,*nb,*q[0]),(0,*n2,*q[1]),(0,*nt,*q[2])],5,(1,2),.09,tag='neck')
    p0,ang,HL,prof=o['hd'];A,d,u=headax(m,p0,ang,HL,prof,.04);m.A=A;m.u=u;m.HL=HL;m.d=d
    limbs(m,o['r'],o['x'],o['fr'],o['hdl'],hoof=o['hoof'],k=o.get('lk',.07),th=g('th',(1.9,.95)),sh=g('sh',(1.75,.8)))
    if g('udder'):
        m.ell((0,cy+wa[2]-wa[1]*.92,zh+.13),(.095,.085,.115),0,0,.04,tag='udder')
        for z in(zh+.10,zh+.17):m.seg((.040,cy+wa[2]-wa[1]*.92-.075,z),(.042,cy+wa[2]-wa[1]*.92-.125,z),(.010,.010),(.008,.008),0,0,.015,True,tag='udder')
    t=o['tail'];tb=(1,2,3,4,4,4)[:len(t)-1];m.chain([(0,*a) for a in t],6,tb,.04,tag='tail');tailj(m,t,tb);jx=A(.25,0,-.14);m.J[5]=[nb,n2,nt,(jx[1],jx[2])]
    c=A(.55);m.head=(0,c[1],c[2],HL*.62);m.nose=None;m.hair=o['hair'];m.near=o.get('near',5000);m.boost=1.9;m.o=o;return m
def finish(m,f,ey,er,ears,mouth,lid=.12,nost=None,**k):
    m.scale(f);A=lambda t,x=0,o=0:np.array(m.A(t,x,o))*f;m.Af=A;eye(m,A(*ey),er*m.HL*f,.36,lid=lid,side=k.get('side',.7),fwd=k.get('fwd',.15));line(m,[A(*q) for q in mouth],k.get('mw',.012)*m.HL*f,n=9)
    b,c,t,w,sd,fa,prof=ears;ear(m,A(*b),A(*c),A(*t),sd,w*m.HL*f,k.get('cup',.7),.02*m.HL*f,prof,(0,.6*(m.name!='horse'),.55*(m.name=='horse'),0),k.get('eo',(0,0,0,0)),face=fa,hair=.6);return m
def common(c):
    P,N,m=c['P'],c['N'],c['m'];q=P/m.sc;return P,N,m,np.abs(q[:,0]),q[:,1],q[:,2],(noise(q,11,5)-.5)*.06,np.linalg.norm(np.c_[np.abs(P[:,0]),P[:,1:]]-m.eyes[0][0],axis=1)/m.eyes[0][1],c['W'][:,2]+c['W'][:,3]
def along(m,P):
    # place on the head: how far to the nose, how high
    r=P/m.sc-np.array(m.A(0));return (r@m.d)/m.HL,(r@m.u)/m.HL
def cow():
    o=dict(chest=(.205,.275,-.01),waist=(.235,.275,-.025),rump=(.175,.200,.035),cy=.735,zf=.35,zh=-.44,wy=.955,hips=True,neck=((.79,.40),(.86,.58),(.93,.70)),nr=((.105,.215),(.085,.145),(.070,.095)),hd=((0,.955,.725),.88,.37,[(0,.19,.20,0),(.30,.215,.225,-.01),(.62,.155,.175,-.02),(.86,.150,.145,-.015),(.97,.135,.115,-.02)]),
        r=.040,x=(.115,.130),fr=[(.78,.30),(.50,.235),(.275,.265),(.090,.262)],hdl=[(.79,-.40),(.52,-.27),(.36,-.475),(.092,-.435)],hoof=(.040,.052,.050,True),th=(2.4,.95),sh=(2.2,.8),udder=True,tail=[(.92,-.575,.035,.040),(.86,-.655,.020,.022),(.55,-.680,.013,.013),(.40,-.68,.022,.022),(.27,-.675,.030,.030),(.19,-.67,.008,.008)],hair=.007,near=5400)
    m=hoofed('cow',o);m.seg((0,.60,.42),(0,.70,.62),(.022,.075),(.016,.04),5,1,.05);m.ell(m.A(.93,.075,.03),(.016,.013,.013),5,3,.008,True,cut=True);m.ell(m.A(.17,0,.20),(.05,.03,.045),5,3,.04);m.ell(m.A(.36,.17,.12),(.022,.016,.028),5,3,.02,True)
    finish(m,1.40,(.36,.20,.085),.052,((.10,.17,.10),(.08,.42,.16),(.10,.60,.02),.125,(0,.4,1),(0,-.35,1),lambda t:math.sin(math.pi*min(1,.18+t*.80))**.7),[(.99,0,-.09),(.95,.10,-.085),(.80,.155,-.085),(.66,.165,-.07)],mw=.014)
    def paint(c):
        P,N,m,x,y,z,w,er,h=common(c);n=len(P);C=np.zeros((n,4));t,v=along(m,P);hd=(c['part']==5)*h;ud=st(.02,.0,c['tag']('udder'));hf=st(.012,.0,c['tag']('hoof'));mz=st(.80,.88,t+w)*hd;C[:,2]=np.maximum.reduce([mz,st(1.6,1.15,er)*.8,hf]);C[:,1]=ud*(1-hf);C[:,3]=np.maximum(st(.045,.02,x+w*.5)*hd*st(.1,.3,t)*(1-mz)*.0,0)
        return C,np.clip((1-C[:,2])*(1-ud*.8)*(1+.6*(c['part']==6)*st(.45,.35,y)),0,1)
    m.paint=paint;return m
def horse():
    o=dict(chest=(.150,.215,-.005),waist=(.170,.200,.005),rump=(.165,.180,.035),cy=.755,zf=.36,zh=-.38,wy=.955,neck=((.83,.40),(1.03,.60),(1.20,.71)),nr=((.085,.185),(.065,.120),(.055,.085)),hd=((0,1.195,.725),.98,.385,[(0,.13,.17,0),(.24,.150,.225,-.025),(.45,.115,.165,-.01),(.72,.088,.115,0),(.90,.092,.105,-.005),(.97,.080,.085,-.015)]),
        r=.034,x=(.088,.095),fr=[(.80,.32),(.545,.235),(.315,.270),(.105,.262)],hdl=[(.80,-.33),(.58,-.215),(.385,-.420),(.105,-.375)],hoof=(.038,.055,.046,False),th=(2.5,.95),sh=(2.25,.8),tail=[(.905,-.50,.034,.036),(.87,-.560,.026,.028),(.80,-.592,.022,.024),(.70,-.605,.016,.018),(.62,-.61,.008,.008)],hair=.004,near=5200)
    m=hoofed('horse',o);m.ell((.09,.70,.44),(.06,.09,.07),0,0,.07,True);m.ell(m.A(.92,.062,.035),(.013,.010,.016),5,3,.008,True,cut=True);m.ell(m.A(.30,.125,.12),(.018,.013,.022),5,3,.02,True);m.ell(m.A(.26,.11,-.09),(.022,.05,.06),5,3,.04,True)
    finish(m,1.56,(.32,.145,.085),.050,((.0,.085,.12),(-.12,.13,.24),(-.10,.115,.40),.075,(1,0,.25),(.45,0,1),lambda t:math.sin(math.pi*min(1,.22+t*.76))**.8),[(.985,0,-.045),(.95,.07,-.05),(.86,.092,-.055),(.78,.090,-.05)],lid=.10,mw=.008,cup=.95)
    f=m.sc;R=np.random.RandomState(4);ro=[];di=[];ts=[]
    for i in range(64):
        t=(i+.5)/64;p=np.array([0,.955+(1.262-.955)*t-.012*math.sin(math.pi*t),.245+(.685-.245)*t-.075*math.sin(math.pi*t)*1.0]);s,_=m.snap((p+[0,.03,-.02])*f);ro.append(s+np.array([R.uniform(-.008,.010),.004,0]));di.append((.95 if i%6 else -.95,.10,-.02));ts.append(t)
    bw=lambda i:[max(0,1-2*ts[i])*.9+.1*(ts[i]<.5),1-abs(2*ts[i]-1),max(0,2*ts[i]-1),0];strands(m,ro,di,.25,.030,5,lambda i:np.array(bw(i))/sum(bw(i)),C=(0,0,0,1),seed=2,droop=2.6,curl=.25,seg=5)
    fl=[m.Af(-.02+.02*i,(.015*(i%3-1)),.20) for i in range(9)];strands(m,fl,[(R.uniform(-.3,.3),.25,1) for _ in fl],.19,.016,5,lambda i:[0,0,1,0],C=(0,0,0,1),seed=5,droop=1.6)
    us=np.linspace(0,1,64);tr=[(R.uniform(-.022,.022)*f,(.885-.25*u)*f,(-.548-.055*u**.5-.012)*f) for u in us];strands(m,tr,[(R.uniform(-.22,.22),-1.0,-.42+.25*u) for u in us],lambda i:.98-.30*us[i],.026,6,lambda i:[max(0,.9-us[i]*1.6),.5,max(.1,us[i]),0]/np.sum([max(0,.9-us[i]*1.6),.5,max(.1,us[i])]),C=(0,0,0,1),seed=7,droop=.7,curl=.22,seg=6,far=False)
    def paint(c):
        P,N,m,x,y,z,w,er,h=common(c);n=len(P);C=np.zeros((n,4));t,v=along(m,P);hd=(c['part']==5)*h;hf=st(.012,.0,c['tag']('hoof'));leg=np.isin(c['part'],(1,2,3,4));C[:,2]=np.maximum.reduce([st(.78,.95,t+w)*hd*.85,st(1.6,1.1,er)*.8,hf]);C[:,3]=np.maximum(st(.40,.22,y+w)*leg*.85,st(.012*m.sc,.0,c['tag']('tail')))*(1-C[:,2]);C[:,0]=np.clip(np.maximum(st(.030,.016,x+w*.25)*hd*st(.18,.30,t)*st(.80,.66,t)*st(-.0,.4,v+.3),st(.20,.15,y+w)*(c['part']==3)*1.)*(1-C[:,2]),0,1);C[:,3]*=1-C[:,0];return C,np.clip((1-C[:,2])*.9,0,1)
    m.paint=paint;return m
def sheep():
    o=dict(chest=(.235,.280,.0),waist=(.255,.275,.0),rump=(.235,.255,.02),cy=.66,zf=.33,zh=-.40,wy=.86,neck=((.78,.42),(.90,.56),(1.00,.62)),nr=((.155,.20),(.120,.150),(.085,.100)),hd=((0,1.005,.60),.70,.37,[(0,.20,.21,0),(.30,.185,.215,0),(.62,.130,.165,.01),(.86,.105,.125,0),(.97,.080,.095,-.015)]),
        r=.046,x=(.130,.135),fr=[(.72,.28),(.47,.22),(.255,.250),(.085,.248)],hdl=[(.70,-.34),(.48,-.24),(.315,-.430),(.085,-.390)],hoof=(.042,.055,.052,True),th=(1.9,.95),sh=(1.8,.8),tail=[(.78,-.60,.055,.045),(.68,-.665,.045,.035),(.55,-.675,.040,.03),(.43,-.665,.02,.02)],hair=.045)
    m=hoofed('sheep',o);R=np.random.RandomState(3)
    for i in range(70):
        u,v=R.uniform(-1,1),R.uniform(-.55,1.25);a=v*math.pi/2;p=(math.cos(a)*.235*math.sqrt(max(.05,1-u*u*.6)),.665+math.sin(a)*.255*math.sqrt(max(.05,1-u*u*.6)),-.04+u*.53);m.ell(p,(.070,.062,.072),0,0,.06,True)
    for i in range(26):t=R.uniform(0,.75);a=R.uniform(-1.2,2.2);p=(math.cos(a)*(.15-.055*t),.78+.21*t+math.sin(a)*.12,.42+.18*t+R.uniform(-.03,.03));m.ell(p,(.055,.050,.055),5,1 if t<.5 else 2,.055,True)
    m.ell(m.A(.05,0,.20),(.055,.04,.055),5,3,.03,tag='wool');m.ell(m.A(.94,.045,.02),(.012,.009,.013),5,3,.006,True,cut=True)
    finish(m,.70,(.34,.175,.085),.055,((.08,.15,.10),(.06,.40,.16),(.16,.62,.03),.100,(0,.4,1),(0,-.3,1),lambda t:math.sin(math.pi*min(1,.2+t*.78))**.75),[(.985,0,-.045),(.94,.06,-.05),(.80,.105,-.055),(.66,.12,-.05)],eo=(0,0,.95,0),mw=.013)
    def paint(c):
        P,N,m,x,y,z,w,er,h=common(c);n=len(P);C=np.zeros((n,4));t,v=along(m,P);hd=(c['part']==5)*st(.35,.75,h)*st(-.06,.06,t+w)*(1-st(.010*m.sc,.0,c['tag']('wool'))*st(.12,.02,t));leg=np.isin(c['part'],(1,2,3,4))*st(.42,.33,y+w);hf=st(.012,.0,c['tag']('hoof'));C[:,2]=np.maximum.reduce([hd,leg,hf]);return C,np.clip(1-C[:,2]*.93,0,1)
    m.paint=paint;return m
def deer(name,H,o2,ears,paint2,antl=None):
    o=dict(chest=(.140,.200,-.005),waist=(.125,.165,.02),rump=(.135,.170,.04),cy=.74,zf=.34,zh=-.40,wy=.93,neck=((.80,.40),(.99,.56),(1.17,.64)),nr=((.090,.155),(.062,.090),(.056,.070)),hd=((0,1.185,.645),.52,.32,[(0,.165,.170,0),(.28,.160,.180,0),(.55,.105,.135,0),(.84,.080,.095,0),(.96,.062,.070,-.005)]),r=.026,x=(.078,.088),fr=[(.78,.31),(.54,.235),(.31,.265),(.090,.262)],hdl=[(.79,-.36),(.56,-.235),(.40,-.455),(.092,-.405)],hoof=(.026,.045,.034,True),th=(2.7,.95),sh=(2.5,.8),tail=[(.87,-.55,.028,.028),(.83,-.59,.022,.022),(.78,-.61,.014,.014),(.76,-.615,.008,.008)],hair=.010,near=4200);o.update(o2)
    m=hoofed(name,o);m.ell(m.A(.93,.040,.025),(.009,.007,.010),5,3,.005,True,cut=True)
    if antl:
        for a,b,r1,r2 in antl:m.seg(m.A(*a),m.A(*b),(r1,r1),(r2,r2),5,3,.008,True,tag='antler')
    finish(m,H,(.32,.145,.085),.060,ears+((1,0,.2),(.35,.1,1),lambda t:math.sin(math.pi*min(1,.16+t*.82))**.75),[(.975,0,-.035),(.93,.05,-.04),(.82,.080,-.045),(.70,.09,-.04)],mw=.008,cup=.85)
    def paint(c):
        P,N,m,x,y,z,w,er,h=common(c);n=len(P);C=np.zeros((n,4));t,v=along(m,P);hd=(c['part']==5)*h;hf=st(.010,.0,c['tag']('hoof'));an=st(.006,.0,c['tag']('antler'));C[:,2]=np.maximum.reduce([st(.86,.93,t+w*.6)*hd,st(1.65,1.15,er),hf]);C[:,1]=an*0;C[:,0]=paint2(c,x,y,z,w,t,v,hd,N)*(1-C[:,2]);C[:,3]=an*.0;return C,np.clip((1-C[:,2])*(1-.5*hd)*(1-an),0,1)
    m.paint=paint;return m
def roe():
    p=lambda c,x,y,z,w,t,v,hd,N:np.clip(np.maximum.reduce([st(.10,-.55,N[:,1])*(c['part']==0)*.8,st(.13,.06,np.hypot(x*1.2,y-.80)+w)*(z<-.45),(c['part']==5)*(1-hd)*st(.1,-.4,N[:,1])*.6,hd*st(.74,.84,t)*st(.0,-.05,v)]),0,1);return deer('roe',.70,{},((-.02,.13,.10),(-.20,.32,.30),(-.18,.42,.52),.120),p,[((.10,.07,.15),(-.02,.12,.42),.013,.011),((-.02,.12,.42),(-.10,.12,.66),.011,.004),((.0,.115,.38),(.10,.13,.50),.009,.003)])
def muntjac():
    p=lambda c,x,y,z,w,t,v,hd,N:np.clip(np.maximum.reduce([st(.05,-.55,N[:,1])*(c['part']==0)*.9,(c['part']==6)*st(.3,-.2,N[:,1]),hd*st(.0,-.08,v)*.8]),0,1);return deer('muntjac',.48,dict(chest=(.165,.215,-.01),waist=(.155,.195,.015),rump=(.155,.195,.055),neck=((.80,.40),(.90,.55),(.99,.66)),nr=((.105,.155),(.075,.095),(.064,.078)),hd=((0,1.005,.665),.62,.36,[(0,.16,.165,0),(.28,.150,.170,0),(.55,.105,.125,0),(.84,.075,.085,0),(.96,.058,.065,-.005)]),r=.030,tail=[(.88,-.57,.034,.03),(.80,-.62,.030,.024),(.68,-.64,.022,.02),(.62,-.64,.01,.01)]),((-.02,.12,.10),(-.13,.27,.24),(-.10,.33,.38),.095),p)
# ---------- cat, fox, badger from the dog's plan ----------
def carn(name,H,o,paint,lid=.12,**k):
    m=dog(name,**o);m.boost=2.7;m.near=k.get('near',4600);m.lid=lid;m.scale(H);finish_dog(m);m.paint=paint;return m
def wh(m,n=5,L=.055,w=.0006,C=(1,0,0,0)):
    # whiskers
    f=m.sc;ym,md,mw,mh,zs,ze=m.mo;R=np.random.RandomState(2)
    for sx in(1,-1):
        ro=[np.array([sx*mw*.85,ym-md*.8-mh*(.15+.12*(i%3)),ze-.02*(i%4)*mw/.05])*f for i in range(n)];strands(m,ro,[(sx,.02+.10*(i%3-1),.05) for i in range(n)],L,w,5,lambda i:[0,0,1,0],C=C,seed=8+sx,droop=.35,curl=.0,hair=0,seg=3)
def cat():
    o=dict(len_=1.10,chest=(.155,.200),waist=(.145,.170),rump=(.155,.180),r=.042,neck=((.80,.44),(1.00,.68)),nr=((.120,.155),(.110,.120)),skull=(.165,.145,.165),muz=(.062,.078,.060),mdrop=.020,stop=.02,jowl=.8,ears='erect',ew=1.22,eh=.60,tail='thin',hair=.014,paws=1.05)
    def paint(c):
        P,N,m,x,y,z,w,er,h=common(c);n=len(P);C=np.zeros((n,4));hd=(c['part']==5)*h;zh=m.head[2]/m.sc;mz=(z-zh)/.15;leg=np.isin(c['part'],(1,2,3,4));C[:,2]=np.maximum(st(1.45,1.1,er)*.85,0);C[:,1]=st(.010*m.sc,.0,c['tag']('nose'));C[:,3]=0
        C[:,0]=np.clip(np.maximum.reduce([st(.25,.75,mz+w*2)*hd*st(.10,-.1,y-m.head[1]/m.sc+.02),st(.10,-.6,N[:,1])*(c['part']==0)*.8,(c['part']==5)*(1-h)*st(.25,-.4,N[:,1])*st(.0,.4,N[:,2]),st(.09,.05,y)*leg*.0]),0,1)*(1-C[:,2])*(1-C[:,1]);return C,np.clip((1-C[:,2])*(1-C[:,1])*(1-.45*hd)*(1-.45*leg*st(.4,.2,y)),0,1)
    m=dog('cat',**o);m.q=[q for q,t in zip(m.q,m.tag) if t!='tail'];keep=[i for i,t in enumerate(m.tag) if t!='tail'];m.bone=[m.bone[i] for i in keep];m.flow=[m.flow[i] for i in keep];m.tag=[m.tag[i] for i in keep]
    t=[(.84,-.60,.038,.040),(.82,-.74,.034,.036),(.70,-.92,.032,.034),(.58,-1.08,.031,.033),(.56,-1.22,.030,.031),(.62,-1.34,.020,.021)];m.chain([(0,.82,-.50,.038,.040)]+[(0,*a) for a in t],6,(1,1,2,2,3,3),.05,tag='tail');tailj(m,t,(1,1,2,2,3,3),True)
    m.eyep=(tuple(np.array(m.eyep[0])*[1.0,1,1]+[0,.004,0]),.0235);m.boost=2.8;m.near=4600;m.lid=-.05;m.scale(.27);finish_dog(m);wh(m,6,.060);m.paint=paint;return m
def fox():
    o=dict(len_=1.12,chest=(.150,.205),waist=(.128,.160),rump=(.140,.170),r=.038,neck=((.80,.44),(1.02,.74)),nr=((.130,.175),(.105,.120)),skull=(.120,.098,.135),muz=(.200,.050,.044),mdrop=.030,jowl=.5,ears='erect',ew=1.22,eh=.80,tail='bush',hair=.024,paws=.9)
    def paint(c):
        P,N,m,x,y,z,w,er,h=common(c);n=len(P);C=np.zeros((n,4));hd=(c['part']==5)*h;zh=m.head[2]/m.sc;mz=(z-zh)/.2;leg=np.isin(c['part'],(1,2,3,4));tl=(c['part']==6);C[:,2]=np.maximum.reduce([st(1.6,1.1,er)*.9,st(.010*m.sc,.0,c['tag']('nose')),st(.42,.24,y+w)*leg]);C[:,3]=np.clip(np.maximum.reduce([st(.05,-.35,N[:,1]+w)*hd*st(.0,.3,mz),(c['part']==5)*(1-h)*st(.35,-.2,N[:,1]+w*3)*st(-.1,.4,N[:,2]),st(-.1,-.7,N[:,1])*(c['part']==0)*.8,tl*st(.30,.62,c['W'][:,2]+c['W'][:,3])]),0,1)*(1-C[:,2]);C[:,0]=0;return C,np.clip((1-st(.0,.6,C[:,2])*.6)*(1-.5*hd)*(1-.4*leg)+.35*tl,0,1)
    m=dog('fox',**o);keep=[i for i,t in enumerate(m.tag) if t!='tail'];m.q=[m.q[i] for i in keep];m.bone=[m.bone[i] for i in keep];m.flow=[m.flow[i] for i in keep];m.tag=[m.tag[i] for i in keep]
    t=[(.84,-.62,.050,.055),(.76,-.80,.085,.09),(.60,-1.00,.105,.11),(.46,-1.20,.100,.105),(.40,-1.36,.055,.06),(.38,-1.44,.015,.015)];m.chain([(0,.82,-.50,.045,.05)]+[(0,*a) for a in t],6,(1,1,2,2,3,3),.05,tag='tail');tailj(m,t,(1,1,2,2,3,3),True);m.boost=2.7;m.near=4600;m.lid=.12;m.scale(.38);finish_dog(m);wh(m,5,.05,C=(0,0,1,0));m.paint=paint;return m
def badger():
    o=dict(len_=1.42,leg=.62,chest=(.235,.235),waist=(.255,.225),rump=(.250,.235),r=.060,neck=((.74,.42),(.80,.80)),nr=((.180,.190),(.130,.140)),skull=(.140,.115,.180),muz=(.230,.070,.058),mdrop=.040,jowl=.6,ears='round',ew=1.,tail='stub',hair=.032,paws=1.25)
    def paint(c):
        P,N,m,x,y,z,w,er,h=common(c);n=len(P);C=np.zeros((n,4));hd=st(.35,.7,c['W'][:,1]+h)*(c['part']==5);leg=np.isin(c['part'],(1,2,3,4));str_=st(.030,.045,x+w*.3)*st(.125,.095,x-(y-m.head[1]/m.sc)*.2+w*.3)*hd*st(-.2,.1,N[:,1]+.25);C[:,2]=np.clip(np.maximum.reduce([st(.012*m.sc,.0,c['tag']('nose')),str_,st(.44,.30,y+w)*1.*(~(c['part']==5)),(c['part']==5)*(1-h)*st(-.1,-.6,N[:,1])]),0,1);C[:,3]=hd*(1-C[:,2]);return C,np.clip((1-.7*hd)*(1-.5*leg),0,1)
    m=dog('badger',**o);m.boost=2.4;m.near=4200;m.lid=.12;m.scale(.36);finish_dog(m);f=m.sc;hy,hz,sk,s,_,_=m.earp
    ear(m,np.array([.095,hy+.055,hz-.08])*f,np.array([.125,hy+.12,hz-.08])*f,np.array([.130,hy+.150,hz-.07])*f,(1,-.3,-.2),.042*f,.6,.010*f,lambda t:math.sin(math.pi*min(1,.3+t*.65))**.6,(0,0,.6,.3),(0,0,1,0),face=(.2,.1,1),hair=.5);m.paint=paint;return m
# ---------- rabbit, hare, squirrel, rat, mouse ----------
def small(name,o,paint):
    # crouched: long hind feet flat on the ground. Unit = body length
    m=Model(name);m.k=.07;m.size=1.;g=o.get;m.chain([(0,*a) for a in o['back']],0,0,.09);r=o['r'];fr,hd=o['fr'],o['hdl'];fx,hx=o['x'];v=lambda X,p:(X,p[0],p[1])
    m.seg(v(fx,fr[0]),v(fx,fr[1]),(r*1.6,r*1.9),(r*1.1,r*1.2),1,1,.06,True);m.seg(v(fx,fr[1]),v(fx,fr[2]),(r*1.05,r*1.1),(r*.8,r*.8),1,2,.03,True);m.seg(v(fx,fr[2]),v(fx,fr[3]),(r*.75,r*.75),(r*.8,r*.7),1,3,.02,True);fl=g('ff',.07);m.seg((fx,r*.62,fr[3][1]),(fx,r*.55,fr[3][1]+fl),(r*.95,r*.62),(r*.75,r*.5),1,4,.02,True,tag='paw')
    T=o['th'];m.ell((hx*.90,(hd[0][0]+hd[1][0])/2,(hd[0][1]+hd[1][1])/2),(T[0],T[1],T[2]),3,1,.07,True,pitch=T[3]);m.seg(v(hx,hd[1]),v(hx,hd[2]),(r*1.35,r*1.6),(r*.85,r*.9),3,2,.03,True);m.seg(v(hx,hd[2]),v(hx,hd[3]),(r*.8,r*.8),(r*.9,r*.7),3,3,.02,True);hf=g('hf',.13);m.seg((hx,r*.65,hd[3][1]),(hx,r*.55,hd[3][1]+hf),(r*1.05,r*.65),(r*.85,r*.5),3,4,.02,True,tag='paw')
    n=o['neck'];m.chain([(0,*a) for a in n],5,(1,2),.07);hx0,hy,hz,sk,mz=0,*o['head'];m.ell((0,hy,hz),sk,5,3,.05,pitch=g('hp',.2));ml,mw,mh,md=mz;zs=hz+sk[2]*.55;ze=zs+ml;ym=hy-sk[1]*.18;m.seg((0,ym,zs),(0,ym-md,ze),(mw*1.25,mh*1.25),(mw*.62,mh*.62),5,3,.05,tag='muz');m.ell((mw*.5,ym-md-mh*.05,ze-.015),(mw*.55,mh*.5,mw*.7),5,3,.02,True);m.ell((0,ym-md+mh*.25,ze+mw*.45),(mw*.32,mh*.24,mw*.25),5,3,.006,tag='nose');m.ell((sk[0]*.6,hy-sk[1]*.3,hz+.01),(sk[0]*.5,sk[1]*.55,sk[2]*.6),5,3,.04,True)
    t=o['tail'];m.chain([(0,*a) for a in t],6,g('tb',(1,2,3)),.03,tag='tail',cap=g('tcap',1.));tailj(m,t,g('tb',(1,2,3)));m.J[5]=[tuple(n[0][:2]),tuple(n[1][:2]),tuple(n[2][:2]),(ym-mh,zs)];m.J[1]=fr;m.J[3]=hd;m.head=(0,hy,hz+sk[2]*.3,sk[2]*1.7);m.hair=o['hair'];m.boost=2.2;m.near=o.get('near',3000);m.far=300;f=o['len'];m.scale(f);e=o['eye']
    eye(m,np.array([sk[0]*.86,hy+sk[1]*e[0],hz+sk[2]*e[1]])*f,e[2]*f,.42,lid=.05,side=.8,fwd=.1);E=o['ear'];ear(m,np.array(E[0])*f,np.array(E[1])*f,np.array(E[2])*f,E[4],E[3]*f,E[5],.008*f,E[6],(0,.75,0,0),face=E[7],hair=.5)
    line(m,[np.array(q)*f for q in((0,ym-md-mh*.30,ze+mw*.6),(mw*.5,ym-md-mh*.42,ze+mw*.1),(mw*.95,ym-md*.6-mh*.55,ze-ml*.35))],.0026*f,n=6);m.mo=(ym,md,mw*.7,mh,zs,ze);wh(m,6,E[8]*f,.0011*f,C=(0,0,.8,0))
    def pt(c):
        P,N,m,x,y,z,w,er,h=common(c);n=len(P);C=np.zeros((n,4));C[:,2]=st(1.45,1.1,er)*.7;C[:,1]=st(.006*f,.0,c['tag']('nose'));C[:,0],C[:,3],hr=paint(c,x,y,z,w,er,h,N);C[:,0]*=1-C[:,1];C[:,3]*=1-C[:,1];return C,np.clip(hr*(1-C[:,1])*(1-.6*st(.008*f,.0,c['tag']('paw'))),0,1)
    m.paint=pt;return m
def belly(c,x,y,z,w,er,h,N):return np.clip(np.maximum.reduce([st(.0,-.6,N[:,1]+w)*(c['part']!=6)*.95,st(1.9,1.5,er)*.6*st(1.4,1.6,er)]),0,1),np.zeros(len(x)),1-.45*h
def lago(name,L,ear_l,leg,hair):
    b=.0 if name=='rabbit' else .06;l=leg
    o=dict(back=[(.30*l+.02,-.36,.115,.135),(.40*l+b,-.24,.150,.190),(.46*l+b,-.06,.150,.180),(.42*l+b,.14,.125,.150),(.40*l+b,.26,.095,.12)],r=.030,x=(.070,.115),fr=[(.42*l+b,.20),(.24*l+b*.6,.14),(.13*l+b*.4,.20),(.030,.20)],hdl=[(.40*l+b,-.22),(.20*l+b*.5,.00),(.075+b*.3,-.30),(.030,-.20)],th=(.075,.165,.150,.35),ff=.075,hf=.21,neck=[(.43*l+b,.22,.095,.120),(.49*l+b*1.2,.285,.082,.100),(.53*l+b*1.4,.325,.074,.084)],head=(.545*l+b*1.5,.370,(.082,.088,.112),(.070,.054,.054,.020)),hp=.35,eye=(.18,.18,.021),
        ear=((.034,.605*l+b*1.5,.325),(.050,.72*l+b*1.5+ear_l*.35,.280),(.060,.625*l+b*1.5+ear_l,.205),.040 if name=='rabbit' else .044,(1,0,.1),.95,lambda t:math.sin(math.pi*min(1,.14+t*.80))**.7,(.35,.2,1),.11),tail=[(.30*l+.03,-.435,.040,.040),(.32*l+.04,-.480,.050,.050),(.345*l+.05,-.505,.046,.046),(.365*l+.05,-.520,.030,.030)],len=L,hair=hair)
    def p(c,x,y,z,w,er,h,N):a,b_,hr=belly(c,x,y,z,w,er,h,N);tl=st(.02*c['m'].sc,.0,c['tag']('tail'));return np.maximum(a*(1-tl),tl*st(.35,-.15,N[:,1])),b_,hr
    return small(name,o,p)
def rabbit():return lago('rabbit',.42,.26,1.,.014)
def hare():return lago('hare',.56,.34,1.28,.014)
def squirrel():
    o=dict(back=[(.26,-.30,.095,.11),(.32,-.20,.120,.150),(.37,-.02,.115,.135),(.38,.14,.095,.115),(.38,.24,.075,.09)],r=.026,x=(.060,.095),fr=[(.36,.18),(.22,.12),(.12,.18),(.026,.185)],hdl=[(.31,-.18),(.17,.00),(.065,-.24),(.026,-.16)],th=(.062,.125,.120,.35),ff=.075,hf=.17,neck=[(.40,.22,.072,.088),(.46,.29,.064,.074),(.50,.33,.060,.066)],head=(.515,.375,(.072,.070,.092),(.062,.044,.042,.022)),hp=.25,eye=(.22,.22,.021),ear=((.040,.565,.350),(.055,.625,.345),(.058,.665,.335),.030,(1,0,-.1),.7,lambda t:(1-t**2.2)*.95+.05,(.35,.2,1),.09),
        tail=[(.28,-.38,.045,.05),(.30,-.50,.085,.085),(.44,-.58,.115,.10),(.64,-.55,.125,.11),(.82,-.47,.115,.10),(.92,-.42,.05,.05)],tb=(1,1,2,2,3),len=.24,hair=.016)
    def p(c,x,y,z,w,er,h,N):a,b,hr=belly(c,x,y,z,w,er,h,N);tl=st(.02*c['m'].sc,.0,c['tag']('tail'))*st(-.30,-.36,z);ed=tl*st(.070,.105,x);return a*0,np.maximum(np.maximum(st(.0,-.6,N[:,1])*(1-tl),st(1.9,1.45,er)*.7*st(1.35,1.5,er)),ed*.8),np.maximum(tl,hr*.6)
    m=small('squirrel',o,p);return m
def rodent(name,L,k,hair,ears,tl):
    o=dict(back=[(.17,-.36,.080,.09),(.23,-.22,.115,.135),(.25,-.02,.115,.130),(.23,.16,.095,.110),(.22,.26,.075,.085)],r=.021*k,x=(.060,.085),fr=[(.22,.20),(.13,.15),(.07,.20),(.018,.205)],hdl=[(.21,-.20),(.12,-.06),(.045,-.25),(.018,-.17)],th=(.055,.085,.095,.3),ff=.055,hf=.12,neck=[(.23,.24,.075,.085),(.24,.32,.066,.074),(.24,.37,.058,.064)],head=(.24,.41,(.064,.062,.095),(.095,.040,.038,.020)),hp=.1,eye=(.30,.38,.015*k),ear=((.040,.285,.395),(.075,.330,.385),(.085,.330+ears*.4,.375),ears,(.4,.3,-1),.75,lambda t:math.sin(math.pi*min(1,.25+t*.72))**.6,(.5,.1,1),.11),tail=[(.15,-.42,.026,.026),(.06,-.55,.018,.018),(.035,-.75,.014,.014),(.03,-1.0*tl-.0,.010,.010),(.03,-1.22*tl,.006,.006)],tb=(1,2,3,3),len=L,hair=hair,near=2400)
    def p(c,x,y,z,w,er,h,N):a,b,hr=belly(c,x,y,z,w,er,h,N);t=(c['part']==6);return np.where(t,.0,a),b,np.where(t,.05,hr)
    m=small(name,o,p);q=m.paint
    def pt(c):C,hr=q(c);t=(c['part']==6)|(st(.008*m.sc,.0,c['tag']('paw'))>.5);C[t]=[0,.85,0,0];return C,hr
    m.paint=pt;return m
def rat():return rodent('rat',.23,1.,.008,.040,1.)
def mouse():return rodent('mouse',.095,1.15,.006,.065,1.05)
QUADS={**{k:(lambda k=k:make_dog(k)) for k in DOGS},'cow':cow,'horse':horse,'sheep':sheep,'roe':roe,'muntjac':muntjac,'cat':cat,'fox':fox,'badger':badger,'rabbit':rabbit,'hare':hare,'squirrel':squirrel,'rat':rat,'mouse':mouse}
