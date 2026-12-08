# (v1.5.4) The rest of the owner's Meshy uploads (source-assets/incoming/meshy-ai on the add-orange-mclaren-supercar
# branch) made fit for the game:
#   azure_yacht   the Azure Odyssey, an 18 m flybridge motor yacht, anchored off the resorts (yachts.js)
#   leonida       the Leonida Nexus, an 8.4 m black bowrider with twin outboards: a second boat you can drive (boat.js)
#   skate_midnight, skate_radical   the Midnight Glide popsicle deck and the Radical Ride cruiser (boards.js)
#   police_bike   the police motorbike (vehicles.js), if its source is given
# Each is turned to the game's axes, scaled to its real size and decimated, its maps cut down:
#   boats  bow along +X (Blender +X: the narrower end of the hull is the bow), up +Z, the keel at 0
#   boards length along glTF Z (Blender Y), the wheels' contact at 0, centred
#   bike   front along +X, the tyres on the ground at 0
#   blender -b --python tools/vehicles/meshy_extras_blender.py -- <meshy dir> <out dir> [names...]
# then tools/vehicles/bake-extras.sh packs them (gltfpack) into www/props/.
import bpy, sys, os, math
import numpy as np
from mathutils import Vector, Matrix
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from bike_wheels import split_wheels

args = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = args[0], args[1]
ONLY = args[2:]   # (names: bake just these)
os.makedirs(OUT, exist_ok=True)

# name, source file, kind, length overall (m), triangles, map size (px)
ITEMS = [
    ('azure_yacht', 'Meshy_AI_Azure_Odyssey_20261130_texture.glb', 'boat', 18.0, 26000, 1024),
    ('leonida', 'Meshy_AI_Leonida_Nexus_20260720_texture.glb', 'boat', 8.4, 22000, 1024),
    ('skate_midnight', 'Meshy_AI_Midnight_Glide_20261130_texture.glb', 'board', 0.81, 5000, 512),
    ('skate_radical', 'Meshy_AI_Radical_Ride_20260819_texture.glb', 'board', 0.92, 5000, 512),
    ('police_bike', 'Meshy_AI_Police_20261127_texture.glb', 'bike', 2.2, 16000, 1024),
]


def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    for e in [x for x in bpy.context.scene.objects if x.type != 'MESH']: bpy.data.objects.remove(e)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


def decimate(o, target):
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > target:
        m = o.modifiers.new('dec', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = target / n; m.use_collapse_triangulate = True
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier='dec')
    for p in o.data.polygons: p.use_smooth = True
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


for name, file, kind, length, tris, px in ITEMS:
    if ONLY and name not in ONLY: continue
    path = os.path.join(SRC, file)
    if not os.path.exists(path): print('EXTRA', name, 'no source, skipped', flush=True); continue
    o = load(path); o.name = name
    me = o.data
    V = np.array([v.co[:] for v in me.vertices])
    lo, hi = V.min(0), V.max(0),
    ext = hi - lo
    L = int(np.argmax(ext[:2]))            # the long axis on the ground (x or y)
    s = length / ext[L]
    # which end is the front: for a hull the narrower end (the bow); for a bike, the end the headlamp's on is a guess
    # we don't need (the model's turned by its own convention below)
    rot = 0.0 if L == 0 else -math.pi / 2  # long axis onto +X
    if kind == 'boat':
        a = V[:, L]; W = 1 - L
        near_lo = V[a < lo[L] + 0.12 * ext[L]]; near_hi = V[a > hi[L] - 0.12 * ext[L]]
        w_lo = np.ptp(near_lo[:, W]) if len(near_lo) else 0; w_hi = np.ptp(near_hi[:, W]) if len(near_hi) else 0
        # (in the rotated frame the +L end becomes +X: if the narrower end is at -L, turn it round)
        if w_lo < w_hi: rot += math.pi
        print('EXTRA', name, 'end widths', round(w_lo, 3), round(w_hi, 3), flush=True)
    mid = Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]))
    T = Matrix.Diagonal((s, s, s, 1)) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Translation(-mid)
    if kind == 'board': T = Matrix.Rotation(math.pi / 2, 4, 'Z') @ T   # (length along Blender Y: glTF Z)
    if kind == 'bike': T = Matrix.Rotation(math.pi / 2, 4, 'Z') @ T   # (glbBikes.js: facing glTF +Z, i.e. Blender -Y; the Meshy bike's front starts at -X)
    me.transform(T)
    V = np.array([v.co[:] for v in me.vertices])
    print('EXTRA', name, 'size', [round(v, 3) for v in V.max(0) - V.min(0)], 'tris', decimate(o, tris), flush=True)
    for img in bpy.data.images:
        if img.size[0] > px: img.scale(px, px)
    parts = [o]
    if kind == 'bike': o.name = 'body'; parts += split_wheels(o, 0.11)   # (a tourer's tyres are wider than a dirt bike's)
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    out = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=86,
                              export_apply=True, export_yup=True, export_animations=False)
    print('EXTRA', name, 'wrote', os.path.getsize(out), flush=True)
