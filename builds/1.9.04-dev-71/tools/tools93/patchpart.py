#!/usr/bin/env python3
"""The black SUV: paint (3) or trim (0) was read from its picture corner by corner, so mirrors, wipers and the panel under the windscreen came out half and half in jagged steps.
Every patch of the skin becomes one or the other. usage: patchpart.py DIR   (changes the part bytes in DIR/carpack.bin, same size)"""
import sys,json,numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as cc
D=sys.argv[1];J=json.load(open(D+'/carpack.json'));b=bytearray(open(D+'/carpack.bin','rb').read());L=J['layout'];nv=J['vertices'];c=next(x for x in J['cars'] if x['name']=='suv2');s,n=c['vStart'],c['vCount']
p=np.frombuffer(b,np.float32,count=nv*3,offset=L['position']['offset']).reshape(-1,3)[s:s+n].astype(float);t=np.frombuffer(b,np.uint16,count=J['indices'],offset=L['index']['offset'])[c['iStart']:c['iStart']+c['iCount']].reshape(-1,3).astype(int);K=np.frombuffer(b,np.uint8,count=nv,offset=L['part']['offset'])[s:s+n]
k,l=cc(coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),shape=(n,n)),directed=False);ar=np.linalg.norm(np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]),axis=1)/2;tl=l[t[:,0]];q=K[t];paint=(q==3).sum(1)>=2;trim=(q==0).sum(1)>=2
a3=np.bincount(tl,ar*paint,k);a0=np.bincount(tl,ar*trim,k);share=a3/(a3+a0+1e-12);to=np.where((share>.9)|((share>.5)&(a3+a0>.25)),3,0);w=np.isin(K,(0,3));old=K.copy();K[w]=to[l[w]]
q=K[t];print('corners changed',int((old!=K).sum()),'of',n,'| triangles still mixed',int((q.min(1)!=q.max(1)).sum()));open(D+'/carpack.bin','wb').write(b)
