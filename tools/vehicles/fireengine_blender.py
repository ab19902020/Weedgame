"""Stage 1 of the v0.99.3 fire engine bake (run with Blender, or Python with the bpy module): the project owner's
supplied fire engine (source-assets/supplied/cars/FireEngine.blend) as triangle arrays: every triangle of its body
(FireEngine.002) and its fittings (Interieur.002: the seats, dash, the roof ladder and its gantry), each with its
material, world-space corners, corner normals and texture coordinates. Its ground plane and the modeller's signature
are left out. The livery, the parts and the game's frame are stage 2's (bake-fireengine.py).

  python3 tools/vehicles/fireengine_blender.py -- <FireEngine.blend> <out.npz>      (with bpy installed)
  blender -b --python tools/vehicles/fireengine_blender.py -- <FireEngine.blend> <out.npz>
"""
import sys
import numpy as np
import bpy

src, out = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.open_mainfile(filepath=src)
dg = bpy.context.evaluated_depsgraph_get()
P, N, UV, M, O = [], [], [], [], []
mats = []
for o in bpy.context.scene.objects:
    if o.type != 'MESH' or not (o.name.startswith('FireEngine') or o.name.startswith('Interieur')): continue
    e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles()
    W = o.matrix_world; R = W.to_3x3().inverted().transposed()
    uvl = me.uv_layers.active.data if me.uv_layers.active else None
    names = [m.name if m else '' for m in me.materials]
    for t in me.loop_triangles:
        mi = names[t.material_index] if t.material_index < len(names) else ''
        if mi not in mats: mats.append(mi)
        for li in t.loops:
            lp = me.loops[li]; v = me.vertices[lp.vertex_index]
            P.append(tuple(W @ v.co)); n = (R @ lp.normal).normalized(); N.append(tuple(n))
            UV.append(tuple(uvl[li].uv) if uvl else (0.0, 0.0))
        M.append(mats.index(mi)); O.append(0 if o.name.startswith('FireEngine') else 1)
    e.to_mesh_clear()
np.savez_compressed(out, P=np.array(P, np.float32), N=np.array(N, np.float32), UV=np.array(UV, np.float32),
                    M=np.array(M, np.int16), O=np.array(O, np.int8), mats=np.array(mats))
print('fire engine:', len(M), 'triangles;', 'materials', mats)
