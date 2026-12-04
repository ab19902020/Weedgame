# (v1.2.9) A firefighter for riggedPeople.js: the casual man's rig and clips (casual_blender.py) in fire kit, with a
# helmet, reflective bands on the tunic, sleeves and leggings, and two clips of his own, posed here with a two-bone
# solve on each arm: 'hose', standing braced on the branch (both hands on it at the right hip, aimed ahead), and
# 'hose_walk', the walk with the arms kept on the branch. The bands are palette cells 6 and 7 (dress(): look.band,
# look.band2), so the kit colours stay per brigade in the game.
#   python -c "import bpy" (pip bpy) or blender -b --python tools/characters/firefighter_blender.py -- \
#       www/characters/casual.glb www/characters/firefighter.glb
import bpy, sys, math
from mathutils import Vector, Matrix, Quaternion
SRC, OUT = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
scn = bpy.context.scene
arm = [o for o in scn.objects if o.type == 'ARMATURE'][0]
body = [o for o in scn.objects if o.type == 'MESH' and o.parent == arm][0]
for o in [o for o in scn.objects if o.type == 'MESH' and o is not body]: bpy.data.objects.remove(o)   # (a stray sphere)
bones = arm.data.bones

# ---------------------------------------------------------------- the bands: faces in a height band on the kit
# (palette cells: 0 skin, 1 hair, 2 top, 3 legs, 4 shoes, 5 eyes; 6 the band, 7 its reflective edge)
me = body.data
pal = me.uv_layers.get('pal') or me.uv_layers.active
TOP, LEGS, BAND, EDGE = 2, 3, 6, 7
def cell_of(poly): return int(pal.data[poly.loop_indices[0]].uv[0] * 8)
gname = {g.index: g.name for g in body.vertex_groups}
def main_bone(vi):
    v = me.vertices[vi]
    if not v.groups: return ''
    return gname.get(max(v.groups, key=lambda g: g.weight).group, '')
BANDS = [   # (bone the face moves with, z from, z to in rest pose; cell)
    (('Spine', 'Spine 1', 'Chest'), 1.195, 1.245, BAND), (('Spine', 'Spine 1', 'Chest'), 1.245, 1.262, EDGE),
    (('Hips', 'Spine'), 0.985, 1.03, BAND),
    (('Lower_Arm_L', 'Lower_Arm_R'), None, None, BAND),
    (('Lower_Leg_L', 'Lower_Leg_R'), 0.24, 0.31, BAND), (('Lower_Leg_L', 'Lower_Leg_R'), 0.31, 0.325, EDGE),
]
# the forearm band: a ring a third of the way down the forearm (along the bone, not in height)
def along(bn, p):
    b = bones[bn]; h, t = b.head_local, b.tail_local; d = t - h
    return (p - h).dot(d) / d.length_squared
n_band = 0
for poly in me.polygons:
    c = cell_of(poly)
    if c not in (TOP, LEGS): continue
    vs = list(poly.vertices); bn = main_bone(vs[0])
    zc = sum((body.matrix_world @ me.vertices[i].co).z for i in vs) / len(vs)
    pc = sum((me.vertices[i].co for i in vs), Vector()) / len(vs)
    for names, z0, z1, cell in BANDS:
        if bn not in names: continue
        hit = (z0 is not None and z0 <= zc < z1) or (z0 is None and 0.42 <= along(bn, pc) < 0.56)
        if hit:
            for li in poly.loop_indices: pal.data[li].uv = ((cell + 0.5) / 8, 0.5)
            n_band += 1; break
print('band faces', n_band)

# ---------------------------------------------------------------- the helmet, on the head bone
# fitted to the head: the highest, widest points of what moves with the head
hv = [body.matrix_world @ v.co for v in me.vertices if v.groups and gname.get(max(v.groups, key=lambda g: g.weight).group, '') == 'Head']
top = max(p.z for p in hv); xs = [p.x for p in hv]; ys = [p.y for p in hv]
cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
rx, ry = (max(xs) - min(xs)) / 2 + 0.018, (max(ys) - min(ys)) / 2 + 0.02
print('head top', round(top, 3), 'half widths', round(rx, 3), round(ry, 3))
def mat(name, rgb, rough, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*rgb, 1); bsdf.inputs['Roughness'].default_value = rough; bsdf.inputs['Metallic'].default_value = metal
    return m
def srgb(h): return tuple(((h >> s & 255) / 255) ** 2.2 for s in (16, 8, 0))
shell_m, visor_m, trim_m = mat('helmet', srgb(0xf1f0ea), 0.28), mat('visor', srgb(0x2b2a22), 0.08, 0.4), mat('helmet_trim', srgb(0xd9e021), 0.4)
parts = []
# the shell: a dome over the crown, its rim at the brow
bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=14, radius=1, location=(cx, cy + 0.004, top - 0.075))
dome = bpy.context.object; dome.scale = (rx * 1.08, ry * 1.1, 0.115)
bpy.ops.object.transform_apply(scale=True)
import bmesh
bm = bmesh.new(); bm.from_mesh(dome.data)
cut = top - 0.075 - 0.012
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < cut - (top - 0.075)], context='VERTS')
bm.to_mesh(dome.data); bm.free()
dome.data.materials.append(shell_m); parts.append(dome)
# a crest ridge front to back, in the trim colour
bpy.ops.mesh.primitive_cube_add(size=1, location=(cx, cy + 0.004, top + 0.034))
crest = bpy.context.object; crest.scale = (0.022, ry * 1.65, 0.022); bpy.ops.object.transform_apply(scale=True)
crest.data.materials.append(trim_m); parts.append(crest)
# a reflective ring round the shell above the rim
bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=1, depth=0.018, location=(cx, cy + 0.004, top - 0.05))
ring = bpy.context.object; ring.scale = (rx * 1.1, ry * 1.12, 1); bpy.ops.object.transform_apply(scale=True)
ring.data.materials.append(trim_m); parts.append(ring)
# the neck curtain's stiff back brim
bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=1, depth=0.012, location=(cx, cy + ry * 0.55, top - 0.095))
brim = bpy.context.object; brim.scale = (rx * 0.95, ry * 0.75, 1); brim.rotation_euler = (math.radians(-12), 0, 0); bpy.ops.object.transform_apply(scale=True, rotation=True)
brim.data.materials.append(shell_m); parts.append(brim)
# the visor, down over the eyes (the character faces -y here)
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=10, radius=1, location=(cx, cy + 0.01, top - 0.085))
vis = bpy.context.object; vis.scale = (rx * 1.12, ry * 1.16, 0.07); bpy.ops.object.transform_apply(scale=True)
bm = bmesh.new(); bm.from_mesh(vis.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y > -ry * 0.35 or v.co.z > 0.02], context='VERTS')
bm.to_mesh(vis.data); bm.free()
vis.data.materials.append(visor_m); parts.append(vis)
bpy.ops.object.select_all(action='DESELECT')
for p in parts: p.select_set(True)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join()
helmet = bpy.context.object; helmet.name = 'helmet'
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
vg = helmet.vertex_groups.new(name='Head'); vg.add(range(len(helmet.data.vertices)), 1.0, 'REPLACE')
helmet.parent = arm; mod = helmet.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
print('helmet verts', len(helmet.data.vertices))

# ---------------------------------------------------------------- the clips
def actions_named(n): return bpy.data.actions.get(n)
ad = arm.animation_data or arm.animation_data_create()
PB = arm.pose.bones
def upd(): bpy.context.view_layer.update()
def aim(pb, head, to):
    # turn a posed bone (armature space) so it points from head to `to`, keeping its twist as near as it was
    M = pb.matrix.copy(); y = M.col[1].xyz.normalized(); want = (to - head).normalized()
    R = y.rotation_difference(want).to_matrix().to_4x4()
    rot = R @ M.to_3x3().to_4x4(); rot.translation = head
    pb.matrix = rot; upd()
def two_bone(side, target, pole):
    ua, la = PB['Upper_Arm_' + side], PB['Lower_Arm_' + side]
    S = ua.head.copy(); a = ua.length; b = la.length
    d = target - S; L = min(d.length, a + b - 1e-3); n = d.normalized()
    x = (a * a - b * b + L * L) / (2 * L); h = math.sqrt(max(0.0, a * a - x * x))
    pv = pole - S; perp = (pv - n * pv.dot(n)).normalized()
    E = S + n * x + perp * h
    aim(ua, S, E); aim(la, la.head.copy(), S + n * L)
# where the hands go, in the chest's frame (so they ride the chest as he walks): taken from the rest pose, character
# facing -y. The branch at the right hip: the right (back) hand on the hose behind it, the left out front on the
# branch, both a little right of centre; elbows out and down
CH = PB['Chest']
def rest_chest(): return CH.bone.matrix_local
HAND_R, HAND_L = Vector((-0.10, -0.24, 1.04)), Vector((-0.02, -0.50, 1.11))
POLE_R, POLE_L = Vector((-0.55, 0.15, 0.85)), Vector((0.40, -0.20, 0.80))
inv = rest_chest().inverted()
LOC = {k: inv @ v for k, v in dict(hr=HAND_R, hl=HAND_L, pr=POLE_R, pl=POLE_L).items()}
def pose_arms(sway=Vector()):
    C = CH.matrix
    two_bone('R', C @ LOC['hr'] + sway * 0.6, C @ LOC['pr'])
    two_bone('L', C @ LOC['hl'] + sway, C @ LOC['pl'])
    # the hands round the branch: the left hand's palm down along it, the right gripping behind
    br = ((C @ LOC['hl']) - (C @ LOC['hr'])).normalized()
    aim(PB['hand_L'], PB['hand_L'].head.copy(), PB['hand_L'].head + br)
    aim(PB['hand_R'], PB['hand_R'].head.copy(), PB['hand_R'].head + br)
def lean(k):
    # braced on the branch: a little forward from the hips, the head up again
    for n, a in (('Spine', 0.07), ('Spine 1', 0.05), ('Chest', 0.03), ('Neck', -0.09)):
        pb = PB[n]; q = Quaternion(pb.bone.matrix_local.to_3x3().inverted() @ Vector((1, 0, 0)), a * k)   # (+x: the top tips forward, to -y)
        pb.rotation_quaternion = pb.rotation_quaternion @ q
    upd()
def sample(base, frames, posefn):
    out = []
    for f in frames:
        ad.action = base; scn.frame_set(f); upd()
        posefn(f)
        out.append({pb.name: (pb.location.copy(), pb.rotation_quaternion.copy(), pb.scale.copy()) for pb in PB})
    return out
def bake(name, frames, poses):
    act = bpy.data.actions.new(name); act.use_fake_user = True
    ad.action = act
    for f, P in zip(frames, poses):
        for pb in PB:
            l, r, s = P[pb.name]; pb.location, pb.rotation_quaternion, pb.scale = l, r, s
            pb.keyframe_insert('location', frame=f); pb.keyframe_insert('rotation_quaternion', frame=f); pb.keyframe_insert('scale', frame=f)
    return act
for pb in PB: pb.rotation_mode = 'QUATERNION'
idle, walk = bpy.data.actions['idle'], bpy.data.actions['walk']
# 'hose': 2 s, the branch moving a touch with his breathing and the jet's kick
F = list(range(1, 62, 6))
def hose_pose(f):
    t = (f - 1) / 60 * 2 * math.pi
    lean(1); pose_arms(Vector((0.012 * math.sin(t), 0.0, 0.015 * math.sin(2 * t))))
bake('hose', F, sample(idle, [1] * len(F), hose_pose))
# 'hose_walk': the walk's own frames, the arms kept on the branch
w0, w1 = int(walk.frame_range[0]), int(walk.frame_range[1])
WF = list(range(w0, w1 + 1))
bake('hose_walk', WF, sample(walk, WF, lambda f: (lean(0.5), pose_arms())))
ad.action = None
for pb in PB: pb.location, pb.rotation_quaternion, pb.scale = Vector(), Quaternion(), Vector((1, 1, 1))
print('actions', [a.name for a in bpy.data.actions])
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=True, export_animation_mode='ACTIONS',
                          export_force_sampling=True, export_optimize_animation_size=True, export_skins=True, export_yup=True)
print('wrote', OUT)
