# fleet.py [keys] : five airliners, each its own shape. x to the nose, y up, z to the right wing; y=0 is the middle of the fuselage, x=0 the point the plane turns about.
# -> www/props/air/<key>.bin + fleet.json (parts, hinges, wheels, windows). Painted by livery.py.
import numpy as np,math,json,os,sys,time
T0=time.time();say=lambda *a:print('%4.0fs'%(time.time()-T0),*a,flush=True);V=lambda *a:np.array(a,float);S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=S+'/game57/assets/www/props/air';os.makedirs(OUT,exist_ok=True)
# L length, W,H half width/height, tip nose drop, xn nose x, axis height over the ground, wing: root x (leading edge), y, chords, span/2, kink, sweep back, dihedral; engines (z,x of the lip,y,radius,length)
F={
 'sleazy':dict(L=33.8,W=1.975,H=2.07,xn=13.6,ax=3.62,wing=dict(x=4.6,y=-1.15,c=(6.9,3.9,1.55),b=17.0,k=5.9,sw=(3.05,7.6),dih=.088,flex=.55),tip='fence',eng=[(5.75,6.0,-2.0,1.12,3.9)],tail=dict(x=-13.4,h=6.2,c=(5.4,1.9),sw=5.0),hs=dict(x=-15.1,y=.62,c=(3.7,1.35),b=6.2,sw=3.0),gear=dict(n=(10.6,.38),m=(-1.55,3.8,.58),bog=1),win=dict(p=.533,y=.52,a=9.6,b=-13.0),doors=[(9.95,.0),(-14.0,.0)],exits=[1.2,.2]),
 'ruin':dict(L=39.5,W=1.88,H=2.0,xn=17.2,ax=3.18,wing=dict(x=5.2,y=-1.2,c=(7.6,4.2,1.6),b=17.15,k=5.4,sw=(3.35,8.1),dih=.10,flex=.5),tip='blend',eng=[(4.85,6.7,-1.55,1.08,3.7)],tail=dict(x=-15.9,h=6.9,c=(6.4,1.75),sw=5.7),hs=dict(x=-18.2,y=.75,c=(3.9,1.25),b=7.1,sw=3.6),gear=dict(n=(13.4,.34),m=(-1.6,2.86,.56),bog=1),win=dict(p=.508,y=.50,a=13.0,b=-16.6),doors=[(13.6,.0),(-17.3,.0)],exits=[1.5,.55]),
 'pui':dict(L=56.7,W=2.88,H=2.97,xn=24.6,ax=4.95,wing=dict(x=9.4,y=-1.75,c=(12.2,6.6,1.25),b=28.6,k=9.6,sw=(5.8,15.6),dih=.10,flex=2.3),tip='rake',eng=[(9.75,11.4,-2.75,1.78,5.6)],tail=dict(x=-22.6,h=9.2,c=(9.0,2.7),sw=8.4),hs=dict(x=-24.6,y=1.2,c=(6.0,2.0),b=9.9,sw=5.4),gear=dict(n=(18.4,.52),m=(-2.3,4.9,.70),bog=2),win=dict(p=.62,y=.66,a=19.4,b=-23.6),doors=[(20.2,.0),(8.6,.0),(-10.6,.0),(-24.4,.0)],exits=[]),
 'brutish':dict(L=70.7,W=3.25,H=3.35,xn=31.8,ax=5.45,wing=dict(x=14.4,y=-1.95,c=(16.6,9.6,3.9),b=30.4,k=12.0,sw=(9.9,25.3),dih=.115,flex=1.3),tip='cant',eng=[(11.7,10.6,-2.75,1.42,5.4),(20.8,2.2,-1.75,1.42,5.4)],tail=dict(x=-26.5,h=10.4,c=(13.4,4.2),sw=11.0),hs=dict(x=-28.6,y=1.5,c=(8.6,2.6),b=11.1,sw=7.3),gear=dict(n=(24.2,.62),m=(-2.6,5.5,.66),bog=2,mid=(1.3,1.9)),win=dict(p=.51,y=.55,a=25.6,b=-29.6),doors=[(26.2,.0),(15.2,.0),(3.8,.0),(-9.8,.0),(-28.4,.0)],exits=[],hump=dict(y=2.45,w=2.05,h=2.12,x0=31.5,x1=12.8,x2=4.6)),
 'verging':dict(L=75.3,W=2.82,H=2.86,xn=36.6,ax=4.9,wing=dict(x=12.2,y=-1.6,c=(13.6,7.6,2.5),b=30.6,k=9.4,sw=(6.7,18.9),dih=.095,flex=1.7),tip='cant',eng=[(9.3,11.4,-2.55,1.30,4.6),(19.2,4.9,-1.30,1.30,4.6)],tail=dict(x=-29.6,h=9.6,c=(9.6,3.3),sw=8.6),hs=dict(x=-32.2,y=1.05,c=(6.3,2.1),b=10.7,sw=5.6),gear=dict(n=(30.0,.52),m=(-2.6,5.3,.68),bog=2,mid=(-3.4,0)),win=dict(p=.533,y=.60,a=31.2,b=-31.6),doors=[(32.4,.0),(18.6,.0),(1.6,.0),(-12.6,.0),(-33.0,.0)],exits=[]),
}
TW,TH=2048.,1024.
REG=dict(right=(0,320,2048,640),left=(0,0,2048,320),finR=(0,640,384,1024),finL=(384,640,768,1024),nac=(768,640,1280,832),wlet=(1280,640,1472,832),fan=(1472,640,1728,896),wing=(768,832,1472,1024))
SW={k:(1728+32+64*(i%5),640+32+64*(i//5)) for i,k in enumerate(['tyre','hub','strut','dark','belly','alu','body','accent','lamp','grey','well','tail','under','flap','door'])}
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
class Mesh:
    def __init__(s):s.P=[];s.N=[];s.U=[];s.I=[];s.n=0
    def add(s,P,N,U,I):s.P.append(np.asarray(P,float));s.N.append(np.asarray(N,float));s.U.append(np.asarray(U,float));s.I.append(np.asarray(I,int)+s.n);s.n+=len(P)
    # a sheet of points (a,b,3): smooth normals, turned outward from the point or direction given
    def sheet(s,G,uv,out=None,wrap=False,flip=False):
        G=np.asarray(G,float);a,b=G.shape[:2];uv=np.asarray(uv,float)
        if uv.ndim==1:uv=np.broadcast_to(uv,(a,b,2))
        du=np.zeros_like(G);dv=np.zeros_like(G);du[1:-1]=G[2:]-G[:-2];du[0]=G[1]-G[0];du[-1]=G[-1]-G[-2];dv[:,1:-1]=G[:,2:]-G[:,:-2];dv[:,0]=G[:,1]-G[:,0];dv[:,-1]=G[:,-1]-G[:,-2]
        if wrap:e=G[:,1]-G[:,-2];dv[:,0]=e;dv[:,-1]=e
        N=np.cross(du,dv);l=np.linalg.norm(N,axis=2,keepdims=True);bad=l[...,0]<1e-9
        if bad.any():m=N.sum((0,1));m/=np.linalg.norm(m)+1e-9;N[bad]=m;l=np.linalg.norm(N,axis=2,keepdims=True)
        N=N/l;i=np.arange(a*b).reshape(a,b);q=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],2).reshape(-1,4)
        flip=not flip
        if out is not None:flip=(N*(G-np.asarray(out,float))).sum()<0
        if flip:N=-N;q=q[:,::-1]
        T=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]);p=G.reshape(-1,3);ar=np.linalg.norm(np.cross(p[T[:,1]]-p[T[:,0]],p[T[:,2]]-p[T[:,0]]),axis=1);s.add(p,N.reshape(-1,3),uv.reshape(-1,2),T[ar>1e-9])
    def fan(s,c,ring,n,uv,uvc=None):
        ring=np.asarray(ring,float);k=len(ring);P=np.vstack([[c],ring]);N=np.broadcast_to(np.asarray(n,float),P.shape);U=np.broadcast_to(np.asarray(uv,float),(k+1,2)) if uvc is None else np.vstack([[uvc],uv]);I=[(0,i+1,(i+1)%k+1) for i in range(k)];a=np.cross(ring[0]-c,ring[1]-c)
        if a@np.asarray(n,float)<0:I=[(x,z,y) for x,y,z in I]
        s.add(P,N,U,I)
    def box(s,lo,hi,uv):
        a,b,c=lo;d,e,f=hi
        for n,q in(((-1,0,0),[(a,b,c),(a,b,f),(a,e,f),(a,e,c)]),((1,0,0),[(d,b,f),(d,b,c),(d,e,c),(d,e,f)]),((0,-1,0),[(a,b,c),(d,b,c),(d,b,f),(a,b,f)]),((0,1,0),[(a,e,f),(d,e,f),(d,e,c),(a,e,c)]),((0,0,-1),[(d,b,c),(a,b,c),(a,e,c),(d,e,c)]),((0,0,1),[(a,b,f),(d,b,f),(d,e,f),(a,e,f)])):s.add(q,[n]*4,[uv]*4,[(0,1,2),(0,2,3)])
    def cyl(s,a,b,r,uv,n=10,r2=None,caps=True,cuv=None):
        a,b=V(*a),V(*b);d=b-a;d/=np.linalg.norm(d);u=np.cross(d,(0,1,0) if abs(d[1])<.9 else (1,0,0));u/=np.linalg.norm(u);w=np.cross(d,u);t=np.arange(n+1)/n*2*math.pi;R=np.cos(t)[:,None]*u+np.sin(t)[:,None]*w;r2=r if r2 is None else r2
        s.sheet(np.stack([a+R*r,b+R*r2]),uv,out=(a+b)/2,wrap=True)
        if caps:s.fan(a,(a+R*r)[:-1],-d,uv if cuv is None else cuv);s.fan(b,(b+R*r2)[:-1],d,uv if cuv is None else cuv)
    def get(s):return np.vstack(s.P),np.vstack(s.N),np.vstack(s.U),np.vstack(s.I)
sw=lambda k:np.array(SW[k])/(TW,TH)
def body(f):
    # the fuselage's outline at x: half width, top, bottom
    W,H,L,xn=f['W'],f['H'],f['L'],f['xn'];xt=xn-L;D=2*W;Ln=D*(1.45 if 'hump' in f else 1.28);Lt=D*(2.9 if L>50 else 3.1);tip=-.30*H
    def sec(x):
        x=np.asarray(x,float);s=np.clip((xn-x)/Ln,0,1);t=np.clip((x-xt)/Lt,0,1)
        w=W*np.where(s<1,(1-(1-s)**2.1)**.52,1.);top=np.where(s<1,tip+(H-tip)*(1-(1-s)**2.0)**.70,H);bot=np.where(s<1,tip-(H+tip)*(1-(1-s)**2.4)**.47,-H)
        e=1-(1-t)**1.75;w=np.where(t<1,W*(.075+.925*e**.86),w);top=np.where(t<1,H*(.80+.20*ss(0,.55,t)),top);bot=np.where(t<1,H*(.80-.17)-(H*(.80-.17)+H)*e**.98,bot);return w,top,bot
    hp=f.get('hump')
    def ring(x,phi):# phi from the top (0) round the right side (pi/2) to the belly (pi)
        w,top,bot=sec(x);cy=(top+bot)/2;h=(top-bot)/2;c,s=np.cos(phi),np.sin(phi);y,z=cy+h*c,w*s
        if hp:
            k=float(ss(hp['x2'],hp['x1'],x));n=float(np.clip((hp['x0']-x)/7.6,0,1));a=(1-(1-n)**2.2)**.80
            if k>0 and n>0:
                yc=.1+(hp['y']-.1)*k*a;hw,hh=hp['w']*(.55+.45*k)*(.62+.38*a),hp['h']*(.35+.65*a)*(.75+.25*k)*k+1e-3
                r0=1/np.sqrt((s/w)**2+(c/h)**2);A=(s/hw)**2+(c/hh)**2;B=-2*c*(yc-cy)/hh**2;C=((yc-cy)/hh)**2-1;dsc=B*B-4*A*C;r1=np.where(dsc>0,(-B+np.sqrt(np.maximum(dsc,0)))/(2*A),0);m=.16;q=np.maximum(m-np.abs(r0-r1),0)/m;r=np.maximum(r0,r1)+np.where(r1>0,q*q*m*.5,0);y,z=cy+r*c,r*s
        return y,z
    return sec,ring,xt,Ln,Lt
def foil(n,t=.12,cam=.018):# round the section from the trailing edge over the top to the nose and back underneath
    b=np.linspace(0,math.pi,n);x=(1+np.cos(b))/2;yt=5*t*(.2969*np.sqrt(x)-.126*x-.3516*x**2+.2843*x**3-.1036*x**4);yc=cam*4*x*(1-x);return x,yc+yt,yc-yt
def build(key,q=1.):
    f=F[key];Q=lambda n,m=3:max(m,int(round(n*q)));sec,ring,xt,Ln,Lt=body(f);W,H,L,xn=f['W'],f['H'],f['L'],f['xn'];parts={};meta={}
    B=parts['body']=Mesh();fast=q<1
    # ---- fuselage, each side with its own strip of the texture
    s=np.linspace(0,1,Q(17,7));xs=[xn-Ln*s**1.9];xs.append(np.linspace(xn-Ln,xt+Lt,Q(15,4))[1:]);t=np.linspace(1,0,Q(12,5));xs.append(xt+Lt*t[1:]**1.12);xs=np.concatenate(xs);nphi=Q(17,8)
    for side in(1,-1):
        ph=np.linspace(0,math.pi,nphi);G=np.zeros((len(xs),nphi,3));U=np.zeros((len(xs),nphi,2));r=REG['right' if side>0 else 'left']
        for i,x in enumerate(xs):
            y,z=ring(x,ph);G[i,:,0]=x;G[i,:,1]=y;G[i,:,2]=z*side;u=(x-xt)/L;u=u if side>0 else 1-u;U[i,:,0]=(r[0]+1+u*(r[2]-r[0]-2))/TW;U[i,:,1]=(r[1]+2+ph/math.pi*(r[3]-r[1]-4))/TH
        n0=B.n;B.sheet(G,U,out=np.stack([G[...,0],np.repeat(G[...,1].mean(1,keepdims=True),nphi,1),0*G[...,0]],2))
        N=B.N[-1].reshape(len(xs),nphi,3)# one smooth skin over the seam
        for j in(0,-1):N[:,j,2]=0;N[:,j]/=np.linalg.norm(N[:,j],axis=1,keepdims=True)+1e-9
        N[0]=(1,0,0)
    y,z=ring(xt,np.linspace(0,2*math.pi,13)[:-1]);B.fan((xt-.02,y.mean(),0),np.stack([np.full(12,xt),y,z],1),(-1,0,0),sw('dark'))
    # ---- the belly fairing round the wing roots
    w=f['wing'];x0,x1=w['x']+2.2*W/2,w['x']-w['c'][0]-1.6*W/2;m=Q(13,5);xx=np.linspace(0,1,m);nn=Q(13,7);ph=np.linspace(math.radians(78),math.radians(282),nn);G=np.zeros((m,nn,3))
    for i,t in enumerate(xx):
        k=(math.sin(math.pi*t))**.55*.99+.01;x=x0+(x1-x0)*t;c,s=np.cos(ph),np.sin(ph);p=3.2;r=(np.abs(s)**p+np.abs(c)**p)**(-1/p);G[i,:,0]=x;G[i,:,1]=(-H*.18)+c*r*(H*(.70+.20*k));G[i,:,2]=s*r*W*(.80+.25*k)
    B.sheet(G,sw('belly'),out=np.stack([G[...,0],np.zeros((m,nn)),np.zeros((m,nn))],2))
    # ---- wings: fixed box, flaps, ailerons, spoilers
    c0,c1,c2=w['c'];b=w['b'];zk=w['k'];rk=W*.55
    def le(z):return np.interp(z,[0,rk,zk,b],[w['x']+.6*(w['sw'][0]/zk*rk),w['x'],w['x']-w['sw'][0]*(zk-rk)/zk,w['x']-w['sw'][1]])
    def ch(z):return np.interp(z,[0,rk,zk,b],[c0*1.05,c0,c1,c2])
    def yw(z):return w['y']+w['dih']*(z-rk)+w['flex']*(z/b)**2.4
    def tk(z):return np.interp(z,[0,zk,b],[.145,.115,.095])
    def tw(z):return np.interp(z,[0,b],[math.radians(3.2),math.radians(-1.2)])
    def pt(z,cx,cy):a=tw(z);c=ch(z);dx=(.35-cx)*c;dy=cy*c;return np.stack([le(z)-.35*c+dx*math.cos(a)-dy*math.sin(a),yw(z)+dx*math.sin(a)+dy*math.cos(a),np.full_like(cx,z)],1)
    ur=REG['wing'];uvw=lambda z,cx:np.stack([np.full_like(cx,(ur[0]+4+(ur[2]-ur[0]-8)*min(z/(b+.01),1))/TW),(ur[1]+4+(ur[3]-ur[1]-8)*cx)/TH],1)
    zf=[rk*1.65,zk,b*.735,b*.955];cut=.735;hin={}
    def strip(M,zs,side,lo,hi,n,top=True,bot=True,lead=False,uvu='under'):# part of the wing between two places along the chord
        X=np.linspace(0,1,n);X=(lo+(hi-lo)*(X**1.6 if lo<.01 else X));rows=[]
        for z in zs:t=tk(z);yt=5*t*(.2969*np.sqrt(X)-.126*X-.3516*X**2+.2843*X**3-.1036*X**4);cm=.02*4*X*(1-X);rows.append((pt(z,X,cm+yt),pt(z,X,cm-yt),uvw(z,X)))
        fl=lambda a:a*np.array([1,1,side])
        if top:M.sheet(np.stack([fl(r[0]) for r in rows]),np.stack([r[2] for r in rows]),flip=side<0)
        if bot:M.sheet(np.stack([fl(r[1]) for r in rows]),sw(uvu),flip=side>0)
        return [fl(r[0]) for r in rows],[fl(r[1]) for r in rows]
    def close(M,A,D,side,uv,end):# end: which column (0 front, -1 back)
        G=np.stack([np.stack([a[end],d[end]]) for a,d in zip(A,D)]);M.sheet(G,uv,out=G.mean((0,1))+(np.array([1.,0,0]) if end==-1 else np.array([-1.,0,0])))
    def cap(M,A,D,side,k,uv):P=np.vstack([A[k],D[k][::-1]]);M.fan(P.mean(0),P,(0,0,side if k==-1 else -side),uv)
    nc=Q(12,5);wl=Mesh()
    for side in(1,-1):
        zs=np.concatenate([[0,rk],np.linspace(rk,zk,Q(4,2))[1:],np.linspace(zk,b,Q(10,3))[1:]]);A,D=strip(B,zs,side,0,cut,nc);close(B,A,D,side,sw('well'),-1)
        inn=[0,rk,zf[0]];a,d=strip(B,inn,side,cut,1,3);cap(B,a,d,side,-1,sw('alu'));out=[zf[3],b];a,d=strip(B,out,side,cut,1,3);cap(B,a,d,side,0,sw('alu'))
        nm='R' if side>0 else 'L'
        if fast:a,d=strip(B,[zf[0],zk,zf[2],zf[3]],side,cut,1,3)
        else:
            for name,z0,z1 in(('flapA',zf[0]+.03,zf[1]-.04),('flapB',zf[1]+.04,zf[2]-.04),('ail',zf[2]+.05,zf[3]-.05)):
                M=Mesh();a,d=strip(M,np.linspace(z0,z1,4),side,cut+.012,1,5,uvu='flap' if name!='ail' else 'under');close(M,a,d,side,sw('alu'),0);cap(M,a,d,side,0,sw('alu'));cap(M,a,d,side,-1,sw('alu'));h=[(a[i][0]+d[i][0])/2 for i in(0,-1)];o=h[0];ax=h[1]-h[0];ax/=np.linalg.norm(ax);ax=ax*side;parts[name+nm]=M;meta[name+nm]=dict(o=o.round(4).tolist(),a=ax.round(5).tolist())
            for j,(z0,z1) in enumerate(((zf[0]+.4,zk-.5),(zk+.5,b*.47),(b*.48,b*.64))):# spoilers lie on top
                M=Mesh();a,d=strip(M,[z0,z1],side,.60,.728,3,bot=False);
                for g in M.P:g[:,1]+=.012
                g=M.P[0].reshape(2,3,3);M.sheet(g-[0,.03,0],sw('well'),flip=side>0);o,e=g[0,0],g[1,0];ax=(e-o)/np.linalg.norm(e-o)*side;parts['spo%d'%j+nm]=M;meta['spo%d'%j+nm]=dict(o=o.round(4).tolist(),a=ax.round(5).tolist())
            for z in ([zk*.62,zk*1.18,b*.50,b*.66] if len(f['eng'])<2 else [zk*.6,zk*1.12,b*.5,b*.64]):# flap track fairings
                c=ch(z);y=yw(z)-.05*c;g=le(z)-.60*c;l=.52*c;n=8;tt=np.linspace(0,1,7);rr=.030*c*np.sin(math.pi*np.clip(tt*.96+.02,0,1))**.7+.004;an=np.linspace(0,2*math.pi,n+1);G=np.stack([np.stack([np.full(n+1,g-l*t),y-.02*c*t+rr[i]*1.25*np.cos(an)-.012*c,side*z+rr[i]*.8*np.sin(an)],1) for i,t in enumerate(tt)]);B.sheet(G,sw('under'),out=G.mean(1,keepdims=True),wrap=True)
        # wing tips
        T=f['tip'];tr=REG['wlet'];X=(1-np.cos(np.linspace(0,math.pi,Q(9,5))))/2
        def wing2(St,uvk):# loft through sections: (le point, chord, thickness, normal direction in y-z)
            top,bo,uv=[],[],[]
            for k,(p,c,t,nr) in enumerate(St):yt=5*t*(.2969*np.sqrt(X)-.126*X-.3516*X**2+.2843*X**3-.1036*X**4)*c;q0=np.stack([p[0]-X*c,np.full_like(X,p[1]),np.full_like(X,p[2])],1);nr=V(0,*nr);top.append(q0+yt[:,None]*nr);bo.append(q0-yt[:,None]*nr);v=uvk[k];uv.append(np.stack([(tr[0]+3+(tr[2]-tr[0]-6)*X)/TW,np.full_like(X,(tr[3]-3-(tr[3]-tr[1]-6)*v)/TH)],1))
            fl=np.array([1,1,side]);t_,b_=np.stack(top)*fl,np.stack(bo)*fl;uv=np.stack(uv);wl=B;wl.sheet(t_,uv,flip=side<0);wl.sheet(b_,uv,flip=side>0);P=np.vstack([t_[-1],b_[-1][::-1]]);wl.fan(P.mean(0),P,(0,0,side),uv[-1][0]);
        p0=pt(b,np.array([0.]),np.array([0.]))[0];yb=p0[1];c=c2
        if T=='blend' or T=='cant':
            R=.62 if T=='blend' else .45;hh=2.35 if T=='blend' else 1.95;can=math.radians(80 if T=='blend' else 68);St=[];uvk=[]
            for k in range(Q(6,3)+1):a=can*k/Q(6,3);St.append(((p0[0]-.55*R*a/can*1.6,yb+R*(1-math.cos(a)),b+R*math.sin(a)),c*(1-.12*k/Q(6,3)),.09,(math.cos(a),-math.sin(a))));uvk.append(0)
            e0=St[-1][0]
            for k in(.5,1):St.append(((e0[0]-hh*.95*k,e0[1]+hh*k*math.sin(can),e0[2]+hh*k*math.cos(can)),c*(.88-.58*k),.08,(math.cos(can),-math.sin(can))));uvk.append(k)
            uvk=[0]*(Q(6,3)+1)+[.5,1];wing2(St,uvk);tipz=St[-1][0]
        elif T=='rake':
            St=[((p0[0],yb,b),c,.09,(1,-.12))];uvk=[0]
            for k in np.linspace(.2,1,Q(6,3)):St.append(((p0[0]-2.6*k**1.5,yb+.62*k,b+1.7*k),c*(1-.86*k**1.6),.08,(1,-.3)));uvk.append(k)
            wing2(St,uvk);tipz=St[-1][0]
        else:
            cc=c*.98;wing2([((p0[0],yb,b),c,.09,(1,0)),((p0[0]-.25,yb+.02,b+.16),cc*.8,.06,(1,0))],[0,0]);St=[((p0[0]-.95,yb-.72,b+.20),cc*.42,.05,(0,-1)),((p0[0]-.12,yb,b+.13),cc*.95,.05,(0,-1)),((p0[0]-1.15,yb+.95,b+.24),cc*.42,.05,(0,-1))];wing2(St,[.95,.45,.95]);tipz=St[1][0]
        meta.setdefault('tips',[]).append([round(float(tipz[0]-.3),3),round(float(tipz[1]),3),round(float(tipz[2]*side),3)])
    # ---- engines
    E=[];mt=REG['nac']
    for z,x,y,r,l in f['eng']:
        for side in(1,-1):
            z9=z*side;n=Q(22,10);an=np.linspace(0,2*math.pi,n+1);prof=[(0,.905),(-.02,.965),(-.06,1.0),(-.16,1.045),(-.34,1.06),(-.56,1.02),(-.74,.90),(-.80,.84)] if not fast else [(0,.93),(-.1,1.03),(-.45,1.05),(-.8,.84)]
            G=np.stack([np.stack([np.full(n+1,x+a*l),y+r*k*np.cos(an)*(1 if k>.93 else 1),z9+r*k*np.sin(an)],1) for a,k in prof]);xx=np.array([-a/.8 for a,_ in prof]);U=np.zeros((len(prof),n+1,2));U[...,0]=(mt[0]+3+(mt[2]-mt[0]-6)*np.linspace(0,1,n+1))/TW;U[...,1]=((mt[1]+3+(mt[3]-mt[1]-6)*xx)/TH)[:,None];B.sheet(G,U,out=(x-l*.4,y,z9),wrap=True)
            inn=[(0,.905),(-.03,.86),(-.10,.835),(-.24,.84)];G=np.stack([np.stack([np.full(n+1,x+a*l),y+r*k*np.cos(an),z9+r*k*np.sin(an)],1) for a,k in inn]);uv=np.stack([np.tile(sw('alu'),(n+1,1)),np.tile(sw('alu'),(n+1,1)),np.tile(sw('grey'),(n+1,1)),np.tile(sw('dark'),(n+1,1))]);B.sheet(G,uv,out=(x-l*.1,y,z9),wrap=True);Nn=B.N[-1];Nn*=-1;B.I[-1]=B.I[-1][:,::-1]
            G=np.stack([np.stack([np.full(n+1,x+a*l),y+r*k*np.cos(an),z9+r*k*np.sin(an)],1) for a,k in [(-.80,.84),(-.79,.79),(-.70,.77)]]);B.sheet(G,sw('dark'),out=(x-l*.75,y,z9),wrap=True);B.N[-1]*=-1;B.I[-1]=B.I[-1][:,::-1]
            ri=(np.stack([np.full(n,x-.70*l),y+r*.78*np.cos(an[:-1]),z9+r*.78*np.sin(an[:-1])],1));B.fan((x-.70*l,y,z9),ri,(-1,0,0),sw('dark'))
            core=[(-.66,.60),(-.90,.52),(-1.02,.40)];G=np.stack([np.stack([np.full(n+1,x+a*l),y+r*k*np.cos(an),z9+r*k*np.sin(an)],1) for a,k in core]);B.sheet(G,sw('alu'),out=(x-l*.85,y,z9),wrap=True);G=np.stack([np.stack([np.full(n+1,x+a*l),y+r*k*np.cos(an),z9+r*k*np.sin(an)],1) for a,k in [(-.98,.34),(-1.10,.22),(-1.22,.03)]]);B.sheet(G,sw('strut'),out=(x-l*1.05,y,z9),wrap=True);ri=np.stack([np.full(n,x-1.0*l),y+r*.41*np.cos(an[:-1]),z9+r*.41*np.sin(an[:-1])],1);B.fan((x-1.0*l,y,z9),ri,(-1,0,0),sw('dark'))
            # pylon up to the wing
            zz=abs(z9);yl=yw(zz);xl=le(zz);c=ch(zz);X=[(x-.10*l,y+r*1.04,.02),(xl-.02*c,yl+.015*c,.15),(xl-.5*c,yl-.02*c,.13),(xl-.62*c,yl-.075*c,.02)];Y=[(x-.18*l,y+r*.98,.02),(x-.45*l,y+r*.85,.17),(x-.85*l,y+r*.62,.15),(xl-.66*c,yl-.12*c,.02)]
            for K,o9 in((X,-1),(Y,1)):G=np.stack([np.stack([(p[0],p[1],z9+e*p[2]) for p in K]) for e in(1,-1)]);B.sheet(G,sw('under'),out=G.mean((0,1))+[0,o9,0])
            for e in(1,-1):G=np.stack([np.stack([(p[0],p[1],z9+e*p[2]) for p in X]),np.stack([(p[0],p[1],z9+e*p[2]) for p in Y])]);B.sheet(G,sw('under'),out=G.mean((0,1))-[0,0,e])
            M=Mesh();fr=REG['fan'];n2=Q(24,10);an=np.linspace(0,2*math.pi,n2+1)[:-1];cu=np.array([(fr[0]+fr[2])/2/TW,(fr[1]+fr[3])/2/TH]);ru=(fr[2]-fr[0])/2-3;rr=.838*r;ringp=np.stack([np.zeros(n2),rr*np.cos(an),rr*np.sin(an)],1);uv=cu+np.stack([ru*np.sin(an)/TW,-ru*np.cos(an)/TH],1);M.fan((.02,0,0),ringp,(1,0,0),uv,cu);G=np.stack([np.stack([np.full(n2+1,a*r),k*r*np.cos(np.append(an,an[0])),k*r*np.sin(np.append(an,an[0]))],1) for a,k in((.02,.30),(.22,.21),(.40,.02))]);U=np.stack([cu+np.stack([ru*k*np.sin(np.append(an,an[0]))/TW,-ru*k*np.cos(np.append(an,an[0]))/TH],1) for k in(.30,.18,.02)]);M.sheet(G,U,out=(0,0,0),wrap=True)
            if fast:
                for g in M.P:g+=[x-.13*l,y,z9]
                for g in range(len(M.P)):B.add(M.P[g],M.N[g],M.U[g],M.I[g]-min(M.I[g].min(),10**9))
            else:nm='fan%d%s'%(len([e for e in E if e[2]*side>0]),'R' if side>0 else 'L');parts[nm]=M;meta[nm]=dict(o=[round(x-.13*l,3),y,z9]);E.append([x,y,z9,r,l])
    meta['eng']=[[round(v,3) for v in e] for e in E]
    # ---- fin and tailplane, with rudder and elevators
    T=f['tail'];n=Q(11,5);X=(1-np.cos(np.linspace(0,math.pi,n)))/2;th=lambda X,t:5*t*(.2969*np.sqrt(X)-.126*X-.3516*X**2+.2843*X**3-.1036*X**4);cr=.70;_,top,_=sec(T['x']-T['c'][0]*.3);y0=float(top)-.35;fh=T['h']
    def fin(M,h0,h1,lo,hi,side,m,uvs=True):
        X=np.linspace(0,1,m);X=lo+(hi-lo)*(X**1.7 if lo<.01 else X);hs=np.linspace(h0,h1,Q(6,2));G=[];U=[];r=REG['finR' if side>0 else 'finL'];x0=T['x']+.6;x1=T['x']-T['sw']-T['c'][1]-.3
        for h in hs:
            k=h/fh;c=T['c'][0]+(T['c'][1]-T['c'][0])*k;xl=T['x']-T['sw']*k;p=np.stack([xl-X*c,np.full(m,y0+h),side*th(X,.095)*c],1);G.append(p);u=(p[:,0]-x1)/(x0-x1);u=u if side>0 else 1-u;U.append(np.stack([(r[0]+3+u*(r[2]-r[0]-6))/TW,np.full(m,(r[3]-3-k*(r[3]-r[1]-6))/TH)],1))
        M.sheet(np.stack(G),np.stack(U),flip=side>0);return G
    R=Mesh();d0=.10
    a=fin(B,0,fh,0,cr,1,n);b9=fin(B,0,fh,0,cr,-1,n);P=np.vstack([a[-1],b9[-1][::-1]]);B.fan(P.mean(0),P,(0,1,0),sw('tail'));B.sheet(np.stack([np.stack([a[i][-1],b9[i][-1]]) for i in range(len(a))]),sw('well'),out=(T['x'],y0,0));
    tgt=B if fast else R;a=fin(tgt,.9,fh*.97 if not fast else fh,cr+.012,1,1,4);b9=fin(tgt,.9,fh*.97 if not fast else fh,cr+.012,1,-1,4);tgt.sheet(np.stack([np.stack([a[i][0],b9[i][0]]) for i in range(len(a))]),sw('tail'),out=(-99,y0,0));P=np.vstack([a[-1],b9[-1][::-1]]);tgt.fan(P.mean(0),P,(0,1,0),sw('tail'));P=np.vstack([a[0],b9[0][::-1]]);tgt.fan(P.mean(0),P,(0,-1,0),sw('tail'))
    if not fast:o=(a[0][0]+b9[0][0])/2;e=(a[-1][0]+b9[-1][0])/2;parts['rud']=R;meta['rud']=dict(o=o.round(4).tolist(),a=((e-o)/np.linalg.norm(e-o)).round(5).tolist())
    # dorsal fillet
    for side in(1,-1):
        p=[(T['x']+3.2,sec(T['x']+3.2)[1]-.02,0),(T['x']-.5,y0+.55,.0),(T['x']-.5,y0-.05,side*.24)];n_=np.cross(V(*p[1])-V(*p[0]),V(*p[2])-V(*p[0]));n_=n_/np.linalg.norm(n_);n_=n_ if n_[2]*side>0 else -n_;B.fan(p[0],[p[1],p[2]],n_,sw('body')) if False else B.add(p,[n_]*3,[sw('body')]*3,[(0,1,2)] if np.cross(V(*p[1])-V(*p[0]),V(*p[2])-V(*p[0]))@n_>0 else [(0,2,1)])
    h=f['hs']
    for side in(1,-1):
        def hs(M,z0,z1,lo,hi,m,uv='body',uvb='under'):
            X=np.linspace(0,1,m);X=lo+(hi-lo)*(X**1.7 if lo<.01 else X);A,D=[],[]
            for z in np.linspace(z0,z1,Q(5,2)):k=z/h['b'];c=h['c'][0]+(h['c'][1]-h['c'][0])*k;p=np.stack([h['x']-h['sw']*k-X*c,np.full(m,h['y']+.10*z),np.full(m,side*z)],1);t=th(X,.09)*c;A.append(p+t[:,None]*V(0,1,0));D.append(p-t[:,None]*V(0,1,0))
            M.sheet(np.stack(A),sw(uv),flip=side<0);M.sheet(np.stack(D),sw(uvb),flip=side>0);return A,D
        A,D=hs(B,0,h['b'],0,.72,n,'grey');close(B,A,D,side,sw('well'),-1);cap(B,A,D,side,-1,sw('alu'));nm='R' if side>0 else 'L'
        if fast:hs(B,0,h['b'],.72,1,3,'grey')
        else:M=Mesh();A,D=hs(M,W*.36,h['b']*.985,.732,1,4,'grey');close(M,A,D,side,sw('alu'),0);cap(M,A,D,side,0,sw('alu'));cap(M,A,D,side,-1,sw('alu'));o,e=(A[0][0]+D[0][0])/2,(A[-1][0]+D[-1][0])/2;ax=(e-o)/np.linalg.norm(e-o)*side;parts['elev'+nm]=M;meta['elev'+nm]=dict(o=o.round(4).tolist(),a=ax.round(5).tolist())
    # ---- undercarriage: each leg hangs from its hinge
    ax=f['ax'];g=f['gear']
    def wheel(M,x,y,z,r,wd):
        n=Q(18,8);an=np.linspace(0,2*math.pi,n+1);pr=[(-.5,.72),(-.46,.93),(-.28,1.),(.28,1.),(.46,.93),(.5,.72)] if not fast else [(-.5,.9),(-.4,1),(.4,1),(.5,.9)];G=np.stack([np.stack([x+r*k*np.cos(an),y+r*k*np.sin(an),np.full(n+1,z+a*wd)],1) for a,k in pr]);M.sheet(G,sw('tyre'),out=(x,y,z),wrap=True)
        for e in(1,-1):
            q=pr[-1][1];ri=np.stack([x+r*q*np.cos(an[:-1]),y+r*q*np.sin(an[:-1]),np.full(n,z+e*.5*wd)],1);
            if fast:M.fan((x,y,z+e*.5*wd),ri,(0,0,e),sw('hub'));continue
            r2=np.stack([x+r*.56*np.cos(an),y+r*.56*np.sin(an),np.full(n+1,z+e*.5*wd)],1);M.sheet(np.stack([np.vstack([ri,ri[:1]]),r2]),sw('tyre'),flip=False);d=M.N[-1];
            if d[:,2].mean()*e<0:M.N[-1]*=-1;M.I[-1]=M.I[-1][:,::-1]
            r3=np.stack([x+r*.40*np.cos(an),y+r*.40*np.sin(an),np.full(n+1,z+e*.26*wd)],1);M.sheet(np.stack([r2,r3]),sw('hub'))
            if M.N[-1][:,2].mean()*e<0:M.N[-1]*=-1;M.I[-1]=M.I[-1][:,::-1]
            M.fan((x,y,z+e*.30*wd),r3[:-1],(0,0,e),sw('strut'));M.cyl((x,y,z+e*.2*wd),(x,y,z+e*.44*wd),r*.15,sw('hub'),8)
    def leg(name,x,z,top,r,wd,pairs,gap,doors=True,rake=0):# pairs of wheels along x
        M=Mesh() if not fast else B;o=V(x,top,z);yb=-ax+r;off=V(0,0,0) if fast else o
        n0=len(M.P);base=x-rake;M.cyl((x,top,z),(base+(x-base)*.35,yb+.30*(top-yb),z),r*.30,sw('strut'),10);M.cyl((base+(x-base)*.4,yb+.42*(top-yb),z),(base,yb,z),r*.20,sw('alu'),10)
        xs=[base] if pairs==1 else [base+gap/2,base-gap/2]
        if pairs>1:M.cyl((xs[0],yb,z),(xs[1],yb,z),r*.19,sw('strut'),8)
        for q in xs:
            M.cyl((q,yb,z-wd*1.45),(q,yb,z+wd*1.45),r*.13,sw('hub'),8)
            for e in(1,-1):wheel(M,q,yb,z+e*wd*1.02,r,wd)
        if not fast:
            M.cyl((x-.95*(top-yb)*.55,top-.05,z),(base,yb+.36*(top-yb),z),r*.11,sw('strut'),8)# side brace and torque links
            M.cyl((base-.02,yb+.40*(top-yb),z),(base-r*.62,yb+.24*(top-yb),z),r*.07,sw('hub'),6);M.cyl((base-r*.62,yb+.24*(top-yb),z),(base-.02,yb+.06*(top-yb),z),r*.07,sw('hub'),6)
            if name=='gearN':
                for e in(1,-1):M.cyl((base+r*.32,yb+.58*(top-yb),z+e*r*.42),(base+r*.52,yb+.58*(top-yb),z+e*r*.42),r*.27,sw('strut'),10,cuv=sw('lamp'))
                for e in(1,-1):M.box((x-r*2.3,top-.95*r-.42,z+e*r*1.45-.02),(x+r*2.1,top+.02,z+e*r*1.45+.02),sw('door'))
            else:e=1 if z>0 else -1;M.box((x-r*1.4,yb+.45*(top-yb),z+e*(r*.42)-.02),(x+r*1.4,top-.05,z+e*(r*.42)+.03),sw('door')) if abs(z)>1 and doors else None
            for q in M.P[n0:]:q-=off
            parts[name]=M;meta[name]=dict(o=o.round(4).tolist())
    nx,nr=g['n'];leg('gearN',nx,0,-H*.80,nr,nr*.62,1,0,rake=-.12);mx,mz,mr=g['m'];leg('gearR',mx,mz,-H*.55,mr,mr*.68,g['bog'],mr*2.35);leg('gearL',mx,-mz,-H*.55,mr,mr*.68,g['bog'],mr*2.35)
    if 'mid' in g:
        x,z=g['mid']
        for e in((1,-1) if z else (1,)):leg('gearM'+('R' if e>0 else 'L') if z else 'gearM',x if z==0 else mx-3.1,z*e,-H*.80,mr,mr*.68,2 if z else 1,mr*2.35)
    for m in meta:# hinged parts hold their points relative to the hinge
        if m in parts and not m.startswith('gear') and not m.startswith('fan'):
            for q in parts[m].P:q-=np.array(meta[m]['o'])
    return parts,meta
if __name__=='__main__':
    want=sys.argv[1:] or list(F);J=json.load(open(S+'/dev56/src/fleet58.json')) if os.path.exists(S+'/dev56/src/fleet58.json') else {}
    for key in want:
        f=F[key];out=b'';J[key]=dict(L=f['L'],W=f['W'],H=f['H'],xn=f['xn'],ax=f['ax'],b=f['wing']['b'],hump=1 if 'hump' in f else 0,parts={});tot=[]
        for q,tag in((1.,''),(.42,'far')):
            parts,meta=build(key,q)
            if tag:parts={'far':parts['body']}
            else:J[key]['tips']=meta['tips'];J[key]['eng']=meta['eng'];J[key]['wing']=dict(x=f['wing']['x'],y=f['wing']['y']);J[key]['tail']=[f['tail']['x']-f['tail']['sw'],float(f['H']*.9+f['tail']['h'])]
            for name,M in parts.items():
                P,N,U,I=M.get();o=len(out);n=len(P);assert n<65536;assert np.isfinite(P).all() and np.isfinite(N).all(),(key,name)
                fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);bad=((fn*N[I].sum(1)).sum(1)<0).mean()
                sc=float(np.abs(P).max()/32767);out+=np.concatenate([np.round(P/sc),np.zeros((n,1))],1).astype('<i2').tobytes()+np.concatenate([np.round(N/np.linalg.norm(N,axis=1,keepdims=True)*127),np.zeros((n,1))],1).astype('i1').tobytes()+np.round(np.clip(U,0,1)*65535).astype('<u2').tobytes()+I.astype('<u2').tobytes();out+=b'\0'*(-len(out)%4);J[key]['parts'][name]=dict(o=o,v=n,i=len(I)*3,s=sc,**({} if tag else {'p' if k=='o' else k:v for k,v in (meta.get(name) or {}).items()}));tot.append((name,len(I),round(float(bad),3),round(float(np.einsum('ij,ij->i',P[I[:,0]],np.cross(P[I[:,1]],P[I[:,2]])).sum()/6),2)))
        open(OUT+'/'+key+'.bin','wb').write(out);say(key,len(out)//1024,'KB',sum(t[1] for t in tot if t[0]!='far'),'tris',[t for t in tot if t[2]>.02 or t[3]<=0 or t[0] in('body','far')])
    json.dump(J,open(S+'/dev56/src/fleet58.json','w'),separators=(',',':'))
