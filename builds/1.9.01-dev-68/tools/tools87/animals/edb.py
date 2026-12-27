s=open('birds.py').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:60]);s=s.replace(a,b)
rep("dn=-hk*bd*2.2*max(0,t-.55)**2/.2","dn=-hk*bd*.62*max(0,t-.45)**2/.3*(1 if not low else .5)")
rep("z=t*(bl+hr*.35)*(1-.07*low)","z=t*(bl+hr*.35)*(1-(.07+.13*min(1,hk))*low)")
# smooth neck: a curve instead of two straight pieces
a=s.index("    pts=[(*n0,q0[0],q0[0]*1.05)");b=s.index("m.ell(tuple(H),(hr*.92")
s=s[:a]+"""    hb=H+[0,-hr*.25,-hr*.25];cn=2*mid-(n0+hb)/2;pts=[]
    for i in range(6):
        t=i/5;p_=n0*(1-t)**2+cn*2*t*(1-t)+hb*t*t;r_=q0[0]+(q0[1]-q0[0])*st(0,.85,t);pts.append((*p_,r_,r_*(1.05-.05*t)))
    m.chain(pts,5,(1,1,1,2,2),.10,tag='neck');"""+s[b:]
# rounder feather tips
rep("*(1 if t<1-tipr else math.sqrt(max(0,1-((t-1+tipr)/tipr)**2))*.95+.05)","*(1 if t<1-tipr else math.sqrt(max(0,1-((t-1+tipr)/tipr)**2))*(1-tipw)+tipw)")
rep("curve=(0,0,0),shape=None):","curve=(0,0,0),shape=None,tipw=.08):")
rep("4,.30 if not slot else .16,curve=(0,.05,-.04 if d[0]>.3 else 0),","4,.22 if k=='sec' else .30 if not slot else .16,curve=(0,.05,-.04 if d[0]>.3 else 0),tipw=.55 if k=='sec' else .25,")
rep("nrm,4,.22 if g('tround',1) else .08,","nrm,4,.22 if g('tround',1) else .08,tipw=.45 if g('tround',1) else .12,")
# covert sheet: thin at the hand, and the hand takes the colour of the long feathers
rep("k=1-.66*st(.55,1.,q)","k=1-.80*st(.50,1.,q)")
rep("C.append(cc('cov') if j in(1,2,3,4) else cc('under',col.get('cov',0)))","e=st(.66,.80,q);cu=cc('cov') if j in(1,2,3,4) else cc('under',col.get('cov',0));C.append(cu*(1-e)+cc('prim')*e if 'primbase' not in col else cu)")
# folded wing: three clean rows of feathers lying on the body
a=s.index("    # folded wing: covert shield");b=s.index("    def paint(q):")
s=s[:a]+"""    # folded wing: three rows of feathers lying on the body (part 9: hidden in flight)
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
    row(.46,1.,.0,1.,4,'prim',.010,4);row(.26,.76,.0,.86,5,'sec',.019,4);row(.0,.46,.0,1.,6,'cov',.028,4,.06)
"""+s[b:]
rep("fbar=1,prim=4","fbar=(1,(.42,.16),(.72,.18)),prim=4")
rep("magpie=(.205,S(crowb,","magpie=(.205,S(crowb,low=.10,");rep("tail=2,flank=1)),","tail=2,flank=1,fcov=0,scap=(.34,1),fprim=0)),")
rep("cov=1,sec=2,sectip=4,prim=1,tail=4,under=4)","cov=1,sec=2,sectip=4,prim=1,tail=4,under=4,fsec=0,fcov=0,fprim=1,fbar=(2,(.80,.14)))")
rep("npr=10,nse=11)\nBIRDS","npr=10,nse=11,lid=.12)\nBIRDS")
rep("prim=2,sec=4,bill=3,cov=0)","prim=2,sec=4,bill=3,cov=0,fsec=0)")
open('birds.py','w').write(s)
