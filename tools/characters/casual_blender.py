# The casual man (Drive "Assets" casual_male.fbx: a 75-bone rig with walk, run, idle, sit, fall and jump clips) as a
# street NPC for riggedPeople.js. His colour map isn't in the folder, so every vertex is mapped instead on to a cell of an
# 8 x 1 palette by the part of the body it moves with (skin, hair, top, trousers, shoes, eyes): the game paints that
# strip per person from their look (humans.js), so one model dresses the whole street.
#   blender -b --python tools/characters/casual_blender.py -- casual_male.fbx www/characters/casual.glb
import bpy, sys, mathutils
SRC, OUT = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=SRC)
arm = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE'][0]
me = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
# ---- the clips: short names, in-place only
KEEP = {'man_idle': 'idle', 'man_walk_in_place': 'walk', 'man_run_in_place': 'run', 'man_sit_idle': 'sit', 'man_fall': 'fall', 'man_jump_in_place': 'jump', 'man_sit_start': 'sitdown', 'man_sit_stand_up': 'standup'}
for a in list(bpy.data.actions):
    short = a.name.split('|')[-1]
    if short in KEEP: a.name = KEEP[short]; a.use_fake_user = True
    else: bpy.data.actions.remove(a)
# ---- the palette cells
SKIN, HAIR, TOP, LEGS, SHOES, EYE = 0, 1, 2, 3, 4, 5
names = {g.index: g.name for g in me.vertex_groups}
def cell(v, w):
    p = me.matrix_world @ v.co
    best = max(v.groups, key=lambda g: g.weight) if v.groups else None
    b = names.get(best.group, '') if best else ''
    if not b: return SKIN   # (the mouth's inside: no weights)
    if p.z > 1.55 and abs(p.x) < 0.12: 
        if b.startswith('Eye_') and best.weight > 0.8: return EYE
        if b in ('Spine', 'Spine 1', 'Chest'): return SKIN
    if b.startswith('Eye_') and best.weight > 0.8: return EYE
    if b in ('Head', 'Neck', 'Jaw') or 'Lip' in b or 'Eye' in b or 'Nose' in b or 'muscle' in b or b == 'tongue':
        if b == 'Head' and (p.z > 1.80 or (p.z > 1.70 and p.y > 0.02)): return HAIR
        return SKIN
    if b.startswith('hand') or any(b.startswith(f) for f in ('Middle', 'Ring', 'Pinky', 'Index', 'Thumb')): return SKIN
    if b.startswith('Lower_Arm'): return SKIN if p.z < 1.42 or abs(p.x) > 0.36 else TOP
    if b.startswith('Foot') or b.startswith('Toes'): return SHOES
    if b.startswith('Upper_Leg') or b.startswith('Lower_Leg'): return SHOES if p.z < 0.09 else LEGS
    if b == 'Hips': return TOP if p.z > 0.97 else LEGS
    return TOP
mesh = me.data
for uv in list(mesh.uv_layers): mesh.uv_layers.remove(uv)
pal = mesh.uv_layers.new(name='pal')
vc = [cell(v, None) for v in mesh.vertices]
for poly in mesh.polygons:
    # (a face takes the cell most of its corners have, so seams fall on edges, not across a face)
    cs = [vc[mesh.loops[li].vertex_index] for li in poly.loop_indices]; c = max(set(cs), key=cs.count)
    for li in poly.loop_indices: pal.data[li].uv = ((c + 0.5) / 8, 0.5)
# ---- one material with an 8 x 1 placeholder strip (the game swaps it per person)
img = bpy.data.images.new('pal', 8, 1)
img.pixels = [x for c in [(0.8,0.6,0.5,1),(0.1,0.08,0.06,1),(0.15,0.2,0.35,1),(0.1,0.12,0.2,1),(0.05,0.05,0.05,1),(0.15,0.1,0.07,1),(0.5,0.5,0.5,1),(0.5,0.5,0.5,1)] for x in c]
img.pack()
mat = bpy.data.materials.new('casual'); mat.use_nodes = True
bsdf = mat.node_tree.nodes['Principled BSDF']; bsdf.inputs['Roughness'].default_value = 0.85
tex = mat.node_tree.nodes.new('ShaderNodeTexImage'); tex.image = img; tex.interpolation = 'Closest'
mat.node_tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
mesh.materials.clear(); mesh.materials.append(mat)
# rest pose for the export
# (each clip on an NLA track of its own: the exporter writes one animation per track)
ad = arm.animation_data_create(); ad.action = None
exec(open(__file__.rsplit('/', 1)[0] + '/ride_pose.py').read()); add_ride(arm); add_fight(arm); arm.animation_data.action = None
for act in bpy.data.actions:
    tr = ad.nla_tracks.new(); tr.name = act.name; st = tr.strips.new(act.name, int(act.frame_range[0]), act); tr.mute = False
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True,
                          export_frame_step=2, export_image_format='AUTO', export_morph=False, export_skins=True, export_apply=False, export_yup=True)
print('DONE', len(mesh.vertices), [a.name for a in bpy.data.actions])
