import sys,osmium,numpy as np,pickle,shapely
from shapely.geometry import Polygon
from pyproj import Transformer
T=Transformer.from_crs(4326,27700,always_xy=True);f=sys.argv[1];O=[]
for o in osmium.FileProcessor(f).with_areas(osmium.filter.KeyFilter('natural','waterway','landuse','leisure')):
    if not o.is_area(): continue
    t=o.tags
    if t.get('natural')!='water' and t.get('waterway') not in('riverbank','dock') and t.get('landuse')!='basin': continue
    for r in o.outer_rings():
        try: p=Polygon(np.stack(T.transform(*np.array([(n.lon,n.lat) for n in r]).T),1),[np.stack(T.transform(*np.array([(n.lon,n.lat) for n in q]).T),1) for q in o.inner_rings(r)]).buffer(0)
        except Exception as e: print('bad',o.orig_id(),e); continue
        if p.area>3000: O.append((p.area,('w' if o.from_way() else 'r')+str(o.orig_id()),t.get('name',''),t.get('water',''),[round(v) for v in p.bounds]))
for a in sorted(O,reverse=True)[:34]: print(a)
