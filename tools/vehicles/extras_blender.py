"""Stage 1 of the v0.98 bake (run inside Blender), as trucks_blender.py: the Audi R8 (a low-poly body with its texture,
four tyres; the binary FBX 6.1 it came as first turned to OBJ by fbxbin2obj.py) and the VW T1 camper van (untextured:
its body, its glass, and everything else in one group, sorted here by where each loose part sits). Run by
tools/vehicles/bake-extras.sh.

  blender -b --python tools/vehicles/extras_blender.py -- <unpacked dir> <work dir>

The T1 goes two-tone as the Samba buses did: the body above its waist moulding cream, below it the car's paint.
"""
import os, sys
import bpy, bmesh
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcars_blender as SB
from sportcars_blender import DARK, CHROME

SEAT, CREAM, PLATE = (0.2, 0.17, 0.14), (0.9, 0.88, 0.8), (0.9, 0.9, 0.86)


def t1_prep():
    """The T1's OBJ groups: Base (the body), window, other (everything else). Its groups made objects, the 'other'
    group split into its loose parts and each named for what it is; the body cut at its waist."""
    for o in list(bpy.context.scene.objects): bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.wm.obj_import(filepath=os.path.join(SB.SRC, 'vw_t1.obj'), use_split_groups=True)
    objs = {o.name.split('.')[0]: o for o in bpy.context.scene.objects if o.type == 'MESH'}
    lo = Vector((1e9,) * 3); hi = -lo
    for o in objs.values():
        for c in o.bound_box: w = o.matrix_world @ Vector(c); lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
    H = hi.z - lo.z
    other = next(o for k, o in objs.items() if k.endswith('other'))
    bpy.context.view_layer.objects.active = other; other.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
    for o in [o for o in bpy.context.scene.objects if 'other' in o.name]:
        bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
        a = Vector([min(w[i] for w in bb) for i in range(3)]); b = Vector([max(w[i] for w in bb) for i in range(3)]); c = (a + b) / 2; d = b - a
        up = (c.z - lo.z) / H
        if up < 0.3 and d.z > H * 0.25 and d.y > (hi.y - lo.y) * 0.6: o.name = 'wheel'        # an axle's pair of wheels
        elif up < 0.3 and d.y > (hi.y - lo.y) * 0.6 and d.x < (hi.x - lo.x) * 0.12: o.name = 'chrome_bumper'
        elif up > 0.85 and d.x > (hi.x - lo.x) * 0.6: o.name = 'roofrack'
        elif 0.3 <= up <= 0.75 and d.y > 20 and abs(c.x - (lo.x + hi.x) / 2) < (hi.x - lo.x) * 0.4 and d.x < 40: o.name = 'seat'
        elif d.x < 1.5 and up < 0.4: o.name = 'plate'
        elif up < 0.25: o.name = 'under'
        else: o.name = 'chrome'
    # (the importer splits the body and the glass into many pieces: each joined back into one)
    for pre in ('Base', 'window'):
        parts = [o for o in bpy.context.scene.objects if o.name.startswith(pre)]
        bpy.ops.object.select_all(action='DESELECT')
        for o in parts: o.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        if len(parts) > 1: bpy.ops.object.join()
        bpy.context.view_layer.objects.active.name = pre
    # the wheels: each axle's pair split into its two sides, so the bake measures the track from them
    for o in [o for o in bpy.context.scene.objects if o.name.startswith('wheel')]:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
    # the body above the waist moulding (the line under the windows, 60% of the way up) into its own object
    base = next(o for o in bpy.context.scene.objects if o.name.startswith('Base'))
    belt = lo.z + H * 0.6
    bm = bmesh.new(); bm.from_mesh(base.data); M = base.matrix_world
    upper = [f for f in bm.faces if (M @ f.calc_center_median()).z > belt]
    up_me = bpy.data.meshes.new('Upper'); bu = bmesh.new()
    vmap = {}
    for f in upper:
        vs = []
        for v in f.verts:
            if v not in vmap: vmap[v] = bu.verts.new(v.co)
            vs.append(vmap[v])
        try: bu.faces.new(vs)
        except ValueError: pass
    bu.to_mesh(up_me); bu.free()
    bmesh.ops.delete(bm, geom=upper, context='FACES'); bm.to_mesh(base.data); bm.free()
    uo = bpy.data.objects.new('Upper', up_me); uo.matrix_world = M; bpy.context.scene.collection.objects.link(uo)
    print('T1 parts', sorted(o.name for o in bpy.context.scene.objects))


CARS = [
    dict(name='audir8', file='r8/r8.obj', front='-y', length=4.43, textured='r8/Audi_R8_Texture_(Red).png', paintDiff=['r8/Audi_R8_Texture_(Red).png', 'r8/Audi_R8_Texture_(Blue).png'],
         paint=(0.62, 0.04, 0.03), rules=[(r'^Audi_R8_Low_Tyre', 'wheel', None), (r'.', 0, None)]),
    dict(name='vwt1', file='vw_t1.obj', front='-x', length=4.28, paint=(0.1, 0.42, 0.5), prep=t1_prep,
         rules=[(r'^wheel', 'wheel', None), (r'^window', 1, None), (r'^Upper', 0, CREAM), (r'^Base', 3, None),
                (r'^seat', 0, SEAT), (r'^plate', 0, PLATE), (r'^(under|roofrack)', 0, DARK), (r'^chrome', 0, CHROME), (r'.', 0, DARK)]),
]

if __name__ == '__main__':
    SB.SRC, SB.WORK = sys.argv[sys.argv.index('--') + 1:][:2]
    os.makedirs(SB.WORK, exist_ok=True)
    SB.main(CARS)
