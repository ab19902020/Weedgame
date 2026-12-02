"""The supplied street-crime props (v0.93) into game GLBs: the ATM, the safe (shut and open) and the backhoe loader.
Run with Blender's Python (bpy 5.x):  python tools/props/convert_blender.py -- <uploads dir or extracted dir> <out dir>
Each model: the scene's extras dropped (the backhoe file's ground plane and tree stumps), meshes joined, decimated to a
phone budget, sat on the ground at the origin, facing +Z (glTF's front), scaled to real size, exported as GLB with
its flat-coloured materials."""
import bpy, sys, os, mathutils
args = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT = args[0], args[1]
os.makedirs(OUT, exist_ok=True)

def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if path.endswith('.fbx'): bpy.ops.import_scene.fbx(filepath=path)
    else: bpy.ops.wm.obj_import(filepath=path)

def bbox():
    mn = mathutils.Vector((1e9,) * 3); mx = mathutils.Vector((-1e9,) * 3)
    for o in bpy.context.scene.objects:
        if o.type != 'MESH': continue
        for v in o.bound_box:
            w = o.matrix_world @ mathutils.Vector(v); mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
    return mn, mx

def finish(name, tris, height=None, length=None, rotz=0.0, drop=()):
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH' or any(d.lower() in o.name.lower() for d in drop): bpy.data.objects.remove(o, do_unlink=True)
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > tris:
        m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = tris / n; bpy.ops.object.modifier_apply(modifier='dec')
    o.rotation_euler = (0, 0, rotz); bpy.ops.object.transform_apply(rotation=True)
    mn, mx = bbox(); size = mx - mn
    k = height / size.z if height else length / max(size.x, size.y)
    o.scale = (k, k, k); bpy.ops.object.transform_apply(scale=True)
    mn, mx = bbox(); o.location -= mathutils.Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z)); bpy.ops.object.transform_apply(location=True)
    mn, mx = bbox(); n2 = sum(len(p.vertices) - 2 for p in o.data.polygons)
    o.name = name
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', use_selection=False, export_apply=True, export_yup=True)
    print(f'{name}: {n} -> {n2} tris, size x {mx.x-mn.x:.2f} y(depth) {mx.y-mn.y:.2f} z(up) {mx.z-mn.z:.2f}')

def find(*names):
    for root, _, files in os.walk(SRC):
        for f in files:
            if any(f.endswith(n) for n in names): return os.path.join(root, f)
    raise SystemExit('missing ' + str(names))

# the ATM: the cash machine's fascia unit, 0.95 m tall (the game stands it on a plinth in the street)
load(find('ATM.fbx')); finish('atm', 3000, height=0.95)
# the safe, shut and open: 0.9 m tall (the open one's door swings out: same body scale as the shut one)
load(find('safe_close.fbx')); finish('safe_closed', 2800, height=0.9)
load(find('safe_open.fbx')); finish('safe_open', 2800, height=0.9 * 1.0)
# the backhoe loader: the ground plane and the stumps dropped; 5.9 m long
load(find('Backhoemediumpoly.fbx')); finish('backhoe', 24000, length=5.9, drop=('ground', 'stump'))
