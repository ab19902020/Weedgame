# growth.py : what grew in the big hall. A trunk of flesh from floor to ceiling with cords, roots, half-swallowed bodies,
# screaming faces and five glowing sacs -> www/interiors/works/growth.bin
import sys,time,struct,numpy as np
from scipy import ndimage as ndi
import fast_simplification as fs
from sdf import *;from body import build
T0=time.time();say=lambda *a:print('%4.0fs'%(time.time()-T0),*a,flush=True)
OUT='../game57/assets/www/interiors/works/growth.bin';H=8.2;h=.05 if len(sys.argv)>1 else .026
rng=np.random.default_rng(11);U=rng.uniform
c=Clay((-3.6,-.12,-3.6),(3.6,H+.12,3.6),h);c.d[:]=.3;say('grid',c.n)
rad=lambda y:np.interp(y,[0,.35,1.1,2.1,3.2,4.2,5.4,6.6,7.6,H],[1.55,1.05,.80,.78,.98,.80,.52,.55,.95,1.7])
off=lambda y:np.array([.16*np.sin(y*1.1+.4),y,.14*np.sin(y*.9+2)])
# trunk
ys=np.arange(-.2,H+.3,.17)
for i,y in enumerate(ys):
    r=float(rad(np.clip(y,0,H)));p=off(y);a=U(0,6.28);c.ell(p+[np.cos(a)*.1*r,0,np.sin(a)*.1*r],(r*U(.86,1.04),.30,r*U(.86,1.04)),.22)
say('trunk')
def chain(P,R,k):
    for a,b,ra,rb in zip(P,P[1:],R,R[1:]):c.cap(a,b,ra,rb,k)
# lumps
for i in range(46):
    y=U(.2,H-.4);a=U(0,6.28);r=float(rad(y));s=U(.10,.27);c.ell(off(y)+[np.cos(a)*r*.93,0,np.sin(a)*r*.93],(s,s*U(.8,1.5),s),.10)
# cords, floor to ceiling
for i in range(34):
    a=U(0,6.28);tw=U(-.5,.5);y=np.arange(-.1,H+.15,.16);w=U(0,6.28);wf=U(1,2.4);R=U(.03,.085)
    P=[off(q)+[np.cos(a+tw*q+.25*np.sin(q*wf+w))*rad(q)*1.03,0,np.sin(a+tw*q+.25*np.sin(q*wf+w))*rad(q)*1.03] for q in y];chain(P,R*(1+.45*np.sin(y*3+w)),.05)
# roots over the floor and the ceiling
for i in range(17):
    a=i/17*6.283+U(-.15,.15);L=U(1.6,2.9);n=26;t=np.linspace(0,1,n);w=U(0,6.28);b=a+np.cumsum(np.sin(t*U(5,9)+w)*.055);R=.21*(1-t)**.8*U(.7,1.15)+.018
    r=.75+t*L;P=np.stack([np.cos(b)*r,np.maximum(R*.55,.62*np.exp(-t*6)+R*.35+.05*np.maximum(0,np.sin(t*17+w))*(1-t)),np.sin(b)*r],1);P[:,0]=P[:,0].clip(-3.45,3.45);P[:,2]=P[:,2].clip(-3.45,3.45);chain(P,R,.06)
for i in range(15):
    a=i/15*6.283+U(-.2,.2);n=22;t=np.linspace(0,1,n);w=U(0,6.28);b=a+np.cumsum(np.sin(t*7+w)*.06);R=.19*(1-t)**.7+.015;r=.8+t*U(1.4,2.5);P=np.stack([np.cos(b)*r,H-R*.4-.75*np.exp(-t*5),np.sin(b)*r],1);chain(P,R,.06)
# feelers that hang in the air
for i in range(13):
    y0=U(2.4,5.6);a=U(0,6.28);n=24;t=np.linspace(0,1,n);L=U(1,2);R=.10*(1-t)**.75*U(.7,1.3)+.012;b=a+t*U(-.9,.9);r=float(rad(y0))*.85+np.sin(t*2.0)*L*.8;dy=.30*np.sin(t*3.1)-t**2*U(.5,1.7);curl=.18*t**2;P=np.stack([np.cos(b)*r+curl*np.cos(t*14),y0+dy+curl*np.sin(t*14),np.sin(b)*r],1);chain(P,R,.05)
say('cords and roots')
# bodies and faces, taken from the infected themselves
B=build('stray',.012);say('body');F=build('stray',.0045,(-.17,1.55,-.2),(.17,1.99,.19));say('face')
def graft(G,at,yaw,pitch,roll,s,mid,k):# field G, its own point `mid` put at `at`, front (z) to the outside
    M=euler((pitch,yaw,roll));lo=G.lo;hi=G.lo+G.h*(G.n-1);co=np.array([[x,y,z] for x in(lo[0],hi[0]) for y in(lo[1],hi[1]) for z in(lo[2],hi[2])]);w=(co-mid)@M.T*s+at
    o=c.block(w.min(0),w.max(0),.05)
    if o is None:return
    sl,X,Y,Z=o;X,Y,Z=np.broadcast_arrays(X,Y,Z);p=np.stack([X,Y,Z],-1).reshape(-1,3)
    q=(p-at)/s@M+mid;g=ndi.map_coordinates(G.d,((q-lo)/G.h).T,order=1,mode='nearest').astype(np.float32);out=np.maximum(np.maximum(lo-q,q-hi),0);g=(g+np.linalg.norm(out,axis=1))*s;edge=np.minimum(q-lo,hi-q).min(1);g=np.where(edge<.012,np.maximum(g,(.012-edge)*s*6),g)
    c.put(sl,g.reshape(X.shape).astype(np.float32),k,2,2)
for a,y,s,pt,ro in[(.35,1.55,1.32,-10,7),(2.5,3.35,1.25,16,-14),(4.45,2.05,1.38,-6,-9),(5.75,4.5,1.15,24,18)]:
    r=float(rad(y))*1.0;graft(B,off(y)+[np.sin(a)*r,0,np.cos(a)*r],np.degrees(a),pt,ro,s,np.array([0,1.28,-.02]),.09)
for a,y,s,pt,ro in[(1.35,1.75,1.9,8,-10),(1.9,2.85,1.5,-6,12),(3.25,1.35,2.1,6,15),(3.55,2.55,1.7,-4,-16),(5.2,3.2,2.2,12,6),(.15,3.25,1.8,8,-8),(1.05,4.1,2.3,18,9),(2.95,4.6,2.0,20,-6),(4.3,5.5,1.9,26,8)]:
    r=float(rad(y))*.98;graft(F,off(y)+[np.sin(a)*r,0,np.cos(a)*r],np.degrees(a),pt,ro,s,np.array([0,1.72,-.01]),.05)
say('grafts')
# relief all over
ax=[c.lo[i]+c.h*np.arange(c.n[i]) for i in range(3)]
band=np.abs(c.d)<.12;I=np.argwhere(band);p=c.lo+I*c.h
c.d[band]-=((ridge(p*[1,.45,1],3.1,3,3)-.55)*.050+(fbm(p,9.,3,8)-.5)*.022).astype(np.float32);say('relief',len(p))
# the sacs: taut, ribbed, in torn lids
S=[]
for i,(a,y,R) in enumerate([(-1.15,1.35,.47),(.95,2.55,.44),(2.05,1.25,.43),(3.85,3.15,.50),(5.35,1.15,.41)]):
    r=float(rad(y));q=off(y)+[np.sin(a)*(r+R*.42),0,np.cos(a)*(r+R*.42)];dr=np.array([np.sin(a),0,np.cos(a)]);sd=np.array([np.cos(a),0,-np.sin(a)])
    for j in range(16):# lid
        b=j/16*6.283;e=q-dr*R*.22+(sd*np.cos(b)+np.array([0,1,0])*np.sin(b))*R*1.02;c.ell(e,(.10,.10,.10),.09)
        if j%2==0:chain([e,e+dr*R*.35-(sd*np.cos(b)+np.array([0,1,0])*np.sin(b))*R*.10,e+dr*R*.75-(sd*np.cos(b)+np.array([0,1,0])*np.sin(b))*R*.34],[.045,.03,.012],.03)
    c.ell(q,(R,R*1.12,R),.035,3,10+i);S.append((*q,R*1.05,0.))
say('sacs')
c.d[:,(ax[1]<.004),:]=.3;c.d[[0,-1]]=.3;c.d[:,[0,-1]]=.3;c.d[:,:,[0,-1]]=.3
v,f=c.mesh();say('mesh',len(f))
import scipy.sparse as sp,scipy.sparse.csgraph
g=sp.coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(len(v),)*2);_,l=sp.csgraph.connected_components(g,directed=False);n=np.bincount(l[f[:,0]]);f=f[l[f[:,0]]==n.argmax()]
# the part people look at keeps more of its triangles
def warp(y):return np.interp(y,[0,4.4,8.4],[0,4.4*1.35,4.4*1.35+4*.6])
def back(y):return np.interp(y,[0,4.4*1.35,4.4*1.35+4*.6],[0,4.4,8.4])
w=v.copy();w[:,1]=warp(w[:,1])
V,Fc=fs.simplify(w.astype(np.float32),f.astype(np.int32),target_count=34000,agg=5);V=V.astype(float);V[:,1]=back(V[:,1]);u,inv=np.unique(Fc,return_inverse=True);V=V[u];Fc=inv.reshape(-1,3);say('light',len(V),len(Fc))
N=c.grad(V,c.h*1.1);k=c.near(V-N*.01,c.m)
sk=np.zeros(len(V))
for i,s in enumerate(S):sk[np.linalg.norm((V-np.array(s[:3]))/[1,1.12,1],axis=1)<s[3]*1.0]=i+1
ao=np.ones(len(V))
for t in(.08,.2,.45):ao*=.45+.55*np.clip(c.at(V+N*t,c.d)/t,0,1)
ao=ao*np.clip(.55+V[:,1]*.6,0,1);say('sacs hold',np.bincount(sk.astype(int)).tolist(),'ao',ao.mean().round(2),V.min(0).round(2),V.max(0).round(2))
P=np.concatenate([np.rint(V*3900).clip(-32767,32767),sk[:,None]],1).astype('<i2');Nq=np.concatenate([np.rint(N*127),np.rint(ao*127)[:,None]],1).astype('i1')
e1=V[Fc[:,1]]-V[Fc[:,0]];e2=V[Fc[:,2]]-V[Fc[:,0]];fl=(np.cross(e1,e2)*N[Fc].mean(1)).sum(1);Fc[fl<0]=Fc[fl<0][:,::-1]
open(OUT,'wb').write(struct.pack('<4I',len(V),Fc.size,len(S),0)+P.tobytes()+Nq.tobytes()+np.array(S,'<f4').tobytes()+Fc.astype('<u2').tobytes())
import os;say('written',os.path.getsize(OUT)//1024,'KB')
