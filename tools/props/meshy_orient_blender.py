# Turns a game-ready Meshy model (meshy_prop_blender.py: base at 0, centred) to face +X (the game's forward for craft:
# boat.js hulls, flyovers.js aircraft), its long side along X, and scales it to LEN metres along that:
#   bars: the front is the end nearer the model's highest points (a jet ski's handlebars)
#   fin:  the front is the end away from them (an aircraft's tail fin)
# Optionally YCUT: the water line, as a fraction of the height, to report where the keel sits.
#   blender -b --python tools/props/meshy_orient_blender.py -- in.glb out.glb bars|fin LEN
import bpy, sys, math
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT, MODE, LEN = a[0], a[1], a[2], float(a[3])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
ob = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
mw = ob.matrix_world.copy(); ob.parent = None; ob.matrix_world = mw
for o in bpy.context.scene.objects: o.select_set(o is ob)
bpy.context.view_layer.objects.active = ob; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in [o for o in bpy.context.scene.objects if o is not ob]: bpy.data.objects.remove(o)
me = ob.data
def bounds():
    cs = [v.co for v in me.vertices]
    return Vector([min(c[i] for c in cs) for i in range(3)]), Vector([max(c[i] for c in cs) for i in range(3)])
lo, hi = bounds()
if hi.y - lo.y > hi.x - lo.x: me.transform(Matrix.Rotation(math.radians(90), 4, 'Z')); lo, hi = bounds()
top = sorted(me.vertices, key=lambda v: -v.co.z)[:60]; tx = sum(v.co.x for v in top) / len(top)
front_pos = (tx > (lo.x + hi.x) / 2) == (MODE == 'bars')
if not front_pos: me.transform(Matrix.Rotation(math.radians(180), 4, 'Z'))
lo, hi = bounds()
k = LEN / (hi.x - lo.x)
me.transform(Matrix.Translation(Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z))))
me.transform(Matrix.Scale(k, 4))
lo, hi = bounds()
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=82, export_yup=True)
print('ORIENT', OUT.rsplit('/', 1)[-1], 'size', tuple(round(x, 2) for x in hi - lo), 'top at x', round(tx, 2))
