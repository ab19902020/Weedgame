#!/usr/bin/env python3
"""f1mirrors.py ORIG_DIR OUT_DIR : both F1 models bring their own wing mirrors, and the game hangs a proper pair on stalks beside them.
The model's own pair is folded down into the edge of the cockpit (no hole is left, nothing else moves, the file keeps its size)."""
import json,sys,numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as cc
D,O=sys.argv[1].rstrip('/')+'/',sys.argv[2].rstrip('/')+'/'
BOX={'f1car':lambda x,y,z:(x>.44)&(x<.78)&(y>.672+np.clip(.30-z,0,1)*.35)&(z>.268)&(z<.56),
     'f1car2':lambda x,y,z:(x>.36)&(x<.54)&(y>.664)&(z>.274)&(z<.56)}
for F,box in BOX.items():
 j=json.load(open(D+F+'.json'));b=bytearray(open(D+F+'.bin','rb').read());L=j['layout'];nv=j['vertices'];c=j['cars'][0]
 P=np.frombuffer(b,np.float32,nv*3,L['position']['offset']).reshape(-1,3).copy();U=np.frombuffer(b,np.uint16,nv*2,L['uv']['offset']).reshape(-1,2).copy();N=np.frombuffer(b,np.int8,nv*4,L['normal']['offset']).reshape(-1,4).copy()
 I=np.frombuffer(b,np.uint16 if L['index']['bytes']//j['indices']==2 else np.uint32,j['indices'],L['index']['offset']).astype(int);A=np.frombuffer(b,np.uint8,nv,L['part']['offset']).copy();P0=P.copy()
 T=np.asarray(Image.open(D+c['tex']).convert('RGB')).astype(int);TH,TW=T.shape[:2]
 for r in(c,c['far']):
     s=r['vStart'];p=P[s:s+r['vCount']];t=I[r['iStart']:r['iStart']+r['iCount']].reshape(-1,3);t=t-(s if t.max()>=r['vCount'] else 0)
     q=np.round(p/.0005).astype(int);u,inv=np.unique(q,axis=0,return_inverse=True);inv=inv.reshape(-1);W=inv[t];n=len(u);pos=np.zeros((n,3));pos[inv]=p
     for sg in(1,-1):
         z=pos[:,2]*sg;sel=box(pos[:,0],pos[:,1],z)
         k=sel[W].any(1);ring=np.unique(W[k][~sel[W[k]]]);ring=ring if len(ring) else np.where(sel)[0][np.argsort(z[sel])[:3]];g=sel[W].all(1);m,l=cc(coo_matrix((np.ones(g.sum()*2),(np.r_[W[g][:,0],W[g][:,1]],np.r_[W[g][:,1],W[g][:,2]])),shape=(n,n)),directed=False)
         big=np.bincount(l[sel]);print('side',sg,'vertices',sel.sum(),'pieces',(big>3).sum(),'ring',len(ring),'x %.2f..%.2f y %.2f..%.2f z %.2f..%.2f'%(*pos[sel][:,0][[0,0]]*0+[pos[sel][:,0].min(),pos[sel][:,0].max()],pos[sel][:,1].min(),pos[sel][:,1].max(),z[sel].min(),z[sel].max()),'ring y',pos[ring][:,1].round(3).min(),pos[ring][:,1].round(3).max())
         C=pos[ring].mean(0);_=0
         # the body beside the foot of the mirror lends its colour; nothing white stays behind on the edge
         uv=U[s:s+r['vCount']]/65535.;col=T[np.clip((uv[:,1]*TH).astype(int),0,TH-1),np.clip((uv[:,0]*TW).astype(int),0,TW-1)];white=(col.min(1)>120)&(F=='f1car')
         d=((p-C)**2).sum(1);cand=np.where(~white&~sel[inv]&(p[:,1]<C[1]+.02)&(d<.2**2))[0];src=cand[np.argmin(d[cand])]
         v=np.where(sel[inv])[0];P[s+v]=C;rd=np.sqrt(((p[:,None]-pos[ring][None])**2).sum(2).min(1));e=np.where(white&(rd<.012)&~sel[inv])[0]
         for w in(v,e):U[s+w]=U[s+src];A[s+w]=A[s+src]
         N[s+v]=N[s+src];print('   edge corners recoloured',len(e),'from',col[src].astype(int))
 b[L['position']['offset']:L['position']['offset']+nv*12]=P.tobytes();b[L['uv']['offset']:L['uv']['offset']+nv*4]=U.tobytes();b[L['normal']['offset']:L['normal']['offset']+nv*4]=N.tobytes();b[L['part']['offset']:L['part']['offset']+nv]=A.tobytes()
 open(O+F+'.bin','wb').write(b);print('moved',int((P!=P0).any(1).sum()),'of',nv,'size',len(b))
