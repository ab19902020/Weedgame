# herc.py : the drop plane, outside and in. x to the nose, y up, z to the right wing; the hold's floor is y=0. -> props/drop/herc.bin/json + herc_t.webp
import numpy as np,math,json,os,sys,time;T0=time.time();say=lambda *a:print('%4.0fs'%(time.time()-T0),*a,flush=True)
rng=np.random.default_rng(4);V=lambda *a:np.array(a,float)
M={k:([],[],[],[],[]) for k in('in','floor','dec','out','glow','odec')}# places, uv, colours (last number: kind of surface), faces, smooth normals or None
def quad(g,p,col,uv=None,kind=0,nr=None,tess=.45):
    p=[np.array(q,float) for q in p];w=max(np.linalg.norm(p[1]-p[0]),np.linalg.norm(p[2]-p[3]));h=max(np.linalg.norm(p[3]-p[0]),np.linalg.norm(p[2]-p[1]));nu,nv=max(1,int(np.ceil(w/tess))),max(1,int(np.ceil(h/tess)))
    if uv is None:uv=[(0,0),(w,0),(w,h),(0,h)]
    P,U,C,F,N=M[g];b=len(P);L=lambda q,u,v:(q[0]*(1-u)+q[1]*u)*(1-v)+(q[3]*(1-u)+q[2]*u)*v;uv=[np.array(q,float) for q in uv]
    for j in range(nv+1):
        for i in range(nu+1):P.append(L(p,i/nu,j/nv));U.append(L(uv,i/nu,j/nv));C.append((*col,kind));N.append(None if nr is None else L([np.array(x,float) for x in nr],i/nu,j/nv))
    for j in range(nv):
        for i in range(nu):a=b+j*(nu+1)+i;F+=[(a,a+1,a+nu+2),(a,a+nu+2,a+nu+1)]
def box(g,lo,hi,col,f='xXyYzZ',kind=0,tess=.45):
    (a,b,c),(d,e,h)=lo,hi;Q=dict(x=[(a,b,c),(a,b,h),(a,e,h),(a,e,c)],X=[(d,b,h),(d,b,c),(d,e,c),(d,e,h)],y=[(a,b,c),(d,b,c),(d,b,h),(a,b,h)],Y=[(a,e,h),(d,e,h),(d,e,c),(a,e,c)],z=[(d,b,c),(a,b,c),(a,e,c),(d,e,c)],Z=[(a,b,h),(d,b,h),(d,e,h),(a,e,h)])
    for k in f:quad(g,Q[k],col,kind=kind,tess=tess)
def cyl(g,a,b,r,col,n=8,r2=None,cap=False,kind=0,tess=.6):
    a,b=V(*a),V(*b);d=b-a;L=np.linalg.norm(d);d/=L;u=np.cross(d,(0,1,0) if abs(d[1])<.9 else (1,0,0));u/=np.linalg.norm(u);w=np.cross(d,u);r2=r if r2 is None else r2;Q=[u*math.cos(t)+w*math.sin(t) for t in np.arange(n+1)/n*2*math.pi]
    for i in range(n):quad(g,[a+Q[i]*r,a+Q[i+1]*r,b+Q[i+1]*r2,b+Q[i]*r2],col,nr=[Q[i],Q[i+1],Q[i+1],Q[i]],kind=kind,tess=tess)
    if cap:
        for e,s,q in((a,-1,r),(b,1,r2)):
            for i in range(0,n,2):x,y,z=Q[i],Q[i+1],Q[(i+2)%n];p=[e,e+x*q,e+y*q,e+z*q];quad(g,p if s>0 else [p[0],p[3],p[2],p[1]],col,kind=kind,tess=9)
# ---------------------------------------------------------------- inside
GRY,GRN,ALU,RED,DRK,BLK,YEL,TAN=(.33,.36,.34),(.30,.36,.29),(.52,.54,.55),(.44,.035,.030),(.13,.14,.14),(.035,.036,.038),(.62,.42,.05),(.36,.29,.18)
X0,X1=-8.,4.6;CY,RI=1.25,2.0;A0=math.asin(-1.25/RI);TOP=2.78
def sec(t,r=RI):# t 0..1 round the wall from the floor on the right (z+) over the top; the ceiling is flat
    a=A0+(math.pi-2*A0)*t;y=CY+r*math.sin(a);z=r*math.cos(a);return y,z
NS=22;pts=[sec(i/NS) for i in range(NS+1)];pts=[(min(y,TOP),z) for y,z in pts]
def wallstrip(xa,xb,r,col,kind=0,g='in'):
    q=[sec(i/NS,r) for i in range(NS+1)];q=[(min(y,TOP-(RI-r)),z) for y,z in q];l=0
    for i in range(NS):
        (y0,z0),(y1,z1)=q[i],q[i+1];d=math.hypot(y1-y0,z1-z0);n0,n1=V(0,CY-y0,-z0),V(0,CY-y1,-z1);n0/=np.linalg.norm(n0);n1/=np.linalg.norm(n1)
        if y0>TOP-.01-(RI-r) and y1>TOP-.01-(RI-r):n0=n1=V(0,-1,0)
        quad(g,[(xb,y0,z0),(xa,y0,z0),(xa,y1,z1),(xb,y1,z1)],col,uv=[(xb,l),(xa,l),(xa,l+d),(xb,l+d)],kind=kind,nr=[n0,n0,n1,n1],tess=.36);l+=d
wallstrip(X0,X1,RI,GRN,1)# padded lining
for x in np.arange(X0+.05,X1+.01,.62):# frames
    q=[sec(i/NS,RI-.085) for i in range(NS+1)];q=[(min(y,TOP-.085),z) for y,z in q];o=[(min(y,TOP),z) for y,z in [sec(i/NS) for i in range(NS+1)]]
    for i in range(NS):
        (y0,z0),(y1,z1)=q[i],q[i+1];(u0,v0),(u1,v1)=o[i],o[i+1];w=.035;[quad('in',q9[::-1],GRY,tess=.4) for q9 in([(x-w,y0,z0),(x+w,y0,z0),(x+w,y1,z1),(x-w,y1,z1)],[(x+w,y0,z0),(x+w,u0,v0),(x+w,u1,v1),(x+w,y1,z1)],[(x-w,u0,v0),(x-w,y0,z0),(x-w,y1,z1),(x-w,u1,v1)])]
HW=RI*math.cos(A0)
quad('floor',[(X0,0,HW),(X1,0,HW),(X1,0,-HW),(X0,0,-HW)],(.17,.18,.18),tess=.3)
for z in(-.95,-.32,.32,.95):# roller tracks and tie-down rings
    box('in',(X0,0,z-.055),(X1,.028,z+.055),(.25,.26,.26),'YzZ',tess=.5)
    for x in np.arange(X0+.3,X1,.62):box('in',(x-.05,.028,z-.032),(x+.05,.040,z+.032),DRK,'YxXzZ')
# front bulkhead with a door and steps
quad('in',[(X1,0,HW),(X1,0,-HW),(X1,TOP,-1.29),(X1,TOP,1.29)][::-1],GRN,uv=[(0,0),(3,0),(3,2.7),(0,2.7)],kind=1);box('in',(X1-.10,.0,-.42),(X1,1.95,.42),DRK,'xzZY');box('in',(X1-.13,.05,-.36),(X1-.10,1.88,.36),GRY,'xzZY');cyl('in',(X1-.17,1.0,.27),(X1-.17,1.0,.14),.014,ALU)
box('in',(X1-.5,0,-1.45),(X1,1.7,-.62),(.24,.27,.25),'xzZY');box('in',(X1-.53,.2,-1.36),(X1-.5,1.55,-.72),(.17,.19,.18),'xzZY')
for y in np.arange(.35,1.5,.22):box('in',(X1-.545,y,-1.30),(X1-.53,y+.13,-.80),(.30,.32,.31),'xYy')
# red web seats along both sides
for s in(1,-1):
    for x in np.arange(X0+.7,X1-.9,1.24):cyl('in',(x,.02,s*1.10),(x,.44,s*1.10),.016,ALU,6);cyl('in',(x,.44,s*1.10),(x,.44,s*1.62),.014,ALU,6)
    cyl('in',(X0+.6,.44,s*1.10),(X1-.7,.44,s*1.10),.021,ALU,8);cyl('in',(X0+.6,1.28,s*1.86),(X1-.7,1.28,s*1.86),.018,ALU,8);cyl('in',(X0+.6,.46,s*1.64),(X1-.7,.46,s*1.64),.018,ALU,8)
    z0,z1=s*1.10,s*1.62
    def flat(a,b,c,d,col=RED):q=[a,b,c,d];quad('in',q if s>0 else q[::-1],col,tess=.3);quad('in',(q if s<0 else q[::-1]),tuple(c*.8 for c in col),tess=.6)
    for x in np.arange(X0+.66,X1-.78,.115):flat((x,.452,z0),(x+.075,.452,z0),(x+.075,.455,z1),(x,.455,z1))# seat webbing, front to back
    for k in range(4):z=z0+(z1-z0)*(k+.5)/4;flat((X0+.62,.462,z-s*.03),(X1-.72,.462,z-s*.03),(X1-.72,.462,z+s*.03),(X0+.62,.462,z+s*.03))
    W=lambda x,t:(x,.47+.80*t,s*(1.63+.225*math.sin(t*1.57)))
    for x in np.arange(X0+.70,X1-.8,.30):
        for a,b in((0,.5),(.5,1)):flat(W(x,a),W(x+.05,a),W(x+.05,b),W(x,b))
    for t in(.28,.55,.82):flat(W(X0+.64,t-.028),W(X1-.74,t-.028),W(X1-.74,t+.028),W(X0+.64,t+.028))
    for x in np.arange(X0+1.05,X1-1.1,.62):flat((x,.475,z0+s*.10),(x+.045,.475,z0+s*.10),(x+.05,.478,z0+s*.42),(x+.005,.478,z0+s*.42),(.05,.05,.052));box('in',(x-.005,.476,z0+s*.18-.03),(x+.05,.492,z0+s*.18+.03),ALU,'YxXzZ')# lap belts
    # the cable the parachutes hook to, its brackets, ducts and wiring
    cyl('in',(X0-.2,2.26,s*.80),(X1-.3,2.26,s*.80),.0065,(.6,.6,.6),6)
    for x in np.arange(X0+.36,X1,1.24):cyl('in',(x,2.26,s*.80),(x,2.70,s*.80),.012,ALU,6);cyl('in',(x-.03,2.26,s*.80),(x+.03,2.26,s*.80),.018,DRK,6,cap=True)
    cyl('in',(X0+.1,2.52,s*1.33),(X1,2.52,s*1.33),.085,(.40,.42,.40),10);cyl('in',(X0+.1,2.36,s*1.52),(X1,2.36,s*1.52),.022,(.55,.18,.05),6);cyl('in',(X0+.1,2.30,s*1.56),(X1,2.30,s*1.56),.016,(.06,.10,.30),6);cyl('in',(X0+.1,1.55,s*1.90),(X1,1.55,s*1.90),.013,BLK,6)
    for x in np.arange(X0+.36,X1,.62):box('in',(x-.02,2.26,s*1.50-.05),(x+.02,2.62,s*1.50+.08),ALU,'xXyzZ')
    # signal lamps by the ramp, a hand wheel, oxygen, first aid
    box('in',(X0+.32,1.62,s*1.66-.02) if s>0 else (X0+.32,1.62,-1.90),(X0+.56,2.02,1.90) if s>0 else (X0+.56,2.02,-1.64),BLK,'xXyYzZ')
    for y,k in((1.91,2),(1.73,3)):
        z=s*1.635;n=12
        for i in range(0,n,2):
            a=[(X0+.44+.062*math.cos(t),y+.062*math.sin(t),z) for t in np.arange(i,i+3)/n*2*math.pi];q=[(X0+.44,y,z),*a];quad('glow',q if s<0 else [q[0],q[3],q[2],q[1]],(1,1,1),kind=k,tess=9)
    box('in',(X0+2.05,1.42,s*1.80-.05),(X0+2.45,1.82,s*1.80+.05),(.35,.06,.05) if s>0 else (.50,.51,.48),'xXyYzZ')
    cyl('in',(X0+3.2,.62,s*1.76),(X0+3.2,1.18,s*1.76),.075,(.42,.44,.10) if s>0 else (.05,.22,.09),10,cap=True)
    # small round windows
    for x in(X0+2.9,X0+5.98,X0+9.70):
        y=1.70;z=s*(math.sqrt(RI**2-(y-CY)**2)-.02);n=12;C0=V(x,y,z);nn=V(0,(CY-y),-z);nn/=np.linalg.norm(nn);e=V(1,0,0);f=np.cross(nn,e);R=[e*math.cos(t)+f*math.sin(t) for t in np.arange(n+1)/n*2*math.pi]
        for i in range(n):quad('in',[C0+nn*.05+R[i]*.19,C0+nn*.05+R[i+1]*.19,C0+nn*.05+R[i+1]*.145,C0+nn*.05+R[i]*.145][::-1],ALU,tess=9)
        for i in range(0,n,2):quad('glow',[C0+nn*.045,C0+nn*.045+R[i]*.147,C0+nn*.045+R[i+1]*.147,C0+nn*.045+R[(i+2)%n]*.147][::-1],(1,1,1),kind=1,tess=9)
for x in(X0+1.3,X0+4.4,X0+7.5,X0+10.6):# ceiling lamps
    box('in',(x-.22,TOP-.13,-.10),(x+.22,TOP-.02,.10),ALU,'xXzZ');quad('glow',[(x-.2,TOP-.128,-.085),(x+.2,TOP-.128,-.085),(x+.2,TOP-.128,.085),(x-.2,TOP-.128,.085)],(1,1,1),kind=0,tess=9)
for z in(-.45,.45):cyl('in',(X0,2.66,z),(X1,2.66,z),.05,(.36,.38,.36),8)
# load at the front: crates under a net, and a jeep-sized supply box
def crate(x0,x1,z0,z1,h,col):box('in',(x0,.05,z0),(x1,h,z1),col,'xXzZY',tess=.3);[box('in',(x0-.012,.05,z-.03),(x1+.012,h+.012,z+.03),tuple(c*.55 for c in col),'xXYzZ') for z in(z0+.14,z1-.14)];[box('in',(x-.03,.05,z0-.012),(x+.03,h+.012,z1+.012),tuple(c*.55 for c in col),'xXYzZ') for x in(x0+.16,x1-.16)]
crate(2.05,3.55,-.80,.80,1.28,(.20,.235,.13));crate(2.35,3.25,-.5,.4,1.86,(.26,.22,.14))
for z in(-.55,0,.55):
    for a,b in(((1.62,.03),(2.03,1.30)),((2.03,1.30),(3.57,1.30)),((3.57,1.30),(3.95,.03))):cyl('in',(a[0],a[1],z),(b[0],b[1],z),.013,YEL,5)
# the ramp, down, and its arms
RX,RY=-11.3,-.42
quad('floor',[(RX,RY,1.50),(X0,0,HW),(X0,0,-HW),(RX,RY,-1.50)],(.17,.18,.18),tess=.3);quad('in',[(RX,RY-.16,-1.50),(X0,-.16,-HW),(X0,-.16,HW),(RX,RY-.16,1.50)],GRY,tess=.7);quad('in',[(RX,RY-.16,-1.5),(RX,RY-.16,1.5),(RX,RY,1.5),(RX,RY,-1.5)],YEL)
for s in(1,-1):
    q=[(RX,RY-.16,s*1.5),(X0,-.16,s*HW),(X0,.10,s*HW),(RX,RY+.10,s*1.5)];quad('in',q if s>0 else q[::-1],GRY,tess=.6);quad('in',q[::-1] if s>0 else q,GRY,tess=.6);cyl('in',(X0-1.9,-.16,s*1.46),(X0+.05,2.05,s*1.60),.045,(.45,.46,.46),8);cyl('in',(X0-1.05,.80,s*1.525),(X0+.05,2.05,s*1.60),.07,(.10,.11,.11),8)
    for x in np.arange(RX+.35,X0,.62):y=RY*(X0-x)/(X0-RX);box('in',(x-.2,y+.004,s*1.15-.025),(x+.2,y+.03,s*1.15+.025),(.45,.46,.46),'xXYzZ')
# ---------------------------------------------------------------- the skin
SK=(.155,.165,.170);LO=(.27,.285,.29)# two greys
ST=[(10.35,.06,.62),(10.2,.42,.64),(9.8,.86,.70),(9.1,1.27,.86),(8.3,1.62,1.0),(7.3,1.95,1.15),(6.2,2.13,1.24),(4.5,2.16,1.25),(1.5,2.16,1.25),(-2,2.16,1.25),(-5.5,2.16,1.25),(-8.,2.16,1.25),(-9.6,2.02,1.47),(-11.6,1.74,1.80),(-13.8,1.36,2.20),(-16,.98,2.58),(-18,.62,2.90),(-19.6,.30,3.12),(-20.2,.05,3.2)]
sx=[];
for (a,ra,ca),(b,rb,cb) in zip(ST,ST[1:]):
    k=max(1,int(math.ceil((a-b)/.62)));sx+=[(a+(b-a)*i/k,ra+(rb-ra)*i/k,ca+(cb-ca)*i/k) for i in range(k)]
sx.append(ST[-1]);NA=36
def ring(i,j):x,r,c=sx[i];t=j/NA*2*math.pi;f=1.;return V(x,c+r*math.sin(t),r*math.cos(t)*f),V(0,math.sin(t),math.cos(t))
for i in range(len(sx)-1):
    xm=(sx[i][0]+sx[i+1][0])/2
    for j in range(NA):
        a,na=ring(i,j);b,nb=ring(i+1,j);c,nc=ring(i+1,j+1);d,nd=ring(i,j+1);m=(a+c)/2
        if xm<X0+.02 and xm>-12.4 and m[1]<1.25+(X0-xm)*.44-.05+.55*(abs(m[2])>1.45 and xm>-9.0)*0:continue# open below the tail
        s=(sx[i][1]-sx[i+1][1])/max(.01,sx[i][0]-sx[i+1][0]);n=[x+V(-s*1.,0,0) for x in(na,nb,nc,nd)];col=SK if m[1]>1.0 else LO;k=0
        nose=9.95<xm;col=(.05,.05,.052) if nose else col
        quad('out',[a,b,c,d][::-1],col,uv=[(p[0],math.atan2(p[1]-1.25,p[2])*2.1) for p in(a,b,c,d)][::-1],nr=n[::-1],tess=9,kind=5);
        if -12.9<xm<X0+.1 and m[1]>1:quad('in',[a-na*.05,b-nb*.05,c-nc*.05,d-nd*.05],GRN,uv=[(p[0],p[2]) for p in(a,b,c,d)],kind=1,nr=[-x for x in(na,nb,nc,nd)],tess=.5)
# rim of the opening
for i in range(len(sx)-1):
    xm=(sx[i][0]+sx[i+1][0])/2
    if -12.4<xm<X0:
        for s in(1,-1):
            f=lambda q:(lambda x,r,c:(lambda y:V(x,y,s*math.sqrt(max(0,r*r-(y-c)**2))))(1.25+(X0-x)*.44))(*q);a,b=f(sx[i]),f(sx[i+1]);cyl('out',a,b,.045,DRK,6)
# the raised upper door closes the tail off behind the opening
bx=-12.47;br=1.575;bc=2.0
for i in range(0,NA,2):
    p=[(bx,bc,0)]+[(bx,bc+br*math.sin(t),br*math.cos(t)) for t in np.arange(i,i+3)/NA*2*math.pi];quad('in',p[::-1],GRY,tess=.4);quad('out',[(x-.02,y,z) for x,y,z in p],LO,tess=9)
for z in(-1.05,-.52,0,.52,1.05):h9=math.sqrt(br*br-z*z)-.03;box('in',(bx+.002,bc-h9,z-.035),(bx+.07,bc+h9,z+.035),(.26,.29,.27),'XzZ')
for y in(1.0,1.55,2.55,3.05):h9=math.sqrt(max(.01,br*br-(y-bc)**2))-.03;box('in',(bx+.002,y-.035,-h9),(bx+.055,y+.035,h9),(.26,.29,.27),'XyY')
box('in',(bx+.05,1.72,-.96),(bx+.09,2.38,.96),(.07,.075,.075),'XyYzZ')
# cockpit glass
def pane(x0,x1,t0,t1,g='out'):
    def at(x,t):
        i=max(k for k in range(len(sx)) if sx[k][0]>=x) if x<sx[0][0] else 0;(xa,ra,ca),(xb,rb,cb)=sx[i],sx[min(i+1,len(sx)-1)];f=0 if xa==xb else (xa-x)/(xa-xb);r=ra+(rb-ra)*f+.018;c=ca+(cb-ca)*f;return V(x,c+r*math.sin(t),r*math.cos(t)),V(.35,math.sin(t),math.cos(t))
    q=[at(x0,t0),at(x1,t0),at(x1,t1),at(x0,t1)];p=[k[0] for k in q];flip=np.dot(np.cross(p[1]-p[0],p[3]-p[0]),q[0][1])<0;quad(g,p[::-1] if flip else p,(.012,.016,.02),nr=[k[1] for k in (q[::-1] if flip else q)],kind=6,tess=9)
for a in np.radians([62,84,-1000]):pass
for t0,t1 in((66,86),(94,114),(42,63),(117,138),(20,39),(141,160)):
    a,b=math.radians(t0),math.radians(t1);w=1 if 60<t0<120 else 0
    for k in range(3):pane(8.35-.1*w,9.05-.05*w,a+(b-a)*k/3,a+(b-a)*(k+1)/3)
for t0,t1 in((3,17),(163,177)):
    a,b=math.radians(t0),math.radians(t1);[pane(8.1,8.75,a+(b-a)*k/2,a+(b-a)*(k+1)/2) for k in range(2)]
# wings, tail: aerofoil sections joined up
AF=[(0,0),(.03,.035),(.12,.075),(.3,.10),(.5,.092),(.75,.052),(1,.003),(.75,-.025),(.45,-.045),(.15,-.043),(.03,-.02)]
def surf(secs,col=SK,col2=LO,vert=False):# each: leading edge place, chord, thickness scale
    n=len(AF)
    for (p,c,t),(p2,c2,t2) in zip(secs,secs[1:]):
        k=max(1,int(np.linalg.norm(V(*p2)-V(*p))/1.6))
        for s in range(k):
            A=[V(*p)+(V(*p2)-V(*p))*u for u in(s/k,(s+1)/k)];Cc=[c+(c2-c)*u for u in(s/k,(s+1)/k)];Tt=[t+(t2-t)*u for u in(s/k,(s+1)/k)]
            f=lambda q,i:(lambda a,b:A[q]+(V(-a*Cc[q],b*Cc[q]*Tt[q],0) if not vert else V(-a*Cc[q],0,b*Cc[q]*Tt[q])))(*AF[i%n])
            for i in range(n):
                q=[f(0,i),f(1,i),f(1,i+1),f(0,i+1)];nm=np.cross(q[1]-q[0],q[3]-q[0]);mid=sum(q)/4-(A[0]+A[1])/2;mid[0]=0;up=mid@nm>0;C2=col if vert or (q[0]+q[2])[1]/2>(A[0]+A[1])[1]/2+.002 else col2;d9=AF[i][0]>.7 or AF[(i+1)%n][0]>.99;quad('out',q if up else q[::-1],C2,uv=[(p[2]*(not vert)+p[1]*vert,p[0]) for p in(q if up else q[::-1])],tess=9,kind=5)
    for q,(p,c,t) in((1,secs[-1]),):
        P=[V(*p)+(V(-a*c,b*c*t,0) if not vert else V(-a*c,0,b*c*t)) for a,b in AF];ce=sum(P)/len(P)
        for i in range(0,len(P)-1,1):
            q=[ce,P[i],P[i+1],P[i+1]];quad('out',q,col,tess=9);quad('out',q[::-1],col,tess=9)
for s in(1,-1):
    surf([((2.55,3.42,0),4.95,1.25),((2.55,3.42,s*7.0),4.9,1.2),((1.75,3.62,s*20.2),2.35,1.0)]);surf([((-16.6,3.42,s*.1),3.6,.9),((-18.0,3.45,s*8.0),1.9,.8)])
box('out',(-2.8,3.0,-1.5),(2.9,3.56,1.5),SK,'xXzZ')
surf([((-14.2,3.2,0),6.0,.75),((-16.8,6.8,0),4.0,.75),((-18.3,11.4,0),2.3,.7)],vert=True)
P0=[]
for z,y in((5.05,3.02),(10.35,3.12),(-5.05,3.02),(-10.35,3.12)):
    prev=None
    for x,r,dy in((5.15,.30,.1),(5.0,.46,.06),(4.4,.60,0),(2.6,.62,0),(.6,.52,.05),(-1.0,.30,.22),(-1.7,.12,.3)):
        if prev:cyl('out',(prev[0],y+prev[2],z),(x,y+dy,z),prev[1],LO if x<5 else DRK,14,r2=r,kind=5,tess=9)
        prev=(x,r,dy)
    for a in(-.27,.27):cyl('out',(1.0,y-.18,z+a),(-1.4,y-.20,z+a),.11,(.09,.085,.08),8)
    cyl('out',(5.72,y+.1,z),(5.12,y+.1,z),.03,DRK,12,r2=.27);P0.append((5.35,y+.1,z))
for s in(1,-1):# wheel blisters, drop tanks
    prev=None
    for x,r in((1.9,.1),(1.2,.55),(0,.72),(-2.6,.72),(-3.6,.5),(-4.4,.1)):
        if prev:cyl('out',(prev[0],-.22,s*1.92),(x,-.22,s*1.92),prev[1],LO,12,r2=r,kind=5,tess=9)
        prev=(x,r)
    prev=None
    for x,r in((3.4,.05),(3.0,.36),(1.8,.52),(-1.0,.52),(-2.2,.3),(-2.9,.05)):
        if prev:cyl('out',(prev[0],2.5,s*7.7),(x,2.5,s*7.7),prev[1],LO,12,r2=r,kind=5,tess=9)
        prev=(x,r)
    box('out',(-.6,2.9,s*7.7-.07),(1.4,3.5,s*7.7+.07),LO,'xXzZ')
# ---------------------------------------------------------------- lettering
from PIL import Image,ImageDraw,ImageFont
FT=lambda n,s:ImageFont.truetype('/usr/share/fonts/truetype/'+n,s);im=Image.new('RGBA',(1024,512),(200,205,205,0));d=ImageDraw.Draw(im);CELL={}
def text(k,x,y,w,h,s,col,size,bg=None,font='dejavu/DejaVuSans-Bold.ttf',cond=1.):
    if bg:d.rectangle((x,y,x+w-1,y+h-1),fill=bg)
    f=FT(font,size);L=s.split('\n');t=Image.new('RGBA',(w*3,h),(*(col[:3]),0));q=ImageDraw.Draw(t);yy=0;hs=[q.textbbox((0,0),l,font=f) for l in L];H=sum(b[3]-b[1] for b in hs)+(len(L)-1)*size*.22;yy=(h-H)/2;wm=0
    for l,b in zip(L,hs):q.text((w*1.5-(b[2]+b[0])/2,yy-b[1]),l,font=f,fill=col);yy+=b[3]-b[1]+size*.22;wm=max(wm,b[2]-b[0])
    k2=min(cond,(w-8)/wm);t=t.resize((int(w*3*k2),h),Image.LANCZOS);o=(t.width-w)//2;t=t.crop((o,0,o+w,h)) if o>=0 else t;im.alpha_composite(t,(x+(0 if o>=0 else -o),y));CELL[k]=(x/1024,1-(y+h)/512,(x+w)/1024,1-y/512)
W9=(225,228,226,255);text('name',0,0,720,72,'ROYAL AIR FARCE',W9,64);text('num',724,0,300,72,'ZH 058',W9,58);text('gap',0,76,700,64,'MIND THE GAP',(20,20,20,255),52,(228,176,20,255));text('refund',704,76,320,64,'NO REFUNDS',(235,235,230,255),40,(150,20,18,255))
text('rules',0,144,300,180,'JUMPERS\nRED: STAND BY\nGREEN: GO\nNO PUSHING\n(MUCH)',(25,28,28,255),27,(215,213,196,255));text('seat',304,144,300,60,'SEAT BACKS ARE\nFOR DECORATION',(240,240,235,255),22,(30,70,40,255));text('exit',304,208,300,56,'EXIT  >>>  OBVIOUS',(240,240,235,255),26,(20,90,45,255));text('load',304,268,300,56,'MAX LOAD: 5 TONNES\nOR 1 NAN\'S HANDBAG',(30,30,30,255),20,(205,190,60,255))
cx,cy=820,240;[d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=c) for r,c in((84,(24,38,92,255)),(56,(222,224,222,255)),(28,(168,22,30,255)))];CELL['round']=((cx-86)/1024,1-(cy+86)/512,(cx+86)/1024,1-(cy-86)/512)
for i,c in enumerate(((168,22,30,255),(222,224,222,255),(24,38,92,255))):d.rectangle((920+i*30,150,949+i*30,320),fill=c)
CELL['flash']=(920/1024,1-320/512,1010/1024,1-150/512)
for i in range(-2,40):d.polygon([(i*34,340),(i*34+17,340),(i*34+17-34,374),(i*34-34,374)],fill=(222,170,20,255))
hz=Image.new('RGBA',(1024,34),(22,22,22,255));hz.alpha_composite(im.crop((0,340,1024,374)));im.paste(hz,(0,340));CELL['haz']=(0,1-374/512,1,1-340/512)
text('sup',0,380,420,60,'SUPPLY DROP',(235,235,225,255),44,(28,34,22,255));text('sup2',424,380,300,60,'HANDLE LIKE EGGS',(180,40,30,255),24,(226,220,200,255))
OUT='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/props/drop';os.makedirs(OUT,exist_ok=True);im.save(OUT+'/herc_t.webp',quality=88,method=6,exact=True);im.save('out/herc_t.png')
def dec(g,k,p,tess=9):x0,y0,x1,y1=CELL[k];quad(g,p,(1,1,1),uv=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)],tess=tess,kind=7)
def onskin(k,xa,xb,ya,yb,s):# a decal bent round the fuselage; s: which side
    R=2.175;n=6;x0,y0,x1,y1=CELL[k];f=lambda x,y:(x,y,s*math.sqrt(max(0,R*R-(y-1.25)**2)))
    for i in range(n):
        a,b=ya+(yb-ya)*i/n,ya+(yb-ya)*(i+1)/n;q=[f(xa,a),f(xb,a),f(xb,b),f(xa,b)];v=[y0+(y1-y0)*i/n,y0+(y1-y0)*(i+1)/n];u0,u1=(x0,x1) if s>0 else (x1,x0);u=[(u0,v[0]),(u1,v[0]),(u1,v[1]),(u0,v[1])];q,u=(q,u) if s<0 else (q[::-1],u[::-1]);nn=[(0,(p[1]-1.25),p[2]) for p in q];quad('odec',q,(1,1,1),uv=u,nr=nn,tess=1.2,kind=7)
for s in(1,-1):onskin('name',-1.6,5.6,1.95,2.65,s);onskin('round',-4.55,-3.1,1.05,2.5,s);onskin('num',-7.4,-5.3,1.55,2.05,s)
for s in(1,-1):
    x0,y0,x1,y1=CELL['flash'];z=s*.235;q=[(-17.7,7.0,z),(-19.3,7.0,z),(-19.3,8.7,z),(-17.7,8.7,z)];u=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)];q,u=(q,u) if s<0 else (q[::-1],u[::-1]);quad('odec',q,(1,1,1),uv=u,nr=[(0,0,s)]*4,kind=7)
dec('dec','gap',[(RX+.62,RY+.075,1.0),(RX+.62,RY+.075,-1.0),(RX+.12,RY+.032,-1.0),(RX+.12,RY+.032,1.0)]);x0,y0,x1,y1=CELL['haz'];
for a,b in((1.5,1.02),(-1.02,-1.5)):quad('dec',[(RX+.12,RY+.03,a),(RX+.12,RY+.03,b),(RX+.62,RY+.075,b),(RX+.62,RY+.075,a)],(1,1,1),uv=[(0,y0),(.18,y0),(.18,y1),(0,y1)],kind=7)
dec('dec','refund',[(X1-.135,2.02,-.55),(X1-.135,2.02,.55),(X1-.135,2.24,.55),(X1-.135,2.24,-.55)]);dec('dec','refund',[(bx+.095,1.76,.92),(bx+.095,1.76,-.92),(bx+.095,2.34,-.92),(bx+.095,2.34,.92)]);dec('dec','sup',[(2.04-.012,.62,-.42),(2.04-.012,.62,.42),(2.04-.012,.76,.42),(2.04-.012,.76,-.42)]);dec('dec','sup2',[(2.34,1.52,-.36),(2.34,1.52,.24),(2.34,1.64,.24),(2.34,1.64,-.36)])
def sidecard(k,x,y,w,h,s):
    zf=lambda yy:s*(math.sqrt((RI-.10)**2-(yy-CY)**2));q=[(x-w/2,y-h/2,zf(y-h/2)),(x+w/2,y-h/2,zf(y-h/2)),(x+w/2,y+h/2,zf(y+h/2)),(x-w/2,y+h/2,zf(y+h/2))];q=q if s<0 else [q[1],q[0],q[3],q[2]];dec('dec',k,q)
sidecard('rules',X0+1.29,1.72,.52,.42,1);sidecard('rules',X0+1.29,1.72,.52,.42,-1);sidecard('exit',X0+5.05,1.92,.5,.13,1);sidecard('exit',X0+7.5,1.92,.5,.13,-1);sidecard('seat',X0+8.76,1.70,.5,.13,1);sidecard('load',X0+4.4,1.70,.5,.13,-1)
say({k:(len(v[0]),len(v[3])) for k,v in M.items()})
# ---------------------------------------------------------------- light, by Blender: daylight up the ramp and the ceiling lamps; the signal lamps on their own
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=int(sys.argv[1]) if len(sys.argv)>1 else 48;sc.cycles.max_bounces=5
OB={}
for k,(P,U,C,F,N) in M.items():
    P=np.array(P);m=bpy.data.meshes.new(k);m.from_pydata([(p[0],-p[2],p[1]) for p in P],[],F);o=bpy.data.objects.new(k,m);sc.collection.objects.link(o);OB[k]=o
    ca=m.color_attributes.new('alb','FLOAT_COLOR','POINT');ca.data.foreach_set('color',np.array([(*c[:3],1) for c in C],'f').ravel());lb=m.color_attributes.new('lit','FLOAT_COLOR','POINT');m.color_attributes.active_color=lb
    mt=bpy.data.materials.new(k);mt.use_nodes=True;t=mt.node_tree;b=t.nodes['Principled BSDF'];a=t.nodes.new('ShaderNodeVertexColor');a.layer_name='alb';t.links.new(a.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.8;m.materials.append(mt)
    if all(n is not None for n in N) and len(N):m.shade_smooth()
for k in('glow','odec','dec'):OB[k].hide_render=k!='dec'
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.62,.78,1,1)
def lamp(p,e,c,s=.25):l=bpy.data.lights.new('l','AREA');l.energy=e;l.color=c;l.size=s;x=bpy.data.objects.new('l',l);x.location=(p[0],-p[2],p[1]);sc.collection.objects.link(x);return x
L1=[lamp((x,TOP-.15,0),16,(1,.93,.80),.35) for x in(X0+1.3,X0+4.4,X0+7.5,X0+10.6)];L2=[]
for s in(1,-1):x=lamp((X0+.44,1.82,s*1.58),24,(1,1,1),.12);x.rotation_euler=(math.radians(-90 if s<0 else 90)*1,0,0);x.data.type='POINT';L2.append(x)
def bake(k):
    o=OB[k]
    for x in bpy.data.objects:x.select_set(x==o)
    bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS');a=np.zeros(len(o.data.vertices)*4,'f');o.data.color_attributes['lit'].data.foreach_get('color',a);return a.reshape(-1,4)[:,:3].copy()
LIT={}
for st in(0,1):
    bg.inputs[1].default_value=1.25 if st==0 else 0
    for x in L1:x.hide_render=st==1
    for x in L2:x.hide_render=st==0
    for k in('in','floor','dec'):LIT[k,st]=bake(k);say(k,st,LIT[k,st].mean(0).round(3),np.percentile(LIT[k,st],99).round(2))
bg.inputs[1].default_value=1.;
for x in L1+L2:x.hide_render=True
for k in('in','floor','dec'):OB[k].hide_render=True
LIT['out',0]=bake('out');say('out',LIT['out',0].mean(0))
B=b'';H=dict(props=P0,ramp=[RX,RY,X0],hold=[X0,X1,TOP,HW],mesh={});enc=lambda a,t:np.round(np.sqrt(np.clip(a/t,0,1))*255)
for k,(P,U,C,F,N) in M.items():
    P,U,C,F=np.array(P),np.array(U),np.array(C),np.array(F);fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);vn=np.zeros_like(P);np.add.at(vn,F.ravel(),np.repeat(fn,3,0));vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-12
    for i,q in enumerate(N):
        if q is not None:q=np.array(q,float);vn[i]=q/np.linalg.norm(q)
    n=len(P);a=LIT.get((k,0),np.zeros((n,3)));b=LIT.get((k,1),np.zeros((n,3))).mean(1);o=len(B);col=np.concatenate([np.round(np.sqrt(np.clip(C[:,:3],0,1))*255),C[:,3:4]],1)
    B+=P.astype('<f4').tobytes()+U.astype('<f4').tobytes()+np.concatenate([np.round(vn*127),np.zeros((n,1))],1).astype('i1').tobytes()+col.astype('u1').tobytes()+np.concatenate([enc(a,3.),enc(b,3.)[:,None]],1).astype('u1').tobytes()+F.astype('<u2').tobytes();B+=b'\0'*(-len(B)%4);H['mesh'][k]=dict(o=o,v=n,i=len(F)*3);assert n<65536
open(OUT+'/herc.bin','wb').write(B);json.dump(H,open(OUT+'/herc.json','w'),separators=(',',':'));say(len(B)//1024,'KB',{f:os.path.getsize(OUT+'/'+f)//1024 for f in os.listdir(OUT)})
if len(sys.argv)>2:bpy.ops.wm.save_as_mainfile(filepath=os.getcwd()+'/out/herc.blend')
