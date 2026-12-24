# marks.py FILE REGEX : every named building or structure that matches, with its id, size, height, the mapped 3D parts inside
import osmium,sys,re,numpy as np,pickle,os
from shapely.geometry import Polygon
import shapely
from pyproj import Transformer
T=Transformer.from_crs(4326,27700,always_xy=True);f=sys.argv[1];c=f+'.marks'
if not os.path.exists(c):
    O=[];P=[]
    for o in osmium.FileProcessor(f).with_areas(osmium.filter.KeyFilter('building','building:part','man_made','tourism','historic','leisure','attraction','natural')).with_filter(osmium.filter.KeyFilter('building','building:part','man_made','tourism','historic','attraction')):
        if not o.is_area(): continue
        t=dict(o.tags)
        try: r=next(iter(o.outer_rings()));p=Polygon(np.stack(T.transform(*np.array([(n.lon,n.lat) for n in r]).T),1)).buffer(0)
        except Exception: continue
        i=('w' if o.from_way() else 'r')+str(o.orig_id())
        if 'building:part' in t and 'building' not in t: P.append((p,t))
        else: O.append((i,p,t))
    pickle.dump((O,P),open(c,'wb'))
O,P=pickle.load(open(c,'rb'));tr=shapely.STRtree([p for p,_ in P]);q=re.compile(sys.argv[2],re.I)
for i,p,t in sorted(O,key=lambda v:v[2].get('name','')):
    n=t.get('name','')
    if q.search(n) and p.area>12:
        k=[j for j in tr.query(p) if p.buffer(2).contains(P[j][0].representative_point())];ctr=p.centroid;h=[float(re.match(r'[\d.]+',P[j][1]['height']).group()) for j in k if re.match(r'[\d.]+',P[j][1].get('height',''))]
        print(i,'|',n[:46],'|',t.get('building',t.get('man_made',t.get('tourism',t.get('historic','')))),'|',round(p.area),'m2 | h',t.get('height',''),'lv',t.get('building:levels',''),'| parts',len(k),'to',max(h) if h else '','|',round(ctr.x),round(ctr.y))
