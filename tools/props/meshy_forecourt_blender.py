# A petrol station's forecourt from one of the user's Meshy station models (after meshy_prop_blender.py: decimated,
# centred on its footprint, base at 0): the kiosk cut away beyond Y = YCUT (Meshy's +Y), leaving the slab, the canopy
# and the pump islands, which fuel.js stands on a station the map has no canopy for. The map's own kiosk is the shop.
#   blender -b --python tools/props/meshy_forecourt_blender.py -- in.glb out.glb YCUT
import bpy, bmesh, sys
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT, YCUT = a[0], a[1], float(a[2])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
ob = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
mw = ob.matrix_world.copy(); ob.parent = None; ob.matrix_world = mw
for o in bpy.context.scene.objects: o.select_set(o is ob)
bpy.context.view_layer.objects.active = ob; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in [o for o in bpy.context.scene.objects if o is not ob]: bpy.data.objects.remove(o)
bm = bmesh.new(); bm.from_mesh(ob.data)
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=Vector((0, YCUT, 0)), plane_no=Vector((0, 1, 0)), clear_outer=True)
bm.to_mesh(ob.data); bm.free()
cs = [v.co for v in ob.data.vertices]
lo = Vector([min(c[i] for c in cs) for i in range(3)]); hi = Vector([max(c[i] for c in cs) for i in range(3)])
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=82, export_yup=True)
print('FORECOURT', OUT.rsplit('/', 1)[-1], 'x', round(lo.x, 3), round(hi.x, 3), 'y', round(lo.y, 3), round(hi.y, 3), 'top', round(hi.z, 3), 'tris', len(ob.data.polygons))
