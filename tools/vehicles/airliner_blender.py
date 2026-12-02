# An airliner for the sky over the county (flyovers.js): the A320 in the Drive assets (3d-model.fbx (2)), already in
# metres, nose along -Y. Joined, decimated to about a third, exported with its own textures, nose along +X (the game's
# vehicle frame, after glTF's Y-up turn), the wheels removed (it's at cruise).
#   blender -b --python tools/vehicles/airliner_blender.py -- 3d-model.fbx www/props/airliner.glb
import bpy, sys, math, mathutils
SRC, OUT = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=SRC)
ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in bpy.context.scene.objects: o.select_set(o in ms)
bpy.context.view_layer.objects.active = ms[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
# (the landing gear: everything below the belly, under the engines)
import bmesh
bm = bmesh.new(); bm.from_mesh(o.data)
zs = sorted(v.co.z for v in bm.verts); belly = zs[int(len(zs) * 0.04)]
gear = [v for v in bm.verts if v.co.z < belly - 0.3]
bmesh.ops.delete(bm, geom=gear, context='VERTS'); bm.to_mesh(o.data); bm.free()
d = o.modifiers.new('d', 'DECIMATE'); d.ratio = 0.35; bpy.ops.object.modifier_apply(modifier='d')
# nose to +X, centred on its middle
o.rotation_euler = (0, 0, -math.pi / 2); bpy.ops.object.transform_apply(rotation=True)
bb = [o.matrix_world @ mathutils.Vector(v) for v in o.bound_box]; c = sum(bb, mathutils.Vector()) / 8
o.location -= c; bpy.ops.object.transform_apply(location=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=80, export_animations=False, export_yup=True)
print('DONE', len(o.data.polygons), [round(x, 2) for x in o.dimensions])
