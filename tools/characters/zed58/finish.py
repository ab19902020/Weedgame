# finish.py KIND [quick] : sculpt -> light mesh -> unwrap -> painted, baked textures -> skin weights -> out/KIND.npz + pictures
import sys,time,json,struct,numpy as np;from PIL import Image,ImageFilter
from scipy.spatial import cKDTree;from scipy import ndimage as ndi
import fast_simplification as fs
from sdf import *;from body import *
kind=sys.argv[1];q=len(sys.argv)>2;T0=time.time();say=lambda *a:print('%5.0fs'%(time.time()-T0),*a,flush=True)
TEX=1024;TRI={'boss':19000,'guard':16500,'bobby':16500,'lass':16000}.get(kind,15000)
full=build(kind,.0045 if q else .0031);say('body',full.n)
crops=[build(kind,.0024 if q else .0016,(-.17,1.575,-.17),(.17,1.99,.19)) if kind!='boss' else build(kind,.004 if q else .0024,(-.32,1.575,-.3),(.32,2.05,.34))]
for s in(1,-1):lo,hi=np.array([.64,1.03,-.13]),np.array([.92,1.27,.1]);x=sorted((lo[0]*s,hi[0]*s));crops.append(build(kind,.0032 if q else .002,(x[0],lo[1],lo[2]),(x[1],hi[1],hi[2])))
say('crops')
def pick(p):# which grid serves which point: the finest that holds it with a margin
    w=np.zeros(len(p),int)
    for i,c in enumerate(crops):
        a=c.lo+.02;b=c.lo+c.h*(c.n-1)-.02;w[((p>a)&(p<b)).all(1)]=i+1
    return w
def field(p,what):
    w=pick(p);G=[full]+crops;o=None
    for i,c in enumerate(G):
        k=w==i
        if k.any():
            r=what(c,p[k])
            if o is None:o=np.zeros((len(p),)+r.shape[1:],r.dtype)
            o[k]=r
    return o
dist=lambda p:field(p,lambda c,x:c.at(x,c.d));grad=lambda p:field(p,lambda c,x:c.grad(x,c.h*.9))
mat=lambda p,n:field(np.concatenate([p],0),lambda c,x:c.near(x,c.m));grp=lambda p:field(p,lambda c,x:c.near(x,c.g))
v,f=full.mesh();say('mesh',len(f))
# drop crumbs
import scipy.sparse as sp
def biggest(v,f,keep=60):
    n=len(v);g=sp.coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(n,n));k,l=sp.csgraph.connected_components(g,directed=False);c=np.bincount(l[f[:,0]],minlength=k);return f[c[l[f[:,0]]]>keep]
import scipy.sparse.csgraph
f=biggest(v,f,400)
for _ in range(2):v=v-(dist(v)[:,None]*grad(v)).clip(-.003,.003)
# head and hands get more of the triangles and of the texture: work on a swollen copy
C0=[((0,1.735,.02),.17,.85 if kind!='boss' else .4),((.77,1.16,-.01),.12,.5),((-.77,1.16,-.01),.12,.5)]
RT=np.linspace(0,.6,6001);TB=[RT*(1+k*(1-ss(R*.6,R*2.7,RT))) for c,R,k in C0];assert all((np.diff(t)>0).all() for t in TB)
def warp(p,back):
    r=p.copy()
    for (c,R,k),t in zip(C0,TB):
        d=r-np.array(c);l=np.linalg.norm(d,axis=1);x,y=(t,RT) if back else (RT,t);q=np.where(l<.59,np.interp(l,x,y),l);r=np.array(c)+d*(q/np.maximum(l,1e-9))[:,None]
    return r
swell=lambda p:warp(p,False);shrink=lambda p:warp(p,True)
V,F=fs.simplify(swell(v).astype(np.float32),f.astype(np.int32),target_count=TRI,agg=3)
for ag in(5,7,9,10,10,10):
    if len(F)<TRI*1.1:break
    V,F=fs.simplify(V,F,target_count=TRI,agg=ag);say('again',ag,len(F))
F=biggest(V,F,14);u,inv=np.unique(F,return_inverse=True);V=V[u].astype(float);F=inv.reshape(-1,3);S=V.copy();V=shrink(V)
for _ in range(2):V=V-(dist(V)[:,None]*grad(V)).clip(-.002,.002)
say('light mesh',len(V),len(F))
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
def obj(v,f,name='z'):
    m=bpy.data.meshes.new(name);m.from_pydata(v.tolist(),[],f.tolist());o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o);bpy.context.view_layer.objects.active=o
    for x in bpy.data.objects:x.select_set(x==o)
    return o
o=obj(S,F);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=np.radians(62),island_margin=.0035,area_weight=.4,correct_aspect=True,scale_to_bounds=False);bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=.0025,shape_method='CONCAVE');bpy.ops.object.mode_set(mode='OBJECT')
say('unwrapped')
def grab(o):
    m=o.data;m.calc_loop_triangles();n=len(m.loop_triangles);li=np.zeros(n*3,int);m.loop_triangles.foreach_get('loops',li);vi=np.zeros(len(m.loops),int);m.loops.foreach_get('vertex_index',vi);uv=np.zeros(len(m.loops)*2);m.uv_layers.active.data.foreach_get('uv',uv);co=np.zeros(len(m.vertices)*3);m.vertices.foreach_get('co',co)
    uv=uv.reshape(-1,2);key=np.concatenate([vi[li][:,None],np.round(uv[li]*65535).astype(int)],1);k,ix=np.unique(key,axis=0,return_inverse=True);return co.reshape(-1,3),k[:,0],k[:,1:]/65535.,ix.reshape(-1,3)
S1,vi,UV,I=grab(o);P=V[vi];VN=grad(P)
# geometric normals blended with the sculpt's
fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);ar=np.linalg.norm(fn,axis=1);good=(np.einsum('ij,ij->i',fn,VN[I].mean(1))>0).mean();fl=good<.5;I=I[:,::-1] if fl else I;fn=-fn if fl else fn;say('facing right',round(good,4))
vn=np.zeros((len(V),3));np.add.at(vn,vi[I].ravel(),np.repeat(fn,3,0));vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-12;N=vn[vi]
# --- every texel's place on the body
W=TEX;pos=np.zeros((W,W,3));nor=np.zeros((W,W,3));tri=np.full((W,W),-1)
px=UV*W-.5
for t in range(len(I)):
    a,b,c=px[I[t]];x0,y0=np.floor(np.minimum(np.minimum(a,b),c)).astype(int);x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int);x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,W-1),min(y1,W-1)
    if x1<x0 or y1<y0:continue
    X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));D=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(D)<1e-9:continue
    l0=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/D;l1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/D;l2=1-l0-l1;e=-.06;k=(l0>=e)&(l1>=e)&(l2>=e)
    if not k.any():continue
    L=np.stack([l0[k],l1[k],l2[k]],1);pos[Y[k],X[k]]=L@P[I[t]];nor[Y[k],X[k]]=L@N[I[t]];tri[Y[k],X[k]]=t
on=tri>=0;say('texels in use',round(on.mean(),3))
p0=pos[on];nl=nor[on];nl/=np.linalg.norm(nl,axis=1,keepdims=True)+1e-12;tt=tri[on];p=p0.copy();print('nan',np.isnan(nl).sum())
for _ in range(4):p=p-(dist(p)[:,None]*grad(p)).clip(-.003,.003)
n=grad(p);bad=(n*nl).sum(1)<.05;p[bad]=p0[bad];n[bad]=nl[bad]
m=mat(p-n*.0009,n);g=grp(p-n*.0012);m=np.where(m==0,SKIN,m)
ao=np.ones(len(p));w=0
for i,s in enumerate((.004,.009,.018,.035,.06)):ao-=(np.clip(s-dist(p+n*s),0,s)/s)*[.3,.25,.22,.2,.16][i]
ao=np.clip(ao,.08,1);say('occlusion')
import paint;col,rough,hf=paint.paint(kind,p,n,m,g,ao)
# fine relief: the slope of a height field laid over the surface
e=.0006;H0=hf(p);G=np.stack([(hf(p+np.eye(3)[i]*e)-H0)/e for i in range(3)],1);G-=(G*n).sum(1)[:,None]*n;nh=n-G;nh/=np.linalg.norm(nh,axis=1,keepdims=True)
a,b,c=P[I[tt,0]],P[I[tt,1]],P[I[tt,2]];ua,ub,uc=UV[I[tt,0]],UV[I[tt,1]],UV[I[tt,2]]
# screen axes for the derivative frame the renderer builds: any two edges give the same frame
d1,d2=b-a,c-a;s1,s2=ub-ua,uc-ua;det=(s1[:,0]*s2[:,1]-s1[:,1]*s2[:,0]);det=np.where(np.abs(det)<1e-12,1e-12,det);Tn=(d1*s2[:,1:2]-d2*s1[:,1:2])/det[:,None];Bn=(d2*s1[:,0:1]-d1*s2[:,0:1])/det[:,None]
Tn-=(Tn*nl).sum(1)[:,None]*nl;Bn-=(Bn*nl).sum(1)[:,None]*nl;k=1/np.sqrt(np.maximum((Tn**2).sum(1),(Bn**2).sum(1))+1e-20)[:,None];Tn*=k;Bn*=k
Mx=np.stack([Tn,Bn,nl],2);Mx+=np.eye(3)*1e-6;t=np.linalg.solve(Mx,nh[:,:,None])[:,:,0];t[:,2]=np.maximum(t[:,2],.12);t/=np.linalg.norm(t,axis=1,keepdims=True)
def img(a,fill):
    r=np.zeros((W,W)+a.shape[1:]);r[on]=a;i=ndi.distance_transform_edt(~on,return_distances=False,return_indices=True);r=r[i[0],i[1]];return r[::-1]
A=img(np.clip(col,0,1),0);Image.fromarray((np.clip(A,0,1)**(1/2.2)*255+.5).astype(np.uint8)).save(f'out/{kind}_a.png')
R=img(np.stack([ao,rough],1),1);NM=img(t,0);Image.fromarray((np.concatenate([NM[...,:2]*.5+.5,R[...,1:2]],2).clip(0,1)*255+.5).astype(np.uint8)).save(f'out/{kind}_n.png')# x, y of the normal and the roughness
say('painted')
# --- the skeleton's hold on every point
B=['Hips','Spine','Spine 1','Chest','Neck','Head','Jaw'];BI={}
seg={'Hips':[(0,.86,-.03),(0,.98,-.03)],'Spine':[(0,1.02,-.03),(0,1.15,-.05)],'Spine 1':[(0,1.19,-.05),(0,1.33,-.06)],'Chest':[(0,1.36,-.05),(0,1.5,-.045)],'Neck':[(0,1.565,-.04),(0,1.64,-.02)],'Head':[(0,1.70,-.01),(0,1.86,-.01)],'Jaw':[(0,1.66,.04),(0,1.615,.09)]}
for s,x in((1,'L'),(-1,'R')):
    M=lambda p:(p[0]*s,p[1],p[2]);j=lambda k:M(J[k]);d=lambda a,b,t:tuple(np.array(a)+(np.array(b)-np.array(a))*t)
    seg['Shoulder_'+x]=[M((.06,1.53,-.03)),M((.15,1.54,-.03))];seg['Upper_Arm_'+x]=[M((.215,1.51,-.026)),d(j('Upper_Arm'),j('Lower_Arm'),.93)];seg['Lower_Arm_'+x]=[d(j('Lower_Arm'),j('hand'),.06),d(j('Lower_Arm'),j('hand'),.93)];seg['hand_'+x]=[j('hand'),M((.765,1.175,-.02))]
    for q in FING:
        k0,k1,k2=[M(y) for y in FING[q]];tip=tuple(np.array(k2)+(np.array(k2)-np.array(k1))*1.6);seg[f'{q}_{x}']=[k0,k1];seg[f'{q}_1_{x}']=[k1,k2];seg[f'{q}_2_{x}']=[k2,tip]
    seg['Upper_Leg_'+x]=[M((.115,.86,-.024)),d(j('Upper_Leg'),j('Lower_Leg'),.93)];seg['Lower_Leg_'+x]=[d(j('Lower_Leg'),j('Foot'),.06),d(j('Lower_Leg'),j('Foot'),.95)];seg['Foot_'+x]=[M((.207,.06,-.08)),M((.214,.035,-.01))];seg['Toes_'+x]=[M((.217,.02,.012)),M((.222,.015,.07))]
names=list(seg);A0=np.array([seg[k][0] for k in names]);B0=np.array([seg[k][1] for k in names])
gv=grp(P-N*.0015);D=np.zeros((len(P),len(names)))
for i in range(len(names)):v0=B0[i]-A0[i];tq=np.clip((P-A0[i])@v0/(v0@v0),0,1);D[:,i]=np.linalg.norm(P-A0[i]-tq[:,None]*v0,axis=1)
ok=np.zeros_like(D,bool);ix={k:i for i,k in enumerate(names)};core=[ix[k] for k in('Hips','Spine','Spine 1','Chest','Neck')]
def allow(sel,ks):
    for k in ks:ok[np.ix_(sel,[ix[k]])]=True
al=lambda x:[f'{a}_{x}' for a in('Shoulder','Upper_Arm','Lower_Arm','hand')];ll=lambda x:[f'{a}_{x}' for a in('Upper_Leg','Lower_Leg','Foot','Toes')];hl=lambda x:[k for k in names if k.endswith('_'+x) and k.split('_')[0] in FING]
for i in range(len(P)):pass
sel=lambda *a:np.where(np.isin(gv,a))[0]
allow(sel(0,TOR),['Hips','Spine','Spine 1','Chest','Neck','Head','Shoulder_L','Shoulder_R']);side=lambda s:np.where((gv<=TOR)&(P[:,0]*s>0))[0]
for s,x,a,l,hh in((1,'L',AL,LL,HL),(-1,'R',AR,LR,HR)):allow(side(s),['Upper_Arm_'+x,'Upper_Leg_'+x]);allow(sel(a),['Chest']+al(x));allow(sel(hh),['hand_'+x,'Lower_Arm_'+x]+hl(x));allow(sel(l),['Hips']+ll(x))
allow(sel(HEAD),['Head','Neck']);allow(sel(JAW),['Jaw','Head'])
rad=np.array([{'Hips':.10,'Spine':.085,'Spine 1':.10,'Chest':.115,'Neck':.05,'Head':.08,'Jaw':.045}.get(k,{'Shoulder':.05,'Upper':.045,'Lower':.034,'hand':.028,'Foot':.035,'Toes':.025}.get(k.split('_')[0],.009)) for k in names])
rad[[ix['Upper_Leg_L'],ix['Upper_Leg_R']]]=.075
w=np.where(ok,1/(np.maximum(D-rad*.6,.002)/rad+.12)**4,0);w[:,ix['Jaw']]*=6
hd=sel(HEAD);w[np.ix_(hd,[ix['Neck']])]*=(ss(1.71,1.66,P[hd,1])*ss(.05,.0,P[hd,2]))[:,None]
jw=sel(JAW);w[jw]=0;tj=ss(1.70,1.664,P[jw,1]+(-.35)*np.clip(P[jw,2]-.02,0,.06));w[jw,ix['Jaw']]=tj;w[jw,ix['Head']]=1-tj
nb=(gv==HEAD)&(P[:,1]<1.70)&(P[:,2]>.0)&(np.abs(P[:,0])>.03);t0=ss(1.695,1.650,P[nb,1]);w[nb]=0;w[nb,ix['Jaw']]=t0*.85;w[nb,ix['Head']]=1-t0*.85
und=(gv<=TOR)&(P[:,1]>1.585)&(P[:,1]<1.66)&(P[:,2]>.02);w[und]=0;w[und,ix['Jaw']]=ss(1.60,1.635,P[und,1])*.8;w[und,ix['Neck']]=1-w[und,ix['Jaw']]
w[w.sum(1)==0,ix['Chest']]=1
# smooth over the mesh a little, by place
tree=cKDTree(P);dd,ii=tree.query(P,k=10);kk=np.exp(-(dd/.012)**2)*(1.*(np.abs((gv[ii]>=HL).astype(int)-(gv>=HL)[:,None])==0));kk/=kk.sum(1,keepdims=True)
w/=w.sum(1,keepdims=True)
for _ in range(3):w=np.einsum('ij,ijk->ik',kk,w[ii])
top=np.argsort(-w,1)[:,:4];tw=np.take_along_axis(w,top,1);tw/=tw.sum(1,keepdims=True);say('weights')
# --- lighter copies for the distance, made from the same unwrapped mesh
LODS=[]
for r in(.36,.12):
    m2=o.data.copy();o2=bpy.data.objects.new('l',m2);bpy.context.scene.collection.objects.link(o2)
    bpy.context.view_layer.objects.active=o2
    for x in bpy.data.objects:x.select_set(x==o2)
    md=o2.modifiers.new('d','DECIMATE');md.ratio=r;md.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d')
    s2,vj,uv2,i2=grab(o2);pp=shrink(s2)[vj];_,nn=tree.query(pp);LODS.append((pp,uv2,i2,nn))
say('lods',[len(x[2]) for x in LODS])
out=dict(names=np.array(names),P=P,N=N,UV=UV,I=I,J=top,W=tw,g=gv,m=mat(P-N*.0009,N))
for i,(pp,uv2,i2,nn) in enumerate(LODS):
    fn=np.cross(pp[i2[:,1]]-pp[i2[:,0]],pp[i2[:,2]]-pp[i2[:,0]]);kx=np.round(pp*20000).astype(int);_,iv=np.unique(kx,axis=0,return_inverse=True);iv=iv.ravel();vn=np.zeros((iv.max()+1,3));np.add.at(vn,iv[i2].ravel(),np.repeat(fn,3,0));vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-12;out.update({f'P{i+1}':pp,f'N{i+1}':vn[iv],f'UV{i+1}':uv2,f'I{i+1}':i2,f'J{i+1}':top[nn],f'W{i+1}':tw[nn],f'g{i+1}':gv[nn]})
np.savez(f'out/{kind}.npz',**out);say('done')
