"""Sonning House: the house, its grounds, the gate and the garage under the lawn, built in Blender 5.1+ and exported
for the game (www/assets/sonning). The plan is layout.py's; the game reads the same plan (estate.json).

Coordinates are the layout's: metres, x east, z south, y up from the lawn (z becomes Blender's -Y).
  grounds.glb   the lawns, the drive and the forecourt, the fence and its gate (two leaves the game swings), the
                trees, the beds, the walkway and summer house, the ramp down: lit by the game's sun, with baked AO
  house.glb     the outside of the house, its glass see-through: game-lit, baked AO
  interior.glb  every room inside, furnished; its light (downlights, pendants, the chandelier, coves, the pool's own
                light, lamps, a little sky through the glass) baked by Cycles into a colour per vertex
  garage.glb    the ten-car garage under the lawn, its light baked the same way; its door is its own node

  python tools/sonning/art.py && blender -b -P tools/sonning/model.py
  SONNING_SAMPLES=24 for a quick bake; SONNING_ONLY=grounds|house|interior|garage to build one;
  SONNING_PREVIEW=1 lets an older Blender make a preview (the release build is Blender 5.1 or newer)."""
import bpy, bmesh, json, math, os, shutil, subprocess, sys, time
import numpy as np
from pathlib import Path
from math import cos, sin, pi
from mathutils import Vector, Matrix

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import layout as L

ROOT = HERE.parents[1]
OUT = ROOT / 'www/assets/sonning'; OUT.mkdir(parents=True, exist_ok=True)
TEX = HERE / 'textures'
if bpy.app.version < (5, 1, 0) and not os.getenv('SONNING_PREVIEW'): raise RuntimeError('Use Blender 5.1 or newer')
SAMPLES = int(os.getenv('SONNING_SAMPLES', '128'))
ONLY = os.getenv('SONNING_ONLY', '')
bpy.ops.wm.read_factory_settings(use_empty=True)
print('Blender', bpy.app.version_string, flush=True)

# ---------------------------------------------------------------------------------------------------------------------
# materials: palette.py (base colour, metallic, roughness, emission, texture, tile)
from palette import SPEC, TRANSPARENT
MATS = {}
IMAGES = {}


def material(name):
    if name in MATS: return MATS[name]
    col, metal, rough, ecol, estr, tex, tile = SPEC[name]
    m = bpy.data.materials.new(name); m.diffuse_color = (*col, 1)
    m.use_nodes = True
    nt = m.node_tree; bs = nt.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*col, 1)
    bs.inputs['Metallic'].default_value = metal; bs.inputs['Roughness'].default_value = rough
    if tex:
        if tex not in IMAGES: IMAGES[tex] = bpy.data.images.load(str(TEX / tex))
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = IMAGES[tex]
        nt.links.new(n.outputs['Color'], bs.inputs['Base Color'])
    if estr:
        bs.inputs['Emission Color'].default_value = (*ecol, 1)
        bs.inputs['Emission Strength'].default_value = estr
    if name in TRANSPARENT:
        bs.inputs['Alpha'].default_value = TRANSPARENT[name]
        try: m.surface_render_method = 'BLENDED'
        except Exception:
            try: m.blend_method = 'BLEND'
            except Exception: pass
    MATS[name] = m
    return m


# ---------------------------------------------------------------------------------------------------------------------
# geometry, gathered per (group, material) and turned into one mesh each
BATCH = {}
GROUP = ['main']
PIVOT = {}


def V3(p): return np.asarray(p, np.float64)


def face(mat, pts, uv=None, hint=None):
    """One polygon (layout coordinates). hint: a vector the face's normal should point along."""
    pts = [tuple(map(float, p)) for p in pts]
    if mat in ('screen', 'mirror') and len(pts) == 4 and hint is not None and abs(hint[1]) < .5:
        P = np.array(pts); c = P.mean(0); ext = P.max(0) - P.min(0)
        HUNG.append((mat, c[0], c[1], c[2], max(ext[0], ext[2]), ext[1], (round(hint[0]), round(hint[2]))))
    if hint is not None and len(pts) >= 3:
        a, b, c = V3(pts[0]), V3(pts[1]), V3(pts[2])
        n = np.cross(b - a, c - a)
        if np.dot(n, n) < 1e-18 and len(pts) > 3: n = np.cross(c - a, V3(pts[3]) - a)
        if np.dot(n, V3(hint)) < 0:
            pts = pts[::-1]
            if uv: uv = uv[::-1]
    if uv is None: uv = auto_uv(mat, pts)
    b = BATCH.setdefault((GROUP[0], mat), dict(v=[], f=[], uv=[]))
    o = len(b['v'])
    b['v'].extend((x, -z, y) for x, y, z in pts)
    b['f'].append(tuple(range(o, o + len(pts)))); b['uv'].extend(uv)


def auto_uv(mat, pts):
    tile = SPEC[mat][6] or (1, 1)
    P = np.array(pts)
    if len(P) < 3: return [(0, 0)] * len(P)
    n = np.cross(P[1] - P[0], P[2] - P[0])
    if len(P) > 3 and np.dot(n, n) < 1e-18: n = np.cross(P[2] - P[0], P[3] - P[0])
    ax = int(np.argmax(np.abs(n)))
    if ax == 0: uvs = P[:, [2, 1]] * [1 if n[0] < 0 else -1, 1]
    elif ax == 1: uvs = P[:, [0, 2]] * [1, -1]
    else: uvs = P[:, [0, 1]] * [1 if n[2] > 0 else -1, 1]
    return [(u / tile[0], v / tile[1]) for u, v in uvs]


def poly(mat, pts, center=None, uv=None):
    if center is None: face(mat, pts, uv); return
    c = np.mean(np.array(pts, float), 0)
    face(mat, pts, uv, hint=c - V3(center))


def box(mat, x, y, z, w, h, d, top=True, bottom=True, sides=True):
    """A box centred at (x, y, z)."""
    a, b, c = w / 2, h / 2, d / 2; C = (x, y, z)
    p = [(x + i * a, y + j * b, z + k * c) for i, j, k in [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]]
    for ids, ok in [((0, 3, 2, 1), sides), ((4, 5, 6, 7), sides), ((0, 4, 7, 3), sides), ((5, 1, 2, 6), sides), ((3, 7, 6, 2), top), ((0, 1, 5, 4), bottom)]:
        if ok: poly(mat, [p[i] for i in ids], C)


def slab(mat, x0, z0, x1, z1, y0, y1, **kw):
    box(mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, abs(x1 - x0), abs(y1 - y0), abs(z1 - z0), **kw)


def rbox(mat, x, y, z, w, h, d, r=.04, n=3, top=True):
    """A box with its vertical edges and top edges rounded (upholstery, worktops): a rounded plan, swept up."""
    r = min(r, w / 2 - 1e-3, d / 2 - 1e-3)
    pts = []
    for cx, cz, a0 in ((x + w / 2 - r, z + d / 2 - r, 0), (x - w / 2 + r, z + d / 2 - r, pi / 2), (x - w / 2 + r, z - d / 2 + r, pi), (x + w / 2 - r, z - d / 2 + r, 1.5 * pi)):
        for k in range(n + 1):
            t = a0 + (pi / 2) * k / n; pts.append((cx + r * cos(t), cz + r * sin(t)))
    y0, y1 = y - h / 2, y + h / 2
    m = len(pts)
    for i in range(m):
        (xa, za), (xb, zb) = pts[i], pts[(i + 1) % m]
        face(mat, [(xa, y0, za), (xb, y0, zb), (xb, y1 - r * .5, zb), (xa, y1 - r * .5, za)], hint=((xa + xb) / 2 - x, 0, (za + zb) / 2 - z))
        if top:
            ia = ((xa - x) * .9 + x, (za - z) * .9 + z); ib = ((xb - x) * .9 + x, (zb - z) * .9 + z)
            face(mat, [(xa, y1 - r * .5, za), (xb, y1 - r * .5, zb), (ib[0], y1, ib[1]), (ia[0], y1, ia[1])], hint=((xa + xb) / 2 - x, r, (za + zb) / 2 - z))
    if top: face(mat, [((px - x) * .9 + x, y1, (pz - z) * .9 + z) for px, pz in pts], hint=(0, 1, 0))
    face(mat, [(px, y0, pz) for px, pz in pts], hint=(0, -1, 0))


def lathe(mat, x, y, z, prof, n=20, sx=1.0, sz=1.0):
    """Revolve a profile [(r, h), ...] about the vertical at (x, z)."""
    for i in range(n):
        t0, t1 = 2 * pi * i / n, 2 * pi * (i + 1) / n
        for (r0, h0), (r1, h1) in zip(prof, prof[1:]):
            dr, dh = r1 - r0, h1 - h0
            if abs(dr) < 1e-9 and abs(dh) < 1e-9: continue
            def P(t, r, h): return (x + r * cos(t) * sx, y + h, z + r * sin(t) * sz)
            tm = (t0 + t1) / 2
            hint = (cos(tm) * sx * dh, -dr, sin(tm) * sz * dh)
            if r0 < 1e-9: pts = [P(t0, r0, h0), P(t1, r1, h1), P(t0, r1, h1)]
            elif r1 < 1e-9: pts = [P(t0, r0, h0), P(t1, r0, h0), P(t0, r1, h1)]
            else: pts = [P(t0, r0, h0), P(t1, r0, h0), P(t1, r1, h1), P(t0, r1, h1)]
            face(mat, pts, hint=hint)


def cyl(mat, x, y, z, r, h, n=12): lathe(mat, x, y, z, [(0, 0), (r, 0), (r, h), (0, h)], n)


def ball(mat, x, y, z, r, n=10, sy=1.0, sx=1.0, sz=1.0):
    prof = [(r * sin(pi * k / n), -r * cos(pi * k / n) * sy) for k in range(n + 1)]
    lathe(mat, x, y, z, prof, 2 * n, sx, sz)


def sweep(mat, path, prof, center, closed=False, cap=True):
    """Sweep a profile [(out, up), ...] along a plan path [(x, y, z), ...]; `out` points away from center (x, z)."""
    path = [V3(p) for p in path]; N = len(path)
    frames = []
    for i in range(N):
        a = path[(i - 1) % N] if (closed or i > 0) else path[i]
        b = path[(i + 1) % N] if (closed or i < N - 1) else path[i]
        t = b - a; t[1] = 0; t /= (np.linalg.norm(t) + 1e-12)
        o = np.array([t[2], 0, -t[0]])
        if np.dot(o, path[i] - np.array([center[0], path[i][1], center[1]])) < 0: o = -o
        frames.append(o)
    up = np.array([0, 1, 0])
    pr = list(prof) + [prof[0]]
    for i in range(N if closed else N - 1):
        j = (i + 1) % N
        for (o0, h0), (o1, h1) in zip(pr, pr[1:]):
            q = [path[i] + frames[i] * o0 + up * h0, path[j] + frames[j] * o0 + up * h0, path[j] + frames[j] * o1 + up * h1, path[i] + frames[i] * o1 + up * h1]
            om = (frames[i] + frames[j]) / 2
            face(mat, q, hint=om * (h1 - h0) - up * (o1 - o0))
    if cap and not closed and N > 1:
        for i, d in ((0, path[0] - path[1]), (N - 1, path[-1] - path[-2])):
            face(mat, [path[i] + frames[i] * o + up * h for o, h in prof], hint=d)


def tube(mat, pts, r, n=6):
    """A round bar along a 3D polyline (handrails, branches, frames)."""
    P = [V3(p) for p in pts]
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]; d = b - a; L = np.linalg.norm(d)
        if L < 1e-6: continue
        d /= L; u = np.cross(d, [0, 1, 0]) if abs(d[1]) < .95 else np.cross(d, [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(d, u)
        ra, rb = (r if np.isscalar(r) else r[i]), (r if np.isscalar(r) else r[i + 1])
        for k in range(n):
            t0, t1 = 2 * pi * k / n, 2 * pi * (k + 1) / n
            q = [a + (u * cos(t0) + v * sin(t0)) * ra, b + (u * cos(t0) + v * sin(t0)) * rb, b + (u * cos(t1) + v * sin(t1)) * rb, a + (u * cos(t1) + v * sin(t1)) * ra]
            face(mat, q, hint=u * cos((t0 + t1) / 2) + v * sin((t0 + t1) / 2))


def grid(mat, o, du, dv, nu, nv, hint):
    """A flat panel split into nu x nv cells (so the bake has vertices to put light on)."""
    o, du, dv = V3(o), V3(du), V3(dv)
    for i in range(nu):
        for j in range(nv):
            q = [o + du * (i / nu) + dv * (j / nv), o + du * ((i + 1) / nu) + dv * (j / nv),
                 o + du * ((i + 1) / nu) + dv * ((j + 1) / nv), o + du * (i / nu) + dv * ((j + 1) / nv)]
            face(mat, q, hint=hint)


def floor_grid(mat, x0, z0, x1, z1, y, up=True, cell=.7):
    nu = max(1, round(abs(x1 - x0) / cell)); nv = max(1, round(abs(z1 - z0) / cell))
    grid(mat, (x0, y, z0), (x1 - x0, 0, 0), (0, 0, z1 - z0), nu, nv, (0, 1 if up else -1, 0))


def extrude(mat, pts, y0, y1):
    """A prism from a plan polygon [(x, z), ...] between heights y0 and y1."""
    cx, cz = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts); n = len(pts)
    for i in range(n):
        (xa, za), (xb, zb) = pts[i], pts[(i + 1) % n]
        face(mat, [(xa, y0, za), (xb, y0, zb), (xb, y1, zb), (xa, y1, za)], hint=((xa + xb) / 2 - cx, 0, (za + zb) / 2 - cz))
    face(mat, [(x, y1, z) for x, z in pts], hint=(0, 1, 0)); face(mat, [(x, y0, z) for x, z in pts], hint=(0, -1, 0))


def vwall(mat, x0, z0, x1, z1, y0, y1, inward, cell=.7):
    """A vertical panel from (x0, z0) to (x1, z1), facing `inward` (a plan direction)."""
    Lh = math.hypot(x1 - x0, z1 - z0)
    if Lh < 1e-4 or y1 - y0 < 1e-4: return
    grid(mat, (x0, y0, z0), (x1 - x0, 0, z1 - z0), (0, y1 - y0, 0), max(1, round(Lh / cell)), max(1, round((y1 - y0) / cell)), (inward[0], 0, inward[1]))


ICO = {}


def ico(level):
    """A unit icosphere: (vertices, triangles), subdivided `level` times."""
    if level in ICO: return ICO[level]
    t = (1 + 5 ** .5) / 2
    V = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
    F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8),
         (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    V = [np.array(v, float) / np.linalg.norm(v) for v in V]
    for _ in range(level):
        mid = {}; F2 = []
        def m(a, b):
            k = (min(a, b), max(a, b))
            if k not in mid: c = V[a] + V[b]; V.append(c / np.linalg.norm(c)); mid[k] = len(V) - 1
            return mid[k]
        for a, b, c in F:
            ab, bc, ca = m(a, b), m(b, c), m(c, a); F2 += [(a, ab, ca), (b, bc, ab), (c, ca, bc), (ab, bc, ca)]
        F = F2
    ICO[level] = (np.array(V), F); return ICO[level]


def crown(mat, x, y, z, r, rng, sy, lobes):
    """(v1.6.9) A tree's crown: a fine sphere pushed out into soft lobes (as foliage masses bunch), flattened a little
    underneath; the faces turned to the sky in a lighter, sunlit green."""
    V, F = ico(3 if r > 3.0 else 2)
    C = [np.array(v) / np.linalg.norm(v) for v in rng.normal(size=(lobes, 3))]
    W = rng.uniform(.12, .26, lobes); K = rng.uniform(8, 14, lobes)
    d = np.ones(len(V)) * .8
    for c, w, k in zip(C, W, K): d += w * np.exp(k * (V @ c - 1))
    ph = rng.uniform(0, 6.3, 6)                                            # (a fine ruffle: leaf clusters)
    d += .045 * np.sin(V[:, 0] * 13 + ph[0]) * np.sin(V[:, 1] * 11 + ph[1]) * np.sin(V[:, 2] * 14 + ph[2])
    d += .03 * np.sin(V[:, 0] * 23 + ph[3]) * np.sin(V[:, 1] * 21 + ph[4]) * np.sin(V[:, 2] * 25 + ph[5])
    P = V * d[:, None]
    P[:, 1] *= sy; P[:, 1] = np.where(P[:, 1] < 0, P[:, 1] * .75, P[:, 1])
    P = P * r + np.array([x, y, z])
    for a, b, c in F:
        n = np.cross(P[b] - P[a], P[c] - P[a]); n /= np.linalg.norm(n) + 1e-12
        cen = (P[a] + P[b] + P[c]) / 3
        face('leaf3' if n[1] > .45 else mat, [P[a], P[b], P[c]], hint=cen - np.array([x, y, z]))


# (v1.7.0) Outdoors, foliage is not modelled: it is listed here (estate.json 'cards') and the game draws it with the
# map's own leaf-card crowns (vegetation.js: alpha-cut leaf clusters, translucent against the sun, swaying in the
# wind), so the estate's trees and shrubs match every other tree in the county. The trunks and limbs stay modelled.
# Each: x, y, z, radii (x, y, z), tint (sonning.js CARD_TINT), kind (0 a tree's crown cluster, 1 a shrub, few cards).
CARDS = []
CARD = dict(on=False)
TINT = dict(leaf=0, leaf2=1, leaf3=2, yew=3, box=4, olive=5, willow=6, birch=7, copper=8)


def card(x, y, z, rx, ry, rz, tint, kind=0):
    CARDS.append([round(float(v), 2) for v in (x, y, z, rx, ry, rz)] + [int(tint), int(kind)])


def leafy(mat, x, y, z, r, rng, lumps=5, sy=.8, n=6):
    """A crown (trees, shrubs, topiary). Small crowns: a few overlapping, squashed balls. (v1.6.9) A tree's (r > 1.2 m)
    is one lobed mass (crown() above), so its outline breaks up as foliage does. (v1.7.0) Outdoors: leaf cards."""
    if CARD['on'] and mat in TINT:
        t = TINT[mat]
        if r > 1.0:      # a tree's crown: a few overlapping clusters, so its outline is broken, not one ball
            card(x, y, z, r * .92, r * sy * .92, r * .92, t, 0)
            for k in range(max(2, lumps // 2)):
                a = rng.random() * 2 * pi; d = r * (.35 + .3 * rng.random()); rr = r * (.5 + .2 * rng.random())
                card(x + d * cos(a), y + (rng.random() - .35) * r * sy * .7, z + d * sin(a), rr, rr * sy * 1.05, rr, t if rng.random() < .7 else TINT['leaf3'], 0)
        else:
            card(x, y, z, r, r * sy, r, t, 1)
        return
    if r <= 1.2 or mat not in ('leaf', 'leaf2'):
        for k in range(lumps):
            a = rng.random() * 2 * pi; d = r * .45 * rng.random()
            rr = r * (.55 + .35 * rng.random())
            ball(mat, x + d * cos(a), y + (rng.random() - .3) * r * .5, z + d * sin(a), rr, n, sy)
        return
    crown(mat, x, y, z, r, rng, sy, 18 + lumps * 3)


FONT = None


def lettering(body, x, y, z, size, mat='brass', facing=(1, 0), depth=.015):
    """Raised lettering standing up at (x, y, z), reading out along `facing` (a plan direction)."""
    global FONT
    if FONT is None:
        f = next((p for n in ('Caladea-Regular.ttf', 'DejaVuSerif.ttf') for p in Path('/usr/share/fonts').rglob(n)), None)
        FONT = bpy.data.fonts.load(str(f)) if f else None
    c = bpy.data.curves.new(body, 'FONT'); c.body = body; c.align_x = 'CENTER'; c.align_y = 'CENTER'
    c.size = size; c.extrude = depth; c.resolution_u = 3; c.space_character = 1.15
    if FONT: c.font = FONT
    c.materials.append(material(mat))
    o = bpy.data.objects.new(body[:20], c); bpy.context.collection.objects.link(o)
    o.location = (x, -z, y); o.rotation_euler = (pi / 2, 0, math.atan2(-facing[1], facing[0]) + pi / 2)   # (v1.6.9: was half a turn out: read mirrored)
    o['sonning_group'] = GROUP[0]
    return o


# ---------------------------------------------------------------------------------------------------------------------
# the land: the tiles' own heights round the estate (tools/sonning/terrain.json), and the lawn the estate is laid to
TER = json.loads((HERE / 'terrain.json').read_text())
TH = np.array(TER['rows'], float)


def terrain(x, z):
    gx = (x - TER['x0']) / TER['step']; gz = (z - TER['z0']) / TER['step']
    i = int(np.clip(np.floor(gx), 0, TH.shape[1] - 2)); j = int(np.clip(np.floor(gz), 0, TH.shape[0] - 2))
    u = np.clip(gx - i, 0, 1); v = np.clip(gz - j, 0, 1)
    h = TH[j, i] * (1 - u) * (1 - v) + TH[j, i + 1] * u * (1 - v) + TH[j + 1, i] * (1 - u) * v + TH[j + 1, i + 1] * u * v
    return h - L.Y0


def depth(x, z, r): return min(x - r[0], r[2] - x, z - r[1], r[3] - z)


def smooth(t): t = min(1.0, max(0.0, t)); return t * t * (3 - 2 * t)


def inside(x, z):
    return (L.RECT[0] <= x <= L.RECT[2] and L.RECT[1] <= z <= L.RECT[3]) or (L.APRON[0] <= x <= L.APRON[2] and L.APRON[1] <= z <= L.APRON[3])


def edge_dist(x, z):
    """How far (x, z) is inside the estate and its apron together (0 at the fence or outside)."""
    if not inside(x, z): return 0.0
    best = 1e9
    for ax, az, bx, bz in L.EDGES:
        ex, ez = bx - ax, bz - az; t = max(0.0, min(1.0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)))
        best = min(best, math.hypot(x - ax - ex * t, z - az - ez * t))
    return best


def ground(x, z):
    """The lawn's height (as the game's estate ground, sonning.js lawnAt): level inside, the land at the fence."""
    w = smooth(edge_dist(x, z) / L.BLEND)
    return terrain(x, z) * (1 - w)


def ramp_y(z):
    R = L.RAMP; t = (z - R['z0']) / (R['z1'] - R['z0']); Lr = R['z1'] - R['z0']; e = R['ease'] / Lr
    # a straight fall between two eased ends: no car grounds its nose at the top or its tail at the bottom
    s = 1 / (1 - e)                                              # the slope of the straight part, in units of the drop
    if t <= 0: return 0.0
    if t >= 1: return -R['drop']
    if t < e: f = s * t * t / (2 * e)
    elif t > 1 - e: f = 1 - s * (1 - t) ** 2 / (2 * e)
    else: f = s * (t - e / 2)
    return -R['drop'] * f


def in_rect(x, z, r, pad=0.0): return r[0] - pad <= x <= r[2] + pad and r[1] - pad <= z <= r[3] + pad


def drive_dist(x, z):
    P = L.DRIVE; best = 1e9
    for (ax, az), (bx, bz) in zip(P, P[1:]):
        ex, ez = bx - ax, bz - az; t = max(0.0, min(1.0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)))
        best = min(best, math.hypot(x - ax - ex * t, z - az - ez * t))
    return best


BOLLARDS = []       # the game's cars go round these too


# ---------------------------------------------------------------------------------------------------------------------
# the grounds
def lime(x, z, rng, H=11.0):
    """A common lime, as in an avenue: a clean straight trunk and a tall, rounded crown."""
    y = ground(x, z)
    lathe('bark', x, y - .2, z, [(0, 0), (.32, 0), (.24, 1.2), (.19, H * .55), (0, H * .55)], 8)
    for k in range(4):
        a = k * pi / 2 + rng.random(); tube('bark', [(x, y + H * .45, z), (x + 1.4 * cos(a), y + H * .66, z + 1.4 * sin(a))], [.12, .06], 5)
    if CARD['on']:
        card(x, y + H * .7, z, 3.0, 3.9, 3.0, TINT['leaf'], 0)
        for k in range(5):
            a = k * 2 * pi / 5 + rng.random() * .5; h = H * (.55 + .3 * rng.random())
            card(x + 1.8 * cos(a), y + h, z + 1.8 * sin(a), 2.0, 2.2, 2.0, TINT['leaf'] if k % 2 else TINT['leaf3'], 0)
        return
    leafy('leaf', x, y + H * .68, z, 3.4, rng, 6, 1.35, 7)


def oak(x, z, rng, s=1.0):
    y = ground(x, z)
    lathe('bark', x, y - .2, z, [(0, 0), (.7 * s, 0), (.5 * s, 1.4 * s), (.42 * s, 3.6 * s), (0, 3.6 * s)], 9)
    for k in range(6):
        a = k * 1.05 + rng.random() * .4; L1 = (3 + rng.random() * 2) * s
        tube('bark', [(x, y + 3.2 * s, z), (x + L1 * .55 * cos(a), y + (4.8 + rng.random()) * s, z + L1 * .55 * sin(a)), (x + L1 * cos(a), y + (6 + rng.random() * 1.5) * s, z + L1 * sin(a))], [.3 * s, .18 * s, .07 * s], 6)
    for k in range(9):
        a = rng.random() * 2 * pi; d = rng.random() * 4.2 * s
        leafy('leaf2', x + d * cos(a), y + (7.2 + rng.random() * 2.2) * s, z + d * sin(a), (2.3 + rng.random()) * s, rng, 2, .75, 6)


def willow(x, z, rng):
    """A weeping willow by the water: a leaning trunk, an open crown, and long curtains of fronds to the grass."""
    y = ground(x, z)
    tube('bark', [(x, y - .2, z), (x - .4, y + 2.5, z + .2), (x - .7, y + 4.2, z + .3)], [.55, .42, .3], 8)
    cx, cy, cz = x - .7, y + 6.0, z + .3
    for k in range(5):
        a = 2 * pi * k / 5 + rng.random() * .4
        tube('bark', [(cx, cy - 1.8, cz), (cx + 1.8 * cos(a), cy + .6, cz + 1.8 * sin(a)), (cx + 3.2 * cos(a), cy + .4, cz + 3.2 * sin(a))], [.22, .12, .05], 5)
    if CARD['on']:
        W = TINT['willow']
        card(cx, cy + .8, cz, 3.2, 2.0, 3.2, W, 0)
        card(cx + .6, cy + 1.8, cz - .4, 2.0, 1.4, 2.0, W, 0)
        # the curtain: tall, narrow clusters round the crown's edge, from its shoulder nearly to the grass
        for k in range(26):
            a = 2 * pi * k / 26 + rng.random() * .15; r0 = 3.0 + rng.random() * 1.0
            top = cy + .9 + rng.random() * .6; bot = y + .5 + rng.random() * 1.3; hh = (top - bot) / 2
            card(cx + r0 * cos(a), (top + bot) / 2, cz + r0 * sin(a), .75 + rng.random() * .3, hh, .75 + rng.random() * .3, W, 0)
        for k in range(12):
            a = 2 * pi * k / 12 + rng.random() * .3; r0 = 1.6 + rng.random()
            top = cy + .5; bot = y + 1.6 + rng.random() * 1.5; hh = (top - bot) / 2
            card(cx + r0 * cos(a), (top + bot) / 2, cz + r0 * sin(a), .9, hh, .9, W, 0)
        return
    leafy('leaf2', cx, cy + .5, cz, 3.0, rng, 5, .7, 7)
    leafy('leaf3', cx + .4, cy + 1.3, cz - .3, 1.9, rng, 3, .55, 6)
    # (v1.6.9) a curtain of many slim fronds: each an arc out from the crown and down, in three bends, narrowing
    for k in range(150):
        a = 2 * pi * k / 150 + rng.random() * .05; r0 = .9 + rng.random() * 2.6; out = .5 + rng.random() * .9
        m = 'leaf3' if rng.random() < .35 else 'leaf2'
        top = V3((cx + r0 * cos(a), cy + .1 + rng.random() * 1.0, cz + r0 * sin(a)))
        drop = top[1] - (y + .35 + rng.random() * 1.6)
        pts = [top + V3((cos(a) * out * f, -drop * f * f, sin(a) * out * f)) for f in (0, .3, .65, 1)]
        pts[1] = pts[1] + V3((cos(a) * .25, .25, sin(a) * .25))
        side = np.array([-sin(a), 0, cos(a)]) * (.12 + rng.random() * .08)
        for (p0, p1), w0, w1 in zip(zip(pts, pts[1:]), (1, .85, .55), (.85, .55, .2)):
            q = [p0 - side * w0, p0 + side * w0, p1 + side * w1, p1 - side * w1]
            face(m, q, hint=(cos(a), 0, sin(a))); face(m, q[::-1], hint=(-cos(a), 0, -sin(a)))


def cedar(x, z, rng):
    """A cedar of Lebanon: a massive trunk, limbs reaching out level, flat irregular plates of foliage on them."""
    y = ground(x, z)
    lathe('bark', x, y - .2, z, [(0, 0), (.9, 0), (.7, 2), (.45, 12), (0, 12)], 9)
    for k in range(9):
        a = rng.random() * 2 * pi; h = 2.6 + k * 1.05 + rng.random() * .4; reach = (7.2 - k * .55) * (.7 + .3 * rng.random())
        ex, ez = x + reach * cos(a), z + reach * sin(a)
        tube('bark', [(x, y + h - .4, z), (x + reach * .5 * cos(a), y + h, z + reach * .5 * sin(a)), (ex, y + h + .3, ez)], [.22, .14, .05], 5)
        for j in range(3):
            t = .45 + .3 * j; px, pz = x + reach * t * cos(a), z + reach * t * sin(a); r = 1.3 + rng.random() * 1.1
            if CARD['on']: card(px, y + h + .35, pz, r * (1 + .3 * rng.random()), .55, r * (.8 + .3 * rng.random()), TINT['yew'], 0); continue
            lathe('yew', px, y + h + .25, pz, [(0, -.25), (r * .9, -.12), (r, .05), (r * .7, .35), (0, .42)], 9, 1 + .3 * rng.random(), .7 + .3 * rng.random())
    leafy('yew', x, y + 12.2, z, 1.6, rng, 3, .5, 6)


def birch(x, z, rng):
    y = ground(x, z)
    tube('birch', [(x, y - .2, z), (x + .2, y + 4, z), (x + .1, y + 8, z + .2)], [.16, .12, .05], 6)
    if CARD['on']:
        for k, (dx, dy, dz, r) in enumerate(((0, 7.2, 0, 1.6), (.6, 6.2, .4, 1.2), (-.5, 6.4, -.4, 1.2), (.1, 8.3, .1, 1.1))):
            card(x + dx, y + dy, z + dz, r, r * 1.4, r, TINT['birch'], 0)
        return
    leafy('leaf2', x + .1, y + 7, z + .1, 1.9, rng, 4, 1.3, 6)


def olive_pot(x, z, y, rng):
    lathe('terracotta', x, y, z, [(0, 0), (.42, 0), (.5, .7), (.46, .75), (0, .75)], 24)
    if CARD['on']:
        tube('bark', [(x, y + .7, z), (x + .1, y + 1.4, z), (x - .05, y + 1.9, z)], [.07, .05, .03], 5)
        card(x, y + 2.15, z, .8, .62, .8, TINT['olive'], 1); card(x + .25, y + 2.45, z - .15, .5, .42, .5, TINT['olive'], 1); return
    # (v1.7.0) indoors, a modelled olive: a gnarled twin stem, limbs and twigs, and some hundreds of slim silvery leaves
    lathe('soil', x, y + .66, z, [(0, .04), (.44, .04), (.44, 0)], 14)
    tips = []
    for k in range(2):
        a = k * pi + rng.random(); lean = .12
        base, top = V3((x, y + .68, z)), V3((x + lean * cos(a), y + 1.45 + rng.random() * .1, z + lean * sin(a)))
        mid = (base + top) / 2 + V3((.06 * cos(a + 1.6), 0, .06 * sin(a + 1.6)))
        tube('bark', [base, mid, top], [.045, .035, .025], 6)
        for j in range(3):
            b = a + (j - 1) * 1.1 + rng.random() * .4; L1 = .35 + rng.random() * .25
            end = top + V3((L1 * cos(b), .3 + rng.random() * .35, L1 * sin(b)))
            tube('bark', [top, (top + end) / 2 + V3((0, .05, 0)), end], [.022, .014, .008], 5)
            tips.append((top, end))
    for p0, p1 in tips:
        for i in range(120):
            t = .3 + .7 * rng.random() ** .6; c = p0 + (p1 - p0) * t + V3(rng.normal(0, 1, 3) * (.04 + .11 * t)) * V3((1, .7, 1))
            u = V3(rng.normal(0, 1, 3)); u[1] = u[1] * .4 - .15; u /= np.linalg.norm(u) + 1e-9
            v = np.cross(u, V3((0, 1, 0))); v /= np.linalg.norm(v) + 1e-9
            Lf, wf = .13 + .06 * rng.random(), .024 + .01 * rng.random()
            q = [c, c + u * Lf * .45 + v * wf, c + u * Lf, c + u * Lf * .45 - v * wf]
            face('olivel' if i % 3 else 'leaf2', q, hint=(0, 1, 0))


def fig_pot(x, z, y, rng):
    """(v1.7.0) A fiddle-leaf fig: a slim stem in a stone pot, its big violin-shaped leaves held out and drooping."""
    lathe('portland', x, y, z, [(0, 0), (.32, 0), (.36, .55), (.34, .58), (0, .58)], 16)
    lathe('soil', x, y + .5, z, [(0, .04), (.32, .04), (.32, 0)], 14)
    base, top = V3((x, y + .52, z)), V3((x + .05, y + 2.05, z - .04))
    tube('bark', [base, (base + top) / 2 + V3((.04, 0, 0)), top], [.035, .028, .015], 6)
    for i in range(64):
        t = .3 + .7 * (i / 63) ** .7; c = base + (top - base) * t
        a = i * 2.4 + rng.random() * .3
        u = V3((cos(a), .05 + .35 * rng.random() - .35 * (1 - t), sin(a))); u /= np.linalg.norm(u)
        v = np.cross(u, V3((0, 1, 0))); v /= np.linalg.norm(v) + 1e-9
        n = np.cross(v, u); s = .8 + .4 * rng.random() * t
        st = c + u * .05; L = .36 * s; W = .17 * s
        pts = [st, st + u * L * .2 + v * W * .55, st + u * L * .55 + v * W * .75 + n * .02, st + u * L * .85 + v * W,
               st + u * L * 1.02, st + u * L * .85 - v * W, st + u * L * .55 - v * W * .75 + n * .02, st + u * L * .2 - v * W * .55]
        tube('leaf2', [c, st], [.006, .006], 3)
        mid = st + u * L * .5 + n * .03
        for k in range(len(pts)):
            face('leaf' if (i + k) % 2 else 'leaf3', [mid, pts[k], pts[(k + 1) % len(pts)]], hint=tuple(n))


def topiary(x, z, y, kind='cone', s=1.0):
    if kind == 'cone': lathe('yew', x, y, z, [(0, 0), (.55 * s, .1), (.4 * s, 1.2 * s), (0, 2.4 * s)], 12)
    else: ball('box', x, y + .5 * s, z, .55 * s, 6)


def border(x0, z0, x1, z1, rng, kinds=('lavender', 'rose', 'hydrangea', 'blossom'), y=None):
    """A planted bed: soil, then drifts of flowering shrubs, each a mound of leaves crowned with flowers."""
    yb = ground((x0 + x1) / 2, (z0 + z1) / 2) if y is None else y
    slab('soil', x0, z0, x1, z1, yb - .05, yb + .06, bottom=False)
    area = abs(x1 - x0) * abs(z1 - z0); n = int(area / 1.6)
    for k in range(n):
        x = x0 + (x1 - x0) * rng.random(); z = z0 + (z1 - z0) * rng.random(); kind = kinds[int(rng.random() * len(kinds))]
        r = .3 + rng.random() * .22
        if kind == 'lavender':
            if CARD['on']:                                          # a mound of grey-green leaves, spikes of flower over it
                card(x, yb + r * .45, z, r * 1.05, r * .55, r * 1.05, TINT['olive'], 1)
                for j in range(7):
                    a = rng.random() * 2 * pi; d = r * .7 * rng.random()
                    tube('lavender', [(x + d * cos(a), yb + r * .6, z + d * sin(a)), (x + d * 1.2 * cos(a), yb + r * 1.25 + .1 * rng.random(), z + d * 1.2 * sin(a))], [.025, .02], 3)
                continue
            ball('leaf2', x, yb + r * .4, z, r * .9, 3, .6); ball('lavender', x, yb + r * .95, z, r * .8, 3, .7)
            continue
        if CARD['on']:
            card(x, yb + r * .75, z, r * 1.15, r * .85, r * 1.15, TINT['box'] if kind != 'blossom' else TINT['leaf2'], 1)
            for j in range(5 + int(rng.random() * 4)):           # flower heads, in the leaves' top
                a = rng.random() * 2 * pi; d = r * .75 * rng.random() ** .5
                ball(kind, x + d * cos(a), yb + r * (1.25 + .25 * rng.random()) - d * .3, z + d * sin(a), .055 + .04 * rng.random(), 3, .8)
            continue
        ball('box', x, yb + r * .6, z, r, 3, .8)
        ball(kind, x + (rng.random() - .5) * r * .5, yb + r * 1.1, z + (rng.random() - .5) * r * .5, r * .62, 3, .55)


def bollard(x, z, h=.85):
    y = ground(x, z)
    cyl('bronze', x, y, z, .09, h, 10)
    cyl('lamp', x, y + h - .2, z, .092, .14, 10)
    cyl('bronze', x, y + h - .06, z, .1, .06, 10)


def uplight(x, z):
    y = ground(x, z); cyl('lamp', x, y + .005, z, .08, .02, 8)


def railings(x0, z0, x1, z1, y0, h, pitch=.16, spears=True):
    """Black iron railings: bars (spear-topped on the lane) between a bottom and two top rails."""
    Lh = math.hypot(x1 - x0, z1 - z0); ux, uz = (x1 - x0) / Lh, (z1 - z0) / Lh; n = int(Lh / pitch)
    for i in range(n + 1):
        x, z = x0 + ux * i * pitch, z0 + uz * i * pitch
        box('iron', x, y0 + h / 2, z, .025, h, .025, top=not spears, bottom=False)
        if spears: lathe('iron', x, y0 + h, z, [(0, 0), (.03, .0), (0, .1)], 3)
    for yy in ((y0 + .12, y0 + h - .25, y0 + h - .1) if spears else (y0 + .3, y0 + h * .55, y0 + h - .05)):
        slab('iron', min(x0, x1) - .02 * abs(uz), min(z0, z1) - .02 * abs(ux), max(x0, x1) + .02 * abs(uz), max(z0, z1) + .02 * abs(ux), yy - .02, yy + .02)


def hedge(x0, z0, x1, z1, h, w, rng):
    """A clipped yew hedge, in 4 m lengths with the small rises and dips of real clipping."""
    Lh = math.hypot(x1 - x0, z1 - z0); ux, uz = (x1 - x0) / Lh, (z1 - z0) / Lh; n = max(1, int(Lh / 4))
    for i in range(n):
        a, b = i / n, (i + 1) / n
        cx, cz = x0 + (x1 - x0) * (a + b) / 2, z0 + (z1 - z0) * (a + b) / 2
        y = ground(cx, cz); hh = h + (rng.random() - .5) * .08
        rbox('yew', cx, y + hh / 2 - .1, cz, Lh / n * abs(ux) + w * abs(uz) + .02, hh + .2, Lh / n * abs(uz) + w * abs(ux) + .02, .18, 2)


def pier(x, z, h=3.0, w=1.1, lantern=True):
    y = ground(x, z)
    box('portland', x, y + h / 2 - .2, z, w, h + .4, w)
    box('portland', x, y + h + .06, z, w + .14, .12, w + .14)
    box('portland', x, y + h + .2, z, w * .7, .16, w * .7)
    if lantern:
        box('bronze', x, y + h + .32, z, .34, .08, .34)
        box('glow', x, y + h + .6, z, .26, .48, .26)
        box('bronze', x, y + h + .86, z, .4, .06, .4)
        lathe('bronze', x, y + h + .89, z, [(0, 0), (.2, 0), (0, .18)], 4)


def gate_leaf(side):
    """One leaf: black steel, a bronze-capped frame rising to the middle, close bars, a lit monogram plate."""
    G = L.GATE; hx, hz = G['x'], G['z0'] if side < 0 else G['z1']
    GROUP[0] = 'gate_n' if side < 0 else 'gate_s'; PIVOT[GROUP[0]] = (hx, ground(hx, hz), hz)
    y0 = ground(hx, 0) + .06; w = abs(G['z1'] - G['z0']) / 2 - .06
    zc = hz - side * (w / 2 + .03)
    def top(t): return G['h'] + .25 * sin(pi / 2 * t)                  # t 0 at the hinge, 1 in the middle
    box('iron', hx, y0 + .05, zc, .08, .1, w)
    box('iron', hx, y0 + 1.0, zc, .06, .06, w)
    n = int(w / .11)
    for i in range(n + 1):
        t = i / n; z = hz - side * (.03 + t * w)
        hgt = top(t)
        box('iron', hx, y0 + hgt / 2, z, .035, hgt, .035)
        lathe('bronze', hx, y0 + hgt, z, [(0, 0), (.035, 0), (0, .12)], 4)
    path = [(hx, y0 + top(t) - .12, hz - side * (.03 + t * w)) for t in np.linspace(0, 1, 9)]
    for a, b in zip(path, path[1:]): slab('bronze', hx - .05, min(a[2], b[2]), hx + .05, max(a[2], b[2]), (a[1] + b[1]) / 2 - .03, (a[1] + b[1]) / 2 + .03)
    box('iron', hx, y0 + top(0) / 2, hz - side * .03, .1, top(0), .1)
    box('iron', hx, y0 + top(1) / 2, hz - side * (w + .03), .08, top(1), .08)
    # a bronze roundel with the house's initial, both faces
    zc2 = hz - side * (w * .62)
    for s in (1, -1):
        lathe('bronze', hx + s * .03, y0 + 1.55, zc2, [(0, 0), (.32, 0), (.32, .02), (0, .02)], 18)
    GROUP[0] = 'main'


def summer_house():
    x0, z0, x1, z1 = L.SUMMER; y = L.FL
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    for x in (x0 + .2, x1 - .2):
        for z in (z0 + .2, z1 - .2): box('bronze', x, y + 1.5, z, .14, 3.0, .14)
    slab('render', x0 - .6, z0 - .6, x1 + .6, z1 + .6, y + 3.0, y + 3.3)
    slab('slats', x0 - .55, z0 - .55, x1 + .55, z1 + .55, y + 2.98, y + 3.0, top=False, sides=False)
    for z in (cz - 2.2, cz + 2.2):
        rbox('cream', cx + .6, y + .22, z, 2.2, .44, .9, .08)
        rbox('cream', cx + 1.55, y + .5, z, .3, .6, .9, .08)
    lathe('portland', cx - .8, y, cz, [(0, 0), (.6, 0), (.6, .35), (.5, .4), (0, .4)], 16)
    lathe('fire', cx - .8, y + .4, cz, [(0, 0), (.4, 0), (0, .25)], 8)
    rbox('wool', cx + .4, y + .012, cz, 3.6, .02, 5.4, .1)
    for z in (cz - 4.3, cz + 4.3): olive_pot(x0 + .9, z, y, np.random.default_rng(int(z * 10) & 0xffff))


def helipad(rng):
    """The helipad on the east lawn: a pale concrete disc with a bevelled edge, the touchdown ring and H in white, a
    yellow aiming circle, green lights let into its rim, a path of stepping stones to the avenue, and a windsock."""
    P = L.HELIPAD; x, z, r, hh = P['x'], P['z'], P['r'], P['h']
    lathe('concrete', x, 0, z, [(0, -.25), (r + .15, -.25), (r + .15, .0), (r - .2, hh), (0, hh)], 72)
    y = hh + .004
    def ring(r0, r1, mat, n=72, yy=y):
        for i in range(n):
            t0, t1 = 2 * pi * i / n, 2 * pi * (i + 1) / n
            face(mat, [(x + r0 * cos(t0), yy, z + r0 * sin(t0)), (x + r0 * cos(t1), yy, z + r0 * sin(t1)), (x + r1 * cos(t1), yy, z + r1 * sin(t1)), (x + r1 * cos(t0), yy, z + r1 * sin(t0))], hint=(0, 1, 0))
    ring(r - 1.0, r - .6, 'paint')                 # the edge of the safe area
    ring(4.6, 5.1, 'paintY', 64)                   # the touchdown circle
    # the H, 4.2 m tall, its bars along x (the way in: from the east, over the lane)
    def rect(xa, za, xb, zb, mat='paint'): face(mat, [(xa, y + .002, za), (xb, y + .002, za), (xb, y + .002, zb), (xa, y + .002, zb)], hint=(0, 1, 0))
    rect(x - 2.1, z - 1.5, x + 2.1, z - .95); rect(x - 2.1, z + .95, x + 2.1, z + 1.5); rect(x - .28, z - .95, x + .28, z + .95)
    # edge lights: green, flush in the bevel
    for i in range(20):
        t = 2 * pi * i / 20
        lathe('padlight', x + (r - .35) * cos(t), hh - .02, z + (r - .35) * sin(t), [(0, 0), (.13, 0), (.1, .05), (0, .06)], 10)
    # stepping stones to the drive
    for k in range(9):
        sx = x - 3 + k * .3; sz = z + r + 1.2 + k * 2.05
        if sz > -4.5: break
        lathe('portland', sx, -.1, sz, [(0, 0), (.55, 0), (.55, .12), (0, .12)], 16)
    # the windsock on its mast, off the pad's north-east
    mx, mz = x + r + 3.5, z - r + 1.0
    cyl('steel', mx, 0, mz, .06, 5.2, 10); ball('lamp', mx, 5.25, mz, .09, 6)
    for k in range(5):   # five bands, orange and white, tapering and drooping a little downwind
        xa, xb = mx + .08 + k * .36, mx + .08 + (k + 1) * .36
        tube('sock' if k % 2 == 0 else 'white', [(xa, 4.95 - k * .05, mz), (xb, 4.95 - (k + 1) * .05, mz)], [.3 - k * .035, .3 - (k + 1) * .035], 14)
    BOLLARDS.append((mx, mz))


def firepit(cx, cz, rng):
    """(v1.6.9) A sunk-in-the-lawn circle of travertine by the river: a stone fire bowl, a curved oak bench round its
    house side, four low chairs to the water, lanterns on the paving and a path of stepping stones from the lawn."""
    y = ground(cx, cz); R = 5.2
    lathe('travertine', cx, y - .04, cz, [(0, .08), (R, .08), (R + .02, .02), (R + .02, -.2)], 40)
    lathe('portland', cx, y - .04, cz, [(R, .08), (R + .3, .08), (R + .3, .02)], 40)
    # the bowl: a stone drum, a bronze rim, a bed of embers and flames
    lathe('portland', cx, y + .04, cz, [(0, 0), (.85, 0), (.9, .38), (.78, .46), (.62, .4), (0, .4)], 24)
    lathe('bronze', cx, y + .04, cz, [(.77, .46), (.92, .4), (.94, .44), (.79, .5)], 24)
    for k in range(9):
        a = k / 9 * 2 * pi + rng.random() * .4; r = .2 + rng.random() * .35
        ball('black', cx + cos(a) * r, y + .48, cz + sin(a) * r, .09 + rng.random() * .05, 4, .6)
    for k in range(7):
        a = k / 7 * 2 * pi + rng.random(); r = rng.random() * .32; hgt = .3 + rng.random() * .35
        lathe('fire', cx + cos(a) * r, y + .44, cz + sin(a) * r, [(0, 0), (.1, .03), (.07, hgt * .55), (0, hgt)], 6)
    light((cx, y + 1.0, cz), 180, .35, (1, .55, .22))
    # the bench: a curved oak seat on stone plinths, round the house (east) side
    n = 18; A0, A1 = -pi * .42, pi * .42
    for i in range(n):
        a0 = A0 + (A1 - A0) * i / n; a1 = A0 + (A1 - A0) * (i + 1) / n
        for r0, r1, y0, y1, m in ((3.0, 3.55, y + .42, y + .47, 'oak'), (3.5, 3.6, y + .47, y + .9, 'oak'), (3.08, 3.47, y + .04, y + .42, 'portland')):
            q = [(cx + cos(a) * r, cz + sin(a) * r) for a, r in ((a0, r0), (a1, r0), (a1, r1), (a0, r1))]
            face(m, [(px, y1, pz) for px, pz in q], hint=(0, 1, 0))
            am = (a0 + a1) / 2; rad, tan = (cos(am), 0, sin(am)), (-sin(am), 0, cos(am))
            for k, hint in enumerate(((-rad[0], 0, -rad[2]), tan, rad, (-tan[0], 0, -tan[2]))):
                if (k == 1 and i < n - 1) or (k == 3 and i > 0): continue   # the ends only
                (ax, az), (bx, bz) = q[k], q[(k + 1) % 4]
                face(m, [(ax, y0, az), (bx, y0, bz), (bx, y1, bz), (ax, y1, az)], hint=hint)
    for a in np.linspace(A0 + .25, A1 - .25, 5):
        rbox('cream', cx + cos(a) * 3.28, y + .52, cz + sin(a) * 3.28, .5, .1, .5, .04)
    # chairs on the river side of the bowl, facing it
    for a in (pi * .78, pi * .93, pi * 1.07, pi * 1.22):
        chx, chz = cx + cos(a) * 3.2, cz + sin(a) * 3.2; ox, oz = cos(a) * .42, sin(a) * .42
        box('oak', chx, y + .17, chz, .74, .26, .74); rbox('cream', chx, y + .3, chz, .7, .14, .7, .05)
        rbox('cream', chx + ox, y + .62, chz + oz, .7 if abs(ox) < .3 else .16, .55, .16 if abs(ox) < .3 else .7, .05)
    # lanterns round the edge: slim bronze posts with a lit lamp head, and stepping stones back to the walk
    for a in np.linspace(0, 2 * pi, 9)[:-1] + pi / 8:
        lx, lz = cx + cos(a) * (R - .35), cz + sin(a) * (R - .35)
        cyl('bronze', lx, y + .04, lz, .05, .75, 8); cyl('lamp', lx, y + .74, lz, .1, .2, 10); cyl('bronze', lx, y + .94, lz, .12, .04, 10)
    for i in range(10):
        t = i / 9; sx, sz = cx + R + 1.2 + t * 12.0, cz - 2.0 - t * 14.0 + math.sin(t * 5) * 1.2
        slab('travertine', sx - .45, sz - .3, sx + .45, sz + .3, ground(sx, sz) - .05, ground(sx, sz) + .04, bottom=False)


def pad_slab(x0, z0, x1, z1, mat='travertine'):
    y = ground((x0 + x1) / 2, (z0 + z1) / 2)
    slab(mat, x0, z0, x1, z1, min(0, y) - .3, L.FL, bottom=False)


def grounds():
    rng = np.random.default_rng(5)
    holes = [r for r in L.SHELL] + list(L.PADS) + [(L.RAMP['x0'], L.RAMP['z0'], L.RAMP['x1'], L.RAMP['z1'])]
    C = L.COURT
    def hole(x, z):
        if math.hypot(x - C['x'], z - C['z']) < C['r'] - .7: return True
        if math.hypot(x + .5 - L.HELIPAD['x'], z + .5 - L.HELIPAD['z']) < L.HELIPAD['r'] - .9: return True
        return any(in_rect(x, z, r) and in_rect(x + .99, z + .99, r) for r in holes)
    # the surface: a metre grid over the estate and its apron; lawn, the drive's resin-bound gravel, the apron's setts
    x0, z0, x1, z1 = L.RECT; ax0, az0, ax1, az1 = L.APRON
    H = {}
    def h(x, z):
        k = (x, z)
        if k not in H: H[k] = ground(x, z)
        return H[k]
    for x in range(int(x0), int(ax1)):
        for z in range(int(min(z0, az0)), int(max(z1, az1))):
            cx, cz = x + .5, z + .5
            if not inside(cx, cz) or hole(x, z): continue
            mat = 'setts' if cx > L.RECT[2] else 'gravel' if drive_dist(cx, cz) < L.DRIVE_W / 2 else 'lawn'
            face(mat, [(x, h(x, z), z), (x + 1, h(x + 1, z), z), (x + 1, h(x + 1, z + 1), z + 1), (x, h(x, z + 1), z + 1)], hint=(0, 1, 0))
    # granite edging along the drive
    for s in (-1, 1):
        slab('setts', 37, s * L.DRIVE_W / 2 - .12, L.RECT[2], s * L.DRIVE_W / 2 + .12, -.05, .04, bottom=False)
    # the forecourt: a gravel circle, a granite kerb, the island with its box parterre and fountain
    n = 64
    for i in range(n):
        t0, t1 = 2 * pi * i / n, 2 * pi * (i + 1) / n
        for r0, r1, mat, y in ((C['island'] + .3, C['r'], 'gravel', .015), (C['r'], C['r'] + 1.2, 'lawn', .01)):
            face(mat, [(C['x'] + r0 * cos(t0), y, C['z'] + r0 * sin(t0)), (C['x'] + r1 * cos(t0), y, C['z'] + r1 * sin(t0)),
                       (C['x'] + r1 * cos(t1), y, C['z'] + r1 * sin(t1)), (C['x'] + r0 * cos(t1), y, C['z'] + r0 * sin(t1))], hint=(0, 1, 0))
    lathe('portland', C['x'], 0, C['z'], [(0, -.2), (C['island'] + .3, -.2), (C['island'] + .3, .25), (C['island'], .3), (0, .3)], 48)
    lathe('lawn', C['x'], .3, C['z'], [(0, 0), (C['island'], 0)], 48)
    for r in (C['island'] - .5,):
        for i in range(28):
            a = 2 * pi * i / 28; ball('box', C['x'] + r * cos(a), .55, C['z'] + r * sin(a), .38, 6, .85)   # (v1.6.9: rounder)
    # the fountain: a stone basin, a pedestal bowl and plumes
    fx, fz = C['x'], C['z']
    lathe('portland', fx, .3, fz, [(0, 0), (2.6, 0), (2.6, .55), (2.75, .6), (2.75, .68), (2.4, .68), (2.4, .2), (0, .2)], 40)
    lathe('water', fx, .3, fz, [(0, .52), (2.42, .52)], 40)
    lathe('portland', fx, .5, fz, [(0, 0), (.35, 0), (.25, .9), (1.1, 1.15), (1.15, 1.3), (0, 1.25)], 24)
    # (v1.6.9) fine jets, not hoses: a slim plume up from the bowl, sixteen thin arcs falling from its lip into the basin,
    # a veil of water spilling over the bowl's rim
    lathe('spray', fx, 1.72, fz, [(0, 0), (.07, 0), (.03, 1.1), (.06, 1.9), (0, 2.1)], 10)
    for i in range(16):
        a = 2 * pi * (i + .5) / 16; r0, r1 = 1.12, 1.9 + .12 * (i % 2)
        pts = [(fx + (r0 + (r1 - r0) * t) * cos(a), 1.78 + .55 * t - 1.45 * t * t, fz + (r0 + (r1 - r0) * t) * sin(a)) for t in np.linspace(0, 1, 6)]
        tube('spray', pts, [.016, .018, .02, .022, .026, .03], 4)
    lathe('spray', fx, .5, fz, [(1.16, 1.26), (1.2, .95), (1.24, .45), (1.26, .05)], 32)
    lathe('lamp', fx, .83, fz, [(0, 0), (2.3, 0)], 40)
    # terraces, the walkway and the entrance court: travertine at the ground floor's level
    for r in L.PADS: pad_slab(*r, mat='setts' if r == L.ENTRY else 'travertine')
    # the walkway's pergola: oak posts and beams, roses climbing them
    for x in np.arange(-58.0, -18.0, 3.2):
        for z in (-21.3, -18.7): box('oak', x, L.FL + 1.3, z, .14, 2.6, .14)
        box('oak', x, L.FL + 2.66, -20.0, .16, .14, 3.4)
        leafy('leaf2', x, L.FL + 2.5, -21.3 + (x % 2 > 1) * 2.6, .5, rng, 2, .7, 4)
        for j in range(3): ball('rose', x + rng.random() - .5, L.FL + 2.4 + rng.random() * .4, -20 + (rng.random() - .5) * 3, .07, 3)
    slab('oak', -58.1, -21.4, -18.3, -21.2, L.FL + 2.73, L.FL + 2.87)
    slab('oak', -58.1, -18.8, -18.3, -18.6, L.FL + 2.73, L.FL + 2.87)
    summer_house()
    # outdoor dining on the north terrace, loungers by the spa
    tx, tz = -13.5, -16.0
    rbox('oak', tx, L.FL + .74, tz, 1.1, .05, 3.6, .03)
    for dz in (-1.4, 1.4): box('bronze', tx, L.FL + .36, tz + dz, .06, .72, .06); box('bronze', tx, L.FL + .03, tz + dz, .9, .05, .08)
    for dz in (-1.2, -.4, .4, 1.2):
        for s in (-1, 1): rbox('cream', tx + s * .85, L.FL + .45, tz + dz, .5, .08, .5, .05); rbox('cream', tx + s * 1.08, L.FL + .7, tz + dz, .06, .5, .5, .03)
    for z in (13.0, 16.0, 19.0, 22.0, 25.0):
        rbox('cream', -39.0, L.FL + .3, z, .7, .12, 1.9, .05); box('oak', -39.0, L.FL + .12, z, .66, .24, 1.85)
    for z in (-24.0, -8.0, 7.0): olive_pot(-15.6, z, L.FL, rng)
    for z in (-3.6, 3.6): topiary(10.6, z, L.FL, 'cone', 1.0)
    # the fence: yew on iron to the north and south, glass to the river, railings on a stone wall to the lane
    for x0f, z0f, x1f, z1f, hgt, kind in L.FENCE:
        if kind == 'hedge':
            s = 1 if z0f < 0 else -1
            hedge(x0f, z0f + s * .9, x1f, z1f + s * .9, hgt, 1.4, rng)
            railings(x0f, z0f, x1f, z1f, ground(x0f, z0f) - .05, 1.6, 2.5, spears=False)
        elif kind == 'glass':
            for z in np.arange(z0f, z1f, 2.0):
                y = ground(x0f, z + 1)
                slab('portland', x0f - .25, z, x0f + .25, z + 2.0, y - .3, y + .4)
                face('glass', [(x0f, y + .4, z + .02), (x0f, y + .4, z + 1.98), (x0f, y + hgt, z + 1.98), (x0f, y + hgt, z + .02)], hint=(1, 0, 0))
                face('glass', [(x0f, y + .4, z + .02), (x0f, y + .4, z + 1.98), (x0f, y + hgt, z + 1.98), (x0f, y + hgt, z + .02)], hint=(-1, 0, 0))
                slab('bronze', x0f - .04, z, x0f + .04, z + 2.0, y + hgt, y + hgt + .05)
        elif kind == 'rail':
            for z in np.arange(min(z0f, z1f), max(z0f, z1f) - .1, 6.0):
                za, zb = z, min(z + 6.0, max(z0f, z1f)); y = ground(x0f, (za + zb) / 2)
                slab('portland', x0f - .3, za, x0f + .3, zb, y - .3, y + .6)
                slab('portland', x0f - .36, za, x0f + .36, zb, y + .6, y + .68)
                railings(x0f, za + .3, x0f, zb - .3, y + .68, hgt - .68)
                pier(x0f, za, hgt + .2, .7, lantern=False)
            hedge(x0f - 1.2, z0f, x1f - 1.2, z1f, 2.2, 1.2, rng)
        else:
            Lh = math.hypot(x1f - x0f, z1f - z0f); n = max(1, int(Lh / 2))
            for i in range(n):
                a, b = i / n, (i + 1) / n
                xa, za, xb, zb = x0f + (x1f - x0f) * a, z0f + (z1f - z0f) * a, x0f + (x1f - x0f) * b, z0f + (z1f - z0f) * b
                y = ground((xa + xb) / 2, (za + zb) / 2)
                ux, uz = -(z1f - z0f) / Lh * .25, (x1f - x0f) / Lh * .25
                q = [(xa - ux, y - .3, za - uz), (xb - ux, y - .3, zb - uz), (xb + ux, y - .3, zb + uz), (xa + ux, y - .3, za + uz)]
                for k in range(4):
                    p0, p1 = q[k], q[(k + 1) % 4]
                    face('portland', [p0, p1, (p1[0], y + hgt, p1[2]), (p0[0], y + hgt, p0[2])], hint=((p0[0] + p1[0]) / 2 - (xa + xb) / 2, 0, (p0[2] + p1[2]) / 2 - (za + zb) / 2))
                face('portland', [(p[0], y + hgt, p[2]) for p in q], hint=(0, 1, 0))
    for px, pz in L.PIERS: pier(px, pz)
    # the name, in bronze on the north pier, to the lane; the keypad and camera post
    px, pz = L.PIERS[0]
    lettering('SONNING HOUSE', px + .56, ground(px, pz) + 1.9, pz, .14, 'brass', facing=(1, 0))
    box('bronze', 140.5, ground(140.5, -6.5) + .6, -6.5, .16, 1.2, .16)
    box('black', 140.5, ground(140.5, -6.5) + 1.12, -6.5, .2, .28, .14)
    box('glow', 140.59, ground(140.5, -6.5) + 1.15, -6.5, .02, .12, .08)
    gate_leaf(-1); gate_leaf(1)
    # the drive: the avenue of limes, bollards, uplights
    for x in np.arange(46.0, 132.0, 10.0):
        for s in (-1, 1):
            R = L.RAMP; ramp_mouth = lambda bx, pad: s > 0 and R['x0'] - pad < bx < R['x1'] + pad   # (v1.7.3) the way down to the garage stays clear
            lime(x, s * 6.8, rng, 10.5 + rng.random() * 1.5)
            if not ramp_mouth(x + .9, .6): uplight(x + .9, s * 6.0)
            if not ramp_mouth(x + 5, 1.5): bollard(x + 5, s * (L.DRIVE_W / 2 + .5)); BOLLARDS.append((x + 5, s * (L.DRIVE_W / 2 + .5)))
    for a in np.linspace(0, 2 * pi, 9)[:-1]:
        bollard(C['x'] + (C['r'] + .6) * cos(a), C['z'] + (C['r'] + .6) * sin(a))
    # the ramp down to the garage: stone walls, a lit strip, a heated setts surface
    R = L.RAMP
    zs = np.linspace(R['z0'], R['z1'], 53)
    for za, zb in zip(zs, zs[1:]):
        ya, yb = ramp_y(za), ramp_y(zb)
        face('setts', [(R['x0'], ya, za), (R['x1'], ya, za), (R['x1'], yb, zb), (R['x0'], yb, zb)], hint=(0, 1, 0))
        for x, s in ((R['x0'], 1), (R['x1'], -1)):
            face('portland', [(x, ya, za), (x, yb, zb), (x, .9, zb), (x, .9, za)], hint=(s, 0, 0))
            face('glow', [(x + s * .01, ya + .35, za), (x + s * .01, yb + .35, zb), (x + s * .01, yb + .4, zb), (x + s * .01, ya + .4, za)], hint=(s, 0, 0))
    for x, s in ((R['x0'], -1), (R['x1'], 1)):
        slab('portland', x + min(0, s * .35), R['z0'], x + max(0, s * .35), R['z1'], -.3, .9, bottom=False)
        slab('bronze', x + min(0, s * .35) - .02, R['z0'], x + max(0, s * .35) + .02, R['z1'], .9, .95)
    slab('portland', R['x0'] - .35, R['z1'] - .01, R['x1'] + .35, R['z1'] + .4, L.GARAGE['ceil'], .95, bottom=False)
    lettering('GARAGE', (R['x0'] + R['x1']) / 2, (L.GARAGE['ceil'] + .9) / 2 - .1, R['z1'] - .03, .26, 'sign', facing=(0, -1))
    helipad(rng)
    firepit(*L.FIREPIT, rng)
    # trees on the lawns and by the river, borders along the hedges, a rose garden, birches by the lane
    for x, z, r, kind, k in L.TREES:
        if kind == 'oak': oak(x, z, rng, k)
        elif kind == 'willow': willow(x, z, rng)
        elif kind == 'cedar': cedar(x, z, rng)
        elif kind == 'birch': birch(x, z, rng)
    border(-60.0, -42.0, 30.0, -40.0, rng)
    border(-60.0, 48.0, 50.0, 50.0, rng)
    border(92.0, 48.0, 133.0, 50.0, rng)
    border(-56.0, -24.0, -20.0, -22.6, rng, ('lavender',), L.FL)
    border(-56.0, -17.4, -20.0, -16.0, rng, ('lavender',), L.FL)
    border(-56.0, -34.0, -46.0, -28.0, rng, ('rose', 'rose', 'blossom'))
    border(12.0, -14.0, 34.0, -12.0, rng, ('hydrangea', 'blossom'))
    border(12.0, 12.0, 34.0, 14.0, rng, ('hydrangea', 'blossom'))
    for x in np.arange(-56.0, -20.0, 6.0):
        for z in (-21.9, -18.1): bollard(x + 3, z, .45)


# ---------------------------------------------------------------------------------------------------------------------
# the house: its outside walls as façades (a run, the way out, and the openings in it), shared by the shell (outer
# face, reveals, frames and glass) and the rooms (inner face)
T = .35                                   # outside wall thickness
GF_TOP, FF0, FF_TOP = 3.45, 4.05, 7.3      # glazing head downstairs, sill line upstairs, the roof slab's underside
FAC = []


def facade(x0, z0, x1, z1, out, y0, y1, openings=(), outer='render', inner='plaster', fins=2.2):
    """openings: (a0, a1, b0, b1, kind) along the run from (x0, z0), and in height; kind 'glass', 'door', 'win'."""
    FAC.append(dict(p0=(x0, z0), p1=(x1, z1), out=out, y0=y0, y1=y1, op=list(openings), outer=outer, inner=inner, fins=fins))


def plan_facades():
    FAC.clear()
    # north wing
    facade(-9, -27, -9, -5, (-1, 0), 0, FF_TOP, [(0, 22, 0, GF_TOP, 'glass'), (.4, 9.6, FF0, 7.0, 'glass'), (10.4, 15.6, FF0, 7.0, 'glass'), (16.4, 21.6, FF0, 7.0, 'glass')], 'portland')
    facade(7, -27, 7, -5, (1, 0), 0, FF_TOP, [(a, a + 1.2, .6, 3.2, 'win') for a in (2.0, 5.4, 8.8, 12.2, 15.6)] + [(a, a + 1.6, 4.7, 6.9, 'win') for a in (3.0, 9.0, 15.0)], 'portland')
    facade(-9, -27, 7, -27, (0, -1), 0, FF_TOP, [(3, 13, .9, 3.3, 'win'), (4, 12, 4.6, 7.0, 'win')])
    facade(-9, -5, -6, -5, (0, 1), 0, FF_TOP)
    # south wing
    facade(-9, 5, -9, 27, (-1, 0), 0, FF_TOP, [(0, 6, 0, GF_TOP, 'glass'), (.4, 5.6, FF0, 7.0, 'glass'), (7.3, 13.7, 5.5, 7.0, 'win'), (14.3, 21.6, 5.5, 7.0, 'win')], 'portland')
    facade(7, 5, 7, 27, (1, 0), 0, FF_TOP, [(1.5, 2.7, .6, 3.2, 'win'), (4.9, 6.1, .6, 3.2, 'win')] + [(a, a + 1.6, 4.7, 6.9, 'win') for a in (3.0, 9.0, 15.0)], 'portland')
    facade(-9, 27, 7, 27, (0, 1), 0, FF_TOP, [(1, 7, .6, 3.2, 'win'), (3, 13, 4.6, 7.0, 'win')])
    facade(-9, 5, -6, 5, (0, -1), 0, FF_TOP)
    # the hall: glass to both sides, the front door and the garden door in it
    facade(7, -5, 7, 5, (1, 0), 0, 8.4, [(0, 3.8, 0, 8.25, 'glass'), (3.8, 6.2, 0, 3.6, 'door'), (3.8, 6.2, 3.75, 8.25, 'glass'), (6.2, 10, 0, 8.25, 'glass')], 'portland', fins=1.25)
    facade(-6, -5, -6, 5, (-1, 0), 0, 8.4, [(0, 3.8, 0, 8.25, 'glass'), (3.8, 6.2, 0, 3.6, 'glass'), (3.8, 6.2, 3.75, 8.25, 'glass'), (6.2, 10, 0, 8.25, 'glass')], 'portland', fins=1.25)
    facade(-6, -5, 7, -5, (0, -1), FF_TOP + .35, 8.4)
    facade(-6, 5, 7, 5, (0, 1), FF_TOP + .35, 8.4)
    # the spa: glass on three sides
    facade(-35, 11, -35, 27, (-1, 0), 0, 4.9, [(0, 16, 0, 4.75, 'glass')], 'portland', fins=1.6)
    facade(-35, 11, -9, 11, (0, -1), 0, 4.9, [(0, 26, 0, 4.75, 'glass')], 'portland', fins=1.6)
    facade(-35, 27, -9, 27, (0, 1), 0, 4.9, [(0, 26, 0, 4.75, 'glass')], 'portland', fins=1.6)


def breaks(lo, hi, cuts, cell=.8):
    xs = sorted(set([lo, hi] + [c for c in cuts if lo < c < hi]))
    out = [xs[0]]
    for a, b in zip(xs, xs[1:]):
        n = max(1, int(math.ceil((b - a) / cell)))
        out += [a + (b - a) * k / n for k in range(1, n + 1)]
    return out


def facade_face(F, offset, mat, inward):
    """The wall's face `offset` metres in from its outside line, with the openings left open."""
    (x0, z0), (x1, z1) = F['p0'], F['p1']; Lr = math.hypot(x1 - x0, z1 - z0); ux, uz = (x1 - x0) / Lr, (z1 - z0) / Lr
    ox, oz = -F['out'][0] * offset, -F['out'][1] * offset
    A = breaks(0, Lr, [o[0] for o in F['op']] + [o[1] for o in F['op']])
    B = breaks(F['y0'], F['y1'], [o[2] for o in F['op']] + [o[3] for o in F['op']])
    hint = (-F['out'][0], 0, -F['out'][1]) if inward else (F['out'][0], 0, F['out'][1])
    for a0, a1 in zip(A, A[1:]):
        for b0, b1 in zip(B, B[1:]):
            am, bm = (a0 + a1) / 2, (b0 + b1) / 2
            if any(o[0] < am < o[1] and o[2] < bm < o[3] for o in F['op']): continue
            face(mat, [(x0 + ux * a0 + ox, b0, z0 + uz * a0 + oz), (x0 + ux * a1 + ox, b0, z0 + uz * a1 + oz),
                       (x0 + ux * a1 + ox, b1, z0 + uz * a1 + oz), (x0 + ux * a0 + ox, b1, z0 + uz * a0 + oz)], hint=hint)


def facade_openings(F):
    """Reveals, bronze frames and mullions, glass, and the doors (the front door an oak pivot door)."""
    (x0, z0), (x1, z1) = F['p0'], F['p1']; Lr = math.hypot(x1 - x0, z1 - z0); ux, uz = (x1 - x0) / Lr, (z1 - z0) / Lr
    nx, nz = F['out']
    def P(a, y, d): return (x0 + ux * a - nx * d, y, z0 + uz * a - nz * d)
    for a0, a1, b0, b1, kind in F['op']:
        # reveals: the opening's four sides through the wall
        for (pa, pb, ya, yb, hint) in ((a0, a0, b0, b1, (ux, 0, uz)), (a1, a1, b0, b1, (-ux, 0, -uz))):
            face(F['outer'], [P(pa, ya, 0), P(pa, yb, 0), P(pb, yb, T), P(pb, ya, T)], hint=hint)
        face(F['outer'], [P(a0, b1, 0), P(a1, b1, 0), P(a1, b1, T), P(a0, b1, T)], hint=(0, -1, 0))
        if b0 > .05: face('portland', [P(a0, b0, -.04), P(a1, b0, -.04), P(a1, b0, T), P(a0, b0, T)], hint=(0, 1, 0))
        d = .12                                                              # the glass line, in from the face
        if kind == 'door':
            # an oak pivot door: 2.4 m of oak, a long bronze pull
            am = (a0 + a1) / 2
            for s in (0, 1):
                q = [P(a0 + .06, b0, d + s * .08), P(a1 - .06, b0, d + s * .08), P(a1 - .06, b1 - .06, d + s * .08), P(a0 + .06, b1 - .06, d + s * .08)]
                face('oak', q, hint=(nx * (1 - 2 * s), 0, nz * (1 - 2 * s)))
            for side in (1, -1):
                a = a1 - .35; x, y, z = P(a, 1.1, d - side * .1 + (.08 if side < 0 else 0))
                box('bronze', x, y + .2, z, .05 if abs(nx) < .5 else .04, 1.6, .04 if abs(nx) < .5 else .05)
            continue
        face('glass', [P(a0, b0, d), P(a1, b0, d), P(a1, b1, d), P(a0, b1, d)], hint=(nx, 0, nz))
        fw = .05
        for a in (a0, a1): x, y, z = P(a, (b0 + b1) / 2, d); box('bronze', x, y, z, fw if abs(ux) > .5 else .1, b1 - b0, .1 if abs(ux) > .5 else fw)
        for b in (b0, b1): x, y, z = P((a0 + a1) / 2, b, d); box('bronze', x, y, z, (a1 - a0) if abs(ux) > .5 else .1, fw, .1 if abs(ux) > .5 else (a1 - a0))
        if kind == 'win' and b0 > FF0 - .2:
            # (v1.6.9) upstairs windows framed in a deep bronze box standing proud of the wall, as on the house at Sonning
            t, p = .11, .42
            def bx(a, y, la, h):                                                 # a run-length la, height h, p deep
                x, yy, z = P(a, y, -p / 2 + .01)
                box('bronze', x, yy, z, la if abs(ux) > .5 else p, h, p if abs(ux) > .5 else la)
            bx(a0 - t / 2, (b0 + b1) / 2, t, b1 - b0 + 2 * t); bx(a1 + t / 2, (b0 + b1) / 2, t, b1 - b0 + 2 * t)
            bx((a0 + a1) / 2, b1 + t / 2, a1 - a0, t); bx((a0 + a1) / 2, b0 - t / 2, a1 - a0, t)
            if nx > .5:
                # (v1.7.0) to the lane (east, the morning sun): a screen of vertical oak fins inside the bronze box
                for a in np.arange(a0 + .09, a1 - .05, .16):
                    x, yy, z = P(a, (b0 + b1) / 2, -.2)
                    box('oak', x, yy, z, .18 if abs(ux) < .5 else .045, b1 - b0, .045 if abs(ux) < .5 else .18)
        if kind == 'glass':
            n = max(1, round((a1 - a0) / F['fins']))
            for k in range(1, n):
                a = a0 + (a1 - a0) * k / n; x, y, z = P(a, (b0 + b1) / 2, d - .12)
                box('bronze', x, y, z, .04 if abs(ux) > .5 else .3, b1 - b0, .3 if abs(ux) > .5 else .04)
            if b1 - b0 > 5:                                                  # a transom across the hall's tall glass
                x, y, z = P((a0 + a1) / 2, 4.0, d); box('bronze', x, y, z, (a1 - a0) if abs(ux) > .5 else .08, .06, .08 if abs(ux) > .5 else (a1 - a0))


def roof(x0, z0, x1, z1, y0, y1, over, soffit='oak', mat='zinc'):
    """A flat roof slab with deep overhangs: a zinc top, a slim fascia, an oak soffit."""
    ox0, oz0, ox1, oz1 = over
    X0, Z0, X1, Z1 = x0 - ox0, z0 - oz0, x1 + ox1, z1 + oz1
    floor_grid(mat, X0, Z0, X1, Z1, y1, True, 2.0)
    for (a, b, c, d, hint) in ((X0, Z0, X1, Z0, (0, 0, -1)), (X1, Z0, X1, Z1, (1, 0, 0)), (X1, Z1, X0, Z1, (0, 0, 1)), (X0, Z1, X0, Z0, (-1, 0, 0))):
        face('zinc', [(a, y0, b), (c, y0, d), (c, y1 + .04, d), (a, y1 + .04, b)], hint=hint)
    for (a0, b0, a1, b1) in ((X0, Z0, x0, Z1), (x1, Z0, X1, Z1), (x0, Z0, x1, z0), (x0, z1, x1, Z1)):
        if a1 - a0 > .01 and b1 - b0 > .01: floor_grid(soffit, a0, b0, a1, b1, y0, False, 1.2)
    slab('zinc', X0 - .03, Z0 - .03, X1 + .03, Z1 + .03, y1, y1 + .06, bottom=False)


def coursing(F, ys):
    """(v1.6.9) Shadow gaps in the stone: dark lines across the wall at heights ys, broken by the openings."""
    (x0, z0), (x1, z1) = F['p0'], F['p1']; Lr = math.hypot(x1 - x0, z1 - z0); ux, uz = (x1 - x0) / Lr, (z1 - z0) / Lr
    nx, nz = F['out']
    for y in ys:
        if not F['y0'] < y < F['y1']: continue
        cut = sorted((o[0], o[1]) for o in F['op'] if o[2] - .02 < y < o[3] + .02)
        runs, a = [], 0.0
        for c0, c1 in cut:
            if c0 > a: runs.append((a, c0))
            a = max(a, c1)
        if a < Lr: runs.append((a, Lr))
        for r0, r1 in runs:
            if r1 - r0 < .2: continue
            face('charcoal', [(x0 + ux * r0 + nx * .006, y - .012, z0 + uz * r0 + nz * .006), (x0 + ux * r1 + nx * .006, y - .012, z0 + uz * r1 + nz * .006),
                              (x0 + ux * r1 + nx * .006, y + .012, z0 + uz * r1 + nz * .006), (x0 + ux * r0 + nx * .006, y + .012, z0 + uz * r0 + nz * .006)], hint=(nx, 0, nz))


def tuft(x, y, z, rng, tall, n=7, mat='grass'):
    """(v1.7.0) An ornamental grass: a fountain of slim blades arching out from the crown, narrowing to a point."""
    for k in range(n):
        a = rng.random() * 2 * pi; lean = .15 + .35 * rng.random(); hgt = tall * (.7 + .3 * rng.random()); w = .018 + .01 * rng.random()
        d = V3((cos(a), 0, sin(a))); side = V3((-sin(a), 0, cos(a))) * w
        pts = [V3((x, y, z)) + d * lean * hgt * f * f + V3((0, hgt * (f - .25 * f * f * lean), 0)) for f in (0, .4, .75, 1)]
        for (p0, p1), w0, w1 in zip(zip(pts, pts[1:]), (1, .8, .5), (.8, .5, 0)):
            face(mat, [p0 - side * w0, p0 + side * w0, p1 + side * max(w1, .05), p1 - side * max(w1, .05)], hint=tuple(d + V3((0, .3, 0))))


def lavender_clump(x, y, z, rng, r):
    """(v1.7.0) Lavender: a low grey-green mound of blades, a haze of thin stems over it each tipped with a purple spike."""
    tuft(x, y, z, rng, r * 1.4, 9, 'olivel')
    for k in range(11):
        a = rng.random() * 2 * pi; d = r * .8 * rng.random() ** .5; hgt = r * (2.2 + .8 * rng.random())
        bx, bz = x + d * .3 * cos(a), z + d * .3 * sin(a); tx, tz = x + d * cos(a), z + d * sin(a)
        tube('olivel', [(bx, y, bz), (tx, y + hgt * .8, tz)], [.004, .003], 3)
        tube('lavender', [(tx, y + hgt * .78, tz), (tx + .01, y + hgt, tz)], [.012, .006], 4)


def planter(x0, z0, x1, z1, rng, h=.55):
    """(v1.6.9) A long stone trough of grasses and lavender at the foot of a wall, lit from within at night."""
    slab('portland', x0, z0, x1, z1, 0, h, bottom=False)
    slab('soil', x0 + .08, z0 + .08, x1 - .08, z1 - .08, h - .08, h - .02, bottom=False)
    n = int(abs(x1 - x0) * abs(z1 - z0) / .09)
    for k in range(n):
        x = x0 + .15 + (x1 - x0 - .3) * rng.random(); z = z0 + .15 + (z1 - z0 - .3) * rng.random()
        if rng.random() < .3:
            lavender_clump(x, h - .03, z, rng, .16)
        else:
            tuft(x, h - .03, z, rng, .55 + rng.random() * .45)


def shell():
    """The house from outside (its rooms are interior.glb): stone, render, bronze and glass, deep roofs."""
    plan_facades()
    for F in FAC:
        facade_face(F, 0, F['outer'], False)
        facade_openings(F)
        if F['outer'] == 'portland' and F['y1'] < 8: coursing(F, (.9, 1.8, 2.7, 4.95, 5.9, 6.85))
    # (v1.6.9) planters along the front of both wings, either side of the entrance court
    prng = np.random.default_rng(16)
    for x0, z0, x1, z1, h in L.BLOCKS: planter(x0, z0, x1, z1, prng, h)
    # the plinth all round and the floor slab edge between the storeys
    for (x0, z0, x1, z1) in L.SHELL: slab('portland', x0 - .06, z0 - .06, x1 + .06, z1 + .06, -.3, L.FL, top=False, bottom=False)
    for (x0, z0, x1, z1) in (L.NWING, L.SWING):
        slab('portland', x0 - .08, z0 - .08 if z0 < -6 else z0, x1 + .08, z1 + .08 if z1 > 6 else z1, GF_TOP, FF0, top=False, bottom=False)
    roof(-9, -27, 7, -5, FF_TOP, FF_TOP + .38, (1.4, .8, .7, 0))
    roof(-9, 5, 7, 27, FF_TOP, FF_TOP + .38, (1.4, 0, .7, .8))
    roof(-6, -5, 7, 5, 8.4, 8.8, (2.0, .3, 2.0, .3))
    roof(-35, 11, -9, 27, 4.9, 5.25, (1.6, 1.6, 0, 1.6), 'slats')
    # the spa's rooflight over the pool, and the hall's chimney-like stone blades, chimneys on the wings
    slab('glass', -30.0, 16.8, -14.0, 19.2, 5.31, 5.36)
    slab('bronze', -30.1, 16.7, -13.9, 19.3, 5.25, 5.31, bottom=False)
    for z in (-5.0, 5.0): slab('portland', -7.0, z - .3, 8.4, z + .3, 7.3, 8.38, bottom=False)
    for cx, cz in ((-2.0, -21.0), (-3.0, 15.0)):
        slab('portland', cx - .7, cz - .45, cx + .7, cz + .45, 7.6, 9.6)
        slab('portland', cx - .8, cz - .55, cx + .8, cz + .55, 9.6, 9.75)
    # the entrance: a stone canopy over the door, lit from beneath; wall lights; house number
    slab('portland', 7.0, -3.2, 10.8, 3.2, 3.95, 4.25)
    for z in (-2.0, 0.0, 2.0):
        for x in (8.2, 9.8): cyl('lamp', x, 3.93, z, .09, .02, 8)
    for z in (-4.4, 4.4):
        box('bronze', 7.08, 2.2, z, .1, .5, .16); box('lamp', 7.14, 2.2, z, .02, .4, .1)
    for z in np.arange(-25.0, -6.0, 3.4):
        if abs(z + 8) > 1: box('bronze', 7.06, 2.9, z + 3.4, .08, .25, .12); box('lamp', 7.11, 2.82, z + 3.4, .02, .08, .08)
    for z in np.arange(7.0, 26.0, 3.4): box('bronze', 7.06, 2.9, z, .08, .25, .12); box('lamp', 7.11, 2.82, z, .02, .08, .08)
    # a glass balustrade outside the bedrooms' tall windows on the garden side
    for z0, z1 in ((-26.6, -17.4), (-16.6, -11.4), (-10.6, -5.4), (5.4, 10.6)):
        face('glass', [(-9.12, FF0, z0), (-9.12, FF0, z1), (-9.12, FF0 + 1.05, z1), (-9.12, FF0 + 1.05, z0)], hint=(-1, 0, 0))
        slab('bronze', -9.15, z0, -9.09, z1, FF0 + 1.05, FF0 + 1.09)


# ---------------------------------------------------------------------------------------------------------------------
# the rooms
LIGHTS = []         # (kind, (x, y, z), power, size, colour)
SOLIDS = L.SOLIDS   # furniture the game walks you round (layout's list: the hot tub; more added here)


def light(loc, power, size=.08, colour=(1, .86, .7), kind='POINT', size_y=None):
    LIGHTS.append((kind, loc, power, size, colour, size_y))


def downlights(x0, z0, x1, z1, y, pitch=2.4, power=28, mat='lamp'):
    nx = max(1, round((x1 - x0) / pitch)); nz = max(1, round((z1 - z0) / pitch))
    for i in range(nx):
        for j in range(nz):
            x = x0 + (x1 - x0) * (i + .5) / nx; z = z0 + (z1 - z0) * (j + .5) / nz
            lathe(mat, x, y - .012, z, [(0, 0), (.055, 0), (.055, .012)], 10)
            light((x, y - .1, z), power, .05)


def cove(x0, z0, x1, z1, y, power=60):
    """A lit cove round a ceiling: a slim strip just below it and the light it throws up."""
    for (a, b, c, d) in ((x0, z0, x1, z0 + .06), (x0, z1 - .06, x1, z1), (x0, z0, x0 + .06, z1), (x1 - .06, z0, x1, z1)):
        slab('cove', a, b, c, d, y - .14, y - .1)
    for (x, z, w, d) in (((x0 + x1) / 2, z0 + .2, x1 - x0, .1), ((x0 + x1) / 2, z1 - .2, x1 - x0, .1), (x0 + .2, (z0 + z1) / 2, .1, z1 - z0), (x1 - .2, (z0 + z1) / 2, .1, z1 - z0)):
        light((x, y - .2, z), power * max(w, d) / 6, .05, (1, .82, .6), 'AREA', None)


def rug(x, z, w, d, y=0.0, mat='wool'):
    rbox(mat, x, y + .012, z, w, .024, d, .1, 2)


def sofa(x, z, w, d, face_dir, mat='linen', y=0.0, arms=True):
    """A deep, low sofa: plinth, seat cushions, back cushions, arms; it faces face_dir (a plan direction)."""
    fx, fz = face_dir; ax = abs(fx) > .5
    W, D = (d, w) if ax else (w, d)                       # (w along the back, d front to back)
    rbox('walnut', x, y + .06, z, W - .02, .12, D - .02, .02)
    rbox(mat, x, y + .3, z, W, .36, D, .05)
    bx, bz = x - fx * (d / 2 - .14), z - fz * (d / 2 - .14)
    rbox(mat, bx, y + .62, bz, .28 if ax else W, .5, W if ax else .28, .1)
    n = max(1, round(w / .9))
    for k in range(n):
        t = (k + .5) / n - .5
        cx, cz = (x + fx * .1, z + t * (w - .3)) if ax else (x + t * (w - .3), z + fz * .1)
        rbox(mat, cx, y + .53, cz, (d - .4) if ax else (w - .3) / n - .04, .12, (w - .3) / n - .04 if ax else (d - .4), .06)
    if arms:
        for s in (-1, 1):
            cx, cz = (x, z + s * (w / 2 - .11)) if ax else (x + s * (w / 2 - .11), z)
            rbox(mat, cx, y + .45, cz, d if ax else .22, .3, .22 if ax else d, .08)
    SOLIDS.append([round(x, 2), round(z, 2), round(W / 2, 2), round(D / 2, 2), y, y + .8])


def chair(x, z, face_dir, mat='velvet', y=0.0):
    fx, fz = face_dir
    rbox(mat, x, y + .46, z, .5, .1, .5, .04)
    bx, bz = x - fx * .23, z - fz * .23
    rbox(mat, bx, y + .78, bz, .5 if abs(fz) > .5 else .08, .6, .08 if abs(fz) > .5 else .5, .03)
    for sx in (-1, 1):
        for sz in (-1, 1): box('walnut', x + sx * .21, y + .21, z + sz * .21, .035, .42, .035)


def stool(x, z, y=0.0):
    lathe('brass', x, y, z, [(0, 0), (.2, 0), (.2, .02), (.025, .03), (.025, .72), (0, .72)], 12)
    lathe('leather', x, y + .72, z, [(0, 0), (.2, 0), (.2, .05), (0, .07)], 14)


def table(x, z, w, d, y=0.0, h=.75, top='walnut', legs='bronze'):
    rbox(top, x, y + h - .025, z, w, .05, d, .03)
    for sx in (-1, 1):
        box(legs, x + sx * (w / 2 - .3), y + (h - .05) / 2, z, .06, h - .05, d * .7)
    SOLIDS.append([round(x, 2), round(z, 2), round(w / 2, 2), round(d / 2, 2), y, y + h])


def lamp(x, z, y, h=.55, r=.18, mat='glow'):
    """A table lamp: a turned base, a lit linen shade."""
    lathe('brass', x, y, z, [(0, 0), (.08, 0), (.05, .05), (.03, h * .6), (.012, h * .6), (.012, h * .75), (0, h * .75)], 10)
    lathe(mat, x, y + h * .55, z, [(r * .75, 0), (r, h * .45), (r * .99, h * .45), (r * .74, 0)], 16)
    light((x, y + h * .7, z), 22, .1, (1, .78, .55))


def pendant(x, z, ytop, drop, r=.22, mat='glow'):
    tube('brass', [(x, ytop, z), (x, ytop - drop, z)], .008, 4)
    lathe('brass', x, ytop - drop - .02, z, [(0, .3 * r), (r * .4, .3 * r), (r, 0), (r * .95, -.05), (0, -.05)], 16)
    lathe(mat, x, ytop - drop - .07, z, [(0, 0), (r * .8, 0)], 12)
    light((x, ytop - drop - .15, z), 45, .08)


HUNG = []   # (v1.7.0) what hangs on a wall (art, screens, mirrors): checked against the walls (audit_hung)


def art(x, y, z, w, h, n, out):
    """A canvas on a wall, `out` being the way it faces."""
    ox, oz = out
    HUNG.append(('art', x, y, z, w, h, out))
    box('black', x - ox * .015, y, z - oz * .015, w + .06 if abs(oz) > .5 else .04, h + .06, .04 if abs(oz) > .5 else w + .06)
    q = [(x - (w / 2) * abs(oz) + ox * .01, y - h / 2, z - (w / 2) * abs(ox) + oz * .01), (x + (w / 2) * abs(oz) + ox * .01, y - h / 2, z + (w / 2) * abs(ox) + oz * .01),
         (x + (w / 2) * abs(oz) + ox * .01, y + h / 2, z + (w / 2) * abs(ox) + oz * .01), (x - (w / 2) * abs(oz) + ox * .01, y + h / 2, z - (w / 2) * abs(ox) + oz * .01)]
    uv = [(0, 0), (1, 0), (1, 1), (0, 1)]
    if (ox < -.5) or (oz > .5): uv = [(1, 0), (0, 0), (0, 1), (1, 1)]
    face(f'art{n % 4}', q, uv, hint=(ox, 0, oz))
    light((x + ox * .8, y + .9, z + oz * .8), 12, .05)


def bed(x, z, face_dir, y, head='velvet', duvet='linen', w=2.1):
    """A king-size bed: a tall upholstered headboard on the wall, walnut base, mattress, duvet, pillows, a throw."""
    fx, fz = face_dir; ax = abs(fx) > .5; Lb = 2.25
    cx, cz = x + fx * Lb / 2, z + fz * Lb / 2
    W, D = (Lb, w) if ax else (w, Lb)
    rbox('walnut', cx, y + .17, cz, W, .26, D, .03)
    rbox('white', cx, y + .4, cz, W - .06, .22, D - .06, .08)
    rbox(duvet, cx + fx * .25, y + .54, cz + fz * .25, (W - .5) if ax else W - .02, .08, D - .02 if ax else (D - .5), .06)
    for s in (-1, 1):
        px, pz = (x + fx * .35, z + s * w / 4) if ax else (x + s * w / 4, z + fz * .35)
        rbox('white', px, y + .62, pz, .3 if ax else .7, .16, .7 if ax else .3, .07)
    hx, hz = x + fx * .05, z + fz * .05
    rbox(head, hx, y + .75, hz, .1 if ax else w + .7, 1.5, w + .7 if ax else .1, .05)
    for s in (-1, 1):
        tx, tz = (x + fx * .25, z + s * (w / 2 + .55)) if ax else (x + s * (w / 2 + .55), z + fz * .25)
        rbox('walnut', tx, y + .26, tz, .45, .52, .45, .03); lamp(tx, tz, y + .52)
    SOLIDS.append([round(cx, 2), round(cz, 2), round(W / 2, 2), round(D / 2, 2), y, y + .7])


def wardrobe(x0, z0, x1, z1, y0, y1, out):
    slab('walnut', x0, z0, x1, z1, y0, y1)
    Lw = max(abs(x1 - x0), abs(z1 - z0)); n = max(1, round(Lw / .6))
    for k in range(1, n):
        t = k / n
        if abs(x1 - x0) > abs(z1 - z0): x = x0 + (x1 - x0) * t; box('bronze', x, y0 + 1.1, (z0 + z1) / 2 + out[1] * (abs(z1 - z0) / 2 + .01), .02, .6, .02)
        else: z = z0 + (z1 - z0) * t; box('bronze', (x0 + x1) / 2 + out[0] * (abs(x1 - x0) / 2 + .01), y0 + 1.1, z, .02, .6, .02)
    SOLIDS.append([round((x0 + x1) / 2, 2), round((z0 + z1) / 2, 2), round(abs(x1 - x0) / 2, 2), round(abs(z1 - z0) / 2, 2), y0, y1])


def books(x0, x1, z, y, h, out, rng, depth=.3):
    """A walnut bookcase run along x at z, facing `out` (+1 / -1 in z): shelves of books in many colours."""
    slab('walnut', x0, z - out * depth, x1, z, y, y + h, top=True)
    cols = ['navy', 'blush', 'velvet', 'cream', 'leather', 'charcoal', 'greige', 'white']
    for sh in np.arange(y + .35, y + h - .3, .38):
        slab('walnut', x0, z - out * depth, x1, z + out * .005, sh - .02, sh)
        x = x0 + .05
        while x < x1 - .1:
            w = .025 + rng.random() * .04; hh = .22 + rng.random() * .1
            box(cols[int(rng.random() * len(cols))], x + w / 2, sh + hh / 2, z + out * .02 - out * depth / 2 + out * depth / 2 - out * .14, w, hh, .22)
            x += w + .003 + (rng.random() < .06) * .15


def stair():
    S = L.STAIR; n = S['steps']; rise = L.FF / n; go = (S['x1'] - S['x0']) / n
    for k in range(n):
        x = S['x0'] + go * (k + .5); y = rise * (k + 1)
        box('oak', x, y - .04, (S['z0'] + S['z1']) / 2 - .02, go + .02, .08, S['z1'] - S['z0'] - .04)
        box('bronze', x, y - .1, S['z0'] - .03, go * .6, .1, .06)               # (each tread cantilevers off a bronze bracket)
    # the glass balustrade, a bronze handrail, a slim stringer
    ya, yb = 0.0, L.FF; xa, xb = S['x0'], S['x1']
    face('glass', [(xa, ya + rise, -3.52), (xb, yb, -3.52), (xb, yb + 1.0, -3.52), (xa, ya + rise + 1.0, -3.52)], hint=(0, 0, 1))
    face('glass', [(xa, ya + rise, -3.52), (xb, yb, -3.52), (xb, yb + 1.0, -3.52), (xa, ya + rise + 1.0, -3.52)], hint=(0, 0, -1))
    tube('brass', [(xa - .2, 1.0, -3.52), (xa, ya + rise + 1.02, -3.52), (xb, yb + 1.02, -3.52), (xb + .2, yb + 1.02, -3.52)], .03, 8)
    sweep('walnut', [(xa, ya - .02, -3.55), (xb, yb - .12, -3.55)], [(0, 0), (.06, 0), (.06, .26), (0, .26)], (0, -10), cap=True)
    # the landing and the bridge over the door: oak on a slim slab, glass and a brass rail
    for (x0, z0, x1, z1) in (L.LANDING, L.BRIDGE):
        floor_grid('oak', x0, z0, x1, z1, L.FF, True, 1.0)
        floor_grid('plaster', x0, z0, x1, z1, L.FF - .32, False, 1.0)
    for (x0, z0, x1, z1, hint) in ((2.5, -3.5, 5.0, -3.5, (0, 0, 1)), (5.0, -3.5, 5.0, 5.0, (-1, 0, 0))):
        for h in (hint, tuple(-v for v in hint)): face('glass', [(x0, L.FF, z0), (x1, L.FF, z1), (x1, L.FF + 1.0, z1), (x0, L.FF + 1.0, z0)], hint=h)
        tube('brass', [(x0, L.FF + 1.02, z0), (x1, L.FF + 1.02, z1)], .03, 8)
    slab('plaster', 2.5, -3.52, 5.0, -3.48, L.FF - .32, L.FF)
    slab('plaster', 4.98, -3.5, 5.02, 5.0, L.FF - .32, L.FF)
    downlights(5.0, -3.5, 7.0, 5.0, L.FF - .32, 2.4, 20)


def chandelier(cx, cz, rng):
    """The hall's chandelier: forty blown-glass globes at different drops from a bronze ring, lit from within."""
    top = L.CEIL['hall']
    lathe('bronze', cx, top - .06, cz, [(1.5, 0), (1.62, 0), (1.62, .06), (1.5, .06), (1.5, 0)], 32)
    lathe('bronze', cx, top - .04, cz, [(0, 0), (.25, 0), (.25, .04), (0, .04)], 12)
    for k in range(40):
        a = rng.random() * 2 * pi; r = 1.5 * math.sqrt(rng.random()); x, z = cx + r * cos(a), cz + r * sin(a)
        y = top - 1.2 - rng.random() * 2.6 - (1.5 - r) * .6
        tube('brass', [(x, top - .06, z), (x, y + .09, z)], .004, 3)
        ball('glow', x, y, z, .09 + rng.random() * .05, 5)
    for k in range(6):
        a = 2 * pi * k / 6; light((cx + .8 * cos(a), top - 2.6, cz + .8 * sin(a)), 140, .25, (1, .84, .62))


def interior_shell():
    """Inner faces of the outside walls, partitions, floors and ceilings."""
    plan_facades()
    for F in FAC:
        if F['y0'] > 7: continue                          # (the hall's upper band: its inside is the hall's own wall)
        facade_face(F, T, F['inner'], True)
    # partitions: both faces of every inside wall, its ends, and its top
    for x0, z0, x1, z1, y0, y1, kind in L.WALLS:
        if kind not in ('int',): continue
        t = .08
        if z0 == z1: slab('plaster', min(x0, x1), z0 - t, max(x0, x1), z0 + t, y0, y1, top=y1 < 3, bottom=False)
        else: slab('plaster', x0 - t, min(z0, z1), x0 + t, max(z0, z1), y0, y1, top=y1 < 3, bottom=False)
    # the glass between the drawing room and gym and the spa, with its frames
    for z0, z1 in ((11.0, 13.5), (15.2, 22.0), (23.7, 27.0)):
        for h in ((1, 0, 0), (-1, 0, 0)): face('glass', [(-9.0, 0, z0), (-9.0, 0, z1), (-9.0, 3.6, z1), (-9.0, 3.6, z0)], hint=h)
        for z in (z0, z1): box('bronze', -9.0, 1.8, z, .1, 3.6, .06)
    slab('bronze', -9.05, 11.0, -8.95, 27.0, 3.55, 3.6)
    vwall('plaster', -9.0, 11.0, -9.0, 27.0, 3.6, L.CEIL['spa'], (-1, 0))
    # floors
    floor_grid('marble', *L.HALL[:2], *L.HALL[2:], 0.0, True, .9)
    floor_grid('oak', -9.0, -27.0, 0.0, -5.0, 0.0); floor_grid('oak', 0.0, -27.0, 7.0, -12.0, 0.0)
    floor_grid('travertine', 0.0, -12.0, 7.0, -5.0, 0.0)
    floor_grid('oak', -9.0, 5.0, 0.0, 18.0, 0.0); floor_grid('oak', 0.0, 5.0, 7.0, 13.0, 0.0)
    floor_grid('marble', 0.0, 13.0, 7.0, 18.0, 0.0)
    floor_grid('navy', -1.0, 18.0, 7.0, 27.0, 0.0); floor_grid('rubber', -9.0, 18.0, -1.0, 27.0, 0.0)
    floor_grid('travertine', -35.0, 11.0, -9.0, 27.0, 0.0, True, 1.0)
    for z0, z1, dz in ((-27.0, -5.0, 1), (5.0, 27.0, 1)):
        floor_grid('wool', -9.0, z0, 5.0, z1, L.FF); floor_grid('oak', 5.0, z0, 7.0, z1, L.FF)
    # ceilings (under the upstairs: the ground floor's; under the roof: upstairs')
    floor_grid('plaster', *L.HALL[:2], *L.HALL[2:], L.CEIL['hall'], False, 1.0)
    for (x0, z0, x1, z1) in (L.NWING, L.SWING):
        floor_grid('plaster', x0, z0, x1, z1, L.CEIL['gf'], False, 1.0)
        floor_grid('plaster', x0, z0, x1, z1, L.CEIL['ff'], False, 1.0)
    floor_grid('slats', *L.SPA[:2], *L.SPA[2:], L.CEIL['spa'], False, 1.0)


def rooms():
    rng = np.random.default_rng(11)
    FFy = L.FF
    # ---- the hall: chandelier, the stair, oak slats up the north wall, art, a console, a round rug
    stair(); chandelier(-1.5, .5, rng)
    for (a0, a1) in ((-6.0, -5.6), (-4.1, 3.6), (5.1, 7.0)): vwall('slats', a0, -4.91, a1, -4.91, 0.0, FFy, (0, 1), 1.0)
    for (a0, a1) in ((-6.0, 5.25), (6.75, 7.0)): vwall('slats', a0, -4.91, a1, -4.91, FFy, L.CEIL['hall'] - .4, (0, 1), 1.0)
    art(1.0, 2.0, 4.88, 3.2, 2.0, 0, (0, -1))
    table(1.0, 4.45, 2.6, .5, 0.0, .82, 'nero', 'brass')
    lathe('bronze', .2, .82, 4.45, [(0, 0), (.14, 0), (.06, .2), (.18, .55), (.04, .85), (0, .9)], 14)
    lathe('white', 1.8, .82, 4.45, [(0, 0), (.12, 0), (.18, .25), (.1, .5), (.06, .55), (0, .55)], 14)
    rug(-1.5, .5, 5.0, 5.0)
    for z in (-1.6, 2.6): sofa(-4.4, z, 1.0, .95, (-1, 0), 'cream')
    # (v1.6.9) olives in tall planters either side of the garden glass, a spray of white flowers on the console, the
    # rug's bronze-wool border, picture light over the art
    for z in (-4.2, 4.2): olive_pot(-5.3, z, 0.0, rng)
    for k in range(9):
        a = k / 9 * 2 * pi; r = .1 + rng.random() * .12
        tube('leaf2', [(1.8, 1.3, 4.45), (1.8 + cos(a) * r, 1.55 + rng.random() * .2, 4.45 + sin(a) * r * .6)], [.012, .008], 4)
        ball('blossom', 1.8 + cos(a) * r * 1.1, 1.6 + rng.random() * .25, 4.45 + sin(a) * r * .66, .06 + rng.random() * .03, 4)
    slab('bronze', -4.0, -2.0, 1.0, 3.0, .024, .03, bottom=False)
    slab('wool', -3.85, -1.85, .85, 2.85, .03, .034, bottom=False)
    box('brass', 1.0, 3.12, 4.8, 1.4, .05, .12); light((1.0, 3.0, 4.6), 25, .1, (1, .85, .6), 'SPOT')
    cove(-6.0, -5.0, 7.0, 5.0, L.CEIL['hall'], 120)
    # ---- dining: a walnut table for twelve under a linear chandelier, a long sideboard, art
    table(-4.5, -8.5, 5.4, 1.25, 0.0, .76, 'walnut', 'bronze')
    for k in range(6):
        x = -7.0 + k * 1.0
        chair(x, -9.55, (0, 1)); chair(x, -7.45, (0, -1))
    chair(-7.8, -8.5, (1, 0)); chair(-1.2, -8.5, (-1, 0))
    tube('brass', [(-7.0, 2.6, -8.5), (-2.0, 2.6, -8.5)], .02, 6)
    for k in range(9): x = -7.0 + k * .625; ball('glow', x, 2.55, -8.5, .07, 4); light((x, 2.45, -8.5), 26, .05)
    for x in (-6.5, -2.5): tube('brass', [(x, 3.6, -8.5), (x, 2.6, -8.5)], .006, 3)
    slab('walnut', -.6, -11.2, -.16, -6.2, 0.0, .85); slab('nero', -.65, -11.25, -.12, -6.15, .85, .89)
    SOLIDS.append([-.38, -8.7, .26, 2.5, 0.0, .9])
    art(-.14, 2.1, -8.7, 2.4, 1.5, 1, (-1, 0))
    downlights(-9.0, -12.0, 0.0, -5.0, 3.6)
    # ---- the kitchen: a marble island, walnut tall units, a range, stools; the family room by the glass
    rbox('walnut', 2.6, .45, -19.5, 1.3, .9, 5.0, .02); rbox('marble', 2.6, .925, -19.5, 1.45, .05, 5.2, .02)
    slab('marble', 1.88, -22.1, 1.92, -16.9, 0.0, .9)
    SOLIDS.append([2.6, -19.5, .75, 2.6, 0.0, .95])
    for z in (-21.5, -20.2, -18.9, -17.6): stool(1.3, z)
    for z in (-21.0, -19.5, -18.0): pendant(2.6, z, 3.6, 1.3, .2)
    slab('walnut', 6.35, -26.7, 6.95, -13.0, 0.0, 3.0); SOLIDS.append([6.65, -19.85, .3, 6.85, 0.0, 3.0])
    for z in np.arange(-26.0, -13.0, .9): box('bronze', 6.33, 1.4, z, .02, .8, .02)
    # (v1.7.0) the tall wall: door joints, two ovens and a coffee machine in black glass, a lit wine column, a plinth
    for z in np.arange(-26.25, -13.0, .9): box('black', 6.335, 1.5, z, .012, 2.98, .012)
    box('black', 6.335, .1, -19.85, .02, .2, 13.6)
    for y0 in (.95, 1.65):
        box('black', 6.32, y0 + .3, -15.4, .03, .6, .62); box('steel', 6.31, y0 + .56, -15.4, .03, .025, .5)
        box('glow', 6.315, y0 + .52, -15.25, .01, .03, .12)
    box('black', 6.32, 2.55, -15.4, .03, .4, .62); box('glow', 6.315, 2.6, -15.48, .01, .05, .2)
    box('black', 6.32, 1.15, -13.7, .03, 2.1, .62)
    for k in range(10):
        box('glow' if k % 3 else 'cove', 6.315, .3 + k * .2, -13.7, .01, .01, .55)
        for j in range(4): cyl('nero', 6.24, .22 + k * .2, -13.92 + j * .15, .035, .05, 6)
    # flowers on the island: white hydrangeas in a stone vase
    lathe('portland', 2.6, .95, -18.4, [(0, 0), (.09, 0), (.12, .1), (.1, .24), (0, .24)], 14)
    for k in range(7):
        a = k * .9; r = .05 + .07 * (k % 3) / 2
        ball('blossom', 2.6 + r * cos(a), 1.28 + .05 * (k % 2), -18.4 + r * sin(a), .085, 5)
    slab('walnut', -8.6, -26.95, 6.3, -26.35, 0.0, .9); slab('marble', -8.6, -26.98, 6.3, -26.3, .9, .94)
    SOLIDS.append([-1.15, -26.65, 7.45, .35, 0.0, .95])
    slab('steel', -1.0, -26.9, .4, -26.36, .94, .97); box('black', -.3, .98, -26.62, 1.0, .02, .45)
    slab('steel', -1.1, -26.95, .5, -26.5, 2.0, 2.15); lathe('steel', -.3, 2.15, -26.72, [(0, 0), (.45, 0), (.12, .7), (0, .7)], 4)
    sofa(-5.0, -20.5, 3.4, 1.0, (-1, 0), 'greige')
    sofa(-6.6, -24.4, 2.2, .95, (0, 1), 'greige')
    table(-6.9, -20.5, 1.2, 1.2, 0.0, .38, 'nero', 'brass')
    rug(-6.8, -21.0, 4.0, 5.0)
    downlights(-9.0, -27.0, 7.0, -12.0, 3.6)
    # (v1.6.9) a lit cove round the kitchen's ceiling, walnut shelves of white ceramics over the back counter, a fig by
    # the glass and a bowl of lemons on the island
    cove(-9.0, -27.0, 7.0, -12.0, 3.6, 60)
    srng = np.random.default_rng(7)
    for sy in (1.55, 2.05):
        slab('walnut', -8.4, -26.95, -1.6, -26.65, sy, sy + .04)
        for x in np.arange(-8.2, -1.8, .34):
            if srng.random() < .7:
                lathe('white', x, sy + .04, -26.8, [(0, 0), (.07 + .04 * srng.random(), 0), (.09, .14 + .14 * srng.random()), (.05, .3 * srng.random() + .18), (0, .3)], 10)
        box('glow', -5.0, sy - .02, -26.75, 6.6, .01, .03)
    fig_pot(-8.3, -14.0, 0.0, np.random.default_rng(12)); SOLIDS.append([-8.3, -14.0, .4, .4, 0.0, 2.5])
    lathe('white', 2.6, .95, -19.5, [(0, 0), (.12, 0), (.24, .1), (.25, .13), (0, .06)], 16)
    for k in range(5): ball('paintY', 2.6 + .1 * cos(k * 1.3), 1.06, -19.5 + .1 * sin(k * 1.3), .045, 5)
    # ---- utility: cabinets, a boot bench
    slab('greige', 6.4, -11.8, 6.95, -5.6, 0.0, .9); slab('marble', 6.35, -11.85, 6.95, -5.55, .9, .94)
    SOLIDS.append([6.65, -8.7, .3, 3.15, 0.0, .95])
    downlights(0.0, -12.0, 7.0, -5.0, 3.6, 2.6, 20)
    # ---- the drawing room: a long fire in a nero marble surround, sofas facing, a grand piano by the glass
    slab('nero', -.5, 12.6, -.05, 16.4, 0.0, 1.15); slab('fire', -.52, 13.3, -.48, 15.7, .35, .62)
    light((-1.0, .5, 14.5), 90, .3, (1, .5, .2))
    slab('walnut', -.3, 12.2, -.05, 16.8, 1.15, 3.6)
    SOLIDS.append([-.28, 14.5, .25, 2.0, 0.0, 1.2])
    sofa(-3.4, 12.0, 3.0, 1.0, (0, 1), 'linen'); sofa(-3.4, 16.6, 3.0, 1.0, (0, -1), 'linen')
    table(-3.4, 14.5, 1.6, 1.0, 0.0, .38, 'marble', 'brass')
    rug(-3.6, 14.5, 5.0, 6.0)
    for z in (13.0, 16.0): chair(-6.6, z, (1, 0), 'velvet')
    # the piano: a grand's curved plan, black lacquer, lid up
    px, pz = -6.2, 7.6
    outline = [(px - .75 + 1.5 * t, pz - .1) for t in (0, 1)] + [(px + .75 - .1 * sin(pi * t), pz - .1 + 1.9 * t) for t in np.linspace(0, 1, 6)][1:] + [(px - .75, pz + 1.8)]
    extrude('black', outline, .62, .95)
    for dx in (-.6, .6): box('black', px + dx, .31, pz, .08, .62, .08)
    box('black', px, .31, pz + 1.6, .08, .62, .08)
    face('black', [(px - .75, .95, pz - .1), (px + .65, .95, pz - .1), (px + .65, 1.9, pz + 1.0), (px - .75, 1.9, pz + 1.0)], hint=(0, 1, -1))
    box('white', px, .78, pz - .2, 1.3, .03, .16); box('black', px, .49, pz - .45, .7, .08, .35)
    SOLIDS.append([px, pz + .8, .8, 1.0, 0.0, 1.0])
    art(-2.3, 2.0, 17.92, 2.6, 1.6, 2, (0, -1))   # (v1.7.0: on the wall, clear of the door to the cinema)
    downlights(-9.0, 5.0, 0.0, 18.0, 3.6)
    # (v1.6.8) warmer: a lit cove round the ceiling, brass picture lights over the art, an arc lamp over the sofas,
    # table lamps, an olive and a fiddle-leaf fig by the glass, a walnut console under the art
    cove(-9.0, 5.0, 0.0, 18.0, 3.6, 70)
    box('brass', -2.3, 2.95, 17.85, 1.4, .04, .08); box('glow', -2.3, 2.92, 17.8, 1.3, .015, .03); light((-2.3, 2.85, 17.6), 45, .1, (1, .85, .65))
    tube('brass', [(-1.6, 0.0, 10.4), (-1.6, 2.1, 10.4), (-2.3, 2.55, 11.4), (-3.2, 2.45, 12.6)], .025, 8)
    lathe('brass', -1.6, 0.0, 10.4, [(0, 0), (.22, 0), (.22, .04), (0, .05)], 16)
    lathe('glow', -3.2, 2.1, 12.6, [(0, .3), (.28, .02), (.25, 0), (0, .12)], 16); light((-3.2, 2.0, 12.6), 55, .12, (1, .84, .62))
    for (lx, lz, ly) in ((-5.4, 11.3, .56), (-1.0, 17.75, .83)):
        if ly < .6: box('walnut', lx, .28, lz, .5, .56, .5); SOLIDS.append([lx, lz, .25, .25, 0.0, .6])
        lathe('white', lx, ly, lz, [(0, 0), (.1, 0), (.14, .2), (.06, .4), (0, .42)], 12)
        lathe('glow', lx, ly + .42, lz, [(.2, 0), (.15, .25), (0, .25)], 14); light((lx, ly + .4, lz), 30, .1, (1, .84, .6))
    olive_pot(-8.3, 5.8, 0.0, np.random.default_rng(101)); SOLIDS.append([-8.3, 5.8, .5, .5, 0.0, 2.5])
    fig_pot(-8.3, 17.3, 0.0, np.random.default_rng(102)); SOLIDS.append([-8.3, 17.3, .4, .4, 0.0, 2.5])
    slab('walnut', -4.0, 17.58, -.6, 17.9, 0.0, .8); slab('nero', -4.05, 17.55, -.55, 17.92, .8, .83)
    lathe('bronze', -3.4, .83, 17.74, [(0, 0), (.1, 0), (.16, .3), (.05, .5), (0, .5)], 12)
    SOLIDS.append([-2.3, 17.74, 1.7, .18, 0.0, .85])
    # ---- the study: walnut panelling and books, a partners' desk, leather
    books(.6, 4.3, 12.92, 0.0, 3.2, -1, rng)                    # (v1.7.0: stopping short of the door to the lift lobby)
    SOLIDS.append([2.45, 12.77, 1.85, .17, 0.0, 3.2])
    table(3.6, 8.6, 2.2, 1.0, 0.0, .76, 'walnut', 'brass'); chair(3.6, 9.5, (0, -1), 'leather')
    lamp(4.4, 8.3, .76, .45, .14)
    sofa(2.1, 6.1, 2.2, .9, (0, 1), 'leather')                   # (v1.7.0: clear of the door from the hall)
    lathe('walnut', .5, 0, 6.2, [(0, 0), (.2, 0), (.04, .5), (.04, .85), (0, .85)], 10); ball('cream', .5, 1.1, 6.2, .26, 10)
    downlights(0.0, 5.0, 7.0, 13.0, 3.6, 2.4, 24)
    # ---- the lift lobby (down to the garage): bronze doors, a lit call button, a bench, art
    slab('bronze', 6.88, 14.4, 6.98, 16.6, 0.0, 2.6); slab('portland', 6.86, 14.2, 6.99, 16.8, 2.6, 2.75)
    box('lamp', 6.86, 1.2, 17.0, .02, .08, .05)
    rbox('leather', 1.0, .24, 15.5, .5, .48, 1.8, .05)
    art(.12, 1.9, 15.5, 1.6, 1.1, 3, (1, 0))
    downlights(0.0, 13.0, 7.0, 18.0, 3.6, 2.4, 20)
    # ---- the cinema: eight leather recliners in two rows, a star ceiling, fabric walls, the screen
    face('screen', [(-.2, .7, 26.9), (6.2, .7, 26.9), (6.2, 3.3, 26.9), (-.2, 3.3, 26.9)], hint=(0, 0, -1))
    for row, z in ((0, 22.4), (1, 19.8)):
        for k in range(4):
            x = .5 + k * 1.6 if row == 0 else .5 + k * 1.6
            rbox('leather', x, .3, z, .85, .4, .95, .08); rbox('leather', x, .75, z - .42, .85, .7, .2, .08)
            for s in (-1, 1): rbox('leather', x + s * .4, .55, z, .12, .25, .9, .04)
        SOLIDS.append([3.0, z, 3.2, .55, 0.0, 1.0])
    for k in range(140):
        x = -.9 + rng.random() * 7.8; z = 18.1 + rng.random() * 8.8
        cyl('stars', x, 3.585, z, .012, .01, 4)
    for x in (-.97, 6.97):
        vwall('velvet', x, 18.1, x, 26.9, .3, 3.3, (1 if x < 0 else -1, 0), 1.0)
        for z in (20.0, 23.0, 26.0): box('glow', x + (.03 if x < 0 else -.03), 2.4, z, .03, .3, .12); light((x + (.3 if x < 0 else -.3), 2.4, z), 6, .05, (1, .7, .45))
    light((3.0, 2.0, 26.0), 30, 1.0, (.5, .6, .85), 'AREA', None)
    # ---- the gym: mirrors, two treadmills, a bike, a rack of dumbbells, a bench
    face('mirror', [(-1.1, .1, 18.2), (-1.1, .1, 23.8), (-1.1, 2.6, 23.8), (-1.1, 2.6, 18.2)], hint=(-1, 0, 0))
    for z in (19.5, 21.5):
        slab('black', -7.8, z - .4, -5.8, z + .4, 0.0, .25); box('black', -5.9, .7, z, .1, 1.1, .7); box('screen', -5.85, 1.3, z, .06, .3, .45)
        SOLIDS.append([-6.8, z, 1.0, .45, 0.0, 1.3])
    slab('black', -4.4, 25.2, -3.6, 26.4, 0.0, .9); SOLIDS.append([-4.0, 25.8, .4, .6, 0.0, 1.0])
    slab('steel', -8.8, 25.6, -6.2, 26.6, 0.0, .9); SOLIDS.append([-7.5, 26.1, 1.3, .5, 0.0, 1.0])
    for k in range(10): cyl('black', -8.6 + k * .26, .72, 26.1, .05, .18, 8)
    rbox('leather', -4.0, .45, 22.0, .4, .1, 1.3, .04); box('black', -4.0, .2, 22.0, .1, .4, 1.0)
    downlights(-9.0, 18.0, -1.0, 27.0, 3.6, 2.4, 24)
    # ---- the spa: the pool (glass mosaic, travertine coping, lit from inside), a hot tub, the sauna, loungers
    x0, z0, x1, z1 = L.POOL; PF = L.POOL_FLOOR; d = PF['deep']; sh = PF['shallow']
    # the basin: mosaic walls to the bottom of the well, its floor in three runs (the well, the slope, the shallow end)
    for (a, b, c, e, hint) in ((x0, z0, x1, z0, (0, 0, 1)), (x0, z1, x1, z1, (0, 0, -1)), (x0, z0, x0, z1, (1, 0, 0)), (x1, z0, x1, z1, (-1, 0, 0))):
        vwall('mosaic', a, b, c, e, -d, -.04, hint[::2], .9)
    prof = [(x0, -d), (PF['well'], -d), (PF['slope'], -sh), (PF['steps'], -sh)]
    floor_grid('mosaic', x0, z0, PF['well'], z1, -d, True, 1.0)
    face('mosaic', [(PF['well'], -d, z0), (PF['slope'], -sh, z0), (PF['slope'], -sh, z1), (PF['well'], -d, z1)], hint=(0, 1, 0))
    floor_grid('mosaic', PF['slope'], z0, PF['steps'], z1, -sh, True, 1.0)
    # (the slope's sides: the walls go down the full depth, so nothing to close)
    # steps up out of the shallow end, its whole width (the game walks them: sonning.js)
    n = PF['n']; run = (x1 - PF['steps']) / n
    for k in range(n): slab('travertine', PF['steps'] + run * k, z0 + .02, x1 - .02, z1 - .02, -sh, -sh + sh / n * (k + 1))
    # lane lines in dark-blue tile along the floor, a T at each end; targets on the end walls
    def floor_y(x):
        for (xa, ya), (xb, yb) in zip(prof, prof[1:]):
            if xa <= x <= xb: return ya + (yb - ya) * (x - xa) / (xb - xa)
        return -sh
    for zl in (z0 + 2.0, (z0 + z1) / 2, z1 - 2.0):
        xs = [x0 + 1.6, PF['well'], PF['slope'], PF['steps'] - 1.4]
        for xa, xb in zip(xs, xs[1:]):
            face('lane', [(xa, floor_y(xa) + .012, zl - .14), (xb, floor_y(xb) + .012, zl - .14), (xb, floor_y(xb) + .012, zl + .14), (xa, floor_y(xa) + .012, zl + .14)], hint=(0, 1, 0))
        for xt in (x0 + 1.6, PF['steps'] - 1.4):
            face('lane', [(xt - .14, floor_y(xt) + .013, zl - .55), (xt + .14, floor_y(xt) + .013, zl - .55), (xt + .14, floor_y(xt) + .013, zl + .55), (xt - .14, floor_y(xt) + .013, zl + .55)], hint=(0, 1, 0))
        face('lane', [(x0 + .012, -d + .4, zl - .14), (x0 + .012, -d + .4, zl + .14), (x0 + .012, -.5, zl + .14), (x0 + .012, -.5, zl - .14)], hint=(1, 0, 0))
        face('lane', [(x0 + .013, -1.0, zl - .5), (x0 + .013, -1.0, zl + .5), (x0 + .013, -.72, zl + .5), (x0 + .013, -.72, zl - .5)], hint=(1, 0, 0))
    # underwater lamps: round, set in the long walls and the well's end, and the light they throw
    for k in range(7):
        x = x0 + 1.4 + k * (x1 - x0 - 2.8) / 6
        for z, s in ((z0 + .012, 1), (z1 - .012, -1)):
            face('poolglow', [(x - .16, -.91, z), (x + .16, -.91, z), (x + .16, -.59, z), (x - .16, -.59, z)], hint=(0, 0, s))
        light((x, -1.1, (z0 + z1) / 2), 220, .5, (.35, .82, 1))
    for z in (z0 + 2.0, z1 - 2.0): face('poolglow', [(x0 + .012, -1.6, z - .16), (x0 + .012, -1.6, z + .16), (x0 + .012, -1.28, z + .16), (x0 + .012, -1.28, z - .16)], hint=(1, 0, 0))
    light((x0 + 2.5, -2.4, (z0 + z1) / 2), 260, .6, (.35, .82, 1))
    floor_grid('water', x0, z0, x1, z1, PF['top'], True, 2.0)
    cove(*L.SPA, L.CEIL['spa'], 110)
    # the coping: travertine, a bullnose edge, and a slot drain in bronze round it
    for (a, b, c, e) in ((x0 - .45, z0 - .45, x1 + .45, z0), (x0 - .45, z1, x1 + .45, z1 + .45), (x0 - .45, z0, x0, z1), (x1, z0, x1 + .45, z1)):
        slab('travertine', a, b, c, e, -.04, .03, bottom=False)
    for (a, b, c, e) in ((x0 - .6, z0 - .62, x1 + .6, z0 - .56), (x0 - .6, z1 + .56, x1 + .6, z1 + .62), (x0 - .62, z0 - .6, x0 - .56, z1 + .6), (x1 + .56, z0 - .6, x1 + .62, z1 + .6)):
        slab('bronze', a, b, c, e, .0, .032, bottom=False)
    for k in range(4): light((x0 + 2 + k * 4.5, 3.5, (z0 + z1) / 2), 160, .6, (1, .9, .78))
    # ---- the springboard: a travertine stand and stair, chrome rails, a white board on its fulcrum out over the well
    B = L.BOARD; bx0, bz0, bx1, bz1 = B['stand']; sx0, sz0, sx1, sz1 = B['stair']; ns = B['steps']; bh = B['h']
    slab('travertine', bx0, bz0, bx1, bz1, 0.0, bh)
    for k in range(ns):
        za = sz1 - (sz1 - sz0) * (k + 1) / ns
        slab('travertine', sx0, za, sx1, sz1 - (sz1 - sz0) * k / ns, 0.0, bh * (k + 1) / ns)
    for x in (bx0 + .06, bx1 - .06):
        tube('steel', [(x, .9, sz1 + .05), (x, bh + .9, sz0), (x, bh + .9, bz0 + .2), (x, bh + .5, bz0 - .05)], .022, 8)
        for zz in (sz1 + .05, bz0 + .2): tube('steel', [(x, 0 if zz > sz0 else bh, zz), (x, (.9 if zz > sz0 else bh + .9), zz)], .022, 8)
    w2 = B['w'] / 2
    rbox('white', (B['x0'] + B['x1']) / 2, bh + .05, B['z'], B['x1'] - B['x0'], .07, B['w'], .02, 2)
    slab('charcoal', B['x0'] + .3, B['z'] - w2 + .04, B['x1'] - .1, B['z'] + w2 - .04, bh + .085, bh + .09)
    slab('steel', B['x0'] + 1.4, B['z'] - w2 - .05, B['x0'] + 1.7, B['z'] + w2 + .05, bh - .25, bh + .01)
    cyl('steel', B['x0'] + 1.55, bh - .1, B['z'], .08, .1, 12)
    lettering('1m', B['x0'] + .35, bh + .2, B['z'] - w2 - .01, .12, 'charcoal', facing=(0, -1))
    # plants: olives in planters at the pavilion's corners, a living wall behind the stand
    for (px, pz) in ((-34.0, 12.0), (-10.0, 12.0), (-10.0, 26.0), (-34.0, 21.0)):
        olive_pot(px, pz, 0.0, np.random.default_rng(int(abs(px * 7 - pz)))); SOLIDS.append([px, pz, .5, .5, 0.0, 2.5])
    for k in range(24):
        rr = np.random.default_rng(k + 40)
        leafy('leaf' if k % 2 else 'leaf2', -34.85, .3 + (k % 6) * .6, 14.0 + (k // 6) * 1.0, .45, rr, 3, .8, 5)
    tx, tz, tr = L.TUB['x'], L.TUB['z'], L.TUB['r']
    lathe('travertine', tx, 0, tz, [(0, 0), (tr + .2, 0), (tr + .2, .5), (tr, .55), (tr - .1, .5), (tr - .1, .1), (0, .1)], 28)
    lathe('water', tx, .42, tz, [(0, 0), (tr - .1, 0)], 28); lathe('poolglow', tx, .11, tz, [(0, 0), (.3, 0)], 12)
    light((tx, .3, tz), 40, .2, (.4, .85, 1))
    sx0, sz0, sx1, sz1 = L.SAUNA
    slab('cedar', sx0, sz0, sx1, sz1, 2.4, 2.5)
    for z in (sz0 + .05,):
        face('glass', [(sx0, 0, z), (sx1, 0, z), (sx1, 2.4, z), (sx0, 2.4, z)], hint=(0, 0, -1))
    vwall('cedar', sx1, sz0, sx1, sz1, 0, 2.4, (1, 0), .8)
    for k in range(2): slab('cedar', sx0 + .1, sz0 + 1.6 + k * .9, sx1 - .1, sz0 + 2.4 + k * .9, .45 + k * .45, .5 + k * .45)
    box('fire', sx1 - .6, .4, sz0 + .5, .5, .5, .5); light((sx1 - 1.0, 1.0, sz0 + 1.5), 40, .2, (1, .6, .3))
    SOLIDS.append([(sx0 + sx1) / 2, (sz0 + sz1) / 2, (sx1 - sx0) / 2, (sz1 - sz0) / 2, 0.0, 2.5])
    for k in range(6):
        x = -32.0 + k * 3.4
        rbox('white', x, .3, 12.4, .75, .12, 1.95, .05); box('oak', x, .12, 12.4, .7, .24, 1.9); rbox('white', x, .45, 11.7, .75, .35, .4, .05)
        SOLIDS.append([x, 12.4, .4, 1.0, 0.0, .6])
    for x in (-34.0, -10.0):
        for z in (12.0, 26.0): olive_pot(x, z, 0.0, rng)
    cove(-35.0, 11.0, -9.0, 27.0, L.CEIL['spa'], 160)
    # ---- upstairs: three bedrooms each side off a corridor, every one with its bed facing the garden
    heads = ['velvet', 'blush', 'greige', 'navy', 'velvet', 'blush']
    for k, (zc, zw, mz) in enumerate(((-22.5, (-27, -17), -1), (-14.0, (-17, -11), -1), (-8.5, (-11, -5), -1), (8.8, (5, 12), 1), (15.5, (12, 19), 1), (23.0, (19, 27), 1))):
        bed(4.92, zc, (-1, 0), FFy, heads[k])
        rug(2.6, zc, 3.6, 4.0, FFy)
        wz = (None, -16.68, -10.68, 11.68, 18.68, 19.32)[k]
        if wz is not None: wardrobe(-5.5, wz - .3, 1.5, wz + .3, FFy, FFy + 2.6, (0, 1 if wz < zc else -1))
        chair(-7.6, zc + 1.2, (1, 0), 'cream', FFy); table(-7.6, zc, .5, .5, FFy, .5, 'marble', 'brass')
        downlights(-9.0, zw[0], 5.0, zw[1], L.CEIL['ff'], 2.6, 18)
        # (v1.6.9) lived in: art over the bed, a bench at its foot, a second chair and a floor lamp by the window, an olive
        # in the corner, linen curtains framing the garden glass, and a lit cove round the ceiling
        art(4.97, FFy + 2.25, zc, 1.7, .85, k + 1, (-1, 0))
        rbox(heads[k], 2.32, FFy + .23, zc, .46, .42, 1.7, .05); box('brass', 2.32, FFy + .02, zc, .4, .04, 1.6)
        SOLIDS.append([2.32, round(zc, 2), .23, .85, FFy, FFy + .45])
        chair(-7.6, zc - 1.2, (1, 0), 'cream', FFy); SOLIDS.append([-7.6, round(zc, 2), .3, 1.5, FFy, FFy + .9])
        lx, lz = -8.35, zc + 2.0
        lathe('bronze', lx, FFy, lz, [(0, 0), (.16, 0), (.16, .03), (.015, .04), (.015, 1.55), (0, 1.55)], 12)
        lathe('linen', lx, FFy + 1.3, lz, [(.22, 0), (.15, .32), (0, .32)], 14); lathe('glow', lx, FFy + 1.32, lz, [(0, 0), (.18, 0)], 12)
        light((lx, FFy + 1.25, lz), 28, .1, (1, .84, .6))
        olive_pot(-8.3, zw[0] + .7 if k < 3 else zw[1] - .7, FFy, np.random.default_rng(31 + k))
        SOLIDS.append([-8.3, round(zw[0] + .7 if k < 3 else zw[1] - .7, 2), .5, .5, FFy, FFy + 2.5])
        cove(-9.0, zw[0], 5.0, zw[1], L.CEIL['ff'], 34)
        # (v1.7.0) a wall of upholstered panels behind the bed in a walnut frame, brass pendants either side of it, a
        # wool throw across the foot, and in the middle of the room a sitting area (the big rooms) or a desk (the others)
        span = min(5.6, zw[1] - zw[0] - 1.4)
        slab('walnut', 4.9, zc - span / 2 - .06, 4.99, zc + span / 2 + .06, FFy, FFy + 1.86)
        for j in range(5):
            pz = zc - span / 2 + span * (j + .5) / 5
            rbox(heads[k], 4.86, FFy + .93, pz, .08, 1.76, span / 5 - .04, .03)
        for sd in (-1, 1): pendant(4.55, zc + sd * 1.6, L.CEIL['ff'], L.CEIL['ff'] - FFy - 1.25, .13)
        rbox('wool' if k % 2 else 'greige', 2.95, FFy + .6, zc, .55, .03, 2.25, .02)
        big = zw[1] - zw[0] > 7.5
        if big:
            rug(-3.2, zc, 3.4, 3.0, FFy, 'greige')
            sofa(-4.4, zc, 2.4, .95, (1, 0), 'linen', FFy); SOLIDS.append([-4.4, round(zc, 2), .5, 1.2, FFy, FFy + .8])
            table(-2.6, zc, .9, .9, FFy, .38, 'nero', 'bronze'); SOLIDS.append([-2.6, round(zc, 2), .45, .45, FFy, FFy + .4])
            lathe('white', -2.6, FFy + .38, zc, [(0, 0), (.09, 0), (.12, .12), (.05, .26), (0, .27)], 12)
            for j in range(3): rbox('walnut', -2.75 + .06 * j, FFy + .4 + .03 * j, zc + .2, .3, .03, .22, .01)
        else:
            dz = zw[0] + .45 if k < 3 else zw[1] - .45                     # a desk against the room's end wall
            sd = 1 if k < 3 else -1
            slab('walnut', -4.0, dz - .35, -2.2, dz + .35, FFy + .72, FFy + .76)
            for xx in (-3.95, -2.25): box('brass', xx, FFy + .36, dz, .03, .72, .6)
            chair(-3.1, dz + sd * .7, (0, -sd), 'velvet', FFy); SOLIDS.append([-3.1, round(dz + sd * .3, 2), .9, .75, FFy, FFy + .8])
            lathe('brass', -3.8, FFy + .76, dz, [(0, 0), (.08, 0), (.02, .02), (.02, .4), (0, .4)], 10)
            lathe('glow', -3.8, FFy + 1.1, dz, [(.12, 0), (.08, .12), (0, .12)], 12); light((-3.8, FFy + 1.05, dz), 18, .08, (1, .84, .6))
            face('mirror', [(-4.0, FFy + 1.0, dz - sd * .34), (-2.2, FFy + 1.0, dz - sd * .34), (-2.2, FFy + 2.1, dz - sd * .34), (-4.0, FFy + 2.1, dz - sd * .34)], hint=(0, 0, sd))
    # the curtains: pleated linen, gathered at both ends of each tall garden window upstairs
    for z0, z1 in ((-26.6, -17.4), (-16.6, -11.4), (-10.6, -5.4), (5.4, 10.6)):
        for zc0, sgn in ((z0, 1), (z1, -1)):
            for j in range(5):
                zz = zc0 + sgn * (.06 + j * .11); xx = -8.72 + (.05 if j % 2 else 0)
                box('linen', xx, FFy + (L.CEIL['ff'] - L.FF) / 2 - .02, zz, .05, L.CEIL['ff'] - L.FF - .1, .13)
        slab('bronze', -8.8, z0 - .1, -8.74, z1 + .1, L.CEIL['ff'] - .1, L.CEIL['ff'] - .06)
    # the master suite's bath: a freestanding stone bath under the north window, a double vanity, a glass shower
    lathe('white', -1.0, FFy, -25.6, [(0, 0), (.7, 0), (.85, .55), (.8, .6), (.72, .2), (0, .2)], 24, 1.25, .55)
    SOLIDS.append([-1.0, -25.6, 1.05, .5, FFy, FFy + .6])
    slab('walnut', -5.0, -17.45, -1.0, -16.95, FFy, FFy + .85); slab('marble', -5.05, -17.5, -.95, -16.9, FFy + .85, FFy + .9)
    face('mirror', [(-5.0, FFy + 1.1, -17.0), (-1.0, FFy + 1.1, -17.0), (-1.0, FFy + 2.2, -17.0), (-5.0, FFy + 2.2, -17.0)], hint=(0, 0, -1))
    for x in (-4.0, -2.0): lathe('white', x, FFy + .9, -17.2, [(0, 0), (.2, 0), (.22, .1), (0, .1)], 12)
    for h in ((1, 0, 0), (-1, 0, 0)): face('glass', [(1.8, FFy, -27.0), (1.8, FFy, -24.6), (1.8, FFy + 2.2, -24.6), (1.8, FFy + 2.2, -27.0)], hint=h)
    floor_grid('marble', 1.8, -27.0, 5.0, -24.6, FFy + .01, True, .8)
    SOLIDS.append([3.4, -25.8, 1.6, 1.2, FFy, FFy + 2.2])
    # the corridors: a runner, art between the windows, downlights
    for z0, z1 in ((-27.0, -5.0), (5.0, 27.0)):
        rug(6.0, (z0 + z1) / 2, 1.0, (z1 - z0) - 1.0, FFy)
        downlights(5.0, z0, 7.0, z1, L.CEIL['ff'], 3.0, 16)


# ---------------------------------------------------------------------------------------------------------------------
# the garage under the lawn: ten bays, oak-slatted walls, lit strips over every bay, the lift up to the house
def garage():
    Gg = L.GARAGE; x0, z0, x1, z1, fy, cy = Gg['x0'], Gg['z0'], Gg['x1'], Gg['z1'], Gg['floor'], Gg['ceil']
    # (v1.7.0) a dark polished resin floor, each bay a lighter panel; a black ceiling lit by a hexagonal grid of LED
    # strips (the supercar garage's signature), a turntable ring of light set in the floor of the aisle
    floor_grid('resin', x0, z0, x1, z1, fy, True, 1.2)
    floor_grid('charcoal', x0, z0, x1, z1, cy, False, 1.2)
    a = .95; h3 = math.sqrt(3) * a
    for i in range(int((x1 - x0) / (1.5 * a)) + 2):
        for j in range(int((z1 - z0) / h3) + 2):
            cx, cz = x0 + 5.0 + i * 1.5 * a, z0 + .3 + j * h3 + (h3 / 2 if i % 2 else 0)
            for e in range(3):
                t0, t1 = pi / 3 * e, pi / 3 * (e + 1)
                pa = (cx + a * cos(t0), cz + a * sin(t0)); pb = (cx + a * cos(t1), cz + a * sin(t1))
                if not all(x0 + 5.0 <= p[0] <= x1 - .3 and z0 + .3 <= p[1] <= z1 - .3 for p in (pa, pb)): continue
                ex, ez = pb[0] - pa[0], pb[1] - pa[1]; n = math.hypot(ex, ez); wx, wz = -ez / n * .025, ex / n * .025
                face('lamp', [(pa[0] - wx, cy - .015, pa[1] - wz), (pb[0] - wx, cy - .015, pb[1] - wz), (pb[0] + wx, cy - .015, pb[1] + wz), (pa[0] + wx, cy - .015, pa[1] + wz)], hint=(0, -1, 0))
    tx, tz = 70.0, 40.0
    lathe('baypaint', tx, fy, tz, [(2.6, 0), (2.6, .003), (0, .003)], 48)
    lathe('cove', tx, fy, tz, [(2.72, 0), (2.72, .005), (2.6, .005)], 48)
    lathe('steel', tx, fy, tz, [(2.8, 0), (2.8, .004), (2.72, .004)], 48)
    d0, d1 = Gg['door']
    for (a, b, c, e, inward, mat) in ((x0, z0, d0, z0, (0, 1), 'slats'), (d1, z0, x1, z0, (0, 1), 'slats'), (x0, z1, x1, z1, (0, -1), 'slats'),
                                     (x0, z0, x0, z1, (1, 0), 'portland'), (x1, z0, x1, z1, (-1, 0), 'portland')):
        vwall(mat, a, b, c, e, fy, cy, inward, 1.0)
    vwall('portland', d0, z0, d1, z0, fy + 3.0, cy, (0, 1), 1.0)
    for (a, b) in ((d0, d0), (d1, d1)): slab('portland', a - .02, z0 - .01, a + .02, z0 + .01, fy, cy)
    # (v1.7.1) a showroom, not a car park: the cars stand angled on black display pads (sonning.js FLEET: the same
    # places), each outlined in a line of light and lit from above, the hero car on the turntable
    H = pi / 2
    SHOW = [(61.8, 46.3, -H - .55), (66.4, 46.3, -H - .55), (73.6, 46.3, -H + .55), (78.2, 46.3, -H + .55),
            (62.4, 33.4, H - .5), (77.6, 33.4, H + .5)]
    for (bx, bz, h) in SHOW:
        fx, fz, rx, rz = cos(h), sin(h), -sin(h), cos(h)
        def at(u, v, y): return (bx + fx * u + rx * v, y, bz + fz * u + rz * v)
        hl, hw = 2.9, 1.5
        face('nero', [at(-hl, -hw, fy + .004), at(-hl, hw, fy + .004), at(hl, hw, fy + .004), at(hl, -hw, fy + .004)], hint=(0, 1, 0))
        for (u0, v0, u1, v1) in ((-hl, -hw, hl, -hw), (hl, -hw, hl, hw), (hl, hw, -hl, hw), (-hl, hw, -hl, -hw)):
            du, dv = u1 - u0, v1 - v0; n = math.hypot(du, dv); ou, ov = -dv / n * .035, du / n * .035
            face('cove', [at(u0 - ou, v0 - ov, fy + .006), at(u0 + ou, v0 + ov, fy + .006), at(u1 + ou, v1 + ov, fy + .006), at(u1 - ou, v1 - ov, fy + .006)], hint=(0, 1, 0))
        light((bx, cy - .3, bz), 90, .6, (1, .96, .9), 'AREA', None)
    # the back wall: tall light fins between the cars, and the name lit behind them
    for x in (59.2, 64.1, 75.9, 80.8):
        box('lamp', x, (fy + cy) / 2, z1 - .06, .06, cy - fy - .3, .04)
    for x in (55.0, 85.0):
        box('lamp', x, (fy + cy) / 2, z1 - .06, .06, cy - fy - .3, .04)
    for x in np.arange(x0 + 2, x1 - 1, 4.0): light((x, cy - .3, 39.5), 50, .3)
    # wall washers along the slats
    for x in np.arange(x0 + 1.5, x1, 3.4):
        for z, s in ((z0 + .05, 1), (z1 - .05, -1)): box('lamp', x, cy - .08, z + s * .03, 1.4, .03, .04)
    # the lift lobby: a glass box, marble inside, bronze lift doors and a lit call button
    lx, lz = L.LIFT_G['x'], L.LIFT_G['z']
    floor_grid('marble', x0, lz - 2.6, x0 + 4.6, lz + 2.6, fy + .01, True, .9)
    for (a, b, c, e) in ((x0, lz - 2.6, x0 + 4.6, lz - 2.6), (x0, lz + 2.6, x0 + 4.6, lz + 2.6)):
        for h in ((0, 0, 1), (0, 0, -1)): face('glass', [(a, fy, b), (c, fy, e), (c, cy, e), (a, cy, b)], hint=h)
    for z in (lz - 2.6, lz + 2.6): slab('bronze', x0, z - .03, x0 + 4.6, z + .03, cy - .06, cy)
    face('glass', [(x0 + 4.6, fy, lz - 2.6), (x0 + 4.6, fy, lz - .9), (x0 + 4.6, cy, lz - .9), (x0 + 4.6, cy, lz - 2.6)], hint=(1, 0, 0))
    face('glass', [(x0 + 4.6, fy, lz + .9), (x0 + 4.6, fy, lz + 2.6), (x0 + 4.6, cy, lz + 2.6), (x0 + 4.6, cy, lz + .9)], hint=(1, 0, 0))
    slab('bronze', x0 + .02, lz - 1.1, x0 + .1, lz + 1.1, fy, fy + 2.4)
    box('lamp', x0 + .12, fy + 1.2, lz + 1.4, .02, .08, .06)
    light((x0 + 2.3, cy - .3, lz), 60, .3)
    lettering('SONNING HOUSE', 70.0, fy + 2.4, z1 - .03, .3, 'sign', facing=(0, -1))
    # (v1.6.9) the display wall for the three wheels (estateProps.js stands them at x 86.45): an oak-slatted panel, lit from a
    # cove along its top and a spot on each wheel
    vwall('slats', x1 - .04, 36.2, x1 - .04, 43.8, fy, fy + 2.8, (-1, 0), 1.0); slab('charcoal', x1 - .08, 36.1, x1 - .02, 36.2, fy, fy + 2.8); slab('charcoal', x1 - .08, 43.8, x1 - .02, 43.9, fy, fy + 2.8)
    slab('bronze', x1 - .12, 36.1, x1 - .02, 43.9, fy + 2.8, fy + 2.88); box('cove', x1 - .1, fy + 2.76, 40.0, .02, .02, 7.4)
    for z in (37.6, 40.0, 42.4):
        cyl('lamp', x1 - 1.4, cy - .02, z, .07, .02, 10); light((x1 - 1.4, cy - .1, z), 40, .06, (1, .92, .8))
    light((x1 - .3, fy + 2.6, 40.0), 35, .3, (1, .82, .6), 'AREA', None)
    # a lounge by the lift: a media wall on the north slats, a leather sofa facing it, a low table, a rug, a lamp
    slab('nero', 53.6, z0 + .02, 58.6, z0 + .08, fy, fy + 2.7)
    face('screen', [(54.7, fy + 1.0, z0 + .09), (57.5, fy + 1.0, z0 + .09), (57.5, fy + 2.6, z0 + .09), (54.7, fy + 2.6, z0 + .09)], hint=(0, 0, 1))
    box('cove', 56.1, fy + .02, z0 + .12, 5.0, .02, .04)
    rug(56.1, 32.4, 4.0, 3.6, fy + .01)
    sofa(56.1, 33.5, 2.9, 1.0, (0, -1), 'leather', fy)
    table(56.1, 31.6, 1.2, .7, fy, .4, 'nero', 'bronze')
    for x in (54.2, 58.0):
        lathe('bronze', x, fy, 34.1, [(0, 0), (.14, 0), (.015, .05), (.015, 1.5), (0, 1.5)], 10)
        lathe('glow', x, fy + 1.35, 34.1, [(.2, 0), (.14, .28), (0, .28)], 12); light((x, fy + 1.3, 34.1), 25, .1, (1, .84, .6))
    # the workshop corner: red tool chests, a pegboard of tools, a tyre rack
    for k, x in enumerate((54.0, 56.3)):
        slab('redpaint', x - 1.0, 50.1, x + 1.0, 50.9, fy + .1, fy + 1.0)
        slab('steel', x - 1.02, 50.08, x + 1.02, 50.92, fy + 1.0, fy + 1.04)
        for j in range(5): slab('steel', x - .9, 50.06, x + .9, 50.1, fy + .25 + j * .17, fy + .27 + j * .17)
        for sx in (-1, 1): cyl('rubber', x + sx * .85, fy + .0, 50.5, .05, .1, 8)
    slab('charcoal', 53.04, 45.0, 53.08, 49.6, fy + 1.2, fy + 2.6)
    trng = np.random.default_rng(5)
    for z in np.arange(45.3, 49.4, .32):
        h = .25 + trng.random() * .35; box('steel' if trng.random() < .6 else 'redpaint', 53.12, fy + 2.2 - h / 2, z, .04, h, .05)
    for z in (45.6, 46.5, 47.4, 48.3):
        lathe('rubber', 54.0, fy + .02, z, [(0, 0), (.33, 0), (.34, .02), (.34, .22), (.33, .24), (.2, .24), (.2, .02), (0, .02)], 18)
    # the door at the foot of the ramp: one bronze panel the game lifts up into the ceiling
    GROUP[0] = 'garage_door'; PIVOT['garage_door'] = ((d0 + d1) / 2, fy, z0)
    slab('bronze', d0 + .05, z0 - .08, d1 - .05, z0 + .02, fy + .02, fy + 3.0)
    for k in range(1, 6): slab('charcoal', d0 + .05, z0 - .1, d1 - .05, z0 - .08, fy + k * .5 - .02, fy + k * .5 + .02)
    GROUP[0] = 'main'
    light(((d0 + d1) / 2, fy + 2.0, z0 + 3), 40, .3)


# ---------------------------------------------------------------------------------------------------------------------
def build_objects():
    objs = []; groups = {}
    for (g, mat), b in BATCH.items():
        mesh = bpy.data.meshes.new(g + '_' + mat); mesh.from_pydata(b['v'], [], b['f'])
        uvl = mesh.uv_layers.new(name='UVMap'); uvl.data.foreach_set('uv', np.array(b['uv'], np.float32).reshape(-1))
        mesh.materials.append(material(mat)); mesh.update()
        o = bpy.data.objects.new(mesh.name, mesh); bpy.context.collection.objects.link(o); o['sonning_group'] = g
        groups.setdefault(g, []).append(o)
    BATCH.clear()
    for t in [o for o in bpy.data.objects if o.type == 'FONT']:
        bpy.ops.object.select_all(action='DESELECT'); t.select_set(True); bpy.context.view_layer.objects.active = t
        bpy.ops.object.convert(target='MESH'); t = bpy.context.view_layer.objects.active
        if not t.data.uv_layers: t.data.uv_layers.new(name='UVMap')
        groups.setdefault(t.get('sonning_group', 'main'), []).append(t)
    for g, lst in groups.items():
        if g == 'main':
            bymat = {}
            for o in lst: bymat.setdefault(o.data.materials[0].name, []).append(o)
            for mat, os_ in bymat.items(): objs.append(join(os_, 'sonning_' + mat))
        else:
            o = join(lst, g); px, py, pz = PIVOT[g]; piv = Vector((px, -pz, py))
            o.data.transform(Matrix.Translation(-piv)); o.location = piv
            objs.append(o)
    for o in objs: tidy(o)
    return objs


def join(lst, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in lst: o.select_set(True)
    bpy.context.view_layer.objects.active = lst[0]
    if len(lst) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    return o


FOLIAGE = {'leaf', 'leaf2', 'leaf3', 'olivel', 'yew', 'box', 'lavender', 'rose', 'blossom', 'hydrangea'}


def tidy(o):
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bm.to_mesh(o.data); bm.free()
    me = o.data
    # (v1.6.9) foliage smooth all over (its clumps are coarse balls: soft, not cut like gems); the rest by angle
    ang = math.radians(89 if any(m and m.name.split('.')[0] in FOLIAGE for m in me.materials) else 38)
    try:
        me.shade_smooth(); me.set_sharp_from_angle(angle=ang)
    except AttributeError:                                   # (Blender before 4.1: auto smooth)
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.use_auto_smooth = True; me.auto_smooth_angle = ang
    me.update()


def bake(objs, kind, sky=(.55, .62, .75), sky_k=.5, skip=()):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 1; sc.cycles.transmission_bounces = 2
    world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
    bg = world.node_tree.nodes.get('Background')
    if kind == 'ao':
        bg.inputs['Color'].default_value = (1, 1, 1, 1); bg.inputs['Strength'].default_value = 1
        world.light_settings.distance = 3.0
    else:
        bg.inputs['Color'].default_value = (*sky, 1); bg.inputs['Strength'].default_value = sky_k
        for k, loc, power, size, col, size_y in LIGHTS:
            ld = bpy.data.lights.new('L', k); ld.energy = power; ld.color = col
            if k == 'AREA': ld.shape = 'RECTANGLE'; ld.size = size; ld.size_y = size_y or size
            else: ld.shadow_soft_size = size
            lo = bpy.data.objects.new('L', ld); sc.collection.objects.link(lo)
            lo.location = (loc[0], -loc[2], loc[1])
            if k == 'AREA': lo.rotation_euler = (pi, 0, 0)       # facing down
    for o in objs:
        a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        o.data.color_attributes.active_color = a
        try: o.data.attributes.active_color = a
        except Exception: pass
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    t = time.time()
    if kind == 'ao': bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    else: bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    print('bake', kind, len(objs), 'objects', sum(len(o.data.vertices) for o in objs), 'vertices', round(time.time() - t, 1), 's', flush=True)
    for o in list(sc.objects):
        if o.type == 'LIGHT': bpy.data.objects.remove(o)
    LIGHTS.clear()
    allc = []
    for o in objs:
        me = o.data; n = len(me.vertices)
        c = np.zeros(n * 4, np.float32); me.color_attributes['Col'].data.foreach_get('color', c); c = c.reshape(n, 4)[:, :3]
        e = np.zeros(len(me.edges) * 2, np.int64); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2)
        lum = c @ np.array([.3, .59, .11])
        for it in range(6):                                  # buried points come out black: give them their neighbours' light
            nb = np.zeros_like(c); cnt = np.zeros(n); nbl = np.zeros(n)
            np.add.at(nb, e[:, 0], c[e[:, 1]]); np.add.at(nb, e[:, 1], c[e[:, 0]])
            np.add.at(cnt, e[:, 0], 1); np.add.at(cnt, e[:, 1], 1)
            np.maximum.at(nbl, e[:, 0], lum[e[:, 1]]); np.maximum.at(nbl, e[:, 1], lum[e[:, 0]])
            avg = nb / np.maximum(cnt, 1)[:, None]
            bad = (lum < .12 * nbl) & (cnt > 0)
            if not bad.any(): break
            c[bad] = avg[bad]; lum = c @ np.array([.3, .59, .11])
        if kind != 'ao' and len(e):
            nb = np.zeros_like(c); cnt = np.zeros(n)
            np.add.at(nb, e[:, 0], c[e[:, 1]]); np.add.at(nb, e[:, 1], c[e[:, 0]]); np.add.at(cnt, e[:, 0], 1); np.add.at(cnt, e[:, 1], 1)
            c = np.where(cnt[:, None] > 0, c * .6 + .4 * nb / np.maximum(cnt, 1)[:, None], c)
        allc.append(c)
    scale = 1.0
    if kind != 'ao':
        lum = np.concatenate([c @ np.array([.3, .59, .11]) for o, c in zip(objs, allc) if o.data.materials[0].name.split('.')[0] not in skip] or [c @ np.array([.3, .59, .11]) for c in allc])
        scale = float(np.percentile(lum, 96.0)) or 1.0
    for o, c in zip(objs, allc):
        if kind != 'ao': c = c / scale; c = c * 1.3 / (1 + .3 * c)               # (a soft shoulder: lamps' hot spots roll off, not clip)
        c = np.clip(c, 0, 1)
        if kind == 'ao': c = .3 + .7 * c
        rgba = np.concatenate([c, np.ones((len(c), 1), np.float32)], 1).reshape(-1)
        o.data.color_attributes['Col'].data.foreach_set('color', rgba.astype(np.float32))
    return scale


def pack(raw, out):
    """Meshopt-compress (gltfpack: float positions, 12-bit colour, names kept)."""
    cmd = os.getenv('GLTFPACK') or 'gltfpack'
    for c in ([cmd], ['npx', '--yes', 'gltfpack']):
        try:
            subprocess.run(c + ['-i', str(raw), '-o', str(out), '-cc', '-kn', '-km', '-vc', '12', '-vpf'], check=True, timeout=600)
            raw.unlink(); return
        except Exception as e: print('gltfpack', c[0], 'failed:', e)
    shutil.move(raw, out)


def export(name, objs, compress=False):
    src = ROOT / 'art/sonning'; src.mkdir(parents=True, exist_ok=True)
    if os.getenv('SONNING_BLEND'):
        bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=str(src / (name + '.blend')), compress=True, copy=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    raw = OUT / (name + ('.raw.glb' if compress else '.glb'))
    kw = dict(filepath=str(raw), export_format='GLB', export_yup=True, use_selection=True, export_animations=False,
              export_image_format='AUTO', export_materials='EXPORT', export_normals=True, export_texcoords=True)
    try: bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    except TypeError: bpy.ops.export_scene.gltf(**kw, export_colors=True)
    if os.getenv('SONNING_RAWDIR'):                         # (an uncompressed copy, for preview.py)
        shutil.copyfile(raw, Path(os.getenv('SONNING_RAWDIR')) / (name + '.glb'))
    if compress: pack(raw, OUT / (name + '.glb'))
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    for c in (bpy.data.meshes, bpy.data.lights, bpy.data.curves):
        for d in list(c): c.remove(d)
    print('wrote', name, flush=True)


def audit_hung(walls, ydrop=0.0):
    """(v1.7.0) Everything hung on a wall must have wall behind all of it: not a doorway, not glass, not thin air."""
    bad = []
    for what, x, y, z, w, h, (ox, oz) in HUNG:
        if (ox, oz) == (0, 0) or w < .3: continue
        along_x = abs(oz) > .5                      # facing +-z: the wall runs along x
        a0, a1 = ((x - w / 2, x + w / 2) if along_x else (z - w / 2, z + w / 2))
        plane = z if along_x else x
        cover = []
        for wx0, wz0, wx1, wz1, y0, y1, kind in walls:
            if kind in ('glass', 'rail', 'pool'): continue
            if along_x and abs(wz0 - wz1) < 1e-6 and abs(wz0 - plane) < .45:
                lo, hi = sorted((wx0, wx1))
            elif not along_x and abs(wx0 - wx1) < 1e-6 and abs(wx0 - plane) < .45:
                lo, hi = sorted((wz0, wz1))
            else: continue
            if y0 - .05 <= y - h / 2 and y + h / 2 <= y1 + .05: cover.append((lo, hi))
        cur = a0
        for lo, hi in sorted(cover):
            if lo <= cur + .02: cur = max(cur, hi)
        if cur < a1 - .02: bad.append((what, round(x, 2), round(y, 2), round(z, 2), round(w, 2), (ox, oz), round(cur, 2)))
    for b in bad: print('HUNG OVER AN OPENING', b, flush=True)
    for d in L.DOORS:                                # and nothing solid standing in a doorway (or just in front of it)
        dx0, dz0, dx1, dz1, dy0 = d
        for sx, sz, hx, hz, sy0, sy1 in SOLIDS:
            if sy1 < dy0 + .05 or sy0 > dy0 + 2.0: continue
            if (sx - hx, sz - hz, sx + hx, sz + hz) == tuple(L.SAUNA): continue      # (the sauna's own glass door)
            if sx + hx > dx0 and sx - hx < dx1 and sz + hz > dz0 and sz - hz < dz1:
                print('IN A DOORWAY', d, (sx, sz, hx, hz), flush=True); bad.append(('door', d))
    return bad


light_scales = {}
if ONLY in ('', 'grounds'):
    CARD['on'] = True; grounds(); CARD['on'] = False; objs = build_objects(); bake(objs, 'ao'); export('grounds', objs, compress=True)
if ONLY in ('', 'house'):
    shell(); objs = build_objects(); bake(objs, 'ao'); export('house', objs, compress=True)
if ONLY in ('', 'interior'):
    interior_shell(); rooms(); audit_hung(L.W); objs = build_objects(); light_scales['interior'] = bake(objs, 'light'); export('interior', objs, compress=True)
if ONLY in ('', 'garage'):
    garage(); objs = build_objects(); light_scales['garage'] = bake(objs, 'light', (.02, .02, .025), .2, ('charcoal', 'lamp', 'cove', 'sign', 'glow', 'screen')); export('garage', objs, compress=True)
est = L.estate(); est['bollards'] = BOLLARDS or None; est['cards'] = CARDS or None
est['built'] = dict(blender=bpy.app.version_string, samples=SAMPLES, light=light_scales)
prev = OUT / 'estate.json'
if prev.exists() and ONLY:                                  # (one model rebuilt: keep the furniture and bollards the others listed)
    old = json.loads(prev.read_text())
    if not BOLLARDS: est['bollards'] = old.get('bollards')
    if not CARDS: est['cards'] = old.get('cards')
    if ONLY not in ('interior',): est['house']['solids'] = old['house'].get('solids', est['house']['solids'])
(OUT / 'estate.json').write_text(json.dumps(est, separators=(',', ':')) + '\n')
print('done')
