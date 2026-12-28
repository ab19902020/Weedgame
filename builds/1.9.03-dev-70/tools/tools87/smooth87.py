# evens out the normals of the police, van and ambulance models: they were made of loose pieces, each lit on its own. Same file size.
import json,numpy as np,sys,shutil,os
from scipy.spatial import cKDTree
src,dst=sys.argv[1],sys.argv[2];j=json.load(open(src.replace('.bin','.json')));b=bytearray(open(src,'rb').read());L=j['layout'];n=j['vertices']
P=np.frombuffer(bytes(b),np.float32,n*3,0).reshape(-1,3);N8=np.frombuffer(bytes(b),np.int8,n*4,L['normal']['offset']).reshape(-1,4).copy();N=N8[:,:3]/127.
for c in j['cars']:
    for q,r in((c,.045),(c.get('far'),.09)):
        if not q:continue
        i=slice(q['vStart'],q['vStart']+q['vCount']);p=P[i];m=N[i]/np.maximum(np.linalg.norm(N[i],axis=1,keepdims=True),1e-6)
        for rad in(r,r*1.6):
            t=cKDTree(p);pr=t.query_pairs(rad,output_type='ndarray');pr=np.vstack([pr,pr[:,::-1]]);w=np.einsum('ij,ij->i',m[pr[:,0]],m[pr[:,1]]);k=w>.72;pr=pr[k];d=np.linalg.norm(p[pr[:,0]]-p[pr[:,1]],axis=1);ww=(1-d/rad)[:,None];a=m*1.0
            for ax in range(3):a[:,ax]+=np.bincount(pr[:,0],(m[pr[:,1]]*ww)[:,ax],len(p))
            m=a/np.maximum(np.linalg.norm(a,axis=1,keepdims=True),1e-6)
        N8[i,:3]=np.round(m*127);print(c['name'],len(p),float((m*N[i]).sum(1).mean()))
o=L['normal']['offset'];b[o:o+n*4]=N8.tobytes();open(dst,'wb').write(b)
