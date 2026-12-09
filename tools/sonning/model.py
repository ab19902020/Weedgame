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
OUT = Path(os.getenv('SONNING_OUT') or ROOT / 'www/assets/sonning'); OUT.mkdir(parents=True, exist_ok=True)   # (SONNING_OUT: a trial build kept out of the game's assets)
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


def tube(mat, pts, r, n=6, twist=0.0):
    """A round bar along a 3D polyline (handrails, branches, frames). twist: its sides turned round it by that angle."""
    P = [V3(p) for p in pts]
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]; d = b - a; L = np.linalg.norm(d)
        if L < 1e-6: continue
        d /= L; u = np.cross(d, [0, 1, 0]) if abs(d[1]) < .95 else np.cross(d, [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(d, u)
        ra, rb = (r if np.isscalar(r) else r[i]), (r if np.isscalar(r) else r[i + 1])
        for k in range(n):
            t0, t1 = 2 * pi * k / n + twist, 2 * pi * (k + 1) / n + twist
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


def facade(x0, z0, x1, z1, out, y0, y1, openings=(), outer='render', inner='plaster', fins=2.2, corner=(False, False), abut=(False, False)):
    """openings: (a0, a1, b0, b1, kind) along the run from (x0, z0), and in height; kind 'glass', 'door', 'win'.
    (v1.7.7) corner: at that end of the run an opening meets the next run's at a corner (its head, sill and frames stop
    short of the other's); abut: that end stands against another wall's face (no reveal there: the wall's face is it)."""
    FAC.append(dict(p0=(x0, z0), p1=(x1, z1), out=out, y0=y0, y1=y1, op=list(openings), outer=outer, inner=inner, fins=fins, corner=corner, abut=abut))


def plan_facades():
    FAC.clear()
    # north wing
    facade(-9, -27, -9, -5, (-1, 0), 0, FF_TOP, [(0, 22, 0, GF_TOP, 'glass'), (.4, 9.6, FF0, 7.0, 'glass'), (10.4, 15.6, FF0, 7.0, 'glass'), (16.4, 21.6, FF0, 7.0, 'glass')], 'portland')
    facade(7, -27, 7, -5, (1, 0), 0, FF_TOP, [(a, a + 1.2, .6, 3.2, 'win') for a in (2.0, 5.4, 8.8, 12.2, 15.6)] + [(a, a + 1.6, 4.7, 6.9, 'win') for a in (3.0, 9.0, 15.0)], 'portland')
    facade(-9, -27, 7, -27, (0, -1), 0, FF_TOP, [(3, 13, .9, 3.3, 'win'), (4, 12, 4.6, 7.0, 'win')])
    facade(-9, -5, -6, -5, (0, 1), 0, FF_TOP)
    # south wing
    # ((v1.7.12) open where the spa's against it, z 11 to 27: interior_shell glazes it, with its doors. It was stone through
    # and through there, across both doorways, and the spa's glass stood in the stone's face, flickering)
    facade(-9, 5, -9, 27, (-1, 0), 0, FF_TOP, [(0, 6, 0, GF_TOP, 'glass'), (6, 22, 0, GF_TOP, 'open'), (.4, 5.6, FF0, 7.0, 'glass'), (7.3, 13.7, 5.5, 7.0, 'win'), (14.3, 21.6, 5.5, 7.0, 'win')], 'portland')
    facade(7, 5, 7, 27, (1, 0), 0, FF_TOP, [(1.5, 2.7, .6, 3.2, 'win'), (4.9, 6.1, .6, 3.2, 'win')] + [(a, a + 1.6, 4.7, 6.9, 'win') for a in (3.0, 9.0, 15.0)], 'portland')
    facade(-9, 27, 7, 27, (0, 1), 0, FF_TOP, [(1, 7, .6, 3.2, 'win'), (3, 13, 4.6, 7.0, 'win')])
    facade(-9, 5, -6, 5, (0, -1), 0, FF_TOP)
    # the hall: glass to both sides, the front door and the garden door in it
    facade(7, -5, 7, 5, (1, 0), 0, 8.4, [(0, 3.8, 0, 8.25, 'glass'), (3.8, 6.2, 0, 3.6, 'door'), (3.8, 6.2, 3.75, 8.25, 'glass'), (6.2, 10, 0, 8.25, 'glass')], 'portland', fins=1.25)
    facade(-6, -5, -6, 5, (-1, 0), 0, 8.4, [(0, 3.8, 0, 8.25, 'glass'), (3.8, 6.2, 0, 3.6, 'glass'), (3.8, 6.2, 3.75, 8.25, 'glass'), (6.2, 10, 0, 8.25, 'glass')], 'portland', fins=1.25)
    facade(-6, -5, 7, -5, (0, -1), FF_TOP + .35, 8.4)
    facade(-6, 5, 7, 5, (0, 1), FF_TOP + .35, 8.4)
    # the spa: glass on three sides
    facade(-35, 11, -35, 27, (-1, 0), 0, 4.9, [(0, 16, 0, 4.75, 'glass')], 'portland', fins=1.6, corner=(True, True))
    facade(-35, 11, -9, 11, (0, -1), 0, 4.9, [(0, 26, 0, 4.75, 'glass')], 'portland', fins=1.6, abut=(False, True))
    facade(-35, 27, -9, 27, (0, 1), 0, 4.9, [(0, 26, 0, 4.75, 'glass')], 'portland', fins=1.6, abut=(False, True))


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
    OPS = F['op']; framed = [o for o in OPS if o[4] not in ('door', 'open')]
    def covered(a, b0, b1, side, strict):
        # (v1.7.7) a frame another opening already has there (openings side by side: the one frame between them)
        for o in framed:
            if (o[1] if side == 0 else o[0]) == a and o[2] <= b0 + 1e-6 and o[3] >= b1 - 1e-6 and (not strict or o[2] < b0 - 1e-6 or o[3] > b1 + 1e-6): return True
        return False
    for a0, a1, b0, b1, kind in OPS:
        e0, e1 = a0 <= 1e-6, a1 >= Lr - 1e-6
        # reveals: the opening's four sides through the wall (none at an end that stands against another wall)
        for (pa, pb, ya, yb, hint), ab in (((a0, a0, b0, b1, (ux, 0, uz)), F['abut'][0] and e0), ((a1, a1, b0, b1, (-ux, 0, -uz)), F['abut'][1] and e1)):
            if not ab: face(F['outer'], [P(pa, ya, 0), P(pa, yb, 0), P(pb, yb, T), P(pb, ya, T)], hint=hint)
        s0, s1 = (T if F['corner'][0] and e0 else 0), (T if F['corner'][1] and e1 else 0)     # (at a corner: short of the other's)
        face(F['outer'], [P(a0 + s0, b1, 0), P(a1 - s1, b1, 0), P(a1 - s1, b1, T), P(a0 + s0, b1, T)], hint=(0, -1, 0))
        if b0 > .05: face('portland', [P(a0 + s0, b0, -.04), P(a1 - s1, b0, -.04), P(a1 - s1, b0, T), P(a0 + s0, b0, T)], hint=(0, 1, 0))
        d = .12                                                              # the glass line, in from the face
        if kind == 'open': continue                                          # ((v1.7.12) glazed by the rooms: interior_shell)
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
        for a, sd in ((a0, 0), (a1, 1)):
            if covered(a, b0, b1, sd, sd == 1): continue
            x, y, z = P(a, (b0 + b1) / 2, d); box('bronze', x, y, z, fw if abs(ux) > .5 else .1, b1 - b0, .1 if abs(ux) > .5 else fw)
        f0, f1 = (d + fw if s0 else 0), (d + fw if s1 else 0); ha, hb = a0 + f0, a1 - f1
        for b in (b0, b1): x, y, z = P((ha + hb) / 2, b, d); box('bronze', x, y, z, (hb - ha) if abs(ux) > .5 else .1, fw, .1 if abs(ux) > .5 else (hb - ha))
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


def roof(x0, z0, x1, z1, y0, y1, over, soffit='oak', mat='zinc', gap=None):
    """A flat roof slab with deep overhangs: a zinc top, a slim fascia, an oak soffit. (v1.7.7) gap: (z, xa, xb), no
    fascia along the side at z between xa and xb (the hall's taller walls stand there: it was flush with their faces)."""
    ox0, oz0, ox1, oz1 = over
    X0, Z0, X1, Z1 = x0 - ox0, z0 - oz0, x1 + ox1, z1 + oz1
    floor_grid(mat, X0, Z0, X1, Z1, y1, True, 2.0)
    for (a, b, c, d, hint) in ((X0, Z0, X1, Z0, (0, 0, -1)), (X1, Z0, X1, Z1, (1, 0, 0)), (X1, Z1, X0, Z1, (0, 0, 1)), (X0, Z1, X0, Z0, (-1, 0, 0))):
        if gap and b == d == gap[0]:
            lo, hi = min(a, c), max(a, c)
            for (p, q) in ((lo, gap[1]), (gap[2], hi)):
                if q - p > .01: face('zinc', [(p, y0, b), (q, y0, b), (q, y1 + .04, b), (p, y1 + .04, b)], hint=hint)
            continue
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
        o_ = V3((-sin(a), 0, cos(a))) * (.006 * (k - n / 2))   # ((v1.7.7) each blade a little off the last, across its plane)
        pts = [V3((x, y, z)) + o_ + d * lean * hgt * f * f + V3((0, hgt * (f - .25 * f * f * lean), 0)) for f in (0, .4, .75, 1)]
        for (p0, p1), w0, w1 in zip(zip(pts, pts[1:]), (1, .8, .5), (.8, .5, 0)):
            face(mat, [p0 - side * w0, p0 + side * w0, p1 + side * max(w1, .05), p1 - side * max(w1, .05)], hint=tuple(d + V3((0, .3, 0))))


def lavender_clump(x, y, z, rng, r):
    """(v1.7.0) Lavender: a low grey-green mound of blades, a haze of thin stems over it each tipped with a purple spike."""
    tuft(x, y, z, rng, r * 1.4, 9, 'olivel')
    for k in range(11):
        a = rng.random() * 2 * pi; d = r * .8 * rng.random() ** .5; hgt = r * (2.2 + .8 * rng.random())
        bx, bz = x + d * .3 * cos(a), z + d * .3 * sin(a); tx, tz = x + d * cos(a), z + d * sin(a)
        tube('olivel', [(bx, y, bz), (tx, y + hgt * .8, tz)], [.004, .003], 3, twist=k * .37)   # ((v1.7.7) two stems alike weren't one)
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
    # ((v1.7.7) round the outline of the whole house, 6 cm proud: a slab round each block's rectangle met the next one's
    # in the same plane where they lined up, and flickered)
    hx0, hz0, hx1, hz1 = L.HALL; sx0_, sz0_, sx1_, sz1_ = L.SPA
    outline = [(-9, -27), (7, -27), (7, 27), (sx0_, 27), (sx0_, sz0_), (-9, sz0_), (-9, hz1), (hx0, hz1), (hx0, hz0), (-9, hz0)]
    ar_ = sum(outline[k][0] * outline[k - 1][1] - outline[k - 1][0] * outline[k][1] for k in range(len(outline)))
    def nrm_(p, q):
        dx, dz = q[0] - p[0], q[1] - p[1]; Lg = math.hypot(dx, dz); return (dz / Lg, -dx / Lg) if ar_ < 0 else (-dz / Lg, dx / Lg)
    N_ = [nrm_(outline[k], outline[(k + 1) % len(outline)]) for k in range(len(outline))]
    O_ = []
    for k, p in enumerate(outline):
        n1, n2 = N_[k - 1], N_[k]; dn = 1 + n1[0] * n2[0] + n1[1] * n2[1]
        O_.append((p[0] + .06 * (n1[0] + n2[0]) / dn, p[1] + .06 * (n1[1] + n2[1]) / dn))
    for k in range(len(O_)):
        (xa, za), (xb, zb), n = O_[k], O_[(k + 1) % len(O_)], N_[k]
        face('portland', [(xa, -.3, za), (xb, -.3, zb), (xb, L.FL, zb), (xa, L.FL, za)], hint=(n[0], 0, n[1]))
    # the floor slab's edge between the storeys round each wing: 8 cm proud of the walls, not across the hall ((v1.7.7)
    # on the wings' sides to the hall it was flush with their render and the hall's corners)
    def band(xa, za, xb, zb, n): face('portland', [(xa, GF_TOP, za), (xb, GF_TOP, zb), (xb, FF0, zb), (xa, FF0, za)], hint=(n[0], 0, n[1]))
    for (x0, z0, x1, z1), sg in ((L.NWING, 1), (L.SWING, -1)):
        zi, zf = (z1, z0) if sg > 0 else (z0, z1)             # the side to the hall, the far side
        band(x0 - .08, zf - sg * .08, x1 + .08, zf - sg * .08, (0, -sg))
        band(x1 + .08, zf - sg * .08, x1 + .08, zi, (1, 0)); band(x1, zi, x1 + .08, zi, (0, sg))
        band(x0 - .08, zi + sg * .08, hx0, zi + sg * .08, (0, sg)); band(hx0, zi, hx0, zi + sg * .08, (1, 0))
        band(x0 - .08, zf - sg * .08, x0 - .08, zi + sg * .08, (-1, 0))
    roof(-9, -27, 7, -5, FF_TOP, FF_TOP + .38, (1.4, .8, .7, 0), gap=(-5, L.HALL[0], L.HALL[2]))
    roof(-9, 5, 7, 27, FF_TOP, FF_TOP + .38, (1.4, 0, .7, .8), gap=(5, L.HALL[0], L.HALL[2]))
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


def cove(x0, z0, x1, z1, y, power=60, inset=.09):
    """A lit cove round a ceiling: a slim strip just below it and the light it throws up. (v1.7.7) Clear of the walls'
    faces (a partition is 8 cm either side of its line; on the line the strip was buried in it, or flush with the glass
    and flickering), and the side strips stop where the end strips start (at the corners they overlapped, coplanar)."""
    a0, b0, a1, b1 = x0 + inset, z0 + inset, x1 - inset, z1 - inset
    for (a, b, c, d) in ((a0, b0, a1, b0 + .06), (a0, b1 - .06, a1, b1), (a0, b0 + .06, a0 + .06, b1 - .06), (a1 - .06, b0 + .06, a1, b1 - .06)):
        slab('cove', a, b, c, d, y - .14, y - .1)
    for (x, z, w, d) in (((x0 + x1) / 2, z0 + .2, x1 - x0, .1), ((x0 + x1) / 2, z1 - .2, x1 - x0, .1), (x0 + .2, (z0 + z1) / 2, .1, z1 - z0), (x1 - .2, (z0 + z1) / 2, .1, z1 - z0)):
        light((x, y - .2, z), power * max(w, d) / 6, .05, (1, .82, .6), 'AREA', None)


def rug(x, z, w, d, y=0.0, mat='wool'):
    rbox(mat, x, y + .012, z, w, .024, d, .1, 2)


def sofa(x, z, w, d, face_dir, mat='linen', y=0.0, arms=True):
    """A deep, low sofa: plinth, seat cushions, back cushions, arms; it faces face_dir (a plan direction)."""
    fx, fz = face_dir; ax = abs(fx) > .5
    W, D = (d, w) if ax else (w, d)                       # (w along the back, d front to back)
    # (v1.7.7) the base 2 cm in from the arms' and the back's faces, the back's ends inside the arms: they were flush
    rbox('walnut', x, y + .06, z, W - .08, .12, D - .08, .02)
    rbox(mat, x, y + .3, z, W - .04, .36, D - .04, .05)
    bx, bz = x - fx * (d / 2 - .146), z - fz * (d / 2 - .146)
    Wb = W - (.03 if arms else .012)
    rbox(mat, bx, y + .62, bz, .28 if ax else Wb, .5, Wb if ax else .28, .1)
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
    """A walnut bookcase run along x, its back on the wall's face at z, open towards `out` (+1 / -1 in z): shelves of
    books in many colours. (v1.7.7: an open case, its back, ends, top and plinth; it was a solid block the far side of
    z, in the wall, with the books shut inside it)"""
    t = .025; zb, zf = z + out * t, z + out * depth                     # the back's face, the front
    slab('walnut', x0, min(z, zb), x1, max(z, zb), y, y + h)                                   # the back
    for xe in (x0, x1 - t): slab('walnut', xe, min(zb, zf), xe + t, max(zb, zf), y, y + h)
    slab('walnut', x0 + t, min(zb, zf), x1 - t, max(zb, zf), y + h - t, y + h, bottom=True)
    slab('walnut', x0 + t, min(zb, zf), x1 - t, max(zb, zf), y, y + .1)
    cols = ['navy', 'blush', 'velvet', 'cream', 'leather', 'charcoal', 'greige', 'white']
    for sh in np.arange(y + .35, y + h - .3, .38):
        slab('walnut', x0 + t, min(zb, zf - out * .005), x1 - t, max(zb, zf - out * .005), sh - .02, sh)
        x = x0 + t + .03
        while x < x1 - t - .08:
            w = .025 + rng.random() * .04; hh = .22 + rng.random() * .1
            box(cols[int(rng.random() * len(cols))], x + w / 2, sh + hh / 2, zb + out * (.015 + .11), w, hh, .22)
            x += w + .003 + (rng.random() < .06) * .15


def stair():
    S = L.STAIR; n = S['steps']; rise = L.FF / n; go = (S['x1'] - S['x0']) / n
    for k in range(n):
        x = S['x0'] + go * (k + .5); y = rise * (k + 1)
        xa, xb = x - (go + .02) / 2, min(x + (go + .02) / 2, S['x1'] - .003)        # ((v1.7.7) the top one stops at the landing)
        box('oak', (xa + xb) / 2, y - .04, (S['z0'] + S['z1']) / 2 - .02, xb - xa, .08, S['z1'] - S['z0'] - .04)
        box('bronze', x, y - .1, S['z0'] - .03, go * .6, .1, .06)               # (each tread cantilevers off a bronze bracket)
    # the glass balustrade, a bronze handrail, a slim stringer
    ya, yb = 0.0, L.FF; xa, xb = S['x0'], S['x1']
    zr = S['z1'] + .03
    face('glass', [(xa, ya + rise, zr), (xb, yb, zr), (xb, yb + 1.0, zr), (xa, ya + rise + 1.0, zr)], hint=(0, 0, 1))
    face('glass', [(xa, ya + rise, zr), (xb, yb, zr), (xb, yb + 1.0, zr), (xa, ya + rise + 1.0, zr)], hint=(0, 0, -1))
    tube('brass', [(xa - .2, 1.0, zr), (xa, ya + rise + 1.02, zr), (xb, yb + 1.02, zr), (xb + .2, yb + 1.02, zr)], .03, 8)
    sweep('walnut', [(xa, ya - .02, S['z1']), (xb, yb - .12, S['z1'])], [(0, 0), (.06, 0), (.06, .26), (0, .26)], (0, -10), cap=True)
    # the landing and the bridge over the door: oak on a slim slab, glass and a brass rail
    for (x0, z0, x1, z1) in (L.LANDING, L.BRIDGE):
        floor_grid('oak', x0, z0, x1, z1, L.FF, True, 1.0)
        floor_grid('plaster', x0, z0, x1, z1, L.FF - .32, False, 1.0)
    lz, cx_ = L.LANDING[3], L.CORR
    for (x0, z0, x1, z1, hint) in ((2.5, lz, cx_, lz, (0, 0, 1)), (cx_, lz, cx_, 5.0, (-1, 0, 0))):
        for h in (hint, tuple(-v for v in hint)): face('glass', [(x0, L.FF, z0), (x1, L.FF, z1), (x1, L.FF + 1.0, z1), (x0, L.FF + 1.0, z0)], hint=h)
        tube('brass', [(x0, L.FF + 1.02, z0), (x1, L.FF + 1.02, z1)], .03, 8)
    slab('plaster', 2.5, lz - .02, cx_, lz + .02, L.FF - .326, L.FF - .006)               # ((v1.7.7) just under the oak, not in its plane)
    slab('plaster', cx_ - .02, lz, cx_ + .02, 5.0, L.FF - .326, L.FF - .006)
    downlights(cx_, lz, 7.0, 5.0, L.FF - .32, 2.4, 20)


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
        # (v1.7.7) one meeting the west glass stops just short of it: its end was in the glass's plane (the spa's glass,
        # flickering) or out through it (the north wing's, whose glass is 12 cm in from the line)
        if z0 == z1 and min(x0, x1) == -9.0: x0, x1 = (-8.9 if y0 > 1 else -8.86 if z0 < 0 else -8.94), max(x0, x1)
        # ((v1.7.12) and one meeting an outside wall stops inside it, short of its outside face: their ends were in the
        # stone's and the render's own planes, at the front and both ends of the house, flickering through them outside)
        if z0 == z1: x0, x1 = max(min(x0, x1), -9.0), min(max(x0, x1), 7.0 - T + .02)
        else: z0, z1 = max(min(z0, z1), -27.0 + T - .02), min(max(z0, z1), 27.0 - T + .02)
        if z0 == z1: slab('plaster', min(x0, x1), z0 - t, max(x0, x1), z0 + t, y0, y1, top=y1 < 3, bottom=False)
        else: slab('plaster', x0 - t, min(z0, z1), x0 + t, max(z0, z1), y0, y1, top=y1 < 3, bottom=False)
    spa_glass()
    # floors
    floor_grid('marble', *L.HALL[:2], *L.HALL[2:], 0.0, True, .9)
    floor_grid('oak', -9.0, -27.0, 0.0, -5.0, 0.0); floor_grid('oak', 0.0, -27.0, 7.0, -12.0, 0.0)
    floor_grid('travertine', 0.0, -12.0, 7.0, -5.0, 0.0)
    floor_grid('oak', -9.0, 5.0, 0.0, 18.0, 0.0); floor_grid('oak', 0.0, 5.0, 7.0, 13.0, 0.0)
    floor_grid('marble', 0.0, 13.0, 7.0, 18.0, 0.0)
    floor_grid('navy', -1.0, 18.0, 7.0, 27.0, 0.0); floor_grid('rubber', -9.0, 18.0, -1.0, 27.0, 0.0)
    spa_floor()
    for z0, z1, dz in ((-27.0, -5.0, 1), (5.0, 27.0, 1)):
        floor_grid('wool', -9.0, z0, L.CORR, z1, L.FF); floor_grid('oak', L.CORR, z0, 7.0, z1, L.FF)
    # ceilings (under the upstairs: the ground floor's; under the roof: upstairs')
    floor_grid('plaster', *L.HALL[:2], *L.HALL[2:], L.CEIL['hall'], False, 1.0)
    for (x0, z0, x1, z1) in (L.NWING, L.SWING):
        floor_grid('plaster', x0, z0, x1, z1, L.CEIL['gf'], False, 1.0)
        floor_grid('plaster', x0, z0, x1, z1, L.CEIL['ff'], False, 1.0)
    floor_grid('slats', *L.SPA[:2], *L.SPA[2:], L.CEIL['spa'], False, 1.0)


def spa_glass():
    """(v1.7.12) The glass between the drawing room and the gym and the spa: fixed panes in bronze, a pair of glass doors
    in it from each room (2 m, standing open into the spa, bronze stiles and long pulls, a bronze portal round them and
    a lit sign over them), a transom over the lot up to the stone (the wall's face above it is the house's)."""
    D = L.SPA_DOORS; top, dh = GF_TOP, 2.7; x = -9.0
    cuts = [11.0] + [v for d in D for v in d] + [27.0]
    for z0, z1 in zip(cuts[::2], cuts[1::2]):                                   # the fixed panes
        for h in ((1, 0, 0), (-1, 0, 0)): face('glass', [(x, 0, z0), (x, 0, z1), (x, top - .06, z1), (x, top - .06, z0)], hint=h)
        for z in (z0, z1): box('bronze', x, (top - .06) / 2, z, .1, top - .06, .06)
    slab('bronze', x - .05, 11.0, x + .05, 27.0, top - .06, top)
    for z0, z1 in D:
        # the portal: deep bronze jambs and head, proud of the glass both sides, so the way through reads from both rooms
        for z in (z0, z1): slab('bronze', x - .14, z - .07 if z == z0 else z, x + .14, z + .07 if z == z1 else z, 0.0, dh)
        slab('bronze', x - .14, z0 - .07, x + .14, z1 + .07, dh, dh + .1)
        for h in ((1, 0, 0), (-1, 0, 0)): face('glass', [(x, dh + .1, z0), (x, dh + .1, z1), (x, top - .06, z1), (x, top - .06, z0)], hint=h)
        for side in (1, -1):                                                    # the sign over the door, both faces
            lettering('POOL & SPA', x + side * .145, dh + .32, (z0 + z1) / 2, .16, 'sign', facing=(side, 0))
        # the leaves: each hinged at its jamb, swung back 90 degrees into the spa, along the wall's other side
        for zh, sg in ((z0 + .04, 1), (z1 - .04, -1)):
            xa, xb = x - .16, x - .16 - (z1 - z0) / 2 + .04
            for h in ((0, 0, 1), (0, 0, -1)): face('glass', [(xa, .04, zh), (xb, .04, zh), (xb, dh - .04, zh), (xa, dh - .04, zh)], hint=h)
            slab('bronze', xb - .04, zh - .025, xb, zh + .025, .02, dh - .02)          # its stiles, rails
            slab('bronze', xa, zh - .025, xa + .04, zh + .025, .02, dh - .02)
            for yy in (.02, dh - .08): slab('bronze', xb, zh - .018, xa, zh + .018, yy, yy + .06)
            slab('steel', xb + .12, zh - .06, xb + .15, zh + .06, .7, 1.9)              # the long pull
            SOLIDS.append([round((xa + xb) / 2, 3), round(zh, 3), round((xa - xb) / 2 + .02, 3), .04, 0.0, dh])
        light((x - 1.0, dh - .2, (z0 + z1) / 2), 40, .3, (1, .88, .7)); light((x + 1.0, dh - .2, (z0 + z1) / 2), 40, .3, (1, .88, .7))


def spa_floor():
    """(v1.7.7) The spa's travertine deck, the pool and the hot tub cut out of it: it was laid right across both, the
    pool's water under a stone floor (you couldn't see it from in the room, nor get in). Metre cells, and round the tub
    10 cm ones, none inside its rim (the rim's 30 cm of stone hides the ragged edge)."""
    px0, pz0, px1, pz1 = L.POOL; Tb = L.TUB; cut = Tb['r'] + .05; reach = Tb['r'] + .2 + 1.5
    x0, z0, x1, z1 = L.SPA
    for i in range(int(round(x1 - x0))):
        for j in range(int(round(z1 - z0))):
            ca, cb = x0 + i, z0 + j
            if px0 <= ca and ca + 1 <= px1 and pz0 <= cb and cb + 1 <= pz1: continue
            if math.hypot(ca + .5 - Tb['x'], cb + .5 - Tb['z']) > reach: face('travertine', [(ca, 0, cb), (ca + 1, 0, cb), (ca + 1, 0, cb + 1), (ca, 0, cb + 1)], hint=(0, 1, 0)); continue
            for u in range(10):
                for v in range(10):
                    a, b = ca + u * .1, cb + v * .1
                    if math.hypot(a + .05 - Tb['x'], b + .05 - Tb['z']) < cut: continue
                    face('travertine', [(a, 0, b), (a + .1, 0, b), (a + .1, 0, b + .1), (a, 0, b + .1)], hint=(0, 1, 0))


def rooms():
    rng = np.random.default_rng(11)
    FFy = L.FF; DX = L.CORR - 5.0                               # ((v1.7.12) the corridors upstairs wider: the rooms' east walls in)
    # ---- the hall: chandelier, the stair, oak slats up the north wall, art, a console, a round rug
    stair(); chandelier(-1.5, .5, rng)
    for (a0, a1) in ((-6.0, -5.6), (-4.1, 3.6), (5.1, 7.0)): vwall('slats', a0, -4.91, a1, -4.91, 0.0, FFy, (0, 1), 1.0)
    for (a0, a1) in ((-6.0, 4.5), (6.5, 7.0)): vwall('slats', a0, -4.91, a1, -4.91, FFy, L.CEIL['hall'] - .4, (0, 1), 1.0)
    art(1.0, 2.0, 4.88, 3.2, 2.0, 0, (0, -1))
    table(1.0, 4.45, 2.6, .5, 0.0, .82, 'nero', 'brass')
    lathe('bronze', .2, .82, 4.45, [(0, 0), (.14, 0), (.06, .2), (.18, .55), (.04, .85), (0, .9)], 14)
    lathe('white', 1.8, .82, 4.45, [(0, 0), (.12, 0), (.18, .25), (.1, .5), (.06, .55), (0, .55)], 14)
    rug(-1.5, .5, 5.0, 5.0)
    for z in (-2.05, 2.65): sofa(-4.45, z, 2.6, 1.05, (-1, 0), 'cream')      # ((v1.7.12) 2.6 m: they were 1 m, small)
    # (v1.6.9) olives in tall planters either side of the garden glass, a spray of white flowers on the console, the
    # rug's bronze-wool border, picture light over the art
    for z in (-4.45, 4.45): olive_pot(-5.5, z, 0.0, rng)
    for k in range(9):
        a = k / 9 * 2 * pi; r = .1 + rng.random() * .12
        tube('leaf2', [(1.8, 1.3, 4.45), (1.8 + cos(a) * r, 1.55 + rng.random() * .2, 4.45 + sin(a) * r * .6)], [.012, .008], 4)
        ball('blossom', 1.8 + cos(a) * r * 1.1, 1.6 + rng.random() * .25, 4.45 + sin(a) * r * .66, .06 + rng.random() * .03, 4)
    slab('bronze', -4.0, -2.0, 1.0, 3.0, .024, .03, bottom=False)
    slab('wool', -3.85, -1.85, .85, 2.85, .03, .034, bottom=False)
    box('brass', 1.0, 3.12, 4.8, 1.4, .05, .12); light((1.0, 3.0, 4.6), 25, .1, (1, .85, .6), 'SPOT')
    cove(-6.0, -5.0, 7.0, 5.0, L.CEIL['hall'], 120)
    # ---- dining: a walnut table for twelve under a linear chandelier, a long sideboard, art
    table(-4.5, -8.5, 4.4, 1.1, 0.0, .76, 'walnut', 'bronze')
    for k in range(4):
        x = -6.3 + k * 1.2
        chair(x, -9.45, (0, 1)); chair(x, -7.55, (0, -1))
    chair(-7.2, -8.5, (1, 0)); chair(-1.8, -8.5, (-1, 0))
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
    # ((v1.7.7) the hob and its hood east of the window: the hood hung in it)
    slab('steel', 4.3, -26.9, 5.7, -26.36, .94, .97); box('black', 5.0, .98, -26.62, 1.0, .02, .45)
    slab('steel', 4.2, -26.65, 5.8, -26.2, 2.0, 2.15); lathe('steel', 5.0, 2.15, -26.42, [(0, 0), (.45, 0), (.12, .7), (0, .7)], 4)
    sofa(-5.0, -20.5, 3.4, 1.0, (-1, 0), 'greige')
    sofa(-6.6, -24.4, 2.2, .95, (0, 1), 'greige')
    table(-6.9, -20.5, 1.2, 1.2, 0.0, .38, 'nero', 'brass')
    rug(-6.8, -21.0, 4.0, 5.0)
    downlights(-9.0, -27.0, 7.0, -12.0, 3.6)
    # (v1.6.9) a lit cove round the kitchen's ceiling, walnut shelves of white ceramics over the back counter, a fig by
    # the glass and a bowl of lemons on the island
    cove(-9.0, -27.0, 7.0, -12.0, 3.6, 60)
    srng = np.random.default_rng(7)
    # ((v1.7.7) on the wall's face, west of the window over the counter: they were inside the wall, out of sight)
    for sy in (1.55, 2.05):
        slab('walnut', -8.55, -26.65, -6.15, -26.35, sy, sy + .04)
        for x in np.arange(-8.35, -6.3, .3):
            if srng.random() < .8:
                lathe('white', x, sy + .04, -26.5, [(0, 0), (.07 + .04 * srng.random(), 0), (.09, .14 + .14 * srng.random()), (.05, .3 * srng.random() + .18), (0, .3)], 10)
        box('glow', -7.35, sy - .006, -26.4, 2.3, .01, .03)
    fig_pot(-8.3, -14.0, 0.0, np.random.default_rng(12)); SOLIDS.append([-8.3, -14.0, .4, .4, 0.0, 2.5])
    lathe('white', 2.6, .95, -19.5, [(0, 0), (.12, 0), (.24, .1), (.25, .13), (0, .06)], 16)
    for k in range(5): ball('paintY', 2.6 + .1 * cos(k * 1.3), 1.06, -19.5 + .1 * sin(k * 1.3), .045, 5)
    # (v1.7.12) the island's marble down both ends to the floor, a marble splashback either side of the window, a round
    # breakfast table for four by the family room under a big brass pendant, more light
    for za, zb in ((-22.16, -22.1), (-16.9, -16.84)): slab('marble', 1.875, za, 3.325, zb, 0.0, .95)
    slab('marble', -8.6, -26.66, -6.05, -26.62, .94, 1.5); slab('marble', 3.95, -26.66, 6.3, -26.62, .94, 2.0)
    bx_, bz_ = -2.6, -15.4
    lathe('walnut', bx_, 0.0, bz_, [(0, 0), (.32, 0), (.3, .04), (.07, .1), (.07, .68), (.2, .72), (0, .72)], 20)
    lathe('marble', bx_, .72, bz_, [(0, 0), (.62, 0), (.62, .04), (0, .04)], 32)
    SOLIDS.append([bx_, bz_, .62, .62, 0.0, .76])
    for (ux, uz) in ((1, 0), (-1, 0), (0, 1), (0, -1)): chair(bx_ + ux * .9, bz_ + uz * .9, (-ux, -uz), 'cream')
    pendant(bx_, bz_, 3.6, 1.55, .42)
    downlights(-9.0, -27.0, 7.0, -12.0, 3.6, 3.0, 22)
    # ---- utility: cabinets, a boot bench
    slab('greige', 6.4, -11.8, 6.95, -5.6, 0.0, .9); slab('marble', 6.35, -11.85, 6.95, -5.55, .9, .94)
    SOLIDS.append([6.65, -8.7, .3, 3.15, 0.0, .95])
    downlights(0.0, -12.0, 7.0, -5.0, 3.6, 2.6, 20)
    # ---- the drawing room: a long fire in a nero marble surround, sofas facing, a grand piano by the glass
    slab('nero', -.5, 12.6, -.05, 16.4, 0.0, 1.15); slab('fire', -.52, 13.3, -.48, 15.7, .35, .62)
    light((-1.0, .5, 14.5), 90, .3, (1, .5, .2))
    slab('walnut', -.3, 12.2, -.05, 16.8, 1.15, 3.6)
    SOLIDS.append([-.28, 14.5, .25, 2.0, 0.0, 1.2])
    # ((v1.7.12) a U of deep sofas round the fire, the third across its open end facing it: two velvet chairs stood in
    # the doorway to the spa)
    sofa(-3.3, 11.95, 3.4, 1.05, (0, 1), 'linen'); sofa(-3.3, 17.0, 3.4, 1.05, (0, -1), 'linen')
    sofa(-5.7, 14.5, 3.2, 1.05, (1, 0), 'linen')
    table(-3.0, 14.5, 1.3, .8, 0.0, .4, 'marble', 'brass')
    rug(-3.3, 14.5, 5.6, 5.8)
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
    for (lx, lz, ly) in ((-5.6, 11.6, .56), (-1.0, 17.75, .83)):
        if ly < .6: box('walnut', lx, .28, lz, .5, .56, .5); SOLIDS.append([lx, lz, .25, .25, 0.0, .6])
        lathe('white', lx, ly, lz, [(0, 0), (.1, 0), (.14, .2), (.06, .4), (0, .42)], 12)
        lathe('glow', lx, ly + .42, lz, [(.2, 0), (.15, .25), (0, .25)], 14); light((lx, ly + .4, lz), 30, .1, (1, .84, .6))
    olive_pot(-8.3, 5.8, 0.0, np.random.default_rng(101)); SOLIDS.append([-8.3, 5.8, .5, .5, 0.0, 2.5])
    fig_pot(-8.3, 17.3, 0.0, np.random.default_rng(102)); SOLIDS.append([-8.3, 17.3, .4, .4, 0.0, 2.5])

    # ---- the study: walnut panelling and books, a partners' desk, leather
    books(.6, 4.3, 12.92, 0.0, 3.2, -1, rng)                    # (v1.7.0: stopping short of the door to the lift lobby)
    SOLIDS.append([2.45, 12.77, 1.85, .17, 0.0, 3.2])
    table(3.6, 8.6, 1.8, .85, 0.0, .76, 'walnut', 'brass'); chair(3.6, 9.45, (0, -1), 'leather')
    lamp(4.4, 8.3, .76, .45, .14)
    sofa(2.1, 6.1, 2.2, .9, (0, 1), 'leather')                   # (v1.7.0: clear of the door from the hall)
    lathe('walnut', .5, 0, 6.2, [(0, 0), (.2, 0), (.04, .5), (.04, .85), (0, .85)], 10); ball('cream', .5, 1.1, 6.2, .26, 10)
    downlights(0.0, 5.0, 7.0, 13.0, 3.6, 2.4, 24)
    # ---- the lift lobby (down to the garage): bronze doors, a lit call button, a bench, art
    # ((v1.7.7) on the wall's face, 35 cm in from its line: they were inside the outside wall, no lift to be seen)
    slab('bronze', 6.56, 14.4, 6.65, 16.6, 0.0, 2.6); box('black', 6.556, 1.3, 15.5, .006, 2.6, .012)
    slab('portland', 6.52, 14.2, 6.65, 16.8, 2.6, 2.78)
    for (a, b) in ((14.2, 14.4), (16.6, 16.8)): slab('portland', 6.52, a, 6.65, b, 0.0, 2.6)
    box('steel', 6.635, 1.2, 17.0, .03, .16, .1); box('lamp', 6.615, 1.2, 17.0, .01, .05, .05)
    rbox('leather', 1.0, .24, 15.5, .5, .48, 1.8, .05)
    art(.12, 1.9, 15.5, 1.6, 1.1, 3, (1, 0))
    downlights(0.0, 13.0, 7.0, 18.0, 3.6, 2.4, 20)
    # ---- the cinema: eight leather recliners in two rows, a star ceiling, fabric walls, the screen
    # ((v1.7.7) the screen, the fabric and its lights on the walls' faces: they were behind them, in the walls)
    # ((v1.7.12) 16:9 and dark: the game plays the owner's own episodes on it (sonning.js). It was a lit slab, glaring)
    slab('black', -.15, 26.6, 6.15, 26.66, .4, 3.5)
    face('charcoal', [(.3, .45, 26.585), (5.7, .45, 26.585), (5.7, 3.49, 26.585), (.3, 3.49, 26.585)], hint=(0, 0, -1))
    for row, z in ((0, 22.4), (1, 19.8)):
        for k in range(4):
            x = .5 + k * 1.6 if row == 0 else .5 + k * 1.6
            rbox('leather', x, .3, z, .85, .4, .95, .08); rbox('leather', x, .75, z - .42, .85, .7, .2, .08)
            for s in (-1, 1): rbox('leather', x + s * .4, .55, z, .12, .25, .9, .04)
        SOLIDS.append([2.9, z, 2.9, .55, 0.0, 1.0])   # ((v1.7.7) the seats' own width: the aisles beside them clear)
    for k in range(140):
        x = -.85 + rng.random() * 7.4; z = 18.15 + rng.random() * 8.4
        cyl('stars', x, 3.585, z, .012, .01, 4)
    for x in (-.9, 6.63):
        vwall('velvet', x, 18.1, x, 26.6, .3, 3.3, (1 if x < 0 else -1, 0), 1.0)
        for z in (20.0, 23.0, 26.0): box('glow', x + (.03 if x < 0 else -.03), 2.4, z, .03, .3, .12); light((x + (.3 if x < 0 else -.3), 2.4, z), 6, .05, (1, .7, .45))
    light((3.0, 2.0, 26.0), 30, 1.0, (.5, .6, .85), 'AREA', None)
    # ---- the gym: mirrors, two treadmills, a bike, a rack of dumbbells, a bench
    face('mirror', [(-1.1, .1, 18.2), (-1.1, .1, 23.8), (-1.1, 2.6, 23.8), (-1.1, 2.6, 18.2)], hint=(-1, 0, 0))
    for z in (19.3, 20.6):                                   # ((v1.7.12) clear of both doors: they stood in them)
        slab('black', -8.6, z - .38, -6.6, z + .38, 0.0, .25); box('black', -6.7, .7, z, .1, 1.1, .7); box('nero', -6.65, 1.3, z, .06, .3, .45); box('cove', -6.615, 1.18, z, .01, .02, .36)
        SOLIDS.append([-7.6, z, 1.0, .43, 0.0, 1.3])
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
    # ((v1.7.7) each a layer on the one below, not a block from the floor inside the next: their faces in each other's
    # planes flickered)
    for k in range(n): slab('travertine', PF['steps'] + run * k, z0 + .02, x1 - .02, z1 - .02, -sh + sh / n * k, -sh + sh / n * (k + 1), bottom=False)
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
            face('lane', [(xt - .14, floor_y(xt) + .017, zl - .55), (xt + .14, floor_y(xt) + .017, zl - .55), (xt + .14, floor_y(xt) + .017, zl + .55), (xt - .14, floor_y(xt) + .017, zl + .55)], hint=(0, 1, 0))
        face('lane', [(x0 + .012, -d + .4, zl - .14), (x0 + .012, -d + .4, zl + .14), (x0 + .012, -.5, zl + .14), (x0 + .012, -.5, zl - .14)], hint=(1, 0, 0))
        face('lane', [(x0 + .017, -1.0, zl - .5), (x0 + .017, -1.0, zl + .5), (x0 + .017, -.72, zl + .5), (x0 + .017, -.72, zl - .5)], hint=(1, 0, 0))
    # underwater lamps: round, set in the long walls and the well's end, and the light they throw
    for k in range(7):
        x = x0 + 1.4 + k * (x1 - x0 - 2.8) / 6
        for z, s in ((z0 + .012, 1), (z1 - .012, -1)):
            face('poolglow', [(x - .16, -.91, z), (x + .16, -.91, z), (x + .16, -.59, z), (x - .16, -.59, z)], hint=(0, 0, s))
        light((x, -1.1, (z0 + z1) / 2), 220, .5, (.35, .82, 1))
    for z in (z0 + 2.0, z1 - 2.0): face('poolglow', [(x0 + .012, -1.6, z - .16), (x0 + .012, -1.6, z + .16), (x0 + .012, -1.28, z + .16), (x0 + .012, -1.28, z - .16)], hint=(1, 0, 0))
    light((x0 + 2.5, -2.4, (z0 + z1) / 2), 260, .6, (.35, .82, 1))
    floor_grid('water', x0, z0, x1, z1, PF['top'], True, 2.0)
    cove(*L.SPA, L.CEIL['spa'], 270)                                    # ((v1.7.7) once: it was drawn twice, one over the other)
    # the coping: travertine, a bullnose edge, and a slot drain in bronze round it
    for (a, b, c, e) in ((x0 - .45, z0 - .45, x1 + .45, z0), (x0 - .45, z1, x1 + .45, z1 + .45), (x0 - .45, z0, x0, z1), (x1, z0, x1 + .45, z1)):
        slab('travertine', a, b, c, e, -.04, .03, bottom=False)
    sxw = L.SAUNA[2] + .06                                                  # ((v1.7.7) the sauna's wall: the drain stops there)
    for (a, b, c, e) in ((x0 - .6, z0 - .62, x1 + .6, z0 - .56), (max(x0 - .6, sxw), z1 + .56, x1 + .6, z1 + .62), (x0 - .62, z0 - .56, x0 - .56, min(z1 + .56, L.SAUNA[1] - .07)), (x1 + .56, z0 - .56, x1 + .62, z1 + .56)):
        slab('bronze', a, b, c, e, .0, .032, bottom=False)
    for k in range(4): light((x0 + 2 + k * 4.5, 3.5, (z0 + z1) / 2), 160, .6, (1, .9, .78))
    # (v1.7.12) warmer, lovelier light in the pavilion: opal globes hung over the loungers and along the south deck, and
    # uplights set in the deck along the glass washing up its bronze fins
    sx0_, sz0_, sx1_, sz1_ = L.SPA
    for (gx, gz) in [(x_, 12.4) for (x_, _) in L.LOUNGERS] + [(gx_, 25.4) for gx_ in (-28.0, -24.0, -20.0, -16.0)]:
        tube('brass', [(gx, L.CEIL['spa'], gz), (gx, 2.75, gz)], .006, 3)
        ball('glow', gx, 2.6, gz, .17, 6); light((gx, 2.4, gz), 38, .15, (1, .82, .58))
    for k in range(int((sx1_ - sx0_ - 2) / 2.6) + 1):
        gx = sx0_ + 1.0 + k * 2.6
        if gx > -10.5: break
        for gz, s_ in ((sz0_ + .25, 1), (sz1_ - .25, -1)):
            if gz > 21.5 and gx < L.SAUNA[2] + .3: continue                # (not in the sauna)
            box('lamp', gx, .012, gz, .16, .02, .16); light((gx, .15, gz), 22, .08, (1, .86, .66))
    for gz in np.arange(sz0_ + 1.6, L.SAUNA[1] - .4, 2.6):
        box('lamp', sx0_ + .25, .012, gz, .16, .02, .16); light((sx0_ + .25, .15, gz), 22, .08, (1, .86, .66))
    # ---- (v1.7.7) the boards: a firm board at 2 m and the springboard at 1 m, each a travertine stand and stair, chrome
    # rails, the board out over the well (the springboard white on a steel fulcrum, the firm board on a steel brace)
    for B in L.BOARDS:
        bx0, bz0, bx1, bz1 = B['stand']; sx0, zf, sx1, zh = B['stair']; ns = B['steps']; bh = B['h']; w2 = B['w'] / 2
        up = 1 if zh > zf else -1; run_ = (zh - zf) / ns
        slab('travertine', bx0, bz0, bx1, bz1, 0.0, bh, bottom=False)
        for k in range(ns):                                                  # each step a block of its own tread
            za, zb = zf + run_ * k, zf + run_ * (k + 1)
            slab('travertine', sx0, min(za, zb), sx1, max(za, zb), 0.0, bh * (k + 1) / ns, bottom=False)
            slab('charcoal', sx0 + .04, min(za, zb) + .02 if up > 0 else max(za, zb) - .06, sx1 - .04, min(za, zb) + .06 if up > 0 else max(za, zb) - .02, bh * (k + 1) / ns, bh * (k + 1) / ns + .004, bottom=False)
        # handrails up both sides from the second step, round the stand's back and its far side, posts at the turns
        far = bz1 if up > 0 else bz0; za2 = zf + run_ * 1.0; ya2 = bh * 2 / ns
        for x in (sx0 + .04, sx1 - .04):
            tube('steel', [(x, ya2 + .9, za2), (x, bh + .95, zh), (x, bh + .95, zh + up * .02)], .022, 8)
            for (yy, zz) in ((ya2, za2), (bh, zh)): tube('steel', [(x, yy, zz), (x, yy + .92, zz)], .02, 8)
        rail = [(bx0 + .04, bh + .95, zh), (bx0 + .04, bh + .95, far - up * .04), (bx1 - .04, bh + .95, far - up * .04), (bx1 - .04, bh + .95, B['z'] + up * (w2 + .2))]
        if abs(rail[-1][2] - rail[-2][2]) < .15: rail = rail[:-1]           # ((v1.7.7) no stub of a rail: two posts in one)
        tube('steel', rail, .022, 8)
        for (xx, yy, zz) in rail[1:]: tube('steel', [(xx, bh, zz), (xx, yy, zz)], .02, 8)
        if sx1 < bx1 - .1: tube('steel', [(sx1 + .02, bh + .95, zh), (bx1 - .04, bh + .95, zh), (bx1 - .04, bh + .95, B['z'] - up * (w2 + .2))], .022, 8)
        # the board: its deck in non-slip charcoal, a white or travertine body, the depth in charcoal on the stand
        if B['kind'] == 'spring':
            rbox('white', (B['x0'] + B['x1']) / 2, bh + .05, B['z'], B['x1'] - B['x0'], .07, B['w'], .02, 2)
            slab('steel', B['x0'] + 1.4, B['z'] - w2 - .05, B['x0'] + 1.7, B['z'] + w2 + .05, bh - .25, bh + .012)
            cyl('steel', B['x0'] + 1.55, bh - .1, B['z'], .08, .1, 12)
        else:
            rbox('travertine', (B['x0'] + B['x1']) / 2, bh + .05, B['z'], B['x1'] - B['x0'], .1, B['w'], .02, 2)
            for s_ in (-1, 1):                                               # a pair of steel braces from the stand's foot
                tube('steel', [(bx1 - .02, .25, B['z'] + s_ * (w2 - .08)), (B['x0'] + 2.2, bh - .005, B['z'] + s_ * (w2 - .08))], .045, 8)
        slab('charcoal', B['x0'] + .3, B['z'] - w2 + .04, B['x1'] - .1, B['z'] + w2 - .04, bh + .085 + (.015 if B['kind'] == 'firm' else 0), bh + .09 + (.015 if B['kind'] == 'firm' else 0), bottom=False)
        lettering(f"{B['h']:.0f}m", bx1 + .005, bh - .32, (bz0 + bz1) / 2 - .15 * up, .16, 'charcoal', facing=(1, 0))
    # plants: olives in planters at the pavilion's corners, clear of the boards and the sauna
    for (px, pz) in ((-10.0, 12.0), (-10.0, 26.0), (-34.0, 21.3)):
        olive_pot(px, pz, 0.0, np.random.default_rng(int(abs(px * 7 - pz)))); SOLIDS.append([px, pz, .5, .5, 0.0, 2.5])
    # ---- (v1.7.7) the hot tub: sunk into the deck inside a travertine rim, a bench round it under the water, lit from below
    Tb = L.TUB; tx, tz, tr = Tb['x'], Tb['z'], Tb['r']
    lathe('travertine', tx, 0, tz, [(tr + .2, 0), (tr + .2, Tb['rim'] - .05), (tr, Tb['rim']), (tr - .1, Tb['rim'] - .05), (tr - .1, Tb['seat']),
                                    (tr - .45, Tb['seat']), (tr - .45, Tb['floor']), (0, Tb['floor'])], 36)
    lathe('water', tx, Tb['water'], tz, [(0, 0), (tr - .1, 0)], 36); lathe('poolglow', tx, Tb['floor'] + .006, tz, [(0, 0), (.3, 0)], 12)
    lathe('poolglow', tx, Tb['seat'] + .26, tz, [(tr - .104, 0), (tr - .104, .035)], 36)   # ((v1.7.12) a lit ring in its wall)
    lathe('poolglow', tx, Tb['seat'] + .26, tz, [(tr - .104, .035), (tr - .104, 0)], 36)
    for k in range(6):                                                       # jets round the bench's back
        a = 2 * pi * k / 6 + .3; lathe('steel', tx + (tr - .095) * cos(a), Tb['seat'] + .25, tz + (tr - .095) * sin(a), [(0, -.03), (.03, -.03), (.03, .03), (0, .03)], 8, .25, .25)
    light((tx, Tb['floor'] + .3, tz), 40, .2, (.4, .85, 1)); light((tx, Tb['water'] + .6, tz), 18, .3, (1, .85, .7))
    # ---- (v1.7.7) the sauna: cedar in and out, a glass front on to the pool, its glass door on to the deck standing open,
    # two tiers of benches across its back, a stove by the door, a duckboard floor, lined over the spa's glass behind it
    sx0, sz0, sx1, sz1 = L.SAUNA; ix0, iz0, ix1, iz1 = L.SAUNA_IN; d0, d1 = L.SAUNA_DOOR; xo = sx1 + .05
    slab('cedar', ix1, sz0 - .06, xo, d0, 0.0, 2.5); slab('cedar', ix1, d1, xo, iz1 + .05, 0.0, 2.5)        # the east wall
    slab('cedar', ix1, d0, xo, d1, 2.1, 2.5)                                                            # over its door
    for (a, b) in ((ix0 - .05, ix0 + .05), (-32.75, -32.65)):                                           # the front: posts,
        slab('cedar', a, sz0 - .06, b, iz0, .1, 2.1)
    slab('cedar', ix0 - .05, sz0 - .06, ix1, iz0, 0.0, .1); slab('cedar', ix0 - .05, sz0 - .06, ix1, iz0, 2.1, 2.5)   # its sill and head
    for (a, b) in ((ix0 + .05, -32.75), (-32.65, ix1)):                                                # and the glass
        for hn in ((0, 0, 1), (0, 0, -1)): face('glass', [(a, .1, sz0), (b, .1, sz0), (b, 2.1, sz0), (a, 2.1, sz0)], hint=hn)
    slab('cedar', ix0 - .05, iz0, ix0, iz1, 0.0, 2.4); slab('cedar', ix0 - .05, iz1, ix1, iz1 + .05, 0.0, 2.4)   # lined west, south
    slab('cedar', ix0 - .05, iz0, ix1, iz1 + .05, 2.4, 2.5)                                             # its ceiling
    for k in range(int((25.0 - iz0) / .12)):                                                            # duckboards
        za = iz0 + .02 + k * .12; slab('cedar', ix0 + .02, za, ix1 - .02, min(za + .09, 25.03), 0.0, .025, bottom=False)
    for bi, (bx0_, bz0_, bx1_, bz1_, top) in enumerate(L.SAUNA_BENCH):                                  # the benches
        nsl = max(3, round((bz1_ - bz0_) / .16))
        for k in range(nsl):
            za = bz0_ + (bz1_ - bz0_) * k / nsl + .01; zb_ = bz0_ + (bz1_ - bz0_) * (k + 1) / nsl - .01
            slab('cedar', bx0_, za, bx1_, zb_, top - .045, top)
        slab('cedar', bx0_, bz0_, bx1_, bz0_ + .03, top - .45 if bi else 0.0, top - .05)              # its front, up from below
    for yy in (1.2, 1.42, 1.64): slab('cedar', ix0, iz1 - .03, ix1, iz1, yy, yy + .1)                  # back rests on the lining
    light(((ix0 + ix1) / 2, .25, 25.4), 12, .3, (1, .6, .3))                                            # a warm glow under the benches
    # the stove: black steel, a heap of stones on it, a cedar guard round it, the coals' glow at its door
    box('charcoal', -31.15, .4, 22.67, .48, .8, .48)
    srng = np.random.default_rng(23)
    for k in range(16):
        ball('nero', -31.15 + (srng.random() - .5) * .36, .84 + srng.random() * .1, 22.65 + (srng.random() - .5) * .36, .06 + srng.random() * .03, 4)
    face('fire', [(-31.395, .12, 22.55), (-31.395, .12, 22.75), (-31.395, .3, 22.75), (-31.395, .3, 22.55)], hint=(-1, 0, 0))
    for yy in (.5, .8):                                                   # its guard: two cedar rails round its open sides
        slab('cedar', -31.52, 22.2, -31.48, 23.07, yy, yy + .06); slab('cedar', -31.48, 23.03, -30.62, 23.07, yy, yy + .06)
    for (gx, gz) in ((-31.5, 22.22), (-31.5, 23.05), (-30.64, 23.05)): box('cedar', gx, .43, gz, .05, .86, .05)
    light((-31.15, 1.1, 22.95), 45, .2, (1, .55, .25)); light((-32.7, 2.15, 24.4), 55, .3, (1, .66, .38))
    # its glass door, standing open on to the deck, a cedar pull
    for hn in ((0, 0, 1), (0, 0, -1)): face('glass', [(xo, .02, d0), (xo + .85, .02, d0), (xo + .85, 2.08, d0), (xo, 2.08, d0)], hint=hn)
    box('cedar', xo + .78, 1.05, d0, .04, .6, .05)
    # ---- the loungers along the north deck, their backs to the glass
    for (x, z) in L.LOUNGERS:
        rbox('white', x, .3, z, .75, .12, 1.95, .05); box('oak', x, .12, z, .7, .24, 1.9); rbox('white', x, .45, z - .7, .72, .35, .4, .05)
        SOLIDS.append([x, round(z - .15, 2), .4, .82, 0.0, .6])
    # ---- upstairs: three bedrooms each side off a corridor, every one with its bed facing the garden
    heads = ['velvet', 'blush', 'greige', 'navy', 'velvet', 'blush']
    for k, (zc, zw, mz) in enumerate(((-22.5, (-27, -17), -1), (-14.0, (-17, -11), -1), (-8.5, (-11, -5), -1), (8.8, (5, 12), 1), (15.5, (12, 19), 1), (23.0, (19, 27), 1))):
        # (v1.7.7) the bed's wall: the corridor wall, clear of the room's door in it (in one room the panelling behind
        # the bed ran across the doorway, a bedside table in it); the bed centred on what's left
        dr = (L.doors_n[2 - k] if k < 3 else L.doors_s[k - 3])
        zone = (zw[0] + .1, dr[0] - .15) if k < 3 else (dr[1] + .15, zw[1] - .1)
        zb = (zone[0] + zone[1]) / 2; span = min(5.6, zone[1] - zone[0])
        bed(4.86 + DX, zb, (-1, 0), FFy, heads[k])
        rug(2.6 + DX, zb, 3.6, 4.0, FFy)
        big = zw[1] - zw[0] > 7.5
        wz = (None, -16.68, -10.68, 11.68, 18.68, 19.32)[k]
        # ((v1.7.7) in the smaller rooms the wardrobe's shorter: the desk stands at the same wall, by it, not in it)
        if wz is not None: wardrobe(-5.5 if big else -3.2, wz - .3, 1.5, wz + .3, FFy, FFy + 2.6, (0, 1 if wz < zc else -1))
        chair(-7.6, zc + 1.2, (1, 0), 'cream', FFy); table(-7.6, zc, .5, .5, FFy, .5, 'marble', 'brass')
        downlights(-9.0, zw[0], L.CORR, zw[1], L.CEIL['ff'], 2.6, 18)
        # (v1.6.9) lived in: art over the bed, a bench at its foot, a second chair and a floor lamp by the window, an olive
        # in the corner, linen curtains framing the garden glass, and a lit cove round the ceiling
        art(4.9 + DX, FFy + 2.3, zb, 1.7, .85, k + 1, (-1, 0))                   # ((v1.7.7) on the wall's face: it was inside the wall)
        rbox(heads[k], 2.32 + DX, FFy + .23, zb, .46, .42, 1.7, .05); box('brass', 2.32 + DX, FFy + .02, zb, .4, .04, 1.6)
        SOLIDS.append([2.32 + DX, round(zb, 2), .23, .85, FFy, FFy + .45])
        chair(-7.6, zc - 1.2, (1, 0), 'cream', FFy); SOLIDS.append([-7.6, round(zc, 2), .3, 1.5, FFy, FFy + .9])
        pzo = zw[0] + .7 if k < 3 else zw[1] - .7; lx, lz = -8.35, min(zc + 2.0, pzo - .7) if k >= 3 else zc + 2.0
        lathe('bronze', lx, FFy, lz, [(0, 0), (.16, 0), (.16, .03), (.015, .04), (.015, 1.55), (0, 1.55)], 12)
        lathe('linen', lx, FFy + 1.3, lz, [(.22, 0), (.15, .32), (0, .32)], 14); lathe('glow', lx, FFy + 1.32, lz, [(0, 0), (.18, 0)], 12)
        light((lx, FFy + 1.25, lz), 28, .1, (1, .84, .6))
        olive_pot(-8.3, zw[0] + .7 if k < 3 else zw[1] - .7, FFy, np.random.default_rng(31 + k))
        SOLIDS.append([-8.3, round(zw[0] + .7 if k < 3 else zw[1] - .7, 2), .5, .5, FFy, FFy + 2.5])
        cove(-9.0, zw[0], L.CORR, zw[1], L.CEIL['ff'], 34)
        # (v1.7.0) a wall of upholstered panels behind the bed in a walnut frame, brass pendants either side of it, a
        # wool throw across the foot, and in the middle of the room a sitting area (the big rooms) or a desk (the others)
        # ((v1.7.7) the frame 2 cm proud of the wall, the panels in it, the bed's headboard 8 cm in front of them: the
        # panels and the headboard were in one plane, flickering)
        slab('walnut', 4.9 + DX, zb - span / 2, 4.99 + DX, zb + span / 2, FFy, FFy + 1.86)
        for j in range(5):
            pz = zb - span / 2 + .06 + (span - .12) * (j + .5) / 5
            rbox(heads[k], 4.87 + DX, FFy + .93, pz, .06, 1.76, (span - .12) / 5 - .04, .02)
        for sd in (-1, 1): pendant(4.5 + DX, zb + sd * 1.6, L.CEIL['ff'], L.CEIL['ff'] - FFy - 1.25, .13)
        rbox('wool' if k % 2 else 'greige', 2.95 + DX, FFy + .6, zb, .55, .03, 2.25, .02)
        if big:
            rug(-3.2, zc, 3.4, 3.0, FFy, 'greige')
            sofa(-4.4, zc, 2.4, .95, (1, 0), 'linen', FFy); SOLIDS.append([-4.4, round(zc, 2), .5, 1.2, FFy, FFy + .8])
            table(-2.6, zc, .9, .9, FFy, .38, 'nero', 'bronze'); SOLIDS.append([-2.6, round(zc, 2), .45, .45, FFy, FFy + .4])
            lathe('white', -2.6, FFy + .38, zc, [(0, 0), (.09, 0), (.12, .12), (.05, .26), (0, .27)], 12)
            for j in range(3): rbox('walnut', -2.75 + .06 * j, FFy + .4 + .03 * j, zc + .2, .3, .03, .22, .01)
        else:
            dz = zw[0] + .45 if k < 3 else zw[1] - .45                     # a desk against the room's end wall
            sd = 1 if k < 3 else -1; dx0, dx1 = -5.6, -3.8                   # ((v1.7.7) beside the wardrobe: it was half in it)
            slab('walnut', dx0, dz - .35, dx1, dz + .35, FFy + .72, FFy + .76)
            for xx in (dx0 + .05, dx1 - .05): box('brass', xx, FFy + .36, dz, .03, .72, .6)
            chair((dx0 + dx1) / 2, dz + sd * .7, (0, -sd), 'velvet', FFy); SOLIDS.append([(dx0 + dx1) / 2, round(dz + sd * .3, 2), .9, .75, FFy, FFy + .8])
            lathe('brass', dx0 + .2, FFy + .76, dz, [(0, 0), (.08, 0), (.02, .02), (.02, .4), (0, .4)], 10)
            lathe('glow', dx0 + .2, FFy + 1.1, dz, [(.12, 0), (.08, .12), (0, .12)], 12); light((dx0 + .2, FFy + 1.05, dz), 18, .08, (1, .84, .6))
            face('mirror', [(dx0, FFy + 1.0, dz - sd * .34), (dx1, FFy + 1.0, dz - sd * .34), (dx1, FFy + 2.1, dz - sd * .34), (dx0, FFy + 2.1, dz - sd * .34)], hint=(0, 0, sd))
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
    # ((v1.7.7) against the wall's face: the vanity was half in the wall, the mirror wholly)
    slab('walnut', -5.0, -17.58, -1.0, -17.09, FFy, FFy + .85); slab('marble', -5.05, -17.63, -.95, -17.09, FFy + .85, FFy + .9)
    face('mirror', [(-5.0, FFy + 1.1, -17.085), (-1.0, FFy + 1.1, -17.085), (-1.0, FFy + 2.2, -17.085), (-5.0, FFy + 2.2, -17.085)], hint=(0, 0, -1))
    for x in (-4.0, -2.0): lathe('white', x, FFy + .9, -17.36, [(0, 0), (.2, 0), (.22, .1), (0, .1)], 12)
    SOLIDS.append([-3.0, -17.35, 2.03, .27, FFy, FFy + .9])
    for h in ((1, 0, 0), (-1, 0, 0)): face('glass', [(1.8 + DX, FFy, -27.0), (1.8 + DX, FFy, -24.6), (1.8 + DX, FFy + 2.2, -24.6), (1.8 + DX, FFy + 2.2, -27.0)], hint=h)
    floor_grid('marble', 1.8 + DX, -27.0, L.CORR, -24.6, FFy + .01, True, .8)
    SOLIDS.append([3.4 + DX, -25.8, 1.6, 1.2, FFy, FFy + 2.2])
    # the corridors: a runner, art between the windows, downlights
    for z0, z1 in ((-27.0, -5.0), (5.0, 27.0)):
        rug((L.CORR + 7.0) / 2, (z0 + z1) / 2, 1.7, (z1 - z0) - 1.0, FFy)
        downlights(L.CORR, z0, 7.0, z1, L.CEIL['ff'], 3.0, 22)
        for zz in ((-20.2, -14.2, -7.6) if z0 < 0 else (7.6, 11.8, 17.8, 23.9)): art(6.62, FFy + 1.7, zz, 1.2, .9, int(abs(zz)) % 4, (-1, 0))   # ((v1.7.12) pictures along it, between its windows)


# ---------------------------------------------------------------------------------------------------------------------
# the garage under the lawn: ten bays, oak-slatted walls, lit strips over every bay, the lift up to the house
def garage():
    """(v1.7.7) The car gallery under the lawn, after the owner's own picture of one: a hall with half-round ends, a pale
    poured floor, oak slats round its walls to 2.5 m with a cove of light along their top and pale board-formed concrete
    above, a pale concrete ceiling hung with a band of oak baffles that follows the walls round (lines of light under
    them), a lit oculus lined with oak over the turntable (a disc of tread plate) and two smaller ones, two mushroom
    columns, linear pendants over the bays, the bays' white lines; in the west end a lounge raised behind a glass
    balustrade (a sofa, the owner's pop art, three wheels on show), and off it the lift lobby, up to the house."""
    Gg = L.GARAGE; fy, cy = Gg['floor'], Gg['ceil']; Hh = Gg['hall']; cx0, cx1, cz, R = Hh['cx0'], Hh['cx1'], Hh['cz'], Hh['r']
    d0, d1 = Gg['door']; LO = L.LOUNGE; lh = fy + LO['h']; bx0, bz0, bx1, bz1 = L.LOBBY
    CL = 2.5                                                # the slats' height up the wall

    def inhall(x, z, pad=0.0):
        if cx0 <= x <= cx1: return cz - R + pad <= z <= cz + R - pad
        c = cx0 if x < cx0 else cx1
        return math.hypot(x - c, z - cz) <= R - pad

    def arc_x(z):                                           # the west round's x at z
        return cx0 - math.sqrt(max(0.0, R * R - (z - cz) ** 2))

    def fin(mat, px, pz, dx, dz, nx, nz, w, d, y0, y1, off=.01, top=True, bottom=False, back=False):
        """A slat: w along (dx, dz) centred on (px, pz), standing `off` out along (nx, nz) and d deep that way."""
        a = (px - dx * w / 2 + nx * off, pz - dz * w / 2 + nz * off); b = (px + dx * w / 2 + nx * off, pz + dz * w / 2 + nz * off)
        c = (b[0] + nx * d, b[1] + nz * d); e = (a[0] + nx * d, a[1] + nz * d)
        sides = [(e, c, (nx, 0, nz)), (a, e, (-dx, 0, -dz)), (c, b, (dx, 0, dz))] + ([(b, a, (-nx, 0, -nz))] if back else [])
        for (p, q, h) in sides:
            face(mat, [(p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1])], hint=h)
        if top: face(mat, [(a[0], y1, a[1]), (b[0], y1, b[1]), (c[0], y1, c[1]), (e[0], y1, e[1])], hint=(0, 1, 0))
        if bottom: face(mat, [(a[0], y0, a[1]), (b[0], y0, b[1]), (c[0], y0, c[1]), (e[0], y0, e[1])], hint=(0, -1, 0))

    def strip(mat, xa, za, xb, zb, y, w, up=True):
        dx, dz = xb - xa, zb - za; Lg = math.hypot(dx, dz)
        if Lg < 1e-6: return
        nx, nz = -dz / Lg * w / 2, dx / Lg * w / 2
        face(mat, [(xa - nx, y, za - nz), (xb - nx, y, zb - nz), (xb + nx, y, zb + nz), (xa + nx, y, za + nz)], hint=(0, 1 if up else -1, 0))

    # ---- the wall, as runs of points (x, z) going round with the hall on their right (the north side west to east,
    # the east round, the south side, the west round), gaps left for the door and for the lobby
    ao = math.degrees(math.asin((bz1 - bz0) / 2 / R))

    def arc(c, a0, a1, step=4.0):
        n = max(1, int(math.ceil(abs(a1 - a0) / step)))
        return [(c + R * cos(math.radians(a0 + (a1 - a0) * k / n)), cz + R * sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]
    runs = [[(cx0, cz - R), (d0, cz - R)], [(d1, cz - R), (cx1, cz - R)] + arc(cx1, -90, 90)[1:] + [(cx0, cz + R)] + arc(cx0, 90, 180 - ao)[1:],
            arc(cx0, 180 + ao, 270)]

    def segs():
        for r in runs:
            for (xa, za), (xb, zb) in zip(r, r[1:]):
                Lg = math.hypot(xb - xa, zb - za)
                if Lg > 1e-6: yield xa, za, xb, zb, (xb - xa) / Lg, (zb - za) / Lg, Lg
    # dark oak behind the slats, pale concrete above them, a cove of light along the slats' top washing up the concrete
    for xa, za, xb, zb, dx, dz, Lg in segs():
        n = (-dz, dx)
        vwall('walnut', xa, za, xb, zb, fy, fy + CL, n, .7)
        vwall('formwork', xa, za, xb, zb, fy + CL, cy, n, .7)
        k = max(1, int(Lg / .11))                           # the slats: 45 mm oak on edge every 110 mm, 1 cm off the dark oak
        for i in range(k):
            t = (i + .5) / k * Lg
            fin('timber', xa + dx * t, za + dz * t, dx, dz, n[0], n[1], .045, .06, fy, fy + CL - .002)
        for t in np.arange(Lg / 2 % 4.0 or 2.0, Lg, 4.0):
            light((xa + dx * t + n[0] * .3, fy + CL + .12, za + dz * t + n[1] * .3), 24, .12, (1, .86, .66))
    # the cove along the slats' top: a strip per run, its corners mitred ((v1.7.7) a strip per chord overlapped the next
    # at every corner round the ends, and flickered)
    def mitred(r, o):
        pts = [p for k_, p in enumerate(r) if k_ == 0 or math.hypot(p[0] - r[k_ - 1][0], p[1] - r[k_ - 1][1]) > 1e-6]
        nrm = []
        for (xa, za), (xb, zb) in zip(pts, pts[1:]):
            Lg = math.hypot(xb - xa, zb - za); nrm.append((-(zb - za) / Lg, (xb - xa) / Lg))
        out = []
        for k_, (x, z) in enumerate(pts):
            na_ = nrm[k_ - 1] if k_ > 0 else None; nb_ = nrm[k_] if k_ < len(nrm) else None
            mx, mz = (na_[0] if na_ else 0) + (nb_[0] if nb_ else 0), (na_[1] if na_ else 0) + (nb_[1] if nb_ else 0)
            ml = math.hypot(mx, mz); mx, mz = mx / ml, mz / ml; ref = nb_ or na_
            sc = 1 / max(.5, mx * ref[0] + mz * ref[1])
            out.append((x + mx * o * sc, z + mz * o * sc))
        return out
    for r in runs:
        A, B = mitred(r, .005), mitred(r, .09)
        for k_ in range(len(A) - 1):
            face('cove', [(A[k_][0], fy + CL + .004, A[k_][1]), (A[k_ + 1][0], fy + CL + .004, A[k_ + 1][1]),
                          (B[k_ + 1][0], fy + CL + .004, B[k_ + 1][1]), (B[k_][0], fy + CL + .004, B[k_][1])], hint=(0, 1, 0))
    # over the door: the concrete carried across, steel round the opening (the door itself is its own node, at the end)
    vwall('formwork', d0, cz - R, d1, cz - R, fy + 3.0, cy, (0, 1), .7)
    for x in (d0, d1): slab('steel', x - .03, cz - R - .02, x + .03, cz - R + .1, fy, fy + 3.0)
    slab('steel', d0 - .03, cz - R - .02, d1 + .03, cz - R + .1, fy + 3.0, fy + 3.06)

    # ---- the floor: pale poured resin over the hall (the lounge's podium has its own), the bays' white lines
    cell = .6
    nx_, nz_ = int((2 * R + cx1 - cx0) / cell) + 1, int(2 * R / cell) + 1
    for i in range(nx_):
        for j in range(nz_):
            xa, za = cx0 - R + i * cell, cz - R + j * cell; xb, zb = xa + cell, za + cell
            if xb <= LO['x1'] + 1e-6: continue
            if not any(inhall(x, z) for x in (xa, xb) for z in (za, zb)): continue
            face('epoxy', [(xa, fy, za), (xb, fy, za), (xb, fy, zb), (xa, fy, zb)], hint=(0, 1, 0))
    lines = []
    for (x, z, h) in L.BAYS:
        fx, fz = cos(h), sin(h); rx, rz = -fz, fx            # (h: the way the car faces, out to the hall)
        if math.hypot(x - cx1, z - cz) < R - 1 and x > cx1 + .5:
            continue                                       # (round the east end: radial lines, below)
        for s_ in (-1, 1):
            ox, oz = x + rx * s_ * 1.68, z + rz * s_ * 1.68
            if any(math.hypot(ox - p, oz - q) < .2 for p, q in lines): continue
            lines.append((ox, oz)); strip('paint', ox - fx * 2.95, oz - fz * 2.95, ox + fx * 2.65, oz + fz * 2.65, fy + .004, .08)
    ea = sorted(math.degrees(math.atan2(z - cz, x - cx1)) for (x, z, h) in L.BAYS if math.hypot(x - cx1, z - cz) < R - 1 and x > cx1 + .5)
    if ea:
        stepa = (ea[-1] - ea[0]) / max(1, len(ea) - 1)
        for a_ in [ea[0] - stepa / 2] + [(p + q) / 2 for p, q in zip(ea, ea[1:])] + [ea[-1] + stepa / 2]:
            t = math.radians(a_)
            strip('paint', cx1 + 5.4 * cos(t), cz + 5.4 * sin(t), cx1 + (R - .15) * cos(t), cz + (R - .15) * sin(t), fy + .004, .08)

    # ---- the ceiling: pale concrete, with the oculi cut out of it (a cell goes if any corner is in one: the ring
    # under each covers the ragged edge)
    OC = [(Gg['turn'][0], Gg['turn'][1], 4.2), (cx0 - .5, cz, 1.7), ((d0 + d1) / 2, cz, 2.4)]     # ((v1.7.12) the turntable in the east end)
    cc = .5

    def cut(xa, za, xb, zb):                                # how much of a cell an oculus takes: 0 none, 1 all, .5 some
        best = 0
        for ox, oz, orr in OC:
            inn = [math.hypot(x - ox, z - oz) < orr for x in (xa, xb) for z in (za, zb)]
            near = math.hypot(min(max(ox, xa), xb) - ox, min(max(oz, za), zb) - oz) < orr
            if all(inn): return 1
            if any(inn) or near: best = .5
        return best
    for i in range(int((2 * R + cx1 - cx0) / cc) + 1):
        for j in range(int(2 * R / cc) + 1):
            xa, za = cx0 - R + i * cc, cz - R + j * cc; xb, zb = xa + cc, za + cc
            if not any(inhall(x, z) for x in (xa, xb) for z in (za, zb)): continue
            k = cut(xa, za, xb, zb)
            if k == 1: continue
            if k == 0: face('formwork', [(xa, cy, za), (xb, cy, za), (xb, cy, zb), (xa, cy, zb)], hint=(0, -1, 0)); continue
            sc_ = cc / 5                                    # (an oculus's edge: in tenths, so its ring can be slim)
            for p_ in range(5):
                for q_ in range(5):
                    ua, va = xa + p_ * sc_, za + q_ * sc_; ub, vb = ua + sc_, va + sc_
                    if cut(ua, va, ub, vb) == 0:
                        face('formwork', [(ua, cy, va), (ub, cy, va), (ub, cy, vb), (ua, cy, vb)], hint=(0, -1, 0))
    # the oculi: a drum up into the slab lined with oak slats, its top lit, a black ring round its mouth
    for ox, oz, orr in OC:
        dep = .4 if orr > 3 else .3
        nseg = max(24, int(2 * pi * orr / .3))
        lathe('formwork', ox, cy - .012, oz, [(orr, dep + .012), (orr, 0)], nseg)          # (facing in)
        lathe('skylight', ox, cy + dep, oz, [(0, 0), (orr, 0)], nseg)                       # (facing down)
        rw = .32 if orr > 3 else .2
        lathe('black', ox, cy - .012, oz, [(orr, 0), (orr + rw, 0)], nseg)                 # (facing down)
        lathe('black', ox, cy - .012, oz, [(orr + rw, 0), (orr + rw, .012)], nseg)         # (its edge)
        k = int(2 * pi * orr / .12)
        for i in range(k):
            t = 2 * pi * (i + .5) / k
            fin('timber', ox + cos(t) * orr, oz + sin(t) * orr, -sin(t), cos(t), -cos(t), -sin(t), .04, .06, cy - .008, cy + dep - .01, off=.004, top=False, bottom=True)
        if orr > 3: light((ox, cy + dep - .06, oz), 800, orr * 1.3, (1, .97, .92), 'AREA', orr * 1.3)
        else: light((ox, cy + dep - .06, oz), 160, orr * 1.2, (1, .97, .92), 'AREA', orr * 1.2)

    # ---- the baffles: a band of oak fins 3.4 m wide, 2.6 m in from the walls all the way round, across its run every
    # 0.26 m, 0.34 m deep; two lines of light along their underside, and the band's lights between
    bo, bi = 2.6, 6.0                                       # the band's outer and inner edges, in from the wall

    def loop(off, ds):
        """The hall's outline `off` in from its walls, as points about ds apart, round and closed."""
        r = R - off; pts = []
        na = max(8, int(pi * r / ds))
        ns = max(1, int((cx1 - cx0) / ds))
        for k in range(na): t = -pi / 2 + pi * k / na; pts.append((cx1 + r * cos(t), cz + r * sin(t)))
        for k in range(ns): pts.append((cx1 - (cx1 - cx0) * k / ns, cz + r))
        for k in range(na): t = pi / 2 + pi * k / na; pts.append((cx0 + r * cos(t), cz + r * sin(t)))
        for k in range(ns): pts.append((cx0 + (cx1 - cx0) * k / ns, cz - r))
        return pts + [pts[0]]
    # (one fin every 0.26 m along the band's middle line: square across the straight runs, radial round the ends.
    # ((v1.7.7) Set square to the round's 1 m chords, the last of one chord and the first of the next crossed at the
    # band's inner edge, and flickered there)
    rm = R - (bo + bi) / 2; nsf = int(round((cx1 - cx0) / .26)); naf = int(round(pi * rm / .26))
    for k_ in range(nsf):
        x = cx0 + (cx1 - cx0) * (k_ + .5) / nsf
        for zc_, s_ in ((cz - rm, 1), (cz + rm, -1)):
            fin('timber', x, zc_, 0, s_, s_, 0, bi - bo, .035, cy - .34, cy - .004, off=-.0175, top=False, bottom=True, back=True)
    for c_, a0_ in ((cx1, -pi / 2), (cx0, pi / 2)):
        for k_ in range(naf):
            t = a0_ + pi * (k_ + .5) / naf; ux, uz = cos(t), sin(t)
            fin('timber', c_ + ux * rm, cz + uz * rm, -ux, -uz, -uz, ux, bi - bo, .035, cy - .34, cy - .004, off=-.0175, top=False, bottom=True, back=True)
    for off in (bo + .35, bi - .35):
        P = loop(off, 1.0)
        for (xa, za), (xb, zb) in zip(P, P[1:]): strip('lamp', xa, za, xb, zb, cy - .346, .04, up=False)
    P = loop((bo + bi) / 2, 4.5)
    for (x, z) in P[:-1]: light((x, cy - .45, z), 90, 1.4, (1, .9, .76), 'AREA', 1.4)

    # ---- the columns: white, a shaft flaring into a disc under the ceiling, light round the disc's rim
    for x, z in Gg['cols']:
        r0 = Gg['colr']; hgt = cy - fy - .008
        lathe('white', x, fy, z, [(0, 0), (r0 + .06, 0), (r0 + .06, .1), (r0, .12), (r0, hgt - 1.05), (r0 + .14, hgt - .7), (r0 + .5, hgt - .38),
                                  (r0 + 1.05, hgt - .16), (r0 + 1.6, hgt - .06), (r0 + 1.6, hgt), (0, hgt)], 32)
        lathe('cove', x, cy - .062, z, [(r0 + 1.615, 0), (r0 + 1.615, .025)], 32)
        for k in range(4):
            t = pi / 2 * k + pi / 4; light((x + cos(t) * 1.2, fy + .6, z + sin(t) * 1.2), 18, .3, (1, .92, .82))

    # ---- the turntable: tread plate in eight segments, a steel rim, the black hub
    tx, tz, tr = Gg['turn']
    lathe('tread', tx, fy + .004, tz, [(tr * (1 - k / 6), 0) for k in range(7)], 48)            # (facing up)
    lathe('steel', tx, fy, tz, [(tr + .1, 0), (tr + .07, .008), (tr - .01, .008)], 64)
    for k in range(8):
        t = pi / 4 * k
        strip('black', tx + cos(t) * .45, tz + sin(t) * .45, tx + cos(t) * (tr - .02), tz + sin(t) * (tr - .02), fy + .012, .018)
    lathe('black', tx, fy + .012, tz, [(.47, 0), (.43, 0)], 32)
    lathe('steel', tx, fy + .012, tz, [(.43, 0), (0, 0)], 32)

    # ---- the pendants: long black bars on wires over the bays, lit underneath
    for (x, z, h) in L.BAYS:
        fx, fz = cos(h), sin(h); y = fy + 2.62
        a1, a2 = (x - fx * 1.05, z - fz * 1.05), (x + fx * 1.05, z + fz * 1.05)
        rx, rz = -fz * .045, fx * .045
        for (p, q, hh) in (((a1[0] - rx, a1[1] - rz), (a2[0] - rx, a2[1] - rz), (-rx, 0, -rz)), ((a1[0] + rx, a1[1] + rz), (a2[0] + rx, a2[1] + rz), (rx, 0, rz))):
            face('black', [(p[0], y, p[1]), (q[0], y, q[1]), (q[0], y + .06, q[1]), (p[0], y + .06, p[1])], hint=hh)
        for (p, hh) in ((a1, (-fx, 0, -fz)), (a2, (fx, 0, fz))):
            face('black', [(p[0] - rx, y, p[1] - rz), (p[0] + rx, y, p[1] + rz), (p[0] + rx, y + .06, p[1] + rz), (p[0] - rx, y + .06, p[1] - rz)], hint=hh)
        for yy, up in ((y + .06, True), (y, False)):
            face('black', [(a1[0] - rx, yy, a1[1] - rz), (a2[0] - rx, yy, a2[1] - rz), (a2[0] + rx, yy, a2[1] + rz), (a1[0] + rx, yy, a1[1] + rz)], hint=(0, 1 if up else -1, 0))
        strip('lamp', a1[0] + fx * .03, a1[1] + fz * .03, a2[0] - fx * .03, a2[1] - fz * .03, y - .003, .06, up=False)
        for p in (a1, a2):
            p2 = (p[0] * .85 + x * .15, p[1] * .85 + z * .15)
            tube('black', [(p2[0], y + .06, p2[1]), (p2[0], cy - .01, p2[1])], .004, 3)
        light((x, y - .12, z), 60, .5, (1, .93, .84), 'AREA', .5)

    # ---- the lounge: the podium (oak) from the round to x1, its concrete edge, its steps, the glass balustrade
    zmin = cz - math.sqrt(R * R - (LO['x1'] - cx0) ** 2); zmax = 2 * cz - zmin
    keep_ = [round(zmax, 4), bz0, bz1]
    rows = sorted(set([round(v, 4) for v in np.arange(zmin, zmax, .6) if all(abs(v - q) > .05 for q in keep_)] + keep_))

    def left(z, inside):
        return bx1 if inside else arc_x(z)
    for za, zb in zip(rows, rows[1:]):
        lob = za >= bz0 - 1e-6 and zb <= bz1 + 1e-6
        xl0, xl1 = left(za, lob), left(zb, lob)
        n = max(1, int(round((LO['x1'] - min(xl0, xl1)) / .6)))
        for i in range(n):
            f0, f1 = i / n, (i + 1) / n
            face('oak', [(xl0 + (LO['x1'] - xl0) * f0, lh, za), (xl0 + (LO['x1'] - xl0) * f1, lh, za),
                         (xl1 + (LO['x1'] - xl1) * f1, lh, zb), (xl1 + (LO['x1'] - xl1) * f0, lh, zb)], hint=(0, 1, 0))
    sz0, sz1, run = LO['z0'], LO['z1'], LO['run']
    vwall('formwork', LO['x1'], zmin, LO['x1'], sz0, fy, lh, (1, 0), .5); vwall('formwork', LO['x1'], sz1, LO['x1'], zmax, fy, lh, (1, 0), .5)
    nst = int(round(LO['h'] / .15))
    for k in range(1, nst):
        y = lh - .15 * k; xa = LO['x1'] + run * (k - 1); xb = xa + run
        vwall('formwork', xa, sz0, xa, sz1, y, y + .15, (1, 0), .5)
        floor_grid('oak', xa, sz0, xb, sz1, y, True, .6)
        for z, hz in ((sz0, -1), (sz1, 1)): face('formwork', [(xa, fy, z), (xb, fy, z), (xb, y, z), (xa, y, z)], hint=(0, 0, hz))
        box('cove', xa + .012, y + .135, (sz0 + sz1) / 2, .02, .012, sz1 - sz0 - .2)        # (a line of light under each nose)
    xe = LO['x1'] + run * (nst - 1); vwall('formwork', xe, sz0, xe, sz1, fy, fy + .15, (1, 0), .5)
    box('cove', xe + .012, fy + .135, (sz0 + sz1) / 2, .02, .012, sz1 - sz0 - .2)
    gx = LO['x1'] - .03
    for (z0_, z1_) in ((zmin + .05, sz0), (sz1, zmax - .05)):
        face('glass', [(gx, lh + .05, z0_), (gx, lh + .05, z1_), (gx, lh + 1.0, z1_), (gx, lh + 1.0, z0_)], hint=(1, 0, 0))
        slab('bronze', gx - .03, z0_, gx + .03, z1_, lh + 1.0, lh + 1.04)
        slab('bronze', gx - .04, z0_, gx + .03, z1_, lh, lh + .05)
    for z in (sz0, sz1): slab('bronze', gx - .03, z - .03, gx + .03, z + .03, lh + .05, lh + 1.0)
    # the sofa, its table and rug, two lamps; the pop art on the round behind; the wheels on their plinths
    S = L.SOFA_G
    rug(S['x'] + 1.2, S['z'], 3.0, 3.6, lh + .004)
    sofa(S['x'], S['z'], S['w'], S['d'], (1, 0), 'leather', lh)
    table(S['x'] + 1.8, S['z'], .7, 1.3, lh, .38, 'nero', 'bronze')
    for z in (S['z'] - 1.85, S['z'] + 1.85):
        lathe('bronze', S['x'], lh, z, [(0, 0), (.14, 0), (.015, .05), (.015, 1.45), (0, 1.45)], 10)
        lathe('glow', S['x'], lh + 1.3, z, [(.2, 0), (.14, .28), (0, .28)], 12); light((S['x'], lh + 1.25, z), 22, .1, (1, .84, .6))
    for k, a_ in enumerate((147.0, 160.0, 208.0)):
        t = math.radians(a_); nx, nz = -cos(t), -sin(t)                                     # (n: facing in, off the wall)
        wx, wz = cx0 + (R - .15) * cos(t), cz + (R - .15) * sin(t)
        dx, dz = -nz, nx; w, hgt, yc = 1.3, 1.3, lh + 1.5
        q = [(wx - dx * w / 2, yc - hgt / 2, wz - dz * w / 2), (wx + dx * w / 2, yc - hgt / 2, wz + dz * w / 2), (wx + dx * w / 2, yc + hgt / 2, wz + dz * w / 2), (wx - dx * w / 2, yc + hgt / 2, wz - dz * w / 2)]
        face(f'gart{k % 3}', q, [(1, 0), (0, 0), (0, 1), (1, 1)], hint=(nx, 0, nz))
        fin('black', wx, wz, dx, dz, -nx, -nz, w + .06, .03, yc - hgt / 2 - .03, yc + hgt / 2 + .03, off=.006, top=True, bottom=True, back=True)
        light((wx + nx * 1.0, yc + .9, wz + nz * 1.0), 16, .06)
    for x, z in L.WHEELS_G:
        lathe('nero', x, lh, z, [(0, 0), (.45, 0), (.45, .12), (0, .12)], 24)
        lathe('cove', x, lh + .123, z, [(.42, 0), (.38, 0)], 24)
        light((x, lh + 1.6, z), 20, .08, (1, .92, .8))
    light((43.6, cy - .5, 40.0), 110, 2.6, (1, .9, .78), 'AREA', 2.6)

    # ---- the lift lobby: marble underfoot at the lounge's level, dark stone walls, two bronze lift doors, its sign
    floor_grid('marble', bx0, bz0, bx1, bz1, lh, True, .6)
    floor_grid('formwork', bx0, bz0, cx0 - R, bz1, cy, False, .6)       # ((v1.7.7) the hall's ceiling takes it from there)
    vwall('walnut', bx0, bz0, bx1, bz0, lh + .12, cy, (0, 1), .6); vwall('walnut', bx0, bz1, bx1, bz1, lh + .12, cy, (0, -1), .6)
    vwall('nero', bx0, bz0, bx0, bz1, lh + .12, cy, (1, 0), .6)
    for (xa, za, xb, zb, nn) in ((bx0, bz0, bx1, bz0, (0, 1)), (bx0, bz1, bx1, bz1, (0, -1)), (bx0, bz0, bx0, bz1, (1, 0))):
        vwall('nero', xa, za, xb, zb, lh, lh + .12, nn, .6)                                   # (a dark stone skirting)
        o1 = .08                                                                           # (a cove of light round the ceiling)
        if xa == xb: za, zb = za + o1, zb - o1                                             # (the corners: the other sides')
        face('cove', [(xa + nn[0] * .005, cy - .006, za + nn[1] * .005), (xb + nn[0] * .005, cy - .006, zb + nn[1] * .005),
                      (xb + nn[0] * o1, cy - .006, zb + nn[1] * o1), (xa + nn[0] * o1, cy - .006, za + nn[1] * o1)], hint=(0, -1, 0))
    for zz, hz in ((bz0, 1), (bz1, -1)):                    # (under the lobby's sides, down to the hall's floor)
        vwall('formwork', bx1 - .3, zz, bx1, zz, fy, lh, (0, hz), .5)
    zc0 = (bz0 + bz1) / 2
    for zc in (zc0 - .62, zc0 + .62):
        slab('bronze', bx0 + .01, zc - .55, bx0 + .07, zc + .55, lh, lh + 2.4)
        slab('black', bx0 + .07, zc - .004, bx0 + .076, zc + .004, lh, lh + 2.4)
        slab('steel', bx0 + .01, zc - .62, bx0 + .1, zc - .55, lh, lh + 2.4); slab('steel', bx0 + .01, zc + .55, bx0 + .1, zc + .62, lh, lh + 2.4)
        slab('steel', bx0 + .01, zc - .62, bx0 + .1, zc + .62, lh + 2.4, lh + 2.5)
    for zb_ in (zc0 - 1.45, zc0 + 1.45):                     # (the call buttons, either side)
        slab('steel', bx0 + .005, zb_ - .07, bx0 + .025, zb_ + .07, lh + 1.0, lh + 1.32)
        box('lamp', bx0 + .03, lh + 1.2, zb_, .012, .05, .05)
    lettering('HOUSE', bx0 + .03, lh + 2.68, zc0, .2, 'sign', facing=(1, 0))
    downlights(bx0 + .5, bz0 + .5, bx1 - .3, bz1 - .5, cy, 1.6, 55)
    light(((bx0 + bx1) / 2, lh + 2.3, zc0), 150, 1.6, (1, .9, .78), 'AREA', 1.6)
    for zz in (bz0 + .3, bz1 - .3): light(((bx0 + bx1) / 2, cy - .15, zz), 25, .2, (1, .86, .66))

    # ---- the name on the south wall, over the bays, lit from the cove under it
    lettering('SONNING HOUSE', (cx0 + cx1) / 2, fy + 2.93, cz + R - .03, .42, 'sign', facing=(0, -1))

    # ---- the door at the foot of the ramp: one bronze panel the game lifts up into the ceiling
    GROUP[0] = 'garage_door'; PIVOT['garage_door'] = ((d0 + d1) / 2, fy, cz - R)
    slab('bronze', d0 + .05, cz - R - .08, d1 - .05, cz - R + .02, fy + .02, fy + 3.0)
    for k in range(1, 6): slab('charcoal', d0 + .05, cz - R - .1, d1 - .05, cz - R - .08, fy + k * .5 - .02, fy + k * .5 + .02)
    GROUP[0] = 'main'
    light(((d0 + d1) / 2, fy + 2.4, cz - R + 3), 110, 1.4, (1, .92, .8), 'AREA', 1.4)
    light(((d0 + d1) / 2, fy + 1.5, cz - R + 2.2), 40, .3, (1, .92, .8))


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


def bake(objs, kind, sky=(.55, .62, .75), sky_k=.5, skip=(), passes=1):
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
    metal = {}
    if kind != 'ao':                                        # (v1.7.7) a diffuse bake of a metal comes out black (it has no diffuse):
        for m in bpy.data.materials:                        # bronze, steel, the tread plate were black in the game. Lit as matt
            bs = m.node_tree.nodes.get('Principled BSDF') if m.use_nodes else None
            if bs and bs.inputs['Metallic'].default_value > 0: metal[m.name] = bs.inputs['Metallic'].default_value; bs.inputs['Metallic'].default_value = 0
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
    for name, v in metal.items(): bpy.data.materials[name].node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = v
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
        for it in range(passes if kind != 'ao' and len(e) else 0):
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
        # (v1.7.7) and in front of the wall's face, not inside the wall (a partition is 8 cm either side of its line, an
        # outside wall 35 cm in from its): the bedrooms' art and the master bath's mirror were hidden in the walls
        for wx0, wz0, wx1, wz1, y0, y1, kind in walls:
            if kind not in ('int', 'ext'): continue
            if along_x and abs(wz0 - wz1) < 1e-6 and min(wx0, wx1) < a1 and max(wx0, wx1) > a0: line, out = wz0, oz
            elif not along_x and abs(wx0 - wx1) < 1e-6 and min(wz0, wz1) < a1 and max(wz0, wz1) > a0: line, out = wx0, ox
            else: continue
            if not (y0 - .05 <= y <= y1 + .05): continue
            d = (plane - line) * out
            if -.01 < d < (.08 if kind == 'int' else .35) - .005:
                print('HUNG INSIDE A WALL', (what, round(x, 2), round(y, 2), round(z, 2)), 'face', round(d, 3), 'from the line of', kind, flush=True); bad.append((what, 'in wall'))
    for b in bad: print('HUNG OVER AN OPENING', b, flush=True)
    for d in L.DOORS:                                # and nothing solid standing in a doorway (or just in front of it)
        dx0, dz0, dx1, dz1, dy0 = d
        for sx, sz, hx, hz, sy0, sy1 in SOLIDS:
            if sy1 < dy0 + .05 or sy0 > dy0 + 2.0: continue
            if (sx - hx, sz - hz, sx + hx, sz + hz) == tuple(L.SAUNA): continue      # (the sauna's own glass door)
            if sx + hx > dx0 and sx - hx < dx1 and sz + hz > dz0 and sz - hz < dz1:
                print('IN A DOORWAY', d, (sx, sz, hx, hz), flush=True); bad.append(('door', d))
    return bad


def audit_flat(label):
    """(v1.7.7) Faces lying in one plane over each other, which the game would draw flickering through each other: the
    same layer (sonning.js TIER: a different layer is drawn a hair nearer and wins cleanly), facing the same way,
    overlapping by more than a few square centimetres. Prints each pair's materials and where."""
    tiers = {}
    for k, names in ((1, 'walnut steel bronze nero charcoal cream white leather cedar brass mirror terracotta soil bark'),
                     (2, 'black velvet blush greige linen paintY baypaint redpaint leaf leaf2 leaf3 olivel blossom paint tread'),
                     (3, 'lamp glow cove poolglow padlight fire screen stars sign art0 art1 art2 art3 gart0 gart1 gart2 skylight')):
        for nme in names.split(): tiers[nme] = k
    F = []
    for (grp, mat), b in BATCH.items():
        V = np.asarray(b['v'], float)
        for f in b['f']:
            P = V[list(f)]
            if len(P) < 3: continue
            n = np.cross(P[1] - P[0], P[2] - P[0])
            if len(P) > 3 and np.dot(n, n) < 1e-14: n = np.cross(P[2] - P[0], P[3] - P[0])
            ln = np.linalg.norm(n)
            if ln < 1e-9: continue
            n = n / ln; F.append((mat, grp, n, float(np.dot(n, P[0])), P))
    buckets = {}
    for i, (mat, grp, n, d, P) in enumerate(F):
        key = (round(n[0] * 40), round(n[1] * 40), round(n[2] * 40), int(np.floor(d / .004)))
        buckets.setdefault(key, []).append(i)
    def poly2(P, n):
        ax = int(np.argmax(np.abs(n))); keep = [k for k in range(3) if k != ax]; return P[:, keep]
    def overlap(A, B):
        for Q in (A, B):
            for i in range(len(Q)):
                e = Q[(i + 1) % len(Q)] - Q[i]; nn = np.array([-e[1], e[0]])
                if np.dot(nn, nn) < 1e-16: continue
                pa, pb = A @ nn, B @ nn
                if pa.max() <= pb.min() + 1e-4 * np.linalg.norm(nn) or pb.max() <= pa.min() + 1e-4 * np.linalg.norm(nn): return 0.0
        lo = np.maximum(A.min(0), B.min(0)); hi = np.minimum(A.max(0), B.max(0))
        return float(np.prod(np.maximum(hi - lo, 0)))
    seen = {}
    for key, ids in buckets.items():
        cand = list(ids)
        for dk in (1,):
            cand += buckets.get((key[0], key[1], key[2], key[3] + dk), [])
        if len(cand) < 2: continue
        for a in range(len(cand)):
            for b2 in range(a + 1, len(cand)):
                i, j = cand[a], cand[b2]
                if i == j: continue
                mi, gi, ni, di, Pi = F[i]; mj, gj, nj, dj, Pj = F[j]
                if abs(di - dj) > .004 or np.dot(ni, nj) < .995: continue
                if tiers.get(mi, 0) != tiers.get(mj, 0) and mi not in ('glass', 'water') and mj not in ('glass', 'water'): continue
                ar = overlap(poly2(Pi, ni), poly2(Pj, ni))
                if ar < .0025: continue
                c = (Pi.mean(0) + Pj.mean(0)) / 2
                k2 = tuple(sorted((mi, mj))) + (round(c[0], 0), round(-c[1], 0), round(c[2], 1))
                if os.getenv('SONNING_AUDIT_DETAIL') and k2 not in seen:   # (the two faces, in game x, y, z)
                    for m_, P_ in ((mi, Pi), (mj, Pj)):
                        G_ = np.stack([P_[:, 0], P_[:, 2], -P_[:, 1]], 1)
                        print('    FACE', m_, 'x %.3f..%.3f y %.3f..%.3f z %.3f..%.3f' % (G_[:, 0].min(), G_[:, 0].max(), G_[:, 1].min(), G_[:, 1].max(), G_[:, 2].min(), G_[:, 2].max()), flush=True)
                seen[k2] = seen.get(k2, 0) + ar
    print('AUDIT', label, len(F), 'faces,', len(seen), 'overlapping pairs', flush=True)
    for k2, ar in sorted(seen.items(), key=lambda t: -t[1])[:400]:
        print('  FLAT', k2[0], k2[1], 'at x %.0f z %.0f y %.1f' % (k2[2], k2[3], k2[4]), 'area %.3f' % ar, flush=True)
    return seen


AUDIT = os.getenv('SONNING_AUDIT', '')
if AUDIT == 'plan':
    # (v1.7.7) the plan only (estate.json: the walls, the furniture you walk round, the boards, the seats), no models built:
    # for the game's tests between bakes. What the last build wrote of the models (the bollards, the cards) is kept
    interior_shell(); rooms(); BATCH.clear()
    est = L.estate(); old = json.loads((OUT / 'estate.json').read_text()) if (OUT / 'estate.json').exists() else {}
    for k in ('bollards', 'cards', 'built'): est[k] = old.get(k)
    (OUT / 'estate.json').write_text(json.dumps(est, separators=(',', ':')) + '\n'); print('plan written'); sys.exit(0)
if AUDIT:
    if AUDIT == 'interior': interior_shell(); rooms(); audit_hung(L.W)
    elif AUDIT == 'garage': garage()
    elif AUDIT == 'house': shell()
    elif AUDIT == 'both': shell(); interior_shell(); rooms()          # ((v1.7.12) the two models against each other: both are drawn)
    audit_flat(AUDIT); sys.exit(0)

light_scales = {}
if ONLY in ('', 'grounds'):
    CARD['on'] = True; grounds(); CARD['on'] = False; objs = build_objects(); bake(objs, 'ao'); export('grounds', objs, compress=True)
if ONLY in ('', 'house'):
    shell(); objs = build_objects(); bake(objs, 'ao'); export('house', objs, compress=True)
if ONLY in ('', 'interior'):
    interior_shell(); rooms(); audit_hung(L.W); objs = build_objects(); light_scales['interior'] = bake(objs, 'light'); export('interior', objs, compress=True)
if ONLY in ('', 'garage'):
    garage(); objs = build_objects(); light_scales['garage'] = bake(objs, 'light', (.02, .02, .025), .2, ('charcoal', 'lamp', 'cove', 'sign', 'glow', 'screen', 'skylight'), passes=3); export('garage', objs, compress=True)
est = L.estate(); est['bollards'] = BOLLARDS or None; est['cards'] = CARDS or None
est['built'] = dict(blender=bpy.app.version_string, samples=SAMPLES, light=light_scales)
prev = OUT / 'estate.json'
if prev.exists() and ONLY:                                  # (one model rebuilt: keep the furniture and bollards the others listed)
    old = json.loads(prev.read_text())
    if not BOLLARDS: est['bollards'] = old.get('bollards')
    if not CARDS: est['cards'] = old.get('cards')
    est['built']['light'] = {**((old.get('built') or {}).get('light') or {}), **light_scales}
    if ONLY not in ('interior',): est['house']['solids'] = old['house'].get('solids', est['house']['solids'])
(OUT / 'estate.json').write_text(json.dumps(est, separators=(',', ':')) + '\n')
print('done')
