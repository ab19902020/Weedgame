# gapline.py : lines from Prestons Road to the Greenwich peninsula that pass over the fewest, lowest buildings
import sys,numpy as np
sys.path.insert(0,'.')
from gct import read
from shapely.geometry import LineString,Polygon
import shapely
B=[];H=[];T='out/lon/tiles/'
for ix in range(13,19):
    for iz in range(-38,-32):
        try: h,a=read(f'{T}{ix}_{iz}.bin')
        except FileNotFoundError: continue
        c=a['bC'].reshape(-1,2)/10;o=0;q=0
        for i,k in enumerate(a['bP']):
            for w in range(k):
                n=a['bR'][q];q+=1;r=c[o:o+n]+[ix*256,iz*256];o+=n
                if w==0 and len(r)>=3: B.append(Polygon(r).buffer(0));H.append(a['bM'].reshape(-1,16)[i][0])
print(len(B),'buildings');t=shapely.STRtree(B)
A=[(3741,-9132,16.5),(3730,-9086,16.3),(3754,-9174,16.9),(3764,-9206,16.9),(3782,-9263,16.9)]
import subprocess
Z=[(4376,-8909,14.6),(4279,-8903,17.7),(4341,-9004,15),(4261,-9023,16.4),(4489,-8879,15.5)]
R=[]
for p in A:
    for q in Z:
        for bow in(-120,-60,0,60,120):
            m=np.array([(p[0]+q[0])/2,(p[1]+q[1])/2]);d=np.array([q[0]-p[0],q[1]-p[1]]);d=d/np.hypot(*d);m=m+np.array([-d[1],d[0]])*bow
            u=np.linspace(0,1,40)[:,None];L=(1-u)**2*np.array(p[:2])+2*u*(1-u)*m+u**2*np.array(q[:2]);l=LineString(L);g=l.buffer(8.5);k=[i for i in t.query(g) if B[i].intersects(g)]
            R.append((len(k),round(max([H[i] for i in k],default=0)),p,q,bow,round(l.length)))
R.sort(key=lambda r:(r[0],r[1]))
for r in R[:10]: print(r)
