import sys,osmium
f,lon,lat,r=sys.argv[1],*map(float,sys.argv[2:5])
class H(osmium.SimpleHandler):
    def area(s,a):
        if not('building' in a.tags or 'building:part' in a.tags or 'tourism' in a.tags): return
        P=[(n.lon,n.lat) for o in a.outer_rings() for n in o]; x=sum(p[0] for p in P)/len(P); y=sum(p[1] for p in P)/len(P)
        if abs(x-lon)<r*1.6 and abs(y-lat)<r:
            import math; A=0
            for i in range(len(P)-1): A+=P[i][0]*P[i+1][1]-P[i+1][0]*P[i][1]
            print('w' if a.from_way() else 'r',a.orig_id(),round(abs(A)/2*111320*69300),{k:v for k,v in dict(a.tags).items() if k in('name','building','building:part','height','layer','tourism','building:levels','heritage')})
H().apply_file(f,locations=True)
