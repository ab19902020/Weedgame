# The police officer on foot (Drive "Assets" Fbx (2).rar, "Benjamin 7 police": a textured Character Creator figure with no
# animation) re-skinned on to the casual man's rig so he walks, runs and idles with those clips (riggedPeople.js 'officer'):
#  1. Benjamin's arms lowered from his T-pose to the casual rig's A-pose (31.5 degrees) on his own skin weights, and
#     baked; scaled to the same shoulder height
#  2. every Benjamin mesh takes its bone weights from the nearest point of the casual body at rest (data transfer),
#     then is bound to the casual armature; the casual body is dropped
#   blender -b --python tools/characters/officer_blender.py -- casual_male.fbx "Benjamin 7 police (Embed textures).fbx" www/characters/officer.glb
import bpy, sys, mathutils
CAS, BEN, OUT = sys.argv[sys.argv.index('--') + 1:][:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=CAS)
arm = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE'][0]
body = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
before = set(bpy.context.scene.objects)
bpy.ops.import_scene.fbx(filepath=BEN)
ben = [o for o in bpy.context.scene.objects if o not in before]
barm = [o for o in ben if o.type == 'ARMATURE'][0]; bmeshes = [o for o in ben if o.type == 'MESH']
# ---- Benjamin's arms down to the casual rest pose (the casual rig's 't_pose' clip is its A-pose rest)
import math
bpy.context.view_layer.update()
for side, sgn in (('L', 1), ('R', -1)):
    pb = barm.pose.bones['Benjamin_%s_UpperArm' % side]; A = barm.matrix_world; h = A @ pb.head
    # (about the world's forward axis at the shoulder, taken into the armature's own space: it's rotated and scaled)
    Rw = mathutils.Matrix.Translation(h) @ mathutils.Matrix.Rotation(sgn * math.radians(31.5), 4, 'Y') @ mathutils.Matrix.Translation(-h)
    pb.matrix = A.inverted() @ Rw @ A @ pb.matrix
    bpy.context.view_layer.update()
for o in bmeshes:
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        if m.type == 'ARMATURE': bpy.ops.object.modifier_apply(modifier=m.name)
sh_c = (arm.matrix_world @ arm.data.bones['Upper_Arm_L'].head_local).z
sh_b = (barm.matrix_world @ barm.data.bones['Benjamin_L_Clavicle'].head_local).z
k = sh_c / sh_b
# ---- Benjamin's meshes freed from his armature, scaled, lightly decimated
for o in bmeshes:
    for m in list(o.modifiers): o.modifiers.remove(m)
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    o.matrix_world = mathutils.Matrix.Scale(k, 4) @ o.matrix_world
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(o.data.polygons) > 1500 and 'Eye' not in o.name and 'Teeth' not in o.name:
        d = o.modifiers.new('dec', 'DECIMATE'); d.ratio = 0.6; bpy.ops.object.modifier_apply(modifier='dec')
    o.select_set(False)
bpy.data.objects.remove(barm)
# ---- his own skin weights, each of his bones folded on to the casual rig's matching one (twist bones into their limb,
# the face, cap and hair into the head, the lower teeth and tongue into the jaw)
import re
FING = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']
def target(n):
    m = re.match(r'Benjamin_([LR])_(.*)', n)
    if m:
        sd, part = m.groups()
        f = re.match(r'Finger(\d)(\d)', part)
        if f: return 'hand_' + sd   # (his fingers don't sit where the casual rig's do: a relaxed hand, moved by the wrist)
        for k, t in (('Clavicle', 'Shoulder'), ('UpperArm', 'Upper_Arm'), ('Forearm', 'Lower_Arm'), ('HandTwist', 'hand'), ('Hand', 'hand'), ('Thigh', 'Upper_Leg'),
                     ('Calf', 'Lower_Leg'), ('Foot', 'Foot'), ('Toe', 'Toes'), ('Abdominal', 'Spine 1'), ('Eye', 'Head')):
            if part.startswith(k): return t + '_' + sd if t not in ('Spine 1', 'Head') else t
        return 'Head'
    if n in ('Benjamin_Hips',): return 'Hips'
    if n == 'Benjamin_Waist': return 'Spine'
    if n == 'Benjamin_Spine01': return 'Chest'
    if n.startswith('Benjamin_Neck'): return 'Neck'
    if n in ('Benjamin_DownTeeth',) or n.startswith('Bone_Tongue'): return 'Jaw'
    return 'Head'
for o in bmeshes:
    old = {vg.index: vg.name for vg in o.vertex_groups}
    acc = []
    for v in o.data.vertices:
        w = {}
        for g in v.groups:
            t = target(old[g.group]); w[t] = w.get(t, 0) + g.weight
        acc.append(w)
    o.vertex_groups.clear()
    groups = {}
    for i, w in enumerate(acc):
        for t, x in w.items():
            if t not in groups: groups[t] = o.vertex_groups.new(name=t)
            groups[t].add([i], min(1.0, x), 'REPLACE')
for o in bmeshes:
    o.parent = arm; md = o.modifiers.new('arm', 'ARMATURE'); md.object = arm
bpy.data.objects.remove(body)
# ---- clips (as casual_blender.py)
KEEP = {'man_idle': 'idle', 'man_walk_in_place': 'walk', 'man_run_in_place': 'run', 'man_sit_idle': 'sit', 'man_fall': 'fall', 'man_jump_in_place': 'jump', 'man_sit_start': 'sitdown', 'man_sit_stand_up': 'standup'}
for a in list(bpy.data.actions):
    short = a.name.split('|')[-1]
    if short in KEEP: a.name = KEEP[short]
    else: bpy.data.actions.remove(a)
ad = arm.animation_data; ad.action = None
for pb in arm.pose.bones: pb.matrix_basis = mathutils.Matrix()   # (rest pose for the export, not the T-pose's last frame)
bpy.context.view_layer.update()
exec(open(__file__.rsplit('/', 1)[0] + '/ride_pose.py').read()); add_ride(arm); add_fight(arm); arm.animation_data.action = None
for act in bpy.data.actions:
    tr = ad.nla_tracks.new(); tr.name = act.name; tr.strips.new(act.name, int(act.frame_range[0]), act)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True,
                          export_frame_step=2, export_image_format='JPEG', export_morph=False, export_skins=True, export_yup=True)
print('DONE', sum(len(o.data.polygons) for o in bmeshes), [o.name for o in bmeshes])
