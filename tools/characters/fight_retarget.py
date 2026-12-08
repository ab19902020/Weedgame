# (v1.2.9) Cal's fighting clips (Meshy rig: punches, kicks, dodges, being hit; cal.glb) retargeted on to the street
# people's rig (the casual man's 75 bones: casual, woman, sophia, officer, officer2, firefighter), so anyone who fights
# back fights as he does. The clips go out on their own, the rig's bones and the animations and no mesh
# (www/characters/fight_rig.glb); riggedPeople.js adds them to each street role's clips when it loads.
#
# Each bone takes the source bone's rotation away from its rest, in world space. The arms and legs first have their
# rest lined up (Cal stands in a T, the street rig in an A), the spine and head don't need it. The hips' movement
# is scaled to the shorter legs. Fingers curl into fists. Prints each clip's length and when its blow lands (the
# striking hand or foot furthest out ahead), for brawl.js.
#   python tools/characters/fight_retarget.py -- www/characters/cal.glb www/characters/casual.glb www/characters/fight_rig.glb
#
# (v1.3.7) With 'chase' after the three paths, his running and parkour clips instead (a sprint, vaults, a running
# jump, a jump to a wall and the climb up it, a landing roll, a slide, a fall and getting up), hands open, for the
# police on foot (wanted.js, parkour.js chasers): www/characters/chase_rig.glb.
#   python tools/characters/fight_retarget.py -- www/characters/cal.glb www/characters/casual.glb www/characters/chase_rig.glb chase
import bpy, sys, math, json
from mathutils import Vector, Matrix, Quaternion
ARGS = sys.argv[sys.argv.index('--') + 1:]
CAL, TGT, OUT = ARGS[:3]
CHASE = len(ARGS) > 3 and ARGS[3] == 'chase'
CLIPS = {   # Cal's clip -> its name on the street rig (their own 'guard' and 'punch' stay)
    'guard': 'bx_guard', 'bx_jab': 'bx_jab', 'bx_cross': 'bx_cross', 'bx_lhook': 'bx_lhook', 'bx_lupper': 'bx_lupper',
    'bx_rupper': 'bx_rupper', 'bx_shorthook': 'bx_shorthook', 'bx_feint': 'bx_feint', 'bx_elbow': 'bx_elbow',
    'kick_round': 'kick_round', 'kick_straight': 'kick_straight', 'kick_stepin': 'kick_stepin', 'kick_high': 'kick_high',
    'dodge_a': 'dodge_a', 'dodge_b': 'dodge_b', 'dodge_c': 'dodge_c',
    'react_face': 'react_face', 'react_face1': 'react_face1', 'react_gut': 'react_gut', 'react_hit': 'react_hit',
}
if CHASE:
    CLIPS = {'sprint': 'sprint', 'vault': 'vault', 'vault_roll': 'vault_roll', 'jump_run': 'jump_run', 'jump_grab': 'jump_grab',
             'climb_wall': 'climb_wall', 'land_roll': 'land_roll', 'slide': 'slide', 'run_upstairs': 'hop',
             'falling_down': 'falling_down', 'knock_down': 'knock_down', 'stand_up1': 'stand_up1', 'tased': 'tased_c', 'ladder': 'ladder',
             'climb_up': 'climb_up', 'jump_down': 'jump_down',   # (v1.3.8: from the tracksuit man, tripo_to_cal.py)
             'hurdle_quick': 'hurdle_quick', 'climb_down': 'climb_down', 'drop_wall': 'drop_wall', 'ladder_on': 'ladder_on'}   # (v1.3.8: the owner's Meshy upload)
STRIKE = {'bx_jab': 'hand_L', 'bx_cross': 'hand_R', 'bx_lhook': 'hand_L', 'bx_lupper': 'hand_L', 'bx_rupper': 'hand_R',
          'bx_shorthook': 'hand_R', 'bx_feint': 'hand_L', 'bx_elbow': 'Lower_Arm_R', 'kick_round': 'Foot_R',
          'kick_straight': 'Foot_R', 'kick_stepin': 'Foot_R', 'kick_high': 'Foot_R'}
MAP = [  # (source, target, line up the rest direction)
    ('Hips', 'Hips', False), ('Spine', 'Spine', False), ('Spine01', 'Spine 1', False), ('Spine02', 'Chest', False),
    ('Neck', 'Neck', False), ('Head', 'Head', False),
    ('L_Clavicle', 'Shoulder_L', False), ('L_Upperarm', 'Upper_Arm_L', True), ('L_Forearm', 'Lower_Arm_L', True), ('L_Hand', 'hand_L', True),
    ('R_Clavicle', 'Shoulder_R', False), ('R_Upperarm', 'Upper_Arm_R', True), ('R_Forearm', 'Lower_Arm_R', True), ('R_Hand', 'hand_R', True),
    ('LeftUpLeg', 'Upper_Leg_L', True), ('LeftLeg', 'Lower_Leg_L', True), ('LeftFoot', 'Foot_L', True), ('LeftToeBase', 'Toes_L', True),
    ('RightUpLeg', 'Upper_Leg_R', True), ('RightLeg', 'Lower_Leg_R', True), ('RightFoot', 'Foot_R', True), ('RightToeBase', 'Toes_R', True),
]
bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
def upd(): bpy.context.view_layer.update()
bpy.ops.import_scene.gltf(filepath=CAL)
S = [o for o in scn.objects if o.type == 'ARMATURE'][0]; S.name = 'CalRig'
for a in list(bpy.data.actions): a.name = 'cal:' + a.name
for o in [o for o in scn.objects if o.type == 'MESH']: bpy.data.objects.remove(o)
before = set(bpy.data.actions)
bpy.ops.import_scene.gltf(filepath=TGT)
T = [o for o in scn.objects if o.type == 'ARMATURE' and o is not S][0]
for o in [o for o in scn.objects if o.type == 'MESH']: bpy.data.objects.remove(o)
for a in list(bpy.data.actions):
    if a not in before: bpy.data.actions.remove(a)   # (the street rig's own clips stay in its own file)
T.animation_data_create(); S.animation_data_create()
for pb in T.pose.bones: pb.rotation_mode = 'QUATERNION'
def rot(M): return M.to_3x3().normalized().to_quaternion()
def ydir(M): return M.to_3x3().normalized().col[1].normalized()
SB, TB, TP, SP = S.data.bones, T.data.bones, T.pose.bones, S.pose.bones
rest = {}
for s, t, line in MAP:
    sr, tr = S.matrix_world @ SB[s].matrix_local, T.matrix_world @ TB[t].matrix_local
    C = ydir(tr).rotation_difference(ydir(sr)) if line else Quaternion()
    rest[t] = (rot(sr), C @ rot(tr))
hipS0, hipT0 = (S.matrix_world @ SB['Hips'].head_local), (T.matrix_world @ TB['Hips'].head_local)
ratio = hipT0.z / hipS0.z
# the fist: each finger joint curled, the way that brings its tip down from the rest pose (the palm's side)
FINGERS = [b.name for b in TB if any(b.name.startswith(k) for k in ('Index', 'Middle', 'Ring', 'Pinky'))]
curl = {}
for n in FINGERS:
    pb = TP[n]; base = (T.matrix_world @ pb.bone.tail_local).z
    best = None
    for sgn in (1, -1):
        pb.rotation_quaternion = Quaternion((1, 0, 0), sgn * 0.6); upd()
        z = (T.matrix_world @ pb.tail).z
        if best is None or z < best[1]: best = (sgn, z)
    pb.rotation_quaternion = Quaternion(); upd()
    k = 1.25 if n.endswith(('_L', '_R')) and not any(c.isdigit() for c in n) else 1.35
    curl[n] = Quaternion((1, 0, 0), best[0] * k)
def retarget_frame(f):
    scn.frame_set(int(f), subframe=f - int(f)); upd()
    for s, t, line in MAP:
        Rs0, Rt0 = rest[t]
        Ws = rot(S.matrix_world @ SP[s].matrix)
        Wt = (Ws @ Rs0.inverted()) @ Rt0
        if t == 'Hips':
            hs = S.matrix_world @ SP['Hips'].head
            head = hipT0 + (hs - hipS0) * ratio
        else:
            head = T.matrix_world @ TP[t].head
        M = Matrix.Translation(head) @ Wt.to_matrix().to_4x4()
        TP[t].matrix = T.matrix_world.inverted() @ M; upd()
    if not CHASE:
        for n, q in curl.items(): TP[n].rotation_quaternion = q
    upd()
    return {pb.name: (pb.location.copy(), pb.rotation_quaternion.copy()) for pb in TP if pb.name in curl or any(pb.name == m[1] for m in MAP)}
info = {}
FPS = scn.render.fps / scn.render.fps_base
for src, dst in CLIPS.items():
    act = bpy.data.actions.get('cal:' + src)
    if not act: print('missing', src); continue
    S.animation_data.action = act
    f0, f1 = act.frame_range
    frames = [f0 + i for i in range(int(math.floor(f1 - f0)) + 1)]
    if frames[-1] < f1 - 1e-3: frames.append(f1)
    poses, reach = [], []
    for f in frames:
        P = retarget_frame(f); poses.append(P)
        if dst in STRIKE:   # how far the striking hand or foot is out ahead of the hips (the rig faces -y)
            b = TP[STRIKE[dst]]; reach.append(-(T.matrix_world @ b.tail).y + (T.matrix_world @ TP['Hips'].head).y)
    out = bpy.data.actions.new(dst); out.use_fake_user = True
    T.animation_data.action = out
    for f, P in zip(frames, poses):
        for n, (l, r) in P.items():
            TP[n].location, TP[n].rotation_quaternion = l, r
            TP[n].keyframe_insert('location', frame=f - f0 + 1); TP[n].keyframe_insert('rotation_quaternion', frame=f - f0 + 1)
    T.animation_data.action = None
    dur = (frames[-1] - frames[0]) / FPS
    hit = (frames[reach.index(max(reach))] - frames[0]) / FPS if reach else None
    info[dst] = {'dur': round(dur, 3), 'hit': round(hit, 3) if hit is not None else None, 'reach': round(max(reach), 2) if reach else None}
    print(dst, info[dst])
S.animation_data.action = None
for pb in TP: pb.location, pb.rotation_quaternion = Vector(), Quaternion()
bpy.data.objects.remove(S)
for a in [a for a in bpy.data.actions if a.name.startswith('cal:')]: bpy.data.actions.remove(a)
bpy.ops.object.select_all(action='DESELECT'); T.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS',
                          export_force_sampling=True, export_optimize_animation_size=True, export_yup=True)
print('INFO', json.dumps(info), 'hips ratio', round(ratio, 3))
