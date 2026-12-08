# Makes a Meshy text-to-3D model game ready (v1.1.4): the boards, the dirt bikes and the skatepark's pieces.
#   /path/to/blender-python tools/props/meshy_game.py -- <kind> <src.glb> <out.glb> <sx> <sy> <sz> <tris> <tex> [field.json]
# kind: board (a skate or surf board), bike (a dirt bike: its wheels split off to spin), park (a skatepark piece: its
# riding surface sampled into a height field), prop (kept as it stands, scaled evenly to the height sz: the weed plant
# and the bag, v1.6.6). sx sy sz: the size wanted in metres (length, width, height; 0 = keep the
# proportions from the length). tris: the triangle budget. tex: the base colour's size (the normal and the
# metal-rough maps go to half).
# Out: +Y up, the model facing +Z (the game turns it to +X), sat on y = 0, centred on x and z.
import bpy, bmesh, sys, math, json
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index('--') + 1:]
kind, src, out = a[0], a[1], a[2]
sx, sy, sz, tris, tex = float(a[3]), float(a[4]), float(a[5]), int(a[6]), int(a[7])
field_out = a[8] if len(a) > 8 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene
ms = [o for o in sc.objects if o.type == 'MESH']
for o in sc.objects: o.select_set(o in ms)
bpy.context.view_layer.objects.active = ms[0]
if len(ms) > 1: bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
for o in [o for o in sc.objects if o != ob]: bpy.data.objects.remove(o)
ob.parent = None
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = ob.data
def bounds():
    xs = [v.co for v in me.vertices]
    lo = Vector((min(c.x for c in xs), min(c.y for c in xs), min(c.z for c in xs)))
    hi = Vector((max(c.x for c in xs), max(c.y for c in xs), max(c.z for c in xs)))
    return lo, hi
lo, hi = bounds()
# the long axis along X (Meshy's); boards and bikes face -X (the bars, the nose): turn so the front is -Y (glTF +Z)
if (hi.y - lo.y) > (hi.x - lo.x) * 1.05 and kind not in ('park', 'prop'):
    me.transform(Matrix.Rotation(math.radians(90), 4, 'Z')); lo, hi = bounds()
if kind == 'bike':
    # which end has the bars: the highest points of the model are the handlebar ends
    top = sorted(me.vertices, key=lambda v: -v.co.z)[:40]
    bx = sum(v.co.x for v in top) / len(top)
    front_neg = bx < (lo.x + hi.x) / 2
    print('bars at x', round(bx, 3), 'front', '-X' if front_neg else '+X')
    me.transform(Matrix.Rotation(math.radians(90 if front_neg else -90), 4, 'Z'))
elif kind == 'board':
    me.transform(Matrix.Rotation(math.radians(90), 4, 'Z'))
    # (a board Meshy made lying on its edge: ROLL=degrees turns it about its length, wheels or fins down)
    import os
    if os.environ.get('ROLL'): me.transform(Matrix.Rotation(math.radians(float(os.environ['ROLL'])), 4, 'Y'))
lo, hi = bounds()
size = hi - lo
k = (sz / size.z if kind == 'prop' else sx / size.y) if kind != 'park' else 1   # (turned: the length is along Y now)
S = Vector((k, k, k)) if kind != 'park' else Vector((sx / size.x if sx else 1, sy / size.y if sy else 1, sz / size.z if sz else 1))
if kind not in ('park', 'prop'):
    if sy: S.x = sy / size.x
    if sz: S.z = sz / size.z
me.transform(Matrix.Translation(Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z))))
me.transform(Matrix.Diagonal((S.x, S.y, S.z, 1)))
lo, hi = bounds()
print('size', [round(x, 3) for x in (hi - lo)])
# decimate to the budget
n0 = len(me.polygons)
if n0 > tris:
    mod = ob.modifiers.new('d', 'DECIMATE'); mod.ratio = tris / n0
    bpy.ops.object.modifier_apply(modifier='d')
me = ob.data
print('tris', n0, '->', len(me.polygons))
# textures: smaller, JPEG on export
for img in bpy.data.images:
    want = tex if 'base' in img.name.lower() or img.name.endswith('_0') else tex // 2
    if img.size[0] > want: img.scale(want, want)
parts = [ob]
if kind == 'bike':
    # the wheels: in side view (Y along, Z up) find each tyre's circle from the lowest points at either end; a face is
    # the wheel's if all of it lies in the ring from the hub's edge to the tread, between the sidewalls
    vs = [v.co.copy() for v in me.vertices]
    L = hi.y - lo.y
    hubs = {}
    for name, sel in (('wheel_f', lambda c: c.y < lo.y + L * 0.38), ('wheel_r', lambda c: c.y > hi.y - L * 0.38)):
        pts = [c for c in vs if sel(c) and c.z < 0.8]
        # the contact patch gives the axle's position along; the tyre's outer edge at axle height gives the radius
        # (ahead of the front tyre and behind the rear one there's nothing else at that height, between the sidewalls)
        zb = min(c.z for c in pts if abs(c.x) < 0.07)
        ys = [c.y for c in pts if c.z < zb + 0.025 and abs(c.x) < 0.07]
        cy = sum(ys) / len(ys)
        r = 0.33
        for _ in range(4):
            band = [c.y for c in pts if abs(c.z - zb - r) < 0.04 and abs(c.x) < 0.07]
            r = (cy - min(band)) if name == 'wheel_f' else (max(band) - cy)
        hubs[name] = (cy, zb + r, r)
        print(name, 'centre y', round(cy, 3), 'r', round(r, 3))
    bm = bmesh.new(); bm.from_mesh(me)
    for name, (cy, cz, r) in hubs.items():
        faces = [f for f in bm.faces if all(abs(v.co.x) < 0.085 and 0.45 * r < math.hypot(v.co.y - cy, v.co.z - cz) < r * 1.06 for v in f.verts)]
        nb = bmesh.new()
        vm = {}
        for f in faces:
            nv = []
            for v in f.verts:
                if v not in vm: vm[v] = nb.verts.new(v.co - Vector((0, cy, cz)))
                nv.append(vm[v])
            try:
                nf = nb.faces.new(nv); nf.material_index = f.material_index
                nf.smooth = f.smooth
            except ValueError: pass
        uvl = bm.loops.layers.uv.active
        if uvl:
            nuv = nb.loops.layers.uv.new('UVMap')
            nb.faces.ensure_lookup_table()
            for f, nf in zip(faces, nb.faces):
                for l, nl in zip(f.loops, nf.loops): nl[nuv].uv = l[uvl].uv
        wm = bpy.data.meshes.new(name); nb.to_mesh(wm); nb.free()
        for m in me.materials: wm.materials.append(m)
        wo = bpy.data.objects.new(name, wm); sc.collection.objects.link(wo); wo.location = (0, cy, cz)
        parts.append(wo)
        bmesh.ops.delete(bm, geom=faces, context='FACES')
        print(name, 'faces', len(faces))
    bm.to_mesh(me); bm.free()
    ob.name = 'body'
else:
    ob.name = kind
# glTF's frame: Blender (x, y, z) -> glTF (x, z, -y); the front at -Y here is +Z there
if field_out:
    # the riding surface seen from above, in glTF's x/z, every 10 cm (the height in cm; 0 = nothing there)
    bvh = BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get())
    lo, hi = bounds(); cell = 0.1
    nx, nz = int(math.ceil((hi.x - lo.x) / cell)) + 1, int(math.ceil((hi.y - lo.y) / cell)) + 1
    H = []
    for j in range(nz):          # glTF z = -Blender y: row j at glTF z = z0 + j*cell
        gz = -hi.y + j * cell
        for i in range(nx):
            gx = lo.x + i * cell
            hit = bvh.ray_cast(Vector((gx, -gz, hi.z + 1)), Vector((0, 0, -1)))
            H.append(int(round(hit[0].z * 100)) + 1 if hit[0] is not None and hit[0].z > 0.015 else 0)
    json.dump({'x0': round(lo.x, 3), 'z0': round(-hi.y, 3), 'cell': cell, 'nx': nx, 'nz': nz, 'h': H}, open(field_out, 'w'))
    print('field', nx, 'x', nz)
for o in sc.objects: o.select_set(o in parts)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=82, export_apply=True)
lo, hi = bounds()
print('DONE', out, 'bounds', [round(x, 3) for x in lo], [round(x, 3) for x in hi])
