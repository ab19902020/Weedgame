# usage: blender-python tools/characters/rebake-atlas.py -- <rigged.glb> <colour.png> <normal.png> <out prefix>
# Re-unwraps Cal's mesh into a new UV layout with wide margins between islands and bakes his colour and normal maps
# on to it from the original atlas, so the mip levels don't bleed one piece of the atlas into the next.
import bpy, sys, math, json
rig, col, nrm, out = sys.argv[-4:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=rig)
sc = bpy.context.scene
for a in sc.objects:
    if a.type == 'ARMATURE' and a.animation_data: a.animation_data.action = None
ob = max((o for o in sc.objects if o.type == 'MESH'), key=lambda o: len(o.data.polygons))
for o in sc.objects:
    if o.type == 'MESH' and o != ob: bpy.data.objects.remove(o)
me = ob.data; old = me.uv_layers[0].name
new = me.uv_layers.new(name='bake', do_init=True); me.uv_layers.active = new
for i, d in enumerate(me.uv_layers[old].data): new.data[i].uv = d.uv
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, margin=0.012)
bpy.ops.object.mode_set(mode='OBJECT'); new = me.uv_layers['bake']
print('islands packed; polys', len(me.polygons))
# material: the old maps through the old UVs
mat = bpy.data.materials.new('bake'); mat.use_nodes = True; nt = mat.node_tree; N = nt.nodes; L = nt.links
for n in list(N): N.remove(n)
uvn = N.new('ShaderNodeUVMap'); uvn.uv_map = old
ti = N.new('ShaderNodeTexImage'); ti.image = bpy.data.images.load(col); L.new(uvn.outputs[0], ti.inputs[0])
tn = N.new('ShaderNodeTexImage'); tn.image = bpy.data.images.load(nrm); tn.image.colorspace_settings.name = 'Non-Color'; L.new(uvn.outputs[0], tn.inputs[0])
nm = N.new('ShaderNodeNormalMap'); nm.uv_map = old; L.new(tn.outputs[0], nm.inputs[1])
bs = N.new('ShaderNodeBsdfPrincipled'); L.new(nm.outputs[0], bs.inputs['Normal'])
em = N.new('ShaderNodeEmission'); L.new(ti.outputs[0], em.inputs[0])
mo = N.new('ShaderNodeOutputMaterial')
target = N.new('ShaderNodeTexImage'); N.active = target; target.select = True
me.materials.clear(); me.materials.append(mat)
for o in sc.objects: o.select_set(o == ob)
bpy.context.view_layer.objects.active = ob
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 4
bk = sc.render.bake; bk.margin = 64; bk.margin_type = 'EXTEND'; bk.use_clear = True
S = 2048
def bake(kind, name, cs):
    img = bpy.data.images.new(name, S, S, alpha=False); img.colorspace_settings.name = cs; target.image = img
    for l in list(mo.inputs[0].links): L.remove(l)
    L.new((em if kind == 'EMIT' else bs).outputs[0], mo.inputs[0])
    bpy.ops.object.bake(type=kind, normal_space='TANGENT', uv_layer='bake')
    img.filepath_raw = out + name + '.png'; img.file_format = 'PNG'; img.save()
bake('EMIT', '_col', 'sRGB')
bake('NORMAL', '_nrm', 'Non-Color')
# the new UV per triangle corner, in the mesh's own order, with each corner's position to match it to the glTF
uvl = me.uv_layers['bake'].data; res = []
for p in me.polygons:
    res.append([[*me.vertices[me.loops[li].vertex_index].co, uvl[li].uv[0], 1 - uvl[li].uv[1]] for li in p.loop_indices])
json.dump(res, open(out + '_uv.json', 'w'))
print('done')
