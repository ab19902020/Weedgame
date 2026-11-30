"""The supplied wheelie bin (source-assets/supplied/props/Trashbin.fbx) reduced for the streets: body, lid and
wheels decimated to about 100 triangles in all, stood on the ground, its front (the handle side away) facing +z,
scaled to a 240-litre bin (0.58 x 0.74 x 1.07 m), written as src/binMesh.js for the tile worker.

  blender -b --python tools/interiors/bin_blender.py -- <Trashbin.fbx> <out .js>
"""
import bpy, sys, json, math
from mathutils import Vector
src, out = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=src)
for o in bpy.context.scene.objects:
    if o.type == 'MESH' and o.parent: mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
BUDGET = {'Trashbin': 56, 'TrashbinLid': 28, 'TrashbinWheels': 24}
parts = {}
lo = Vector((1e9,) * 3); hi = -lo
for o in bpy.context.scene.objects:
    if o.type != 'MESH': continue
    for c in o.bound_box:
        w = o.matrix_world @ Vector(c); lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
size = hi - lo; S = (0.58 / size.x, 0.74 / size.y, 1.07 / size.z)
for o in bpy.context.scene.objects:
    if o.type != 'MESH' or o.name not in BUDGET: continue
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1.0, BUDGET[o.name] / n)
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles()
    T = []
    for t in me.loop_triangles:
        for k in t.vertices:
            p = o.matrix_world @ me.vertices[k].co
            # x across, y up, z: the bin's depth (Blender y), front to +z
            T += [round((p.x - (lo.x + hi.x) / 2) * S[0], 3), round((p.z - lo.z) * S[2], 3), round(-(p.y - (lo.y + hi.y) / 2) * S[1], 3)]
    parts[o.name] = T; ev.to_mesh_clear()
    print(o.name, len(T) // 9, 'triangles')
open(out, 'w').write('// The supplied wheelie bin (source-assets/supplied/props/Trashbin.fbx), reduced by tools/interiors/bin_blender.py:\n'
    '// triangles as x, y (up), z (depth) corner triples in metres, standing on y = 0, x across, front to +z\n'
    'export const BIN = ' + json.dumps({'body': parts.get('Trashbin', []), 'lid': parts.get('TrashbinLid', []), 'wheels': parts.get('TrashbinWheels', [])}, separators=(',', ':')) + ';\n')
