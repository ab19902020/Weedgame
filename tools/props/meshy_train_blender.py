# The trains' cars up close (trains.js), from the user's Meshy model "Evening Platform Arrival" (a blue and white
# electric multiple unit's cab car, 1.4 million triangles):
#  cab.glb  the car as it is: nose at +X, its flat gangway end at -X
#  mid.glb  a car from between the cabs: the cab car's rear half mirrored about its middle, a gangway at either end
# Each one stretched to the game's car (18 m long, 2.8 m wide, 3.7 m to the roof: passengerCabin.js and the far box
# cars), on y = 0 at the rail, decimated and its maps brought down.
#   blender -b --python tools/props/meshy_train_blender.py -- Meshy_AI_Evening_Platform_Arrival.glb www/props/trains/ 24000 1024
import bpy, sys, math
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT, TRIS, TEX = a[0], a[1].rstrip('/') + '/', int(a[2]), int(a[3])
L, W, H = 18.0, 2.8, 3.7
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in bpy.context.scene.objects: o.select_set(o in ms)
bpy.context.view_layer.objects.active = ms[0]
for o in ms:
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
if len(ms) > 1: bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
for o in [o for o in bpy.context.scene.objects if o is not ob]: bpy.data.objects.remove(o)
me = ob.data
def bounds():
    cs = [v.co for v in me.vertices]
    return Vector([min(c[i] for c in cs) for i in range(3)]), Vector([max(c[i] for c in cs) for i in range(3)])
lo, hi = bounds()
if hi.y - lo.y > hi.x - lo.x: me.transform(Matrix.Rotation(math.radians(90), 4, 'Z')); lo, hi = bounds()
# the nose: the end whose last half-metre stands lower (the windscreen raked back); the gangway end is full height
e = (hi.x - lo.x) * 0.03
zl = max(v.co.z for v in me.vertices if v.co.x < lo.x + e); zh = max(v.co.z for v in me.vertices if v.co.x > hi.x - e)
if zl < zh: me.transform(Matrix.Rotation(math.radians(180), 4, 'Z')); lo, hi = bounds()
print('nose at +X', 'ends', round(zl, 3), round(zh, 3))
me.transform(Matrix.Translation(Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z))))
me.transform(Matrix.Diagonal((L / (hi.x - lo.x), W / (hi.y - lo.y), H / (hi.z - lo.z), 1)))
n0 = len(me.polygons)
d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, TRIS / n0); bpy.ops.object.modifier_apply(modifier='d')
for img in bpy.data.images:
    want = TEX if img.size[0] and ('_0' in img.name or 'base' in img.name.lower()) else TEX // 2
    if img.size[0] > want: img.scale(want, want)
ob.name = 'car'
def export(path):
    for o in bpy.context.scene.objects: o.select_set(o.type == 'MESH')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=82, export_apply=True, export_yup=True)
    print('OUT', path, len(bpy.context.selected_objects[0].data.polygons))
export(OUT + 'cab.glb')
# the middle car: the rear (gangway) half kept and mirrored on to the front
mm = ob.modifiers.new('m', 'MIRROR'); mm.use_axis = (True, False, False); mm.use_bisect_axis = (True, False, False)
mm.use_bisect_flip_axis = (True, False, False); mm.use_clip = True; mm.use_mirror_merge = True; mm.merge_threshold = 0.01
bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='m')
export(OUT + 'mid.glb')
