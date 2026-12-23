# lowover.py CITY : every road or path that is over the river but under the water, and steep bridge pieces
import sys,json,numpy as np
from netq import load
from shapely.geometry import Polygon,Point
import shapely
from shapely.ops import unary_union
c={'lon':'london','bri':'bristol'}[sys.argv[1]];h,a=load(f'out/{sys.argv[1]}/network.bin');P=a['pts'].reshape(-1,3).astype(float);s=a['pstart'];n=a['pcount'];nm=h['names'];S=json.load(open(f'{c}/shore.json'))
R=unary_union([Polygon(q[0],q[1:]).buffer(0) if isinstance(q[0][0],list) else Polygon(q).buffer(0) for q in S['river']]).buffer(-1);inn=shapely.contains_xy(R,P[:,0],P[:,2])
bad=0
for e in range(len(s)):
    q=P[s[e]:s[e]+n[e]];i=inn[s[e]:s[e]+n[e]]
    if (i&(q[:,1]<13.2)).any():
        bad+=1
        print(e,int(a['osmway'][e]),nm[a['name'][e]],h['classes'][a['cls'][e]],'fl',a['flags'][e],'len',round(float(a['len'][e])),q[0].round(1).tolist(),q[-1].round(1).tolist(),'min y',q[:,1].min().round(1),'nodes',a['ea'][e],a['eb'][e])
print('bad',bad)
