# (v1.5.3) The owner's Meshy aircraft (source-assets/incoming/meshy-ai on the add-orange-mclaren-supercar branch) made
# fit for the game: the yellow rescue helicopter (police air support and the air ambulance, heli.js), the stealth fighter
# and the light aircraft (flyovers.js). Each is turned nose to +X, stood on the ground at real size, its spinning part
# split off (the helicopter's main rotor, the light aircraft's propeller: object 'spin', its origin on the spin axis),
# the rest decimated, and its maps cut to 1024 px.
#   blender -b --python tools/vehicles/aircraft_blender.py -- <meshy dir> <out dir>
# then tools/vehicles/bake-aircraft.sh packs them with gltfpack into www/props/aircraft/.
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = args[0], args[1]
os.makedirs(OUT, exist_ok=True)

# name, file, length overall (m), body triangles, the spinning part: (kind, test on a face's centre/normal, in the
# source's own units with the nose at -x), its triangles
AIRCRAFT = [
    ('heli', 'Meshy_AI_Yellow_Rescue_Helicopter_20261109_texture.glb', 12.2, 14000,
     ('rotor', lambda c, n: (c[2] > 0.175) & (c[2] < 0.262) & (np.hypot(c[0] + 0.19, c[1]) < 0.9)), 2500),
    ('jet', 'Meshy_AI_Stealth_Fighter_Jet_20261130_image-to-3d-texture.glb', 15.7, 12000, None, 0),
    ('lightplane', 'Meshy_AI_Cartoon_Plane_Closed_Cabin_20261120_image-to-3d-texture.glb', 7.6, 10000,
     ('prop', lambda c, n: c[0] < -0.735), 1200),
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


for name, file, length, body_tris, spin, spin_tris in AIRCRAFT:
    o = load(os.path.join(SRC, file)); o.name = name
    me = o.data
    V = np.array([v.co[:] for v in me.vertices])
    F = [list(p.vertices) for p in me.polygons]
    C = np.array([V[f].mean(0) for f in F]); N = np.array([p.normal[:] for p in me.polygons])
    lo, hi = V.min(0), V.max(0)
    s = length / (hi[0] - lo[0])
    spin_obj = None
    if spin:
        kind, test = spin
        sel = test(C.T, N.T)
        if kind == 'rotor':
            # the blades are swept, so neither their mean nor their box finds the hub: take the mean of the faces
            # near the guess (the hub cap and blade roots, symmetric about the mast) and repeat
            hub_src = np.array([-0.19, 0.0, 0.0])
            for _ in range(4):
                near = sel & (np.hypot(C[:, 0] - hub_src[0], C[:, 1] - hub_src[1]) < 0.07)
                hub_src = np.array([*C[near, :2].mean(0), C[sel, 2].mean()])
        else:
            hub_src = np.array([C[sel][:, 0].min(), C[sel][:, 1].mean(), C[sel][:, 2].mean()])
        bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
        # the spinning part as its own mesh
        sp = me.copy(); bs = bmesh.new(); bs.from_mesh(sp); bs.faces.ensure_lookup_table()
        bmesh.ops.delete(bs, geom=[f for f, k in zip(bs.faces, sel) if not k], context='FACES')
        bmesh.ops.delete(bs, geom=[v for v in bs.verts if not v.link_faces], context='VERTS'); bs.to_mesh(sp); bs.free()
        bmesh.ops.delete(bm, geom=[f for f, k in zip(bm.faces, sel) if k], context='FACES')
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(me); bm.free()
        spin_obj = bpy.data.objects.new('spin', sp); bpy.context.scene.collection.objects.link(spin_obj)
        print('AIR', name, kind, int(sel.sum()), 'faces split off, hub', hub_src.round(3), flush=True)
    # nose to +X (it's at -X in every source), base on the ground, metres; the spinning part's origin on its axis
    mid = Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]))
    T = Matrix.Diagonal((s, s, s, 1)) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Translation(-mid)
    me.transform(T)
    if spin_obj:
        hub = T @ Vector(hub_src)
        spin_obj.data.transform(Matrix.Translation(-hub) @ T)
        spin_obj.location = hub
        spin_obj.parent = o
        print('AIR', name, 'spin tris', decimate(spin_obj, spin_tris), 'at', [round(v, 3) for v in hub], flush=True)
    print('AIR', name, 'body tris', decimate(o, body_tris), flush=True)
    for img in bpy.data.images:
        if img.size[0] > 1024: img.scale(1024, 1024)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    if spin_obj: spin_obj.select_set(True)
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=86,
                              export_apply=True, export_yup=True, export_animations=False)
    print('AIR', name, 'wrote', os.path.getsize(path), flush=True)
