"""Stage 1 of the sports-car bake (run inside Blender 5.1): the supplied sports cars (Porsche, Audi TT RS, Maserati
GT, Jaguar XKR GT2, Mercedes G-Class) out of their mixed formats (.blend, .fbx, .obj, .glb) into one plain array
file per car for tools/vehicles/bake-sport-cars.py, which turns them into www/vehicles/sportcars.*.

  blender -b --python tools/vehicles/sportcars_blender.py -- <unpacked uploads dir> <work dir>

Per car (CARS below): objects that aren't the car (a showroom dome, a floor, glow blobs) are dropped; a model built
as half a car with a mirror modifier the export didn't apply (the Maserati) gets its missing half; very dense parts
are decimated to keep each car near 14,000 triangles; and every triangle is classified by "object|material" name:
'wheel' (tyres, rims, discs, nuts: measured for the axles and then left out, since the game draws its own rolling
wheels), 1 glass, 2 lamps (head lamps white at the front, tail lamps red at the back), 3 paint (repainted per car
in the game), 0 trim (with a colour of its own). The G-Class is one textured mesh: it keeps its texture, and its
wheels are cut out by where they are (round the axles) and which part of the texture they use.
Output per car: <work>/<name>.npz (corner positions, normals, uvs, kind, colour; Blender's Z-up metres) and
<name>.json (the car's front direction, real length, paint colour and texture).
"""
import bpy, sys, os, re, json
import numpy as np
from mathutils import Matrix, Vector

SRC, WORK = (sys.argv[sys.argv.index('--') + 1:] + ['', ''])[:2] if '--' in sys.argv else ('', '')
if WORK: os.makedirs(WORK, exist_ok=True)

WHITE_LAMP, RED_LAMP, AMBER = (0.92, 0.92, 0.86), (0.78, 0.04, 0.03), (0.95, 0.45, 0.04)
DARK, BLACK, CHROME, GRILLE = (0.05, 0.05, 0.055), (0.02, 0.02, 0.022), (0.72, 0.73, 0.75), (0.035, 0.035, 0.04)

# rules: (regex on "object|material", kind, colour) - the first that matches; colour None = the material's own,
# 'lamp' = white at the front half, red at the back
CARS = [
    dict(name='porsche911', file='porsche_blend/7d8918e6-porsche_blend/porsche_blend.blend', front='-y', length=4.52, paint=(0.86, 0.33, 0.04),
         rules=[(r'^(Plane\.03[34]|Sphere\.00[12])\|', 'drop', None),
                (r'^(Wheel|Circle\.00[1-4])', 'wheel', None),
                (r'^(Windows|Transparent)', 1, None),
                (r'^(Trim|SideSkirt|Underbody|Lights\.00[12])', 0, DARK),
                (r'^Signal', 2, AMBER), (r'^(Lights|Taillight|Fog)', 2, 'lamp'),
                (r'^(Body|Mirror)\|', 3, None)]),
    dict(name='audittrs', file='AudiTTRSgame-readyfbx/fbx/Audi_TT_RS.fbx', front='-y', length=4.19, paint=(0.55, 0.57, 0.6),
         rules=[(r'^(tire|wheel_disk|wheel_bolt|car_brake|Cylinder_low|Plane_low_Plane)', 'wheel', None),
                (r'^(front_window|back_window|lateral_window_low)', 1, None),
                (r'^(headlight_case|headlight_detail|light_[12]|emmision_part|tail_light_glass|taillight_part|inner_case_taillight)', 2, 'lamp'),
                (r'^(Car_body|back_bumper|lateral_mirror|door_handle|gas_tank)', 3, None),
                (r'^(audi_logo|ttrs_logo|muffler)', 0, CHROME),
                (r'^number_plate', 0, (0.92, 0.74, 0.08)),
                (r'.', 0, DARK)]),
    dict(name='maseratigt', file='Maserati_GT_FBX/baf04dc3-Maserati_GT_FBX/Maserati_GT.FBX', front='-y', length=4.88, paint=(0.06, 0.12, 0.32), mirror=True,
         rules=[(r'^(Tire|Rim|LugNuts|CenterBolt|Rotor|BrakeDisk)', 'wheel', None),
                (r'^(Window|Windshield|BackGlass)\|', 1, None),
                (r'^(Headlights?|HeadlightLense|BackLight)\|', 2, 'lamp'),
                (r'^(Body|Bumper_[FR]|Fender_F|Door|Hood|Trunk|Side_Mirror|Skirt)\|', 3, None),
                (r'^(DoorHandle|FrontGrill|Window_Seal|WindshieldTrim|Exhaust)', 0, CHROME),
                (r'^LicensePlate', 0, (0.92, 0.74, 0.08)),
                (r'.', 0, DARK)]),
    dict(name='jaguargt2', file='JaguarXKRGT2/bbd58bbe-JaguarXKRGT2/Jaguar XKR GT2.obj', front='-y', length=4.79, paint=(0.05, 0.27, 0.16),
         rules=[(r'\|.*(tire|wheel)', 'wheel', None),
                (r'^None_glass\.00[12]\|', 2, 'lamp'),
                (r'\|.*(glass|verre)', 1, None),
                (r'\|.*(lights|\(null\))', 2, 'lamp'),
                (r'\|.*(carbonfiber|noir_sale|undercarriage)', 0, DARK),
                (r'\|.*(black|noir)', 0, BLACK),
                (r'\|.*(chrome|miroir)', 0, CHROME),
                (r'\|.*grille', 0, GRILLE),
                (r'\|.*(blanc|badge)', 0, (0.85, 0.85, 0.82)),
                (r'\|.*(nodamage|Material\.004$)', 3, None),
                (r'.', 0, DARK)]),
    dict(name='gclass', file='bb6948c3-mercedes-benz_g-class_free_download.glb', front='-x', length=4.87, textured='MercedesGClass_Textures/f007896f-MercedesGClass_Textures/Standard00FF80_Base_Color.png',
         wheels=dict(wb=2.89, r=0.43, track=1.64), rules=[(r'.', 0, None)]),
]


def srgb(c):
    return tuple(float(x) ** (1 / 2.2) for x in c)


def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # (Blender 5.1's FBX importer sets a light property Cycles no longer has, so a file with lights in it, the F40's
    # showroom, fails to load: its lights are skipped)
    import io_scene_fbx.import_fbx as IF
    if not getattr(IF, '_lightsSafe', False):
        _bl = IF.blen_read_light
        def _safe(*a, **k):
            try: return _bl(*a, **k)
            except AttributeError: return None
        IF.blen_read_light = _safe; IF._lightsSafe = True
    ext = os.path.splitext(path)[1].lower()
    if ext == '.blend': bpy.ops.wm.open_mainfile(filepath=path)
    elif ext == '.fbx': bpy.ops.import_scene.fbx(filepath=path)
    elif ext == '.obj': bpy.ops.wm.obj_import(filepath=path)
    else: bpy.ops.import_scene.gltf(filepath=path)
    # (the importers hang the meshes under empties that carry the file's rotation and units: keep each mesh's world
    # transform before the empties go)
    for o in bpy.context.scene.objects:
        if o.type == 'MESH' and o.parent:
            mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH': bpy.data.objects.remove(o, do_unlink=True)


def base_colour(m):
    if m and m.use_nodes:
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED': return tuple(n.inputs['Base Color'].default_value[:3])
    if m: return tuple(m.diffuse_color[:3])
    return (0.5, 0.5, 0.5)


def bbox(o):
    ws = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return Vector([min(w[i] for w in ws) for i in range(3)]), Vector([max(w[i] for w in ws) for i in range(3)])


def mirror_halves(objs, span):
    """Parts that lie wholly on one side of x = 0 with no twin on the other side get one (a mirror modifier that the
    export didn't apply)."""
    tol = span * 0.02
    boxes = {o.name: bbox(o) for o in objs}
    out = []
    for o in objs:
        lo, hi = boxes[o.name]
        if not (hi.x < tol or lo.x > -tol): continue
        c, s = (lo + hi) / 2, hi - lo
        twin = any(p is not o and abs((boxes[p.name][0].x + boxes[p.name][1].x) / 2 + c.x) < tol and abs((boxes[p.name][0].y + boxes[p.name][1].y) / 2 - c.y) < tol
                   and abs((boxes[p.name][1] - boxes[p.name][0]).length - s.length) < tol * 2 for p in objs)
        if twin: continue
        m = o.copy(); m.data = o.data.copy(); m.name = o.name + '_mirror'
        bpy.context.scene.collection.objects.link(m)
        m.matrix_world = Matrix.Scale(-1, 4, (1, 0, 0)) @ o.matrix_world
        out.append(m)
    return out


def classify(rules, key):
    # (v1.4.3) a mirrored half (mirror_halves: '<part>_mirror') is sorted as the part it copies: before, the Maserati's
    # far side matched no rule, its doors, wing and half its bonnet came out as dark trim, never repainted
    key = re.sub(r'_mirror(?=\|)', '', key)
    for rx, kind, col in rules:
        if re.search(rx, key): return kind, col
    return 0, None


def main(cars=None):
    for cfg in (cars or CARS):
        load(os.path.join(SRC, cfg['file']))
        if cfg.get('prep'): cfg['prep']()   # (v0.98: a car whose parts need sorting out first, extras_blender.py)
        objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
        # drop whole objects the rules say aren't the car
        for o in list(objs):
            if all(classify(cfg['rules'], f"{o.name}|{(m.name if m else '')}")[0] == 'drop' for m in (o.data.materials or [None])):
                bpy.data.objects.remove(o, do_unlink=True)
        objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
        span = max((bbox(o)[1] - bbox(o)[0]).length for o in objs)
        if cfg.get('mirror'): objs += mirror_halves(objs, span)
        # decimate the dense parts so the whole car is near 14,000 triangles (wheels excluded: they're dropped)
        def body_faces(o):
            return sum(1 for p in o.data.polygons if classify(cfg['rules'], f"{o.name}|{(o.data.materials[p.material_index].name if o.data.materials and o.data.materials[p.material_index] else '')}")[0] != 'wheel')
        total = sum(body_faces(o) for o in objs)
        ratio = min(1.0, 14000 / max(1, total))
        if ratio < 1:
            for o in objs:
                n = len(o.data.polygons)
                if n > 300:
                    d = o.modifiers.new('dec', 'DECIMATE'); d.ratio = max(0.04, ratio * (1.0 if n < 3000 else 0.7))
        dg = bpy.context.evaluated_depsgraph_get()
        Ps, Ns, UVs, Ks, Cs = [], [], [], [], []
        for o in objs:
            ev = o.evaluated_get(dg); me = ev.to_mesh()
            me.calc_loop_triangles()
            M = o.matrix_world; R = M.to_3x3().inverted().transposed(); flip = M.determinant() < 0
            uvl = me.uv_layers.active.data if me.uv_layers.active else None
            V = np.array([(M @ v.co)[:] for v in me.vertices], dtype=np.float64)
            for t in me.loop_triangles:
                mat = o.data.materials[t.material_index] if o.data.materials and t.material_index < len(o.data.materials) else None
                kind, col = classify(cfg['rules'], f"{o.name}|{(mat.name if mat else '')}")
                if kind == 'drop': continue
                order = (0, 2, 1) if flip else (0, 1, 2)
                for k in order:
                    Ps.append(V[t.vertices[k]]); n = (R @ Vector(t.split_normals[k])).normalized(); Ns.append(tuple(n))
                    UVs.append(tuple(uvl[t.loops[k]].uv) if uvl else (0.0, 0.0))
                    Ks.append(-1 if kind == 'wheel' else kind)
                    c = col
                    if c is None: c = srgb(base_colour(mat)) if kind != 3 else cfg.get('paint', (0.5, 0.5, 0.5))
                    Cs.append((-1, -1, -1) if c == 'lamp' else c)
            ev.to_mesh_clear()
        P = np.array(Ps); K = np.array(Ks, dtype=np.int8)
        # the G-Class: wheels cut out of its single mesh by where they come from in the texture (its lower right: the
        # wheel and the tread), low down at the sides; the front pair finds the front axle (the spare wheel on the
        # tailgate, also from that part of the texture, sits high at the back) and the rear axle is a wheelbase behind
        if cfg.get('wheels'):
            lo, hi = P.min(0), P.max(0); ext = hi - lo; s = cfg['length'] / ext[0]; mid = (lo + hi) / 2
            UV = np.array(UVs); tri = P.reshape(-1, 3, 3).mean(1); tuv = UV.reshape(-1, 3, 2).mean(1)
            along = (tri[:, 0] - mid[0]) * s; up = (tri[:, 2] - lo[2]) * s; side = np.abs(tri[:, 1] - mid[1]) * s
            cand = (tuv[:, 0] > 0.55) & (tuv[:, 1] < 0.48) & (up < 0.95) & (side > 0.55)
            fr = cand & (along < 0); front = (along[fr].min() + along[fr].max()) / 2
            # (then everything inside either wheel's cylinder, out at the sides: tyre, rim and the inner faces)
            r = cfg['wheels']['r']
            wheel = np.zeros(len(tri), bool)
            for ax in (front, front + cfg['wheels']['wb']):
                wheel |= (np.hypot(along - ax, up - r) < r * 1.04) & (side > ext[1] * s / 2 - 0.5)
            K.reshape(-1, 3)[wheel] = -1
            print(cfg['name'], 'wheel triangles cut', int(wheel.sum()), 'of', len(tri), 'front axle', round(float(front), 2))
        np.savez_compressed(os.path.join(WORK, cfg['name'] + '.npz'), P=P.astype(np.float32), N=np.array(Ns, np.float32), UV=np.array(UVs, np.float32), K=K, C=np.array(Cs, np.float32))
        meta = {k: v for k, v in cfg.items() if k not in ('rules', 'file', 'prep')}
        json.dump(meta, open(os.path.join(WORK, cfg['name'] + '.json'), 'w'))
        print(cfg['name'], 'triangles', len(P) // 3, 'body', int((K >= 0).sum()) // 3)


if __name__ == '__main__':
    main()
