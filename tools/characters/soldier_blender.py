# (v1.5.3) The owner's Meshy soldier (Meshy_AI_T_Pose_Soldier_20261206_animate.glb, rigged by Meshy with Mixamo's bone
# names, a walk and a run) made into the Shipment mini-game's players (shipment.js): cut to a phone's budget, given the
# carbine (www/weapons/assault_rifle_01.glb) in his right hand, and a set of clips with the rifle held:
#   idle, walk, run, crouch, crouch_walk      his own walk and run, and Cal's stand, sprint and crouches (cal.glb)
#   sprint                                    retargeted the way tripo_to_cal.py does it, with the arms then put on
#                                             the rifle by a two-bone IK solved every frame: butt in the shoulder,
#                                             right hand on the grip, left on the handguard (aimed level; low ready on
#                                             the run and the sprint)
#   hit, death, death_back                    Cal's, as they are (the rifle goes down with him)
# The hips' travel across the ground is taken out (the game moves them).
#   blender -b --python tools/characters/soldier_blender.py -- <soldier.glb> www/characters/cal.glb www/weapons/assault_rifle_01.glb <out.glb>
import bpy, bmesh, sys, math, re
from mathutils import Vector, Matrix, Quaternion
SRC, CAL, GUN, OUT = sys.argv[sys.argv.index('--') + 1:][:4]
TRIS = 7000
GUNK = dict(scale=1.35, grip=(0, -0.068, 0.056), fore=(0, -0.026, 0.205), butt=(0, -0.004, -0.176))   # (weaponsData.js carbine)
# Cal's bone -> the soldier's, and whether the limb's rest direction is lined up first
MAP = [(c, 'mixamorig:' + m, line) for c, m, line in [
    ('Hips', 'Hips', False), ('Spine', 'Spine', False), ('Spine01', 'Spine1', False), ('Spine02', 'Spine2', False),
    ('Neck', 'Neck', False), ('Head', 'Head', False),
    ('L_Clavicle', 'LeftShoulder', False), ('L_Upperarm', 'LeftArm', True), ('L_Forearm', 'LeftForeArm', True), ('L_Hand', 'LeftHand', True),
    ('R_Clavicle', 'RightShoulder', False), ('R_Upperarm', 'RightArm', True), ('R_Forearm', 'RightForeArm', True), ('R_Hand', 'RightHand', True),
    ('LeftUpLeg', 'LeftUpLeg', True), ('LeftLeg', 'LeftLeg', True), ('LeftFoot', 'LeftFoot', True), ('LeftToeBase', 'LeftToeBase', True),
    ('RightUpLeg', 'RightUpLeg', True), ('RightLeg', 'RightLeg', True), ('RightFoot', 'RightFoot', True), ('RightToeBase', 'RightToeBase', True)]]
# out clip: (source: 'own' or 'cal', its action, the rifle: 'aim' | 'low' | None)
CLIPS = {
    'idle': ('cal', 'standing_relax', 'aim'), 'walk': ('own', 'Walking', 'aim'), 'run': ('own', 'Running', 'low'),
    'sprint': ('cal', 'sprint', 'low'), 'crouch': ('cal', 'crouch_idle', 'aim'), 'crouch_walk': ('cal', 'crouch_walk', 'aim'),
    'hit': ('cal', 'hit_react', None), 'death': ('cal', 'death', None), 'death_back': ('cal', 'shot_back_fall', None),
}
P = 'mixamorig:'
bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
def upd(): bpy.context.view_layer.update()

# ---------------------------------------------------------------- the soldier
bpy.ops.import_scene.gltf(filepath=SRC)
T = [o for o in scn.objects if o.type == 'ARMATURE'][0]; T.name = 'Soldier'
body = [o for o in scn.objects if o.type == 'MESH' and o.parent is T][0]; body.name = 'soldier'
for o in [o for o in scn.objects if o.type == 'MESH' and o is not body]: bpy.data.objects.remove(o)
for a in list(bpy.data.actions): a.name = 'own:' + re.sub(r'\.\d{3}$', '', a.name.split('|')[-1])
# (a phone's budget: the decimate goes before the armature so it can be applied)
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body
n = sum(len(p.vertices) - 2 for p in body.data.polygons)
m = body.modifiers.new('dec', 'DECIMATE'); m.ratio = TRIS / n; m.use_collapse_triangulate = True
bpy.ops.object.modifier_move_to_index(modifier='dec', index=0); bpy.ops.object.modifier_apply(modifier='dec')
print('SOL tris', n, '->', sum(len(p.vertices) - 2 for p in body.data.polygons), flush=True)
mat = body.data.materials[0]
for nd in list(mat.node_tree.nodes):   # (no emission: the maps are a soldier's kit, nothing glows)
    if nd.type == 'BSDF_PRINCIPLED': nd.inputs['Emission Strength'].default_value = 0.0
    if nd.type == 'TEX_IMAGE' and nd.image and 'emissive' in nd.image.name: mat.node_tree.nodes.remove(nd)
for img in bpy.data.images:
    if img.size[0] > 1024: img.scale(1024, 1024)

# ---------------------------------------------------------------- Cal's rig, for his clips
before = set(bpy.data.actions)
bpy.ops.import_scene.gltf(filepath=CAL)
S = [o for o in scn.objects if o.type == 'ARMATURE' and o is not T][0]; S.name = 'Cal'
for o in [o for o in scn.objects if o.type == 'MESH' and o is not body]: bpy.data.objects.remove(o)
for a in bpy.data.actions:
    if a not in before: a.name = 'cal:' + re.sub(r'\.\d{3}$', '', a.name.split('|')[-1])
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
head = lambda R, n: R.matrix_world @ R.data.bones[n].head_local
hipS0, hipT0 = head(S, 'Hips'), head(T, P + 'Hips')
ratio = (hipT0.z - head(T, P + 'LeftToeBase').z) / (hipS0.z - head(S, 'LeftToeBase').z)
TW, TWI = T.matrix_world, T.matrix_world.inverted()

def set_world(pb, M):
    pb.matrix = TWI @ M; upd()
def retarget():
    for s, t, line in MAP:
        Rs0, Rt0 = rest[t]
        Wt = (rot(S.matrix_world @ SP[s].matrix) @ Rs0.inverted()) @ Rt0
        h = hipT0 + ((S.matrix_world @ SP['Hips'].head) - hipS0) * ratio if t == P + 'Hips' else TW @ TP[t].head
        set_world(TP[t], Matrix.Translation(h) @ Wt.to_matrix().to_4x4())

# ---------------------------------------------------------------- the rifle in his hands
UP = Vector((0, 0, 1)); FWD = Vector((0, -1, 0)); RIGHT = FWD.cross(UP)   # (he faces -Y: his right is -X)
def gl(p): return Vector((p[0], -p[2], p[1]))   # (glTF point -> Blender's axes)
def gun_frame(mode):
    """the rifle's world frame for this frame: (rotation 3x3 with columns left, -bore, up; origin)"""
    sh = TW @ TP[P + 'RightArm'].head
    if mode == 'aim': F = FWD.copy()
    else: F = (FWD * 0.86 - UP * 0.42 - RIGHT * 0.2).normalized()
    U = (UP - F * UP.dot(F)).normalized(); L = U.cross(F)   # (left = up x bore, as in the model)
    R3 = Matrix((L, -F, U)).transposed()
    pocket = sh - RIGHT * 0.075 + FWD * 0.03 - UP * (0.04 if mode == 'aim' else 0.1)
    org = pocket - R3 @ (gl(GUNK['butt']) * GUNK['scale'])
    return R3, org, F, U, L
def two_bone(upper, lower, hand, wrist, pole):
    """put the arm's wrist at `wrist`, the elbow towards `pole`"""
    a = TW @ TP[upper].head; la = (TW @ TP[lower].head - a).length; lb = (TW @ TP[hand].head - TW @ TP[lower].head).length
    d = wrist - a; L = min(d.length, (la + lb) * 0.999); dn = d.normalized()
    x = (la * la - lb * lb + L * L) / (2 * L); hgt = math.sqrt(max(0.0, la * la - x * x))
    pd = (pole - dn * pole.dot(dn)).normalized()
    elbow = a + dn * x + pd * hgt
    for bone, tip in ((upper, elbow), (lower, a + dn * L)):
        M = TW @ TP[bone].matrix; y = M.to_3x3().col[1].normalized()
        q = y.rotation_difference((tip - (TW @ TP[bone].head)).normalized())
        set_world(TP[bone], Matrix.Translation(TW @ TP[bone].head) @ (q.to_matrix() @ M.to_3x3()).to_4x4())
def orient(bone, ydirn, palm, palm_local):
    """the hand: its bone along `ydirn`, its palm (a local axis) facing `palm`"""
    y = ydirn.normalized(); p = (palm - y * palm.dot(y)).normalized()
    # local frame: Y along the bone, and the palm's local axis (perpendicular to Y) -> p
    ly = Vector((0, 1, 0)); lp = (palm_local - ly * palm_local.dot(ly)).normalized(); lz = ly.cross(lp)
    W = Matrix((y, p, y.cross(p))).transposed(); Lm = Matrix((ly, lp, lz)).transposed()
    R3 = W @ Lm.inverted()
    set_world(TP[bone], Matrix.Translation(TW @ TP[bone].head) @ R3.to_4x4())
# which local axis is each palm at rest (a T-pose: the palms face the floor)
PALM = {s: (TW @ TB[P + s + 'Hand'].matrix_local).to_3x3().inverted() @ Vector((0, 0, -1)) for s in ('Left', 'Right')}
HANDLEN = 0.075
def hold(mode):
    R3, org, F, U, L = gun_frame(mode)
    grip = org + R3 @ (gl(GUNK['grip']) * GUNK['scale']); fore = org + R3 @ (gl(GUNK['fore']) * GUNK['scale'])
    # right hand: wrist behind the grip, the back of the hand along the rifle (knuckles ahead, round the grip's left),
    # palm against the grip's right side
    rdir = (F * 0.9 + U * 0.12 + L * 0.3).normalized(); rpalm = L
    two_bone(P + 'RightArm', P + 'RightForeArm', P + 'RightHand', grip - rdir * 0.11 - L * 0.025, -UP * 0.7 + RIGHT * 0.7)
    orient(P + 'RightHand', rdir, rpalm, PALM['Right'])
    # left hand under the handguard, palm up, fingers round its right side; with this rig's short arms, as far along
    # it as the arm reaches (back towards the magazine well if need be)
    ldir = (-L * 0.75 + F * 0.45).normalized(); lpalm = U
    shL = TW @ TP[P + 'LeftArm'].head
    reach = ((TW @ TP[P + 'LeftForeArm'].head) - shL).length + ((TW @ TP[P + 'LeftHand'].head) - (TW @ TP[P + 'LeftForeArm'].head)).length
    wl = fore - ldir * 0.06 - U * 0.045
    for _ in range(12):
        if (wl - shL).length < reach * 0.98: break
        wl -= F * 0.02
    two_bone(P + 'LeftArm', P + 'LeftForeArm', P + 'LeftHand', wl, -UP * 0.8 - RIGHT * 0.5)
    orient(P + 'LeftHand', ldir, lpalm, PALM['Left'])
    return R3, org
# fingers curled round the rifle: each finger bone turned towards the palm, about the axis its rest direction and the
# palm make (the rig has a middle finger, which the four fingers' skin follows, and a thumb)
def curl_axis(b, side):
    M = (TW @ TB[b].matrix_local).to_3x3().normalized(); y = M.col[1].normalized(); n = Vector((0, 0, -1))
    return (M.inverted() @ y.cross(n)).normalized()
CURL = [(P + s + 'Hand' + f + str(i), a, curl_axis(P + s + 'Hand' + f + str(i), s))
        for s in ('Left', 'Right') for f, ang in (('Middle', (1.25, 1.1, 0.8)), ('Thumb', (0.25, 0.3, 0.3))) for i, a in zip((1, 2, 3), ang)
        if P + s + 'Hand' + f + str(i) in TB]

# ---------------------------------------------------------------- the clips
# the rig's fingertip ends (Bone_045/046 hang off the hand, beyond the fingers, and the fingertips' skin follows them):
# carried with the curled middle finger, as if they hung off it
TIPS = [(e, P + s + 'HandMiddle3') for e, s in (('Bone_045', 'Left'), ('Bone_046', 'Right')) if e in TB]
TIPREL = {e: (TW @ TB[f].matrix_local).inverted() @ (TW @ TB[e].matrix_local) for e, f in TIPS}
KEEP = [t for _, t, _ in MAP] + [b for b, _, _ in CURL] + [e for e, _ in TIPS]
gun_rel = None
for out, (src, act_name, mode) in CLIPS.items():
    act = bpy.data.actions.get(src + ':' + act_name)
    if not act: print('SOL missing', src, act_name, [a.name for a in bpy.data.actions][:40]); continue
    R = S if src == 'cal' else T
    R.animation_data.action = act
    if hasattr(R.animation_data, 'action_slot') and act.slots: R.animation_data.action_slot = act.slots[0]
    f0, f1 = act.frame_range; nf = int(math.floor(f1 - f0)) + 1
    poses = []
    for i in range(nf):
        f = f0 + i; scn.frame_set(int(f), subframe=f - int(f)); upd()
        if src == 'cal': retarget()
        else:
            for pb in TP: pass
        # the hips stay over the spot (the game moves him); their height and sway stay
        hp = TP[P + 'Hips']; hw = TW @ hp.head
        set_world(hp, Matrix.Translation(Vector((hipT0.x, hipT0.y, hw.z))) @ (TW @ hp.matrix).to_3x3().to_4x4())
        if mode:
            R3, org = hold(mode)
            for b, ang, ax in CURL: TP[b].rotation_quaternion = Quaternion(ax, ang)
            upd()
            for e, f in TIPS: set_world(TP[e], (TW @ TP[f].matrix) @ TIPREL[e])
            if gun_rel is None:   # (the rifle in the right hand's frame: the same every frame, by construction)
                gun_rel = (TW @ TP[P + 'RightHand'].matrix).inverted() @ (Matrix.Translation(org) @ R3.to_4x4() @ Matrix.Scale(GUNK['scale'], 4))
        poses.append({b: (TP[b].location.copy(), TP[b].rotation_quaternion.copy()) for b in KEEP if b in TP})
    if src == 'own': T.animation_data.action = None
    na = bpy.data.actions.new(out); na.use_fake_user = True
    T.animation_data.action = na
    for i, Pz in enumerate(poses):
        for b, (l, r) in Pz.items():
            TP[b].location, TP[b].rotation_quaternion = l, r
            TP[b].keyframe_insert('location', frame=i + 1); TP[b].keyframe_insert('rotation_quaternion', frame=i + 1)
    T.animation_data.action = None
    for pb in TP: pb.location, pb.rotation_quaternion = Vector(), Quaternion()
    upd()
    print('SOL clip', out, nf, 'frames', flush=True)
if S.animation_data: S.animation_data.action = None
bpy.data.objects.remove(S)
for a in [a for a in bpy.data.actions if a.name.startswith(('cal:', 'own:'))]: bpy.data.actions.remove(a)

# ---------------------------------------------------------------- the rifle, on the right hand's bone
before = set(scn.objects)
bpy.ops.import_scene.gltf(filepath=GUN)
gm = [o for o in scn.objects if o not in before and o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in gm: o.select_set(True)
bpy.context.view_layer.objects.active = gm[0]
if len(gm) > 1: bpy.ops.object.join()
gun = bpy.context.view_layer.objects.active; gun.name = 'rifle'
for e in [o for o in scn.objects if o not in before and o is not gun]: bpy.data.objects.remove(e)
gun.parent = None; gun.matrix_world = Matrix.Identity(4)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
upd()
hand = TW @ TB[P + 'RightHand'].matrix_local   # (rest: the clip poses are relative to it the same way)
gun.parent = T; gun.parent_type = 'BONE'; gun.parent_bone = P + 'RightHand'
# a bone child sits at the bone's tail: matrix_parent_inverse takes it back to the bone's frame
tail = Matrix.Translation(Vector((0, TB[P + 'RightHand'].length, 0)))
gun.matrix_parent_inverse = tail.inverted()
gun.matrix_basis = gun_rel
print('SOL rifle on hand', [round(v, 3) for v in gun_rel.to_translation()], flush=True)
bpy.ops.object.select_all(action='DESELECT'); T.select_set(True); body.select_set(True); gun.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS',
                          export_force_sampling=True, export_optimize_animation_size=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=85)
print('SOL wrote', OUT, flush=True)
