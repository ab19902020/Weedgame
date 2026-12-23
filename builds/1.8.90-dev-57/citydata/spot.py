# spot.py liv|man X Z R : every road round a point, point by point (height, lift)
import sys,io,contextlib
X0,Z0,R0=map(float,sys.argv[2:5])
with contextlib.redirect_stdout(io.StringIO()): exec(open('lifts.py').read())
from shapely.geometry import LineString,Point
for i in range(len(n['pcount'])):
    s,c=int(n['pstart'][i]),int(n['pcount'][i])
    if c<2 or not int(n['flags'][i])&20: continue
    q=P[s:s+c]
    if np.hypot(q[:,0]-X0,q[:,2]-Z0).min()>R0+60: continue
    if LineString(q[:,[0,2]]).distance(Point(X0,Z0))>R0: continue
    k=np.hypot(q[:,0]-X0,q[:,2]-Z0)<R0+25
    print(i,names[n['name'][i]] or '-',h['classes'][n['cls'][i]],'fl',int(n['flags'][i]),'lay',int(n['layer'][i]),'nodes',int(n['ea'][i]),int(n['eb'][i]),'len',round(float(n['len'][i])),'|',' '.join(f'{a:.0f},{b:.0f}:{y:.1f}+{l:.1f}' for (a,y,b),l in list(zip(q[k],L[s:s+c][k]))[:16]))
