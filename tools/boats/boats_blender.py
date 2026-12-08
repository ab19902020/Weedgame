# (v1.4.9) The boats and the beach furniture, modelled in Blender (5.1 or later; made with the bpy 5.3 module):
#   www/props/boats/speedboat.glb  the boat you can drive (boat.js): a 7.6 m centre-console sports boat. A deep-V
#       hull lofted from its sections (21 degrees of deadrise at the transom, two lifting strakes a side, a reverse
#       chine, a fine raked bow), white gelcoat with a navy boot top and a teal sheer stripe, a rubbing strake; a teak
#       cockpit sole (a planked texture made here), moulded liner, foredeck with a stainless bow rail, nav lights;
#       the console with its raked, wrapped screen, a stainless grab rail, a chart plotter, the throttles and a wheel
#       (node 'wheel', turned about its own X), a leaning post, bow cushions round the forward cockpit, a stern bench;
#       twin 300 hp outboards on the transom (nodes 'prop_L', 'prop_R', spun about X).
#   www/props/boats/distant.glb    four boats for out at sea (distantBoats.js): 'yacht' (a 12 m sloop under sail),
#       'trawler' (an 18 m fishing boat), 'ferry' (a 64 m car ferry) and 'cargo' (a 130 m container ship). Plain
#       colours, a few hundred faces each: they're only ever seen from a long way off.
#   www/props/beach/beach.glb      deckchairs ('chair_a', 'chair_b', 'chair_c': a hardwood frame and a striped canvas
#       sling), parasols ('parasol_a', 'parasol_b') and a windbreak ('windbreak'), for the beaches (beachProps.js).
# Each model's bow (or front) points along +X in the game (Blender +X), up is +Y (Blender +Z), the water line or the
# ground at 0.
#   python tools/boats/boats_blender.py            (bpy from PyPI, or blender -b -P tools/boats/boats_blender.py)
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT_BOATS = os.path.join(ROOT, 'www', 'props', 'boats')
OUT_BEACH = os.path.join(ROOT, 'www', 'props', 'beach')

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, col, metal=0.0, rough=0.5, alpha=1.0, emit=None, tex=None):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: m.blend_method = 'BLEND'
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 2.0
    if tex is not None:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = tex
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m

def obj_from_bm(bm, name, mats, smooth_angle=35, parent=None, out=None, recalc=False):
    """out(centre) -> a direction each face should face (roughly): faces facing against it are turned round. recalc:
    each closed piece's faces turned to face out of it. (The game draws only the front of a face.)"""
    if recalc: bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    if out is not None:
        bm.normal_update()
        flip = [f for f in bm.faces if f.normal.dot(out(f.calc_center_median())) < 0]
        if flip: bmesh.ops.reverse_faces(bm, faces=flip)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    if smooth_angle is not None:
        try: me.set_sharp_from_angle(angle=math.radians(smooth_angle))
        except Exception: pass
    if parent: ob.parent = parent
    return ob

def empty(name, parent=None, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e); e.location = loc
    if parent: e.parent = parent
    return e

def loft(bm, rings, mids, closed=False, flip=False):
    """quads between consecutive rings of equal length; mids[i] the material of the strip from point i to i+1"""
    V = [[bm.verts.new(p) for p in r] for r in rings]
    n = len(rings[0])
    for k in range(len(V) - 1):
        A, B = V[k], V[k + 1]
        for i in range(n - (0 if closed else 1)):
            j = (i + 1) % n
            q = (A[i], A[j], B[j], B[i]) if not flip else (A[i], B[i], B[j], A[j])
            try:
                f = bm.faces.new(q); f.material_index = mids[i]
            except ValueError:
                pass
    return V

def rbox(bm, c, size, mi, bevel=0.0, segs=2):
    """a box centred at c, of size (sx, sy, sz), with its edges rounded; returns its vertices in bm"""
    tb = bmesh.new()
    r = bmesh.ops.create_cube(tb, size=1.0)
    bmesh.ops.scale(tb, vec=Vector(size), verts=r['verts'])
    if bevel > 0:
        bmesh.ops.bevel(tb, geom=list(tb.edges), offset=min(bevel, min(size) * 0.49), segments=segs, affect='EDGES', profile=0.5)
    bmesh.ops.translate(tb, vec=Vector(c), verts=list(tb.verts))
    vm = {v: bm.verts.new(v.co) for v in tb.verts}
    for f in tb.faces:
        try:
            nf = bm.faces.new([vm[v] for v in f.verts]); nf.material_index = mi
        except ValueError: pass
    out = list(vm.values()); tb.free()
    return out

def cyl(bm, p0, p1, r, mi, seg=12, r1=None, caps=True):
    """a tube from p0 to p1, radius r (r1 at p1)"""
    p0, p1 = Vector(p0), Vector(p1); ax = p1 - p0; L = ax.length
    if L < 1e-6: return
    z = ax.normalized(); x = z.orthogonal().normalized(); y = z.cross(x)
    r1 = r if r1 is None else r1
    A, B = [], []
    for k in range(seg):
        a = k / seg * 2 * math.pi; d = x * math.cos(a) + y * math.sin(a)
        A.append(bm.verts.new(p0 + d * r)); B.append(bm.verts.new(p1 + d * r1))
    for k in range(seg):
        f = bm.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k])); f.material_index = mi
    if caps:
        f = bm.faces.new(list(reversed(A))); f.material_index = mi
        f = bm.faces.new(B); f.material_index = mi

def tube_path(bm, pts, r, mi, seg=10):
    """a rail along a polyline, a short tube on each leg, a ball at each joint"""
    for a, b in zip(pts, pts[1:]): cyl(bm, a, b, r, mi, seg, caps=False)
    for p in pts:
        s = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=6, radius=r)
        bmesh.ops.translate(bm, vec=Vector(p), verts=s['verts'])
        for f in {f for v in s['verts'] for f in v.link_faces}: f.material_index = mi

def export(path, objs=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    kw = dict(filepath=path, export_format='GLB', export_apply=True, export_yup=True, export_cameras=False, export_lights=False)
    if objs is not None:
        for o in objs:
            o.select_set(True)
            for c in o.children_recursive: c.select_set(True)
        kw['use_selection'] = True
    bpy.ops.export_scene.gltf(**kw)
    print('wrote', os.path.relpath(path, ROOT), os.path.getsize(path), 'bytes')

# ======================================================================================== the speedboat
XS, XB = -3.6, 4.0          # transom, stem (m)
LEN = XB - XS
WL = 0.34                   # the static water line above the keel at the transom (everything is lowered by this)

def hull_at(x):
    """the hull's section at x: half beams and heights of the keel, chine and sheer"""
    t = (x - XS) / LEN
    u = max(0.0, (t - 0.48) / 0.52)
    sw = 1.25 * max(0.0, 1 - u ** 2.1) ** 0.62
    uc = min(1.0, u / 0.93)
    cw = 0.99 * max(0.0, 1 - uc ** 1.6) ** 0.85
    kz = 0.98 * u ** 2.25
    cz = max(kz + 0.02, 0.37 + 0.6 * u ** 1.7)
    sz = 1.12 + 0.30 * t ** 2.2
    return t, u, sw, cw, kz, cz, sz

# materials by index for the hull
H_BOTTOM, H_BOOT, H_WHITE, H_STRIPE, H_RUB, H_DECK, H_LINER, H_TEAK = range(8)

def hull_side(x):
    """the points of the hull's starboard (-Y) half, keel to the gunwale's inner edge, and each strip's material"""
    t, u, sw, cw, kz, cz, sz = hull_at(x)
    pts, mids = [], []
    def add(y, z, m):
        pts.append((y, z)); mids.append(m)
    pad = min(0.05, cw * 0.3)
    add(0.0, kz, H_BOTTOM); add(pad, kz + 0.004, H_BOTTOM)
    cwi = max(pad + 0.01, cw - 0.07)
    zb = lambda y: kz + (cz - kz) * (y - pad) / max(1e-4, cwi - pad)
    for f in (0.36, 0.68):           # the lifting strakes: a step out and down
        y = pad + (cwi - pad) * f
        add(y, zb(y), H_BOTTOM); add(y + 0.035 * (cw / 0.99), zb(y) - 0.006, H_BOTTOM)
    add(cwi, cz, H_BOTTOM)           # the reverse chine: a flat out to the side
    add(cw, cz - 0.004, H_BOTTOM)
    add(cw + 0.012, cz + 0.025, H_BOOT)
    side = lambda z: cw + 0.012 + (sw - cw - 0.012) * (z - cz - 0.025) / max(1e-4, sz - cz - 0.025)
    for z, m in ((WL + 0.09 + 0.06 * u, H_WHITE), (sz - 0.36, H_STRIPE), (sz - 0.24, H_WHITE)):
        z = max(z, cz + 0.03); add(side(z), z, m)
    add(sw, sz, H_RUB)
    add(sw + 0.035, sz + 0.005, H_RUB); add(sw + 0.035, sz + 0.06, H_RUB)
    add(sw, sz + 0.08, H_DECK)
    add(max(0.0, sw - 0.14), sz + 0.08, H_DECK)
    return pts, mids, (t, u, sw, cw, kz, cz, sz)

def hull_y(x, z):
    """the hull's outside half beam at height z (above the chine) at x"""
    pts = hull_side(x)[0]
    best = pts[0][0]
    for (y0, z0), (y1, z1) in zip(pts, pts[1:]):
        if z1 > z0 and z0 <= z <= z1: return y0 + (y1 - y0) * (z - z0) / (z1 - z0)
        if z1 <= z: best = y1
    return best

def stations(a, b, n, bunch=0.0):
    out = []
    for i in range(n + 1):
        f = i / n
        if bunch: f = 1 - (1 - f) ** (1 + bunch)
        out.append(a + (b - a) * f)
    return out

def to3(x, y, z, u, kz, sz):
    """a section point to 3D, the bow raked forward towards the sheer"""
    rake = 0.42 * u ** 3 * max(0.0, (z - kz) / max(1e-4, sz - kz))
    return (x + rake, y, z)

def speedboat():
    reset()
    root = empty('speedboat')
    # ---------------------------------------------------------------- materials
    teak = bpy.data.images.new('teak', 256, 256)
    px = []
    import random; rnd = random.Random(7)
    planks = 16
    tone = [rnd.uniform(0.82, 1.08) for _ in range(planks)]
    for j in range(256):
        p = j * planks // 256; inp = (j * planks) % 256
        seam = inp < 2
        for i in range(256):
            g = 0.5 + 0.5 * math.sin(i * 0.11 + p * 2.3 + math.sin(i * 0.031 + p) * 2.2)
            k = tone[p] * (0.86 + 0.14 * g)
            if seam: px += (0.03, 0.025, 0.02, 1.0)
            else: px += (0.42 * k, 0.24 * k, 0.11 * k, 1.0)
    teak.pixels.foreach_set(px); teak.pack()
    M = [mat('antifoul', (0.02, 0.05, 0.13), rough=0.7),
         mat('boot', (0.01, 0.03, 0.09), rough=0.3),
         mat('gelcoat', (0.93, 0.94, 0.95), rough=0.18),
         mat('stripe', (0.0, 0.32, 0.38), rough=0.2),
         mat('rubrail', (0.05, 0.05, 0.055), rough=0.45),
         mat('deck', (0.88, 0.89, 0.88), rough=0.55),
         mat('liner', (0.86, 0.87, 0.87), rough=0.35),
         mat('teak', (1, 1, 1), rough=0.75, tex=teak)]
    steel = mat('steel', (0.85, 0.86, 0.88), metal=1.0, rough=0.12)
    glass = mat('screen', (0.05, 0.08, 0.09), rough=0.05, alpha=0.4)
    vinylW = mat('vinyl', (0.86, 0.84, 0.78), rough=0.45)
    vinylB = mat('vinyl_navy', (0.02, 0.05, 0.12), rough=0.45)
    black = mat('black', (0.015, 0.015, 0.017), rough=0.35)
    glossB = mat('cowl', (0.012, 0.013, 0.016), rough=0.12)
    cowlW = mat('cowl_white', (0.9, 0.9, 0.9), rough=0.15)
    plotter = mat('plotter', (0.02, 0.06, 0.1), rough=0.05, emit=(0.06, 0.25, 0.4))
    red = mat('nav_red', (0.8, 0.02, 0.02), emit=(1, 0.05, 0.03))
    green = mat('nav_green', (0.02, 0.7, 0.1), emit=(0.05, 1, 0.2))
    prop = mat('prop', (0.7, 0.7, 0.72), metal=1.0, rough=0.25)

    # ---------------------------------------------------------------- the hull
    bm = bmesh.new()
    xs = stations(XS, XB, 64, bunch=0.6)
    rings = []
    secs = []
    for x in xs:
        pts, mids, sec = hull_side(x)
        t, u, sw, cw, kz, cz, sz = sec
        # the port half mirrored, then the starboard half: one ring from the port gunwale round the keel to starboard's
        full = [(-y, z) for y, z in reversed(pts[1:])] + pts
        fm = list(reversed(mids[:-1])) + mids[:-1]
        rings.append([to3(x, -y, z, u, kz, sz) for y, z in full])
        secs.append(fm)
    V = loft(bm, rings, secs[0], flip=True)
    # the transom: closed from the keel up to the deck edge, each side
    A = V[0]; n = len(A); mid = n // 2
    tr = [A[i] for i in range(n)]
    try:
        f = bm.faces.new(tr); f.material_index = H_WHITE
    except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.003)   # (the stem, where the sections close up)
    hull = obj_from_bm(bm, 'hull', M, parent=root, out=lambda c: Vector((-1.0 if c.x < XS + 0.02 else max(0.0, c.x - 1.5), c.y, (c.z - 0.9) * 0.5)))   # (out: aft at the transom, forward round the bow, else sideways and down)

    # ---------------------------------------------------------------- deck, cockpit liner and sole
    bm = bmesh.new()
    XA, XC = -2.95, 2.45          # the cockpit runs from the aft deck to the foredeck
    FZ = 0.62                      # its sole
    def inner(x):
        t, u, sw, cw, kz, cz, sz = hull_at(x)
        return max(0.0, sw - 0.14), sz + 0.08, u, kz, sz
    # aft deck (over the engine well and the bench's back)
    ra = []
    for x in stations(XS, XA, 3):
        w, z, u, kz, sz = inner(x)
        ra.append([(x, -w, z), (x, 0, z + 0.02), (x, w, z)])
    loft(bm, ra, [H_DECK, H_DECK], flip=False)
    # the cockpit: liner down from the gunwale, the teak sole across
    rc = []
    for x in stations(XA, XC, 24):
        w, z, u, kz, sz = inner(x)
        wl = max(0.05, min(w - 0.04, hull_y(x, FZ) - 0.07))
        rc.append([(x, -w, z), (x, -wl, FZ), (x, -wl * 0.5, FZ), (x, 0, FZ), (x, wl * 0.5, FZ), (x, wl, FZ), (x, w, z)])
    loft(bm, rc, [H_LINER, H_TEAK, H_TEAK, H_TEAK, H_TEAK, H_LINER], flip=False)
    # foredeck: a crowned deck forward of the cockpit
    rf = []
    for x in stations(XC, XB - 0.02, 14):
        w, z, u, kz, sz = inner(x)
        rake = 0.42 * u ** 3
        rf.append([(x + rake, -w, z), (x + rake, -w * 0.5, z + 0.05), (x + rake, 0, z + 0.07), (x + rake, w * 0.5, z + 0.05), (x + rake, w, z)])
    loft(bm, rf, [H_DECK] * 4, flip=False)
    # bulkheads: the cockpit's ends
    for x, s in ((XA, 1), (XC, -1)):
        w, z, u, kz, sz = inner(x); wl = max(0.05, min(w - 0.04, hull_y(x, FZ) - 0.07))
        top = z + (0.02 if s > 0 else 0.07)
        pts = [(x, -w, z), (x, -wl, FZ), (x, wl, FZ), (x, w, z), (x, 0, top)]
        vs = [bm.verts.new(p) for p in pts]
        f = bm.faces.new(vs if s < 0 else list(reversed(vs))); f.material_index = H_LINER
    deck = obj_from_bm(bm, 'deck', M, parent=root, out=lambda c: Vector((-c.x * 0.3, -c.y, 0.3)))
    for p in deck.data.polygons:
        if p.material_index == H_TEAK: pass
    # teak UVs: planar, along the boat, 2 m to the texture (planks 12.5 cm)
    me = deck.data; uv = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (co.x * 0.5, co.y * 0.5)

    # ---------------------------------------------------------------- the console
    bm = bmesh.new()
    MI = {'liner': 0, 'glass': 1, 'steel': 2, 'black': 3, 'plotter': 4, 'vinyl': 5, 'navy': 6, 'teak': 7}
    cx0, cx1, cw2 = -0.62, 0.42, 0.46
    prof = [(cx1, FZ), (cx1 - 0.08, 1.12), (cx0 + 0.42, 1.48), (cx0 + 0.02, 1.36), (cx0, 1.30), (cx0 - 0.02, FZ)]
    ring = lambda y: [(x, y, z) for x, z in prof]
    Vc = loft(bm, [ring(-cw2), ring(cw2)], [MI['liner']] * 6, closed=True, flip=True)
    for side, s in ((Vc[0], 1), (Vc[1], -1)):
        f = bm.faces.new(side if s < 0 else list(reversed(side))); f.material_index = MI['liner']
    # the dash: the plotter screen and a black panel
    rbox(bm, (cx0 + 0.21, 0.08, 1.425), (0.2, 0.46, 0.02), MI['black'], 0.005, 1)
    vs = rbox(bm, (cx0 + 0.205, 0.08, 1.43), (0.17, 0.34, 0.01), MI['plotter'])
    for v in vs: v.co = (Matrix.Translation((cx0 + 0.21, 0.08, 1.42)) @ Matrix.Rotation(-0.29, 4, 'Y') @ Matrix.Translation(-Vector((cx0 + 0.21, 0.08, 1.42)))) @ v.co
    # the throttles, to starboard of the wheel
    for k, y in enumerate((-0.27, -0.33)):
        cyl(bm, (cx0 + 0.2, y, 1.42), (cx0 + 0.06, y, 1.56), 0.012, MI['steel'], 8)
        s = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=0.03)
        bmesh.ops.translate(bm, vec=Vector((cx0 + 0.06, y, 1.57)), verts=s['verts'])
        for f in {f for v in s['verts'] for f in v.link_faces}: f.material_index = MI['black']
    # the screen: raked back, wrapped round the console's sides; a stainless rail along its top
    gl = []
    for k in range(13):
        a = (k / 12 - 0.5) * 2.2
        y = math.sin(a) * 0.56; xb = cx0 + 0.44 - (1 - math.cos(a)) * 0.34
        gl.append([(xb, y, 1.47), (xb - 0.26, y * 1.02, 1.92)])
    V2 = [[bm.verts.new(p) for p in r] for r in gl]
    for k in range(12):
        f = bm.faces.new((V2[k][0], V2[k + 1][0], V2[k + 1][1], V2[k][1])); f.material_index = MI['glass']
    tube_path(bm, [g[1] for g in gl[::2]] + [gl[-1][1]], 0.014, MI['steel'], 8)
    # the grab rail round the console's front and sides
    rail = [(cx0 + 0.05, -cw2 - 0.06, 1.2), (cx1 - 0.1, -cw2 - 0.06, 1.05), (cx1 + 0.04, -0.2, 1.0), (cx1 + 0.04, 0.2, 1.0), (cx1 - 0.1, cw2 + 0.06, 1.05), (cx0 + 0.05, cw2 + 0.06, 1.2)]
    tube_path(bm, rail, 0.016, MI['steel'], 8)
    for p in (rail[0], rail[2], rail[3], rail[5]):
        cyl(bm, p, (p[0] - (0.0 if abs(p[1]) < 0.3 else 0.0), p[1] * 0.92, p[2] - 0.12), 0.012, MI['steel'], 8, caps=False)
    # the leaning post: a pedestal and a bolster with a backrest, a footrest
    lx = -1.32
    rbox(bm, (lx, 0, FZ + 0.35), (0.36, 0.7, 0.7), MI['liner'], 0.05, 2)
    rbox(bm, (lx, 0, FZ + 0.79), (0.42, 0.86, 0.18), MI['vinyl'], 0.06, 3)
    rbox(bm, (lx - 0.2, 0, FZ + 1.08), (0.14, 0.84, 0.42), MI['vinyl'], 0.05, 3)
    rbox(bm, (lx - 0.24, 0, FZ + 0.95), (0.1, 0.86, 0.08), MI['navy'], 0.03, 2)
    tube_path(bm, [(lx + 0.22, -0.4, FZ + 0.18), (lx + 0.32, -0.4, FZ + 0.18), (lx + 0.32, 0.4, FZ + 0.18), (lx + 0.22, 0.4, FZ + 0.18)], 0.014, MI['steel'], 8)
    # the console seat in front (a cooler with a cushion)
    rbox(bm, (cx1 + 0.42, 0, FZ + 0.24), (0.5, 0.72, 0.48), MI['liner'], 0.05, 2)
    rbox(bm, (cx1 + 0.42, 0, FZ + 0.53), (0.52, 0.74, 0.1), MI['vinyl'], 0.04, 3)
    cmats = [M[H_LINER], glass, steel, black, plotter, vinylW, vinylB, M[H_TEAK]]
    console = obj_from_bm(bm, 'console', cmats, parent=root, recalc=True)

    # the wheel: its own node, turned about its own X (along the column) by the game
    bm = bmesh.new()
    R = 0.19
    tor = bmesh.ops.create_circle(bm, segments=1, radius=0.01)   # (placeholder, replaced below)
    bm.clear()
    seg = 28
    rings = []
    for k in range(seg):
        a = k / seg * 2 * math.pi
        c = Vector((0, math.cos(a) * R, math.sin(a) * R))
        d = Vector((0, math.cos(a), math.sin(a)))
        rings.append([c + d * 0.016 * math.cos(b) + Vector((0.016 * math.sin(b), 0, 0)) for b in [j / 8 * 2 * math.pi for j in range(8)]])
    loft(bm, rings + [rings[0]], [0] * 8, closed=True)
    for k in range(3):
        a = k / 3 * 2 * math.pi + math.pi / 2
        cyl(bm, (0, 0, 0), (0, math.cos(a) * R, math.sin(a) * R), 0.011, 1, 8, caps=False)
    cyl(bm, (0.02, 0, 0), (-0.04, 0, 0), 0.04, 0, 12)
    cyl(bm, (0.0, 0, 0), (0.16, 0, 0), 0.022, 1, 10)
    wheel = obj_from_bm(bm, 'wheel', [black, steel], parent=root, recalc=True)
    wheel.location = (cx0 + 0.04, 0.12, 1.44)
    wheel.rotation_euler = (0, -0.62, 0)     # the column tipped back towards the driver

    # ---------------------------------------------------------------- cushions, bow rail, cleats, lights
    bm = bmesh.new()
    CI = {'vinyl': 0, 'navy': 1, 'steel': 2, 'red': 3, 'green': 4, 'liner': 5}
    # bow seats: along each side of the forward cockpit and across its front
    for s in (-1, 1):
        for x0, x1 in ((1.15, 1.8), (1.8, 2.42)):
            xm = (x0 + x1) / 2; w = inner(xm)[0] - 0.04
            # (the base kept inside the liner where the hull narrows down towards the sole)
            wb = hull_y(x1, FZ) - 0.08
            rbox(bm, (xm, s * (wb - 0.2), FZ + 0.3), (x1 - x0 - 0.02, 0.4, 0.6), CI['liner'], 0.03, 1)
            rbox(bm, (xm, s * (w - 0.26), FZ + 0.66), (x1 - x0 - 0.04, 0.46, 0.12), CI['vinyl'], 0.045, 3)
            rbox(bm, (xm, s * (w - 0.03), FZ + 0.88), (x1 - x0 - 0.05, 0.08, 0.34), CI['vinyl'], 0.035, 2)
    # the stern bench across the cockpit's back, with a navy piping band
    w = inner(XA + 0.3)[0] - 0.05
    rbox(bm, (XA + 0.28, 0, FZ + 0.25), (0.5, 2 * w - 0.05, 0.5), CI['liner'], 0.03, 1)
    rbox(bm, (XA + 0.3, 0, FZ + 0.56), (0.52, 2 * w - 0.1, 0.13), CI['vinyl'], 0.05, 3)
    rbox(bm, (XA + 0.06, 0, FZ + 0.86), (0.12, 2 * w - 0.12, 0.42), CI['vinyl'], 0.045, 3)
    rbox(bm, (XA + 0.1, 0, FZ + 0.68), (0.06, 2 * w - 0.1, 0.06), CI['navy'], 0.02, 2)
    # the bow rail: stanchions up off the foredeck edge, a rail round the bow
    pts_s, pts_p = [], []
    for x in (2.2, 2.8, 3.3, 3.75):
        w, z, u, kz, sz = inner(x); rake = 0.42 * u ** 3
        for s, L in ((-1, pts_s), (1, pts_p)):
            b = (x + rake, s * (w + 0.08), z); t = (x + rake, s * (w + 0.06), z + 0.42)
            cyl(bm, b, t, 0.012, CI['steel'], 8, caps=False); L.append(t)
    tip = (XB + 0.42 - 0.02, 0, inner(XB - 0.02)[1] + 0.44)
    tube_path(bm, pts_s + [tip] + list(reversed(pts_p)), 0.015, CI['steel'], 8)
    # cleats: at the bow and each quarter
    for x, y in ((3.2, 0.0), (-3.35, -1.0), (-3.35, 1.0), (0.9, -1.1), (0.9, 1.1)):
        w, z, u, kz, sz = inner(x); y = max(-w + 0.06, min(w - 0.06, y))
        rbox(bm, (x + 0.42 * u ** 3, y, z + 0.035), (0.2, 0.035, 0.03), CI['steel'], 0.012, 1)
        rbox(bm, (x + 0.42 * u ** 3, y, z + 0.012), (0.06, 0.03, 0.03), CI['steel'], 0.008, 1)
    # nav lights: red to port (+Y, the left looking forward), green to starboard, on the hull's shoulders
    for s, mi in ((1, CI['red']), (-1, CI['green'])):
        x = 2.9; t, u, sw, cw, kz, cz, sz = hull_at(x)
        rbox(bm, (x + 0.42 * u ** 3, s * (sw + 0.005), sz - 0.12), (0.14, 0.03, 0.06), mi, 0.01, 1)
    # the stern light post on the aft deck
    cyl(bm, (-3.3, 0, inner(-3.3)[1]), (-3.3, 0, inner(-3.3)[1] + 0.9), 0.014, CI['steel'], 8)
    s = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=0.035)
    bmesh.ops.translate(bm, vec=Vector((-3.3, 0, inner(-3.3)[1] + 0.92)), verts=s['verts'])
    for f in {f for v in s['verts'] for f in v.link_faces}: f.material_index = CI['liner']
    fit = obj_from_bm(bm, 'fittings', [vinylW, vinylB, steel, red, green, M[H_LINER]], parent=root)

    # ---------------------------------------------------------------- twin outboards
    for side, ys in (('L', 0.46), ('R', -0.46)):
        bm = bmesh.new()
        OI = {'cowl': 0, 'white': 1, 'black': 2, 'steel': 3}
        ox = XS - 0.42
        # the bracket to the transom
        rbox(bm, (XS - 0.12, ys, 0.95), (0.24, 0.24, 0.32), OI['black'], 0.02, 1)
        # the cowling: a rounded block, glossy black over a white lower cowl
        vs = rbox(bm, (ox - 0.04, ys, 1.58), (0.82, 0.5, 0.56), OI['cowl'], 0.17, 4)
        for v in vs:
            if v.co.z > 1.6: v.co.x += (v.co.z - 1.6) * -0.25     # (the top swept back)
        rbox(bm, (ox, ys, 1.2), (0.74, 0.46, 0.26), OI['white'], 0.07, 3)
        # the midsection and the lower unit: the gearcase torpedo, the anti-cavitation plate, the skeg
        vs = rbox(bm, (ox + 0.06, ys, 0.62), (0.3, 0.15, 0.9), OI['cowl'], 0.05, 2)
        for v in vs:
            k = (v.co.z - 0.17) / 0.9          # (narrower and further aft lower down: a raked leg)
            v.co.y = ys + (v.co.y - ys) * (0.75 + 0.35 * k); v.co.x += (1 - k) * 0.05
        rbox(bm, (ox + 0.02, ys, 0.98), (0.4, 0.22, 0.12), OI['white'], 0.03, 2)
        rbox(bm, (ox + 0.02, ys, 0.06), (0.5, 0.36, 0.025), OI['black'], 0.01, 1)
        rbox(bm, (ox + 0.06, ys, -0.12), (0.22, 0.09, 0.34), OI['black'], 0.03, 2)
        cyl(bm, (ox - 0.24, ys, -0.34), (ox + 0.3, ys, -0.34), 0.085, OI['black'], 14, r1=0.06)
        vs = rbox(bm, (ox + 0.05, ys, -0.52), (0.36, 0.035, 0.24), OI['black'], 0.012, 1)
        for v in vs:
            if v.co.z < -0.5: v.co.x -= 0.08
        mot = obj_from_bm(bm, 'outboard_' + side, [glossB, cowlW, black, steel], parent=root)
        # the propeller: three blades on a hub, spun about X
        bm = bmesh.new()
        cyl(bm, (0.0, 0, 0), (-0.16, 0, 0), 0.052, 0, 12, r1=0.03)
        for k in range(3):
            a = k / 3 * 2 * math.pi
            vs = rbox(bm, (0, 0, 0.13), (0.03, 0.17, 0.18), 0, 0.03, 2)
            for v in vs:
                # twisted blades, swept round
                tw = 0.55 + 0.4 * (v.co.z / 0.22)
                v.co = Matrix.Rotation(tw, 4, 'Z') @ v.co
                v.co = Matrix.Rotation(a, 4, 'X') @ v.co
                v.co.x -= 0.07
        pr = obj_from_bm(bm, 'prop_' + side, [prop], parent=root)
        pr.location = (ox - 0.27, ys, -0.34)

    # everything down to the water line
    root.location = (0, 0, -WL)
    export(os.path.join(OUT_BOATS, 'speedboat.glb'))

# ======================================================================================== boats out at sea
def solid_hull(bm, L, B, D, mi_bot, mi_top, rake=0.3, sheer=0.0, wl=0.4, fine=0.35, transom=0.8, mi_band=None, band=None):
    """a simple ship's hull: L long, B beam, D deep from keel to deck; the bow fine, the stern near square"""
    n = 12
    rings = []
    for i in range(n + 1):
        t = i / n; x = -L / 2 + L * t
        u = min(1.0, max(0.0, (t - (1 - fine)) / fine))
        w = B / 2 * max(0.02, (1 - u ** 1.8) ** 0.6) * (transom + (1 - transom) * min(1, t * 4))
        kz = D * 0.25 * u ** 2
        sz = D + sheer * u ** 2
        r = 0.42 * D * rake * u ** 2
        pts = [(x, 0, kz), (x, -w * 0.7, kz + 0.04 * D), (x, -w, D * 0.35), (x, -w, wl), (x, -w, sz)]
        if band: pts.insert(4, (x, -w, band))
        full = [(p[0] + r * (p[2] - kz) / D, -p[1], p[2]) for p in reversed(pts[1:])] + [(p[0] + r * (p[2] - kz) / D, p[1], p[2]) for p in pts]
        rings.append(full)
    m = len(pts) - 1
    mids = []
    for k in range(m):
        z = pts[k + 1][2]
        mids.append(mi_bot if z <= wl + 1e-3 else (mi_band if (band and mi_band is not None and z <= band + 1e-3 and z > wl + 1e-3) else mi_top))
    mids = list(reversed(mids)) + mids
    V = loft(bm, rings, mids, flip=True)
    # deck and transom
    for ring, rev in ((V[0], False), ):
        f = bm.faces.new(ring if not rev else list(reversed(ring))); f.material_index = mi_top
    top = [r[0] for r in V] + [r[-1] for r in reversed(V)]
    try:
        f = bm.faces.new(top); f.material_index = mi_top
    except ValueError: pass

def distant():
    reset()
    W = mat('d_white', (0.88, 0.88, 0.86), rough=0.4)
    RD = mat('d_red', (0.45, 0.04, 0.03), rough=0.6)
    NV = mat('d_navy', (0.03, 0.06, 0.16), rough=0.5)
    BL = mat('d_blue', (0.05, 0.2, 0.45), rough=0.5)
    DK = mat('d_dark', (0.06, 0.06, 0.07), rough=0.6)
    SL = mat('d_sail', (0.95, 0.94, 0.9), rough=0.8)
    GL = mat('d_glass', (0.03, 0.05, 0.07), rough=0.1)
    OR = mat('d_orange', (0.75, 0.25, 0.03), rough=0.6)
    YL = mat('d_yellow', (0.75, 0.55, 0.05), rough=0.6)
    GR = mat('d_green', (0.06, 0.3, 0.12), rough=0.6)
    GY = mat('d_grey', (0.45, 0.46, 0.47), rough=0.6)
    ML = [W, RD, NV, BL, DK, SL, GL, OR, YL, GR, GY]
    I = {m.name: k for k, m in enumerate(ML)}
    objs = []
    # the yacht: a 12 m sloop, a cabin top, mast and boom, mainsail and genoa (the sails one sided: drawn both sides)
    bm = bmesh.new()
    solid_hull(bm, 12, 3.8, 1.9, I['d_navy'], I['d_white'], rake=0.8, wl=0.5, fine=0.45, transom=0.75)
    rbox(bm, (-0.6, 0, 2.2), (4.2, 2.4, 0.6), I['d_white'], 0.2, 1)
    rbox(bm, (-0.4, 0, 2.22), (3.6, 2.42, 0.18), I['d_glass'])
    cyl(bm, (0.6, 0, 2.4), (0.6, 0, 17.5), 0.09, I['d_grey'], 6, r1=0.06)
    cyl(bm, (0.6, 0, 3.2), (-4.6, 0, 3.2), 0.07, I['d_grey'], 6)
    v = [bm.verts.new(p) for p in ((0.45, 0, 3.3), (0.45, 0, 17.0), (-4.5, 0, 3.3))]
    f = bm.faces.new(v); f.material_index = I['d_sail']
    v = [bm.verts.new(p) for p in ((5.9, 0, 2.1), (0.8, 0.3, 15.5), (0.4, 0.9, 2.6))]
    f = bm.faces.new(v); f.material_index = I['d_sail']
    objs.append(obj_from_bm(bm, 'yacht', ML, smooth_angle=30))
    # the trawler: an 18 m fishing boat, a wheelhouse forward, a gantry aft, a mast
    bm = bmesh.new()
    solid_hull(bm, 18, 5.6, 3.6, I['d_red'], I['d_blue'], rake=0.5, sheer=1.2, wl=1.4, fine=0.4, transom=0.85, mi_band=I['d_white'], band=1.9)
    rbox(bm, (2.6, 0, 5.0), (4.4, 4.0, 2.8), I['d_white'], 0.15, 1)
    rbox(bm, (3.0, 0, 6.1), (3.6, 4.05, 0.7), I['d_glass'])
    rbox(bm, (2.6, 0, 6.55), (4.6, 4.2, 0.2), I['d_white'])
    cyl(bm, (3.0, 0, 6.6), (3.0, 0, 13.0), 0.14, I['d_white'], 6)
    cyl(bm, (3.0, -1.4, 10.5), (3.0, 1.4, 10.5), 0.07, I['d_white'], 6)
    for s in (-1, 1): cyl(bm, (-7.2, s * 2.3, 3.6), (-7.2, s * 2.1, 10.0), 0.18, I['d_orange'], 6)
    cyl(bm, (-7.2, -2.1, 10.0), (-7.2, 2.1, 10.0), 0.18, I['d_orange'], 6)
    rbox(bm, (-4.0, 0, 4.0), (3.0, 3.0, 0.8), I['d_green'], 0.05, 1)
    objs.append(obj_from_bm(bm, 'trawler', ML, smooth_angle=30))
    # the car ferry: 64 m, a white hull with a blue band, two decks of windows, the bridge, a funnel
    bm = bmesh.new()
    solid_hull(bm, 64, 14, 7.5, I['d_navy'], I['d_white'], rake=0.5, sheer=1.0, wl=3.0, fine=0.3, transom=0.95, mi_band=I['d_blue'], band=4.4)
    rbox(bm, (-2, 0, 10.5), (46, 13.0, 6.0), I['d_white'], 0.4, 1)
    for z in (9.2, 12.0): rbox(bm, (-2, 0, z), (45, 13.05, 1.0), I['d_glass'])
    rbox(bm, (14, 0, 15.0), (8, 13.6, 3.0), I['d_white'], 0.3, 1)
    rbox(bm, (17.5, 0, 15.6), (1.6, 13.7, 1.2), I['d_glass'])
    vs = rbox(bm, (-12, 0, 17.0), (6, 4.4, 7.0), I['d_white'], 0.6, 1)
    rbox(bm, (-12.4, 0, 20.0), (6.2, 4.5, 1.6), I['d_blue'], 0.2, 1)
    rbox(bm, (-12.6, 0, 21.2), (5.6, 4.0, 0.8), I['d_dark'], 0.2, 1)
    cyl(bm, (16, 0, 16.5), (16, 0, 23), 0.2, I['d_white'], 6)
    objs.append(obj_from_bm(bm, 'ferry', ML, smooth_angle=30))
    # the container ship: 130 m, a dark hull over red, stacks of containers, the accommodation block and bridge aft
    bm = bmesh.new()
    solid_hull(bm, 130, 22, 12, I['d_red'], I['d_dark'], rake=0.6, sheer=2.0, wl=6.0, fine=0.28, transom=0.92)
    cols = [I['d_red'], I['d_blue'], I['d_orange'], I['d_green'], I['d_grey'], I['d_yellow'], I['d_white']]
    import random; rnd = random.Random(3)
    for k in range(14):
        x = 46 - k * 6.6
        if -44 < x < -30: continue
        for j in range(4):
            y = -7.5 + j * 5
            hgt = rnd.randint(2, 5) * 2.6
            rbox(bm, (x, y, 12 + hgt / 2), (6.0, 4.6, hgt), cols[rnd.randrange(len(cols))])
    rbox(bm, (-46, 0, 22), (10, 20, 20), I['d_white'], 0.3, 1)
    for z in (17, 21, 25, 29): rbox(bm, (-46, 0, z), (10.1, 20.1, 0.9), I['d_glass'])
    rbox(bm, (-43, 0, 32.5), (6, 26, 2.2), I['d_white'], 0.2, 1)
    rbox(bm, (-40.1, 0, 32.6), (0.4, 26.1, 1.1), I['d_glass'])
    rbox(bm, (-52, 0, 34), (4, 4, 10), I['d_dark'], 0.4, 1)
    rbox(bm, (-52, 0, 36.5), (4.1, 4.1, 2.0), I['d_red'])
    cyl(bm, (-44, 0, 33.6), (-44, 0, 40), 0.3, I['d_white'], 6)
    objs.append(obj_from_bm(bm, 'cargo', ML, smooth_angle=30))
    for k, o in enumerate(objs): o.location = (0, k * 200, 0)
    export(os.path.join(OUT_BOATS, 'distant.glb'))

# ======================================================================================== the beach furniture
def beach():
    reset()
    wood = mat('b_wood', (0.38, 0.22, 0.1), rough=0.65)
    alum = mat('b_alum', (0.8, 0.8, 0.82), metal=0.9, rough=0.3)
    SCH = {'a': ((0.75, 0.05, 0.05), (0.92, 0.9, 0.86)), 'b': ((0.03, 0.18, 0.55), (0.92, 0.9, 0.86)), 'c': ((0.9, 0.55, 0.05), (0.05, 0.45, 0.4))}
    objs = []
    x0 = 0
    for key, (c1, c2) in SCH.items():
        bm = bmesh.new()
        m1, m2 = mat('b_' + key + '1', c1, rough=0.85), mat('b_' + key + '2', c2, rough=0.85)
        W = 0.29   # half the width between the frame's rails
        # the frame, side on: the long rail from the front foot up to the top of the back, the back leg, the seat rail
        foot, top = Vector((0.42, 0, 0.0)), Vector((-0.42, 0, 0.98))
        back0, back1 = Vector((-0.38, 0, 0.0)), Vector((0.06, 0, 0.52))
        seat0, seat1 = Vector((0.5, 0, 0.36)), Vector((-0.18, 0, 0.42))
        for s in (-1, 1):
            off = Vector((0, s * W, 0)); off2 = Vector((0, s * (W + 0.035), 0)); off3 = Vector((0, s * (W + 0.07), 0))
            for a, b, o in ((foot, top, off), (back0, back1, off2), (seat0, seat1, off3)):
                d = (b - a).normalized(); n = Vector((-d.z, 0, d.x))
                vs = rbox(bm, (0, 0, 0), ((b - a).length, 0.022, 0.04), 0, 0.006, 1)
                M4 = Matrix.Translation((a + b) / 2 + o) @ Matrix.Rotation(math.atan2(-d.z, d.x), 4, 'Y')
                for v in vs: v.co = M4 @ v.co
        # cross bars: at the top, the foot of the sling, the back leg's top, the seat rail's front
        for p, w in ((top + Vector((0.02, 0, -0.02)), W + 0.03), (Vector((0.28, 0, 0.36)), W + 0.03), (back1, W + 0.06), (seat0, W + 0.09)):
            cyl(bm, (p.x, -w, p.z), (p.x, w, p.z), 0.016, 0, 8)
        # the canvas sling: from the top bar down to the bar at the front, sagging; striped across its width
        nl, nw = 12, 7
        A, B = top + Vector((0.01, 0, -0.03)), Vector((0.28, 0, 0.33))
        grid = []
        for i in range(nl + 1):
            t = i / nl; p = A.lerp(B, t)
            sag = math.sin(t * math.pi) * 0.17
            row = []
            for j in range(nw + 1):
                y = -W + 2 * W * j / nw
                sy = 1 - (y / W) ** 2
                row.append(bm.verts.new((p.x - sag * 0.55 - 0.03 * sy * math.sin(t * math.pi), y, p.z - sag - 0.025 * sy)))
            grid.append(row)
        for i in range(nl):
            for j in range(nw):
                f = bm.faces.new((grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j])); f.material_index = 1 if j % 2 == 0 else 2
        o = obj_from_bm(bm, 'chair_' + key, [wood, m1, m2], smooth_angle=50)
        # (the sling's two sides: double sided in the game)
        o.location = (x0, 0, 0); x0 += 2; objs.append(o)
    # parasols: a pole, ten panels in alternate colours, a valance, a finial
    for key, (c1, c2) in (('a', SCH['a']), ('b', SCH['b'])):
        bm = bmesh.new()
        m1, m2 = mat('b_' + key + '1', c1, rough=0.85), mat('b_' + key + '2', c2, rough=0.85)
        H, R, n = 2.25, 1.15, 10
        cyl(bm, (0, 0, -0.3), (0, 0, H + 0.1), 0.02, 0, 8)
        tip = bm.verts.new((0, 0, H + 0.12))
        ring, ring2 = [], []
        for k in range(n):
            a = k / n * 2 * math.pi
            ring.append(bm.verts.new((math.cos(a) * R, math.sin(a) * R, H - 0.38)))
            mid = (k + 0.5) / n * 2 * math.pi
        for k in range(n):
            a0, a1 = k / n * 2 * math.pi, (k + 1) / n * 2 * math.pi
            am = (a0 + a1) / 2
            mv = bm.verts.new((math.cos(am) * R * 0.94, math.sin(am) * R * 0.94, H - 0.3))   # (each panel sags between ribs)
            for tri in ((tip, ring[k], mv), (tip, mv, ring[(k + 1) % n])):
                f = bm.faces.new(tri); f.material_index = 1 if k % 2 == 0 else 2
            bot = [bm.verts.new((math.cos(a) * R, math.sin(a) * R, H - 0.38 - 0.12)) for a in (a0, a1)]
            f = bm.faces.new((ring[k], bot[0], bot[1], ring[(k + 1) % n])); f.material_index = 2 if k % 2 == 0 else 1
        for k in range(n):
            a = k / n * 2 * math.pi
            cyl(bm, (0, 0, H - 0.75), (math.cos(a) * R * 0.55, math.sin(a) * R * 0.55, H - 0.25), 0.007, 0, 5, caps=False)
        s = bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=5, radius=0.035)
        bmesh.ops.translate(bm, vec=Vector((0, 0, H + 0.14)), verts=s['verts'])
        for f in {f for v in s['verts'] for f in v.link_faces}: f.material_index = 0
        o = obj_from_bm(bm, 'parasol_' + key, [alum, m1, m2], smooth_angle=60)
        o.location = (x0, 0, 0); x0 += 3; objs.append(o)
    # the windbreak: five posts and four striped panels, in a shallow zigzag
    bm = bmesh.new()
    m1, m2 = mat('b_b1', SCH['b'][0]), mat('b_a2', SCH['a'][1])
    m3 = mat('b_c2', SCH['c'][1], rough=0.85)
    posts = [(-1.6, 0.0), (-0.8, 0.25), (0.0, 0.0), (0.8, 0.25), (1.6, 0.0)]
    for x, y in posts: cyl(bm, (x, y, -0.25), (x, y, 1.25), 0.02, 0, 6)
    for k in range(4):
        (xa, ya), (xb, yb) = posts[k], posts[k + 1]
        for j in range(5):
            z0, z1 = 0.08 + j * 0.22, 0.08 + (j + 1) * 0.22
            vs = [bm.verts.new(p) for p in ((xa, ya, z0), (xb, yb, z0), (xb, yb, z1), (xa, ya, z1))]
            f = bm.faces.new(vs); f.material_index = (1, 2, 3)[(j + k) % 3]
    o = obj_from_bm(bm, 'windbreak', [wood, m1, m2, m3], smooth_angle=20)
    o.location = (x0, 0, 0); objs.append(o)
    export(os.path.join(OUT_BEACH, 'beach.glb'))

if __name__ == '__main__':
    speedboat()
    distant()
    beach()
