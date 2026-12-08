# (v1.3.8) Clips from other rigs on to Cal's: the Tripo-rigged models in source-assets (the man in the tracksuit's climb, jump down, flip and
# jump) retargeted on to Cal's Meshy rig in Blender 5.2, the same way fight_retarget.py carries his clips on to the
# street rig: each bone takes the source bone's rotation away from its rest, in world space, the arms and legs with
# their rest directions lined up first, the hips' movement scaled to his height. Out: his armature and the clips, no
# mesh, one action a clip; tools/characters/add-meshy-clip.mjs then puts each on to cal.glb (out.glb#name) and takes
# its root motion out as a path for parkour.js.
#   blender -b --python tools/characters/tripo_to_cal.py -- source-assets/supplied/characters/man_in_tracksuit_3d_model1.glb \
#     www/characters/cal.glb out.glb climb:climb_up jump_down:jump_down flip:flip_front jump:hop_up
import bpy, sys, math, re
from mathutils import Vector, Matrix, Quaternion
ARGS = sys.argv[sys.argv.index('--') + 1:]
SRC, CAL, OUT = ARGS[:3]
CLIPS = dict(a.split(':') for a in ARGS[3:])
TRIPO = [  # (Tripo bone, Cal's bone, line up the rest direction)
    ('Hip', 'Hips', False), ('Waist', 'Spine', False), ('Spine01', 'Spine01', False), ('Spine02', 'Spine02', False),
    ('NeckTwist01', 'Neck', False), ('Head', 'Head', False),
    ('L_Clavicle', 'L_Clavicle', False), ('L_Upperarm', 'L_Upperarm', True), ('L_Forearm', 'L_Forearm', True), ('L_Hand', 'L_Hand', True),
    ('R_Clavicle', 'R_Clavicle', False), ('R_Upperarm', 'R_Upperarm', True), ('R_Forearm', 'R_Forearm', True), ('R_Hand', 'R_Hand', True),
    ('L_Thigh', 'LeftUpLeg', True), ('L_Calf', 'LeftLeg', True), ('L_Foot', 'LeftFoot', True), ('L_ToeBase', 'LeftToeBase', True),
    ('R_Thigh', 'RightUpLeg', True), ('R_Calf', 'RightLeg', True), ('R_Foot', 'RightFoot', True), ('R_ToeBase', 'RightToeBase', True),
]
# (v1.3.8) Meshy's exports of Cal with Mixamo's bone names (the owner's upload of 5 Dec 2026, 20 clips from Meshy's
# library: source-assets/supplied/characters/meshy-anims/crimson_wings_20261205_animate.glb)
MIXAMO = [('mixamorig:' + s, t, line) for s, t, line in [
    ('Hips', 'Hips', False), ('Spine', 'Spine', False), ('Spine1', 'Spine01', False), ('Spine2', 'Spine02', False),
    ('Neck', 'Neck', False), ('Head', 'Head', False),
    ('LeftShoulder', 'L_Clavicle', False), ('LeftArm', 'L_Upperarm', True), ('LeftForeArm', 'L_Forearm', True), ('LeftHand', 'L_Hand', True),
    ('RightShoulder', 'R_Clavicle', False), ('RightArm', 'R_Upperarm', True), ('RightForeArm', 'R_Forearm', True), ('RightHand', 'R_Hand', True),
    ('LeftUpLeg', 'LeftUpLeg', True), ('LeftLeg', 'LeftLeg', True), ('LeftFoot', 'LeftFoot', True), ('LeftToeBase', 'LeftToeBase', True),
    ('RightUpLeg', 'RightUpLeg', True), ('RightLeg', 'RightLeg', True), ('RightFoot', 'RightFoot', True), ('RightToeBase', 'RightToeBase', True)]]
bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
def upd(): bpy.context.view_layer.update()
bpy.ops.import_scene.gltf(filepath=SRC)
S = [o for o in scn.objects if o.type == 'ARMATURE'][0]; S.name = 'SrcRig'
for a in list(bpy.data.actions): a.name = 'src:' + re.sub(r'\.\d{3}$', '', a.name.split('|')[-1])
for o in [o for o in scn.objects if o.type == 'MESH']: bpy.data.objects.remove(o)
before = set(bpy.data.actions)
bpy.ops.import_scene.gltf(filepath=CAL)
T = [o for o in scn.objects if o.type == 'ARMATURE' and o is not S][0]
for o in [o for o in scn.objects if o.type == 'MESH']: bpy.data.objects.remove(o)
for a in list(bpy.data.actions):
    if a not in before: bpy.data.actions.remove(a)
T.animation_data_create(); S.animation_data_create()
for pb in T.pose.bones: pb.rotation_mode = 'QUATERNION'
def rot(M): return M.to_3x3().normalized().to_quaternion()
def ydir(M): return M.to_3x3().normalized().col[1].normalized()
SB, TB, TP, SP = S.data.bones, T.data.bones, T.pose.bones, S.pose.bones
MAP = MIXAMO if 'mixamorig:Hips' in SB else TRIPO
HIP, TOE = MAP[0][0], MAP[17][0]
# (which way each faces at rest: the toes ahead of the hips)
for R, b, t in ((S, HIP, TOE), (T, 'Hips', 'LeftToeBase')):
    d = (R.matrix_world @ R.data.bones[t].head_local) - (R.matrix_world @ R.data.bones[b].head_local); print('faces', R.name, [round(x, 2) for x in d])
rest = {}
for s, t, line in MAP:
    sr, tr = S.matrix_world @ SB[s].matrix_local, T.matrix_world @ TB[t].matrix_local
    C = ydir(tr).rotation_difference(ydir(sr)) if line else Quaternion()
    rest[t] = (rot(sr), C @ rot(tr))
foot = lambda R, n: (R.matrix_world @ R.data.bones[n].head_local)
hipS0, hipT0 = foot(S, HIP), foot(T, 'Hips')
groundS, groundT = foot(S, TOE).z, foot(T, 'LeftToeBase').z
ratio = (hipT0.z - groundT) / (hipS0.z - groundS)
print('hips', [round(x, 3) for x in hipS0], [round(x, 3) for x in hipT0], 'ratio', round(ratio, 3))
def retarget_frame(f):
    scn.frame_set(int(f), subframe=f - int(f)); upd()
    for s, t, line in MAP:
        Rs0, Rt0 = rest[t]
        Wt = (rot(S.matrix_world @ SP[s].matrix) @ Rs0.inverted()) @ Rt0
        head = hipT0 + ((S.matrix_world @ SP[HIP].head) - hipS0) * ratio if t == 'Hips' else T.matrix_world @ TP[t].head
        TP[t].matrix = T.matrix_world.inverted() @ (Matrix.Translation(head) @ Wt.to_matrix().to_4x4()); upd()
    return {m[1]: (TP[m[1]].location.copy(), TP[m[1]].rotation_quaternion.copy()) for m in MAP}
for src, dst in CLIPS.items():
    act = bpy.data.actions.get('src:' + src)
    if not act: print('missing', src, [a.name for a in bpy.data.actions]); continue
    S.animation_data.action = act
    if hasattr(S.animation_data, 'action_slot') and act.slots: S.animation_data.action_slot = act.slots[0]
    f0, f1 = act.frame_range
    frames = [f0 + i for i in range(int(math.floor(f1 - f0)) + 1)]
    if frames[-1] < f1 - 1e-3: frames.append(f1)
    poses = [retarget_frame(f) for f in frames]
    out = bpy.data.actions.new(dst); out.use_fake_user = True
    T.animation_data.action = out
    for f, P in zip(frames, poses):
        for n, (l, r) in P.items():
            TP[n].location, TP[n].rotation_quaternion = l, r
            TP[n].keyframe_insert('location', frame=f - f0 + 1); TP[n].keyframe_insert('rotation_quaternion', frame=f - f0 + 1)
    T.animation_data.action = None
    print(dst, 'frames', len(frames))
S.animation_data.action = None
for pb in TP: pb.location, pb.rotation_quaternion = Vector(), Quaternion()
bpy.data.objects.remove(S)
for a in [a for a in bpy.data.actions if a.name.startswith('src:')]: bpy.data.actions.remove(a)
bpy.ops.object.select_all(action='DESELECT'); T.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS',
                          export_force_sampling=True, export_optimize_animation_size=False, export_yup=True)
