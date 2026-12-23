# atpt.py CITY E,N ... : the building at (or nearest) each map point
import sys,pickle
from shapely.geometry import Point
O,P=pickle.load(open(f'{sys.argv[1]}.osm.pbf.marks','rb'))
for a in sys.argv[2:]:
    e,n=map(float,a.split(','));q=Point(e,n);l=sorted((p.distance(q),i,t.get('name',''),t.get('building',''),round(p.area),t.get('height'),t.get('building:levels')) for i,p,t in O if p.distance(q)<40 and p.area>30)[:3];print(a,l)
