import json,numpy as np
V='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/vehicles/'
J=json.load(open(V+'trucks.json'));B=open(V+'trucks.bin','rb').read();L=J['layout'];C=J['cars'][0]
P=np.frombuffer(B,'f4',C['vCount']*3,0).reshape(-1,3);pt=np.frombuffer(B,'u1',C['vCount'],L['part']['offset']);I=np.frombuffer(B,'u4' if L['index']['bytes']//(C['iCount']+J['cars'][1]['iCount'])==4 else 'u2',C['iCount'],L['index']['offset']).reshape(-1,3)
print(I.max(),np.unique(pt,return_counts=True))
g=I[(pt[I]==1).all(1)];print(len(g))
import collections
par=list(range(len(P)))
def f(a):
  while par[a]!=a:par[a]=par[par[a]];a=par[a]
  return a
key={}
for i in np.unique(g):
  k=tuple(P[i].round(3));
  if k in key:par[f(i)]=f(key[k])
  else:key[k]=i
for a,b,c in g:par[f(a)]=f(b);par[f(b)]=f(c)
S=collections.defaultdict(list)
for i in np.unique(g):S[f(i)].append(i)
for k,v in S.items():
  q=P[v];print(len(v),q.min(0).round(2),q.max(0).round(2))
b=(pt!=1)&(P[:,0]>1.0)&(P[:,0]<2.4)&(P[:,1]>1.3)&(P[:,1]<2.0);print('body z at window height',np.percentile(np.abs(P[b,2]),[50,90,98,100]).round(3))
for p in np.unique(pt):print(p,P[pt==p].min(0).round(2),P[pt==p].max(0).round(2))
