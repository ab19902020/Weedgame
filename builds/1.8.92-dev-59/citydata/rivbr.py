# rivbr.py CITY : every bridge over the river: its line from bank to bank, the deck's height along it, its width
import sys,json,re,numpy as np
from netq import load
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union
c={'lon':'london','bri':'bristol'}[sys.argv[1]];h,a=load(f'out/{sys.argv[1]}/network.bin');P=a['pts'].reshape(-1,3).astype(float);s=a['pstart'];n=a['pcount'];nm=h['names'];S=json.load(open(f'{c}/shore.json'))
R=unary_union([Polygon(q[0],q[1:]).buffer(0) if isinstance(q[0][0],list) else Polygon(q).buffer(0) for q in S['river']]);G={}
for e in np.flatnonzero(a['flags']&4):
    q=P[s[e]:s[e]+n[e]];l=LineString(q[:,[0,2]])
    if not l.intersects(R):continue
    k=l.intersection(R).length
    if k<12:continue
    G.setdefault(nm[a['name'][e]] or '?'+h['classes'][a['cls'][e]]+str(int(a['osmway'][e] if a['osmway'][e] else e)),[]).append((e,q,k,float(a['width'][e]),h['classes'][a['cls'][e]]))
for k,l in sorted(G.items(),key=lambda v:np.mean(v[1][0][1][:,0])):
    A=np.concatenate([q[:,[0,2]] for _,q,_,_,_ in l]);m=A.mean(0);u=np.linalg.svd(A-m,full_matrices=False)[2][0];u=u*np.sign(u[1] or 1);v=np.array([-u[1],u[0]])
    ln=LineString([m-u*900,m+u*900]).intersection(R);g=[x for x in (ln.geoms if hasattr(ln,'geoms') else [ln]) if x.length>15];g=min(g,key=lambda x:x.distance(Point(m))) if g else None
    if g is None:continue
    a0,a1=[np.array(p) for p in (g.coords[0],g.coords[-1])];vs=np.concatenate([[(q[:,[0,2]]-m)@v+w/2,(q[:,[0,2]]-m)@v-w/2] for _,q,_,w,_ in l],1);Y=np.concatenate([q[:,1] for _,q,_,_,_ in l]);U=(A-a0)@u;L=np.hypot(*(a1-a0));prof=[round(float(Y[np.argsort(abs(U-L*t))[:2]].mean()),1) for t in (0,.25,.5,.75,1)]
    print(f'{k:34.34s} {"/".join(sorted({x[4][:5] for x in l})):16.16s} n{len(l)} [{a0[0]:.1f},{a0[1]:.1f}]-[{a1[0]:.1f},{a1[1]:.1f}] L{L:.0f} v{vs.min():.1f}..{vs.max():.1f} y{prof}')
