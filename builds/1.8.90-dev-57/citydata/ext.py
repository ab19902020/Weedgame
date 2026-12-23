# ext.py SRC OUT W S E N : everything in a box, with whole ways and whole relations' own ways, out of a region's map file
import sys,osmium
src,out=sys.argv[1:3];W,S,E,N=map(float,sys.argv[3:7]);ways=set();rels=set()
fp=osmium.FileProcessor(src,osmium.osm.NODE|osmium.osm.WAY).with_locations().with_filter(osmium.filter.EmptyTagFilter())
nodes=set()
for o in fp:
    if o.is_node():
        if W<=o.location.lon<=E and S<=o.location.lat<=N: nodes.add(o.id)
    else:
        for n in o.nodes:
            l=n.location
            if l.valid() and W<=l.lon<=E and S<=l.lat<=N: ways.add(o.id);break
# untagged ways of multipolygons too: any way with a node in the box
for o in osmium.FileProcessor(src,osmium.osm.NODE|osmium.osm.WAY).with_locations():
    if o.is_way() and o.id not in ways:
        for n in o.nodes:
            l=n.location
            if l.valid() and W<=l.lon<=E and S<=l.lat<=N: ways.add(o.id);break
big=set()
for o in osmium.FileProcessor(src,osmium.osm.RELATION):
    t=o.tags
    if any((m.type=='w' and m.ref in ways) or (m.type=='n' and m.ref in nodes) for m in o.members):
        rels.add(o.id)
        if t.get('type') in('multipolygon','building') and len(o.members)<400: big|={m.ref for m in o.members if m.type=='w'}
ways|=big
with osmium.BackReferenceWriter(out,ref_src=src,overwrite=True,remove_tags=True) as wr:
    for o in osmium.FileProcessor(src):
        if (o.is_node() and o.id in nodes) or (o.is_way() and o.id in ways) or (o.is_relation() and o.id in rels): wr.add(o)
print(out,len(nodes),'nodes',len(ways),'ways',len(rels),'relations')
