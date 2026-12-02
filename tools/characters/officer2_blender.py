# A second police officer on foot (the user's upload "Fbx_1.rar", "James 5 police", with its textures from
# "Textuers.rar"): a Character Creator figure, peaked cap, duty belt with holster, cuffs and radio, re-skinned on to the
# casual man's rig the same way as officer_blender.py, so he walks, runs, idles, rides and fights with those clips
# (riggedPeople.js 'officer2'). Blender's FBX importer fails on this file (a stray two-point line in RL_Upper), so it
# goes through assimp to glTF first; assimp loses the texture links' folder and the opacity maps, put back here.
#   assimp export "James 5 police.fbx" james.glb -fglb2
#   blender -b --python tools/characters/officer2_blender.py -- casual_male.fbx james.glb Textuers/ www/characters/officer2.glb
import bpy, sys, math, mathutils, os
CAS, JAM, TEX, OUT = sys.argv[sys.argv.index('--') + 1:][:4]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=CAS)
arm = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE'][0]
body = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
before = set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=JAM)
new = [o for o in bpy.context.scene.objects if o not in before]
jarm = [o for o in new if o.type == 'ARMATURE'][0]
for o in new:   # (a stray unskinned sphere in the file)
    if o.type == 'MESH' and o.parent is None: bpy.data.objects.remove(o)
jmeshes = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o not in before]
# ---- textures: the links name a Windows folder; the same files are in TEX. Opacity maps go into the colour's alpha
def tex(name): p = os.path.join(TEX, name); return p if os.path.exists(p) and os.path.getsize(p) > 0 else None
for im in bpy.data.images:
    base = im.filepath.replace('\\', '/').rsplit('/', 1)[-1]
    if tex(base): im.filepath = tex(base); im.reload()
OPA = {'Hat_0': 'Hat_0_Opacity.png', 'Hat': 'Hat_Opacity.png', 'Shirt': 'Shirt_Opacity.png', 'RL_Hair_Transparency': 'RL_Hair_Transparency_Opacity.png', 'RL_DownTeeth': 'RL_DownTeeth_Opacity.png', 'RL_UpperTeeth': 'RL_DownTeeth_Opacity.png'}
BLEND = {'RL_Hair_Transparency'}
import numpy as np
for m in bpy.data.materials:
    key = m.name.split('.')[0]
    if key not in OPA or not m.use_nodes: continue
    nt = m.node_tree; bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    img = next((n for n in nt.nodes if n.type == 'TEX_IMAGE' and bsdf and any(l.to_node == bsdf and l.to_socket.name == 'Base Color' for l in n.outputs[0].links)), None)
    if not (bsdf and img and img.image and tex(OPA[key])): continue
    op = bpy.data.images.load(tex(OPA[key])); w, h = img.image.size
    if tuple(op.size) != (w, h): op.scale(w, h)
    a = np.array(op.pixels[:], dtype=np.float32).reshape(-1, 4); c = np.array(img.image.pixels[:], dtype=np.float32).reshape(-1, 4)
    c[:, 3] = a[:, 0]
    rgba = bpy.data.images.new(key + '_rgba', w, h, alpha=True); rgba.pixels[:] = c.ravel(); rgba.pack()
    img.image = rgba
    nt.links.new(img.outputs['Alpha'], bsdf.inputs['Alpha'])
    m.blend_method = 'BLEND' if key in BLEND else 'CLIP'; m.alpha_threshold = 0.5
# ---- James's arms down from his T-pose to the casual rig's A-pose (31.5 degrees), on his own weights, and baked
bpy.context.view_layer.update()
for side, sgn in (('L', 1), ('R', -1)):
    pb = jarm.pose.bones['James_%s_UpperArm' % side]; A = jarm.matrix_world; h = A @ pb.head
    Rw = mathutils.Matrix.Translation(h) @ mathutils.Matrix.Rotation(sgn * math.radians(31.5), 4, 'Y') @ mathutils.Matrix.Translation(-h)
    pb.matrix = A.inverted() @ Rw @ A @ pb.matrix
    bpy.context.view_layer.update()
for o in jmeshes:
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        if m.type == 'ARMATURE': bpy.ops.object.modifier_apply(modifier=m.name)
sh_c = (arm.matrix_world @ arm.data.bones['Upper_Arm_L'].head_local).z
sh_j = (jarm.matrix_world @ jarm.data.bones['James_L_Clavicle'].head_local).z
k = sh_c / sh_j
for o in jmeshes:
    for m in list(o.modifiers): o.modifiers.remove(m)
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    o.matrix_world = mathutils.Matrix.Scale(k, 4) @ o.matrix_world
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(o.data.polygons) > 1500 and 'Eye' not in o.name and 'Teeth' not in o.name:
        d = o.modifiers.new('dec', 'DECIMATE'); d.ratio = 0.6; bpy.ops.object.modifier_apply(modifier='dec')
    o.select_set(False)
# ---- his bones folded on to the casual rig's: limbs and twist bones on to their limb, the spine as Benjamin's, the
# face, cap and hair on to the head, lower teeth and tongue on to the jaw, the belt kit (holster, gun, cuffs, radio)
# on to whatever James bone carries it, found up the parent chain
import re
PARENT = {b.name: (b.parent.name if b.parent else None) for b in jarm.data.bones}
def direct(n):
    m = re.match(r'James_([LR])_(.*)', n)
    if m:
        sd, part = m.groups()
        if part.startswith('Finger'): return 'hand_' + sd
        for kk, t in (('Clavicle', 'Shoulder'), ('UpperArm', 'Upper_Arm'), ('Forearm', 'Lower_Arm'), ('HandTwist', 'hand'), ('Hand', 'hand'), ('Thigh', 'Upper_Leg'),
                      ('Calf', 'Lower_Leg'), ('Foot', 'Foot'), ('Toe', 'Toes')):
            if part.startswith(kk): return t + '_' + sd
        if part.startswith('Abdominal'): return 'Spine 1'
        if part.startswith('Eye'): return 'Head'
        if part.startswith('Pelvis'): return 'Hips'
        return None
    if n == 'James_Hips': return 'Hips'
    if n == 'James_Waist': return 'Spine'
    if n == 'James_Spine01': return 'Chest'
    if n.startswith('James_Neck'): return 'Neck'
    if n == 'James_Head': return 'Head'
    if n == 'James_DownTeeth' or n.startswith('Bone_Tongue'): return 'Jaw'
    if n.startswith(('Bone_', 'CP_', 'James_UpperTeeth')): return 'Head'
    return None
def target(n):
    seen = n
    while seen:
        t = direct(seen)
        if t: return t
        seen = PARENT.get(seen)
    return 'Hips'
unk = set()
for o in jmeshes:
    old = {vg.index: vg.name for vg in o.vertex_groups}
    acc = []
    for v in o.data.vertices:
        w = {}
        for g in v.groups:
            if g.weight <= 0: continue
            t = target(old[g.group]); w[t] = w.get(t, 0) + g.weight
        acc.append(w)
    o.vertex_groups.clear()
    groups = {}
    for i, w in enumerate(acc):
        s = sum(w.values()) or 1
        for t, x in w.items():
            if t not in groups: groups[t] = o.vertex_groups.new(name=t)
            groups[t].add([i], min(1.0, x / s), 'REPLACE')
    print('GROUPS', o.name, sorted(groups))
bpy.data.objects.remove(jarm)
for o in jmeshes:
    o.parent = arm; md = o.modifiers.new('arm', 'ARMATURE'); md.object = arm
bpy.data.objects.remove(body)
# ---- textures no bigger than the game needs
# (normal maps, the cap, the kit and the hair at half size: he's seen from a few metres at most)
for im in bpy.data.images:
    n = im.name; big = 1024 if any(k in n for k in ('Skin_Diffuse', 'Shirt', 'Pants_Diffuse')) and 'Normal' not in n else 512
    if im.size[0] > big or im.size[1] > big: im.scale(min(big, im.size[0]), min(big, im.size[1]))
# ---- clips (as casual_blender.py / officer_blender.py)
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
print('DONE', sum(len(o.data.polygons) for o in jmeshes), [o.name for o in jmeshes])
