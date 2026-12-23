# foot.py CITY id id ... : footprint size, heading, middle in game metres, building tag, level tags
import sys,pickle,numpy as np,shapely,json
from shapely.geometry import Polygon,Point
import shapely.affinity as af
c=sys.argv[1];O,P=pickle.load(open(f'{c}.osm.pbf.marks','rb'));D={i:(p,t) for i,p,t in O};tr=shapely.STRtree([p for p,_ in P])
S=json.load(open({'lon':'london','bri':'bristol'}[c]+'/shore.json'));cov=S['cover'];cov=Polygon(cov[0],cov[1:]) if isinstance(cov[0][0],list) else Polygon(cov)
at={'lon':(534594,170975),'bri':(371000,167720)}[c]
for i in sys.argv[2:]:
    if i not in D: print(i,'-- not found');continue
    p,t=D[i];r=np.array(p.minimum_rotated_rectangle.exterior.coords);d=np.diff(r,axis=0);l=np.hypot(*d.T)[:2];k=int(np.argmax(l));a=np.degrees(np.arctan2(-d[k][1],d[k][0]))%180;m=p.centroid;x,z=(m.x-at[0])/.999677,-(m.y-at[1])/.999677
    n=len([1 for j in tr.query(p) if p.covers(P[j][0].representative_point())])
    print(i,t.get('name','')[:30],'|bld',t.get('building'),'|',f'{max(l):.0f}x{min(l):.0f} a{a:.0f}',f'({x:.0f},{z:.0f})','in' if cov.contains(Point(x,z)) else 'OUT','fill%.2f'%(p.area/(l[0]*l[1])),'n',len(p.exterior.coords),'h',t.get('height'),'lv',t.get('building:levels'),'parts',n)
