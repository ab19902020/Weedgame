# flat.py : flattens the islands of a quad mesh (least-squares conformal start, then as-rigid-as-possible), packs them into a square
import numpy as np,scipy.sparse as sp,scipy.sparse.linalg as sl
d=np.load('flat_in.npz');P,Q,L=d['P'],d['Q'],d['L'];UV=np.zeros((len(Q),4,2));boxes=[]
for i in range(L.max()+1):
    q=Q[L==i];
    # corners are welded by vertex within an island unless it wraps onto itself
    u,inv=np.unique(q,return_inverse=True);q2=inv.reshape(-1,4);X=P[u];n=len(u);T=np.r_[q2[:,[0,1,2]],q2[:,[0,2,3]]]
    a,b,c=X[T[:,0]],X[T[:,1]],X[T[:,2]];e1=b-a;l1=np.linalg.norm(e1,axis=1);ex=e1/l1[:,None];nn=np.cross(e1,c-a);A2=np.linalg.norm(nn,axis=1);ey=np.cross(nn/A2[:,None],ex)
    loc=np.stack([np.zeros((len(T),2)),np.c_[l1,0*l1],np.c_[((c-a)*ex).sum(1),((c-a)*ey).sum(1)]],1)
    # LSCM: complex weights
    W=[(loc[:,2]-loc[:,1]),(loc[:,0]-loc[:,2]),(loc[:,1]-loc[:,0])];s=1/np.sqrt(A2);r=np.arange(len(T));m=len(T)
    I=[];J=[];V=[]
    for k in range(3):
        wr,wi=W[k][:,0]*s,W[k][:,1]*s;v=T[:,k];I+=[r,r,r+m,r+m];J+=[v,v+n,v,v+n];V+=[wr,-wi,wi,wr]
    M=sp.csr_matrix((np.concatenate(V),(np.concatenate(I),np.concatenate(J))),(2*m,2*n))
    D=np.linalg.norm(X-X.mean(0),axis=1);p=int(D.argmax());o=int(np.linalg.norm(X-X[p],axis=1).argmax());fix=[p,o,p+n,o+n];val=np.array([0,np.linalg.norm(X[p]-X[o]),0,0]);fr=np.setdiff1d(np.arange(2*n),fix)
    x=np.zeros(2*n);x[fix]=val;x[fr]=sl.lsqr(M[:,fr],-M[:,fix]@val,atol=1e-12,btol=1e-12,iter_lim=8000)[0];U=np.c_[x[:n],x[n:]]
    # ARAP
    cot=np.zeros((m,3))
    for k in range(3):
        a1=loc[:,(k+1)%3]-loc[:,k];a2=loc[:,(k+2)%3]-loc[:,k];cot[:,k]=(a1*a2).sum(1)/np.abs(a1[:,0]*a2[:,1]-a1[:,1]*a2[:,0])
    cot=np.maximum(cot,.05);R=[];C=[];S=[]
    for k in range(3):
        i1,i2=T[:,(k+1)%3],T[:,(k+2)%3];w=cot[:,k];R+=[i1,i2,i1,i2];C+=[i2,i1,i1,i2];S+=[-w,-w,w,w]
    K=sp.csc_matrix((np.concatenate(S),(np.concatenate(R),np.concatenate(C))),(n,n))+sp.eye(n)*1e-9;F=sl.splu(K.tocsc())
    for it in range(200):
        G=np.zeros((m,2,2))
        for k in range(3):
            i1,i2=(k+1)%3,(k+2)%3;du=U[T[:,i1]]-U[T[:,i2]];dx=loc[:,i1]-loc[:,i2];G+=cot[:,k][:,None,None]*np.einsum('ni,nj->nij',du,dx)
        u_,_,vt=np.linalg.svd(G);dt=np.linalg.det(u_@vt);u_[:,:,1]*=np.sign(dt)[:,None];Rt=u_@vt;B=np.zeros((n,2))
        for k in range(3):
            i1,i2=(k+1)%3,(k+2)%3;dx=np.einsum('nij,nj->ni',Rt,loc[:,i1]-loc[:,i2])*cot[:,k][:,None];np.add.at(B,T[:,i1],dx);np.add.at(B,T[:,i2],-dx)
        U=F.solve(B)
    t=U[T];area=((t[:,1,0]-t[:,0,0])*(t[:,2,1]-t[:,0,1])-(t[:,1,1]-t[:,0,1])*(t[:,2,0]-t[:,0,0]));print(i,len(q),'flipped',(area<=0).sum(),'stretch',np.percentile(area/A2,[1,50,99]).round(2))
    # turn to the smallest box
    best=min(((lambda Y:(np.ptp(Y[:,0])*np.ptp(Y[:,1]),a,Y))(U@np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])) for a in np.linspace(0,np.pi/2,46)),key=lambda t:t[0])[2];best-=best.min(0);best=best*d['S'][L==i][0]
    if best[:,0].ptp() if hasattr(best,'ptp') else np.ptp(best[:,0])>np.ptp(best[:,1]):best=np.c_[best[:,1].max()-best[:,1],best[:,0]]
    boxes.append((i,best,q2))
# shelves: tall ones first, side by side
W=np.array([np.ptp(b[1],axis=0) for b in boxes]);pad=.004
def place(S):
    x=y=h=0;pos={}
    for k in np.argsort(-W[:,1]):
        w,hh=W[k]+pad*2
        if x+w>S:x=0;y+=h;h=0
        if x+w>S or y+hh>S:return None
        pos[k]=(x+pad,y+pad);x+=w;h=max(h,hh)
    return pos
S=.05
while place(S) is None:S+=.001
pos=place(S);print('square',round(S,3),'filled',round(W.prod(1).sum()/S/S,2))
for k,(i,b,q2) in enumerate(boxes):UV[L==i]=((b+pos[k])/S)[q2]
np.save('flat_out.npy',UV)
