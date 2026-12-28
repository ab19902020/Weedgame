import json,numpy as np,sys
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as cc
V='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/vehicles/'
def load(n):
    j=json.load(open(V+n+'.json'));b=open(V+n+'.bin','rb').read();L=j['layout'];nv=j['vertices']
    P=np.frombuffer(b,np.float32,count=nv*3,offset=L['position']['offset']).reshape(-1,3).astype(float);I=np.frombuffer(b,np.uint16 if L['index']['bytes']//j['indices']==2 else np.uint32,count=j['indices'],offset=L['index']['offset']);return j,b,L,P,I
def comps(c,P,I,eps=.001):
    s=c['vStart'];p=P[s:s+c['vCount']];i=I[c['iStart']:c['iStart']+c['iCount']].astype(int);q=np.round(p/eps).astype(int);u,inv=np.unique(q,axis=0,return_inverse=True);inv=inv.reshape(-1)
    t=inv[i].reshape(-1,3);k,l=cc(coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),shape=(len(u),len(u))),directed=False);return p,i,l[inv],k
if __name__=='__main__':
    for n in sys.argv[1:]:
        j,b,L,P,I=load(n)
        for c in j['cars']:
            p,i,l,k=comps(c,P,I);R=[]
            for m in range(k):
                s=p[l==m]
                if len(s)<8:continue
                a,z=s.min(0),s.max(0);R.append((len(s),(a+z)/2,z-a,m))
            out=[]
            for r in R:
                M,d=r[1],r[2]
                if not(-1.3<M[0]<1.15 and .45<M[1]<1.3 and .12<abs(M[2])<.62 and d[0]<.8 and d[2]<.9 and d[1]<.7):continue
                if any(abs(o[0]-r[0])<=max(3,.06*r[0]) and np.abs(o[1]*[1,1,-1]-M).max()<.05 and np.abs(o[2]-d).max()<.05 for o in R):continue
                out.append(r)
            print(c['name'],k,'H',c['H']);[print('   n%4d mid %s size %s'%(r[0],r[1].round(2),r[2].round(2))) for r in out[:14]]
