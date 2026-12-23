import json,collections,sys
R=[];C={};T=0;F=[]
for f in sys.argv[1:]:
    d=json.load(open(f));R+=d['R'];T+=d['tiles'];F+=d['fail']
    for k,v in d['C'].items():
        c=C.setdefault(k,dict(n=0,shops=0,doors=0,signs=collections.Counter(),fas=[]));c['n']+=v['n'];c['shops']+=v['shops'];c['doors']+=v['doors'];c['fas']+=v.get('fas',[])
        for a,b in v['signs'].items(): c['signs'][a]+=len(b)
print('tiles',T,'failed',len(F))
for k,c in C.items(): print(k,'buildings',c['n'],'doors',c['doors'],'shops',c['shops'],'different signs',len(c['signs']),'most repeated',c['signs'].most_common(9))
K=collections.Counter((r[1],r[0]) for r in R)
for k in sorted(K): 
    L=sorted([r for r in R if (r[1],r[0])==k],key=lambda r:-abs(r[4]) if k[1] not in('awning','bar','basket','pubsign','porch','soffit','fascia') else r[4]);print(k,K[k],L[0][2:9],L[len(L)//2][4:6])
