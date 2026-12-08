# A street character from a Meshy AI model (one textured mesh, no rig: the user's "Modern Builder" in an A-pose, and a
# woman with her arms in a T and her legs apart) skinned on to the casual man's rig, so they have all his clips
# (riggedPeople.js 'builder', 'lace'), as woman_blender.py does the Drive base figure:
#  1. scaled to his height and stood where he stands
#  2. his arms and legs turned to lie where theirs do: each upper arm so that shoulder -> fingertip points at the model's
#     outermost point on that side, each upper leg so that hip -> ankle points at the middle of the model's foot
#  3. decimated to the budget, their bone weights from the nearest point of his posed body, smoothed, four bones a vertex
#  4. un-posed into his rest pose with those weights, bound to his armature, his body dropped
#  5. their own baked texture and normal map, each brought down to 1024
#   blender -b --python tools/characters/meshy_npc_blender.py -- casual_male.fbx builder.glb www/characters/builder.glb 12000 [texture size]
import bpy, sys, math, mathutils
ARGS = sys.argv[sys.argv.index('--') + 1:]
CAS, SRC, OUT, BUDGET = ARGS[:4]
BUDGET = int(BUDGET)
TEX = int(ARGS[4]) if len(ARGS) > 4 else 1024   # (v1.7.5: the texture's size; Ollie, seen close in the cutscenes, 2048)
V = mathutils.Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=CAS)
arm = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE'][0]
body = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
before = set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=SRC)
src = [o for o in bpy.context.scene.objects if o not in before and o.type == 'MESH']
if arm.animation_data: arm.animation_data.action = None
for pb in arm.pose.bones: pb.matrix_basis = mathutils.Matrix()
bpy.context.view_layer.update()
A = arm.matrix_world
# ---- their meshes joined, transforms applied, scaled to his height, feet on the ground under his hips
H_CAS = 1.885
for o in bpy.context.scene.objects: o.select_set(o in src)
bpy.context.view_layer.objects.active = src[0]
for o in src:
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
if len(src) > 1: bpy.ops.object.join()
them = bpy.context.view_layer.objects.active
for o in [o for o in bpy.context.scene.objects if o not in before and o is not them]: bpy.data.objects.remove(o)
me = them.data
# (v1.7.5) welded at its UV seams (the glTF comes in split there; the UVs stay per corner): split, each side got its
# own weights below and the seams opened into cracks when the figure moved (Tripo's many small islands: specks over
# the face)
import bmesh
_bm = bmesh.new(); _bm.from_mesh(me); _n0 = len(_bm.verts)
bmesh.ops.remove_doubles(_bm, verts=_bm.verts, dist=1e-5); _bm.to_mesh(me); _bm.free(); me.update()
print('WELD', _n0, '->', len(me.vertices))
zs = [v.co.z for v in me.vertices]; z0, z1 = min(zs), max(zs); k = H_CAS / (z1 - z0)
hip = A @ arm.data.bones['Hips'].head_local
mid = [v.co for v in me.vertices if abs(v.co.z - (z0 + (z1 - z0) * 0.5)) < 0.03 * (z1 - z0)]
xs = [v.co.x for v in me.vertices]; cx = (min(xs) + max(xs)) / 2; cy = sum(p.y for p in mid) / len(mid)   # (across: the bounds' middle; a tool belt hangs to one side)
for v in me.vertices: v.co = V(((v.co.x - cx) * k + hip.x, (v.co.y - cy) * k + hip.y, (v.co.z - z0) * k))
me.update()
pts = [v.co.copy() for v in me.vertices]
print('FIT scale', round(k, 3))
# ---- his limbs turned to lie where theirs do
def turn(bone, frm, to):
    pb = arm.pose.bones[bone]; h = A @ pb.head
    q = (frm - h).rotation_difference(to - h)
    Rw = mathutils.Matrix.Translation(h) @ q.to_matrix().to_4x4() @ mathutils.Matrix.Translation(-h)
    pb.matrix = A.inverted() @ Rw @ A @ pb.matrix
    bpy.context.view_layer.update()
def tip(bone):
    best = None
    for b in arm.data.bones[bone].children_recursive:
        t = A @ b.tail_local
        if best is None or abs(t.x) > abs(best.x): best = t
    return best
for S in ('L', 'R'):
    sgn = 1 if (A @ arm.data.bones['Upper_Arm_' + S].head_local).x > 0 else -1
    side = [p for p in pts if p.x * sgn > 0]
    out = max(side, key=lambda p: p.x * sgn)                         # their fingertip (or the hand, hanging)
    turn('Upper_Arm_' + S, tip('hand_' + S), out)
    low = [p for p in side if p.z < 0.12 and abs(p.x - hip.x) > 0.03]
    foot = V((sum(p.x for p in low) / len(low), sum(p.y for p in low) / len(low), 0.093))
    ank = A @ arm.pose.bones['Foot_' + S].head
    # (his ankle to the middle of his foot, carried over: aim the leg so his foot's middle meets theirs)
    ftip = A @ arm.pose.bones['Toes_' + S].tail; fmid = (ank + ftip) / 2; fmid.z = 0.093
    turn('Upper_Leg_' + S, fmid, foot)
    print('LIMBS', S, 'hand', tuple(round(x, 2) for x in out), 'foot', tuple(round(x, 2) for x in foot))
# ---- down to the budget
tris = sum(len(p.vertices) - 2 for p in me.polygons)
bpy.ops.object.select_all(action='DESELECT'); them.select_set(True); bpy.context.view_layer.objects.active = them
if tris > BUDGET:
    d = them.modifiers.new('dec', 'DECIMATE'); d.ratio = BUDGET / tris; bpy.ops.object.modifier_apply(modifier='dec')
# ---- weights from his posed body
for vg in list(them.vertex_groups): them.vertex_groups.remove(vg)
dt = them.modifiers.new('dt', 'DATA_TRANSFER'); dt.object = body; dt.use_vert_data = True; dt.data_types_verts = {'VGROUP_WEIGHTS'}
dt.vert_mapping = 'POLYINTERP_NEAREST'; dt.layers_vgroup_select_src = 'ALL'; dt.layers_vgroup_select_dst = 'NAME'
bpy.ops.object.datalayout_transfer(modifier='dt'); bpy.ops.object.modifier_apply(modifier='dt')
bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
bpy.ops.object.vertex_group_smooth(group_select_mode='ALL', factor=0.5, repeat=2)
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)
bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
bpy.ops.object.mode_set(mode='OBJECT')
# ---- un-pose: each vertex by the blend of its bones' inverse (rest <- fitted) transforms
inv = {pb.name: (pb.matrix @ pb.bone.matrix_local.inverted()).inverted() for pb in arm.pose.bones}
awi = A.inverted(); gname = {vg.index: vg.name for vg in them.vertex_groups}
for v in me.vertices:
    p = awi @ v.co; acc = V((0, 0, 0)); tw = 0
    for g in v.groups:
        n = gname[g.group]
        if n in inv and g.weight > 0: acc += (inv[n] @ p) * g.weight; tw += g.weight
    if tw > 0: v.co = A @ (acc / tw)
for pb in arm.pose.bones: pb.matrix_basis = mathutils.Matrix()
bpy.context.view_layer.update()
them.parent = arm; md = them.modifiers.new('arm', 'ARMATURE'); md.object = arm
bpy.data.objects.remove(body)
# ---- their own texture and normal map at 1024 (Meshy's emission and metal/roughness maps left out: cloth and skin)
def find(kind):
    for m in me.materials:
        if not m or not m.use_nodes: continue
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not b: continue
        def walk(sock):
            for l in sock.links:
                n = l.from_node
                if n.type == 'TEX_IMAGE': return n.image
                for i in n.inputs:
                    r = walk(i)
                    if r: return r
        r = walk(b.inputs[kind])
        if r: return r
col, nrm = find('Base Color'), find('Normal')
mat = bpy.data.materials.new(them.name); mat.use_nodes = True; nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
bsdf.inputs['Roughness'].default_value = 0.8; bsdf.inputs['Metallic'].default_value = 0
for img, sock in ((col, 'Base Color'), (nrm, 'Normal')):
    if not img: continue
    img.scale(TEX, TEX)
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img
    if sock == 'Normal':
        img.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    else: nt.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
me.materials.clear(); me.materials.append(mat)
# ---- clips (as woman_blender.py)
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
                          export_frame_step=2, export_image_format='JPEG', export_morph=False, export_skins=True, export_yup=True)
print('DONE', len(me.polygons), 'scale', round(k, 3))
