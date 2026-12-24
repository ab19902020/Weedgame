# hands1.py : the left hand and wrist of Blender's CC0 "Human Base Meshes" body, unwrapped anew (back, palm, thumb cut apart),
# at subdivision levels 1 and 3 with shared texture coordinates -> hands1.npz.  bl/bin/python -I hands1.py
import bpy,bmesh,numpy as np
F='/tmp/claude-0/s/402911906921/scratchpad/dl/hbm/human-base-meshes-bundle-v1.4.1/human_base_meshes_bundle.blend'
with bpy.data.libraries.load(F) as (a,b): b.objects=['GEO-body_male_realistic']
o=b.objects[0];o.asset_clear() if o.asset_data else None;bpy.context.scene.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
for l in list(o.modifiers):
    if l.type!='MULTIRES':o.modifiers.remove(l)
m=o.modifiers[0]
bm=bmesh.new();bm.from_mesh(o.data);fs=bm.faces.layers.int['.sculpt_face_set'];uv=bm.loops.layers.uv['UVMap'];bm.faces.ensure_lookup_table()
arm=[f for f in bm.faces if f.calc_center_median().x>.2 and f.calc_center_median().x>.555-.30*f.calc_center_median().z and f.calc_center_median().z<1.36]
by={}
for f in arm:by.setdefault(f[fs],[]).append(f)
adj={s:set() for s in by}
for f in arm:
    for e in f.edges:
        for g in e.link_faces:
            if g[fs] in by and g[fs]!=f[fs]:adj[f[fs]].add(g[fs])
cz={s:np.mean([f.calc_center_median() for f in v],0) for s,v in by.items()};palm=max((s for s in by if cz[s][2]<.9),key=lambda s:len(by[s]));fore=max(adj[palm],key=lambda s:cz[s][2]);print('palm',palm,'fore',fore,{s:(len(v),cz[s].round(3).tolist(),sorted(adj[s])) for s,v in by.items()})
chains=[]
for r in adj[palm]-{fore}:
    c=[r];
    while True:
        n=[x for x in adj[c[-1]] if x!=palm and x not in c and len(adj[x])<=3 and cz[x][2]<cz[c[-1]][2]+.02 and not any(x in k for k in chains)]
        if not n:break
        c.append(max(n,key=lambda x:np.linalg.norm(cz[x]-cz[r])*0+(-cz[x][2])))
    chains.append(c)
print('chains',chains)
wr=[f for f in by[fore] if min(v.co.z for v in f.verts)<max(v.co.z for g in by[palm] for v in g.verts)+.045]
keep=set(by[palm])|set(wr)
for c in chains:
    for s in c:keep|=set(by[s])
# seams: where the old islands met, and round the thumb's root
def isl(f):return tuple(np.floor(np.mean([l[uv].uv for l in f.loops],0)*0+0))
for e in bm.edges:
    if len(e.link_faces)==2:
        f,g=e.link_faces;cut=False
        if f in keep and g in keep:
            for v in e.verts:
                a=[l[uv].uv for l in f.loops if l.vert==v][0];b=[l[uv].uv for l in g.loops if l.vert==v][0]
                if (a-b).length>1e-4:cut=True
        e.seam=cut
# own cut lines: components of the old islands, with the thumb (all its bones) cut off as two halves of its own
thumb=set(max(chains,key=lambda c:cz[c[0]][2]));print('thumb',thumb)
for e in bm.edges:
    if len(e.link_faces)==2:
        f,g=e.link_faces
        if f in keep and g in keep and ((f[fs] in thumb)!=(g[fs] in thumb)):e.seam=True
bm.verts.ensure_lookup_table();nx=bm.verts[0].co.copy();nx.x,nx.y,nx.z=1,0,.35
for e in bm.edges:
    if len(e.link_faces)==2:
        f,g=e.link_faces
        if f in keep and g in keep and f[fs]==fore and g[fs]==fore:e.seam=(f.normal.dot(nx)>0)!=(g.normal.dot(nx)>0)
lab={};n=0
for f in keep:
    if f in lab:continue
    st=[f];lab[f]=n
    while st:
        x=st.pop()
        for e in x.edges:
            if e.seam:continue
            for g in e.link_faces:
                if g in keep and g not in lab:lab[g]=n;st.append(g)
    n+=1
for i in range(n):
    q=[f for f in keep if lab[f]==i];es=[e for f in q for e in f.edges];print('island',i,len(q),{s:sum(f[fs]==s for f in q) for s in set(f[fs] for f in q)},'border',sum(1 for e in set(es) if sum(g in keep and lab[g]==i for g in e.link_faces)==1 or e.seam))
print('keep',len(keep));bmesh.ops.delete(bm,geom=[f for f in bm.faces if f not in keep],context='FACES')
bm.to_mesh(o.data);bm.free();o.data.update()
np.save('chains.npy',np.array([palm,fore]+[len(c) for c in chains]+sum(chains,[])))
me=o.data;print('base',len(me.vertices),len(me.polygons))
import subprocess,os
# flatten each island (flat.py: least-squares then as-rigid-as-possible) and pack
bmx=bmesh.new();bmx.from_mesh(me);bmx.faces.ensure_lookup_table();L=np.full(len(bmx.faces),-1);n=0
for f in bmx.faces:
    if L[f.index]>=0:continue
    st=[f];L[f.index]=n
    while st:
        x=st.pop()
        for e in x.edges:
            if e.seam:continue
            for g in e.link_faces:
                if L[g.index]<0:L[g.index]=n;st.append(g)
    n+=1
np.savez('flat_in.npz',P=np.array([v.co for v in bmx.verts]),Q=np.array([[v.index for v in f.verts] for f in bmx.faces]),L=L,S=np.array([ (.42 if f[bmx.faces.layers.int['.sculpt_face_set']]==fore else 1.12 if f[bmx.faces.layers.int['.sculpt_face_set']] in thumb else 1) for f in bmx.faces]));bmx.free()
print(subprocess.run(['../zed/venv/bin/python','-I','flat.py'],capture_output=True,text=True,env={}).stdout)
uvn=np.load('flat_out.npy');me.uv_layers['UVMap'].uv.foreach_set('vector',uvn.reshape(-1).astype(float));me.update()
out={}
def get(me,k):
    n=len(me.vertices);P=np.zeros(n*3);me.vertices.foreach_get('co',P);L=len(me.loops);lv=np.zeros(L,int);me.loops.foreach_get('vertex_index',lv);u=np.zeros(L*2);me.uv_layers['UVMap'].uv.foreach_get('vector',u);vn=np.zeros(n*3);me.vertices.foreach_get('normal',vn)
    np_=len(me.polygons);ls=np.zeros(np_,int);lt=np.zeros(np_,int);me.polygons.foreach_get('loop_start',ls);me.polygons.foreach_get('loop_total',lt);f=np.zeros(np_,int);me.attributes['.sculpt_face_set'].data.foreach_get('value',f)
    q=lt==4;Q=ls[q][:,None]+np.arange(4);out[k+'P']=P.reshape(-1,3);out[k+'N']=vn.reshape(-1,3);out[k+'Q']=lv[Q];out[k+'U']=u.reshape(-1,2)[Q];out[k+'F']=f[q];print(k,n,q.sum(),(~q).sum(),u.min(),u.max())
get(o.data,'b')
for l in(1,2,3):
    m.levels=l;dg=bpy.context.evaluated_depsgraph_get();ev=o.evaluated_get(dg);get(ev.to_mesh(),'l%d'%l);ev.to_mesh_clear()
np.savez('hands1.npz',**out)
