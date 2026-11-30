"""The supplied furniture (source-assets/supplied/furniture) as a small mesh library for the interiors
(www/interiors/furniture.json, read by src/interiorMesh.js). Run inside Blender 5.1:

  blender -b --python tools/interiors/furniture_blender.py -- <furniture dir> <out json>

Each piece: its triangles, decimated to a budget, turned so its front faces +v (the side its seat or face opens
to), centred across and in depth, standing on h = 0, and scaled to a unit box ([-0.5, 0.5] across and deep, 0..1
up; the game stretches it to the item's size). Each triangle keeps one colour, read from the piece's texture at the
triangle's middle; 'tint' pieces (the upholstery) store their texture's brightness instead, so the game can colour
them per room. Positions and normals are quantised to 1/1000 and 1/100.
"""
import bpy, bmesh, sys, os, json, math
import numpy as np
from mathutils import Vector

SRC, OUT = sys.argv[sys.argv.index('--') + 1:][:2]
PIECES = [
    # name, file, object, tint (recoloured per room), budget (triangles), front ('auto': opposite the tallest part)
    ('sofa3', 'CouchSet01.blend', 'SM_Sofa3_01', True, 1800, 'auto'),
    ('sofa2', 'CouchSet01.blend', 'SM_Sofa2_01', True, 1400, 'auto'),
    ('armchair', 'CouchSet01.blend', 'SM_Armchair_01', True, 1000, 'auto'),
    ('leatherchair', 'black_leather_chair.fbx', 'koltuk', False, 1600, 'auto'),
    ('coffeetable', 'FreePack_CozyLivingRoom.blend', 'SM_Cozy_Table', False, 400, None),
    ('floorlamp', 'FreePack_CozyLivingRoom.blend', 'SM_Cozy_Lamp_v2', False, 400, None),
    ('plant', 'FreePack_CozyLivingRoom.blend', 'SM_Cozy_Plant_v2', False, 600, None),
    ('cabinet', 'FreePack_CozyLivingRoom.blend', 'SM_Cozy_Cabinet', False, 600, '-y'),
]


def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if path.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=path)
    else: bpy.ops.import_scene.fbx(filepath=path)
    for o in bpy.context.scene.objects:
        if o.type == 'MESH' and o.parent: mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw


def texture_of(mat):
    if mat and mat.use_nodes:
        for n in mat.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                bc = n.inputs['Base Color']
                for l in bc.links:
                    img = getattr(l.from_node, 'image', None)
                    if img: return img, None
                return None, tuple(bc.default_value[:3])
    return None, (tuple(mat.diffuse_color[:3]) if mat else (0.5, 0.5, 0.5))


cache = {}
def pixels(img):
    if img.name not in cache:
        w, h = img.size
        a = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)[:, :, :3] if w and h else np.full((1, 1, 3), 0.5, np.float32)
        cache[img.name] = a
    return cache[img.name]


def srgb(c): return [min(1.0, max(0.0, float(x))) ** (1 / 2.2) for x in c]


lib = {}
loaded = None
for name, f, objname, tint, budget, front in PIECES:
    if loaded != f: load(os.path.join(SRC, f)); loaded = f
    o = bpy.data.objects[objname]
    n = len(o.data.polygons)
    if n * 2 > budget:
        d = o.modifiers.new('dec', 'DECIMATE'); d.ratio = max(0.02, budget / (n * 2.0))
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles()
    M = o.matrix_world; R = M.to_3x3().inverted().transposed()
    uvl = me.uv_layers.active.data if me.uv_layers.active else None
    P, N, C = [], [], []
    for t in me.loop_triangles:
        mat = o.data.materials[t.material_index] if o.data.materials and t.material_index < len(o.data.materials) else None
        img, flat = texture_of(mat)
        if img is not None and uvl:
            uv = sum((Vector(uvl[l].uv) for l in t.loops), Vector((0, 0))) / 3
            a = pixels(img); h, w = a.shape[:2]
            col = a[min(h - 1, max(0, int((uv.y % 1.0) * h))), min(w - 1, max(0, int((uv.x % 1.0) * w)))]
            col = srgb(col)   # (Blender holds the texture linear)
        else: col = srgb(flat)
        for k in range(3):
            P.append(list(M @ me.vertices[t.vertices[k]].co)); N.append(list((R @ Vector(t.split_normals[k])).normalized()))
        C.append(col)
    ev.to_mesh_clear()
    P = np.array(P); N = np.array(N); C = np.array(C)
    lo, hi = P.min(0), P.max(0); ctr = (lo + hi) / 2
    # front: the side away from the piece's tallest part (a sofa's back), snapped to the nearest of the four sides;
    # the piece is turned about its middle so that side faces +v
    ang = 0.0
    if front == 'auto':
        top = P[:, 2] > lo[2] + (hi[2] - lo[2]) * 0.75
        bx, by = P[top, 0].mean() - ctr[0], P[top, 1].mean() - ctr[1]
        ang = round(math.atan2(-by, -bx) / (math.pi / 2)) * (math.pi / 2)   # (the front's direction, snapped)
    elif front == '-y': ang = -math.pi / 2
    else: ang = math.pi / 2                                               # (+y already the front)
    rot = math.pi / 2 - ang                                               # turn the front onto +y (+v)
    cr, sr = math.cos(rot), math.sin(rot)
    X, Y = P[:, 0] - ctr[0], P[:, 1] - ctr[1]
    U = X * cr - Y * sr; V = X * sr + Y * cr; Hh = P[:, 2] - lo[2]
    N = np.c_[N[:, 0] * cr - N[:, 1] * sr, N[:, 0] * sr + N[:, 1] * cr, N[:, 2]]
    fy = round(math.degrees(rot))
    size = [float(np.ptp(U)), float(np.ptp(V)), float(Hh.max())]
    Pu = np.c_[U / size[0], V / size[1], Hh / size[2]]
    Nu = np.c_[N[:, 0] / size[0], N[:, 1] / size[1], N[:, 2] / size[2]]; Nu /= np.linalg.norm(Nu, axis=1, keepdims=True) + 1e-9
    if tint:
        lum = C @ np.array([0.299, 0.587, 0.114]); C = np.c_[lum / max(1e-3, np.median(lum))].repeat(3, 1).clip(0, 1.6)
    lib[name] = dict(size=[round(x, 3) for x in size], tint=tint, tris=len(C),
                     p=np.round(Pu * 1000).astype(int).ravel().tolist(), n=np.round(Nu * 100).astype(int).ravel().tolist(),
                     c=np.round(C * 100).astype(int).ravel().tolist())
    print(name, 'tris', len(C), 'size', [round(x, 2) for x in size], 'turned', fy)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(dict(source='Supplied by the project owner: CouchSet01, FreePack Cozy Living Room, black leather chair (source-assets/supplied/furniture, tools/interiors/furniture_blender.py)', pieces=lib), open(OUT, 'w'), separators=(',', ':'))
print('wrote', os.path.getsize(OUT) // 1024, 'KB')
