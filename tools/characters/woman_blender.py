# A woman on the street (Drive "Assets" Girl_Base_GLB.glb: an untextured, unrigged base figure in a T-pose) skinned on to
# the casual man's rig, so she has the same clips, and coloured from a per-person palette like him (riggedPeople.js):
#  1. the casual rig's arms raised into her T-pose; she is scaled to his height (the game scales each person to theirs)
#  2. her bone weights from the nearest point of his posed body, smoothed and limited to four bones
#  3. un-posed back into his rest pose with those weights, bound to his armature; his body is dropped
#  4. each face mapped on to a palette cell by the part of the body it moves with: skin, hair (the scalp), top, trousers
#     or leggings, shoes
#   blender -b --python tools/characters/woman_blender.py -- casual_male.fbx Girl_Base_GLB.glb www/characters/woman.glb
import bpy, sys, math, mathutils
CAS, SRC, OUT = sys.argv[sys.argv.index('--') + 1:][:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=CAS)
arm = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE'][0]
body = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
before = set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=SRC)
src = [o for o in bpy.context.scene.objects if o not in before and o.type == 'MESH']
# (the import leaves one of his clips playing: back to the rest pose first)
if arm.animation_data: arm.animation_data.action = None
for pb in arm.pose.bones: pb.matrix_basis = mathutils.Matrix()
bpy.context.view_layer.update()
# ---- his arms up into a T (the arm hangs 31.5 degrees below level at rest)
A = arm.matrix_world
for side, sgn in (('L', -1), ('R', 1)):
    pb = arm.pose.bones['Upper_Arm_' + side]; h = A @ pb.head
    Rw = mathutils.Matrix.Translation(h) @ mathutils.Matrix.Rotation(sgn * math.radians(31.5), 4, 'Y') @ mathutils.Matrix.Translation(-h)
    pb.matrix = A.inverted() @ Rw @ A @ pb.matrix
    bpy.context.view_layer.update()
# ---- her meshes: transforms applied, scaled to his height, joined
H_CAS = 1.885
zs = [(o.matrix_world @ v.co).z for o in src for v in o.data.vertices]; k = H_CAS / (max(zs) - min(zs))
for o in src:
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mathutils.Matrix.Scale(k, 4) @ mw
    bpy.context.view_layer.objects.active = o; o.select_set(True)
for o in bpy.context.scene.objects:
    if o not in src: o.select_set(False)
bpy.context.view_layer.objects.active = src[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.join(); her = bpy.context.view_layer.objects.active
dec = her.modifiers.new('dec', 'DECIMATE'); dec.ratio = 0.5; bpy.ops.object.modifier_apply(modifier='dec')   # (about 6,500 triangles)
# ---- weights from his posed body
dt = her.modifiers.new('dt', 'DATA_TRANSFER'); dt.object = body; dt.use_vert_data = True; dt.data_types_verts = {'VGROUP_WEIGHTS'}
dt.vert_mapping = 'POLYINTERP_NEAREST'; dt.layers_vgroup_select_src = 'ALL'; dt.layers_vgroup_select_dst = 'NAME'
bpy.ops.object.datalayout_transfer(modifier='dt'); bpy.ops.object.modifier_apply(modifier='dt')
bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
bpy.ops.object.vertex_group_smooth(group_select_mode='ALL', factor=0.5, repeat=2)
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)
bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
bpy.ops.object.mode_set(mode='OBJECT')
# ---- un-pose: each vertex by the blend of its bones' inverse (rest <- T) transforms
inv = {pb.name: (pb.matrix @ pb.bone.matrix_local.inverted()).inverted() for pb in arm.pose.bones}
awi = A.inverted(); gname = {vg.index: vg.name for vg in her.vertex_groups}
for v in her.data.vertices:
    p = awi @ v.co; acc = mathutils.Vector((0, 0, 0)); tw = 0
    for g in v.groups:
        n = gname[g.group]
        if n in inv and g.weight > 0: acc += (inv[n] @ p) * g.weight; tw += g.weight
    if tw > 0: v.co = A @ (acc / tw)
for pb in arm.pose.bones: pb.matrix_basis = mathutils.Matrix()
bpy.context.view_layer.update()
her.parent = arm; md = her.modifiers.new('arm', 'ARMATURE'); md.object = arm
bpy.data.objects.remove(body)
# ---- palette cells (as casual_blender.py): 0 skin, 1 hair, 2 top, 3 legs, 4 shoes, 5 eyes
names = {vg.index: vg.name for vg in her.vertex_groups}
def cell(v):
    p = her.matrix_world @ v.co
    best = max(v.groups, key=lambda g: g.weight) if v.groups else None
    b = names.get(best.group, '') if best else ''
    if p.z > 1.55 and abs(p.x) < 0.12:
        if b.startswith('Eye_') and best.weight > 0.8: return 5
        if p.z > 1.79 or (p.z > 1.68 and p.y > 0.03): return 1
        if p.z > 1.50 and b in ('Neck', 'Head', 'Jaw') or 'Lip' in b or 'Eye' in b or 'Nose' in b or 'muscle' in b: return 0
    if b.startswith('hand') or any(b.startswith(f) for f in ('Middle', 'Ring', 'Pinky', 'Index', 'Thumb')): return 0
    if b.startswith('Lower_Arm'): return 0
    if b.startswith('Upper_Arm'): return 0 if abs(p.x) > 0.3 else 2
    if b.startswith('Foot') or b.startswith('Toes'): return 4
    if b.startswith('Upper_Leg') or b.startswith('Lower_Leg'): return 4 if p.z < 0.1 else 3
    if b == 'Hips': return 2 if p.z > 0.98 else 3
    if b in ('Neck', 'Head', 'Jaw'): return 0
    return 2
mesh = her.data
for uv in list(mesh.uv_layers): mesh.uv_layers.remove(uv)
pal = mesh.uv_layers.new(name='pal'); vc = [cell(v) for v in mesh.vertices]
for poly in mesh.polygons:
    cs = [vc[mesh.loops[li].vertex_index] for li in poly.loop_indices]; c = max(set(cs), key=cs.count)
    for li in poly.loop_indices: pal.data[li].uv = ((c + 0.5) / 8, 0.5)
img = bpy.data.images.new('pal', 8, 1); img.pixels = [0.5] * 32; img.pack()
mat = bpy.data.materials.new('woman'); mat.use_nodes = True
bsdf = mat.node_tree.nodes['Principled BSDF']; bsdf.inputs['Roughness'].default_value = 0.85
tex = mat.node_tree.nodes.new('ShaderNodeTexImage'); tex.image = img; tex.interpolation = 'Closest'
mat.node_tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
mesh.materials.clear(); mesh.materials.append(mat)
# ---- clips
KEEP = {'man_idle': 'idle', 'man_walk_in_place': 'walk', 'man_run_in_place': 'run', 'man_sit_idle': 'sit', 'man_fall': 'fall', 'man_jump_in_place': 'jump', 'man_sit_start': 'sitdown', 'man_sit_stand_up': 'standup'}
for a in list(bpy.data.actions):
    short = a.name.split('|')[-1]
    if short in KEEP: a.name = KEEP[short]
    else: bpy.data.actions.remove(a)
ad = arm.animation_data_create(); ad.action = None
for pb in arm.pose.bones: pb.matrix_basis = mathutils.Matrix()
exec(open(__file__.rsplit('/', 1)[0] + '/ride_pose.py').read()); add_ride(arm); add_fight(arm); arm.animation_data.action = None
for act in bpy.data.actions:
    tr = ad.nla_tracks.new(); tr.name = act.name; tr.strips.new(act.name, int(act.frame_range[0]), act)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True,
                          export_frame_step=2, export_morph=False, export_skins=True, export_yup=True)
print('DONE', len(mesh.polygons), 'scale', k)
