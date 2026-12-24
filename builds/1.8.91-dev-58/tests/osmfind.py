import sys,osmium
ids={x for x in sys.argv[2:]}
class H(osmium.SimpleHandler):
    def way(s,w):
        if 'w%d'%w.id in ids or ('building' in w.tags and w.tags.get('name') in ids): print('w',w.id,dict(w.tags),len(w.nodes))
    def relation(s,r):
        if 'r%d'%r.id in ids or ('building' in r.tags and r.tags.get('name') in ids): print('r',r.id,dict(r.tags),len(r.members))
H().apply_file(sys.argv[1])
