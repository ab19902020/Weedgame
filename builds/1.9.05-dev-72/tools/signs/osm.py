import osmium,sys,json
K={}
class H(osmium.SimpleHandler):
    def t(s,o):
        g=o.tags;n=g.get('name')
        if not n:return
        k=[(q,g.get(q)) for q in('shop','amenity','tourism','office','leisure','craft','healthcare','cuisine') if g.get(q)]
        if k:K.setdefault(n,[]).append(k)
    node=way=relation=lambda s,o:s.t(o)
for f in sys.argv[2:]:H().apply_file(f)
json.dump(K,open(sys.argv[1],'w'),ensure_ascii=False);print(len(K))
