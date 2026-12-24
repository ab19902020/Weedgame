def cline(s):   # from the wrist up: a soft corner at the elbow
    s=np.asarray(s);r=.07;p=np.where((s<Lf)[...,None],W0+fv*s[...,None],E0-up*(s-Lf)[...,None]);k=np.abs(s-Lf)<r;t=(s-Lf+r)/(2*r);a,b=E0-fv*r,E0-up*r;q=((1-t)**2)[...,None]*a+(2*t*(1-t))[...,None]*E0+(t*t)[...,None]*b;return np.where(k[...,None],q,p)
rr=[(0,31.0,24.5),(6,31.6,25),(50,34,28),(56,37.5,31.5),(66,43,37.5),(90,45,40),(150,46,43),(230,50,48),(300,55,54),(420,61,60),(600,66,64),(760,70,68)]
rs,ra,rb=[np.array(x)*mm for x in zip(*rr)]
CUF=54*mm
def shape(u,s):   # u 0..1 round, s metres up from the cuff's mouth: radius and colour and roughness
    th=u*2*np.pi;c,q=np.cos(th),np.sin(th);a,b=np.interp(s,rs,ra),np.interp(s,rs,rb);R=1/np.sqrt((c/a)**2+(q/b)**2);sm=s/mm;x3=np.stack([c*1.3,q*1.3,sm/46],-1)
    above=ss(56,64,sm);h=0*u
    # gathers above the cuff, then slanting folds, and the elbow's creases
    g=np.cos(th*13+2.2*N1(np.stack([c*1.1,q*1.1,sm*0+5],-1)))*.5+np.cos(th*21+3*N2(np.stack([c,q,0*sm+2],-1)))*.3;h+=above*np.exp(-np.maximum(sm-60,0)/24)*g*1.5
    h+=above*2.6*np.exp(-((sm-72)/9)**2)
    for k,(per,ang,amp,sd) in enumerate([(62,.8,2.6,11),(44,-1.1,1.7,12)]):
        w=(sm+ang*22*np.sin(th+k*2.1)+15*fbm(x3+sd,N2,3))/per;f=w-np.floor(w);rd=np.where(f<.32,f/.32,(1-f)/.68);rd=rd*rd*(3-2*rd);mask=ss(-.35,.35,N3(np.stack([c*.9+sd,q*.9,sm/60],-1)));h+=above*amp*(rd-.45)*mask
    el=np.exp(-((s-Lf)/(.075))**2);w=(sm+9*np.sin(2*th+1)+8*fbm(x3*1.7+3,N1,3))/21;f=w-np.floor(w);rd=np.where(f<.4,f/.4,(1-f)/.6);h+=el*3.0*(rd*rd*(3-2*rd)-.5)*(.45+.55*np.cos(th-2.4))
    fine=above*(.10*fbm(x3*5,N1,3)+.05*N2(np.stack([c*40,q*40,sm/1.2],-1)))
    # the ribbed cuff: ribs, its mouth rolled in, the seam it is sewn on with
    cf=1-ss(53,55.5,sm);rib=np.cos(th*46);fine=fine+cf*(.62*np.sign(rib)*np.abs(rib)**.6*ss(1.0,5,sm)+.18*np.cos(sm*2*np.pi/1.7));h=h-1.7*np.exp(-((sm-55.5)/1.6)**2)-cf*2.2*ss(3.5,0,sm)
    # piping along the back of the arm
    ph=(u-.25+.5)%1-.5;arc=ph*2*np.pi*R/mm;pp=above*np.exp(-(arc/1.9)**4);fine=fine+1.25*pp-.5*above*np.exp(-((np.abs(arc)-3.2)/.8)**2);st=above*np.exp(-((np.abs(arc)-6.0)/.55)**2)*(np.cos(sm*2*np.pi/3.1)>-.3);fine=fine+.12*st
    col=np.array([.315,.098,.122])*(1+.07*fbm(x3*2.3+4,N3,3))[...,None];col=col*(1-.18*np.clip(-h/2.5,0,1))[...,None];col=np.where((cf>.5)[...,None],np.array([.245,.078,.098])*(1+.13*rib*ss(1,5,sm))[...,None],col);col=col+(np.array([.86,.85,.83])-col)*np.clip(pp*1.15,0,1)[...,None];col=col*(1-.35*above*np.exp(-((np.abs(arc)-3.1)/.8)**2))[...,None];col=col+st[...,None]*.05
    return R+h*mm,fine*mm,col,np.where(cf>.5,.86,.60+.05*fbm(x3*6,N2,2))-.0*pp,np.clip(1-.30*np.clip(-h/2.2,0,1)-.45*np.exp(-((sm-55.5)/1.8)**2),0,1)
# frames along the sleeve: "out" is the back of the hand side
bk=nrm(-(Rt@sw(PN)));sd0=None
def surf(u,s,hi):
    p=cline(s);e=1e-3;t=nrm(cline(s+e)-cline(s-e));o=nrm(bk-t*(t@bk)[...,None]);sd=np.cross(t,o);R,f,col,ro,aoc=shape(u,s);x_=np.clip((s-tot+75*mm)/(75*mm),0,.99995);R=R*np.sqrt(1-x_*x_);f=f*(x_<=0);th=u*2*np.pi;return p+(sd*np.cos(th)[...,None]+o*np.sin(th)[...,None])*(R+(f if hi else 0))[...,None],col,ro,aoc
START=-6*mm   # the cuff's mouth sits a touch towards the hand
sv=np.r_[np.linspace(0,8,5),np.linspace(14,54,7),np.linspace(57,100,12),np.linspace(106,tot/mm,NV-24+1)]*mm;NV=len(sv)-1
u_,s_=np.meshgrid(np.linspace(0,1,NU+1),sv);LP=surf(u_,s_,False)[0]+fo*START;LN=np.cross(np.gradient(LP,axis=1),np.gradient(LP,axis=0));
def gn(X,u,s,hi):   # normals by small steps
    e=2e-4;return nrm(np.cross(surf(u+e,s,hi)[0]-surf(u-e,s,hi)[0],surf(u,s+4e-4,hi)[0]-surf(u,s-4e-4,hi)[0]))
cen=cline(s_)+fo*START;LN=gn(None,u_,s_,False);sg=np.sign(((LP-cen)*LN).sum(-1).mean());LN*=sg
# texture rows spread so the cuff gets a good share
vt=np.interp(sv,[0,60*mm,Lf,tot],[0,.26,.80,1]);tv=(np.arange(TV)+.5)/TV;tu=(np.arange(TU)+.5)/TU;SS=np.interp(tv,vt,sv);uu,su=np.meshgrid(tu,SS)
hp,col,ro,aoc=surf(uu,su,True);nh=gn(None,uu,su,True)*sg
# the low mesh's normals and gradients at each texel
fi=np.interp(su[:,0],sv,np.arange(NV+1));i0=np.minimum(fi.astype(int),NV-1);ft=(fi-i0)[:,None,None];fj=tu*NU;j0=np.minimum(fj.astype(int),NU-1);fu=(fj-j0)[None,:,None]
g=lambda A,a,b:A[a][:,b];nlw=nrm((g(LN,i0,j0)*(1-fu)+g(LN,i0,j0+1)*fu)*(1-ft)+(g(LN,i0+1,j0)*(1-fu)+g(LN,i0+1,j0+1)*fu)*ft)
du=(g(LP,i0,j0+1)-g(LP,i0,j0))*NU;dv=(g(LP,i0+1,j0)-g(LP,i0,j0))/(vt[i0+1]-vt[i0])[:,None,None];n_=np.cross(du,dv);A2=(n_*n_).sum(-1,keepdims=True);Gu,Gv=np.cross(dv,n_)/A2,np.cross(n_,du)/A2
nt2=tangent(nh.reshape(-1,3),nlw.reshape(-1,3),Gu.reshape(-1,3),Gv.reshape(-1,3)).reshape(TV,TU,3);print('sleeve normal z',np.percentile(nt2[...,2],[1,50]).round(3))
fl=lambda A:Image.fromarray((np.clip(A,0,1)[::-1]*255+.5).astype(np.uint8))
CA,CN,CO=fl(col).resize((TU,TV)),fl(nt2*.5+.5),fl(np.stack([aoc,ro,0*ro],-1));CA.save('sl_c.png');CN.save('sl_n.png')
SP=LP.reshape(-1,3);SNr=LN.reshape(-1,3);SU=np.stack([u_,np.repeat(vt[:,None],NU+1,1)],-1).reshape(-1,2);k=np.arange(NV)[:,None]*(NU+1)+np.arange(NU);SQ=np.stack([k,k+1,k+NU+2,k+NU+1],-1).reshape(-1,4);ST=tris(SQ)
fn=np.cross(SP[ST[:,1]]-SP[ST[:,0]],SP[ST[:,2]]-SP[ST[:,0]]);ST=ST if (fn*SNr[ST[:,0]]).sum(1).mean()>0 else ST[:,::-1]
