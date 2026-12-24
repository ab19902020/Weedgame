# hcom.py : shared: the hand's levels, joints and mesh helpers
import numpy as np,scipy.sparse as sp
V=lambda *a:np.array(a,float)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x)-a)/(b-a),0,1))
nrm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
D=dict(np.load('hands1.npz'));ch=np.load('chains.npy');PALM,FORE=ch[0],ch[1];ln=ch[2:7];CH=[];i=7
for k in ln:CH.append(ch[i:i+k]);i+=k
NAMES=['Pinky','Ring','Mid','Index','Thumb']
def rim(l,a,b):
    P,Q,F=D[l+'P'],D[l+'Q'],D[l+'F'];A=np.isin(np.arange(len(P)),Q[F==a]);B=np.isin(np.arange(len(P)),Q[F==b]);return P[A&B]
WR=rim('l2',PALM,FORE).mean(0)
PN=V(-1,0,0)            # the way the palm looks in the body's rest (towards the thigh)
JT={}
for nm,c in zip(NAMES,CH):
    web=rim('l2',PALM,c[0]).mean(0);J2=rim('l2',c[0],c[1]).mean(0);J3=rim('l2',c[1],c[2]).mean(0);P,Q,F=D['l2P'],D['l2Q'],D['l2F'];e=P[np.unique(Q[np.isin(F,c[-1:])])]
    if nm=='Thumb':
        mcp,ip=J2,J3;far=P[np.unique(Q[np.isin(F,c[1:])])];far=far[np.linalg.norm(far-mcp,axis=1).argmax()];tip=far+nrm(mcp-far)*.004+V(0,.0015,.0015);ip=mcp+(tip-mcp)*.55;cmc=mcp+nrm(V(.379,-.0905,.874)-mcp)*.041;JT[nm]=np.array([cmc,mcp,ip,tip]);print('thumb',np.linalg.norm(np.diff(JT[nm],axis=0),axis=1).round(4),JT[nm].round(4).tolist())
    else:
        d=nrm(J3-rim('l2',c[0],c[1]).mean(0));tip=e[(e@d).argmax()]*0+e.mean(0)+d*.001;L=np.linalg.norm(J3-J2);J1=J2+nrm(web-J2)*L*1.62-PN*.002;JT[nm]=np.array([J1,J2,J3,tip])
def edges(Q,n):
    E=np.r_[Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]];E=np.unique(np.sort(E,1),axis=0);A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n));A=(A+A.T).tocsr();dg=np.asarray(A.sum(1)).ravel();return E,sp.diags(1/dg)@A,A
def tris(Q):return np.r_[Q[:,[0,1,2]],Q[:,[0,2,3]]]
def seg(P,a,b):
    d=b-a;t=np.clip(((P-a)@d)/(d@d),0,1);return np.linalg.norm(P-a-t[:,None]*d,axis=1),((P-a)@d)/(d@d)
def save(f,P,T,C=None):
    b=np.array([len(P),len(T)],np.uint32).tobytes()+P.astype(np.float32).tobytes()+T.astype(np.uint32).tobytes()
    if C is not None:b+=np.asarray(C,np.float32).tobytes()
    open(f,'wb').write(b)
