# (v1.3.1) Builds a motorbike venue in Blender from tools/racing/build_moto_tracks.mjs's output: the track (the same
# rows the bikes ride on, so what you see is what you land on), its dirt (a tileable texture made here for each surface:
# woodland loam, supercross clay, speedway shale), the ground round it (the arena's floor, the speedway's infield, the
# paddock), and everything built there: start arch / gate / tapes, logs, staked tape, hay bales, tuff blocks, board and
# air fences, grandstands with a crowd, floodlights, sponsor boards, vans and a gazebo. Each material's pieces are
# joined into one mesh (a dozen draw calls for the venue). Exports www/props/moto/<id>.glb in the venue's frame
# (glTF x = the venue's x, z = its z, y = height above its y0).
#   python tools/racing/moto_blender.py -- <moto_<id>_blender.json> <out.glb>
import bpy, bmesh, sys, json, math, random, os
import numpy as np
from mathutils import Vector, Matrix

A = sys.argv[sys.argv.index('--') + 1:]
D = json.load(open(A[0])); OUT = A[1]
random.seed(hash(D['id']) & 0xffff)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
TMP = os.path.join(os.path.dirname(os.path.abspath(OUT)), '_tex'); os.makedirs(TMP, exist_ok=True)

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
def dirt_image(kind):
    n = 512
    big, mid, fine = noise(n, 1.6, 1), noise(n, 1.0, 2), noise(n, 0.3, 3)
    if kind == 'loam':   base, var, fleck = np.array([0.31, 0.215, 0.135]), 0.22, np.array([0.30, 0.22, 0.10])
    elif kind == 'clay': base, var, fleck = np.array([0.36, 0.24, 0.15]), 0.18, np.array([0.45, 0.33, 0.22])
    else:                base, var, fleck = np.array([0.50, 0.22, 0.10]), 0.13, np.array([0.62, 0.34, 0.18])   # shale
    v = 1 + var * (0.6 * big + 0.3 * mid + 0.25 * fine)
    img = base[None, None, :] * v[:, :, None]
    # stones / leaf litter: the brightest of the fine noise
    m = (fine > 2.1)[:, :, None]; img = np.where(m, fleck[None, None, :] * (1 + 0.2 * mid[:, :, None]), img)
    if kind == 'loam':   # dark damp patches
        img *= (1 - 0.25 * np.clip(big - 0.8, 0, 1))[:, :, None]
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
def track():
    me = bpy.data.meshes.new('track'); bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap'); col = bm.loops.layers.color.new('Col')
    V = []
    for i in range(n):
        x, z, h, s = rows[i]; ux, uz = -math.sin(h), math.cos(h)
        V.append([bm.verts.new(B(x + ux * lateral(i, k), Y[i][k], z + uz * lateral(i, k))) for k in range(len(OFF))])
    def shade(i, k):
        o = OFF[k]; a = abs(o) / hw
        c = 1.0
        if surf != 'shale':
            for rr in (-0.36, 0.36):   # two ruts worn along the racing line
                c -= 0.13 * math.exp(-((o / hw - rr) / 0.12) ** 2)
        else: c -= 0.1 * math.exp(-((o / hw + 0.55) / 0.25) ** 2)   # the speedway's dark line, near the inside
        if a > 1.0: c *= 0.78                                         # the skirt, loose and darker
        c *= 0.92 + 0.08 * math.sin(rows[i][3] * 0.37 + k)
        return (c, c * 0.98, c * 0.95, 1)
    for i in range(n):
        j = (i + 1) % n
        for k in range(len(OFF) - 1):
            f = bm.faces.new((V[i][k], V[j][k], V[j][k + 1], V[i][k + 1]))
            f.smooth = True
            for l, (ii, kk) in zip(f.loops, ((i, k), (j, k), (j, k + 1), (i, k + 1))):
                s = rows[ii][3] if not (ii == 0 and i == n - 1) else D['L']
                l[uv].uv = (lateral(ii, kk) / 3.2, s / 3.2); l[col] = shade(ii, kk)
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
M_SEAT = mat('seats', (0.07, 0.22, 0.55), 0.5)
M_CONC = mat('concrete', (0.55, 0.55, 0.53), 0.9)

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
    # the supercross start gate: a steel frame across the start, a drop gate for each rider, and the banner over it
    x, z, h, w = p['x'], p['z'], p['h'], p['w']; y = p['y']; ux, uz = -math.sin(h), math.cos(h)
    rot = -h + math.pi / 2
    box(M_METAL, B(x - math.cos(h) * 0.5, y + 0.06, z - math.sin(h) * 0.5), (w, 0.9, 0.12), rot)
    for k in range(8):
        o = -w / 2 + (k + 0.5) * w / 8
        box(M_YELLOW if k % 2 else M_WHITE, B(x + ux * o, y + 0.32, z + uz * o), (w / 8 - 0.06, 0.05, 0.5), rot)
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
            ha = p['h']; inw = Vector((math.sin(ha) * 0.4, math.cos(ha) * 0.4, 0))   # towards the track (the inside, + left)
            box(M_RED if (k // 2) % 2 else M_WHITE, B(p['x'], p['y'] + 0.6, p['z']) - inw * 0.0 + Vector((-math.sin(ha) * -0.45, -math.cos(ha) * -0.45, 0)) * -1, (2.1, 0.75, 1.15), -ha)

# ---------------------------------------------------------------- the ground about the track
area = D['area']; W2, D2 = area['W'] / 2, area['D'] / 2
kind = D['kind']
if kind == 'supercross':
    mat('floor', image=dirt, rough=0.97)
    patch('floor', -W2 - 4, -D2 - 4, W2 + 4, D2 + 4, 0.03, 3.0, uvscale=6.0)
elif kind == 'speedway':
    # the infield: a fan from the middle out to the track's inside edge (the oval is convex; anticlockwise, the inside
    # is the left, + across), just under the edge so the shale overlaps it
    mat('infield', (0.16, 0.34, 0.11), 0.95)
    bm = bmf('infield'); ki = len(OFF) - 2
    cen = bm.verts.new(B(0, gy(0, 0) + 0.04, 0)); ring = []
    for i in range(n):
        x, z, h, _ = rows[i]; o = OFF[ki] + 0.05
        ring.append(bm.verts.new(B(x - math.sin(h) * o, Y[i][ki] - 0.03, z + math.cos(h) * o)))
    for i in range(n): bm.faces.new((cen, ring[(i + 1) % n], ring[i]) if True else ())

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
            box(M_CROWD, p, (0.4, 0.3, 0.55), rot); box(M_CROWD, p + Vector((0, 0, 0.42)), (0.2, 0.2, 0.22), rot)
            cm.faces.ensure_lookup_table()
            for fi in range(before, len(cm.faces)):
                for l in cm.faces[fi].loops: l[colL] = (*(col if fi - before < 6 else skin), 1)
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
SPONSORS = ['GREEN COUNTY', 'KESTREL', 'SHART FM', 'TECHZONE', 'BERKS TYRES', 'APEX', 'SONNING BAY', 'HURST MOTORS']
def boards_along(s0, s1, o, every, hgt=0.9):
    for k, s in enumerate(range(int(s0), int(s1), every)):
        x, z, h = at(s, o); c = B(x, gy(x, z) + hgt / 2 + 0.05, z)
        col = [M_BLUE, M_RED, M_GREEN, M_DARK][k % 4]
        banner_board(c, -h, every - 0.4, hgt, SPONSORS[k % len(SPONSORS)], col, M_WHITE if col != M_YELLOW else M_DARK, hgt * 0.45)

if kind == 'supercross':
    # the stand along the start straight (the south side), floodlights at the corners, boards on the far side
    grandstand(0, -D2 - 1, 0, 96, 7, 0.5)
    for fx, fz in ((-W2 + 2, -D2 + 2), (W2 - 2, -D2 + 2), (-W2 + 2, D2 - 2), (W2 - 2, D2 - 2), (0, D2 - 1)): floodlight(fx, fz, 20)
    for k, xx in enumerate(range(-60, 61, 8)):
        banner_board(B(xx, gy(xx, D2 + 1) + 0.55, D2 + 1), 0, 7.6, 1.0, SPONSORS[k % len(SPONSORS)], [M_BLUE, M_RED, M_DARK][k % 3], M_WHITE, 0.45)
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
