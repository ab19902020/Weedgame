import bpy, sys
src, out = sys.argv[sys.argv.index('--')+1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
for i in bpy.data.images: print('IMG', i.name, i.size[:]); 
img = max(bpy.data.images, key=lambda i: i.size[0]*i.size[1] if 'normal' not in i.name.lower() else 0)
img.filepath_raw = out; img.file_format = 'PNG'; img.save()
