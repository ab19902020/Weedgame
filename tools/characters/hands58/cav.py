from hcom import *
P,Q,N=D['l3P'],D['l3Q'],D['l3N'];E,W,A=edges(Q,len(P));el=np.asarray(A.multiply(0).sum(1)).ravel()*0;l=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1);s=np.zeros(len(P));c=np.zeros(len(P))
for k in(0,1):np.add.at(s,E[:,k],l);np.add.at(c,E[:,k],1)
el=s/c;print('edge mm',(el*1e3).mean())
def curv(it):
    X=P.copy()
    for _ in range(it):X=W@X
    d=((W@X-X)*N).sum(1) if it<2 else ((X-P)*N).sum(1)
    return d
c1=curv(1)/el**2;c8=curv(10)
print(np.percentile(c1,[1,10,50,90,99]),np.percentile(c8,[1,10,50,90,99]))
C=np.c_[ss(0,250,c1),ss(0,.0005,c8),ss(0,.0005,-c8)];save('m_c.bin',P,tris(Q),C);np.savez('cav.npz',c1=c1,c8=c8,el=el)
for k,v in JT.items():print(k,v.round(4).tolist(),np.linalg.norm(np.diff(v,axis=0),axis=1).round(4))
