#!/usr/bin/env python3
"""The bought car models have their steering wheel on the left. This game drives on the left, with the driver on the right.
Turns the wheel, its column, the stalks and the hood over the dials round to the driver's side, in place: same number of corners, same file size.
usage: flipwheel.py ORIGINALS_DIR OUT_DIR   (carpack, realcars, sportcars and carlod92: .json + .bin)"""
import sys,json,numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as cc
A,B=sys.argv[1:3]
# model: wheel centre x, y; whole pieces to turn as well (by their number of corners)
SET={'carpack':{'compact':(.31,.92,()),'coupe2':(.23,.88,()),'hatch2':(.41,.95,()),'minivan':(.94,1.18,()),'offroad':(.15,1.15,()),'pickup':(.82,1.20,()),'sedan':(.45,.92,()),'sport2':(.37,.71,()),'suv2':(.53,1.2,()),'wagon':(.46,.92,())},
 'realcars':{'bmwx3':(.353,1.089,()),'bmwm3':(.384,.926,()),'volvos60':(.414,.829,(456,)),'mercedeseqc':(.376,.995,(133,100,40))},'sportcars':{'jaguargt2':(.03,.70,())}}
LJ=json.load(open(A+'/carlod92.json'));LB=bytearray(open(A+'/carlod92.bin','rb').read());table={}
for pack,cars in SET.items():
    J=json.load(open(f'{A}/{pack}.json'));D=bytearray(open(f'{A}/{pack}.bin','rb').read());L=J['layout'];nv=J['vertices']
    P=np.frombuffer(D,np.float32,count=nv*3,offset=L['position']['offset']).reshape(-1,3);N=np.frombuffer(D,np.int8,count=nv*4,offset=L['normal']['offset']).reshape(-1,4)
    I=np.frombuffer(D,np.uint16 if L['index']['bytes']//J['indices']==2 else np.uint32,count=J['indices'],offset=L['index']['offset'])
    for c in J['cars']:
        if c['name'] not in cars:continue
        wx,wy,extra=cars[c['name']];s,e=c['vStart'],c['vStart']+c['vCount'];p=P[s:e];idx=I[c['iStart']:c['iStart']+c['iCount']].reshape(-1,3)
        q=np.round(p/.001).astype(int);u,inv=np.unique(q,axis=0,return_inverse=True);inv=inv.reshape(-1);t=inv[idx.astype(int)]
        k,l=cc(coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),shape=(len(u),len(u))),directed=False);l=l[inv];box=[]
        for m in range(k):
            w=l==m;v=p[w];box.append((int(w.sum()),v.min(0),v.max(0)))
        def twin(b):return any(o is not b and abs(o[0]-b[0])<=max(3,.06*b[0]) and np.abs(o[1][:2]-b[1][:2]).max()<.04 and np.abs(o[2][:2]-b[2][:2]).max()<.04 and abs(o[1][2]+b[2][2])<.05 for o in box)
        sel=[]
        for m,b in enumerate(box):
            n,a,z=b;near=a[0]>wx-.13 and z[0]<wx+.5 and a[1]>wy-.32 and z[1]<wy+.3 and a[2]>-.72 and z[2]<-.06
            far=n in extra and z[2]>.1 and a[0]>wx-.05 and z[0]<wx+.6
            if (near and not twin(b)) or far:sel.append(m)
        mask=np.isin(l,sel);tri=mask[idx.astype(int)]
        assert (tri.all(1)==tri.any(1)).all()
        p[mask,2]*=-1;N2=N[s:e];N2[mask,2]=-np.maximum(N2[mask,2],-127);f=tri.all(1);idx[f]=idx[f][:,[0,2,1]]
        w3=P[s:e][idx[f].astype(int)].astype(float);nn=np.cross(w3[:,1]-w3[:,0],w3[:,2]-w3[:,0]);sg=(nn*N[s:e][idx[f].astype(int)][:,:,:3].astype(float).mean(1)).sum(1);good=round(float((sg>0).mean()),3)
        lod={}
        for key in('a','b'):
            o,n,w=LJ[c['name']][key];ix=np.frombuffer(LB,np.uint32 if w==4 else np.uint16,count=n,offset=o).reshape(-1,3);tr=mask[ix.astype(int)];assert (tr.all(1)==tr.any(1)).all(),(c['name'],key,int((tr.any(1)&~tr.all(1)).sum()));g=tr.all(1);ix[g]=ix[g][:,[0,2,1]];lod[key]=int(g.sum())
        wh=max((b for i,b in enumerate(box) if i in sel and .3<b[2][2]-b[1][2]<.47 and b[2][0]-b[1][0]<.26),key=lambda b:b[2][1])
        print(c['name'],'pieces',[box[m][0] for m in sel],'triangles',int(f.sum()),lod,'faces that agree with their normals',good)
    open(f'{B}/{pack}.bin','wb').write(D)
open(f'{B}/carlod92.bin','wb').write(LB)
