# birds: a sculpted body with separate feathers, beak, eyes and legs. Unit = body length (breast to vent)
from core import *
from quads import eye,small,line
X=lambda i,a=1.:[a*(i==1),a*(i==2),a*(i==3),a*(i==4)]
def leaf(A,D,L,w,Nn,seg=4,tipr=.35,curve=(0,0,0),shape=None,tipw=.08):
    # one feather: from A along D, half width w, slightly curved; returns points in pairs
    D=unit(D);S=unit(np.cross(Nn,D));P=[];N=[];T=[]
    for j in range(seg+1):
        t=j/seg;ww=w*(shape(t) if shape else min(1,.45+t*2.2)*(1 if t<1-tipr else math.sqrt(max(0,1-((t-1+tipr)/tipr)**2))*(1-tipw)+tipw));p=np.array(A)+D*L*t+np.array(curve)*t*t*L;P+=[p-S*ww,p+S*ww];N+=[unit(np.array(Nn)-S*.25),unit(np.array(Nn)+S*.25)];T+=[t,t]
    F=[]
    for j in range(seg):a=j*2;F+=[[a,a+2,a+1],[a+1,a+2,a+3]]
    return np.array(P),np.array(N),np.array(F),np.array(T)
def orient(P,N,F):
    fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);fl=(fn*N[F].sum(1)).sum(1)<0;F=F.copy();F[fl]=F[fl][:,::-1];return F
def put(m,P,N,F,part,W,C,ao,far,hair=.12,flow=(0,0,-1),sides=(1,-1),parts=None,only=False):
    for sx in sides:
        f=orient(P,N,F);m.add(P*[sx,1,1],N*[sx,1,1],f if sx>0 else f[:,::-1],(parts[0] if sx>0 else parts[1]) if parts else part,0,C=C,hair=hair,flow=np.array(flow)*[sx,1,1],ao=ao,far=far,W=W)
        if only:m.x[-1]['faronly']=True
def tube(pts,n=5):
    P=[];N=[];pts=[(np.array(p[:3],float),p[3]) for p in pts];F=[]
    for i,(p,r) in enumerate(pts):
        d=unit((pts[min(i+1,len(pts)-1)][0]-pts[max(i-1,0)][0]));u=unit(np.cross(d,[1,0,.01]) if abs(d[0])<.9 else np.cross(d,[0,1,0]));v=np.cross(d,u)
        for j in range(n):a=2*math.pi*j/n;q=u*math.cos(a)+v*math.sin(a);P.append(p+q*r);N.append(q)
    for i in range(len(pts)-1):
        for j in range(n):a,b=i*n+j,i*n+(j+1)%n;F+=[[a,b,a+n],[b,b+n,a+n]]
    return np.array(P),np.array(N),np.array(F)
def bird(name,B,o,col):
    g=o.get;m=Model(name);m.k=.10;m.size=1.;m.bird=True;p=g('pitch',.35);rx,ry=o['r'];tib,tar,toe=o['leg'];a=np.array([0,math.sin(p),math.cos(p)]);u=np.array([0,math.cos(p),-math.sin(p)]);cy=tar+tib*.55+ry*.72*math.cos(p)+.10*math.sin(p);c=np.array([0,cy,0.]);A=lambda s,h=0,x=0:tuple(c+a*s+u*h+np.array([x,0,0]))
    sh=g('shape',[(-.60,.16,.03),(-.40,.52,.01),(-.12,.94,0),(.16,1.0,-.01),(.38,.80,-.005),(.47,.55,0)]);m.chain([(*A(s,h*1.),rx*q,ry*q) for s,q,h in sh],0,0,.10)
    H=c+a*o['head'][0]+np.array([0,o['head'][1],0]);hr=o['head'][2];he=g('hel',1.12);n0=np.array(A(.34,ry*.10));q0=g('nr',(.62*min(rx,ry),hr*.86));mid=np.array([0,*g('nmid',((n0[1]*.5+H[1]*.5),(n0[2]*.5+H[2]*.5)))]) if not g('nmid') else c+np.array([0,*o['nmid']])
    hb=H+[0,-hr*.25,-hr*.25];cn=2*mid-(n0+hb)/2;pts=[]
    for i in range(6):
        t=i/5;p_=n0*(1-t)**2+cn*2*t*(1-t)+hb*t*t;r_=q0[0]+(q0[1]-q0[0])*st(0,.85,t);pts.append((*p_,r_,r_*(1.05-.05*t)))
    m.chain(pts,5,(1,1,1,2,2),.10,tag='neck');m.ell(tuple(H),(hr*.92,hr*.94,hr*he),5,3,hr*.6,pitch=g('hp',.0),tag='skull')
    bl,bd,bw,hk=o['bill'];m.ell(tuple(H+[0,-hr*.12,hr*he*.72]),(hr*.55,hr*.52,hr*.55),5,3,hr*.4,tag='face')
    if g('disc'):m.ell(tuple(H+[hr*.40,0,hr*.62]),(hr*.55,hr*.62,hr*.30),5,3,hr*.25,True);m.ell(tuple(H+[hr*.42,.02*hr,hr*1.05]),(hr*.40,hr*.42,hr*.22),5,3,hr*.25,True,cut=True)
    if g('crest'):
        for z,h,l in o['crest']:m.seg(tuple(H+[0,hr*.6,-hr*.1]),tuple(H+[0,hr*(.6+h),-hr*l]),(hr*.35,hr*.3),(hr*.08,hr*.08),5,3,hr*.3,tag='crest')
    if g('ruff'):m.ell(tuple(H+[hr*.55,-hr*.45,-hr*.45]),(hr*.45,hr*.75,hr*.42),5,3,hr*.4,True,tag='ruff')
    fx=g('fx',rx*.52);fz=g('fz',.02);hip=(cy-ry*.12,fz-.10);knee=(cy-ry*.60,fz+.14);ank=(tar,fz-.12*min(1,tar*5)-.0);ft=(toe*.10,fz);m.J[1]=[hip,knee,ank,ft];m.J[3]=m.J[1]
    dr=g('drum',.30)*rx;m.seg((fx*1.1,cy-ry*.35,fz-.02),(fx,max(ank[0]*1.15,ank[0]+.02),ank[1]+.01),(dr*1.25,dr*1.6),(dr*.38,dr*.42),1,2,.07,True,tag='drum')
    # tail joints and the neck chain
    ta=g('tang',-.12);tl,tw,tn,fork=o['tail'];tr=np.array(A(-.50,.01));td=np.array([0,-math.sin(p-ta) if False else -math.sin(p)*g('tfol',.85)+ta,-1.]);td=unit(td);m.J[6]=[(tr[1],tr[2]),(tr[1],tr[2]),(tr[1],tr[2]),tuple((tr+td*tl)[1:])];bh=H+[0,-hr*.25,hr*he*.80];m.J[5]=[tuple(n0[1:]),tuple(mid[1:]),tuple(H[1:]),tuple(bh[1:])]
    m.head=(0,H[1],H[2]+hr*.2,hr*1.9);m.hair=.0;m.near=g('near',1700);m.far=g('far',190);m.boost=g('boost',1.8);m.div=200;m.hb=.35;m.scale(B);f=B;H=H*f;hr*=f
    # eye
    ex,ey,ez,er=g('eye',(.72,.16,.42,.24));eye(m,H+np.array([hr*ex,hr*ey,hr*ez]),hr*er,.42,lid=g('lid',-.10),side=.9,fwd=g('efwd',.12),rim=g('rim',.8),far=False)
    if 'ring' in col:
        c_,r_=m.eyes[-1];_,nn=m.snap(c_);e1=unit(np.cross(nn,[0,1.,0]));e2=np.cross(nn,e1);P,N,F=tube([(*(c_+nn*r_*.16+(e1*math.cos(k/10*2*math.pi)+e2*math.sin(k/10*2*math.pi))*r_*1.02),r_*.17) for k in range(11)],4);put(m,P,N,F,5,[0,0,1,0],np.array(X(col['ring']),float),1.,False,hair=0)
    # beak: upper and lower half
    bl,bd,bw=bl*f,bd*f,bw*f;b0=H+np.array([0,-hr*.10,hr*he*.72]);sp=g('spat',0.)
    for low in(0,1):
        P=[];N=[];ns=7;nj=7
        for j in range(nj):
            t=j/(nj-1);z=t*(bl+hr*.35)*(1-(.07+.13*min(1,hk))*low);k=(1-t)**.75 if not sp else (1-.55*t if t<.5 else .72+sp*math.sin((t-.5)*math.pi)*.9)*(1 if t<.999 else .55);w=bw*max(k,.03);dn=-hk*bd*.62*max(0,t-.45)**2/.3*(1 if not low else .5)-(g('bdrop',.0)*bl*t);h=bd*max((1-t)**.8 if not sp else (1-t)*.8+.16,.03)*(1. if not low else .55)
            for i in range(ns):an=math.pi*i/(ns-1);y=math.sin(an);x=math.cos(an);P.append(b0+np.array([x*w,dn+(y*h if not low else -y*h),z]));N.append([x,(y if not low else -y)+.02,.25])
        F=[]
        for j in range(nj-1):
            for i in range(ns-1):q=j*ns+i;F+=[[q,q+1,q+ns],[q+1,q+ns+1,q+ns]]
        P=np.array(P);N=unit(N);F=np.array(F);W=[0,0,1,0] if not low else [0,0,0,1];t=np.repeat(np.linspace(0,1,nj),ns);C=np.tile(np.array(X(col.get('bill',3)),float),(len(P),1))
        if 'billtip' in col:q=st(.72,.80,t)[:,None];C=C*(1-q)+q*np.array(X(col['billtip']))
        if 'billbase' in col:q=st(.42,.25,t)[:,None];C=C*(1-q)+q*np.array(X(col['billbase']))
        put(m,P,N,F,5,W,C,.9,True,hair=0,sides=(1,))
    # feet
    rt=g('rt',.018)*f*g('fat',1.);J=[(y*f if False else y,z) for y,z in m.J[1]];fx*=f;toe*=f;P,N,F=tube([(fx,J[2][0]+rt,J[2][1],rt*1.15),(fx,J[2][0]-rt,J[2][1]+rt*.2,rt*1.05),(fx,(J[2][0]+J[3][0])/2,(J[2][1]+J[3][1])/2,rt*.85),(fx,J[3][0],J[3][1],rt)],5);lg=np.tile(np.array(X(col.get('legs',3)),float),(len(P),1));put(m,P,N,F,1,[0,0,1,0],lg,.8,True,hair=0,parts=(1,2))
    tz=[(-.55,.92),(0.02,1.),(.55,.92)];tips=[np.array([fx+math.sin(q)*toe*l,rt*.45,J[3][1]+math.cos(q)*toe*l]) for q,l in tz]+[np.array([fx,rt*.45,J[3][1]-toe*.42])]
    for t in tips:
        b=np.array([fx,rt*.8,J[3][1]]);P,N,F=tube([(*b,rt*.85),(*(b*.45+t*.55+np.array([0,rt*.35,0])),rt*.62),(*t,rt*.22)],4);put(m,P,N,F,1,[0,0,0,1],np.tile(np.array(X(col.get('legs',3)),float),(len(P),1)),.8,False,hair=0,parts=(1,2))
    if g('web'):
        b=np.array([fx,rt*.9,J[3][1]]);P=np.array([b,tips[0],(tips[0]+tips[1])/2*.92+b*.08,tips[1],(tips[1]+tips[2])/2*.92+b*.08,tips[2]])+[0,rt*.1,0];F=np.array([[0,1,2],[0,2,3],[0,3,4],[0,4,5]]);put(m,P,np.tile([0,1.,0],(6,1)),F,1,[0,0,0,1],np.array(X(col.get('legs',3)),float),.8,True,hair=0,parts=(1,2))
    # tail feathers (part 11: they spread in flight)
    tr=tr*f;tl*=f;tw*=f;nrm=unit(np.cross(td,[1.,0,0])) ;nrm=nrm if nrm[1]>0 else -nrm;pair=list(range(tn//2+1))
    for i in reversed(range(tn//2)):
        q=(i+.5)/(tn/2);ang=q*g('fan',.34);l=tl*(1+fork*q*q if fork>=0 else 1+fork*q);d=unit(td*math.cos(ang)+np.array([1.,0,0])*math.sin(ang));w=tw/(tn/2)*g('tfw',1.15);Pn,Nn,Fn,T=leaf(tr+np.array([q*tw*.45,0,0])-td*tl*.12+nrm*(.0035*f*(tn/2-i)-q*q*tw*.42),d,l*1.12,w,nrm,4,.22 if g('tround',1) else .08,tipw=.45 if g('tround',1) else .12,curve=(g('tcurl',0.)*q,-.02,0))
        C=np.tile(np.array(X(col.get('tail',0) if not(i==0 and 'tailc' in col) else col['tailc'][1]),float),(len(Pn),1));ao=np.tile([.72,1.],len(Pn)//2)*(.75+.25*T)
        if 'tailtip' in col:k=st(1-col['tailtip'][0]-.10,1-col['tailtip'][0],T)[:,None];C=C*(1-k)+k*np.array(X(col['tailtip'][1]))
        if 'tailout' in col and i==tn//2-1:C[:]=X(col['tailout'])
        put(m,Pn,Nn,Fn,11,[1,0,0,0],C,ao,True)
    # wings
    S,ch,nrm_,slot=o['wing'];S*=f;ch*=f;sho=np.array(A(.27,ry*.42,rx*.62))*f;m.J[7]=(sho[0],sho[1],sho[2],sho[0]+S*.42);wy=sho[1]+S*.02;m.J[8]=(wy,sho[2]+S*g('fwd',.10));wr=np.array([sho[0]+S*.42,wy,sho[2]+S*g('fwd',.10)]);R=np.random.RandomState(5);sw=g('sweep',.10);np_,ns_=g('npr',9),g('nse',8)
    bw=lambda x:np.stack([1-st(sho[0]+S*.36,sho[0]+S*.50,x),st(sho[0]+S*.36,sho[0]+S*.50,x),0*x,0*x],1)
    cc=lambda k,d=0:np.array(X(col.get(k,d)),float)
    def feath(root,d,l,w,k,i,lay):
        Pn,Nn,Fn,T=leaf(root,d,l,w,(0,1,0),4,.22 if k=='sec' else .30 if not slot else .16,curve=(0,.05,-.04 if d[0]>.3 else 0),tipw=.55 if k=='sec' else .25,shape=(lambda t:min(1,.5+t*2)*(1-.50*st(.42,.62,t))*(1 if t<.86 else math.sqrt(max(0,1-((t-.86)/.14)**2))*.95+.05)) if slot and k=='prim' else None);Pn[:,1]+=lay*.0022*f;C=np.tile(cc(k),(len(Pn),1))
        if k=='prim' and 'primtip' in col:q=st(1-col['primtip'][0]-.12,1-col['primtip'][0],T)[:,None]*(i>=np_-col['primtip'][2]);C=C*(1-q)+q*np.array(X(col['primtip'][1]))
        if k=='prim' and 'primbase' in col:q=st(col['primbase'][0]+.08,col['primbase'][0]-.05,T)[:,None];C=C*(1-q)+q*np.array(X(col['primbase'][1]))
        if k=='sec' and 'sectip' in col:q=st(.80,.88,T)[:,None];C=C*(1-q)+q*np.array(X(col['sectip']))
        put(m,Pn,Nn,Fn,7,bw(Pn[:,0]),C,np.tile([.70,1.],len(Pn)//2)*(.7+.3*T),True,parts=(7,8),flow=d)
    pt=g('point',.8)
    for i in range(ns_):
        q=i/(ns_-1);root=sho*(1-q)+wr*q+np.array([0,0,-ch*.18]);root[0]=sho[0]*.75+(wr[0]-sho[0]*.75)*q;feath(root,(.10+.12*q,-.02,-1),ch*(.86+.06*q),S*.42/ns_*.92,'sec',i,i)
    for i in range(np_):
        q=i/(np_-1);ang=math.radians(74-(74-g('pang',10))*q**1.05);root=wr+np.array([S*.13*q,0,-ch*.16*(1-q)-S*sw*.10*q]);l=S*.45*(1-(1-q)*(.60 if pt>.5 else .42)-(0 if pt>.6 else .22*st(.70,1.,q)));l=max(l,ch*.86);feath(root,(math.cos(ang),0,-math.sin(ang)-sw*q),l,S*.036*g('pw',1.) if not slot else S*.040,'prim',i,-i+ns_)
    # covert sheet with a rounded front edge, top and bottom
    nx=9;prof=[(.16,-.010),(.20,.010),(.10,.034),(-.12,.030),(-.38,.012),(-.12,-.012),(.10,-.012)];P=[];C=[];AO=[]
    for i in range(nx):
        q=i/(nx-1);x=sho[0]*.55+(S*.60)*q;le=sho[2]+(wr[2]-sho[2])*min(1,q/.62)-(S*(.05+sw*.25))*max(0,(q-.62)/.38)**1.5;k=1-.80*st(.50,1.,q);yb=sho[1]+(wy-sho[1])*q
        for j,(dz,dy) in enumerate(prof):P.append([x,yb+dy*ch*2.0*k+.003*f,le+dz*ch*k*1.15]);e=st(.66,.80,q);cu=cc('cov') if j in(1,2,3,4) else cc('under',col.get('cov',0));C.append(cu*(1-e)+cc('prim')*e if 'primbase' not in col else cu);AO.append(1. if j<4 else .8)
    P=np.array(P);n=len(prof);F=[]
    for i in range(nx-1):
        for j in range(n):a_,b_=i*n+j,i*n+(j+1)%n;F+=[[a_,b_,a_+n],[b_,b_+n,a_+n]]
    F=np.array(F);N=np.tile([[0,-.3,1],[0,.8,.6],[0,1,.1],[0,1,-.1],[0,.5,-.4],[0,-1,0],[0,-1,.2]],(nx,1));put(m,P,N,F,7,bw(P[:,0]),np.array(C),np.array(AO),True,parts=(7,8),flow=(0,0,-1))
    # folded wing: three rows of feathers lying on the body (part 9: hidden in flight)
    wl=g('fw',1.02);XB=[None]*40
    def spot(u_,v_,off):
        h1=.50+.16*st(0,.25,u_)-.14*st(.55,1,u_);h0=.10-.62*st(0,.22,u_)+.34*st(.30,.62,u_)+.46*st(.60,1,u_)+g('low',0.);h1=max(h1,h0+.02);h=h1+(h0-h1)*v_;s_=.33-u_*wl;sb=max(s_,-.40);q=np.array(A(sb,ry*h,rx*1.1))*f;p1,n1=m.snap(q);p1=p1+n1*off*f
        if s_<sb:t=(sb-s_)/max(.05,wl-.73);b_=np.array(A(s_,ry*h,0))*f;p1=np.array([max(.010*f,p1[0]*(1-.78*min(1,t))),b_[1]+(p1[1]-q[1])*(1-min(1,t))+.012*f*t,b_[2]]);n1=unit(np.array([n1[0],n1[1]+.5*t,0]))
        return p1,n1
    def row(u0,u1,v0,v1,nf,k,off,seg=4,sk=.10):
        for i in range(nf):
            P=[];N=[];T=[];va,vb=v0+(v1-v0)*i/nf,v0+(v1-v0)*(i+1)/nf;ue=u1-sk*(i+.5)/nf*(1 if k!='prim' else -.6)-(sk*.6 if k=='prim' else 0)
            for j in range(seg+1):
                t=j/seg;uu=u0+(ue-u0)*t;c_=(va+vb)/2;w_=(vb-va)/2*1.10*(1 if t<.99 else .45)
                for sg in(-1,1):p1,n1=spot(uu,min(1,max(0,c_+sg*w_)),off+(.004 if sg<0 else 0)+.003*t);P.append(p1);N.append(n1);T.append(t)
            F=[]
            for j in range(seg):q=j*2;F+=[[q,q+2,q+1],[q+1,q+2,q+3]]
            T=np.array(T);kk={'cov':'fcov','sec':'fsec','prim':'fprim'}[k];C=np.tile(cc(kk,col.get(k,0)),(len(P),1))
            if k=='cov' and 'scap' in col and (va+vb)/2<col['scap'][0]:C=np.tile(np.array(X(col['scap'][1]),float),(len(P),1))
            if k=='cov' and 'covbar' in col:b=bands(T,(col['covbar'][0],.20))[:,None];C=C*(1-b)+b*np.array(X(col['covbar'][1]))
            if k=='sec' and 'fbar' in col:b=bands(T,*col['fbar'][1:])[:,None];C=C*(1-b)+b*np.array(X(col['fbar'][0]))
            if k=='prim' and 'primtip' in col and 'fprim' not in col:b=st(1-col['primtip'][0]*.7-.1,1-col['primtip'][0]*.7,T)[:,None];C=C*(1-b)+b*np.array(X(col['primtip'][1]))
            put(m,np.array(P),np.array(N),np.array(F),9,None,C,np.tile([1.,.62],seg+1)*np.where(T>.9,1.,.92),True,hair=.2)
    row(.46,1.,.0,1.,4,'prim',.010,4);row(.26,.76,.0,.80,5,'sec',.021,4);row(.0,.46,.0,1.,6,'cov',.028,4,.06)
    def paint(q):
        P,N=q['P'],q['N'];n=len(P);C=np.zeros((n,5));h=q['W'][:,2]+q['W'][:,3];nk=q['W'][:,0]+q['W'][:,1];five=q['part']==5;z=((P-c*f)@a)/f;up=N[:,1];w=(noise(P/f,9,4)-.5)*.10;d=(P-H)/hr;hd=five*st(.35,.7,h);ne=five*(1-hd)*st(.3,.6,nk+h);bo=1-np.clip(hd+ne,0,1);R_={}
        def lay(k,mask):
            nonlocal C
            if k is None:return
            mk=np.clip(mask,0,1)[:,None];C=C*(1-mk);C[:,int(k)]+=mk[:,0]
        side=np.abs(N[:,0]);lay(0,np.ones(n));gt=col.get;by=((P-c*f)@u)/(ry*f)
        lay(gt('back'),bo*st(.10,.45,by+w));lay(gt('belly'),bo*st(.05,-.25,by+w*2));lay(gt('breast'),bo*st(.10,.26,z+w)*st(.50,.15,by));lay(gt('vent'),bo*st(-.30,-.42,z+w)*st(.3,-.05,by));lay(gt('rump'),bo*st(-.34,-.46,z+w)*st(.05,.4,by));lay(gt('flank'),bo*st(.30,.05,by+w)*st(-.70,-.35,by)*st(.30,.2,z)*st(-.42,-.3,z))
        lay(gt('neck'),ne);lay(gt('nape'),ne*st(-.1,.35,up+w*3));lay(gt('throat'),ne*st(.25,-.2,up+w*3)*st(-.3,.2,N[:,2]));lay(gt('ruffc'),st(.02*f,0,q['tag']('ruff')-.02*f));lay(gt('nbase'),ne*st(.45,.25,h+q['W'][:,1]*.6))
        if 'collar' in col:lay(col['collar'][0],ne*bands(q['W'][:,1]+h,(col['collar'][1],col['collar'][2])))
        if 'npatch' in col:lay(col['npatch'],ne*st(.45,.75,side)*bands(q['W'][:,1]+h,(.45,.35)))
        lay(gt('head'),hd);lay(gt('crown'),hd*st(.30,.50,d[:,1]+w));lay(gt('cheek'),hd*st(.45,.75,np.abs(d[:,0])/.95)*st(.25,.0,d[:,1])*st(-.75,-.5,d[:,1])*st(-.6,-.3,d[:,2]));lay(gt('chin'),hd*st(-.30,-.55,d[:,1]+w));fz_=gt('facez',(.30,.60));lay(gt('face'),hd*st(*fz_,d[:,2]+w)*st(1.1,.6,d[:,1]));lay(gt('brow'),hd*st(.42,.62,d[:,2]+w)*st(-.1,.1,d[:,1])*st(.75,.5,d[:,1]));lay(gt('lore'),hd*st(.45,.7,d[:,2])*st(.45,.2,np.abs(d[:,1]-.10)));lay(gt('stripe'),hd*st(.20,.10,np.abs(d[:,1]-.17-w*.3)));lay(gt('shield'),hd*st(.62,.78,d[:,2])*st(.20,.0,np.abs(d[:,0])-.20)*st(-.1,.1,d[:,1]));lay(gt('strap'),hd*st(-.02,-.18,d[:,1])*st(.35,.1,d[:,2])*st(-.8,-.55,d[:,2]))
        lay(gt('drumc'),st(.02*f,0,q['tag']('drum'))*(q['part']!=5)*st(.1,-.15,by+.6));er=np.linalg.norm(np.c_[np.abs(P[:,0]),P[:,1:]]-m.eyes[0][0],axis=1)/m.eyes[0][1];lay(gt('eyepatch'),st(2.3,1.7,er+w*4))
        return C[:,1:],np.full(n,.30)*(1-C[:,3]*.5)
    m.paint=paint;return m
def bands(x,*p):
    o=0
    for a,b in p:o=np.maximum(o,st(a-.75*b,a-.35*b,x)*(1-st(a+.35*b,a+.75*b,x)))
    return o
D=dict
small_=D(pitch=.42,r=(.27,.29),head=(.60,.12,.205),bill=(.17,.055,.050,.0),leg=(.18,.30,.20),tail=(.55,.13,10,0),wing=(1.45,.50,0,False),rt=.012)
def S(base,**k):o=dict(base);o.update(k);return o
crowb=D(pitch=.30,r=(.235,.255),head=(.62,.17,.165),bill=(.24,.066,.045,.35),leg=(.22,.26,.20),tail=(.52,.17,12,-.12),wing=(1.62,.62,0,True),rt=.017,eye=(.74,.16,.40,.17),drum=.42)
duck=D(pitch=.08,r=(.25,.21),head=(.55,.27,.125),bill=(.18,.050,.060,.0),spat=.25,leg=(.12,.13,.18),tail=(.24,.13,10,0),wing=(1.12,.38,0,False),web=True,rt=.018,nr=(.15,.095),eye=(.78,.20,.28,.20),sweep=.25,pang=6,fw=.90,fz=-.06,shape=[(-.56,.20,.10),(-.40,.60,.04),(-.12,.98,0),(.16,1.0,-.02),(.36,.80,-.03),(.46,.50,.0)])
goose=D(pitch=.14,r=(.215,.215),head=(.62,.54,.088),bill=(.13,.050,.038,.0),spat=.06,leg=(.16,.17,.16),tail=(.24,.13,12,0),wing=(1.20,.40,0,False),web=True,rt=.018,nr=(.150,.062),nmid=(.30,.50),eye=(.78,.22,.20,.17),sweep=.18,fw=.98,fz=-.04,drum=.36)
rapt=D(pitch=.30,r=(.215,.225),head=(.56,.13,.150),bill=(.10,.066,.045,1.),leg=(.26,.20,.16),tail=(.62,.17,12,0),wing=(1.90,.62,0,True),rt=.022,eye=(.70,.20,.45,.22),drum=.52,npr=10,nse=11,lid=.12)
BIRDS=D(
 woodpigeon=(.245,S(small_,pitch=.18,r=(.265,.285),head=(.58,.20,.120),bill=(.10,.034,.030,.25),leg=(.15,.14,.16),tail=(.60,.16,12,0),wing=(1.40,.50,0,False),rt=.018,nr=(.19,.095),sweep=.18),D(breast=1,belly=1,npatch=2,primtip=(.55,4,9),primbase=(.22,2),tailtip=(.25,4),legs=3,bill=3,nape=0,fprim=4)),
 pigeon=(.205,S(small_,pitch=.26,r=(.250,.275),head=(.57,.24,.130),bill=(.11,.032,.030,.2),leg=(.16,.17,.17),tail=(.48,.15,12,0),wing=(1.45,.50,0,False),rt=.019,nr=(.18,.105),sweep=.18),D(neck=2,head=1,cov=4,sec=4,fbar=(1,(.42,.16),(.72,.18)),prim=4,primtip=(.45,1,9),tailtip=(.22,1),bill=1,legs=3)),
 crow=(.285,crowb,D()),rook=(.275,S(crowb,bill=(.27,.055,.040,.1),drum=.55),D(face=1,facez=(.50,.78),bill=3)),
 magpie=(.205,S(crowb,low=.10,r=(.235,.255),bill=(.19,.060,.042,.3),tail=(1.12,.15,12,-.55),wing=(1.40,.56,0,True),leg=(.22,.30,.20)),D(belly=1,cov=1,sec=2,prim=1,primtip=(.30,0,9),tail=2,flank=1,fcov=0,scap=(.34,1),fprim=0)),
 jackdaw=(.215,S(crowb,head=(.58,.17,.165),bill=(.15,.052,.040,.2)),D(nape=1,neck=1)),
 robin=(.088,S(small_,r=(.300,.320),head=(.55,.10,.225),bill=(.13,.036,.034,.05),leg=(.16,.34,.20),eye=(.76,.12,.40,.27)),D(breast=2,throat=2,face=2,chin=2,belly=4,vent=4,crown=None)),
 blackbird=(.145,S(small_,pitch=.36,r=(.255,.275),head=(.60,.13,.180),bill=(.20,.048,.042,.1),tail=(.70,.15,12,0)),D(ring=3)),
 bluetit=(.074,S(small_,r=(.300,.315),head=(.54,.10,.235),bill=(.10,.045,.040,.05),leg=(.16,.28,.20),tail=(.58,.12,10,0)),D(belly=1,breast=1,flank=1,head=4,crown=2,stripe=3,chin=3,cov=2,sec=2,prim=2,tail=2,covbar=(.55,4),npatch=4,nape=4)),
 sparrow=(.090,S(small_,r=(.290,.310),head=(.55,.10,.225),bill=(.13,.066,.058,.1),leg=(.16,.26,.20)),D(belly=1,breast=1,flank=1,crown=2,cheek=1,chin=3,throat=3,covbar=(.55,4))),
 starling=(.130,S(small_,pitch=.40,r=(.265,.280),head=(.60,.14,.185),bill=(.24,.044,.038,.0),leg=(.18,.30,.22),tail=(.36,.13,12,0),wing=(1.40,.44,0,False)),D()),
 parakeet=(.165,S(small_,pitch=.46,r=(.225,.240),head=(.60,.13,.190),bill=(.13,.100,.062,1.2),leg=(.14,.13,.18),tail=(1.45,.10,12,-.72),wing=(1.45,.42,0,False),tround=0),D(belly=1,breast=1,collar=(2,.85,.16),chin=4)),
 pheasant=(.340,S(small_,pitch=.20,r=(.240,.255),head=(.62,.42,.092),bill=(.095,.036,.030,.5),leg=(.22,.24,.17),tail=(1.55,.10,14,-.78),wing=(1.10,.50,0,False),rt=.017,nr=(.150,.070),nmid=(.24,.46),tround=0,tang=.02,drum=.50),D(head=2,neck=2,face=1,cheek=1,collar=(4,.22,.20),bill=3)),
 greenpecker=(.205,S(small_,pitch=.50,r=(.230,.245),head=(.62,.13,.170),bill=(.28,.050,.042,.0),leg=(.18,.18,.20),tail=(.52,.13,10,-.3)),D(crown=2,lore=3,belly=1,breast=1,rump=1)),
 gull=(.225,S(duck,pitch=.12,r=(.205,.215),head=(.60,.20,.125),bill=(.15,.034,.028,.15),spat=0.,leg=(.16,.20,.17),tail=(.36,.15,12,0),wing=(1.95,.46,0,False),nr=(.150,.098),fw=1.12,longw=True,point=1.,rt=.014,sweep=.22),D(head=2,back=1,cov=1,sec=1,prim=0,primtip=(.16,4,5),under=0,nape=None)),
 seagull=(.330,S(duck,pitch=.12,r=(.205,.215),head=(.61,.20,.130),bill=(.175,.052,.034,.5),spat=0.,leg=(.16,.20,.17),tail=(.38,.15,12,0),wing=(1.98,.46,0,False),nr=(.155,.105),fw=1.12,longw=True,point=1.,rt=.015,sweep=.20,rim=.25),D(back=1,cov=1,sec=1,prim=1,primtip=(.42,2,5),under=0,legs=4,sectip=0)),
 heron=(.40,S(goose,pitch=.42,r=(.170,.190),head=(.80,.92,.074),bill=(.34,.046,.030,.0),spat=0.,leg=(.62,.62,.24),tail=(.34,.13,12,0),wing=(2.15,.78,0,True),web=False,nr=(.105,.050),nmid=(.56,.36),crest=[(0,-.25,3.6)],rt=.018,drum=.34,npr=10,nse=11,tfol=1.),D(head=1,neck=1,crown=None,stripe=2,belly=1,prim=2,sec=4,bill=3,cov=0,fsec=0)),
 owl=(.230,S(small_,pitch=.95,r=(.300,.290),head=(.60,.02,.270),hel=.92,bill=(.050,.060,.040,1.),leg=(.12,.13,.16),tail=(.48,.16,12,0),wing=(1.90,.78,0,True),disc=True,eye=(.40,.08,.72,.20),efwd=1.2,rt=.026,nr=(.25,.24),lid=.02,drum=.62,nse=10),D(face=1,breast=1,belly=1)),
 swift=(.092,S(small_,pitch=.05,r=(.225,.200),head=(.52,.03,.175),bill=(.070,.030,.050,.2),leg=(.05,.05,.08),tail=(.62,.11,10,.45),wing=(2.35,.34,0,False),point=1.,sweep=.75,pang=2,pw=.75,fw=1.75,longw=True,rt=.010),D(chin=4)),
 swallow=(.088,S(small_,pitch=.10,r=(.225,.215),head=(.54,.06,.185),bill=(.085,.030,.050,.1),leg=(.07,.07,.10),tail=(.62,.11,12,1.30),wing=(1.95,.42,0,False),point=1.,sweep=.50,pang=4,pw=.8,fw=1.45,longw=True,rt=.009,tround=0),D(belly=1,breast=1,vent=1,throat=2,chin=2,brow=2,collar=(0,.45,.22),under=1)),
 redkite=(.36,S(rapt,r=(.190,.195),head=(.58,.11,.130),tail=(1.00,.20,12,.50),wing=(2.35,.70,0,True),tround=0,pitch=.12,fan=.42),D(head=1,neck=1,prim=2,primbase=(.42,4),sec=2,tail=0,under=0,legs=3,bill=2)),
 buzzard=(.33,S(rapt,tail=(.56,.22,12,0),wing=(1.95,.78,0,True),pitch=.30),D(breast=1,prim=1,primtip=(.40,2,10),sec=1,sectip=2,under=0,tail=1,tailtip=(.16,2),legs=3,bill=2,cov=0,fsec=0,fprim=2)),
 kestrel=(.195,S(rapt,r=(.200,.215),tail=(.88,.13,12,0),wing=(1.80,.48,0,False),npr=10,point=1.,sweep=.22,pitch=.55,head=(.58,.10,.165)),D(head=4,breast=1,belly=1,prim=2,sec=2,under=1,tail=4,tailtip=(.12,2),legs=3,bill=2,lore=None)),
 mallard=(.42,duck,D(head=2,neck=2,collar=(4,.35,.18),nbase=1,breast=1,back=1,vent=2,flank=0,cov=1,sec=2,sectip=4,prim=1,tail=4,under=4,fsec=0,fcov=0,fprim=1,fbar=(2,(.80,.14)))),
 coot=(.29,S(duck,spat=0.,bill=(.13,.062,.040,.1),leg=(.16,.20,.30),web=False,head=(.55,.20,.120)),D(shield=3,bill=3,legs=1)),
 moorhen=(.26,S(duck,spat=0.,bill=(.12,.050,.036,.1),leg=(.18,.24,.30),web=False,head=(.56,.22,.110),tang=.25),D(shield=2,bill=2,billtip=3,flank=None,vent=4)),
 grebe=(.38,S(duck,spat=0.,r=(.205,.180),bill=(.20,.030,.024,.0),head=(.58,.52,.088),nr=(.100,.052),nmid=(.26,.42),crest=[(0,.95,1.0)],ruff=True,tail=(.10,.08,6,0),leg=(.12,.13,.20)),D(neck=1,nape=0,breast=1,belly=1,head=1,crown=4,ruffc=2,sec=1)),
 tufted=(.33,S(duck,head=(.52,.20,.130),bill=(.15,.050,.056,.0),crest=[(0,-.35,2.0)]),D(flank=4,belly=4,sec=4)),
 swan=(.80,S(goose,pitch=.06,r=(.225,.235),head=(.60,.78,.072),bill=(.13,.040,.036,.1),nmid=(.26,.62),nr=(.115,.048),leg=(.12,.13,.17),wing=(1.35,.42,0,False),fw=1.02,shape=[(-.60,.16,.14),(-.42,.62,.06),(-.12,1.0,.02),(.16,1.02,0),(.36,.80,-.02),(.46,.50,.02)]),D(lore=2,legs=2,billbase=2)),
 canada=(.50,goose,D(neck=2,head=2,strap=4,nbase=1,breast=1,vent=4,belly=1,bill=2,legs=2,prim=2,tail=2)),
 greylag=(.48,S(goose,bill=(.135,.060,.040,.0),nr=(.150,.072),head=(.62,.48,.092)),D(breast=1,belly=1,vent=4,sectip=4,tailtip=(.2,4))),
 egyptian=(.42,S(goose,head=(.60,.46,.092),leg=(.18,.24,.16)),D(neck=1,head=1,eyepatch=2,belly=1,collar=(2,.30,.12),cov=4,sec=2,prim=3,tail=3,back=2)),
 chick=(.16,S(duck,pitch=.20,r=(.330,.310),head=(.50,.34,.235),bill=(.17,.055,.065,.0),spat=.15,tail=(.10,.10,4,0),wing=(.60,.25,0,False),fw=.45,nr=(.22,.19),leg=(.14,.20,.24),eye=(.80,.10,.40,.17),near=1100),D(belly=1,breast=1,head=4,crown=2,neck=4,nape=2,stripe=2)))
def make_bird(n):
    B,o,c=BIRDS[n];return bird(n,B,dict(o),dict(c))
BPAL=dict(woodpigeon=[(142,148,164),(190,154,162),(236,236,234),(222,150,110),(56,58,66)],pigeon=[(134,140,154),(58,60,70),(70,92,84),(206,104,104),(168,172,182)],crow=[(26,26,31),(26,26,31),(26,26,31),(22,22,24),(26,26,31)],rook=[(25,25,33),(158,152,150),(25,25,33),(60,58,58),(25,25,33)],magpie=[(20,21,27),(240,240,238),(28,62,92),(22,22,24),(240,240,238)],jackdaw=[(34,34,40),(116,118,126),(34,34,40),(24,24,26),(34,34,40)],robin=[(122,98,68),(122,98,68),(216,98,44),(44,36,30),(222,216,206)],blackbird=[(24,24,26),(24,24,26),(24,24,26),(238,166,34),(24,24,26)],bluetit=[(112,140,92),(238,212,76),(62,110,190),(34,36,48),(238,240,240)],sparrow=[(134,96,64),(184,174,162),(118,114,110),(36,32,28),(232,226,214)],starling=[(34,36,42),(34,36,42),(34,36,42),(222,186,84),(220,206,170)],parakeet=[(92,176,66),(138,200,96),(206,92,104),(200,46,44),(28,30,28)],pheasant=[(172,96,42),(196,40,38),(28,72,58),(206,186,146),(232,228,218)],greenpecker=[(112,140,74),(206,206,110),(196,36,40),(52,52,54),(112,140,74)],gull=[(240,240,240),(174,180,190),(64,50,44),(172,40,38),(28,28,32)],seagull=[(244,244,242),(164,174,188),(26,28,32),(236,190,50),(224,176,164)],heron=[(146,152,162),(232,232,230),(34,36,44),(214,164,64),(106,112,124)],owl=[(124,88,58),(196,168,130),(84,58,40),(190,170,110),(124,88,58)],swift=[(46,41,38),(46,41,38),(46,41,38),(32,30,28),(158,150,140)],swallow=[(28,38,72),(238,224,200),(150,52,38),(32,30,30),(28,38,72)],redkite=[(160,78,44),(204,196,186),(38,30,28),(222,176,60),(226,218,208)],buzzard=[(104,76,52),(206,190,166),(44,36,32),(222,184,70),(104,76,52)],kestrel=[(172,100,60),(222,196,154),(46,40,40),(222,184,70),(136,142,156)],mallard=[(178,178,172),(108,72,52),(28,96,60),(214,178,60),(236,234,228)],coot=[(32,32,36),(120,128,96),(32,32,36),(240,238,232),(32,32,36)],moorhen=[(44,42,46),(44,42,46),(204,44,34),(214,200,70),(236,234,228)],grebe=[(112,98,84),(232,228,220),(176,92,44),(200,124,116),(40,34,34)],tufted=[(28,28,32),(28,28,32),(28,28,32),(134,146,166),(238,238,236)],swan=[(244,244,240),(244,244,240),(28,26,26),(224,112,44),(244,244,240)],canada=[(124,106,88),(184,168,148),(28,26,26),(28,26,26),(238,236,230)],greylag=[(130,120,108),(166,156,142),(96,88,80),(226,132,66),(236,232,226)],egyptian=[(184,158,126),(204,184,156),(126,66,44),(204,134,128),(236,232,226)],chick=[(108,86,52),(226,204,110),(70,56,36),(58,52,46),(230,208,116)])
