# hitch.py FILE LIMITms : frames alternate between __fa and __fb; explains the slow ones
import json,sys,collections
p=json.load(open(sys.argv[1]));lim=float(sys.argv[2]);N={x['id']:x for x in p['nodes']};par={}
for x in p['nodes']:
    for c in x.get('children',[]):par[c]=x['id']
def nm(i):
    c=N[i]['callFrame'];return c['functionName']+':'+str(c['lineNumber']+1)
fr={}
ch={}
for i in N:
    j=i;l=[]
    while j is not None:l.append(nm(j));j=par.get(j)
    ch[i]=l
    t=[x for x in l if '__fa:' in x or '__fb:' in x]
    fr[i]=('a' if '__fa' in t[0] else 'b') if t else None
cur=None;F=[]
for s,d in zip(p['samples'],p['timeDeltas']):
    f=fr[s]
    if f is None:
        if N[s]['callFrame']['functionName'] in('(garbage collector)','(program)') and F:f=cur
        else:continue
    if f!=cur or not F:F.append([0,collections.Counter()]);cur=f
    F[-1][0]+=d/1000;F[-1][1][s]+=d/1000
B=[f for f in F if f[0]>lim];print(len(F),'frames',len(B),'slow; worst',sorted([round(f[0]) for f in B])[-12:])
I=collections.Counter();n=0
for t,c in B:
    n+=1;seen=collections.Counter()
    for s,d in c.items():
        for x in set(ch[s]):seen[x]+=d
    for k,v in seen.items():I[k]+=v
G=collections.Counter()
for t,c in F:
    if t<=lim:
        for s,d in c.items():
            for x in set(ch[s]):G[x]+=d
m=max(1,len(F)-len(B))
rows=[(I[k]/max(1,n)-G[k]/m,I[k]/max(1,n),G[k]/m,k) for k in I]
rows.sort(reverse=True)
print('extra ms in a slow frame | slow | normal')
for r in rows[:int(sys.argv[3]) if len(sys.argv)>3 else 60]:print('%6.2f %6.2f %6.2f  %s'%r)
