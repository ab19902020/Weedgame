# lifts.py liv|man : the streets that stand furthest above the ground, and the steepest ones
import sys,json,zlib,struct,numpy as np
src=open('/home/user/Weedgame/tools/world/merge_city.py').read(); i=src.index('DT ='); exec(src[i:src.index('\n',i)]); i=src.index('def read(f)'); exec(src[i:src.index('def pack')])
h,n=read(f'out/{sys.argv[1]}/network.bin'); names=h['names']; P=n['pts'].reshape(-1,3); L=n['lift']/100; r=[]; g=[]
for i in range(len(n['pcount'])):
    s,c=int(n['pstart'][i]),int(n['pcount'][i]); f=int(n['flags'][i])
    if not f&16 or f&8: continue
    r.append((float(L[s:s+c].max()),i)); d=np.hypot(np.diff(P[s:s+c,0]),np.diff(P[s:s+c,2])); v=np.abs(np.diff(P[s:s+c,1])); 
    if c>2: k=int((v/d.clip(3)).argmax()); g.append((float((v/d.clip(3))[k]),i,s+k,float(v[k])))
print('over 1 m',sum(q[0]>1 for q in r),'over 3 m',sum(q[0]>3 for q in r))
for q,i in sorted(r)[::-1][:14]: s=int(n['pstart'][i]); print(round(q,1),names[n['name'][i]],'fl',int(n['flags'][i]),'lay',int(n['layer'][i]),np.round(P[s]).tolist(),'len',round(float(n['len'][i])))
g.sort(reverse=True); print('steeper than 12%:',sum(q[0]>.12 for q in g),'over 20%:',sum(q[0]>.2 for q in g))
for q,i,k,v in g[:10]: print(round(q,2),round(v,2),names[n['name'][i]],h['classes'][n['cls'][i]],'fl',int(n['flags'][i]),np.round(P[k]).tolist())
