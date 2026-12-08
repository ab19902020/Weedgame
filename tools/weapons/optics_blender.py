# (v1.5.0) The sights on Cal's guns, modelled in Blender (5.1 or later; made with the bpy 5.3 module):
#   www/weapons/optics.glb, five nodes, one for each sight:
#     'reddot'  a pistol's mini reflex sight (on the slide of the pistol and the heavy pistol)
#     'holo'    a holographic sight: a window in a hooded frame on a box (the two SMGs)
#     'tube'    a micro red dot in a 25 mm tube on a riser (the assault rifle and the pump shotgun)
#     'acog'    a 4x prism sight with a fibre optic along the top (the carbine)
#     'scope'   a 3-12x56 rifle scope in two rings, with its turrets, power ring and throw lever (the sniper rifle)
# Real sizes, in metres. Each sits with the middle of its foot at the origin, on the gun's rail; the sight's axis runs
# along the gun's bore, H above the rail (the numbers in src/optics.js OPTICS). In the game (glTF) the sight looks
# along +Z with +Y up and +X to the gun's left; here in Blender that's -Y (forward), +Z (up), +X (left).
# The glass a reticle is drawn on (src/opticLens.js) is a mesh of its own named '<sight>_lens' (material 'LensSight'),
# its face to the eye (Blender +Y); a front lens is '<sight>_front' ('LensFront'), facing forward.
#   python tools/weapons/optics_blender.py            (bpy from PyPI, or blender -b -P tools/weapons/optics_blender.py)
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'www', 'weapons', 'optics.glb')
TAU = math.pi * 2

bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, col, metal=0.0, rough=0.5, alpha=1.0, emit=None, strength=2.0):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: m.blend_method = 'BLEND'
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = strength
    return m

ANOD = mat('Anodised', (0.022, 0.022, 0.024), 0.6, 0.38)        # hard-anodised aluminium, black
GREY = mat('AnodisedGrey', (0.075, 0.076, 0.072), 0.55, 0.42)   # the holo sight's dark grey
RUBBER = mat('Rubber', (0.016, 0.016, 0.016), 0.0, 0.82)
STEEL = mat('Steel', (0.55, 0.55, 0.56), 1.0, 0.28)             # screws, the clamp's lever
PLASTIC = mat('Plastic', (0.03, 0.03, 0.03), 0.0, 0.55)
FIBRE = mat('Fibre', (0.9, 0.18, 0.05), 0.0, 0.3, emit=(1.0, 0.2, 0.05), strength=1.2)
MARK = mat('Marking', (0.75, 0.75, 0.72), 0.0, 0.6)             # the white index lines on the turrets
LENS = mat('LensSight', (0.05, 0.07, 0.08), 0.0, 0.05, alpha=0.3)
FRONT = mat('LensFront', (0.04, 0.05, 0.09), 0.0, 0.04, alpha=0.35)
MATS = [ANOD, GREY, RUBBER, STEEL, PLASTIC, FIBRE, MARK]
A, G_, R_, S_, P_, F_, M_ = range(7)

def new_obj(bm, name, mats, parent, smooth=40):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    try: me.set_sharp_from_angle(angle=math.radians(smooth))
    except Exception: pass
    ob.parent = parent
    return ob

def merge(bm, tb, mi=None, flip=False):
    """copy the temporary bmesh tb into bm (its faces' materials mi, unless None: kept); returns the new verts"""
    if flip: bmesh.ops.reverse_faces(tb, faces=list(tb.faces))
    vm = {v: bm.verts.new(v.co) for v in tb.verts}
    for f in tb.faces:
        try:
            nf = bm.faces.new([vm[v] for v in f.verts]); nf.material_index = f.material_index if mi is None else mi
        except ValueError: pass
    tb.free()
    return list(vm.values())

def rbox(bm, c, size, mi, bevel=0.0, segs=2):
    tb = bmesh.new(); r = bmesh.ops.create_cube(tb, size=1.0)
    bmesh.ops.scale(tb, vec=Vector(size), verts=r['verts'])
    if bevel > 0: bmesh.ops.bevel(tb, geom=list(tb.edges), offset=min(bevel, min(size) * 0.49), segments=segs, affect='EDGES', profile=0.5)
    bmesh.ops.translate(tb, vec=Vector(c), verts=list(tb.verts))
    return merge(bm, tb, mi)

def frame_of(p0, p1):
    z = (Vector(p1) - Vector(p0)).normalized(); x = z.orthogonal().normalized(); y = z.cross(x)
    return x, y, z

def cyl(bm, p0, p1, r, mi, seg=16, r1=None, caps=True, flute=0, depth=0.0):
    """a tube from p0 to p1, radius r (r1 at p1); flute: that many grooves round it (a knurled knob), depth a fraction of r"""
    p0, p1 = Vector(p0), Vector(p1)
    if (p1 - p0).length < 1e-7: return
    x, y, z = frame_of(p0, p1); r1 = r if r1 is None else r1
    n = max(seg, flute * 2) if flute else seg
    tb = bmesh.new(); Av, Bv = [], []
    for k in range(n):
        a = k / n * TAU; d = x * math.cos(a) + y * math.sin(a); f = 1 - (depth if flute and k % 2 else 0)
        Av.append(tb.verts.new(p0 + d * r * f)); Bv.append(tb.verts.new(p1 + d * r1 * f))
    for k in range(n): tb.faces.new((Av[k], Av[(k + 1) % n], Bv[(k + 1) % n], Bv[k]))
    if caps: tb.faces.new(list(reversed(Av))); tb.faces.new(Bv)
    merge(bm, tb, mi)

def lathe(bm, prof, mi, H, seg=40, mids=None, cx=0.0):
    """a surface of revolution about the sight's axis (along Blender Y, at height H): prof [(y, r)], traversed so that
    the solid lies on the same side all along; turned to face out from the axis at its widest. mids: a material for
    each strip (from point i to i+1)"""
    tb = bmesh.new()
    rings = [[tb.verts.new((cx + r * math.cos(k / seg * TAU), y, H + r * math.sin(k / seg * TAU))) for k in range(seg)] for y, r in prof]
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]
        for k in range(seg):
            j = (k + 1) % seg
            try:
                f = tb.faces.new((a[k], a[j], b[j], b[k])); f.material_index = mi if mids is None else mids[i]
            except ValueError: pass
    tb.normal_update()
    widest = max(tb.faces, key=lambda f: math.hypot(f.calc_center_median().x - cx, f.calc_center_median().z - H))
    c = widest.calc_center_median(); radial = Vector((c.x - cx, 0, c.z - H))
    merge(bm, tb, None, flip=widest.normal.dot(radial) < 0)

def disc(bm_or_none, y, r, H, face_back, seg=40, cx=0.0, shape=None):
    """a lens: a flat disc across the axis at y (or the outline `shape` [(x, z)]), facing +Y (back, to the eye) or -Y"""
    tb = bmesh.new()
    pts = shape or [(cx + r * math.cos(k / seg * TAU), H + r * math.sin(k / seg * TAU)) for k in range(seg)]
    vs = [tb.verts.new((px, y, pz)) for px, pz in pts]
    f = tb.faces.new(vs); tb.normal_update()
    if (f.normal.y > 0) != face_back: bmesh.ops.reverse_faces(tb, faces=[f])
    return tb

def lens_obj(name, tb, material, parent):
    me = bpy.data.meshes.new(name); tb.to_mesh(me); tb.free(); me.materials.append(material)
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); ob.parent = parent
    return ob

def root(name):
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e)
    return e

def screw(bm, p, axis, r=0.0016, mi=S_):
    p = Vector(p); ax = Vector(axis).normalized()
    cyl(bm, p - ax * 0.0006, p + ax * 0.0006, r, mi, seg=10)

def rail_clamp(bm, L, W=0.026, h=0.006):
    """the foot on the rail: a block with the dovetail's lips down each side"""
    rbox(bm, (0, 0, h / 2), (W, L, h), A, 0.0012)
    for sx in (-1, 1): rbox(bm, (sx * (W / 2 - 0.0015), 0, -0.0015), (0.003, L * 0.92, 0.003), A, 0.0006)

# ---------------------------------------------------------------------------------------------------------- reddot
def reddot():
    o = root('reddot'); bm = bmesh.new(); H = 0.0155
    # the body: a low wedge, its front and back rounded, a hood round the window
    rbox(bm, (0, 0.002, 0.004), (0.0255, 0.044, 0.008), A, 0.0025, 3)
    rbox(bm, (0, 0.0155, 0.0105), (0.0245, 0.015, 0.009), A, 0.003, 3)          # the emitter's housing at the back
    # the hood: an arch round the window (outline in x, z), deep along y
    def outline(grow):
        pts = []
        for k in range(17):
            t = k / 16; a = math.pi * t                       # (the top: half an ellipse, from the right round to the left)
            pts.append((-math.cos(a) * (0.0095 + grow), 0.0145 + math.sin(a) * (0.0085 + grow)))
        pts.append((0.0095 + grow, 0.0075 - grow * 0.3)); pts.append((-0.0095 - grow, 0.0075 - grow * 0.3))
        return pts
    inner, outer = outline(0), outline(0.0026)
    tb = bmesh.new(); y0, y1 = -0.021, -0.003
    rI0 = [tb.verts.new((x, y0, z)) for x, z in inner]; rI1 = [tb.verts.new((x, y1, z)) for x, z in inner]
    rO0 = [tb.verts.new((x, y0, z)) for x, z in outer]; rO1 = [tb.verts.new((x, y1, z)) for x, z in outer]
    n = len(inner)
    for k in range(n):
        j = (k + 1) % n
        tb.faces.new((rO0[k], rO0[j], rO1[j], rO1[k]))       # outside
        tb.faces.new((rI0[k], rI1[k], rI1[j], rI0[j]))       # inside the window
        tb.faces.new((rI0[k], rI0[j], rO0[j], rO0[k]))       # the front face
        tb.faces.new((rI1[k], rO1[k], rO1[j], rI1[j]))       # the back face
    bmesh.ops.recalc_face_normals(tb, faces=list(tb.faces)); merge(bm, tb, A)
    # the emitter (a tiny LED window facing forward), the buttons, the screws
    rbox(bm, (0, 0.0079, 0.0098), (0.004, 0.0014, 0.003), P_, 0.0004)
    for sx in (-1, 1): rbox(bm, (sx * 0.0128, 0.0125, 0.0105), (0.0018, 0.006, 0.0045), R_, 0.0007)
    screw(bm, (0, 0.019, 0.0152), (0, 0, 1), 0.0019); screw(bm, (0, -0.016, 0.0081), (0, 0, 1), 0.0016)
    for sx in (-1, 1): screw(bm, (sx * 0.0128, -0.0115, 0.004), (1, 0, 0), 0.0013)
    new_obj(bm, 'reddot_body', MATS, o)
    lens_obj('reddot_lens', disc(None, -0.0075, 0, 0, True, shape=[(x, z) for x, z in outline(0.0005)]), LENS, o)
    return o

# ---------------------------------------------------------------------------------------------------------- holo
def holo():
    o = root('holo'); bm = bmesh.new(); H = 0.0385
    rail_clamp(bm, 0.090, 0.031, 0.008)
    # the rear housing (batteries, the buttons) under and behind the window, the projector's box in front
    rbox(bm, (0, 0.030, 0.0175), (0.032, 0.036, 0.020), G_, 0.0035, 3)
    rbox(bm, (0, -0.020, 0.0145), (0.029, 0.050, 0.014), G_, 0.003, 3)
    # the hood: a rectangular window with rounded corners, deep, two panes of glass
    W, Hh, rc = 0.0300, 0.0235, 0.004
    def rrect(w, h, r, n=5):
        pts = []
        for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
            for k in range(n + 1):
                a = math.radians(a0 + 90 * k / n); pts.append((cx + r * math.cos(a), H + cz + r * math.sin(a)))
        return pts
    inner, outer = rrect(W, Hh, rc), rrect(W + 0.0075, Hh + 0.0075, rc + 0.0035)
    tb = bmesh.new(); y0, y1 = -0.046, 0.010
    rI0 = [tb.verts.new((x, y0, z)) for x, z in inner]; rI1 = [tb.verts.new((x, y1, z)) for x, z in inner]
    rO0 = [tb.verts.new((x, y0, z)) for x, z in outer]; rO1 = [tb.verts.new((x, y1, z)) for x, z in outer]
    n = len(inner)
    for k in range(n):
        j = (k + 1) % n
        tb.faces.new((rO0[k], rO0[j], rO1[j], rO1[k])); tb.faces.new((rI0[k], rI1[k], rI1[j], rI0[j]))
        tb.faces.new((rI0[k], rI0[j], rO0[j], rO0[k])); tb.faces.new((rI1[k], rO1[k], rO1[j], rI1[j]))
    bmesh.ops.recalc_face_normals(tb, faces=list(tb.faces)); merge(bm, tb, G_)
    # the buttons on the left side of the housing, the battery cap on the right, the clamp's lever, screws
    for k in range(2): rbox(bm, (0.0168, 0.024 + k * 0.011, 0.020), (0.002, 0.007, 0.007), R_, 0.0009)
    cyl(bm, (-0.016, 0.032, 0.0175), (-0.0195, 0.032, 0.0175), 0.0085, A, seg=20, flute=18, depth=0.06)
    rbox(bm, (-0.0185, 0.004, 0.0055), (0.004, 0.034, 0.007), A, 0.0015)       # the throw lever
    cyl(bm, (-0.0172, 0.018, 0.0055), (-0.0215, 0.018, 0.0055), 0.003, S_, seg=12)
    for y in (-0.036, 0.0): screw(bm, (0, y, 0.0217), (0, 0, 1), 0.0015)
    for sx in (-1, 1): screw(bm, (sx * 0.0186, -0.044, H - 0.006), (1, 0, 0), 0.0012)
    new_obj(bm, 'holo_body', MATS, o)
    lens_obj('holo_lens', disc(None, 0.007, 0, 0, True, shape=rrect(W + 0.0006, Hh + 0.0006, rc)), LENS, o)
    lens_obj('holo_front', disc(None, -0.043, 0, 0, False, shape=rrect(W + 0.0006, Hh + 0.0006, rc)), FRONT, o)
    return o

# ---------------------------------------------------------------------------------------------------------- tube
def tube():
    o = root('tube'); bm = bmesh.new(); H = 0.034
    rail_clamp(bm, 0.040, 0.024, 0.007)
    rbox(bm, (0, 0.0, 0.0145), (0.018, 0.032, 0.015), A, 0.0025, 3)              # the riser
    rbox(bm, (0, 0.0, H - 0.0105), (0.020, 0.026, 0.006), A, 0.002)               # the saddle under the tube
    # the tube, its eyepiece recessed at the back, a lip front and back
    rl, rf = 0.0102, 0.0102
    # (the front lens sits flush in the front lip: a recess there shows as a thin ring round the dot)
    prof = [(0.0255, rl), (0.0305, rl), (0.0310, 0.0132), (0.0275, 0.0134), (0.0262, 0.0124), (-0.0262, 0.0124), (-0.0275, 0.0134), (-0.0310, 0.0132), (-0.0310, rf)]
    lathe(bm, prof, A, H, seg=40)
    # the turrets: brightness on the right (+ a knurled cap), the elevation cap on top
    cyl(bm, (0, 0.003, H + 0.010), (0, 0.003, H + 0.0175), 0.0068, A, seg=24)
    cyl(bm, (0, 0.003, H + 0.0175), (0, 0.003, H + 0.0195), 0.0062, A, seg=24, flute=16, depth=0.08)
    cyl(bm, (-0.010, 0.003, H), (-0.0175, 0.003, H), 0.0068, A, seg=24)
    cyl(bm, (-0.0175, 0.003, H), (-0.0205, 0.003, H), 0.0072, A, seg=24, flute=18, depth=0.08)
    rbox(bm, (-0.0204, 0.003, H + 0.0055), (0.0007, 0.0012, 0.003), M_)          # (its index line)
    # the clamp's knob on the right of the foot, the screws through the saddle
    cyl(bm, (-0.012, 0.0, 0.004), (-0.020, 0.0, 0.004), 0.0028, S_, seg=12)
    cyl(bm, (-0.020, 0.0, 0.004), (-0.0245, 0.0, 0.004), 0.0072, A, seg=24, flute=14, depth=0.1)
    for y in (-0.009, 0.009):
        for sx in (-1, 1): screw(bm, (sx * 0.0102, y, H - 0.0095), (1, 0, 0), 0.0013)
    new_obj(bm, 'tube_body', MATS, o)
    lens_obj('tube_lens', disc(None, 0.0255, rl + 0.0002, H, True), LENS, o)
    lens_obj('tube_front', disc(None, -0.0310, rf + 0.0002, H, False), FRONT, o)
    return o

# ---------------------------------------------------------------------------------------------------------- acog
def acog():
    o = root('acog'); bm = bmesh.new(); H = 0.0335
    rail_clamp(bm, 0.092, 0.030, 0.008)
    # the body: an eyepiece at the back, a forged housing tapering out to the objective at the front
    ro, rob = 0.0118, 0.0158
    prof = [(0.0705, ro), (0.0745, ro), (0.0750, 0.0168), (0.0700, 0.0172), (0.0690, 0.0160), (0.0560, 0.0160),
            (0.0545, 0.0150), (0.0420, 0.0150), (0.0100, 0.0168), (-0.0450, 0.0198), (-0.0640, 0.0205), (-0.0690, 0.0212),
            (-0.0745, 0.0212), (-0.0750, 0.0190), (-0.0740, rob), (-0.0705, rob)]
    mids = [A] * (len(prof) - 1); mids[2] = R_; mids[3] = R_; mids[4] = R_      # (a rubber ring round the eyepiece)
    lathe(bm, prof, A, H, seg=44, mids=mids)
    # the ribbed housing along the top, the fibre optic lying in it, the forward sunshade's top
    rbox(bm, (0, -0.010, H + 0.0175), (0.016, 0.092, 0.010), A, 0.003, 3)
    cyl(bm, (0, -0.052, H + 0.0232), (0, 0.033, H + 0.0232), 0.0024, F_, seg=12)
    for k in range(6): rbox(bm, (0, -0.048 + k * 0.016, H + 0.0236), (0.0168, 0.0032, 0.0028), A, 0.0008)
    # the neck down to the foot (two legs), the thumbnuts on the right
    for y in (-0.028, 0.024): rbox(bm, (0, y, 0.0115), (0.022, 0.016, 0.012), A, 0.0025, 3)
    rbox(bm, (0, -0.002, H - 0.0155), (0.020, 0.074, 0.006), A, 0.002)
    for y in (-0.028, 0.024):
        cyl(bm, (-0.015, y, 0.005), (-0.020, y, 0.005), 0.0028, S_, seg=12)
        cyl(bm, (-0.020, y, 0.005), (-0.0245, y, 0.005), 0.0078, A, seg=24, flute=8, depth=0.18)
    # the windage and elevation caps (under the housing, on the left and below)
    cyl(bm, (0.0165, -0.006, H), (0.0215, -0.006, H), 0.0075, A, seg=24, flute=16, depth=0.07)
    new_obj(bm, 'acog_body', MATS, o)
    lens_obj('acog_lens', disc(None, 0.0705, ro + 0.0002, H, True), LENS, o)
    lens_obj('acog_front', disc(None, -0.0705, rob + 0.0002, H, False), FRONT, o)
    return o

# ---------------------------------------------------------------------------------------------------------- scope
def scope():
    o = root('scope'); bm = bmesh.new(); H = 0.0446
    rbox(bm, (0, 0.006, 0.0035), (0.021, 0.180, 0.007), A, 0.0015)               # the base on the receiver
    for k in range(10): rbox(bm, (0, -0.075 + k * 0.0168, 0.0074), (0.021, 0.0055, 0.0018), A, 0.0005)
    # the scope: eyecup, ocular bell, the power ring, the main tube, the objective's bell and sunshade
    ro, rob = 0.0172, 0.0258
    prof = [(0.1440, ro), (0.1490, ro), (0.1500, 0.0205), (0.1440, 0.0212), (0.1180, 0.0210), (0.1120, 0.0200),
            (0.1000, 0.0172), (0.0985, 0.0180), (0.0800, 0.0180), (0.0785, 0.0165), (0.0700, 0.0152), (-0.0520, 0.0152),
            (-0.0700, 0.0175), (-0.1080, 0.0285), (-0.1160, 0.0292), (-0.1440, 0.0292), (-0.1460, 0.0300), (-0.1500, 0.0300),
            (-0.1500, 0.0275), (-0.1490, rob), (-0.1440, rob)]
    mids = [A] * (len(prof) - 1); mids[2] = R_; mids[3] = R_                    # (the rubber eyecup)
    lathe(bm, prof, A, H, seg=48, mids=mids)
    # the power ring's grip ribs and its throw lever
    for k in range(18):
        a = k / 18 * TAU; d = Vector((math.cos(a), 0, math.sin(a)))
        rbox(bm, Vector((0, 0.0893, H)) + d * 0.0183, (0.0022 if abs(d.z) < 0.7 else 0.0016, 0.016, 0.0016 if abs(d.z) < 0.7 else 0.0022), R_, 0.0005)
    rbox(bm, (-0.0225, 0.0893, H + 0.004), (0.006, 0.006, 0.010), A, 0.0018)
    # the saddle and its turrets: elevation on top, windage on the right, side focus (parallax) on the left
    rbox(bm, (0, 0.006, H), (0.0345, 0.042, 0.0345), A, 0.0085, 4)
    cyl(bm, (0, 0.006, H + 0.0172), (0, 0.006, H + 0.0225), 0.0105, A, seg=32)
    cyl(bm, (0, 0.006, H + 0.0225), (0, 0.006, H + 0.0350), 0.0128, A, seg=36, flute=30, depth=0.05)
    cyl(bm, (0, 0.006, H + 0.0350), (0, 0.006, H + 0.0362), 0.0118, A, seg=36)
    for k in range(10):
        a = k / 10 * TAU; d = Vector((math.cos(a), math.sin(a), 0))
        rbox(bm, Vector((0, 0.006, H + 0.0312)) + d * 0.0131, (0.0011 if k else 0.0016, 0.0011 if k else 0.0016, 0.004 if k else 0.007), M_)
    cyl(bm, (-0.0172, 0.006, H), (-0.0225, 0.006, H), 0.0098, A, seg=32)
    cyl(bm, (-0.0225, 0.006, H), (-0.0320, 0.006, H), 0.0115, A, seg=36, flute=26, depth=0.06)
    rbox(bm, (-0.0322, 0.006, H + 0.0085), (0.0012, 0.0016, 0.004), M_)
    cyl(bm, (0.0172, 0.006, H), (0.0215, 0.006, H), 0.0125, A, seg=32)
    cyl(bm, (0.0215, 0.006, H), (0.0300, 0.006, H), 0.0170, A, seg=40, flute=34, depth=0.035)
    cyl(bm, (0.0300, 0.006, H), (0.0306, 0.006, H), 0.0130, A, seg=32)
    # the rings: a band round the tube, the cap screws, the leg down to its clamp on the base
    for y in (0.050, -0.036):
        lathe(bm, [(y + 0.0085, 0.0153), (y + 0.0085, 0.0198), (y - 0.0085, 0.0198), (y - 0.0085, 0.0153)], A, H, seg=40)
        rbox(bm, (0, y, (H - 0.0150 + 0.007) / 2 + 0.002), (0.0225, 0.017, H - 0.0150 - 0.002), A, 0.003, 3)
        rbox(bm, (0, y, H), (0.0435, 0.0085, 0.0045), A, 0.0016)
        for sx in (-1, 1):
            for dy in (-0.0045, 0.0045): screw(bm, (sx * 0.0219, y + dy, H + 0.0012), (1, 0, 0), 0.0013)
        cyl(bm, (-0.0112, y, 0.0085), (-0.0165, y, 0.0085), 0.0032, S_, seg=12)
        cyl(bm, (-0.0165, y, 0.0085), (-0.0190, y, 0.0085), 0.0050, S_, seg=6)
    new_obj(bm, 'scope_body', MATS, o, smooth=35)
    lens_obj('scope_lens', disc(None, 0.1440, ro + 0.0002, H, True, seg=48), LENS, o)
    lens_obj('scope_front', disc(None, -0.1440, rob + 0.0002, H, False, seg=48), FRONT, o)
    return o

roots = [reddot(), holo(), tube(), acog(), scope()]
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True, export_cameras=False, export_lights=False)
print('wrote', os.path.relpath(OUT, ROOT), os.path.getsize(OUT), 'bytes')
