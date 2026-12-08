# Cal's riding clips on the Meshy rig: 'ride' (motorbike / moped: hands on the bars, feet on the pegs, leaning in) and
# 'ride_cycle' (a push bike: one turn of the cranks, 24 frames, feet on the pedals). Built from the sit clip's pose,
# the spine leant forward, the limbs put by IK and baked into keys. Clip origin = the bike's origin on the ground;
# Blender frame: -Y ahead, +Z up, +X the rider's left. Bike-local (x ahead, y up, z side) -> (side, -x, y).
#   /path/to/blender-python tools/characters/ride_meshy.py -- ride|ride_cycle <sit.glb> <out.glb>
# (sit.glb: Meshy's Chair_Sit_Idle on Cal's rig; the output goes in prepare-meshy-hero.mjs's anims dir as ride.glb /
# ride_cycle.glb. Add --preview before the -- for a render of the pose.)
import bpy, sys, math, mathutils
from mathutils import Vector, Matrix
which, src, out = sys.argv[-3], sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene; VL = bpy.context.view_layer
arm = [o for o in sc.objects if o.type == 'ARMATURE'][0]
P = arm.pose.bones; MW = arm.matrix_world
ad = arm.animation_data; sit = ad.action
sc.frame_set(int(sit.frame_range[0])); VL.update()
for pb in P: pb.matrix_basis = pb.matrix_basis.copy()
basis = {pb.name: pb.matrix_basis.copy() for pb in P}
ad.action = None
for pb in P: pb.matrix_basis = basis[pb.name]
VL.update()
B = lambda x, y, z=0: Vector((z, -x, y))
if which == 'ride':
    hip, lean, hands, feet, knee_out = B(-0.19, 0.90), 42, (0.36, 1.02, 0.28), [(-0.02, 0.40, 0.21)], 0.30
else:
    hip, lean, hands, feet, knee_out = B(-0.20, 0.95), 48, (0.32, 1.02, 0.27), None, 0.16
# 1. hips to the seat
def set_world(pb, Mw): pb.matrix = MW.inverted() @ Mw; VL.update()
h = P['Hips']; Mw = MW @ h.matrix; Mw.translation = hip; set_world(h, Mw)
# 2. lean forward (about the rider's side axis), the head kept looking up the road
def tilt(name, deg):
    pb = P[name]; Mw = MW @ pb.matrix; c = (MW @ pb.head) if False else Mw.translation.copy()
    R = Matrix.Translation(c) @ Matrix.Rotation(math.radians(deg), 4, 'X') @ Matrix.Translation(-c)
    set_world(pb, R @ Mw)
def upright(name):
    pb = P[name]; Mw = MW @ pb.matrix; loc = Mw.translation.copy()
    q = Mw.to_quaternion(); # level the head: rotate so its up axis returns to world up blended
    up = (Mw.to_3x3() @ Vector((0, 1, 0))).normalized()
    d = up.rotation_difference(Vector((0, 0.15, 1)).normalized())
    M = Matrix.Translation(loc) @ d.to_matrix().to_4x4() @ Matrix.Translation(-loc)
    set_world(pb, M @ Mw)
# the sit pose's own lean measured (hips to neck), then the spine bent on to the lean wanted
v = (MW @ P['neck'].head) - (MW @ P['Hips'].head); cur = math.degrees(math.atan2(-v.y, v.z)); d = lean - cur
for n, k in (('Spine02', 0.45), ('Spine01', 0.3), ('Spine', 0.25)): tilt(n, d * k)
upright('neck'); upright('Head')
# 3. two-bone IK, solved here (the imported bones' tails don't sit on their children, so Blender's own IK misses):
# hands to the bars, feet to the pegs / pedals, elbows and knees bent towards their poles; the hand and foot keep
# their world orientation
W = lambda n: MW @ P[n].head
def rot_about(pb, c, q):
    Mw = MW @ pb.matrix
    set_world(pb, Matrix.Translation(c) @ q.to_matrix().to_4x4() @ Matrix.Translation(-c) @ Mw)
def two_bone(up, lo, end, T, pole, straight=False):
    keep = (MW @ P[end].matrix).to_3x3().normalized()
    A, Bm, C = W(up), W(lo), W(end); a, b = (Bm - A).length, (C - Bm).length
    D = T - A; d = min(D.length, (a + b) * 0.999); dirv = D.normalized()
    perp = (pole - A); perp = (perp - dirv * perp.dot(dirv)).normalized()
    cosA = max(-1, min(1, (a * a + d * d - b * b) / (2 * a * d))); sA = math.sqrt(1 - cosA * cosA)
    Bn = A + (dirv * cosA + perp * sA) * a
    rot_about(P[up], A, (Bm - A).rotation_difference(Bn - A))
    Bm, C = W(lo), W(end)
    rot_about(P[lo], Bm, (C - Bm).rotation_difference((A + dirv * d) - Bm))
    if straight: keep = (MW @ P[lo].matrix).to_3x3().normalized()   # (a straight wrist: the hand on in line with the forearm, gripping)
    pb = P[end]; Mw = MW @ pb.matrix; loc = Mw.translation.copy()
    M = keep.to_4x4(); M.translation = loc
    sc3 = Mw.to_scale(); set_world(pb, M @ Matrix.Diagonal(sc3.to_4d()))
side = {'Left': 1, 'Right': -1}
hx, hy, hz = hands
def pose_frame(ph=None):
    for s, k in side.items():
        if feet: fx, fy, fz = feet[0]; F = B(fx, fy, k * fz)
        else:
            p = ph + (0 if k > 0 else math.pi)
            # crank centre (-0.055, 0.33), 0.16 m arms; the ankle 7 cm above the pedal, toes over it
            F = B(-0.055 + 0.16 * math.cos(p) - 0.03, 0.33 + 0.16 * math.sin(p) + 0.07, k * 0.13)
        two_bone(s + 'UpLeg', s + 'Leg', s + 'Foot', F, B(0.9, 0.7, k * knee_out))
        two_bone(s + 'Arm', s + 'ForeArm', s + 'Hand', B(hx, hy, k * hz), B(-0.1, 0.85, k * 0.6), True)
rest = {pb.name: pb.matrix_basis.copy() for pb in P}
frames = 24 if which == 'ride_cycle' else 2
keys = []
for f in range(frames):
    for pb in P: pb.matrix_basis = rest[pb.name]
    VL.update()
    pose_frame(2 * math.pi * f / frames)
    keys.append({pb.name: pb.matrix_basis.copy() for pb in P})
act = bpy.data.actions.new(which); ad.action = act
for f, vals in enumerate(keys + ([keys[0]] if frames > 2 else [])):
    for name, M in vals.items():
        pb = P[name]; pb.matrix_basis = M
        pb.keyframe_insert('location', frame=f + 1); pb.keyframe_insert('rotation_quaternion', frame=f + 1)
for a in list(bpy.data.actions):
    if a != act: bpy.data.actions.remove(a)
sc.frame_start, sc.frame_end = 1, len(keys) + (1 if frames > 2 else 0)
sc.render.fps = 24
for o in [o for o in sc.objects if o.type == 'EMPTY']: bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_force_sampling=True, export_frame_range=True)
# preview render (three-quarter from the side) with simple stand-ins for the bars, pedals and pegs
if '--preview' in sys.argv:
    sc.frame_set(1)
    cd = bpy.data.cameras.new('c'); cd.lens = 40; cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
    cam.location = (2.6, 0.0, 0.75); cam.rotation_euler = (math.radians(88), 0, math.radians(90)); cd.lens = 35
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.78, 0.82, 1)
    ld = bpy.data.lights.new('k', 'SUN'); ld.energy = 3; l = bpy.data.objects.new('k', ld); sc.collection.objects.link(l); l.rotation_euler = (0.7, 0.2, 0.5)
    for x, y in ((hands[0], hands[1]), (-0.19, 0.84 if which != 'ride' else 0.82), (-0.055, 0.33)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.04, location=B(x, y, 0.35))
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.render.resolution_x = 360; sc.render.resolution_y = 360
    for f in ((1, 7, 13, 19) if which == 'ride_cycle' else (1,)):
        sc.frame_set(f); sc.render.filepath = out.replace('.glb', f'_{f}.png'); bpy.ops.render.render(write_still=True)
