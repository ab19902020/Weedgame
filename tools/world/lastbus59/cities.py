# Loops, depots and stops of the five cities as one small table for the game: dev56/src/bus58data.js
import json,math,re
D={ # map, depot: point on the loop, centre, yaw, height; stops as metres along the loop
 'reading':('rdg',696,(-7629.7,-2318.4),-1.046,43.79,[300,700,1055]),
 'manchester':('man',749,(-1607.8,-15764.8),2.733,39.94,[240,600,1000]),
 'liverpool':('liv',58,(-12151.5,-10632.8),2.608,15.76,[430,910,1320]),
 'london':('lon',1082,(-4464.3,-8683.8),3.083,17.13,[300,1000,1500]),
 'bristol':('bri',11,(-11970.4,-5788.8),-1.698,22.42,[355,715,1540])}
out={}
for city,(n,di0,c,yaw,hy,st) in D.items():
    p=json.load(open(f'bus/map/{n}_loop.json'));raw=open(f'bus/map/{n}.json',errors='replace').read()
    try:rd=json.loads(raw)['rd']
    except Exception as e:rd=[];print(n,'roads unreadable',e)
    N=len(p);S=[0]
    for a,b in zip(p,p[1:]+p[:1]):S.append(S[-1]+math.dist((a[0],a[2]),(b[0],b[2])))
    def at(s):
        i=min(range(N),key=lambda i:abs(S[i]-s));a,b=p[i-1],p[(i+1)%N];return i,p[i],math.atan2(b[2]-a[2],b[0]-a[0])
    def road(q):
        best=(9e9,'?')
        for r in rd:
            nm=r.get('n');P=r.get('p') or []
            if not nm:continue
            P=P if P and isinstance(P[0],(list,tuple)) else [P[i:i+3] for i in range(0,len(P)-2,3)]
            for a,b in zip(P,P[1:]):
                ax,az,bx,bz=a[0],a[-1],b[0],b[-1];dx,dz=bx-ax,bz-az;L=dx*dx+dz*dz or 1e-9;t=max(0,min(1,((q[0]-ax)*dx+(q[2]-az)*dz)/L));d=math.hypot(ax+dx*t-q[0],az+dz*t-q[2])
                if d<best[0]:best=(d,nm)
        return best
    di=di0
    # the open platform is on the left, so the depot has to lie on the left of the way the bus goes; the round starts there
    a,b=p[di-1],p[(di+1)%N];hx,hz=b[0]-a[0],b[2]-a[2];rx,rz=c[0]-p[di][0],c[1]-p[di][2];rev=(hx*rz-hz*rx)>0;L=S[-1]
    st=sorted(((S[di]-q)%L if rev else (q-S[di])%L) for q in st)
    order=[p[(di-i)%N] for i in range(N)] if rev else [p[(di+i)%N] for i in range(N)];p=order;S=[0]
    for a,b in zip(p,p[1:]+p[:1]):S.append(S[-1]+math.dist((a[0],a[2]),(b[0],b[2])))
    print(f'{city}: loop {L:.0f} m, turned round {rev}, depot {math.dist((p[0][0],p[0][2]),c):.1f} m from the bus line, road {road(p[0])}');nm=[]
    for s in st:
        i,q,h=at(s);r8=road(q);nm.append(r8[1]);print(f'   stop s {s:.0f}: {q[0]:.1f},{q[2]:.1f} heading {math.degrees(h):.0f} {r8}')
    out[city]=dict(L=round(L,1),at=[c[0],c[1],yaw,hy],stops=[round(q) for q in st],names=nm,home=road(p[0])[1],p=[[round(v*10) for v in p[i]] for i in range(0,N-1,2)])
o='const CITY58='+json.dumps(out,separators=(',',':'))+';\n';open('bus/data/loops.js','w').write(o);print(len(o),'bytes')
