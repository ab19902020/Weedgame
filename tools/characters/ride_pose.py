# (v0.91) a 'ride' clip for the street rigs (riggedPeople.js, people on mopeds, motorbikes and scooters): the casual
# rig's sit pose with both hands reaching forward on to handlebars, by IK, baked into keys. exec()'d by
# casual_blender.py, woman_blender.py and officer_blender.py with `arm` the casual armature, before the clips are
# put on NLA tracks. Bars: 0.63 m ahead of the hips, 0.19 m above them, 0.28 m either side (Blender frame: -Y ahead).
import bpy, mathutils
def add_ride(arm):
    sit = bpy.data.actions.get('sit') or [a for a in bpy.data.actions if a.name.endswith('sit_idle')][0]
    ad = arm.animation_data_create(); ad.action = sit
    bpy.context.scene.frame_set(int(sit.frame_range[0]) + 9); bpy.context.view_layer.update()
    hip = arm.matrix_world @ arm.pose.bones['Hips'].head
    targets = []
    for side, sx in (('L', 1), ('R', -1)):
        e = bpy.data.objects.new('bar_' + side, None); bpy.context.scene.collection.objects.link(e)
        e.location = (hip.x + sx * 0.28, hip.y - 0.63, hip.z + 0.19)
        pole = bpy.data.objects.new('elbow_' + side, None); bpy.context.scene.collection.objects.link(pole)
        pole.location = (hip.x + sx * 0.55, hip.y - 0.1, hip.z + 0.25)
        c = arm.pose.bones['Lower_Arm_' + side].constraints.new('IK'); c.target = e; c.chain_count = 2; c.pole_target = pole; c.pole_angle = 0
        targets += [e, pole]
    bpy.context.view_layer.update()
    # the pose with the IK applied, keyed as a two-frame clip of its own
    ride = bpy.data.actions.new('ride'); ride.use_fake_user = True
    vals = {pb.name: arm.convert_space(pose_bone=pb, matrix=pb.matrix, from_space='POSE', to_space='LOCAL') for pb in arm.pose.bones}
    for pb in arm.pose.bones:
        for c in list(pb.constraints): pb.constraints.remove(c)
    ad.action = ride
    for name, M in vals.items():
        pb = arm.pose.bones[name]; pb.matrix_basis = M
        for f in (1, 3):
            pb.keyframe_insert('location', frame=f); pb.keyframe_insert('rotation_quaternion' if pb.rotation_mode == 'QUATERNION' else 'rotation_euler', frame=f)
    ad.action = None
    for pb in arm.pose.bones: pb.matrix_basis = mathutils.Matrix()
    for e in targets: bpy.data.objects.remove(e)
    return ride

# (v0.91) fighting clips for the street rigs (brawl.js, riggedPeople.js): 'guard', fists up by the chin, standing; and
# 'punch', a right jab out from the guard and back. Built the same way: the idle pose, the arms put by IK, keyed.
def _ik_pose(arm, base, frame, goals):
    ad = arm.animation_data_create(); ad.action = base
    bpy.context.scene.frame_set(int(base.frame_range[0]) + frame); bpy.context.view_layer.update()
    objs = []
    for side, (t, pole) in goals.items():
        e = bpy.data.objects.new('t_' + side, None); bpy.context.scene.collection.objects.link(e); e.location = t
        p = bpy.data.objects.new('p_' + side, None); bpy.context.scene.collection.objects.link(p); p.location = pole
        c = arm.pose.bones['Lower_Arm_' + side].constraints.new('IK'); c.target = e; c.chain_count = 2; c.pole_target = p; c.pole_angle = 0
        objs += [e, p]
    bpy.context.view_layer.update()
    vals = {pb.name: arm.convert_space(pose_bone=pb, matrix=pb.matrix, from_space='POSE', to_space='LOCAL') for pb in arm.pose.bones}
    for pb in arm.pose.bones:
        for c in list(pb.constraints): pb.constraints.remove(c)
    for o in objs: bpy.data.objects.remove(o)
    ad.action = None
    return vals
def _key(arm, act, frame, vals):
    ad = arm.animation_data_create(); ad.action = act
    for name, M in vals.items():
        pb = arm.pose.bones[name]; pb.matrix_basis = M
        pb.keyframe_insert('location', frame=frame); pb.keyframe_insert('rotation_quaternion' if pb.rotation_mode == 'QUATERNION' else 'rotation_euler', frame=frame)
    ad.action = None
def add_fight(arm):
    idle = bpy.data.actions.get('idle') or [a for a in bpy.data.actions if a.name.endswith('man_idle')][0]
    GL, GR = ((0.13, -0.27, 1.43), (0.34, -0.12, 0.55)), ((-0.13, -0.24, 1.47), (-0.34, -0.12, 0.55))   # (poles low: elbows tucked down)
    guard = _ik_pose(arm, idle, 4, {'L': GL, 'R': GR})
    jab = _ik_pose(arm, idle, 4, {'L': GL, 'R': ((-0.05, -0.64, 1.47), (-0.4, -0.1, 0.6))})
    g = bpy.data.actions.new('guard'); g.use_fake_user = True; _key(arm, g, 1, guard); _key(arm, g, 9, guard)
    p = bpy.data.actions.new('punch'); p.use_fake_user = True; _key(arm, p, 1, guard); _key(arm, p, 4, jab); _key(arm, p, 10, guard)
    for pb in arm.pose.bones: pb.matrix_basis = mathutils.Matrix()
