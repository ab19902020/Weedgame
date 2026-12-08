# The Sir Bobby Robson Stand goal (the user's Meshy "generate" model, untextured: the frame and its net one lumpy shell)
# made a light net shell for estateProps.js: voxel-remeshed (closing the noise), decimated, scaled to a full-size goal
# (7.32 m between the posts, 2.44 m to the bar), the mouth facing -X; the posts and bar are drawn in code.
#   blender -b --python tools/props/meshy_net_blender.py -- in.glb out.glb TRIS
import bpy, sys, math
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT, TRIS = a[0], a[1], int(a[2])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
ob = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
mw = ob.matrix_world.copy(); ob.parent = None; ob.matrix_world = mw
for o in bpy.context.scene.objects: o.select_set(o is ob)
bpy.context.view_layer.objects.active = ob; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in [o for o in bpy.context.scene.objects if o is not ob]: bpy.data.objects.remove(o)
r = ob.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = 0.012; bpy.ops.object.modifier_apply(modifier='r')
n0 = len(ob.data.polygons); d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, TRIS / n0); bpy.ops.object.modifier_apply(modifier='d')
me = ob.data
def bounds():
    cs = [v.co for v in me.vertices]
    return Vector([min(c[i] for c in cs) for i in range(3)]), Vector([max(c[i] for c in cs) for i in range(3)])
lo, hi = bounds()
# the width along Blender X (Meshy's), the depth along Y: turned so the width runs along Y (glTF Z) and the depth along X
me.transform(Matrix.Rotation(math.radians(90), 4, 'Z')); lo, hi = bounds()
me.transform(Matrix.Translation(Vector((-lo.x, -(lo.y + hi.y) / 2, -lo.z))))
me.transform(Matrix.Diagonal((2.0 / (hi.x - lo.x), 7.32 / (hi.y - lo.y), 2.44 / (hi.z - lo.z), 1)))
ob.data.materials.clear()
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True)
lo, hi = bounds(); print('NET', len(me.polygons), 'from', n0, tuple(round(x, 2) for x in lo), tuple(round(x, 2) for x in hi))
