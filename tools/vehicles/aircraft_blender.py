# (v1.5.3) The owner's Meshy aircraft (source-assets/incoming/meshy-ai on the add-orange-mclaren-supercar branch) made
# fit for the game: the yellow rescue helicopter (police air support and the air ambulance, heli.js), the stealth fighter
# and the light aircraft (flyovers.js). Each is turned nose to +X, stood on the ground at real size, its spinning part
# split off (the helicopter's main rotor, the light aircraft's propeller: object 'spin', its origin on the spin axis;
# v1.5.4: the helicopter's tail rotor too, object 'tail'; the jet's exhausts marked with empties 'exhaust_c/l/r'),
# the rest decimated, and its maps cut to 1024 px.
#   blender -b --python tools/vehicles/aircraft_blender.py -- <meshy dir> <out dir>
# then tools/vehicles/bake-aircraft.sh packs them with gltfpack into www/props/aircraft/.
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = args[0], args[1]
os.makedirs(OUT, exist_ok=True)

# name, file, length overall (m), body triangles, the spinning parts, the markers. A spinning part: its object name, a
# test on a face's centre (in the source's own units, nose at -x), how its hub is found (a guess refined to the mean of
# the faces near it, on the two axes across its spin axis), its spin axis in the source ('x', 'y' or 'z') and its
# triangles. A marker: an empty at a point of the source (the jet's exhausts, where its afterburner flames go).
TAIL_ARMS = np.radians([40, 136.5, 218.7, 315])


def tail_rotor(c, n):
    dx, dz = c[0] - 0.785, c[2] - 0.20; r = np.hypot(dx, dz); th = np.arctan2(dz, dx)
    perp = np.min([np.abs(r * np.sin(th - a)) + (np.cos(th - a) < 0) * 9 for a in TAIL_ARMS], axis=0)
    return (c[1] < -0.0105) & (c[0] > 0.6) & (r < 0.18) & ((perp < 0.024) | (r < 0.042))


AIRCRAFT = [
    ('heli', 'Meshy_AI_Yellow_Rescue_Helicopter_20261109_texture.glb', 12.2, 14000, [
        ('spin', lambda c, n: (c[2] > 0.175) & (c[2] < 0.262) & (np.hypot(c[0] + 0.19, c[1]) < 0.9), (-0.19, 0.0), 'z', 2500),
        # (v1.5.4) the tail rotor, on the left of the fin: its own object, turning about the lateral axis
        ('tail', tail_rotor, (0.785, 0.20), 'y', 900),
    ], []),
    ('jet', 'Meshy_AI_Stealth_Fighter_Jet_20261130_image-to-3d-texture.glb', 15.7, 12000, [], [
        ('exhaust_c', (0.853, 0.001, -0.082)), ('exhaust_l', (0.849, -0.165, -0.087)), ('exhaust_r', (0.893, 0.167, -0.086)),
    ]),
    ('lightplane', 'Meshy_AI_Cartoon_Plane_Closed_Cabin_20261120_image-to-3d-texture.glb', 7.6, 10000, [
        ('spin', lambda c, n: c[0] < -0.735, None, 'x', 1200),
    ], []),
]
AX = {'x': 0, 'y': 1, 'z': 2}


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


def split_off(o, sel):
    """the faces in sel as their own mesh (returned), taken out of o's"""
    me = o.data
    sp = me.copy(); bs = bmesh.new(); bs.from_mesh(sp); bs.faces.ensure_lookup_table()
    bmesh.ops.delete(bs, geom=[f for f, k in zip(bs.faces, sel) if not k], context='FACES')
    bmesh.ops.delete(bs, geom=[v for v in bs.verts if not v.link_faces], context='VERTS'); bs.to_mesh(sp); bs.free()
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[f for f, k in zip(bm.faces, sel) if k], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(me); bm.free()
    return sp


for name, file, length, body_tris, parts, markers in AIRCRAFT:
    o = load(os.path.join(SRC, file)); o.name = name
    me = o.data
    V = np.array([v.co[:] for v in me.vertices])
    lo, hi = V.min(0), V.max(0)
    s = length / (hi[0] - lo[0])
    # nose to +X (it's at -X in every source), base on the ground, metres
    mid = Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]))
    T = Matrix.Diagonal((s, s, s, 1)) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Translation(-mid)
    made = []
    for pname, test, guess, axis, tris in parts:
        F = [list(p.vertices) for p in me.polygons]; Vn = np.array([v.co[:] for v in me.vertices])
        C = np.array([Vn[f].mean(0) for f in F]); N = np.array([p.normal[:] for p in me.polygons])
        sel = test(C.T, N.T)
        ai = AX[axis]; across = [k for k in range(3) if k != ai]
        if guess is not None:
            # the blades are swept, so neither their mean nor their box finds the hub: take the mean of the faces
            # near the guess (the hub cap and blade roots, symmetric about the axis) and repeat
            hub_src = np.zeros(3); hub_src[across[0]], hub_src[across[1]] = guess
            for _ in range(4):
                near = sel & (np.hypot(C[:, across[0]] - hub_src[across[0]], C[:, across[1]] - hub_src[across[1]]) < 0.07 * (0.5 if pname == 'tail' else 1))
                hub_src[across] = C[near][:, across].mean(0)
            hub_src[ai] = C[sel, ai].mean()
        else:
            hub_src = np.array([C[sel][:, 0].min(), C[sel][:, 1].mean(), C[sel][:, 2].mean()])
        sp = split_off(o, sel)
        po = bpy.data.objects.new(pname, sp); bpy.context.scene.collection.objects.link(po)
        hub = T @ Vector(hub_src)
        sp.transform(Matrix.Translation(-hub) @ T)
        po.location = hub; po.parent = o
        made.append(po)
        print('AIR', name, pname, int(sel.sum()), 'faces, hub', [round(v, 3) for v in hub], 'tris', decimate(po, tris), flush=True)
    me.transform(T)
    for mname, p in markers:
        e = bpy.data.objects.new(mname, None); bpy.context.scene.collection.objects.link(e)
        e.location = T @ Vector(p); e.parent = o; made.append(e)
        print('AIR', name, 'marker', mname, [round(v, 3) for v in e.location], flush=True)
    print('AIR', name, 'body tris', decimate(o, body_tris), flush=True)
    for img in bpy.data.images:
        if img.size[0] > 1024: img.scale(1024, 1024)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    for m in made: m.select_set(True)
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=86,
                              export_apply=True, export_yup=True, export_animations=False)
    print('AIR', name, 'wrote', os.path.getsize(path), flush=True)
