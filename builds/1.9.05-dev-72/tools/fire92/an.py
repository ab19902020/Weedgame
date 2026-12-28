import json,numpy as np
V='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/vehicles/'
J=json.load(open(V+'fireengine.json'));B=open(V+'fireengine.bin','rb').read();L=J['layout'];n=J['vertices']
P=np.frombuffer(B,'f4',n*3,L['position']['offset']).reshape(-1,3);uv=np.frombuffer(B,'u2',n*2,L['uv']['offset']).reshape(-1,2)/65535;pt=np.frombuffer(B,'u1',n,L['part']['offset']);I=np.frombuffer(B,'u2',J['indices'],L['index']['offset']).reshape(-1,3);N=np.frombuffer(B,'i1',n*4,L['normal']['offset']).reshape(-1,4)
print('pos',P.min(0),P.max(0),'parts',np.unique(pt,return_counts=True),'uv',uv.min(0),uv.max(0))
for v0 in (0,):
  R={'sideA':(.5,1,0,.1875),'sideB':(.5,1,.1875,.375),'front':(.5,.75,.375,.625),'rear':(.75,1,.375,.625),'roof':(.5,1,.625,.8125),'shut':(0,.25,.5,.75)}
  c=uv[I].mean(1)
  used=np.zeros(len(I),bool)
  for k,(a,b,d,e) in R.items():
    m=(c[:,0]>a)&(c[:,0]<b)&(c[:,1]>d)&(c[:,1]<e);used|=m;q=np.unique(I[m]);
    if len(q):print(k,m.sum(),'P',P[q].min(0).round(2),P[q].max(0).round(2),'uv',uv[q].min(0).round(3),uv[q].max(0).round(3),'part',np.unique(pt[q],return_counts=True), 'n',N[q].mean(0).round(0))
  r=c[~used];u,k=np.unique((r*2048).round(0),axis=0,return_counts=True);print('rest',len(r));o=np.argsort(-k)[:14];print([(u[i].tolist(),int(k[i])) for i in o])
for p in np.unique(pt):
  q=pt==p;print('part',p,q.sum(),P[q].min(0).round(2),P[q].max(0).round(2))
from PIL import Image
im=Image.open(V+'fireengine.jpg').convert('RGB');print([im.getpixel((x,2)) for x in range(0,80,4)],[im.getpixel((x,8)) for x in range(0,80,8)])
