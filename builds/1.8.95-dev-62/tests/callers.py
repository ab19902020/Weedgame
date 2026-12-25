# callers.py FILE FRAMES fn[:line] ... : who calls it, inclusive ms per frame by caller chain (3 levels)
import json,sys,collections
p=json.load(open(sys.argv[1]));n=int(sys.argv[2]);N={x['id']:x for x in p['nodes']};par={}
for x in p['nodes']:
    for c in x.get('children',[]):par[c]=x['id']
S=collections.Counter()
for s,d in zip(p['samples'],p['timeDeltas']):S[s]+=d/1000
def nm(i):
    c=N[i]['callFrame'];return c['functionName']+':'+str(c['lineNumber']+1)
for q in sys.argv[3:]:
    R=collections.Counter()
    for i,t in S.items():
        j=i;top=None
        while j is not None:
            a=nm(j)
            if a==q or a.split(':')[0]==q:top=j
            j=par.get(j)
        if top is None:continue
        ch=[];j=par.get(top)
        while j is not None and len(ch)<3:ch.append(nm(j));j=par.get(j)
        R[' < '.join(ch)]+=t
    print('==',q,'%.3f'%(sum(R.values())/n));[print('  %.3f  %s'%(t/n,k)) for k,t in R.most_common(12) if t/n>.008]
