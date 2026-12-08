# Cal's board clips on the Meshy rig (v1.1.4): skateboarding and surfing. Run with Blender's Python:
#   /path/to/blender-python tools/characters/board_meshy.py -- <clip> <source.glb> <out.glb> [--preview]
# clip / source (Meshy library clips on Cal's rig, from the anims dir):
#   board_ride   horse_jumps.glb   side-on on the deck, knees bent, arms loose; a slow sway (loop)
#   board_tuck   horse_jumps.glb   crouched low, hands forward (loop): pumping, a fast line, a big wave
#   board_push   horse_jumps.glb   the back foot off the deck pushing along the ground, then back on (loop)
#   board_ollie  horse_jumps.glb   crouch, pop, knees tucked up in the air, land soft (once; the game lifts the board
#                                  by the same tuck curve, BOARD_TUCK in boards.js)
#   board_paddle prone_reach.glb   lying on a surfboard, arms paddling in turn (loop)
#   board_bail   horse_jumps.glb   thrown off balance: arms windmilling, leaning back (once)
# Blender frame: -Y is where Cal faces, +X his left, +Z up. The board runs along X (regular stance: left foot
# forward, travelling to his left); the deck's top is at z = 0 and the clip's origin is the deck's centre.
import bpy, sys, math
from mathutils import Vector, Matrix
argv = [a for a in sys.argv[sys.argv.index('--') + 1:]] if '--' in sys.argv else sys.argv[-3:]
preview = '--preview' in argv
argv = [a for a in argv if a != '--preview']
which, src, out = argv[0], argv[1], argv[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene; VL = bpy.context.view_layer
arm = [o for o in sc.objects if o.type == 'ARMATURE'][0]
P = arm.pose.bones; MW = arm.matrix_world
ad = arm.animation_data; src_act = ad.action
# the base pose: a moment of the source clip (the horse stance held; lying prone)
base_t = {'board_paddle': 0.5}.get(which, 0.7)
sc.frame_set(int(round(base_t * sc.render.fps))); VL.update()
basis = {pb.name: pb.matrix_basis.copy() for pb in P}
ad.action = None
for pb in P: pb.matrix_basis = basis[pb.name]
VL.update()
W = lambda n: MW @ P[n].head
def set_world(pb, Mw): pb.matrix = MW.inverted() @ Mw; VL.update()
def rot_about(pb, c, q):
    Mw = MW @ pb.matrix
    set_world(pb, Matrix.Translation(c) @ q.to_matrix().to_4x4() @ Matrix.Translation(-c) @ Mw)
def turn(name, axis, deg, about=None):
    pb = P[name]; c = about if about is not None else (MW @ pb.matrix).translation.copy()
    rot_about(pb, c, Matrix.Rotation(math.radians(deg), 4, axis).to_quaternion())
def two_bone(up, lo, end, T, pole, keep_end=True):
    keep = (MW @ P[end].matrix).to_3x3().normalized()
    A, Bm, C = W(up), W(lo), W(end); a, b = (Bm - A).length, (C - Bm).length
    D = T - A; d = max(0.05, min(D.length, (a + b) * 0.999)); dirv = D.normalized()
    perp = (pole - A); perp = (perp - dirv * perp.dot(dirv)).normalized()
    cosA = max(-1, min(1, (a * a + d * d - b * b) / (2 * a * d))); sA = math.sqrt(1 - cosA * cosA)
    Bn = A + (dirv * cosA + perp * sA) * a
    rot_about(P[up], A, (Bm - A).rotation_difference(Bn - A))
    Bm, C = W(lo), W(end)
    rot_about(P[lo], Bm, (C - Bm).rotation_difference((A + dirv * d) - Bm))
    if keep_end:
        pb = P[end]; Mw = MW @ pb.matrix; loc = Mw.translation.copy()
        M = keep.to_4x4(); M.translation = loc
        set_world(pb, M @ Matrix.Diagonal(Mw.to_scale().to_4d()))
def hips_to(x, y, z):
    h = P['Hips']; Mw = MW @ h.matrix; Mw.translation = Vector((x, y, z)); set_world(h, Mw)
def foot_flat(side, yaw=0):
    # the foot level on the deck, toes pointing across the board (where he faces) turned by yaw degrees
    pb = P[side + 'Foot']; Mw = MW @ pb.matrix; loc = Mw.translation.copy()
    fwd = (Mw.to_3x3() @ Vector((0, 1, 0))); flat = Vector((fwd.x, fwd.y, 0)).normalized()
    want = Matrix.Rotation(math.radians(yaw), 3, 'Z') @ Vector((0, -1, 0))
    rot_about(pb, loc, flat.rotation_difference(want))
ANK = 0.085   # the ankle above the sole
FRONT, BACK = ('Left', 1), ('Right', -1)   # regular: left foot to the nose (+X)
rest = {pb.name: pb.matrix_basis.copy() for pb in P}
def reset():
    for pb in P: pb.matrix_basis = rest[pb.name]
    VL.update()
def legs_on(hip_z, sway=0.0, fx=0.27, bx=0.27, lift=(0, 0), back_foot=None):
    hips_to(sway * 0.5, 0.02, hip_z)
    for (s, k), lz in zip((FRONT, BACK), lift):
        T = back_foot if (s == 'Right' and back_foot is not None) else Vector((k * (fx if k > 0 else bx), 0.0, ANK + lz))
        two_bone(s + 'UpLeg', s + 'Leg', s + 'Foot', T, Vector((k * 0.45, -0.9, hip_z * 0.6)))
        foot_flat(s, 10 * k)
def lean(deg_fwd=0, deg_side=0, k=(0.4, 0.35, 0.25)):
    hip = W('Hips')
    for n, kk in zip(('Spine', 'Spine01', 'Spine02'), k):
        if deg_fwd: turn(n, 'X', -deg_fwd * kk)
        if deg_side: turn(n, 'Y', deg_side * kk)
def arms(lh, rh, pole_k=1.0):
    for s, k, T in (('Left', 1, lh), ('Right', -1, rh)):
        two_bone(s + 'Arm', s + 'ForeArm', s + 'Hand', Vector(T), Vector((k * 0.9 * pole_k, 0.5, 1.0)), False)
def head_level():
    for n in ('neck', 'Head'):
        if n not in P: continue
        pb = P[n]; Mw = MW @ pb.matrix; loc = Mw.translation.copy()
        up = (Mw.to_3x3() @ Vector((0, 1, 0))).normalized()
        d = up.rotation_difference(Vector((0, -0.12, 1)).normalized())
        set_world(pb, Matrix.Translation(loc) @ d.to_matrix().to_4x4() @ Matrix.Translation(-loc) @ Mw)
def look_ahead(deg):
    # the head turned to look down the board (to his left, +X)
    if 'Head' in P: turn('Head', 'Z', deg)
keys = []
fps = 24
if which == 'board_ride':
    N = 48
    for f in range(N):
        ph = 2 * math.pi * f / N; reset()
        legs_on(0.86 + 0.012 * math.sin(2 * ph), sway=0.03 * math.sin(ph))
        lean(8, 0); head_level(); look_ahead(55)
        arms((0.42 + 0.03 * math.sin(ph), -0.12, 0.98 + 0.02 * math.sin(ph + 1)), (-0.45 - 0.03 * math.sin(ph), -0.05, 0.95 + 0.02 * math.sin(ph)))
        keys.append({pb.name: pb.matrix_basis.copy() for pb in P})
elif which == 'board_tuck':
    N = 32
    for f in range(N):
        ph = 2 * math.pi * f / N; reset()
        legs_on(0.66 + 0.01 * math.sin(ph), sway=0.02 * math.sin(ph), fx=0.29, bx=0.27)
        lean(28, 0); head_level(); look_ahead(60)
        arms((0.30, -0.30, 0.78 + 0.015 * math.sin(ph)), (-0.22, -0.32, 0.70))
        keys.append({pb.name: pb.matrix_basis.copy() for pb in P})
elif which == 'board_push':
    # one push: the back foot steps down beside the deck by the front foot, sweeps back along the ground, lifts and
    # comes back to the deck. The front knee bends while it does (the hip drops to put the foot on the ground)
    N = 28
    for f in range(N):
        t = f / N; reset()
        down = math.sin(math.pi * min(1, t / 0.75)) if t < 0.75 else 0   # on the ground for the middle of the cycle
        gx = 0.10 - 0.75 * min(1, max(0, (t - 0.08) / 0.62))            # along the travel (+X ahead): forward to back
        if t >= 0.75: gx = -0.65 + (0.65 - 0.27) * ((t - 0.75) / 0.25) * 0   # (off the ground, back to the deck below)
        hip_z = 0.88 - 0.14 * down
        foot = Vector((gx if t < 0.75 else -0.27 - 0.3 * (1 - (t - 0.75) / 0.25), -0.20 * down - 0.02, ANK + (-0.11) * down + (0.10 * math.sin(math.pi * (t - 0.75) / 0.25) if t >= 0.75 else 0)))
        if t >= 0.75: foot.x = -0.65 * (1 - (t - 0.75) / 0.25) - 0.27 * ((t - 0.75) / 0.25)
        legs_on(hip_z, fx=0.22, back_foot=foot)
        # the body turns to face the way he's going while pushing (hips and shoulders open to +X)
        lean(14 * down + 6, 0); turn('Spine01', 'Z', 18 * down); turn('Spine02', 'Z', 14 * down)
        head_level(); look_ahead(55 - 30 * down)
        arms((0.40, -0.10 - 0.1 * down, 0.98), (-0.30 + 0.25 * down, -0.25, 0.92 - 0.05 * down))
        keys.append({pb.name: pb.matrix_basis.copy() for pb in P})
elif which == 'board_ollie':
    # 0-0.25 crouch, 0.25-0.35 pop, 0.35-0.75 tucked in the air, 0.75-1 land and absorb (0.8 s)
    N = 20
    for f in range(N + 1):
        t = f / N; reset()
        crouch = math.sin(math.pi * min(1, t / 0.3)) if t < 0.3 else 0
        land = math.sin(math.pi * (t - 0.75) / 0.25) if t > 0.75 else 0
        tuck = math.sin(math.pi * (t - 0.3) / 0.45) if 0.3 < t < 0.75 else 0
        hip_z = 0.86 - 0.22 * crouch - 0.18 * land + 0.06 * tuck
        lift = (0.30 * tuck, 0.24 * tuck)
        legs_on(hip_z, lift=lift)
        lean(10 + 18 * crouch + 10 * tuck + 14 * land, 0); head_level(); look_ahead(55)
        arms((0.45, -0.1, 0.95 + 0.25 * tuck), (-0.48, -0.05, 0.92 + 0.3 * tuck))
        keys.append({pb.name: pb.matrix_basis.copy() for pb in P})
elif which == 'board_bail':
    N = 18
    for f in range(N + 1):
        t = f / N; reset()
        legs_on(0.86 - 0.1 * t, sway=-0.12 * t, lift=(0.05 * t, 0))
        lean(-18 * t, 12 * math.sin(math.pi * t)); head_level()
        a = 2 * math.pi * t * 1.5
        arms((0.5 + 0.2 * math.cos(a), -0.2 + 0.3 * math.sin(a), 1.2 + 0.25 * math.sin(a)), (-0.5 - 0.2 * math.cos(a + 1), -0.2 + 0.3 * math.sin(a + 1), 1.2 + 0.25 * math.sin(a + 1)))
        keys.append({pb.name: pb.matrix_basis.copy() for pb in P})
elif which == 'board_paddle':
    # lying on the board along -Y (head to the nose), chest raised a little; each arm in turn reaches ahead, pulls
    # down through the water beside the board and back to the hip, then comes out and over
    N = 36
    h0 = W('Hips'); sh = (W('LeftArm') + W('RightArm')) / 2
    for f in range(N):
        ph = 2 * math.pi * f / N; reset()
        for s, k, o in (('Left', 1, 0), ('Right', -1, math.pi)):
            p = ph + o
            # the hand's path in the shoulder's frame: a loop, under the deck (z < 0) on the pull
            y = -0.45 * math.cos(p)            # ahead (-Y) to back by the hip
            z = 0.12 * math.sin(p) - 0.12       # under the water on the pull (sin < 0 half), over on the return
            x = k * (0.30 + 0.06 * math.sin(p))
            sp = W(s + 'Arm')
            arms_T = Vector((sp.x + x * 0.6, sp.y + y - 0.15, max(-0.28, z)))
            two_bone(s + 'Arm', s + 'ForeArm', s + 'Hand', arms_T, Vector((k * 1.0, 0.3, 0.6)), False)
        if 'Head' in P: turn('Head', 'X', 4 * math.sin(2 * ph))
        keys.append({pb.name: pb.matrix_basis.copy() for pb in P})
else:
    raise SystemExit('unknown clip ' + which)
loop = which in ('board_ride', 'board_tuck', 'board_push', 'board_paddle')
act = bpy.data.actions.new(which); ad.action = act
for f, vals in enumerate(keys + ([keys[0]] if loop else [])):
    for name, M in vals.items():
        pb = P[name]; pb.matrix_basis = M
        pb.keyframe_insert('location', frame=f + 1); pb.keyframe_insert('rotation_quaternion', frame=f + 1)
for a in list(bpy.data.actions):
    if a != act: bpy.data.actions.remove(a)
sc.frame_start, sc.frame_end = 1, len(keys) + (1 if loop else 0)
sc.render.fps = fps
for o in [o for o in sc.objects if o.type == 'EMPTY']: bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_force_sampling=True, export_frame_range=True)
print('frames', len(keys), 'hips', [round(x, 3) for x in W('Hips')])
if preview:
    cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.78, 0.82, 1)
    ld = bpy.data.lights.new('k', 'SUN'); ld.energy = 3; l = bpy.data.objects.new('k', ld); sc.collection.objects.link(l); l.rotation_euler = (0.7, 0.2, 0.5)
    L = 1.9 if which == 'board_paddle' else 0.8
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -0.04)); deck = bpy.context.object
    deck.scale = ((0.22, L / 2, 0.03) if which == 'board_paddle' else (0.8, 0.21, 0.03)) if False else ((0.55, 2.0, 0.06) if which == 'board_paddle' else (0.82, 0.21, 0.03))
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 10; sc.render.resolution_x = 360; sc.render.resolution_y = 360
    n = len(keys)
    for i, f in enumerate((1, 1 + n // 4, 1 + n // 2, 1 + 3 * n // 4)):
        sc.frame_set(f)
        for j, (loc, rot) in enumerate((((0.3, -3.2, 0.75 if which != 'board_paddle' else 0.9), (math.radians(82 if which != 'board_paddle' else 75), 0, 0)), ((3.2, -0.3, 0.75 if which != 'board_paddle' else 0.9), (math.radians(82 if which != 'board_paddle' else 75), 0, math.radians(90))))):
            cam.location = loc; cam.rotation_euler = rot; cd.lens = 60
            sc.render.filepath = out.replace('.glb', f'_{i}{j}.png'); bpy.ops.render.render(write_still=True)
