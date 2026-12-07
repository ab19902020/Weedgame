# A Meshy AI model (one textured mesh, hundreds of thousands to millions of triangles, 2-8K maps) made fit for the
# phone: decimated to a triangle budget, its maps brought down (colour to TEX, normal and metal/roughness to half that,
# Meshy's emission map dropped unless it glows), scaled so its longest side is LEN metres (0 keeps it), centred on its
# footprint with its base at 0, and written as a GLB; optionally two quick Cycles views beside it for checking.
#   blender -b --python tools/props/meshy_prop_blender.py -- in.glb out.glb BUDGET TEX LEN [thumb_prefix]
import bpy, os, sys, math, mathutils
a = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT, BUDGET, TEX, LEN = a[0], a[1], int(a[2]), int(a[3]), float(a[4]); THUMB = a[5] if len(a) > 5 else None
V = mathutils.Vector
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
# (welded first: the glTF import leaves each texture island's triangles unjoined from the next, and decimating those
# collapses the small islands away, leaving holes; the UVs are kept per corner, so welding doesn't lose them)
_cs = [v.co for v in me.vertices]; _sz = max(max(c[i] for c in _cs) - min(c[i] for c in _cs) for i in range(3))
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=_sz * 2e-5); bpy.ops.object.mode_set(mode='OBJECT')
tris = sum(len(p.vertices) - 2 for p in me.polygons)
if tris > BUDGET:
    d = ob.modifiers.new('dec', 'DECIMATE'); d.ratio = BUDGET / tris; d.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='dec')
bpy.ops.object.shade_smooth()
cs = [v.co for v in me.vertices]
lo = V([min(c[i] for c in cs) for i in range(3)]); hi = V([max(c[i] for c in cs) for i in range(3)])
k = LEN / max(hi - lo) if LEN > 0 else 1
mid = V(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
for v in me.vertices: v.co = (v.co - mid) * k
me.update()
# maps: colour at TEX, the rest at half; an emission map kept only if it has light in it
for m in me.materials:
    if not m or not m.use_nodes: continue
    nt = m.node_tree; b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    for n in list(nt.nodes):
        if n.type != 'TEX_IMAGE' or not n.image: continue
        to = [l.to_socket.name for l in n.outputs['Color'].links] + [l.to_node.type for l in n.outputs['Color'].links]
        img = n.image
        if 'Emission Color' in to or 'Emission' in to:
            px = img.pixels[:]; bright = max(px[i] for i in range(0, len(px), 4 * 97)) if px else 0
            if bright < 0.08:
                nt.nodes.remove(n); continue
        s = TEX if 'Base Color' in to else max(256, TEX // 2)
        if img.size[0] > s: img.scale(s, s)
ns = len(me.polygons)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=82, export_yup=True, export_apply=True)
dims = (hi - lo) * k
print('PROP', OUT.rsplit('/', 1)[-1], 'tris', ns, 'dims', tuple(round(x, 2) for x in dims), 'scale', round(k, 3))
if THUMB:
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 10; sc.cycles.use_denoising = False
    sc.render.resolution_x = 400; sc.render.resolution_y = 300
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.78, 0.82, 1)
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (0.7, 0.2, -0.6); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
    c = V((0, 0, dims.z / 2)); r = dims.length * 1.15
    for i, (az, el) in enumerate(((-55, 22), (125, 22))):
        A, E = math.radians(az), math.radians(el)
        cam.location = c + V((math.sin(A) * math.cos(E), -math.cos(A) * math.cos(E), math.sin(E))) * r
        cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = f'{THUMB}_{i}.png'; bpy.ops.render.render(write_still=True)
