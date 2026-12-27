# (v1.3.1) Builds a motorbike venue in Blender from tools/racing/build_moto_tracks.mjs's output: the track (the same
# rows the bikes ride on, so what you see is what you land on), its dirt (a tileable texture made here for each surface:
# woodland loam, supercross clay, speedway shale), the ground round it (the arena's floor, the speedway's infield, the
# paddock), and everything built there: start arch / gate / tapes, logs, staked tape, hay bales, tuff blocks, board and
# air fences, grandstands with a crowd, floodlights, sponsor boards, vans and a gazebo. Each material's pieces are
# joined into one mesh (a dozen draw calls for the venue). Exports www/props/moto/<id>.glb in the venue's frame
# (glTF x = the venue's x, z = its z, y = height above its y0).
#   python tools/racing/moto_blender.py -- <moto_<id>_blender.json> <out.glb>
import bpy, bmesh, sys, json, math, random, os, tempfile
import numpy as np
from mathutils import Vector, Matrix

A = sys.argv[sys.argv.index('--') + 1:]
D = json.load(open(A[0])); OUT = A[1]
random.seed(hash(D['id']) & 0xffff)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
TMP = os.path.join(tempfile.gettempdir(), 'moto_tex'); os.makedirs(TMP, exist_ok=True)

# the venue frame -> Blender: x -> X, z -> -Y, up -> Z
def B(x, y, z): return Vector((x, -z, y))

# ---------------------------------------------------------------- textures (tileable: filtered noise via the FFT)
def noise(n, falloff, seed):
    rng = np.random.default_rng(seed)
    f = np.fft.fft2(rng.standard_normal((n, n)))
    ky = np.fft.fftfreq(n)[:, None]; kx = np.fft.fftfreq(n)[None, :]
    k = np.sqrt(kx * kx + ky * ky); k[0, 0] = 1
    a = np.real(np.fft.ifft2(f / k ** falloff))
    return (a - a.mean()) / (a.std() + 1e-9)
def streaks(n, across, along, seed):
    """noise drawn out along the texture's v (down the track): long thin grooves, `across` and `along` in pixels"""
    rng = np.random.default_rng(seed); f = np.fft.fft2(rng.standard_normal((n, n)))
    ky = np.fft.fftfreq(n)[:, None]; kx = np.fft.fftfreq(n)[None, :]
    a = np.real(np.fft.ifft2(f * np.exp(-(kx * across) ** 2 - (ky * along) ** 2)))
    return (a - a.mean()) / (a.std() + 1e-9)
def blur(a, r):
    n = a.shape[0]; ky = np.fft.fftfreq(n)[:, None]; kx = np.fft.fftfreq(n)[None, :]
    return np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * r) ** 2 * (kx * kx + ky * ky))))
def relief(h, k):
    """a height field lit from the upper left (baked: it reads as lumps however the venue's lit, and the game's
    normal map, made from the texture's brightness, sees the same lumps)"""
    return 1 + k * (np.roll(h, 1, 1) - np.roll(h, -1, 1) + np.roll(h, 1, 0) - np.roll(h, -1, 0))
# (v1.6.1) 1024 px over 6.4 m (was 512 over 3.2: half the repeats down a straight), with what a ridden track shows: the
# grooves the tyres cut along it, clods thrown up and lit on their tops, stones with a shadow under them, damp patches
# in the woods and a groomed finish on the arena's clay, the shale's fine grit
TEX_N, TEX_M = 512, 6.4
def dirt_image(kind):
    n = TEX_N
    big, mid, fine = noise(n, 1.6, 1), noise(n, 1.0, 2), noise(n, 0.3, 3)
    if kind == 'loam':   base, var, fleck = np.array([0.31, 0.215, 0.135]), 0.2, np.array([0.42, 0.36, 0.28])
    elif kind == 'clay': base, var, fleck = np.array([0.36, 0.24, 0.15]), 0.15, np.array([0.5, 0.4, 0.3])
    elif kind == 'sand': base, var, fleck = np.array([0.66, 0.53, 0.35]), 0.09, np.array([0.82, 0.74, 0.6])
    else:                base, var, fleck = np.array([0.50, 0.22, 0.10]), 0.11, np.array([0.66, 0.38, 0.2])   # shale
    sh = kind == 'shale'
    # (the broadest blotches kept faint: they're what shows a texture repeating; the track's own colouring does the
    # big changes, damp to dry, down its length)
    v = 1 + var * (0.3 * big + 0.45 * mid + 0.15 * fine)
    # the crumb of it: small lumps everywhere, lit from one side
    cr = blur(np.random.default_rng(7).standard_normal((n, n)), 1.6 if not sh else 0.9); cr /= cr.std()
    v *= relief(cr, 0.07 if not sh else 0.05) * (1 + 0.05 * cr)
    # clods: lumps of loose dirt thrown up, standing proud and lit on top, more of them in patches
    cl = np.clip(blur(noise(n, 0.5, 6), 2.2) * (1 + 0.6 * np.clip(mid, 0, 2)) - (0.95 if not sh else 1.6), 0, 1.5)
    v *= relief(cl, 1.1 if not sh else 0.6) * (1 + 0.1 * cl)
    # the grooves the tyres cut down the track: broken, in patches, faint
    g = streaks(n, 4.0, 45.0, 4) * np.clip(noise(n, 1.2, 8) * 0.8 + 0.2, 0, 1)
    v *= 1 - (0.07 if not sh else 0.03) * np.clip(g - 0.5, 0, 2)
    img = base[None, None, :] * v[:, :, None]
    # stones: the brightest of the fine noise, each with a shadow under it to the lower right
    st = (fine > (2.15 if kind != 'clay' else 2.5)).astype(np.float64)
    shd = np.clip(blur(np.roll(np.roll(st, 2, 0), 2, 1), 1.0) * 1.8, 0, 1)
    img *= (1 - 0.35 * shd)[:, :, None]
    img = np.where(st[:, :, None] > 0, fleck[None, None, :] * (1 + 0.25 * mid[:, :, None]), img)
    if kind == 'loam':   # dark damp patches, a touch richer in colour
        d = np.clip(0.6 * mid + 0.3 * big - 0.8, 0, 1)
        img *= (1 - 0.2 * d)[:, :, None]; img[:, :, 2] *= 1 - 0.08 * d
    return np.clip(img, 0, 1)
def to_image(name, arr):
    n = arr.shape[0]; im = bpy.data.images.new(name, n, n)
    rgba = np.concatenate([arr, np.ones((n, n, 1))], axis=2).astype(np.float32)
    im.pixels.foreach_set(rgba.ravel())
    p = os.path.join(TMP, name + '.png'); im.filepath_raw = p; im.file_format = 'PNG'; im.save()
    return im

# ---------------------------------------------------------------- materials
MATS = {}
def mat(name, col=(0.8, 0.8, 0.8), rough=0.8, metal=0.0, image=None, emit=None, vcol=False):
    if name in MATS: return name
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    src = None
    if image is not None:
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = image; src = tx.outputs['Color']
    if vcol:
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
        if src is not None:
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1
            nt.links.new(src, mx.inputs['A']); nt.links.new(vc.outputs['Color'], mx.inputs['B']); src = mx.outputs['Result']
        else: src = vc.outputs['Color']
    if src is not None: nt.links.new(src, b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (*col, 1)
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 3.0
    MATS[name] = m; return name

# one bmesh per material; everything is added to these, then each becomes an object
BM = {}
def bmf(m):
    if m not in BM: BM[m] = bmesh.new()
    return BM[m]
def quad(m, a, b, c, d, cols=None):
    bm = bmf(m); vs = [bm.verts.new(p) for p in (a, b, c, d)]
    try: f = bm.faces.new(vs)
    except ValueError: return None
    return f
def box(m, c, size, rot=0.0, tilt=0.0):
    """a box: centre c (Blender), size (sx along, sy across, sz up), turned rot about Z"""
    bm = bmf(m); sx, sy, sz = (s / 2 for s in size)
    R = Matrix.Rotation(rot, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X')
    P = [c + (R @ Vector((x * sx, y * sy, z * sz))) for z in (-1, 1) for y in (-1, 1) for x in (-1, 1)]
    V = [bm.verts.new(p) for p in P]
    for q in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)):
        bm.faces.new([V[i] for i in q])
def cyl(m, a, b, r, seg=8, caps=True):
    bm = bmf(m); d = (b - a); L = d.length; d.normalize()
    t = d.orthogonal().normalized(); t2 = d.cross(t)
    ra = [bm.verts.new(a + (t * math.cos(k / seg * 6.2832) + t2 * math.sin(k / seg * 6.2832)) * r) for k in range(seg)]
    rb = [bm.verts.new(b + (t * math.cos(k / seg * 6.2832) + t2 * math.sin(k / seg * 6.2832)) * r) for k in range(seg)]
    for k in range(seg): bm.faces.new((ra[k], ra[(k + 1) % seg], rb[(k + 1) % seg], rb[k]))
    if caps: bm.faces.new(list(reversed(ra))); bm.faces.new(rb)
def text(m, s, c, size, rot=0.0, depth=0.02):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.extrude = 0; cu.resolution_u = 1; cu.fill_mode = 'FRONT'; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    ob = bpy.data.objects.new('t', cu); sc.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); me = ob.evaluated_get(dg).to_mesh()
    R = Matrix.Translation(c) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X')
    bm = bmf(m); vm = [bm.verts.new(R @ v.co) for v in me.vertices]
    for p in me.polygons:
        try: bm.faces.new([vm[i] for i in p.vertices])
        except ValueError: pass
    ob.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(ob)

# ---------------------------------------------------------------- the track
surf = D['surface']; hw = D['hw']; OFF = D['off']; rows = D['rows']; Y = D['y']; n = len(rows); skirt = D['skirt']
dirt = to_image('dirt_' + surf, dirt_image(surf))
M_TRACK = mat('track', image=dirt, rough=0.95, vcol=True)
def lateral(i, k):
    o = OFF[k]
    if k == 0: return -skirt[i]
    if k == len(OFF) - 1: return skirt[i]
    return o
# (v1.6.1) the track's colouring, over the texture: worn into it by the riding (the two lines everyone takes, dark and
# packed; the jump faces scraped pale; the landings churned dark; berms loose and pale along their tops, dark where
# they're ridden), damp and dry in long stretches, and at its edges the loose skirt meeting the ground round it
# (moss and grass in the woods)
def slope_at(i, k):
    return (Y[(i + 1) % n][k] - Y[(i - 1) % n][k]) / 2
def track():
    me = bpy.data.meshes.new('track'); bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap'); col = bm.loops.layers.color.new('Col')
    V = []
    for i in range(n):
        x, z, h, s = rows[i]; ux, uz = -math.sin(h), math.cos(h)
        V.append([bm.verts.new(B(x + ux * lateral(i, k), Y[i][k], z + uz * lateral(i, k))) for k in range(len(OFF))])
    mid = len(OFF) // 2
    # the faces and landings: the centre's slope, eased over a few metres
    sl = [slope_at(i, mid) for i in range(n)]
    sl = [sum(sl[(i + d) % n] for d in range(-2, 3)) / 5 for i in range(n)]
    # which way each stretch turns (the outside of a corner is where its berm is)
    turn = [math.atan2(math.sin(rows[(i + 4) % n][2] - rows[(i - 4) % n][2]), math.cos(rows[(i + 4) % n][2] - rows[(i - 4) % n][2])) for i in range(n)]
    def shade(i, k):
        o = lateral(i, k); a = abs(o) / hw; s = rows[i][3]
        c = np.array([1.0, 1.0, 1.0])
        # long damp and dry stretches, and a slower wander in the colour across
        c *= 0.9 + 0.1 * math.sin(s * 0.031 + 1.7) * math.sin(s * 0.0071 + o * 0.21 + 0.4)
        if surf != 'shale':
            for rr in (-0.36, 0.36):   # the two lines worn along the track
                c *= 1 - 0.16 * math.exp(-((o / hw - rr) / 0.13) ** 2)
            f = sl[i]
            if f > 0.12: c *= 1 + min(0.16, (f - 0.12) * 0.35) * (1 - min(1, a))       # a face, scraped pale
            elif f < -0.12: c *= 1 - min(0.14, (-f - 0.12) * 0.3)                       # a landing, churned
            # a berm: the outside of a turn, its top loose and pale, its foot ridden dark
            t = turn[i]
            if abs(t) > 0.18:
                out = o * (1 if t < 0 else -1)   # (+: towards the outside)
                if out > 0: c *= 1 + 0.12 * min(1, abs(t) * 1.5) * math.exp(-((out / hw - 1.0) / 0.25) ** 2) - 0.1 * min(1, abs(t) * 1.5) * math.exp(-((out / hw - 0.55) / 0.15) ** 2)
        else:
            c *= 1 - 0.14 * math.exp(-((o / hw + 0.55) / 0.25) ** 2)   # the speedway's dark line, near the inside
            c *= 1 + 0.08 * math.exp(-((o / hw - 0.75) / 0.2) ** 2)    # and the loose shale thrown wide
        if a > 1.0:   # the skirt: loose and darker, and in the woods going over to moss and grass at its foot
            e = min(1, (abs(o) - hw) / max(0.5, skirt[i] - hw))
            c *= 1 - 0.18 * e
            if surf == 'loam': c *= np.array([1 - 0.42 * e, 1 - 0.02 * e, 1 - 0.45 * e])
        return (*np.clip(c, 0, 1), 1)
    for i in range(n):
        j = (i + 1) % n
        for k in range(len(OFF) - 1):
            f = bm.faces.new((V[i][k], V[j][k], V[j][k + 1], V[i][k + 1]))
            f.smooth = True
            for l, (ii, kk) in zip(f.loops, ((i, k), (j, k), (j, k + 1), (i, k + 1))):
                s = rows[ii][3] if not (ii == 0 and i == n - 1) else D['L']
                l[uv].uv = (lateral(ii, kk) / TEX_M, s / TEX_M); l[col] = shade(ii, kk)
    bm.to_mesh(me); bm.free()
    me.materials.append(MATS[M_TRACK]); ob = bpy.data.objects.new('track', me); sc.collection.objects.link(ob)
track()

# ---------------------------------------------------------------- the ground: a sampled patch (arena floor, infield)
G = D['ground']
def gy(x, z):
    gx = (x - G['x0']) / G['step']; gz = (z - G['z0']) / G['step']
    i = max(0, min(G['nx'] - 2, int(gx))); j = max(0, min(G['nz'] - 2, int(gz))); fu = min(1, max(0, gx - i)); fv = min(1, max(0, gz - j))
    h = G['h']; a = h[j * G['nx'] + i]; b = h[j * G['nx'] + i + 1]; c = h[(j + 1) * G['nx'] + i]; d = h[(j + 1) * G['nx'] + i + 1]
    return (a * (1 - fu) + b * fu) * (1 - fv) + (c * (1 - fu) + d * fu) * fv
def patch(m, x0, z0, x1, z1, lift, step=4.0, uvscale=None, inside=None):
    me = bpy.data.meshes.new(m); bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap')
    nx = max(1, int(round((x1 - x0) / step))); nz = max(1, int(round((z1 - z0) / step)))
    V = [[bm.verts.new(B(x0 + (x1 - x0) * i / nx, gy(x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / nz) + lift, z0 + (z1 - z0) * j / nz)) for i in range(nx + 1)] for j in range(nz + 1)]
    for j in range(nz):
        for i in range(nx):
            cx = x0 + (x1 - x0) * (i + 0.5) / nx; cz = z0 + (z1 - z0) * (j + 0.5) / nz
            if inside and not inside(cx, cz): continue
            f = bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i])); f.smooth = True
            if uvscale:
                for l in f.loops: co = l.vert.co; l[uv].uv = (co.x / uvscale, co.y / uvscale)
    bm.to_mesh(me); bm.free(); me.materials.append(MATS[m])
    ob = bpy.data.objects.new(m, me); sc.collection.objects.link(ob)

# the track's centreline as a polygon (for inside tests: the speedway's infield)
poly = [(r[0], r[1]) for r in rows]
def inside_poly(x, z, P):
    c = False; j = len(P) - 1
    for i in range(len(P)):
        xi, zi = P[i]; xj, zj = P[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi: c = not c
        j = i
    return c
def near_track(x, z, pad):
    for r in rows[::2]:
        if abs(r[0] - x) < hw + pad and abs(r[1] - z) < hw + pad and math.hypot(r[0] - x, r[1] - z) < hw + pad: return True
    return False

# ---------------------------------------------------------------- props
M_WHITE = mat('white', (0.86, 0.87, 0.86), 0.55)
M_METAL = mat('metal', (0.55, 0.57, 0.6), 0.4, 0.8)
M_DARK = mat('dark', (0.06, 0.065, 0.07), 0.6)
M_ORANGE = mat('orange', (0.95, 0.38, 0.05), 0.6)
M_WOOD = mat('wood', (0.33, 0.22, 0.13), 0.9)
M_HAY = mat('hay', (0.78, 0.64, 0.33), 0.95)
M_RED = mat('red', (0.75, 0.06, 0.05), 0.55)
M_BLUE = mat('blue', (0.06, 0.2, 0.62), 0.5)
M_YELLOW = mat('yellow', (0.95, 0.75, 0.08), 0.5)
M_GREEN = mat('green', (0.08, 0.45, 0.12), 0.6)
M_LAMP = mat('lamp', (1, 1, 0.95), 0.3, emit=(1, 0.97, 0.88))
M_CROWD = mat('crowd', vcol=True, rough=0.8)
M_SEAT = mat('seats', {'docklands': (0.5, 0.04, 0.06), 'cottonmill': (0.05, 0.3, 0.55), 'merseysands': (0.6, 0.05, 0.05)}.get(D['id'], (0.07, 0.22, 0.55)), 0.5)
M_CONC = mat('concrete', (0.55, 0.55, 0.53), 0.9)
M_TYRE = mat('tyre', (0.035, 0.035, 0.038), 0.92)
M_PUDDLE = mat('puddle', (0.05, 0.04, 0.03), 0.05)
M_SCREEN = mat('screen', (0.1, 0.2, 0.4), 0.4, emit=(0.18, 0.42, 1.0))

def at(s, o):
    i = int(round(s)) % n; x, z, h, _ = rows[i]
    return x - math.sin(h) * o, z + math.cos(h) * o, h
def yat(s, o):
    i = int(round(s)) % n; k = 0
    while k < len(OFF) - 2 and o > OFF[k + 1]: k += 1
    f = (o - OFF[k]) / (OFF[k + 1] - OFF[k]); return Y[i][k] * (1 - f) + Y[i][k + 1] * f

def banner_board(c, rot, w, h, words, back=M_BLUE, fore=M_WHITE, size=None):
    box(back, c, (w, 0.06, h), rot)
    if words:
        off = Vector((math.sin(-rot) * 0, 0, 0))
        for side in (-1, 1):
            nrm = Matrix.Rotation(rot, 4, 'Z') @ Vector((0, side * 0.035, 0))
            text(fore, words, c + nrm, size or h * 0.55, rot + (0 if side < 0 else math.pi))

def arch(p):
    x, z, h, w = p['x'], p['z'], p['h'], p['w']; y = p['y']
    ux, uz = -math.sin(h), math.cos(h)   # across the track
    for sd in (-1, 1):
        a = B(x + ux * sd * w / 2, y, z + uz * sd * w / 2); cyl(M_METAL, a, a + Vector((0, 0, 4.6)), 0.09)
    c = B(x, y + 4.1, z); rot = -h + math.pi / 2
    banner_board(c, rot, w + 0.4, 0.95, D['name'].upper(), M_GREEN, M_WHITE, 0.5)
def gate(p):
    # the supercross start gate: a steel frame across the start and the banner over it (its drop gates, one for each
    # rider, are the game's own: up for the countdown, down on GO: motocross.js buildGate)
    x, z, h, w = p['x'], p['z'], p['h'], p['w']; y = p['y']
    rot = -h + math.pi / 2
    box(M_METAL, B(x - math.cos(h) * 0.5, y + 0.06, z - math.sin(h) * 0.5), (w, 0.9, 0.12), rot)
    arch(p)
def tapes(p):
    x, z, h, w = p['x'], p['z'], p['h'], p['w']; y = p['y']; ux, uz = -math.sin(h), math.cos(h)
    for sd in (-1, 1):
        a = B(x + ux * sd * (w / 2 + 0.3), y, z + uz * sd * (w / 2 + 0.3)); cyl(M_WHITE, a, a + Vector((0, 0, 1.9)), 0.06)
    for k, hgt in enumerate((0.75, 0.95, 1.15, 1.35)):
        a = B(x - ux * (w / 2 + 0.3), y + hgt, z - uz * (w / 2 + 0.3)); b = B(x + ux * (w / 2 + 0.3), y + hgt, z + uz * (w / 2 + 0.3))
        cyl(M_RED if k % 2 else M_WHITE, a, b, 0.018, 4, False)
    # the start line, chalked
    a = B(x - ux * w / 2, y + 0.02, z - uz * w / 2); b = B(x + ux * w / 2, y + 0.02, z + uz * w / 2)
    d = Vector((math.cos(h) * 0.1, -math.sin(h) * 0.1, 0)); quad(M_WHITE, a - d, b - d, b + d, a + d)
    arch(p)
def log(p):
    x, z, h, w, y = p['x'], p['z'], p['h'], p['w'], p['y']; ux, uz = -math.sin(h), math.cos(h)
    cyl(M_WOOD, B(x - ux * w / 2, y + 0.12, z - uz * w / 2), B(x + ux * w / 2, y + 0.12, z + uz * w / 2), 0.21, 10)

stakes = {-1: [], 1: []}
for p in D['props']:
    t = p['t']
    if t == 'arch': arch(p)
    elif t == 'gate': gate(p)
    elif t == 'tapes': tapes(p)
    elif t == 'log': log(p)
    elif t == 'stake':
        a = B(p['x'], p['y'] - 0.1, p['z']); cyl(M_ORANGE, a, a + Vector((0, 0, 1.05)), 0.035, 5, False)
    elif t == 'bale': box(M_HAY, B(p['x'], p['y'] + 0.26, p['z']), (1.2, 0.55, 0.52), -p['h'])
    elif t == 'tuff':
        box(M_WHITE, B(p['x'], p['y'] + 0.3, p['z']), (1.24, 0.46, 0.6), -p['h'])
        if p.get('k'): box(M_BLUE, B(p['x'], p['y'] + 0.33, p['z']), (1.2, 0.5, 0.3), -p['h'])
# the tape between the stakes: from each stake to the next on the same side
st = [p for p in D['props'] if p['t'] == 'stake']
for side in range(2):
    S = st[side::2]
    for a, b in zip(S, S[1:] + S[:1]):
        if math.hypot(a['x'] - b['x'], a['z'] - b['z']) > 10: continue
        pa = B(a['x'], a['y'] + 0.82, a['z']); pb = B(b['x'], b['y'] + 0.82, b['z'])
        up = Vector((0, 0, 0.05)); quad(M_ORANGE, pa - up, pb - up, pb + up, pa + up)
# the speedway's kerb and fences: continuous strips round the oval
def strip(pts, m, h0, h1, step=1):
    for a, b in zip(pts, pts[1:] + pts[:1]):
        pa0 = B(a['x'], a['y'] + h0, a['z']); pb0 = B(b['x'], b['y'] + h0, b['z']); pa1 = B(a['x'], a['y'] + h1, a['z']); pb1 = B(b['x'], b['y'] + h1, b['z'])
        quad(m, pa0, pb0, pb1, pa1)
kerb = [p for p in D['props'] if p['t'] == 'kerb']
if kerb:
    for a, b in zip(kerb, kerb[1:] + kerb[:1]):
        for o in (0,):
            ha, hb = a['h'], b['h']
            d1 = Vector((-math.sin(ha), -math.cos(ha), 0)) * 0.14; d2 = Vector((-math.sin(hb), -math.cos(hb), 0)) * 0.14
            pa = B(a['x'], a['y'] + 0.03, a['z']); pb = B(b['x'], b['y'] + 0.03, b['z'])
            quad(M_WHITE, pa - d1, pb - d2, pb + d2, pa + d1)
    fence = [p for p in D['props'] if p['t'] in ('fence', 'airfence')]
    strip(fence, M_WHITE, -0.05, 1.25)
    for k, p in enumerate(fence):
        if k % 3 == 0: a = B(p['x'], p['y'], p['z']); cyl(M_DARK, a + Vector((0, 0, -0.05)), a + Vector((0, 0, 1.35)), 0.05, 5, False)
        if p['t'] == 'airfence' and k % 2 == 0:
            ha = p['h']   # (in from the fence, towards the track: the fence is on the right, +, so the boxes sit to its -)
            box(M_RED if (k // 2) % 2 else M_WHITE, B(p['x'], p['y'] + 0.6, p['z']) + Vector((math.sin(ha) * 0.45, math.cos(ha) * 0.45, 0)), (2.1, 0.75, 1.15), -ha)

# ---------------------------------------------------------------- the ground about the track
area = D['area']; W2, D2 = area['W'] / 2, area['D'] / 2
kind = D['kind']
if kind == 'supercross':
    mat('floor', image=dirt, rough=0.97)
    patch('floor', -W2 - 4, -D2 - 4, W2 + 4, D2 + 4, 0.07 if D['id'] in ('docklands', 'cottonmill', 'merseysands') else 0.03, 2.0, uvscale=TEX_M * 1.5)
elif kind == 'speedway':
    # the infield: a fan from the middle out to the track's inside edge (the oval is convex; anticlockwise, the inside
    # is the left, - across), just under the edge so the shale overlaps it
    mat('infield', (0.16, 0.34, 0.11), 0.95)
    bm = bmf('infield'); ki = 1
    cen = bm.verts.new(B(0, gy(0, 0) + 0.04, 0)); ring = []
    for i in range(n):
        x, z, h, _ = rows[i]; o = OFF[ki] - 0.05
        ring.append(bm.verts.new(B(x - math.sin(h) * o, Y[i][ki] - 0.03, z + math.cos(h) * o)))
    for i in range(n): bm.faces.new((cen, ring[i], ring[(i + 1) % n]))

# ---------------------------------------------------------------- grandstands, floodlights, boards, the paddock
def grandstand(x, z, rot, length, tiers=6, crowd=0.6):
    """along local x (turned rot), the front at z, rising away from the track"""
    R = Matrix.Rotation(rot, 4, 'Z'); org = B(x, gy(x, z), z)
    cm = bmf(M_CROWD); colL = cm.loops.layers.color.get('Col') or cm.loops.layers.color.new('Col')
    for k in range(tiers):
        c = org + R @ Vector((0, -(0.45 + k * 0.85), 0.25 + k * 0.48))
        box(M_CONC, c, (length, 0.85, 0.5 + k * 0.96 * 0) if False else (length, 0.85, 0.5), rot)
        box(M_SEAT, c + R @ Vector((0, 0.1, 0.4)), (length, 0.35, 0.3), rot)
        for i in range(int(length / 0.62)):
            if random.random() > crowd: continue
            px = -length / 2 + 0.31 + i * 0.62
            p = c + R @ Vector((px, 0.05, 0.75))
            col = random.choice([(0.8, 0.1, 0.1), (0.1, 0.2, 0.7), (0.9, 0.9, 0.9), (0.1, 0.1, 0.12), (0.95, 0.75, 0.1), (0.2, 0.5, 0.2), (0.5, 0.3, 0.6)])
            skin = random.choice([(0.85, 0.66, 0.52), (0.6, 0.42, 0.3), (0.35, 0.24, 0.17)])
            before = len(cm.faces)
            tall = 0.9 + random.random() * 0.2
            box(M_CROWD, p, (0.4, 0.3, 0.55 * tall), rot); box(M_CROWD, p + Vector((0, 0, 0.42 * tall)), (0.2, 0.2, 0.22), rot)
            up = random.random() < 0.3   # (on their feet, arms up)
            if up:
                for ax in (-0.2, 0.2): box(M_CROWD, p + R @ Vector((ax, 0, 0.52 * tall)), (0.08, 0.08, 0.42), rot)
            cm.faces.ensure_lookup_table()
            for fi in range(before, len(cm.faces)):
                q = fi - before
                for l in cm.faces[fi].loops: l[colL] = (*(skin if 6 <= q < 12 else col), 1)
    # back wall and roof
    top = org + R @ Vector((0, -(0.45 + tiers * 0.85), 0.25 + tiers * 0.48))
    box(M_CONC, top + Vector((0, 0, 1.2)), (length, 0.25, 3.0), rot)
    for px in (-length / 2, -length / 6, length / 6, length / 2):
        a = org + R @ Vector((px, -0.2, 0)); cyl(M_METAL, a, a + Vector((0, 0, 0.25 + tiers * 0.48 + 3.6)), 0.12)
    box(M_METAL, org + R @ Vector((0, -(tiers * 0.85) / 2, 0.25 + tiers * 0.48 + 3.6)), (length + 1, tiers * 0.85 + 2, 0.15), rot)
def floodlight(x, z, hgt=18):
    a = B(x, gy(x, z), z); cyl(M_METAL, a, a + Vector((0, 0, hgt)), 0.22, 8)
    box(M_DARK, a + Vector((0, 0, hgt + 0.6)), (3.2, 0.5, 1.4), math.atan2(-z, -x) if False else 0)
    for i in range(4):
        for j in range(2): box(M_LAMP, a + Vector((-1.2 + i * 0.8, -0.27, hgt + 0.3 + j * 0.6)), (0.62, 0.05, 0.48))
def van(x, z, rot, col):
    c = B(x, gy(x, z) + 1.25, z); box(col, c, (5.2, 2.0, 2.1), rot)
    R = Matrix.Rotation(rot, 4, 'Z')
    box(M_DARK, c + R @ Vector((2.62, 0, 0.35)), (0.05, 1.7, 0.7), rot)
    for wx in (-1.7, 1.7):
        for wy in (-1, 1): cyl(M_DARK, c + R @ Vector((wx, wy * 0.95, -0.95)), c + R @ Vector((wx, wy * 1.05, -0.95)), 0.36, 10)
def gazebo(x, z, rot, col):
    g = gy(x, z); R = Matrix.Rotation(rot, 4, 'Z')
    for px in (-1.5, 1.5):
        for pz in (-1.5, 1.5): a = B(x, g, z) + R @ Vector((px, pz, 0)); cyl(M_METAL, a, a + Vector((0, 0, 2.3)), 0.03, 5, False)
    box(col, B(x, g + 2.4, z), (3.2, 3.2, 0.2), rot)
CITY = {'docklands': 'docklands', 'cottonmill': 'cottonmill', 'merseysands': 'merseysands', 'thedowns': 'thedowns'}.get(D['id'])
if CITY: SPON67 = ['LIZARD ENERGY', 'KESTREL', 'SLEAZY JET', 'APEX', 'TECHZONE', 'SHART FM', 'PUI', 'RUN THE COUNTY']
SPONSORS = ['GREEN COUNTY', 'KESTREL', 'SHART FM', 'TECHZONE', 'BERKS TYRES', 'APEX', 'SONNING BAY', 'HURST MOTORS']
if CITY: SPONSORS = SPON67
def boards_along(s0, s1, o, every, hgt=0.9):
    for k, s in enumerate(range(int(s0), int(s1), every)):
        x, z, h = at(s, o); c = B(x, gy(x, z) + hgt / 2 + 0.05, z)
        col = [M_BLUE, M_RED, M_GREEN, M_DARK][k % 4]
        banner_board(c, -h, every - 0.4, hgt, SPONSORS[k % len(SPONSORS)], col, M_WHITE if col != M_YELLOW else M_DARK, hgt * 0.45)

# ---------------------------------------------------------------- (v1.6.1) the track's dressing
# where its corners and jumps are, from the rows: how far each stretch turns, and where a face ends at a crest
mid = len(OFF) // 2
TURN = [math.atan2(math.sin(rows[(i + 5) % n][2] - rows[(i - 5) % n][2]), math.cos(rows[(i + 5) % n][2] - rows[(i - 5) % n][2])) for i in range(n)]
SL = [(Y[(i + 1) % n][mid] - Y[(i - 1) % n][mid]) / 2 for i in range(n)]
def apexes(lim, gap):
    out = []
    for i in range(n):
        t = abs(TURN[i])
        if t > lim and all(t >= abs(TURN[(i + d) % n]) for d in range(-6, 7)) and all(abs(i - j) > gap and abs(i - j) < n - gap for j in out): out.append(i)
    return out
def crests(gap):
    out = []
    for i in range(n):
        if SL[(i - 2) % n] > 0.3 and SL[(i + 1) % n] < 0.05 and all(abs(i - j) > gap and abs(i - j) < n - gap for j in out): out.append(i)
    return out
def clear(x, z, i, pad=1.0):
    # (not on another part of the track: a snaking arena track's next lane can be just past this one's outside)
    for j in range(0, n, 2):
        d = abs(j - i); d = min(d, n - d)
        if d > 22 and math.hypot(rows[j][0] - x, rows[j][1] - z) < skirt[j] + pad: return False
    return True
def side_out(i):   # (+1: the right of the track is the outside of this corner)
    return -1 if TURN[i] > 0 else 1
def tyre_stack(x, z, hgt, band):
    g = gy(x, z) if kind != 'enduro' else hgt
    for k in range(3 if random.random() < 0.6 else 4):
        a = B(x, g + k * 0.21, z); cyl(M_TYRE, a, a + Vector((0, 0, 0.2)), 0.33, 10)
    a = B(x, g + 0.62, z); cyl(band, a, a + Vector((0, 0, 0.05)), 0.335, 10, False)
def chevrons(x, z, y, h, sgn):
    # a board facing the riders coming into the corner, its chevrons pointing the way it goes
    rot = -h + math.pi / 2; R = Matrix.Rotation(rot, 4, 'Z'); c = B(x, y + 0.85, z)
    for lx in (-0.55, 0.55): cyl(M_METAL, c + R @ Vector((lx, 0, -0.85)), c + R @ Vector((lx, 0, -0.3)), 0.03, 5, False)
    box(M_DARK, c, (1.5, 0.05, 0.62), rot)
    for f in (-1, 1):   # (both faces: it reads from either way round)
        y0 = f * 0.03
        for cx in (-0.42, 0.0, 0.42):
            cx *= sgn
            for zz in (1, -1):
                P = [(cx - 0.14 * sgn, 0.22 * zz), (cx - 0.04 * sgn, 0.22 * zz), (cx + 0.16 * sgn, 0), (cx + 0.06 * sgn, 0)]
                quad(M_YELLOW, *[c + R @ Vector((px, y0, pz)) for px, pz in P])
def marshal(x, z, y, h):
    a = B(x, y, z); cyl(M_ORANGE, a, a + Vector((0, 0, 1.7)), 0.035, 6, False)
    box(M_WOOD, a + Vector((0, 0, 0.12)), (0.9, 0.9, 0.24), -h)
    R = Matrix.Rotation(-h, 4, 'Z'); t = a + Vector((0, 0, 1.68))
    quad(M_YELLOW, t, t + R @ Vector((0.52, 0, 0)), t + R @ Vector((0.52, 0, -0.36)), t + R @ Vector((0, 0, -0.36)))
def feather(x, z, y, h, m):
    a = B(x, y, z); cyl(M_METAL, a, a + Vector((0, 0, 4.3)), 0.03, 5, False)
    R = Matrix.Rotation(-h + math.pi / 2, 4, 'Z')
    zs = [0.9 + 3.3 * q / 8 for q in range(9)]
    w = [0.72 * (1 if zz < 3.5 else math.sqrt(max(0.0, 1 - ((zz - 3.5) / 0.75) ** 2))) for zz in zs]
    for q in range(8):
        quad(m, a + R @ Vector((0, 0, zs[q])), a + R @ Vector((w[q], 0, zs[q] - 0.05 * q / 8)), a + R @ Vector((w[q + 1], 0, zs[q + 1] - 0.05 * (q + 1) / 8)), a + R @ Vector((0, 0, zs[q + 1])))
def puddle(si, o, r):
    x, z, h = at(si, o); ux, uz = -math.sin(h), math.cos(h); fx, fz = math.cos(h), math.sin(h)
    bm = bmf(M_PUDDLE); P = []
    for q in range(14):
        a = q / 14 * 2 * math.pi; rr = r * (0.75 + 0.25 * math.sin(a * 3 + si) + 0.1 * random.random())
        da, dl = math.cos(a) * rr * 1.5, math.sin(a) * rr   # (drawn out along the track, as water lies in a rut)
        P.append(bm.verts.new(B(x + fx * da + ux * dl, yat(si + da, o + dl) + 0.02, z + fz * da + uz * dl)))
    try: bm.faces.new(P)
    except ValueError: pass
def chequer(p):
    # the start and finish: a chequered strip across the track, two rows of squares, on its surface
    x, z, h, w = p['x'], p['z'], p['h'], p['w']; ux, uz = -math.sin(h), math.cos(h); fx, fz = math.cos(h), math.sin(h)
    si = min(range(n), key=lambda i: (rows[i][0] - x) ** 2 + (rows[i][1] - z) ** 2)
    nq = max(6, int(w / 0.5)); q = w / nq
    for r in range(2):
        for k in range(nq):
            o0, o1 = -w / 2 + k * q, -w / 2 + (k + 1) * q; a0, a1 = 0.6 + r * q, 0.6 + (r + 1) * q
            pts = [(a0, o0), (a1, o0), (a1, o1), (a0, o1)]
            quad(M_WHITE if (k + r) % 2 else M_DARK, *[B(x + fx * da + ux * dl, yat(si + da, dl) + 0.025, z + fz * da + uz * dl) for da, dl in pts])

for p in D['props']:
    if p['t'] in ('arch', 'gate', 'tapes'): chequer(p)
if kind != 'speedway':
    # tyre stacks round the outside of the tightest corners, and a chevron board as you come into them
    bands = [M_RED, M_WHITE, M_YELLOW, M_BLUE]
    for q, i in enumerate(apexes(0.55 if kind == 'enduro' else 0.7, 14)):
        so = side_out(i)
        for d in (-3, 0, 3):
            j = (i + d) % n; o = so * (skirt[j] + 0.9); x, z, _ = at(j, o)
            if clear(x, z, j): tyre_stack(x, z, yat(j, so * skirt[j]) - 0.05, bands[q % 4])
        j = (i - 9) % n; o = so * (skirt[j] + 1.4); x, z, h = at(j, o)
        if clear(x, z, j): chevrons(x, z, yat(j, so * skirt[j]) - 0.05 if kind == 'enduro' else gy(x, z), rows[(i - 14) % n][2], -so)
    # a marshal at each jump, beside its crest with a yellow flag
    for q, i in enumerate(crests(25)):
        so = 1 if q % 2 else -1; o = so * (skirt[i] + 1.6); x, z, h = at(i, o)
        if not clear(x, z, i): so = -so; o = -o; x, z, h = at(i, o)
        if clear(x, z, i): marshal(x, z, yat(i, so * skirt[i]) - 0.08 if kind == 'enduro' else gy(x, z), h)
    # feather flags down the start straight, both sides
    st0 = D['start']; fm = [M_BLUE, M_RED, M_GREEN, M_ORANGE, M_YELLOW]
    for q, d in enumerate(range(-26, 18, 7)):
        for so in (-1, 1):
            j = (st0 + d) % n; o = so * (skirt[j] + (1.2 if kind == 'enduro' else 2.0)); x, z, h = at(j, o)
            if clear(x, z, j): feather(x, z, (yat(j, so * skirt[j]) - 0.05) if kind == 'enduro' else gy(x, z), h, fm[(q + (so > 0)) % len(fm)])
if surf == 'loam':
    # water lying in the dips, in the ruts
    for i in range(n):
        yc = Y[i][mid]
        if all(yc <= Y[(i + d) % n][mid] for d in range(-6, 7)) and max(Y[(i - 6) % n][mid], Y[(i + 6) % n][mid]) - yc > 0.12 and random.random() < 0.8:
            puddle(i, random.choice((-0.36, 0.36)) * hw + random.uniform(-0.3, 0.3), random.uniform(0.5, 0.9))

if kind == 'supercross':
    # the screen at the end of the arena, over the floor, facing the stand's end of it
    sx0 = W2 + 1.5; g0 = gy(sx0, 0)
    for lz in (-5, 5): cyl(M_METAL, B(sx0, g0, lz), B(sx0, g0 + 9.5, lz), 0.18, 8)
    box(M_DARK, B(sx0 + 0.2, g0 + 9.2, 0), (0.5, 13, 7.2), 0)
    quad(M_SCREEN, B(sx0 - 0.07, g0 + 6.0, -6.2), B(sx0 - 0.07, g0 + 6.0, 6.2), B(sx0 - 0.07, g0 + 12.4, 6.2), B(sx0 - 0.07, g0 + 12.4, -6.2))
    text(M_LAMP, D['name'].upper(), B(sx0 - 0.1, g0 + 9.6, 0), 1.0, -math.pi / 2)
    text(M_WHITE, 'LIVE', B(sx0 - 0.1, g0 + 7.4, 0), 1.3, -math.pi / 2)

if kind == 'supercross':
    # the stand along the start straight (the south side), floodlights at the corners, boards on the far side
    grandstand(0, -D2 - 1, 0, 100 if CITY else 96, 7, 0.5)
    for fx, fz in ((-W2 + 2, -D2 + 2), (W2 - 2, -D2 + 2), (-W2 + 2, D2 - 2), (W2 - 2, D2 - 2), (0, D2 - 1)): floodlight(fx, fz, 20)
    for k, xx in enumerate(range(-60, 61, 8)):
        banner_board(B(xx, gy(xx, D2 + 1) + 0.55, D2 + 1), 0, 7.6, 1.0, SPONSORS[k % len(SPONSORS)], [M_BLUE, M_RED, M_DARK][k % 3], M_WHITE, 0.45)
    if CITY == 'docklands':
        # the docks: stacked containers along the far side, one of them open as a bar, a small second stand
        M_CR = mat('boxred', (0.27, 0.03, 0.022), 0.6); M_CB = mat('boxblue', (0.02, 0.075, 0.19), 0.6); M_CG = mat('boxgreen', (0.02, 0.12, 0.07), 0.6); M_CO = mat('boxorange', (0.5, 0.13, 0.014), 0.6)
        CC = [M_CR, M_CB, M_CG, M_CO]
        def container(x, z, y, col, rot=0):
            c = B(x, y + 1.3, z); box(col, c, (12.0, 2.42, 2.58), rot); R = Matrix.Rotation(rot, 4, 'Z')
            for q in range(15):
                for f in (-1, 1): box(col, c + R @ Vector((-5.6 + q * 0.8, f * 1.23, 0)), (0.34, 0.07, 2.4), rot)
            for f in (-1, 1): box(M_DARK, c + R @ Vector((f * 6.01, 0, 0)), (0.03, 0.06, 2.3), rot)
        for q, xx in enumerate((-78, -65.5, -53, 53, 65.5, 78)):
            g = gy(xx, D2 + 6); container(xx, D2 + 6, g, CC[q % 4])
            if q % 3 != 1: container(xx + (1.2 if q % 2 else -1.0), D2 + 6, g + 2.6, CC[(q + 2) % 4])
            if q in (0, 5): container(xx, D2 + 6, g + 5.2, CC[(q + 1) % 4])
        grandstand(0, D2 + 4, math.pi, 72, 5, 0.42)
    elif CITY == 'cottonmill':
        # the old cotton mill: the wall of its weaving shed along the far side, saw-tooth roof, and its chimney
        M_BRK = mat('brick', (0.15, 0.052, 0.036), 0.92); M_GLS = mat('glass', (0.1, 0.13, 0.16), 0.15); M_SLT = mat('slate', (0.16, 0.17, 0.19), 0.8)
        zz = D2 + 9; L0, L1 = -66, 54
        for q in range(10):
            x0 = L0 + q * 12; g = gy(x0 + 6, zz); c = B(x0 + 6, g + 3.0, zz); box(M_BRK, c, (12, 6, 6.6), 0)
            for w in range(3):
                wc = B(x0 + 2.4 + w * 3.6, g + 3.0, zz - 3.02); box(M_GLS, wc, (2.2, 0.08, 3.0), 0); box(M_CONC, wc + Vector((0, 0.02, -1.62)), (2.5, 0.2, 0.16), 0)
                for mm in (-0.55, 0.55): box(M_WHITE, wc + Vector((mm, 0.05, 0)), (0.06, 0.05, 3.0), 0)
            # a saw-tooth: the steep glazed side and the long slate one
            t = [B(x0, g + 6.3, zz + s2 * 3) for s2 in (-1, 1)]; t2 = [B(x0 + 3, g + 9.4, zz + s2 * 3) for s2 in (-1, 1)]; t3 = [B(x0 + 12, g + 6.3, zz + s2 * 3) for s2 in (-1, 1)]
            quad(M_GLS, t[0], t[1], t2[1], t2[0]); quad(M_SLT, t2[0], t2[1], t3[1], t3[0])
            for s2 in (0, 1):
                bmq = bmf(M_BRK); vv = [bmq.verts.new(p) for p in ((t[s2], t2[s2], t3[s2]) if s2 else (t[s2], t3[s2], t2[s2]))]; bmq.faces.new(vv)
        cx, cz = 63, D2 + 9; g = gy(cx, cz)
        box(M_BRK, B(cx, g + 2.5, cz), (5.2, 5.2, 5.4), 0)
        prev = None
        for q in range(9):
            r0 = 2.1 - q * 0.115; a = B(cx, g + 5 + q * 4, cz); cyl(M_BRK, a, a + Vector((0, 0, 4.02)), r0, 14, q == 8)
        a = B(cx, g + 40, cz); cyl(M_CONC, a, a + Vector((0, 0, 0.9)), 1.5, 14)
        for q, ch in enumerate('COTTON'): text(M_WHITE, ch, B(cx, g + 34 - q * 2.6, cz) + Vector((0, 1.62 + 0.13 * q * 0.7, 0)) , 2.0, math.pi)
        text(M_WHITE, 'COTTON MILL MOTOCROSS', B(-6, gy(-6, zz) + 5.4, zz) + Vector((0, 3.2, 0)), 1.7, math.pi)
    elif CITY == 'merseysands':
        # the seaside: a row of painted beach huts, a lifeguard's tower, flags and windbreaks
        CC = [M_RED, M_WHITE, M_BLUE, M_YELLOW, mat('mint', (0.14, 0.5, 0.36), 0.6), mat('pink', (0.72, 0.2, 0.28), 0.6)]
        for q in range(18):
            xx = -56 + q * 6.4; zz = D2 + 6; g = gy(xx, zz); col = CC[q % 6]; c = B(xx, g + 1.25, zz)
            box(col, c, (3.0, 3.0, 2.5), 0); box(M_WHITE, B(xx, g + 1.0, zz - 1.52), (1.1, 0.08, 2.0), 0); box(M_WOOD, B(xx, g + 0.12, zz - 2.2), (3.0, 1.4, 0.24), 0)
            e = [B(xx + s1 * 1.75, g + 2.45, zz + s2 * 1.7) for s2 in (-1, 1) for s1 in (-1, 1)]; r = [B(xx, g + 3.75, zz + s2 * 1.7) for s2 in (-1, 1)]
            quad(CC[(q + 2) % 6], e[0], r[0], r[1], e[2]); quad(CC[(q + 2) % 6], e[1], e[3], r[1], r[0])
            for s2 in (0, 1):
                bmq = bmf(col); vv = [bmq.verts.new(p) for p in ((e[s2 * 2], e[s2 * 2 + 1], r[s2]) if s2 == 0 else (e[3], e[2], r[1]))]; bmq.faces.new(vv)
        lx, lz = W2 - 2, D2 + 4; g = gy(lx, lz)
        for a1 in (-1, 1):
            for a2 in (-1, 1): a = B(lx + a1 * 1.5, g, lz + a2 * 1.5); cyl(M_WHITE, a, B(lx + a1 * 1.1, g + 4, lz + a2 * 1.1), 0.1, 6, False)
        box(M_WOOD, B(lx, g + 4, lz), (3.4, 3.4, 0.2), 0); box(M_RED, B(lx, g + 5.3, lz + 0.3), (2.4, 2.0, 2.4), 0); box(M_WHITE, B(lx, g + 6.6, lz + 0.2), (3.2, 3.0, 0.18), 0); box(M_DARK, B(lx, g + 5.6, lz - 0.72), (1.8, 0.06, 1.0), 0)
    van(-W2 + 12, -D2 - 16, 0, M_WHITE); van(-W2 + 20, -D2 - 16, 0, M_RED); gazebo(-W2 + 30, -D2 - 16, 0, M_BLUE)
elif kind == 'speedway':
    # the stand along the home straight (outside it, the south side), the pits beyond the bends, floodlights round
    grandstand(0, -D2 + 9, 0, 70, 6, 0.7)
    for fx, fz in ((-W2 + 6, -D2 + 6), (W2 - 6, -D2 + 6), (-W2 + 6, D2 - 6), (W2 - 6, D2 - 6), (-25, D2 - 3), (25, D2 - 3), (-W2 + 2, 0), (W2 - 2, 0)): floodlight(fx, fz, 16)
    for k in range(4): van(W2 - 14 + (k % 2) * 6, D2 - 14 - (k // 2) * 8, math.pi / 2, [M_WHITE, M_BLUE, M_RED, M_YELLOW][k])
    gazebo(W2 - 5, D2 - 22, 0, M_RED)
    text(M_WHITE, 'SMALLMEAD', B(0, gy(0, 0) + 0.08, 0) + Vector((0, 0, 0)), 4.0, 0, 0.01)
else:
    # the woodland paddock by the start, on the road side: vans, a gazebo, marshals' boards
    sx, sz, sh = at(D['start'], -hw - 9)
    for k in range(3): van(sx - 8 + k * 7, sz - 4, -sh, [M_WHITE, M_BLUE, M_DARK][k])
    gazebo(sx + 14, sz - 3, -sh, M_GREEN)
    boards_along(D['start'] - 30, D['start'] + 24, -hw - 2.2, 9, 0.8)
    if CITY == 'thedowns':
        # the balloon fiesta on the Downs: two hot air balloons moored inside the course, one by the paddock
        def balloon(x, z, r, cols, lift):
            g = gy(x, z); base = g + lift; seg, rng = 24, 14
            def ring(q):
                t = q / rng   # 0 the mouth, 1 the crown
                if t < 0.45: rr = r * (0.16 + 0.84 * math.sin(t / 0.45 * math.pi / 2) ** 1.15); yy = t / 0.45 * r * 1.35
                else: a = (t - 0.45) / 0.55 * math.pi / 2; rr = r * math.cos(a); yy = r * 1.35 + math.sin(a) * r * 0.95
                return rr, yy
            for k in range(seg):
                a0, a1 = k / seg * 6.28318, (k + 1) / seg * 6.28318; col = cols[k // 2 % len(cols)]
                for q in range(rng):
                    (r0, y0), (r1, y1) = ring(q), ring(q + 1); m2 = cols[(k // 2 + 1) % len(cols)] if q in (6, 7) else col
                    P = [B(x + math.cos(a) * rr, base + 3.2 + yy, z + math.sin(a) * rr) for a, rr, yy in ((a0, r0, y0), (a0, r1, y1), (a1, r1, y1), (a1, r0, y0))]
                    if r1 < 0.05: bmq = bmf(m2); bmq.faces.new([bmq.verts.new(p) for p in (P[0], P[1], P[3])])
                    else: quad(m2, *P)
            box(M_WOOD, B(x, base + 0.6, z), (1.5, 1.2, 1.1), 0)
            for sx2 in (-1, 1):
                for sz2 in (-1, 1): cyl(M_DARK, B(x + sx2 * 0.7, base + 1.1, z + sz2 * 0.55), B(x + sx2 * r * 0.12, base + 3.2, z + sz2 * r * 0.12), 0.025, 4, False); cyl(M_WHITE, B(x + sx2 * 0.7, base + 0.8, z + sz2 * 0.55), B(x + sx2 * 5, gy(x + sx2 * 5, z + sz2 * 5), z + sz2 * 5), 0.02, 4, False)
            cyl(M_LAMP, B(x, base + 2.3, z), B(x, base + 3.1, z), 0.16, 6)
        M_TEAL = mat('teal', (0.03, 0.42, 0.45), 0.6); M_MAG = mat('magenta', (0.62, 0.06, 0.3), 0.6)
        BL = []
        for x, z in [(60, 42), (-76, 0), (0, -52), (46, 6), (-30, 24), (-66, 46), (30, -52)]:
            if not near_track(x, z, 8.5) and all(math.hypot(x - a, z - b) > 45 for a, b in BL): BL.append((x, z))
        print('balloons', BL)
        for q, (x, z) in enumerate(BL[:3]): balloon(x, z, 6.6 - q * 0.5, [[M_RED, M_WHITE], [M_YELLOW, M_BLUE], [M_TEAL, M_MAG]][q], [0.2, 9, 4][q])

# ---------------------------------------------------------------- one object per material, then out
for m, bm in BM.items():
    me = bpy.data.meshes.new(m); bm.to_mesh(me); bm.free(); me.materials.append(MATS[m])
    ob = bpy.data.objects.new(m, me); sc.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = m in ('log',)
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in sc.objects if o.type == 'MESH')
print('objects', len([o for o in sc.objects if o.type == 'MESH']), 'tris', tris)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=86, export_apply=True, export_yup=True)
print('DONE', OUT, os.path.getsize(OUT))
