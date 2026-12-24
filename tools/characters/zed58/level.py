# Blackmoor Works: rooms, pipes, lamps and clutter; then the light, worked out by Blender and kept in two small pictures.
# x east, z south, y up, metres. `python level.py [samples] [size]` -> lvl/works.bin, works.json, works_l0.webp, works_l1.webp, plan pictures
import os,numpy as np,json,sys,math,time;T0=time.time();say=lambda *a:print('%4.0fs'%(time.time()-T0),*a,flush=True)
SMP=int(sys.argv[1]) if len(sys.argv)>1 else 24;LM=int(sys.argv[2]) if len(sys.argv)>2 else 1024
R=dict(# name: x0,z0,x1,z1,height, walls, floor, ceiling
 hall=(0,0,16,12,6.6,'blue','floor','steel'),pipe=(3,-12.5,6,-.5,3.2,'blue','floor','plast'),boil=(-4,-24,8,-13,5.2,'plast','floor','rust'),
 red=(8.5,-20.5,17.5,-16.5,3.5,'tile','floor','rust'),hive=(18,-27,36,-8.5,8.2,'brick','floor','rust'),shaft=(26,-8,29,1.5,3.1,'brick','floor','rust'),cold=(19.5,2,32,11,3.7,'tile','floor','tile'),link=(16.5,5,19,8,2.7,'tile','floor','rust'))
MAT=['blue','plast','brick','tile','floor','rust','steel','grate','flesh','wood','trim'];G={m:([],[],[],[],[],[],[]) for m in MAT};CH=[];SOL=[];LIGHT=[];GLOW=[];DECAL=[];SPAWN=[];SHUT=[];SHAFT=[];STEAM=[]
def chart(w,h):CH.append((max(w,.01),max(h,.01)));return len(CH)-1
rng=np.random.default_rng(11);V=lambda *a:np.array(a,float);room='hall';RN=list(R)
def quad(m,p,uv=None,s=3.,ch=None,nr=None):# four corners, the outside seen anticlockwise
    p=[np.array(q,float) for q in p];n=np.cross(p[1]-p[0],p[3]-p[0]);a=np.abs(n)
    if uv is None:
        if a[1]>=max(a[0],a[2]):uv=[(q[0]/s,-q[2]/s) for q in p]
        elif a[0]>a[2]:uv=[(q[2]/s,q[1]/s) for q in p]
        else:uv=[(q[0]/s,q[1]/s) for q in p]
    P,U,F,N,Ci,Cu,Nr=G[m];b=len(P);P+=p;U+=[tuple(u) for u in uv];F+=[(b,b+1,b+2),(b,b+2,b+3)];N+=[RN.index(room)]*4
    if ch is None:w,h=np.linalg.norm(p[1]-p[0]),np.linalg.norm(p[3]-p[0]);ch=(chart(w,h),0,0,w,h)
    if ch[1]=='t':c,_,u0,v0,u1,v1=ch;Cu+=[(u0,v0),(u0,v1),(u1,v1),(u1,v0)]
    else:c,u0,v0,u1,v1=ch;Cu+=[(u0,v0),(u1,v0),(u1,v1),(u0,v1)]
    Ci+=[c]*4;nn=n/(np.linalg.norm(n)+1e-12);Nr+=[nn]*4 if nr is None else [np.array(x)/(np.linalg.norm(x)+1e-12) for x in nr]
CELL=lambda x,y,w,h:(x/1024,1-(y+h)/1024,(x+w)/1024,1-y/1024)
TR=dict(haz=CELL(0,2,1024,92),eye=CELL(0,96,256,360),hand=CELL(256,96,256,360),exit=CELL(512,96,256,90),coldsign=CELL(768,96,256,90),boilsign=CELL(512,186,256,90),loadsign=CELL(768,186,256,90),volt=CELL(512,276,180,180),gauge=CELL(692,276,180,180),pap1=CELL(874,278,148,176),pap2=CELL(2,458,148,196),pap3=CELL(154,458,148,196),dred=CELL(306,458,356,196),dblue=CELL(666,458,356,196),panel=CELL(0,656,256,300),shut=CELL(258,658,380,296),cloth=CELL(646,662,180,288),door=CELL(832,656,192,300),lamp=CELL(20,966,900,48))
def tq(k,p,rep=1):x0,y0,x1,y1=TR[k];x1=x0+(x1-x0)*rep if rep<1 else x1;quad('trim',p,[(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
def box(m,lo,hi,f='xXyYzZ',s=3.,solid=False,cell=None):
    (a,b,c),(d,e,g)=lo,hi;Q=dict(x=[(a,b,c),(a,b,g),(a,e,g),(a,e,c)],X=[(d,b,g),(d,b,c),(d,e,c),(d,e,g)],y=[(a,b,c),(d,b,c),(d,b,g),(a,b,g)],Y=[(a,e,g),(d,e,g),(d,e,c),(a,e,c)],z=[(d,b,c),(a,b,c),(a,e,c),(d,e,c)],Z=[(a,b,g),(d,b,g),(d,e,g),(a,e,g)])
    for k in f:
        if cell:tq(cell,Q[k])
        else:quad(m,Q[k],s=s)
    if solid:SOL.append([min(a,d),b,min(c,g),max(a,d),e,max(c,g)])
def rot(p,o,a):c,s=math.cos(a),math.sin(a);return (o[0]+(p[0]-o[0])*c-(p[2]-o[2])*s,p[1],o[2]+(p[0]-o[0])*s+(p[2]-o[2])*c)
def cyl(m,a,b,r,n=8,s=3.,cap=False,cell=None,r2=None):
    a,b=V(*a),V(*b);d=b-a;L=np.linalg.norm(d);d/=L;u=np.cross(d,(0,1,0) if abs(d[1])<.9 else (1,0,0));u/=np.linalg.norm(u);w=np.cross(d,u);r2=r if r2 is None else r2;P=[(u*math.cos(t)+w*math.sin(t)) for t in np.arange(n+1)/n*2*math.pi]
    cw=2*math.pi*max(r,r2);cid=chart(cw,L)
    for i in range(n):
        kw=dict(ch=(cid,i/n*cw,0,(i+1)/n*cw,L),nr=[P[i],P[i+1],P[i+1],P[i]]);q=[a+P[i]*r,a+P[i+1]*r,b+P[i+1]*r2,b+P[i]*r2]
        if cell:x0,y0,x1,y1=TR[cell];quad('trim',q,[(x0+(x1-x0)*i/n,y0),(x0+(x1-x0)*(i+1)/n,y0),(x0+(x1-x0)*(i+1)/n,y1),(x0+(x1-x0)*i/n,y1)],**kw)
        else:c=2*math.pi*r/s;quad(m,q,[(i/n*c,0),((i+1)/n*c,0),((i+1)/n*c,L/s),(i/n*c,L/s)],**kw)
    if cap:
        for e,x,q in((a,-1,r),(b,1,r2)):
            for i in range(0,n,2):quad(m,[e,e+P[(i+(2 if x<0 else 0))%n]*q,e+P[i+1]*q,e+P[(i+(0 if x<0 else 2))%n]*q],s=s)
def tube(m,pts,r,n=8,s=3.):
    for a,b in zip(pts,pts[1:]):cyl(m,a,b,r,n,s)
    for p in pts[1:-1]:ball(m,p,r*1.18)
def ball(m,p,r):
    k=4;p=V(*p);cid=chart(6.2832*r,3.1416*r)
    for i in range(6):
        for j in range(k):
            f=lambda i,j:p+r*V(math.cos(i/3*math.pi)*math.sin(j/k*math.pi),math.cos(j/k*math.pi),math.sin(i/3*math.pi)*math.sin(j/k*math.pi));q=[f(i,j+1),f(i,j),f(i+1,j),f(i+1,j+1)];quad(m,q,ch=(cid,0,0,.001,.001) and (cid,i/6*6.2832*r,j/k*3.1416*r,(i+1)/6*6.2832*r,(j+1)/k*3.1416*r),nr=[x-p for x in q])
def cable(a,b,sag,r=.012,n=8):
    a,b=V(*a),V(*b);q=[a+(b-a)*t-V(0,4*sag*t*(1-t),0) for t in np.arange(n+1)/n]
    for x,y in zip(q,q[1:]):cyl('rust',x,y,r,4)
def wall(m,x0,z0,x1,z1,h,holes=(),y0=0,t=.5,solid=True):# seen from the left of the way it runs; holes (u0,v0,u1,v1); t = thickness behind
    L=math.hypot(x1-x0,z1-z0);dx,dz=(x1-x0)/L,(z1-z0)/L;nx,nz=-dz,dx;P=lambda u,v,d=0:(x0+dx*u-nx*d,y0+v,z0+dz*u-nz*d);U=sorted({0,L,*[q for o in holes for q in(o[0],o[2])]});Y=sorted({0,h,*[q for o in holes for q in(o[1],o[3])]})
    cid=chart(L,h)
    for a,b in zip(U,U[1:]):
        for c,d in zip(Y,Y[1:]):
            if any(o[0]<=a and b<=o[2] and o[1]<=c and d<=o[3] for o in holes):continue
            quad(m,[P(a,c),P(b,c),P(b,d),P(a,d)],[(a/3,c/3),(b/3,c/3),(b/3,d/3),(a/3,d/3)],ch=(cid,a,c,b,d))
    for a,c,b,d in holes:
        quad(m,[P(a,c),P(a,c,t),P(a,d,t),P(a,d)]);quad(m,[P(b,c,t),P(b,c),P(b,d),P(b,d,t)]);quad(m,[P(a,d),P(a,d,t),P(b,d,t),P(b,d)])
        if c>0:quad(m,[P(a,c,t),P(a,c),P(b,c),P(b,c,t)])
        else:quad('floor',[P(a,.0,t),P(a,.0),P(b,.0),P(b,.0,t)])
    if solid:
        for a,b in zip(U,U[1:]):
            H=[o for o in holes if o[0]<=a and b<=o[2]]
            def S(c,d):q=[P(a,0),P(b,0),P(a,0,t),P(b,0,t)];SOL.append([min(i[0] for i in q),y0+c,min(i[2] for i in q),max(i[0] for i in q),y0+d,max(i[2] for i in q)])
            if not H:S(0,h)
            else:
                y=0
                for o in sorted(H,key=lambda o:o[1]):
                    if o[1]-y>.3 or o[1]>y>0:S(y,o[1])
                    y=o[3]
                if y<h:S(y,h)
def light(p,c,e,size,k=0,kind='bulb',d=(0,-1,0),f=0):LIGHT.append(dict(p=p,c=c,e=e,s=size,k=k,t=kind,d=d,f=f))
def tubelamp(x,y,z,a=0,c=(.72,1,.92),e=60,f=0,k=0,L=1.3):
    dx,dz=math.cos(a),math.sin(a);X=lambda u,v,w:(x+dx*u-dz*w,y+v,z+dz*u+dx*w)
    for s in(-1,1):cable(X(s*L*.4,.05,0),X(s*L*.4,.6,0),0,.006,1)
    quad('steel',[X(-L/2,.06,-.09),X(L/2,.06,-.09),X(L/2,.06,.09),X(-L/2,.06,.09)][::-1]);quad('steel',[X(-L/2,.0,.09),X(L/2,.0,.09),X(L/2,.06,.05),X(-L/2,.06,.05)]);quad('steel',[X(L/2,.0,-.09),X(-L/2,.0,-.09),X(-L/2,.06,-.05),X(L/2,.06,-.05)])
    GLOW.append(dict(p=(x,y-.02,z),a=a,w=L*.96,h=.05,c=c,e=e,k=k,f=f,t='tube'));light((x,y-.07,z),c,e,(L,.08,a),k,'tube',f=f)
def bulb(x,y,z,c=(1,.72,.34),e=40,f=0,k=0,n=(0,-1,0)):
    n=V(*n);p=V(x,y,z);cyl('rust',p-n*.05,p,.075,8);b=p+n*.09
    for i in range(6):t=i/6*2*math.pi;u=np.cross(n,(0,0,1) if abs(n[2])<.9 else (1,0,0));u/=np.linalg.norm(u);w=np.cross(n,u);o=u*math.cos(t)+w*math.sin(t);tube('rust',[p+o*.085,p+o*.085+n*.13,p+n*.185],.006,3)
    GLOW.append(dict(p=tuple(b),r=.055,c=c,e=e,k=k,f=f,t='bulb'));light(tuple(p+n*.2),c,e,.12,k,'bulb',f=f)
def barrel(x,z,c='dred',a=0,lie=False):
    r,h=.29,.88
    if lie:
        b=(x+math.cos(a)*h,r,z+math.sin(a)*h);cyl('trim',(x,r,z),b,r,14,cell=c);cyl('rust',(x,r,z),b,r*.985,10,cap=True);SOL.append([min(x,b[0])-.25,0,min(z,b[2])-.25,max(x,b[0])+.25,.6,max(z,b[2])+.25])
    else:
        cyl('trim',(x,0,z),(x,h,z),r,14,cell=c)
        for y in(.01,.3,.59,.875):cyl('rust',(x,y-.012,z),(x,y+.012,z),r*1.035,14)
        cyl('rust',(x,h-.06,z),(x,h-.03,z),r*.98,12,cap=True);SOL.append([x-.27,0,z-.27,x+.27,h,z+.27])
def crate(x,z,s=.8,a=0,y=0):
    h=s*.9;o=(x,0,z);c=[rot((x+i*s/2,0,z+j*s/2),o,a) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]
    for i in range(4):p,q=c[i],c[(i+1)%4];quad('wood',[(q[0],y,q[2]),(p[0],y,p[2]),(p[0],y+h,p[2]),(q[0],y+h,q[2])],[(0,0),(s/1.6,0),(s/1.6,h/1.6),(0,h/1.6)])
    quad('wood',[(p[0],y+h,p[2]) for p in c][::-1],[(0,0),(s/1.6,0),(s/1.6,s/1.6),(0,s/1.6)]);m=s/2*(abs(math.cos(a))+abs(math.sin(a)));SOL.append([x-m*.92,y,z-m*.92,x+m*.92,y+h,z+m*.92])
def papers(x0,z0,x1,z1,n):
    for i in range(n):
        x,z,a=rng.uniform(x0,x1),rng.uniform(z0,z1),rng.uniform(0,6.28);w,h=.105,.15;o=(x,0,z);y=.008+i%7*.0016;tq(['pap1','pap2','pap3'][i%3],[rot(q,o,a) for q in((x-w,y,z+h),(x+w,y+rng.uniform(0,.012),z+h),(x+w,y,z-h),(x-w,y+rng.uniform(0,.02),z-h))])
def rubble(x0,z0,x1,z1,n,m='brick'):
    for i in range(n):
        x,z,a=rng.uniform(x0,x1),rng.uniform(z0,z1),rng.uniform(0,6.28);s=rng.uniform(.025,.085);o=(x,0,z);b=[rot((x+i*s*1.4,0,z+j*s),o,a) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))];h=s*rng.uniform(.7,1.5)
        for k in range(4):p,q=b[k],b[(k+1)%4];quad(m,[(q[0],0,q[2]),(p[0],0,p[2]),(p[0],h,p[2]),(q[0],h,q[2])])
        quad(m,[(p[0],h,p[2]) for p in b][::-1])
def poster(k,x,y,z,w,h,n,tilt=0):# n: the way it faces
    n=V(*n);u=np.cross((0,1,0),n);v=V(0,1,0);c,s=math.cos(tilt),math.sin(tilt);u,v=u*c+v*s,v*c-u*s;p=V(x,y,z)+n*.012;q=[p-u*w-v*h,p+u*w-v*h,p+u*w+v*h,p-u*w+v*h];q[2]=q[2]+n*.02;tq(k,q)
def decal(i,p,n,s,a=0):DECAL.append(dict(i=i,p=p,n=n,s=s,a=a,r=RN.index(room)))
def rail(pts,h=1.05):
    for a,b in zip(pts,pts[1:]):
        a,b=V(*a),V(*b);L=np.linalg.norm(b-a);n=max(1,round(L/1.3))
        for y in(h,h*.52):cyl('steel',a+V(0,y,0),b+V(0,y,0),.022,6)
        for i in range(n+1):p=a+(b-a)*i/n;cyl('steel',p,p+V(0,h,0),.022,6)
        SOL.append([min(a[0],b[0])-.05,a[1],min(a[2],b[2])-.05,max(a[0],b[0])+.05,a[1]+h,max(a[2],b[2])+.05])
def shutter(id,x,z,w,h,n,spawn=None,start=0,sign=None):# a rolling door in a striped frame; the slab itself moves, so it is not part of the building
    n=V(*n);u=np.cross((0,1,0),n);p=V(x,0,z);t=.22;f=n*.06
    for s in(-1,1):a=p+u*s*(w/2+t/2)+f;tq('haz',[a-u*t/2,a+u*t/2,a+u*t/2+V(0,h+t,0),a-u*t/2+V(0,h+t,0)]) if False else hazv(a,u,n,t,h+t)
    a=p+f+V(0,h,0);x0,y0,x1,y1=TR['haz'];quad('trim',[a-u*(w/2+t),a+u*(w/2+t),a+u*(w/2+t)+V(0,t,0),a-u*(w/2+t)+V(0,t,0)],[(x0,y0),(x0+(x1-x0)*min(1,(w+2*t)/4),y0),(x0+(x1-x0)*min(1,(w+2*t)/4),y1),(x0,y1)])
    e=p+V(0,h+t+.26,0)+n*.2;cyl('steel',e-u*(w/2+.2),e+u*(w/2+.2),.2,10,cap=True);SHUT.append(dict(id=id,p=(x,0,z),n=tuple(n),w=w,h=h,open=start,spawn=spawn))
def hazv(a,u,n,t,h):
    x0,y0,x1,y1=TR['haz'];k=min(1,h/3.4);quad('trim',[a-u*t/2,a+u*t/2,a+u*t/2+V(0,h,0),a-u*t/2+V(0,h,0)],[(x0,y1),(x0,y0),(x0+(x1-x0)*k,y0),(x0+(x1-x0)*k,y1)]);b=a-n*.06
    for s in(-1,1):quad('steel',[b+u*s*t/2,a+u*s*t/2,a+u*s*t/2+V(0,h,0),b+u*s*t/2+V(0,h,0)][::s])
def window(x,y,z,w,h,n,nx=4,ny=3,c=(.36,.62,.72),e=130,shaft=None,broken=.3):# iron panes with the moon behind
    n=V(*n);u=np.cross((0,1,0),n);p=V(x,y,z)-n*.25
    for i in range(nx+1):q=p+u*(-w/2+w*i/nx);cyl('steel',q-V(0,h/2,0),q+V(0,h/2,0),.02 if i%nx else .035,5)
    for j in range(ny+1):q=p+V(0,-h/2+h*j/ny,0);cyl('steel',q-u*w/2,q+u*w/2,.02 if j%ny else .035,5)
    for i in range(nx):
        for j in range(ny):
            if rng.random()>broken:q=p+u*(-w/2+w*(i+.5)/nx)+V(0,-h/2+h*(j+.5)/ny,0)-n*.02;GLOW.append(dict(p=tuple(q),n=tuple(n),w=w/nx*.94,h=h/ny*.94,c=c,e=e*(.35+.5*rng.random()),k=0,f=0,t='pane'))
    light(tuple(p+n*.05),c,e,(w,h),0,'window',tuple(n))
    if shaft:SHAFT.append(dict(p=tuple(p),n=tuple(n),w=w,h=h,d=shaft,c=c))
def bodybag(x,y,z,L=1.75,r=.27):
    n=9;m=10;P=[]
    for i in range(n+1):
        t=i/n;q=r*(.35+.75*math.sin(math.pi*min(1,t*1.05+.03))**.6)*(1+.10*math.sin(t*19));P.append([(x+q*math.cos(k/m*6.2832)*1.0,y-L*t,z+q*.8*math.sin(k/m*6.2832)) for k in range(m+1)])
    x0,y0,x1,y1=TR['cloth'];cid=chart(6.2832*r,L)
    for i in range(n):
        for k in range(m):quad('trim',ch=(cid,'t',k/m*6.2832*r,L*(i+1)/n,(k+1)/m*6.2832*r,L*i/n),p=[P[i+1][k],P[i][k],P[i][k+1],P[i+1][k+1]],uv=[(x0+(x1-x0)*k/m,y1-(y1-y0)*(i+1)/n),(x0+(x1-x0)*k/m,y1-(y1-y0)*i/n),(x0+(x1-x0)*(k+1)/m,y1-(y1-y0)*i/n),(x0+(x1-x0)*(k+1)/m,y1-(y1-y0)*(i+1)/n)])
    for t in(.2,.5,.78):cyl('rust',(x,y-L*t-.015,z),(x,y-L*t+.015,z),r*(.35+.75*math.sin(math.pi*min(1,t*1.05+.03))**.6)*1.04,10)
    cyl('steel',(x,y,z),(x,y+.35,z),.013,5);SOL.append([x-.2,y-L,z-.18,x+.2,y,z+.18])
def bed(x,z,a=0,body=True):
    o=(x,0,z);T=lambda u,y,w:rot((x+u,y,z+w),o,a)
    for u in(-.95,.95):
        for w in(-.4,.4):cyl('steel',T(u,0,w),T(u,.95 if u<0 else .7,w),.02,6)
        cyl('steel',T(u,.95 if u<0 else .7,-.4),T(u,.95 if u<0 else .7,.4),.02,6)
        for w in(-.2,0,.2):cyl('steel',T(u,.45,w),T(u,.95 if u<0 else .7,w),.012,4)
    x0,y0,x1,y1=TR['cloth'];uv=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
    quad('trim',[T(-.93,.5,.39),T(.93,.5,.39),T(.93,.5,-.39),T(-.93,.5,-.39)],uv);[quad('trim',[T(-.93,.36,s*.39),T(.93,.36,s*.39),T(.93,.5,s*.39),T(-.93,.5,s*.39)][::s],uv) for s in(1,-1)];quad('trim',[T(.93,.36,.39),T(.93,.36,-.39),T(.93,.5,-.39),T(.93,.5,.39)],uv)
    if body:
        n,m=10,7;H=lambda t:.10+.16*math.exp(-((t-.13)/.07)**2)+.15*math.exp(-((t-.38)/.16)**2)+.09*math.exp(-((t-.9)/.05)**2);W=lambda t:.13+.17*math.exp(-((t-.4)/.25)**2)
        P=[[T(-.85+1.7*i/n,.5+H(i/n)*math.sin(math.pi*k/m)**.7,W(i/n)*math.cos(math.pi*k/m)) for k in range(m+1)] for i in range(n+1)]
        cid=chart(1.7,.9)
        for i in range(n):
            for k in range(m):quad('trim',ch=(cid,1.7*i/n,.9*k/m,1.7*(i+1)/n,.9*(k+1)/m),p=[P[i][k],P[i+1][k],P[i+1][k+1],P[i][k+1]],uv=[(x0+(x1-x0)*k/m,y0+(y1-y0)*i/n),(x0+(x1-x0)*k/m,y0+(y1-y0)*(i+1)/n),(x0+(x1-x0)*(k+1)/m,y0+(y1-y0)*(i+1)/n),(x0+(x1-x0)*(k+1)/m,y0+(y1-y0)*i/n)])
    c=[T(u,0,w) for u in(-1,1) for w in(-.45,.45)];SOL.append([min(q[0] for q in c)+.05,0,min(q[2] for q in c)+.05,max(q[0] for q in c)-.05,.75,max(q[2] for q in c)-.05])
def slab(r):
    global room;room=r;x0,z0,x1,z1,h,w,f,c=R[r];quad(f,[(x0,0,z1),(x1,0,z1),(x1,0,z0),(x0,0,z0)],s=4.);quad(c,[(x0,h,z0),(x1,h,z0),(x1,h,z1),(x0,h,z1)],s=4.);return x0,z0,x1,z1,h,w
D=lambda a,b,h=2.35:(a,0,b,h)
exec(open('works.py').read())
# --- out to Blender
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;OB=[];ALL=[];off=0;meta=[]
MC=dict(blue=(.12,.13,.13),plast=(.27,.20,.10),brick=(.14,.07,.05),tile=(.30,.32,.28),floor=(.075,.07,.062),rust=(.11,.08,.05),steel=(.12,.12,.11),grate=(.06,.055,.05),flesh=(.17,.03,.03),wood=(.08,.06,.04),trim=(.2,.15,.1))
P=[];U=[];F=[];M=[];RM=[];CI=[];CU=[];NR=[]
for k,m in enumerate(MAT):
    a,u,f,r,ci,cu,nr=G[m];b=len(P);P+=a;U+=u;F+=[(i+b,j+b,l+b) for i,j,l in f];M+=[k]*len(f);RM+=r;CI+=ci;CU+=cu;NR+=nr
P=np.array(P);U=np.array(U);F=np.array(F);M=np.array(M);RM=np.array(RM);CI=np.array(CI);CU=np.array(CU);NR=np.array(NR);CS=np.array(CH);say('corners',len(P),'triangles',len(F),'strips',len(CS))
def layout(k):# shelves, tallest first; k texels a metre, small things finer
    w=np.maximum(np.ceil(CS*k*np.clip(1.4-CS.min(1,keepdims=True)*.4,1,1.4)),1)+1;t=w[:,1]>w[:,0];w[t]=w[t][:,::-1];o=np.lexsort((-w[:,0],-w[:,1]));x=y=1;hh=0;at_=np.zeros((len(w),2))
    for i in o:
        if x+w[i,0]+1>LM:x=1;y+=hh+1;hh=0
        if hh==0:hh=w[i,1]
        at_[i]=x,y;x+=w[i,0]+1
        if w[i,0]+2>LM:return None
    return (at_,w,t) if y+hh+1<=LM else None
lo,hi=1.,90.
for _ in range(18):
    k=(lo+hi)/2
    if layout(k):lo=k
    else:hi=k
at_,w_,t_=layout(lo);q=CU/CS[CI];q=np.where(t_[CI][:,None],q[:,::-1],q);LU=(at_[CI]+.5+q*(w_[CI]-1))/LM;say('light texels a metre',round(lo,2),'used',round((w_.prod(1)).sum()/LM**2,3))
me=bpy.data.meshes.new('w');me.from_pydata(np.stack([P[:,0],-P[:,2],P[:,1]],1).tolist(),[],F.tolist())
for m in MAT:
    x=bpy.data.materials.new(m);x.use_nodes=True;x.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*MC[m],1);x.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=1;x.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0;me.materials.append(x)
me.polygons.foreach_set('material_index',M);l_=me.uv_layers.new(name='l');l_.data.foreach_set('uv',LU[F.ravel()].ravel());o=bpy.data.objects.new('w',me);sc.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
def lamps(k):
    for x in [x for x in bpy.data.objects if x.name.startswith('L')]:bpy.data.objects.remove(x)
    import mathutils
    for i,l in enumerate(LIGHT):
        if l['k']!=k:continue
        t=l['t'];p=l['p']
        if t in('tube','window'):
            q=bpy.data.lights.new('q','AREA');q.shape='RECTANGLE';q.size,q.size_y=l['s'][0],l['s'][1];d=mathutils.Vector((l['d'][0],-l['d'][2],l['d'][1])) if t=='window' else mathutils.Vector((0,0,-1))
            if t=='window':d=(d+mathutils.Vector((0,0,-.55))).normalized();q.spread=math.radians(100)
            ob=bpy.data.objects.new('L%d'%i,q);ob.rotation_euler=d.to_track_quat('-Z','Y').to_euler() if t=='window' else (0,0,-l['s'][2]);q.energy=l['e']
        else:q=bpy.data.lights.new('q','POINT');q.shadow_soft_size=l['s'];q.energy=l['e'];ob=bpy.data.objects.new('L%d'%i,q)
        q.color=l['c'];ob.location=(p[0],-p[2],p[1]);sc.collection.objects.link(ob)
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=SMP;sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=4;sc.render.bake.use_pass_color=False;sc.render.bake.use_pass_direct=True;sc.render.bake.use_pass_indirect=True;sc.render.bake.margin=1;sc.render.bake.margin_type='EXTEND';sc.cycles.use_denoising=False;w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(0,0,0,1)
if os.environ.get('VIEW'):
    lamps(int(os.environ.get('SET','0')))
    for i,v in enumerate(os.environ['VIEW'].split(';')):
        x,y,z,yw,pt=[eval(q,dict(PI=math.pi)) for q in v.split(',')];ca=bpy.data.cameras.new('c');ca.sensor_fit='VERTICAL';ca.angle=math.radians(74);oc=bpy.data.objects.new('c',ca);sc.collection.objects.link(oc);oc.location=(x,-z,y);oc.rotation_euler=(math.pi/2+pt,0,yw);sc.camera=oc
        sc.render.resolution_x,sc.render.resolution_y=960,432;sc.render.resolution_percentage=50;sc.cycles.samples=24;sc.cycles.use_denoising=False;sc.view_settings.view_transform='Standard';sc.view_settings.exposure=1.5;sc.render.filepath='/tmp/claude-0/s/402911906921/scratchpad/shots/bv%d.png'%i;bpy.ops.render.render(write_still=True)
    sys.exit()
from PIL import Image;from scipy import ndimage as ndi;LMS=[]
for k in(0,1):
    lamps(k);im=bpy.data.images.new('b%d'%k,LM,LM,float_buffer=True)
    for x in me.materials:
        n=x.node_tree.nodes.get('bk') or x.node_tree.nodes.new('ShaderNodeTexImage');n.name='bk';n.image=im;x.node_tree.nodes.active=n
    bpy.ops.object.bake(type='DIFFUSE');a=np.empty(LM*LM*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(LM,LM,4)[...,:3];LMS.append(a);say('light',k,'mean',a.mean().round(4),'max',np.percentile(a,99.5).round(3))
# what the light is like in the open air of the rooms: little cubes that cast nothing, one patch of texels a face
GX0,GZ0,GS=-8.25,-28.5,.75;NX,NZ=66,60;pv=[];pf=[];pu=[];e=.02;PW,PH=NX*2,NZ*12
for iz in range(NZ):
    for ix in range(NX):
        c=V(GX0+ix*GS,1.2,GZ0+iz*GS)
        for a in range(3):
            for s in(1,-1):
                n=np.zeros(3);n[a]=s;u=np.zeros(3);u[(a+1)%3]=1;w=np.cross(n,u);b=len(pv);q=[c+e*(n-u-w),c+e*(n+u-w),c+e*(n+u+w),c+e*(n-u+w)];pv+=[(x[0],-x[2],x[1]) for x in q];pf.append((b,b+1,b+2,b+3));f=a*2+(0 if s>0 else 1);x0,y0=ix*2/PW,(f*NZ+iz)*2/PH;x1,y1=x0+2/PW,y0+2/PH;pu+=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
pm=bpy.data.meshes.new('p');pm.from_pydata(pv,[],pf);l_=pm.uv_layers.new(name='l');l_.data.foreach_set('uv',np.array(pu).ravel());po=bpy.data.objects.new('p',pm);sc.collection.objects.link(po);mp=bpy.data.materials.new('p');mp.use_nodes=True;mp.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0;pm.materials.append(mp)
for k_ in('visible_diffuse','visible_glossy','visible_shadow','visible_transmission','visible_volume_scatter'):setattr(po,k_,False)
for x in bpy.data.objects:x.select_set(x==po)
bpy.context.view_layer.objects.active=po;PR=[];sc.cycles.samples=max(64,SMP*2);sc.render.bake.margin=0
for k in(0,1):
    lamps(k);im=bpy.data.images.new('pb%d'%k,PW,PH,float_buffer=True);n=mp.node_tree.nodes.get('bk') or mp.node_tree.nodes.new('ShaderNodeTexImage');n.name='bk';n.image=im;mp.node_tree.nodes.active=n;bpy.ops.object.bake(type='DIFFUSE');a=np.empty(PW*PH*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(PH,PW,4)[...,:3];PR.append(a.reshape(NZ*6,2,NX,2,3).mean((1,3)));say('open air',k,PR[-1].mean().round(4))
np.savez_compressed('lvl/raw.npz',a=LMS[0],b=LMS[1],pa=PR[0],pb=PR[1],grid=[GX0,GZ0,GS,NX,NZ])
np.savez('lvl/geo.npz',co=P,uv=U,lu=LU,nr=NR,F=F,mt=M,rm=RM,cid=CI)
json.dump(dict(rooms={k:v for k,v in R.items()},mats=MAT,solid=SOL,light=LIGHT,glow=GLOW,decal=DECAL,spawn=SPAWN,shut=SHUT,shaft=SHAFT,steam=STEAM),open('lvl/meta.json','w'),default=float);say('done')
