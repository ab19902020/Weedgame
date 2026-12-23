# edge.py KEY : A roads crossing the cut edge of a city's cover, plus counts inside it
import sys,osmium,json,numpy as np
from shapely.geometry import Polygon,LineString,Point
from pyproj import Transformer
T=Transformer.from_crs(4326,27700,always_xy=True)
key=sys.argv[1];f,cov=dict(liverpool=('liv.osm.pbf',[(331600,388610),(336820,388610),(336820,393450),(331600,393450)]),manchester=('man.osm.pbf',[(380330,395780),(382650,395780),(382650,396270),(387230,396270),(387230,399680),(382300,399680),(382300,398350),(380330,398350)]),london=('lon.osm.pbf',[(526300,178900),(528350,178900),(528350,177300),(531000,177300),(531000,178900),(534300,178900),(534300,179500),(539650,179500),(539650,180950),(534300,180950),(534300,182250),(530750,182250),(530750,183250),(529650,183250),(529650,182250),(526300,182250)]),bristol=('bri.osm.pbf',[(355800,171000),(360600,171000),(360600,175000),(355800,175000)]))[key]
P=Polygon(cov);import shapely;shapely.prepare(P);n=b=w=0;L=[];riv={}
fp=osmium.FileProcessor(f,osmium.osm.NODE|osmium.osm.WAY).with_locations().with_filter(osmium.filter.EmptyTagFilter())
for o in fp:
    if not o.is_way(): continue
    t=o.tags;c=[(q.lon,q.lat) for q in o.nodes if q.location.valid()]
    if len(c)<2: continue
    x,y=T.transform(*np.array(c).T)
    if 'building' in t: b+=P.contains(Point(x[0],y[0]))
    h=t.get('highway')
    if h:
        i=P.contains(Point(x[0],y[0]));w+=i
        if h in('motorway','trunk','primary','secondary') and not t.get('tunnel'):
            l=LineString(list(zip(x,y)))
            if l.crosses(P.exterior):
                q=l.intersection(P.exterior);q=list(q.geoms)[0] if hasattr(q,'geoms') else q;L.append((h,t.get('ref',''),t.get('name',''),round(q.x),round(q.y),t.get('oneway',''),t.get('lanes','')))
print(key,'km2',P.area/1e6,'buildings',b,'roads',w)
for r in sorted(L,key=lambda r:(r[4]//400,r[3])): print(r)
