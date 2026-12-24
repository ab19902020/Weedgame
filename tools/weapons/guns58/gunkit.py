# Hard-surface kit for the guns (Blender as a module). Everything in millimetres, in the gun's own frame:
# x left, y up, z along the bore. A gun is a set of nodes (gun, slide, mag, trigger...), each a pile of solid parts.
import bpy,bmesh,math,json,struct,numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def _obj(bm,name='p'):
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
def prism(pts,a,b,ax):
    # polygon pts in the two axes that aren't ax, from a to b along ax ('x': pts are (z,y); 'z': (x,y); 'y': (z,x))
    f={'x':lambda p,t:(t,p[1],p[0]),'z':lambda p,t:(p[0],p[1],t),'y':lambda p,t:(p[1],t,p[0])}[ax]
    bm=bmesh.new();A=[bm.verts.new(f(p,a)) for p in pts];B=[bm.verts.new(f(p,b)) for p in pts];bm.faces.new(A);bm.faces.new(B[::-1]);n=len(pts)
    for i in range(n): bm.faces.new((A[i],B[i],B[(i+1)%n],A[(i+1)%n]))
    return _obj(bm)
def side(pts,w,x=0): return prism(pts,x-w/2,x+w/2,'x')
def box(z0,z1,y0,y1,w,x=0): return side([(z0,y0),(z1,y0),(z1,y1),(z0,y1)],w,x)
def sect(pts,z0,z1): return prism(pts,z0,z1,'z')
def sym(half): return half+[(-x,y) for x,y in half[::-1] if abs(x)>1e-6]     # half a cross-section (x>=0), mirrored
def lathe(pts,y=0,x=0,n=28,ax='z',at=0):
    # pts (z,r) along the axis
    bm=bmesh.new();rings=[]
    for z,r in pts:
        if r<1e-4: r=1e-4
        ring=[]
        for i in range(n):
            t=2*math.pi*(i+.5)/n;c,s=r*math.cos(t),r*math.sin(t);ring.append(bm.verts.new({'z':(x+c,y+s,z),'x':(z,y+s,at+c),'y':(x+c,z,at+s)}[ax]))
        rings.append(ring)
    for a,b in zip(rings,rings[1:]):
        for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    bm.faces.new(rings[0][::-1]);bm.faces.new(rings[-1]);return _obj(bm)
def cyl(z0,z1,r,y=0,x=0,n=28): return lathe([(z0,r),(z1,r)],y,x,n)
def tube(z0,z1,r,ri,y=0,x=0,n=28,deep=30): return lathe([(z0,r),(z1,r),(z1,ri),(z1-min(deep,(z1-z0)*.95),ri),(z1-min(deep,(z1-z0)*.95)-.01,.0001)],y,x,n)
def pin(z,y,r,w,n=20,x=0): return lathe([(x-w/2,r),(x+w/2,r)],y,0,n,'x',z)
def loft(secs,n=24):
    # secs: (centre (z,y), half width x, half depth, exponent, tilt radians): superellipse rings, tilt 0 = ring lies flat (its depth along z)
    bm=bmesh.new();R=[]
    for (z,y),w,d,e,t in secs:
        ring=[]
        for i in range(n):
            a=2*math.pi*(i+.5)/n;c,s=math.cos(a),math.sin(a);u=w*math.copysign(abs(c)**(2/e),c);v=d*math.copysign(abs(s)**(2/e),s)
            ring.append(bm.verts.new((u,y+v*math.sin(t),z+v*math.cos(t))))
        R.append(ring)
    for a,b in zip(R,R[1:]):
        for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    bm.faces.new(R[0][::-1]);bm.faces.new(R[-1]);return _obj(bm)
def ball(z,y,r,x=0,n=16): return lathe([(z+r*-math.cos(t),max(1e-4,r*math.sin(t))) for t in np.linspace(0,math.pi,n//2+1)],y,x,n)
def move(o,x=0,y=0,z=0): o.data.transform(Matrix.Translation((x,y,z)));return o
def rot(o,deg,piv,ax='X'): M=Matrix.Translation((piv[2] if len(piv)>2 else 0,piv[1],piv[0]));o.data.transform(M@Matrix.Rotation(math.radians(deg),4,ax)@M.inverted());return o
def mirror(o): c=o.copy();c.data=o.data.copy();bpy.context.scene.collection.objects.link(c);c.data.transform(Matrix.Scale(-1,4,(1,0,0)));c.data.flip_normals();return c
def _ap(o,m): bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=m.name)
def cut(o,*cs):
    for c in cs:
        for q in (c if isinstance(c,(list,tuple)) else [c]):
            m=o.modifiers.new('b','BOOLEAN');m.operation='DIFFERENCE';m.solver='MANIFOLD';m.object=q;_ap(o,m);bpy.data.objects.remove(q)
    return o
def grooves(o,z0,z1,pitch,y0,y1,w,depth=.8,slant=0,duty=.5,x0=None):
    # cuts across both flanks of a part w wide
    z=z0;cs=[]
    while z<z1-.01:
        for s in (1,-1):
            c=box(z,z+pitch*duty,y0,y1,depth*2,s*(w/2 if x0 is None else x0))
            if slant: rot(c,slant,(z,(y0+y1)/2))
            cs.append(c)
        z+=pitch
    return cut(o,cs)
def topgrooves(o,z0,z1,pitch,y,w,depth=1,duty=.5):
    z=z0;cs=[]
    while z<z1-.01: cs.append(box(z,z+pitch*duty,y-depth,y+depth*3,w));z+=pitch
    return cut(o,cs)
MATS={ # colour (linear), metal, rough, material, edge wear
 'blk':((.030,.031,.034),.80,.40,'metal',.55),'blu':((.030,.036,.050),.92,.27,'metal',.6),'grf':((.075,.078,.082),.85,.38,'metal',.4),'stl':((.50,.50,.51),1,.26,'metal',.1),'brt':((.33,.33,.34),1,.33,'metal',.1),
 'drk':((.065,.065,.07),.95,.30,'metal',.3),'pol':((.026,.027,.028),0,.60,'grip',.12),'smo':((.030,.031,.032),0,.52,'metal',.12),'rub':((.018,.018,.019),0,.86,'grip',.0),
 'wood':((.27,.115,.042),0,.42,'wood',.1),'dwd':((.12,.045,.018),0,.36,'wood',.08),'brs':((.72,.44,.13),1,.25,'metal',0),'cop':((.60,.24,.10),1,.28,'metal',0),'wht':((.8,.85,.75),0,.5,'metal',0),'tri':((.25,.95,.45),0,.4,'metal',0),
 'red':((.55,.03,.02),0,.45,'metal',0),'shl':((.24,.014,.012),0,.45,'metal',0),'tan':((.23,.155,.085),0,.62,'grip',.1),'odg':((.055,.065,.036),0,.62,'grip',.1),'hol':((.004,.004,.004),0,.95,'metal',0)}
class Gun:
    def __init__(s,name,scale): s.name=name;s.scale=scale;s.nodes={};s.piv={};s.pts={};s.info={}
    def node(s,n,piv=(0,0)): s.piv[n]=piv;s.nodes.setdefault(n,[])           # pivot (z,y) in mm
    def add(s,n,o,mat='blk',bev=.5,seg=2,ang=32,smooth=38,col=None,grain=None):
        s.nodes.setdefault(n,[]);s.piv.setdefault(n,(0,0))
        for q in (o if isinstance(o,(list,tuple)) else [o]):
            if bev:
                m=q.modifiers.new('bv','BEVEL');m.width=bev;m.segments=seg;m.limit_method='ANGLE';m.angle_limit=math.radians(ang);m.use_clamp_overlap=True;m.harden_normals=False;_ap(q,m)
            s.nodes[n].append((q,mat,smooth,col))
        return o
    def tris(s): return sum(sum(len(p.vertices)-2 for p in q.data.polygons) for L in s.nodes.values() for q,*_ in L)
def _noise(P,f):
    Q=P*f;i=np.floor(Q).astype(np.int64);u=Q-i;u=u*u*(3-2*u);r=0
    def h(x,y,z): n=(x*374761393+y*668265263+z*1440662683)&0xffffffff;n=((n^(n>>13))*1274126177)&0xffffffff;return ((n^(n>>16))&0xffff)/65535
    for a in (0,1):
        for b in (0,1):
            for c in (0,1): r=r+h(i[:,0]+a,i[:,1]+b,i[:,2]+c)*(u[:,0] if a else 1-u[:,0])*(u[:,1] if b else 1-u[:,1])*(u[:,2] if c else 1-u[:,2])
    return r
def export(g,path,tint=None):
    # every part to corner arrays: position, shading normal, colour with baked occlusion and edge wear, metal/rough, box-mapped UVs
    rec=[];allv=[];allf=[];base=0
    for n,L in g.nodes.items():
        for q,mat,sm,col in L:
            me=q.data;bmx=bmesh.new();bmx.from_mesh(me);bmesh.ops.triangulate(bmx,faces=bmx.faces);bmx.to_mesh(me);bmx.free()
            for p in me.polygons: p.use_smooth=True
            me.set_sharp_from_angle(angle=math.radians(sm));bpy.context.view_layer.objects.active=q
            m=q.modifiers.new('w','WEIGHTED_NORMAL');m.keep_sharp=True;m.weight=60;_ap(q,m)
            nv=len(me.vertices);V=np.empty(nv*3);me.vertices.foreach_get('co',V);V=V.reshape(-1,3);nl=len(me.loops);li=np.empty(nl,int);me.loops.foreach_get('vertex_index',li);CN=np.empty(nl*3);me.corner_normals.foreach_get('vector',CN);CN=CN.reshape(-1,3)
            # how sharp the edge is here: the neighbours lie below the surface on a convex edge
            E=np.empty(len(me.edges)*2,int);me.edges.foreach_get('vertices',E);E=E.reshape(-1,2);VN=np.empty(nv*3);me.vertex_normals.foreach_get('vector',VN);VN=VN.reshape(-1,3)
            dd=V[E[:,1]]-V[E[:,0]];ln=np.maximum(np.linalg.norm(dd,axis=1,keepdims=True),1e-6);dd/=ln;cv=np.zeros(nv);cn=np.zeros(nv);np.add.at(cv,E[:,0],-(dd*VN[E[:,0]]).sum(1));np.add.at(cv,E[:,1],(dd*VN[E[:,1]]).sum(1));np.add.at(cn,E.ravel(),1);cv/=np.maximum(cn,1)
            rec.append((n,mat,col,V,CN,li,cv,VN));allv.append(V);allf.append(li.reshape(-1,3)+base);base+=nv
    AV=np.vstack(allv);AF=np.vstack(allf);bvh=BVHTree.FromPolygons(AV.tolist(),AF.tolist())
    k=np.arange(20)+.5;ph=np.arccos(1-k/20);th=math.pi*(1+5**.5)*k;hemi=np.c_[np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)]
    out={}
    for n,mat,col,V,CN,li,cv,VN in rec:
        ao=np.empty(len(V));up=np.where(np.abs(VN[:,2:3])<.9,[[0,0,1.]],[[1.,0,0]]);T=np.cross(up,VN);T/=np.maximum(np.linalg.norm(T,axis=1,keepdims=True),1e-6);B=np.cross(VN,T)
        for i in range(len(V)):
            o=Vector(V[i]+VN[i]*.25);D=hemi@np.stack([T[i],B[i],VN[i]]);h=0
            for d in D:
                r=bvh.ray_cast(o,Vector(d),22)
                if r[0] is not None: h+=1-r[3]/22*.8
            ao[i]=1-h/20
        c,mt,ro,cls,wear=MATS[mat];c=np.array(col if col is not None else c)
        nz=_noise(V+37,.16)*.6+_noise(V+91,.5)*.4;w=np.clip((cv-.09)/.22,0,1)*np.clip((nz-.30)*2.6,0,1)*wear;aa=np.clip(ao,0,1)**1.15*.86+.14
        steel=np.array([.42,.42,.43]) if mt>.5 else np.array([.13,.13,.13]);C=(c*(.9+.2*_noise(V+11,.12))[:,None])*(1-w[:,None])+steel*w[:,None];C*=aa[:,None]
        R=np.clip(ro+(nz-.5)*.12-w*.08,.12,1);M=np.full(len(V),float(mt))
        piv=np.array([0,g.piv[n][1],g.piv[n][0]]);P=V[li];Nn=CN;ax=np.argmax(np.abs(Nn),1);U=np.where((ax==0)[:,None],P[:,[2,1]],np.where((ax==1)[:,None],P[:,[2,0]],P[:,[0,1]]))/32.
        out.setdefault((n,cls),[]).append(np.c_[(P-piv)/1000/g.scale,Nn,C[li],M[li],R[li],U])
    buf=bytearray();views=[];accs=[]
    def add(a,ct,ty,norm=False,mm=None,stride=None,target=34962):
        raw=a.tobytes();views.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(raw),'target':target,**({'byteStride':stride} if stride else {})});buf.extend(raw+b'\0'*(-len(raw)%4));A={'bufferView':len(views)-1,'componentType':ct,'count':len(a),'type':ty}
        if norm:A['normalized']=True
        if mm is not None:A['min'],A['max']=mm
        accs.append(A);return len(accs)-1
    mats=['metal','grip','wood'];meshes=[];nodes=[];nt=0;nvv=0
    for n in g.nodes:
        prims=[]
        # quantised positions: 1/32767 of the node's own box, undone by the node's scale
        ds=[(c,np.vstack(out[(n,c)])) for c in mats if (n,c) in out];
        if not ds: continue
        ext=max(np.abs(np.vstack([d[:,:3] for _,d in ds])).max(),1e-4)
        for cls,D in ds:
            q=np.c_[np.round(D[:,:3]/ext*32767),np.round(D[:,3:6]*127),np.round(np.clip(D[:,6:9],0,1)**(1/2.2)*255),np.round(D[:,9:11]*255),np.round(D[:,11:13]*512)].astype(np.int32)
            u,inv=np.unique(q,axis=0,return_inverse=True);inv=inv.ravel();nt+=len(inv)//3;nvv+=len(u)
            # triangles in an order that shares vertices
            I=inv.reshape(-1,3);order=np.argsort(I.min(1),kind='stable');I=I[order];ren=np.full(len(u),-1);cnt=0;seq=I.ravel();_,fi=np.unique(seq,return_index=True);first=seq[np.sort(fi)];ren[first]=np.arange(len(first));u=u[first];I=ren[I]
            lin=np.round((u[:,6:9]/255.)**2.2*65535).astype('<u2');uu=u[:,11:13]/512.;uu=uu-np.floor(uu.min(0));us=max(uu.max(),1e-3)
            at={'POSITION':add(np.c_[u[:,:3],np.zeros(len(u))].astype('<i2'),5122,'VEC3',True,([int(v) for v in u[:,:3].min(0)],[int(v) for v in u[:,:3].max(0)]),8),'NORMAL':add(np.c_[u[:,3:6],np.zeros(len(u))].astype('i1'),5120,'VEC3',True,None,4),
             'COLOR_0':add(np.c_[lin,np.full(len(u),65535)].astype('<u2'),5123,'VEC4',True),'TEXCOORD_0':add(uu.astype('<f4'),5126,'VEC2'),'TEXCOORD_1':add(np.c_[u[:,9:11],np.zeros((len(u),2))].astype('u1'),5121,'VEC2',True,None,4)}
            prims.append({'attributes':at,'indices':add(I.reshape(-1,1).astype('<u2' if len(u)<65536 else '<u4'),5123 if len(u)<65536 else 5125,'SCALAR',target=34963),'material':mats.index(cls)})
        meshes.append({'name':n,'primitives':prims});pv=g.piv[n];nodes.append({'name':'g_'+n,'mesh':len(meshes)-1,'translation':[0,pv[1]/1000/g.scale,pv[0]/1000/g.scale],'scale':[float(ext)]*3})
    G={'asset':{'version':'2.0','generator':'gunkit58'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':[{'name':'G58_'+m,'pbrMetallicRoughness':{'metallicFactor':.8 if m=='metal' else 0,'roughnessFactor':.45}} for m in mats],
       'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':len(buf)}],'extensionsUsed':['KHR_mesh_quantization'],'extensionsRequired':['KHR_mesh_quantization']}
    js=json.dumps(G,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
    open(path,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+bytes(buf))
    return nt,nvv,(28+len(js)+len(buf))/1e3
