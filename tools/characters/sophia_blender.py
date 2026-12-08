# A textured woman on the street (the user's upload rp_sophia_animated_003_idling_FBX: a Renderpeople scan, white
# sleeveless top, jeans and flats, her own 80-bone rig and an idle) re-skinned on to the casual man's rig so she walks,
# runs, sits, rides and fights with his clips (riggedPeople.js 'sophia'), as officer_blender.py does Benjamin:
#  1. her own clip off, her arms lowered from her T-pose rest to the casual rig's A-pose (31.5 degrees) on her own
#     weights, and baked; scaled to his shoulder height (the game scales her back down to hers)
#  2. her skin weights folded on to his bones by name (twists into their limb, fingers into the hand)
#  3. her scan texture (8K, brought down to 1K beforehand) and normal map
#   python: the dif and norm JPEGs resized to 1024 as sophia_dif.jpg and sophia_norm.jpg
#   blender -b --python tools/characters/sophia_blender.py -- casual_male.fbx rp_sophia_animated_003_idling.FBX tex1k/ www/characters/sophia.glb
import bpy, sys, math, mathutils, os, re
CAS, SRC, TEX, OUT = sys.argv[sys.argv.index('--') + 1:][:4]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=CAS)
arm = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE'][0]
body = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
before = set(bpy.context.scene.objects); acts0 = set(bpy.data.actions)
bpy.ops.import_scene.fbx(filepath=SRC)
new = [o for o in bpy.context.scene.objects if o not in before]
sarm = [o for o in new if o.type == 'ARMATURE'][0]; her = [o for o in new if o.type == 'MESH'][0]
for o in (arm, sarm):
    if o.animation_data: o.animation_data.action = None
    for pb in o.pose.bones: pb.matrix_basis = mathutils.Matrix()
for a in set(bpy.data.actions) - acts0: bpy.data.actions.remove(a)
# (the scan's mesh comes in turned a quarter over about X against its own bones: stood back up on them)
loc, rot, sc = her.matrix_world.decompose(); her.matrix_world = mathutils.Matrix.LocRotScale(loc, mathutils.Quaternion(), sc)
bpy.context.view_layer.update()
_v = [her.matrix_world @ v.co for v in her.data.vertices]; print('STOOD', [round(min(v[i] for v in _v), 2) for i in range(3)], [round(max(v[i] for v in _v), 2) for i in range(3)])
P = 'rp_sophia_animated_003_idling_'
for side, sgn in (('l', 1), ('r', -1)):
    pb = sarm.pose.bones[P + 'upperarm_' + side]; A = sarm.matrix_world; h = A @ pb.head
    Rw = mathutils.Matrix.Translation(h) @ mathutils.Matrix.Rotation(sgn * math.radians(31.5), 4, 'Y') @ mathutils.Matrix.Translation(-h)
    pb.matrix = A.inverted() @ Rw @ A @ pb.matrix
    bpy.context.view_layer.update()
bpy.context.view_layer.objects.active = her
for m in list(her.modifiers):
    if m.type == 'ARMATURE': bpy.ops.object.modifier_apply(modifier=m.name)
sh_c = (arm.matrix_world @ arm.data.bones['Upper_Arm_L'].head_local).z
sh_s = (sarm.matrix_world @ sarm.data.bones[P + 'upperarm_l'].head_local).z
k = sh_c / sh_s
mw = her.matrix_world.copy(); her.parent = None; her.matrix_world = mathutils.Matrix.Scale(k, 4) @ mw
her.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
d = her.modifiers.new('dec', 'DECIMATE'); d.ratio = 0.5; bpy.ops.object.modifier_apply(modifier='dec')
for o in new:
    if o is not her: bpy.data.objects.remove(o)
# ---- her bones on to his
DIRECT = {'hip': 'Hips', 'root': 'Hips', 'spine_01': 'Spine', 'spine_02': 'Spine 1', 'spine_03': 'Chest', 'neck': 'Neck', 'head': 'Head', 'jaw': 'Jaw'}
def target(n):
    n = n.replace(P, '')
    if n in DIRECT: return DIRECT[n]
    m = re.match(r'(\w+?)(?:_\d\d)?(?:_twist)?_([lr])$', n)
    if not m: return 'Head'
    part, sd = m.groups(); S = sd.upper()
    return {'shoulder': 'Shoulder_', 'upperarm': 'Upper_Arm_', 'lowerarm': 'Lower_Arm_', 'upperleg': 'Upper_Leg_', 'lowerleg': 'Lower_Leg_',
            'foot': 'Foot_', 'ball': 'Toes_', 'eye': None}.get(part, 'hand_') + S if part != 'eye' else 'Head'
old = {vg.index: vg.name for vg in her.vertex_groups}; acc = []
for v in her.data.vertices:
    w = {}
    for g in v.groups:
        if g.weight > 0: t = target(old[g.group]); w[t] = w.get(t, 0) + g.weight
    acc.append(w)
her.vertex_groups.clear(); groups = {}
for i, w in enumerate(acc):
    s = sum(w.values()) or 1
    for t, x in w.items():
        if t not in groups: groups[t] = her.vertex_groups.new(name=t)
        groups[t].add([i], min(1.0, x / s), 'REPLACE')
print('GROUPS', sorted(groups))
her.parent = arm; md = her.modifiers.new('arm', 'ARMATURE'); md.object = arm
her.name = 'Sophia'
bpy.data.objects.remove(body)
# ---- her scan texture and normal map
mat = bpy.data.materials.new('Sophia'); mat.use_nodes = True; nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
tc = nt.nodes.new('ShaderNodeTexImage'); tc.image = bpy.data.images.load(os.path.join(TEX, 'sophia_dif.jpg'))
nt.links.new(tc.outputs['Color'], bsdf.inputs['Base Color'])
tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = bpy.data.images.load(os.path.join(TEX, 'sophia_norm.jpg')); tn.image.colorspace_settings.name = 'Non-Color'
nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
bsdf.inputs['Roughness'].default_value = 0.72
her.data.materials.clear(); her.data.materials.append(mat)
# ---- clips (as officer_blender.py)
KEEP = {'man_idle': 'idle', 'man_walk_in_place': 'walk', 'man_run_in_place': 'run', 'man_sit_idle': 'sit', 'man_fall': 'fall', 'man_jump_in_place': 'jump', 'man_sit_start': 'sitdown', 'man_sit_stand_up': 'standup'}
for a in list(bpy.data.actions):
    short = a.name.split('|')[-1]
    if short in KEEP: a.name = KEEP[short]
    else: bpy.data.actions.remove(a)
ad = arm.animation_data; ad.action = None
for pb in arm.pose.bones: pb.matrix_basis = mathutils.Matrix()
bpy.context.view_layer.update()
exec(open(__file__.rsplit('/', 1)[0] + '/ride_pose.py').read()); add_ride(arm); add_fight(arm); arm.animation_data.action = None
for act in bpy.data.actions:
    tr = ad.nla_tracks.new(); tr.name = act.name; tr.strips.new(act.name, int(act.frame_range[0]), act)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True,
                          export_frame_step=2, export_image_format='JPEG', export_morph=False, export_skins=True, export_yup=True)
print('DONE', len(her.data.polygons), round(k, 3))
