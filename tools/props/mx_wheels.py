# (v1.3.1) New wheels for the five dirt bikes (www/props/bikes/*.glb). Meshy's wheels were lumps cut out of its own
# scan (tools/props/meshy_game.py): not round (one measured 0.72 x 0.64 m), the knobs torn and the spokes only painted
# on, and they wobbled as they turned. These are modelled: a round tyre with three staggered rows of knobs, a rim, 36
# crossed spokes laced to a hub, a petal brake disc (and the sprocket on the back), each at the old wheel's axle and
# size, so carPhysics/glbBikes.js spin them about their own X as before. No textures: plain PBR materials, a few
# hundred triangles more than before.
#   python tools/props/mx_wheels.py -- www/props/bikes/mx_orange.glb [...]   (each file rewritten in place)
import bpy, bmesh, sys, math
from mathutils import Vector

# rim and hub colours for each bike (sRGB-ish linear values)
SKINS = {
    'mx_orange':    {'rim': (0.02, 0.02, 0.022), 'hub': (0.85, 0.28, 0.03), 'sprocket': (0.85, 0.28, 0.03)},
    'mx_green':     {'rim': (0.02, 0.02, 0.022), 'hub': (0.16, 0.55, 0.06), 'sprocket': (0.16, 0.55, 0.06)},
    'mx_redwhite':  {'rim': (0.02, 0.02, 0.022), 'hub': (0.62, 0.62, 0.64), 'sprocket': (0.62, 0.05, 0.04)},
    'mx_scrambler': {'rim': (0.05, 0.16, 0.48), 'hub': (0.62, 0.62, 0.64), 'sprocket': (0.62, 0.62, 0.64)},
    'mx_yellow':    {'rim': (0.72, 0.5, 0.12), 'hub': (0.02, 0.02, 0.022), 'sprocket': (0.72, 0.5, 0.12)},
}
SEG = 48   # segments round the tyre and rim

def mat(name, col, metal=0.0, rough=0.5):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    return m

def revolve(bm, prof, mi, smooth=True, seg=SEG, x0=0.0):
    """a ring: the profile [(x, r), ...] turned round the X axis"""
    rings = []
    for k in range(seg):
        a = k / seg * 2 * math.pi; c, s = math.cos(a), math.sin(a)
        rings.append([bm.verts.new((x0 + x, r * c, r * s)) for x, r in prof])
    for k in range(seg):
        A, B = rings[k], rings[(k + 1) % seg]
        for i in range(len(prof) - 1):
            f = bm.faces.new((A[i], A[i + 1], B[i + 1], B[i])); f.material_index = mi; f.smooth = smooth

def box(bm, c, u, v, w, mi):
    """a block: centre c, half axes u (across), v (round), w (out); its underside left open (it sits on the tyre)"""
    P = [c + su * u + sv * v + sw * w for sw in (-1, 1) for sv in (-1, 1) for su in (-1, 1)]
    V = [bm.verts.new(p) for p in P]
    # top (w+), four sides
    for q in ((4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)):
        f = bm.faces.new([V[i] for i in q]); f.material_index = mi; f.smooth = False

def prism(bm, a, b, rad, mi, n=4):
    """a spoke: a thin n-sided bar from a to b"""
    d = (b - a).normalized(); t = d.orthogonal().normalized(); t2 = d.cross(t)
    ra, rb = [], []
    for k in range(n):
        ang = k / n * 2 * math.pi; o = (t * math.cos(ang) + t2 * math.sin(ang)) * rad
        ra.append(bm.verts.new(a + o)); rb.append(bm.verts.new(b + o))
    for k in range(n):
        f = bm.faces.new((ra[k], ra[(k + 1) % n], rb[(k + 1) % n], rb[k])); f.material_index = mi; f.smooth = True

def petal_disc(bm, x, r_in, r_out, mi, petals=0, teeth=0, thick=0.004):
    """a flat ring at x across the wheel: a brake disc's wavy edge (petals) or a sprocket's teeth"""
    n = max(petals, teeth) * 4 if (petals or teeth) else SEG
    outer = []
    for k in range(n):
        a = k / n * 2 * math.pi
        if petals: r = r_out * (1 - 0.06 * (0.5 - 0.5 * math.cos(a * petals)))
        elif teeth: r = r_out * (1 + (0.07 if (k % 4) in (1, 2) else 0))
        else: r = r_out
        outer.append((r * math.cos(a), r * math.sin(a)))
    for side in (-1, 1):
        xs = x + side * thick / 2
        vo = [bm.verts.new((xs, p[0], p[1])) for p in outer]
        vi = [bm.verts.new((xs, r_in * math.cos(k / n * 2 * math.pi), r_in * math.sin(k / n * 2 * math.pi))) for k in range(n)]
        for k in range(n):
            q = (vo[k], vo[(k + 1) % n], vi[(k + 1) % n], vi[k]) if side > 0 else (vi[k], vi[(k + 1) % n], vo[(k + 1) % n], vo[k])
            f = bm.faces.new(q); f.material_index = mi; f.smooth = False
        if side > 0: top = vo
        else: bot = vo
    for k in range(n):   # the rim of the disc
        f = bm.faces.new((bot[k], bot[(k + 1) % n], top[(k + 1) % n], top[k])); f.material_index = mi; f.smooth = False

def wheel(name, R, front, mats):
    """R: the tyre's outside radius. Materials: 0 rubber, 1 rim, 2 spokes, 3 hub, 4 disc, 5 sprocket"""
    bm = bmesh.new()
    W = 0.088 if front else 0.112          # the tyre's section width
    Rrim = 0.267 if front else 0.241       # 21" front, 19" rear rims (bead radius)
    Rrim = min(Rrim, R - 0.07)
    h = R - 0.013 - Rrim                   # carcass height under the knobs
    hw = W / 2
    # the carcass: from the bead up the sidewall, round the shoulder, across the crown
    prof = [(-hw * 0.62, Rrim - 0.004), (-hw * 0.9, Rrim + h * 0.25), (-hw, Rrim + h * 0.55), (-hw * 0.93, Rrim + h * 0.82),
            (-hw * 0.6, Rrim + h * 0.97), (0, Rrim + h), (hw * 0.6, Rrim + h * 0.97), (hw * 0.93, Rrim + h * 0.82),
            (hw, Rrim + h * 0.55), (hw * 0.9, Rrim + h * 0.25), (hw * 0.62, Rrim - 0.004)]
    revolve(bm, prof, 0)
    # the knobs: a middle row and two shoulder rows, staggered, the shoulder ones canted out
    nk = 34 if front else 30
    kh = 0.0155 if front else 0.018
    for k in range(nk):
        for row in (-1, 0, 1):
            a = (k + (0.5 if row else 0)) / nk * 2 * math.pi
            rad = Vector((0, math.cos(a), math.sin(a))); tang = Vector((0, -math.sin(a), math.cos(a)))
            if row == 0:
                if k % 2 and not front: continue          # (the rear's middle row: every other one, a paddle-ish tread)
                c = Vector((0, 0, 0)) + rad * (Rrim + h + kh / 2 - 0.002)
                box(bm, c, Vector((1, 0, 0)) * (hw * 0.42), tang * 0.012, rad * (kh / 2), 0)
            else:
                ac = row * hw * 0.72
                c = Vector((ac, 0, 0)) + rad * (Rrim + h * 0.9 + kh / 2 - 0.003)
                out = (rad + Vector((row * 0.55, 0, 0))).normalized()
                box(bm, c, Vector((1, 0, 0)) * (hw * 0.3), tang * 0.0105, out * (kh / 2), 0)
    # the rim: a channel, its well facing the hub
    rw = W * 0.42
    rprof = [(-rw, Rrim - 0.002), (-rw, Rrim - 0.016), (-rw * 0.55, Rrim - 0.024), (rw * 0.55, Rrim - 0.024), (rw, Rrim - 0.016), (rw, Rrim - 0.002)]
    revolve(bm, rprof, 1)
    # the hub, its flanges
    revolve(bm, [(-0.06, 0.012), (-0.06, 0.03), (-0.045, 0.034), (-0.038, 0.05), (-0.03, 0.05), (-0.025, 0.033), (0.025, 0.033), (0.03, 0.05), (0.038, 0.05), (0.045, 0.034), (0.06, 0.03), (0.06, 0.012)], 3, seg=16)
    # 36 spokes, two crossed sets on each flange
    n = 36
    for k in range(n):
        side = 1 if k % 2 else -1
        a_rim = k / n * 2 * math.pi
        a_hub = a_rim + (1 if (k // 2) % 2 else -1) * 2 * math.pi / n * 3   # three-cross lacing
        p_rim = Vector((side * rw * 0.25, (Rrim - 0.022) * math.cos(a_rim), (Rrim - 0.022) * math.sin(a_rim)))
        p_hub = Vector((side * 0.034, 0.046 * math.cos(a_hub), 0.046 * math.sin(a_hub)))
        prism(bm, p_hub, p_rim, 0.0022, 2)
    # the brake disc (front: left side, big; rear: right side) and the rear sprocket (left)
    if front: petal_disc(bm, -0.068, 0.055, 0.135, 4, petals=12)
    else:
        petal_disc(bm, 0.068, 0.05, 0.12, 4, petals=10)
        petal_disc(bm, -0.07, 0.05, 0.112, 5, teeth=48, thick=0.006)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    return me

def process(path):
    skin = path.split('/')[-1][:-4]; S = SKINS[skin]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    sc = bpy.context.scene
    mats = [mat('tyre', (0.035, 0.035, 0.038), 0, 0.93), mat('rim_' + skin, S['rim'], 0.85, 0.32), mat('spoke', (0.75, 0.75, 0.77), 1.0, 0.3),
            mat('hub_' + skin, S['hub'], 0.8, 0.35), mat('disc', (0.6, 0.6, 0.62), 1.0, 0.25), mat('sprocket_' + skin, S['sprocket'], 0.85, 0.35)]
    body = sc.objects['body']
    for name in ('wheel_f', 'wheel_r'):
        old = sc.objects[name]
        # the old wheel's middle and size: its bounding box, in the bike's frame
        ws = [old.matrix_world @ Vector(c) for c in old.bound_box]
        lo = Vector((min(p.x for p in ws), min(p.y for p in ws), min(p.z for p in ws))); hi = Vector((max(p.x for p in ws), max(p.y for p in ws), max(p.z for p in ws)))
        # the axle: where the old one turned (its origin), kept so the bike sits and steers as before; the radius from
        # it down to the ground, so the bike stands on its tyres at the same height
        c = old.matrix_world.translation.copy()
        R = max(0.33, min(0.385, c.z - 0.004))   # (the bike's origin is on the ground)
        front = name == 'wheel_f'
        # the bits of the old hub and disc left in the body (inside the cut ring): gone, the new hub's there now
        bm = bmesh.new(); bm.from_mesh(body.data)
        inv = body.matrix_world.inverted(); lc = inv @ c
        # (and the shards of the old disc and spokes the first cut left straddling its edge: anything in the wheel's
        # own slot between the fork legs, inside the tyre)
        def gone(f):
            if not all(abs(v.co.x - lc.x) < 0.085 for v in f.verts): return False
            m = f.calc_center_median(); dy, dz = m.y - lc.y, m.z - lc.z; d = math.hypot(dy, dz)
            if abs(m.x - lc.x) < 0.07 and d < R * 1.02: return True
            # the old tread's knobs that stuck out past the new tyre (not up where the mudguard and the fork are, nor,
            # at the back, forward where the swingarm runs in)
            if abs(m.x - lc.x) < 0.095 and R * 0.8 < d < R * 1.13 and dz < R * 0.5 and (front or not (dy < 0 and abs(dz) < R * 0.35)):
                return all(abs(v.co.x - lc.x) < 0.1 for v in f.verts)
            return False
        dead = [f for f in bm.faces if gone(f)]
        bmesh.ops.delete(bm, geom=dead, context='FACES'); bm.to_mesh(body.data); bm.free()
        bpy.data.objects.remove(old)
        me = wheel(name, R, front, mats)
        ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); ob.location = c
        print(skin, name, 'r', round(R, 3), 'at', tuple(round(x, 3) for x in c), 'tris', sum(len(p.vertices) - 2 for p in me.polygons), 'body faces removed', len(dead))
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=88, export_apply=True)

for p in sys.argv[sys.argv.index('--') + 1:]: process(p)
