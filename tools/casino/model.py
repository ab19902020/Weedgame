"""Kiln & Crown: the gaming hall and the street frontage, built in Blender 5.1+ and exported for the game.

Coordinates in this file are game metres: X right, Y up, +Z towards the entrance (it becomes Blender's -Y).
The hall's light is baked: Cycles renders the chandeliers, downlights, cove strips, table lamps and screens into a
colour per vertex (www/assets/casino/floor.json keeps the scale), so the browser draws a softly lit room with no
real-time lights. The frontage gets baked ambient occlusion instead (the game's own sun lights it).

  blender -b -P tools/casino/model.py            (after python tools/casino/art.py)
  KILN_SAMPLES=32 for a quick bake; KILN_ONLY=hall|frontage to build one."""
import bpy, bmesh, json, math, os, shutil, subprocess, time
import numpy as np
from pathlib import Path
from math import cos, sin, pi, sqrt
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'www/assets/casino'; OUT.mkdir(parents=True, exist_ok=True)
TEX = Path(__file__).parent / 'textures'
if bpy.app.version < (5, 1, 0) and not os.getenv('KILN_PREVIEW'): raise RuntimeError('Use Blender 5.1 or newer')
SAMPLES = int(os.getenv('KILN_SAMPLES', '160'))
ONLY = os.getenv('KILN_ONLY', '')
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------------------------------------------------------------------------------------------------------------------
# materials: (base colour, metallic, roughness, emission colour, emission strength, texture, tile metres (u, v))
MATS = {}
SPEC = {
    # hall
    'carpet':   ((1, 1, 1), 0, .95, None, 0, 'carpet.jpg', (2.2, 2.2)),
    'marble':   ((1, 1, 1), 0, .22, None, 0, 'marble.jpg', (1.8, 1.8)),
    'nero':     ((1, 1, 1), 0, .18, None, 0, 'nero.jpg', (1.4, 1.4)),
    'walnut':   ((1, 1, 1), 0, .42, None, 0, 'walnut.jpg', (1.1, 1.1)),
    'silk':     ((1, 1, 1), 0, .8, None, 0, 'silk.jpg', (1.3, 1.3)),
    'amber':    ((1, 1, 1), 0, .3, (1, 1, 1), 1.6, 'amber.jpg', (1.2, 1.2)),
    'brass':    ((.78, .56, .28), 1, .28, None, 0, None, (1, 1)),
    'bronze':   ((.36, .22, .12), 1, .38, None, 0, None, (1, 1)),
    'copper':   ((.75, .38, .22), 1, .32, None, 0, None, (1, 1)),
    'chrome':   ((.8, .8, .82), 1, .12, None, 0, None, (1, 1)),
    'mirror':   ((.75, .7, .66), 1, .04, None, 0, None, (1, 1)),
    'leather':  ((.035, .022, .018), 0, .45, None, 0, None, (1, 1)),
    'velvet':   ((.36, .045, .075), 0, .82, None, 0, None, (1, 1)),
    'teal':     ((.03, .2, .19), 0, .8, None, 0, None, (1, 1)),
    'lacquer':  ((.018, .016, .02), 0, .22, None, 0, None, (1, 1)),
    'plaster':  ((.16, .085, .1), 0, .9, None, 0, None, (1, 1)),
    'cream':    ((.72, .64, .5), 0, .7, None, 0, None, (1, 1)),
    'glass':    ((.5, .62, .62), 0, .04, None, 0, None, (1, 1)),
    'crystal':  ((.95, .97, 1), 0, .03, (1, .9, .75), .6, None, (1, 1)),
    'ivory':    ((.86, .8, .68), 0, .4, None, 0, None, (1, 1)),
    'chipred':  ((.62, .06, .08), 0, .45, None, 0, None, (1, 1)),
    'chipblue': ((.08, .22, .55), 0, .45, None, 0, None, (1, 1)),
    'chipgreen': ((.06, .38, .18), 0, .45, None, 0, None, (1, 1)),
    'leaf':     ((.04, .17, .06), 0, .65, None, 0, None, (1, 1)),
    'bottle':   ((.12, .3, .16), 0, .1, None, 0, None, (1, 1)),
    'spirit':   ((.55, .28, .08), 0, .1, None, 0, None, (1, 1)),
    'goldlight': ((1, .72, .4), 0, .5, (1, .68, .36), 6, None, (1, 1)),
    'downlight': ((1, .9, .78), 0, .5, (1, .86, .7), 18, None, (1, 1)),
    'tealglow': ((.2, .9, .8), 0, .5, (.16, .86, .76), 4, None, (1, 1)),
    'redglow':  ((1, .2, .2), 0, .5, (1, .16, .14), 5, None, (1, 1)),
    'mirrorglow': ((1, .8, .6), 0, .2, (.9, .62, .4), 1.0, None, (1, 1)),
    'diffuser': ((1, .9, .75), 0, .5, (1, .86, .68), 2.5, None, (1, 1)),
    'roulette': ((1, 1, 1), 0, .95, None, 0, 'roulette.png', None),
    'blackjack': ((1, 1, 1), 0, .95, None, 0, 'blackjack.png', None),
    'poker':    ((1, 1, 1), 0, .95, None, 0, 'poker.png', None),
    'baccarat': ((1, 1, 1), 0, .95, None, 0, 'baccarat.png', None),
    'wheel':    ((1, 1, 1), 0, .3, None, 0, 'wheel.png', None),
    # frontage
    'limestone': ((1, 1, 1), 0, .85, None, 0, 'limestone.jpg', (2, 2)),
    'granite':  ((1, 1, 1), 0, .35, None, 0, 'granite.jpg', (1.5, 1.5)),
    'interior': ((.1, .1, .1), 0, .05, (1, 1, 1), .7, 'interior.jpg', None),
    'darkglass': ((.04, .06, .07), 0, .05, None, 0, None, (1, 1)),
    'bulb':     ((1, .85, .6), 0, .3, (1, .8, .5), 9, None, (1, 1)),
    'redcarpet': ((.42, .03, .05), 0, .9, None, 0, None, (1, 1)),
    'roof':     ((.11, .11, .12), 0, .95, None, 0, None, (1, 1)),
    'paving':   ((1, 1, 1), 0, .6, None, 0, 'granite.jpg', (1.2, 1.2)),
    'soffit':   ((.08, .05, .06), 0, .8, None, 0, None, (1, 1)),
    'metalgrey': ((.25, .26, .27), .8, .45, None, 0, None, (1, 1)),
    'daylight': ((.85, .88, .92), 0, .5, (.85, .9, 1), 2.0, None, (1, 1)),
}
SCREENS = ['prism', 'corsair', 'lunar', 'orchard', 'draw']
for k in SCREENS: SPEC[k] = ((.06, .06, .06), 0, .15, (1, 1, 1), 1.25, k + '.png', None)
TRANSPARENT = {'glass': .22, 'darkglass': .7, 'crystal': .55}
IMAGES = {}


def material(name):
    if name in MATS: return MATS[name]
    col, metal, rough, ecol, estr, tex, tile = SPEC[name]
    m = bpy.data.materials.new(name); m.diffuse_color = (*col, 1)
    nt = m.node_tree; bs = nt.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*col, 1)
    bs.inputs['Metallic'].default_value = metal; bs.inputs['Roughness'].default_value = rough
    if tex:
        if tex not in IMAGES: IMAGES[tex] = bpy.data.images.load(str(TEX / tex))
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = IMAGES[tex]
        nt.links.new(n.outputs['Color'], bs.inputs['Base Color'])
        if estr: nt.links.new(n.outputs['Color'], bs.inputs['Emission Color'])
    if estr:
        if not tex: bs.inputs['Emission Color'].default_value = (*ecol, 1)
        bs.inputs['Emission Strength'].default_value = estr
    if name in TRANSPARENT:
        bs.inputs['Alpha'].default_value = TRANSPARENT[name]
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    MATS[name] = m
    return m


# ---------------------------------------------------------------------------------------------------------------------
# geometry, gathered per (group, material) and turned into one mesh each
BATCH = {}
GROUP = ['main']           # the current group ('main', or a node the game moves, e.g. a roulette wheel)
PIVOT = {}


def V3(p): return np.asarray(p, np.float64)


def face(mat, pts, uv=None, hint=None, smooth=False):
    """One polygon (game coordinates). hint: a vector the face's normal should point along (it is turned over if not)."""
    pts = [tuple(map(float, p)) for p in pts]
    if hint is not None and len(pts) >= 3:
        a, b, c = V3(pts[0]), V3(pts[1]), V3(pts[2])
        n = np.cross(b - a, c - a)
        if np.dot(n, n) < 1e-18 and len(pts) > 3: n = np.cross(c - a, V3(pts[3]) - a)
        if np.dot(n, V3(hint)) < 0:
            pts = pts[::-1]
            if uv: uv = uv[::-1]
    if uv is None: uv = auto_uv(mat, pts)
    b = BATCH.setdefault((GROUP[0], mat), dict(v=[], f=[], uv=[], sm=[]))
    o = len(b['v'])
    b['v'].extend((x, -z, y) for x, y, z in pts)
    b['f'].append(tuple(range(o, o + len(pts)))); b['uv'].extend(uv); b['sm'].append(smooth)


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


def poly(mat, pts, center=None, smooth=False, uv=None):
    """A polygon whose normal points away from `center` (default: oriented as given)."""
    if center is None: face(mat, pts, uv, smooth=smooth); return
    c = np.mean(np.array(pts, float), 0)
    face(mat, pts, uv, hint=c - V3(center), smooth=smooth)


def box(mat, x, y, z, w, h, d, r=0.0, top=True, bottom=True):
    """A box centred at (x, y, z), its edges chamfered by r."""
    a, b, c = w / 2, h / 2, d / 2; C = (x, y, z)
    if r < .015 or min(w, h, d) < .05: r = 0                 # small parts: a chamfer nobody sees isn't worth drawing
    if r <= 0:
        p = [(x + i * a, y + j * b, z + k * c) for i, j, k in [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]]
        for ids, ok in [((0, 3, 2, 1), 1), ((4, 5, 6, 7), 1), ((0, 4, 7, 3), 1), ((5, 1, 2, 6), 1), ((3, 7, 6, 2), top), ((0, 1, 5, 4), bottom)]:
            if ok: poly(mat, [p[i] for i in ids], C)
        return
    r = min(r, a * .49, b * .49, c * .49)
    def P(sx, sy, sz, which):
        e = [a - r, b - r, c - r]; e[which] = [a, b, c][which]
        return (x + sx * e[0], y + sy * e[1], z + sz * e[2])
    S = (-1, 1)
    for ax in range(3):                                     # the six faces
        for s in S:
            if ax == 1 and ((s > 0 and not top) or (s < 0 and not bottom)): continue
            q = []
            for u, v in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
                sg = [0, 0, 0]; sg[ax] = s; o = [i for i in range(3) if i != ax]; sg[o[0]] = u; sg[o[1]] = v
                q.append(P(*sg, ax))
            poly(mat, q, C, smooth=False)
    for ax in range(3):                                     # the twelve chamfers, along each axis
        o = [i for i in range(3) if i != ax]
        for s1 in S:
            for s2 in S:
                q = []
                for t in (-1, 1):
                    for which in (o[0], o[1]) if t < 0 else (o[1], o[0]):
                        sg = [0, 0, 0]; sg[ax] = t; sg[o[0]] = s1; sg[o[1]] = s2
                        q.append(P(*sg, which))
                poly(mat, q, C)
    for sx in S:                                            # the eight corners
        for sy in S:
            for sz in S: poly(mat, [P(sx, sy, sz, 0), P(sx, sy, sz, 1), P(sx, sy, sz, 2)], C)


def lathe(mat, x, y, z, prof, n=24, sx=1.0, sz=1.0, a0=0.0, a1=2 * pi, smooth=True, uvfn=None):
    """Revolve a profile [(r, h), ...] (bottom-centre, out, up the side, in over the top) about the vertical at (x, z)."""
    full = abs(a1 - a0 - 2 * pi) < 1e-6
    ang = [a0 + (a1 - a0) * i / n for i in range(n + 1)]
    for i in range(n):
        t0, t1 = ang[i], ang[i + 1]
        for (r0, h0), (r1, h1) in zip(prof, prof[1:]):
            dr, dh = r1 - r0, h1 - h0
            if abs(dr) < 1e-9 and abs(dh) < 1e-9: continue
            def P(t, r, h): return (x + r * cos(t) * sx, y + h, z + r * sin(t) * sz)
            tm = (t0 + t1) / 2
            hint = (cos(tm) * sx * dh, -dr, sin(tm) * sz * dh)
            if r0 < 1e-9: pts = [P(t0, r0, h0), P(t1, r1, h1), P(t0, r1, h1)]
            elif r1 < 1e-9: pts = [P(t0, r0, h0), P(t1, r0, h0), P(t0, r1, h1)]
            else: pts = [P(t0, r0, h0), P(t1, r0, h0), P(t1, r1, h1), P(t0, r1, h1)]
            uv = [uvfn(p) for p in pts] if uvfn else None
            face(mat, pts, uv, hint=hint, smooth=smooth)
    return full


def sweep(mat, path, prof, center, closed=False, smooth=True, cap=True):
    """Sweep a profile [(out, up), ...] (counter-clockwise, closed) along a path [(x, y, z), ...] in plan.
    `out` points away from `center` (x, z)."""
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
    rng = range(N if closed else N - 1)
    pr = list(prof) + [prof[0]]
    for i in rng:
        j = (i + 1) % N
        for (o0, h0), (o1, h1) in zip(pr, pr[1:]):
            q = [path[i] + frames[i] * o0 + up * h0, path[j] + frames[j] * o0 + up * h0,
                 path[j] + frames[j] * o1 + up * h1, path[i] + frames[i] * o1 + up * h1]
            om = (frames[i] + frames[j]) / 2
            face(mat, q, hint=om * (h1 - h0) - up * (o1 - o0), smooth=smooth)
    if cap and not closed and N > 1:
        for i, d in ((0, path[0] - path[1]), (N - 1, path[-1] - path[-2])):
            face(mat, [path[i] + frames[i] * o + up * h for o, h in prof], hint=d)


def extrude(mat, pts, y0, y1, side=None, top_uv=None, cap_mat=None, center=None, smooth_sides=False):
    """A prism from a plan polygon [(x, z), ...] between heights y0 and y1."""
    c = center or (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
    n = len(pts)
    for i in range(n):
        (xa, za), (xb, zb) = pts[i], pts[(i + 1) % n]
        mx, mz = (xa + xb) / 2 - c[0], (za + zb) / 2 - c[1]
        face(side or mat, [(xa, y0, za), (xb, y0, zb), (xb, y1, zb), (xa, y1, za)], hint=(mx, 0, mz), smooth=smooth_sides)
    top = [(x, y1, z) for x, z in pts]
    face(cap_mat or mat, top, [top_uv(p) for p in top] if top_uv else None, hint=(0, 1, 0))
    face(mat, [(x, y0, z) for x, z in pts], hint=(0, -1, 0))


def grid(mat, o, du, dv, nu, nv, hint, uvfn=None, smooth=False):
    """A flat panel split into nu x nv cells (so the bake has vertices to put light on)."""
    o, du, dv = V3(o), V3(du), V3(dv)
    for i in range(nu):
        for j in range(nv):
            q = [o + du * (i / nu) + dv * (j / nv), o + du * ((i + 1) / nu) + dv * (j / nv),
                 o + du * ((i + 1) / nu) + dv * ((j + 1) / nv), o + du * (i / nu) + dv * ((j + 1) / nv)]
            face(mat, q, [uvfn(p) for p in q] if uvfn else None, hint=hint, smooth=smooth)


def wall(mat, x0, z0, x1, z1, y0, y1, inward, cell=.6):
    """A vertical panel from (x0, z0) to (x1, z1), its face towards `inward` (a plan direction)."""
    L = math.hypot(x1 - x0, z1 - z0)
    grid(mat, (x0, y0, z0), (x1 - x0, 0, z1 - z0), (0, y1 - y0, 0), max(1, round(L / cell)), max(1, round((y1 - y0) / cell)), (inward[0], 0, inward[1]))


def ellipse_path(cx, y, cz, rx, rz, n, t0=0.0, t1=2 * pi):
    return [(cx + rx * cos(t0 + (t1 - t0) * i / n), y, cz + rz * sin(t0 + (t1 - t0) * i / n)) for i in range(n + 1)]


FONT = None


def lettering(body, x, y, z, size, mat='goldlight', facing=1, depth=.02, spacing=1.0, rot_y=0.0):
    """Extruded lettering standing up at (x, y, z), reading towards +Z (facing=1) or -Z (facing=-1)."""
    global FONT
    if FONT is None:
        f = next(Path('/usr/share/fonts').rglob('Caladea-Bold.ttf'), None)
        FONT = bpy.data.fonts.load(str(f)) if f else None
    c = bpy.data.curves.new(body, 'FONT'); c.body = body; c.align_x = 'CENTER'; c.align_y = 'CENTER'
    c.size = size; c.extrude = depth; c.resolution_u = 4; c.space_character = spacing
    if FONT: c.font = FONT
    c.materials.append(material(mat))
    o = bpy.data.objects.new(body[:20], c); bpy.context.collection.objects.link(o)
    o.location = (x, -z, y); o.rotation_euler = (pi / 2, 0, (0 if facing > 0 else pi) + rot_y)
    o['kiln_group'] = GROUP[0]
    return o


# ---------------------------------------------------------------------------------------------------------------------
# furniture shared by the hall
def chair(x, z, back=1, mat='velvet'):
    """A casino stool: weighted brass base, gas column, button-tufted seat and a curved, channel-stitched back."""
    lathe('lacquer', x, 0, z, [(0, 0), (.3, 0), (.29, .04), (.08, .1), (0, .1)], 12)
    lathe('brass', x, 0, z, [(.04, .08), (.04, .5), (.0, .5)], 8)
    lathe('brass', x, 0, z, [(.2, .25), (.21, .27), (.2, .29)], 12, smooth=True)          # foot ring
    lathe(mat, x, 0, z, [(0, .5), (.3, .5), (.35, .55), (.355, .63), (.31, .69), (0, .71)], 16)
    lathe('brass', x, 0, z, [(.35, .545), (.365, .57), (.35, .595)], 16)
    # the back: a curved upholstered band, piped in brass
    path = [(x + .33 * sin(t), .72, z + back * .33 * cos(t)) for t in np.linspace(-1.0, 1.0, 7)]
    prof = [(-.04, 0), (.04, 0), (.05, .04), (.05, .3), (0, .375), (-.05, .3), (-.05, .04)]
    sweep(mat, path, prof, (x, z))
    sweep('brass', [(px, py + .37, pz) for px, py, pz in path], [(-.012, 0), (.012, 0), (0, .014)], (x, z))


def chip_stack(x, y, z, n, mat):
    lathe(mat, x, y, z, [(0, 0), (.02, 0), (.02, .0033 * n), (0, .0033 * n)], 8, smooth=False)


def plant(x, z, s=1.0):
    lathe('nero', x, 0, z, [(0, 0), (.32 * s, 0), (.38 * s, .55 * s), (.36 * s, .6 * s), (0, .6 * s)], 20)
    lathe('brass', x, 0, z, [(.37 * s, .5 * s), (.39 * s, .5 * s), (.39 * s, .54 * s), (.37 * s, .54 * s)], 20)
    lathe('walnut', x, 0, z, [(0, .55 * s), (.035, .55 * s), (.03, 1.7 * s), (0, 1.7 * s)], 6)
    rng = np.random.default_rng(int(abs(x * 13 + z * 7)))
    for k in range(11):                                     # palm fronds: drooping leaves
        a = k * 2.4 + rng.random() * .3; L = (.7 + .3 * rng.random()) * s
        base = V3((x, 1.65 * s, z)); d = V3((cos(a), 0, sin(a)))
        side = V3((-sin(a), 0, cos(a)))
        pts = [base + d * (L * t) + V3((0, (.25 * t - .55 * t * t) * s, 0)) for t in np.linspace(0, 1, 6)]
        for i in range(5):
            w0, w1 = .09 * s * sin(pi * (i / 5) ** .8 + .25), .09 * s * sin(pi * ((i + 1) / 5) ** .8 + .25)
            q = [pts[i] - side * w0, pts[i + 1] - side * w1, pts[i + 1] + side * w1, pts[i] + side * w0]
            face('leaf', q, hint=(0, 1, 0)); face('leaf', q[::-1], hint=(0, -1, 0))


# ---------------------------------------------------------------------------------------------------------------------
STATIONS = []; SOLIDS = []; LIGHTS = []


def obstacle(x, z, w, d): SOLIDS.append([x, z, w / 2, d / 2])
def station(kind, x, z): STATIONS.append(dict(kind=kind, x=x, z=z))
def light(kind, loc, power, size=1.0, colour=(1, .82, .62), size_y=None, rot=(0, 0, 0)):
    LIGHTS.append((kind, loc, power, size, colour, size_y, rot))


def cabinet(x, z, kind):
    """A modern upright video slot: curved crown, 32-inch screen, LED edge light, a lit button deck and a stool."""
    box('lacquer', x, .06, z, 1.12, .12, .84, .02)                                   # plinth
    box('brass', x, .135, z, 1.13, .03, .85, .01)
    box('lacquer', x, .6, z - .04, 1.08, .95, .74, .04)                              # lower cabinet
    box('teal', x, .58, z + .34, .9, .5, .03, .01)                                   # belly glass
    box('lacquer', x, 1.12, z + .12, 1.1, .1, .62, .03)                              # button deck
    for j in range(5):
        box('tealglow' if j == 4 else 'goldlight', x - .36 + j * .18, 1.175, z + .3, .09, .016, .06, .004, bottom=False)
    # main screen, leaning back 10 degrees, framed in polished black and brass
    sy, sz, t = 1.62, z - .02, .17
    box('lacquer', x, sy, sz - .1, 1.1, 1.0, .3, .04)
    def sc(cx, cy, cz, w, h, k, mat, lean):
        c, s = cos(lean), sin(lean)
        P = lambda u, v: (cx + u * w / 2, cy + v * h / 2 * c, cz + .06 + v * h / 2 * -s)
        face(mat, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], [(0, 0), (1, 0), (1, 1), (0, 1)] if k else None, hint=(0, s, c))
    sc(x, sy, sz, 1.04, .94, 0, 'brass', .17)
    sc(x, sy, sz + .004, .96, .86, 1, kind, .17)
    for dx in (-.56, .56):
        box('tealglow', x + dx, 1.25, z + .05, .025, 1.95, .04, .008)               # LED edge strips
    # crown: an arched topper with the game's art, lit from within
    box('lacquer', x, 2.3, z - .12, 1.1, .36, .5, .05)
    lathe('lacquer', x, 2.48, z - .12, [(.55, 0), (.55, .02), (.42, .2), (0, .26)], 12, sx=1, sz=.45)
    sc(x, 2.3, z + .07, .9, .28, 1, kind, 0)
    box('goldlight', x, 2.495, z - .12, 1.08, .02, .48, .005)
    chair(x, z + 1); station(kind, x, z + 1.85)


def d_table(x, z, kind):
    """Blackjack, baccarat and three card poker: a kidney table, dealer on the straight side, padded leather rail."""
    w, zs, rz = 3.7, z - .95, 1.95; rx = w / 2
    box('lacquer', x, .42, z - .25, 1.7, .8, .8, .05); box('brass', x, .06, z - .25, 1.9, .06, 1.0, .02)
    pts = [(x + rx * cos(t), zs + rz * sin(t)) for t in np.linspace(0, pi, 33)]
    extrude('walnut', pts, .84, .96, smooth_sides=True)                                 # the apron
    # felt top: rings of the half-ellipse, so the light pooled on it has vertices to sit on
    uv = lambda p: ((p[0] - (x - rx)) / w, (p[2] - zs) / rz * 0 + 1 - (p[2] - zs) / rz)
    K, T = 4, 28
    for k in range(K):
        s0, s1 = k / K, (k + 1) / K
        for i in range(T):
            t0, t1 = pi * i / T, pi * (i + 1) / T
            P = lambda s, t: (x + rx * .97 * s * cos(t), .965, zs + .02 + (rz - .05) * s * sin(t))
            q = [P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)] if k else [P(s0, t0), P(s1, t0), P(s1, t1)]
            face(kind, q, [uv(p) for p in q], hint=(0, 1, 0))
    # the padded rail along the arc and a lacquered edge on the dealer's side
    path = [(x + (rx - .05) * cos(t), .965, zs + (rz - .05) * sin(t)) for t in np.linspace(0, pi, 41)]
    sweep('leather', path, [(-.06, -.03), (.07, -.03), (.11, .01), (.11, .05), (.08, .085), (.02, .1), (-.04, .09), (-.07, .05), (-.08, .01)], (x, zs))
    box('lacquer', x, .965, zs + .01, w, .06, .06, .02)
    box('lacquer', x, .985, zs + .2, .9, .03, .3, .01)                               # chip float
    for i, m in enumerate(['chipred', 'ivory', 'chipblue', 'lacquer', 'chipgreen', 'chipred', 'ivory', 'chipblue']):
        chip_stack(x - .36 + i * .1, 1.0, zs + .2, 9 + (i * 5) % 7, m)
    box('lacquer', x + .9, 1.03, zs + .25, .2, .13, .34, .02)                       # card shoe
    box('ivory', x + .9, 1.06, zs + .42, .12, .05, .02, .004)
    for j in range(5):                                                               # cards dealt to spots
        a = pi * (.18 + .64 * j / 4); cx, cz = x + rx * .7 * cos(a), zs + rz * .6 * sin(a)
        box('ivory', cx, .975, cz, .065, .004, .09, .001); box('ivory', cx + .03, .979, cz + .01, .065, .004, .09, .001)
    for offset in (-1, 0, 1): chair(x + offset, z + 1.47, -1 if False else 1)
    obstacle(x, z + .35, w, 2.85); station(kind, x, z + 2.45)
    light('AREA', (x, 3.55, z + .1), 700, 2.4, (1, .88, .72), 1.2)


def roulette_table(x, z, idx):
    w, d = 4.5, 1.95
    box('lacquer', x - .9, .42, z, 1.2, .8, .9, .05); box('lacquer', x + 1.1, .42, z, 1.8, .8, .9, .05)
    box('brass', x, .06, z, 4.0, .06, 1.1, .02)
    box('walnut', x, .9, z, w, .14, d, .05)
    uv = lambda p: ((p[0] - (x - w / 2)) / w, 1 - (p[2] - (z - d / 2)) / d)
    grid('roulette', (x - w / 2 + .06, .975, z - d / 2 + .06), (w - .12, 0, 0), (0, 0, d - .12), 9, 4, (0, 1, 0), uv)
    # padded rail round the whole table
    rr = [(x - w / 2 + .06, z - d / 2 + .06), (x + w / 2 - .06, z - d / 2 + .06), (x + w / 2 - .06, z + d / 2 - .06), (x - w / 2 + .06, z + d / 2 - .06)]
    path = []; cr = .14
    for i, (cx, cz) in enumerate(rr):                                                # rounded corners
        sx, sz = (1 if i in (1, 2) else -1), (1 if i in (2, 3) else -1)
        a0 = [pi * 1.0, pi * 1.5, 0, pi * .5][i]
        for t in np.linspace(a0, a0 + pi / 2, 5): path.append((cx - sx * cr + cr * cos(t), .975, cz - sz * cr + cr * sin(t)))
    sweep('leather', path, [(-.06, -.03), (.07, -.03), (.1, .01), (.1, .05), (.07, .08), (.01, .09), (-.05, .07), (-.07, .03)], (x, z), closed=True)
    # the wheel: a walnut bowl with a brass ball track; the rotor turns (its own node, kiln_wheel_N)
    wx = x - w * .31
    lathe('walnut', wx, .97, z, [(0, 0), (.6, 0), (.62, .1), (.6, .2), (.55, .215), (.5, .19), (.43, .14), (.41, .1), (0, .1)], 40)
    lathe('brass', wx, .97, z, [(.5, .19), (.55, .215), (.55, .225), (.5, .2)], 40)
    GROUP[0] = 'kiln_wheel_%d' % idx; PIVOT[GROUP[0]] = (wx, 1.07, z)
    R = .4
    wuv = lambda p: (.5 + (p[0] - wx) / (2 * R), .5 - (p[2] - z) / (2 * R))
    lathe('wheel', wx, 1.07, z, [(R, 0), (R * .55, .012), (0, .02)], 37, uvfn=wuv, smooth=False)
    lathe('lacquer', wx, 1.07, z, [(0, -.02), (R, -.02), (R, 0)], 37)
    for i in range(37):                                                             # pocket frets
        a = (-90 + (i + .5) * 360 / 37) * pi / 180; a = -a
        cx, cz = wx + .245 * cos(a), z + .245 * sin(a)
        ln = .06; px, pz = cos(a), sin(a)
        q = [(cx - px * ln / 2, 1.088, cz - pz * ln / 2), (cx + px * ln / 2, 1.088, cz + pz * ln / 2), (cx + px * ln / 2, 1.105, cz + pz * ln / 2), (cx - px * ln / 2, 1.105, cz - pz * ln / 2)]
        face('brass', q, hint=(-pz, 0, px)); face('brass', q[::-1], hint=(pz, 0, -px))
    lathe('brass', wx, 1.07, z, [(0, .02), (.11, .02), (.09, .05), (.035, .07), (.025, .13), (.04, .15), (0, .17)], 20)  # turret
    for k in range(4):
        a = k * pi / 2
        box('brass', wx + .09 * cos(a), 1.16, z + .09 * sin(a), .14 * abs(cos(a)) + .02, .015, .14 * abs(sin(a)) + .02, .005)
    lathe('ivory', wx + .25, 1.1, z, [(0, 0), (.011, .002), (.014, .011), (.011, .02), (0, .022)], 10)
    GROUP[0] = 'main'
    lathe('brass', x + .45, .99, z - .55, [(0, 0), (.03, 0), (.025, .06), (.05, .09), (0, .1)], 12)   # dolly
    for j in range(7):
        for h in range(3 + j % 3): chip_stack(x + .9 + j * .09, .98 + h * .0, z - .62, 6 + h * 2, ['chipred', 'ivory', 'chipblue', 'chipgreen'][j % 4])
    for offset in (-1, 0, 1): chair(x + offset + .3, z + 1.47)
    obstacle(x, z + .35, w, 2.85); station('roulette', x, z + 2.45)
    light('AREA', (x, 3.55, z + .1), 800, 3.2, (1, .88, .72), 1.2)


def chandelier(x, z, rx, rz):
    """A three-tier ring chandelier: brass hoops, a lit inner band and cascades of cut-crystal drops."""
    top = 6.25
    sweep('plaster', ellipse_path(x, top - .02, z, rx + .5, rz + .45, 56, 0, 2 * pi)[:-1], [(-.05, -.12), (.25, -.12), (.25, 0), (-.05, 0)], (x, z), closed=True)
    sweep('goldlight', ellipse_path(x, top - .14, z, rx + .55, rz + .5, 56)[:-1], [(-.03, 0), (.03, 0), (.03, .02), (-.03, .02)], (x, z), closed=True)
    for k, (s, y) in enumerate([(1, 5.55), (.72, 5.35), (.44, 5.15)]):
        ring = ellipse_path(x, y, z, rx * s, rz * s, 36)[:-1]
        sweep('brass', ring, [(-.05, -.04), (.05, -.04), (.05, .05), (-.05, .05)], (x, z), closed=True)
        sweep('goldlight', [(px, py - .045, pz) for px, py, pz in ring], [(-.035, 0), (.035, 0), (.035, .01), (-.035, .01)], (x, z), closed=True)
        n = int(30 * s) + 6
        for i in range(n):
            t = 2 * pi * (i + .5 * k) / n; px, pz = x + rx * s * cos(t), z + rz * s * sin(t)
            L = .32 + .12 * ((i + k) % 3)
            lathe('crystal', px, y - .05 - L, pz, [(0, 0), (.024, .06), (0, L)], 4, smooth=False)
    for t in (0, pi / 2, pi, 3 * pi / 2):                                          # hangers
        px, pz = x + rx * cos(t), z + rz * sin(t)
        box('brass', px, 5.9, pz, .012, .7, .012)
    light('AREA', (x, 5.0, z), 650, 2.0 * rx, (1, .8, .58), 2.0 * rz)
    light('POINT', (x, 5.5, z), 120, .3, (1, .75, .5))


def bar(x, label):
    """A long bar: a backlit honey onyx front, black marble top, brass foot rail and a mirrored, lit back bar."""
    z0 = -16.65
    box('amber', x, .62, z0 + .48, 10, 1.1, .06, .01)                                 # backlit onyx front
    for dx in np.linspace(-5, 5, 11): box('brass', x + dx, .62, z0 + .52, .05, 1.14, .04, .01)
    box('lacquer', x, .6, z0, 10, 1.2, .9, .03)
    box('nero', x, 1.23, z0, 10.3, .07, 1.25, .02)
    box('brass', x, 1.18, z0 + .62, 10.32, .04, .03, .01)
    sweep('brass', [(x - 5, .18, z0 + .78), (x + 5, .18, z0 + .78)], [(-.02, -.02), (.02, -.02), (.02, .02), (-.02, .02)], (x, z0 - 5))
    obstacle(x, z0, 10.3, 1.35)
    # back bar
    box('walnut', x, .5, -20.5, 9.6, 1.0, .6, .02); box('nero', x, 1.02, -20.5, 9.8, .05, .66, .01)
    wall('mirrorglow', x - 4.6, -20.78, x + 4.6, -20.78, 1.1, 3.4, (0, 1), 1.2)
    for h in (1.55, 2.2, 2.85):
        box('nero', x, h, -20.55, 9.2, .04, .42, .01); box('goldlight', x, h - .03, -20.36, 9.2, .012, .012)
        for j in range(22):
            bx = x - 4.3 + j * .41 + (.08 if h > 2 else 0)
            m = ['bottle', 'spirit', 'glass'][(j + int(h * 10)) % 3]
            lathe(m, bx, h + .02, -20.55, [(.04, 0), (.04, .2), (.014, .26), (.012, .32), (0, .32)], 6)
    for j in range(5): chair(x - 3.6 + j * 1.8, -15.5); obstacle(x - 3.6 + j * 1.8, -15.5, .8, .8)
    lettering(label, x, 3.85, -20.62, .5)
    for dx in np.linspace(-4, 4, 5):                                                # pendant lamps over the bar
        lathe('brass', x + dx, 2.4, z0, [(0, 0), (.16, 0), (.14, .18), (.03, .26), (0, .26)], 16)
        lathe('goldlight', x + dx, 2.395, z0, [(0, 0), (.13, 0), (0, .01)], 16)
        box('brass', x + dx, 4.3, z0, .01, 3.6, .01)
        light('POINT', (x + dx, 2.3, z0), 60, .1)
    light('AREA', (x, 3.0, -20.0), 300, 9, (1, .75, .5), .6, rot=(-.6, 0, 0))


def hall():
    W, D, H = 62, 42, 6.25
    # floor: carpet on the gaming floor; marble in the lobby, round the walls and under the bars and stage
    cell = .5
    def marble(x, z):
        if abs(x) > 29.6 or abs(z) > 19.6: return True                                # perimeter band
        if z > 13.2 and abs(x) < 13.5: return True                                  # lobby
        if z < -14.6 and (abs(x) > 16 or abs(x) < 7.6): return True                   # bars and stage
        return False
    for i in range(int(W / cell)):
        for j in range(int(D / cell)):
            x0, z0 = -W / 2 + i * cell, -D / 2 + j * cell
            m = 'marble' if marble(x0 + cell / 2, z0 + cell / 2) else 'carpet'
            face(m, [(x0, 0, z0), (x0 + cell, 0, z0), (x0 + cell, 0, z0 + cell), (x0, 0, z0 + cell)], hint=(0, 1, 0))
    for zz in (13.2, -14.6):                                                        # brass inlay at the carpet's edge
        box('brass', 0, .003, zz, 27 if zz > 0 else 15.2, .006, .05)
    # walls: walnut wainscot, a brass rail, silk panels between walnut pilasters, cornice with a cove light
    for (x0, z0, x1, z1, n) in [(-31, -21, 31, -21, (0, 1)), (31, 21, -31, 21, (0, -1)), (-31, 21, -31, -21, (1, 0)), (31, -21, 31, 21, (-1, 0))]:
        inset = .0
        wall('walnut', x0, z0, x1, z1, 0, 1.15, n, .8)
        wall('silk', x0, z0, x1, z1, 1.15, 5.2, n, .8)
        wall('walnut', x0, z0, x1, z1, 5.2, H, n, .8)
    for z in (-20.95, 20.95):
        box('brass', 0, 1.17, z, 62, .05, .06, .01); box('walnut', 0, 5.25, z - .1 * np.sign(z), 62, .2, .3, .03)
        box('goldlight', 0, 5.38, z - .23 * np.sign(z), 61.4, .03, .03)
        for x in np.arange(-30, 31, 3):
            if abs(x) < 3 and z > 0: continue
            box('walnut', x, 2.6, z - .07 * np.sign(z), .5, 5.2, .14, .03)
            box('brass', x, 2.6, z - .145 * np.sign(z), .06, 4.7, .02, .005)
            for y in (.6, 4.7): box('brass', x, y, z - .15 * np.sign(z), .5, .04, .03)
            lathe('goldlight', x, 3.8, z - .2 * np.sign(z), [(0, 0), (.09, 0), (.09, .25), (0, .25)], 10, sz=.4)  # sconces
            light('POINT', (x, 3.95, z - .45 * np.sign(z)), 28, .15, (1, .74, .45))
    for x in (-30.95, 30.95):
        box('brass', x, 1.17, 0, .06, .05, 42, .01); box('walnut', x - .1 * np.sign(x), 5.25, 0, .3, .2, 42, .03)
        box('goldlight', x - .23 * np.sign(x), 5.38, 0, .03, .03, 41.4)
        for z in np.arange(-19, 20, 3):
            box('walnut', x - .07 * np.sign(x), 2.6, z, .14, 5.2, .5, .03)
            box('brass', x - .145 * np.sign(x), 2.6, z, .02, 4.7, .06, .005)
            lathe('goldlight', x - .2 * np.sign(x), 3.8, z, [(0, 0), (.09, 0), (.09, .25), (0, .25)], 10, sx=.4)
            light('POINT', (x - .45 * np.sign(x), 3.95, z), 28, .15, (1, .74, .45))
    # ceiling: a deep plum field, a walnut beam grid and recessed downlights at the crossings
    grid('plaster', (-W / 2, H, D / 2), (W, 0, 0), (0, 0, -D), 62, 42, (0, -1, 0))
    for x in np.arange(-27, 28, 6):
        box('walnut', x, H - .14, 0, .3, .28, D, .02, top=False)
    for z in np.arange(-18, 19, 6):
        box('walnut', 0, H - .14, z, W, .28, .3, .02, top=False)
    for x in np.arange(-30, 31, 3):
        for z in np.arange(-19.5, 20, 3):
            lathe('downlight', x, H - .006, z, [(0, -.001), (.07, 0)], 8, smooth=False)
            lathe('brass', x, H - .005, z, [(.07, -.001), (.1, -.012), (.1, 0)], 8, smooth=False)
    for x in (-23, -9, 9, 23):
        for z in (-10, 4, 14): chandelier(x, z, 2.4, 1.9)
    # the ring of glow over the centre aisle
    # slot banks
    for flank in (-1, 1):
        for row, z in enumerate([-10, -4, 2, 8]):
            for bank in range(2):
                xs = [flank * (14 + bank * 8 + i * 1.32) for i in range(5)]
                for i, x in enumerate(xs): cabinet(x, z, SCREENS[(row + bank + i) % 5])
                obstacle(sum(xs) / 5, z + .38, 6.5, 2.04)
                light('AREA', (sum(xs) / 5, 3.4, z + 1.2), 260, 6.0, (1, .84, .66), 1.6)
                # a lit bank sign over each row
                cx = sum(xs) / 5
                box('lacquer', cx, 3.15, z - .2, 6.4, .34, .12, .03)
                box('goldlight', cx, 3.15, z - .13, 6.2, .02, .01); box('goldlight', cx, 3.0, z - .13, 6.2, .01, .01)
    # tables
    widx = 0
    for i, z in enumerate([-10, -3, 4, 11]):
        for j, x in enumerate([-8, 0, 8]):
            k = ['roulette', 'blackjack', 'baccarat', 'poker'][(i + j) % 4]
            if k == 'roulette': roulette_table(x, z, widx); widx += 1
            else: d_table(x, z, k)
            # a lacquered lamp hood over each table: brass-rimmed, a glowing band round it, spots set in beneath
            hw = 2.6 if k != 'roulette' else 3.4
            box('lacquer', x, 3.74, z + .1, hw, .2, 1.2, .05)
            box('brass', x, 3.635, z + .1, hw + .04, .025, 1.24, .01)
            box('diffuser', x, 3.72, z + .1, hw + .02, .03, 1.22)
            for sx in np.linspace(-hw / 2 + .3, hw / 2 - .3, 4 if k != 'roulette' else 5):
                for sz in (-.3, .3):
                    lathe('downlight', x + sx, 3.63, z + .1 + sz, [(0, -.001), (.06, 0)], 8, smooth=False)
            for sx in (-1, 1): box('brass', x + sx * 1.1, 4.95, z + .1, .015, 2.4, .015)
    # the Copper Room: a stage under copper fins, a grand piano, a backdrop and lettering
    box('nero', 0, .2, -17.6, 14, .4, 4, .03); obstacle(0, -17.6, 14, 4)
    box('brass', 0, .41, -15.62, 14, .02, .04)
    wall('velvet', -12, -20.75, 12, -20.75, 0, 4.6, (0, 1), .6)
    for i in range(-12, 13):
        box('copper', i * .98, 2.3, -20.6, .08, 4.4, .16, .02)
    box('lacquer', 0, 4.35, -20.55, 13.5, .9, .2, .04); lettering('THE COPPER ROOM', 0, 4.35, -20.42, .6)
    box('lacquer', 0, 4.35, -15.17, 13, .94, .4, .04); lettering('KILN & CROWN', 0, 4.35, -14.95, .62)
    for x in (-6.5, 6.5):
        lathe('nero', x, 0, -15.35, [(0, 0), (.28, 0), (.28, .3), (.2, .4), (.18, 5.6), (.3, 5.8), (.3, 6.25), (0, 6.25)], 20)
        lathe('brass', x, 0, -15.35, [(.18, 5.45), (.22, 5.5), (.22, 5.58), (.18, 5.62)], 20)
    # piano (plan outline of a grand) with its lid up
    outline = [(-3.0, -18.4), (-1.5, -18.4), (-1.5, -17.6), (-1.7, -17.1), (-2.1, -16.8), (-2.6, -16.9), (-3.0, -17.3)]
    extrude('lacquer', outline, .95, 1.25, center=(-2.3, -17.6))
    for px, pz in [(-2.9, -18.3), (-1.6, -18.3), (-2.5, -17.0)]: lathe('lacquer', px, .4, pz, [(0, 0), (.05, 0), (.04, .55), (0, .55)], 8)
    face('lacquer', [(-3.0, 1.25, -18.4), (-1.5, 1.25, -18.4), (-1.6, 2.1, -18.0), (-2.9, 2.0, -18.2)], hint=(0, .3, 1))
    face('lacquer', [(-3.0, 1.25, -18.4), (-1.5, 1.25, -18.4), (-1.6, 2.1, -18.0), (-2.9, 2.0, -18.2)][::-1], hint=(0, -.3, -1))
    box('ivory', -2.25, 1.0, -18.55, 1.4, .04, .2, .005)
    for i in range(30):
        if i % 7 in (2, 6): continue
        box('lacquer', -2.92 + i * .047, 1.035, -18.6, .025, .02, .1)
    for px in (1.6, 2.4, 3.2):                                                       # microphone stands
        lathe('chrome', px, .4, -17.4, [(0, 0), (.16, 0), (.14, .02), (.012, .03), (.01, 1.3), (0, 1.3)], 12)
        lathe('lacquer', px, 1.7, -17.4, [(0, 0), (.025, .01), (.03, .06), (.02, .1), (0, .11)], 10)
    for x in (-5, -3, 0, 3, 5):                                                    # stage spots
        lathe('lacquer', x, 5.2, -16.6, [(0, 0), (.14, 0), (.16, .35), (0, .4)], 14)
        lathe('downlight', x, 5.195, -16.6, [(0, 0), (.13, 0), (0, .01)], 14)
        light('SPOT', (x, 5.1, -16.6), 600, .2, (1, .75, .5), rot=(-.35, 0, 0))
    bar(-22, 'JUNIPER BAR'); bar(22, 'THE RESERVE')
    # lounges: tufted banquettes, marble side tables with lamps
    for x in (-22, 22):
        box('velvet', x, .25, 17.1, 7.8, .5, 1.1, .08)
        box('velvet', x, .48, 16.95, 7.6, .14, .95, .07)
        for k in range(10): box('velvet', x - 3.6 + k * .8, 1.0, 17.55, .78, 1.0, .26, .1)
        box('walnut', x, 1.56, 17.62, 7.9, .12, .3, .03); box('brass', x, .02, 16.5, 7.8, .04, .03)
        obstacle(x, 17, 8, 1.65)
        for i in (-2.6, 0, 2.6):
            lathe('brass', x + i, 0, 15.4, [(0, 0), (.22, 0), (.2, .03), (.04, .05), (.04, .5), (0, .5)], 16)
            lathe('marble', x + i, .5, 15.4, [(0, 0), (.53, 0), (.53, .05), (0, .05)], 28)
            lathe('brass', x + i, .55, 15.4, [(0, 0), (.06, 0), (.03, .25), (0, .25)], 10)
            lathe('cream', x + i, .8, 15.4, [(.1, 0), (.18, 0), (.14, .18), (.08, .18)], 14)
            lathe('goldlight', x + i, .81, 15.4, [(0, 0), (.1, 0), (0, .001)], 10)
            obstacle(x + i, 15.4, 1.1, 1.1)
            light('POINT', (x + i, .95, 15.4), 25, .1)
    # cashier cage and reception
    for x, label in [(-9, 'CASHIER'), (9, 'RECEPTION')]:
        box('walnut', x, .6, 17.4, 4.0, 1.2, .9, .04)
        box('amber', x, .62, 16.93, 3.9, .9, .03, .01)
        box('marble', x, 1.25, 17.4, 4.2, .07, 1.15, .02)
        for j in range(12): box('brass', x - 1.85 + j * .336, 2.15, 17.85, .03, 1.7, .03)
        box('brass', x, 3.02, 17.85, 4.2, .06, .1, .01)
        box('lacquer', x, 3.35, 17.8, 4.5, .56, .2, .03); lettering(label, x, 3.35, 17.68, .3, facing=-1)
        obstacle(x, 17.4, 4.2, 1.2)
        light('AREA', (x, 3.0, 17.0), 120, 3.5, (1, .85, .7), 1.0)
    # entrance: glass doors in a brass frame, with a marble portal
    for x in range(-2, 3):
        box('glass', x * 1.05, 1.5, 20.86, .98, 3, .03); box('brass', x * 1.05 + .525, 1.5, 20.86, .05, 3.0, .06)
    box('brass', 0, 3.02, 20.86, 5.4, .06, .08)
    box('nero', -2.95, 1.75, 20.8, .4, 3.5, .3, .02); box('nero', 2.95, 1.75, 20.8, .4, 3.5, .3, .02); box('nero', 0, 3.6, 20.8, 6.3, .5, .3, .02)
    lettering('KILN & CROWN', 0, 3.6, 20.64, .3, facing=-1)
    face('daylight', [(-2.7, 0, 20.95), (2.7, 0, 20.95), (2.7, 3.0, 20.95), (-2.7, 3.0, 20.95)], hint=(0, 0, -1))
    # plants by the walls
    for x, z in [(-12.6, 19.8), (12.6, 19.8), (-29.6, 12), (29.6, 12), (-29.6, -12), (29.6, -12), (-16.5, -19.9), (16.5, -19.9), (-7.4, -19.9), (7.4, -19.9)]:
        plant(x, z, 1.1); obstacle(x, z, .9, .9)
    # fill light: the room's own bounce, and a soft warm sky through nothing (a closed room)
    light('AREA', (0, 6.0, 0), 450, 50, (1, .8, .62), 30)


# ---------------------------------------------------------------------------------------------------------------------
def frontage():
    """The street front of the Kiln & Crown (local: the building's centre at the origin, +Z the long entrance side)."""
    W, D, H = 62.7, 42.1, 8.6; zf = D / 2
    # main mass: limestone over a granite plinth, a stepped cornice, a parapet with a brass line
    for (x0, z0, x1, z1, n) in [(-W / 2, zf, W / 2, zf, (0, 1)), (W / 2, -zf, -W / 2, -zf, (0, -1)), (-W / 2, -zf, -W / 2, zf, (-1, 0)), (W / 2, zf, W / 2, -zf, (1, 0))]:
        wall('granite', x0, z0, x1, z1, -.6, .8, n, 2)
        wall('limestone', x0, z0, x1, z1, .8, H, n, 2)
    grid('roof', (-W / 2, H - .4, zf), (W, 0, 0), (0, 0, -D), 8, 6, (0, 1, 0))
    for (x0, z0, x1, z1, n) in [(-W / 2, zf, W / 2, zf, (0, -1)), (W / 2, -zf, -W / 2, -zf, (0, 1)), (-W / 2, -zf, -W / 2, zf, (1, 0)), (W / 2, zf, W / 2, -zf, (-1, 0))]:
        wall('limestone', x0 + .3 * n[0], z0 + .3 * n[1], x1 + .3 * n[0], z1 + .3 * n[1], H - .4, H, n, 4)     # parapet inner face
    sweep('limestone', [(-W / 2, H, zf), (W / 2, H, zf), (W / 2, H, -zf), (-W / 2, H, -zf)], [(-.3, 0), (.15, 0), (.15, .12), (-.3, .12)], (0, 0), closed=True, smooth=False)
    sweep('limestone', [(-W / 2, 6.6, zf), (W / 2, 6.6, zf), (W / 2, 6.6, -zf), (-W / 2, 6.6, -zf)], [(0, 0), (.22, .1), (.22, .32), (.12, .42), (0, .42)], (0, 0), closed=True, smooth=False)
    sweep('brass', [(-W / 2, 7.15, zf), (W / 2, 7.15, zf), (W / 2, 7.15, -zf), (-W / 2, 7.15, -zf)], [(0, 0), (.04, 0), (.04, .06), (0, .06)], (0, 0), closed=True, smooth=False)
    sweep('granite', [(-W / 2, .8, zf), (W / 2, .8, zf), (W / 2, .8, -zf), (-W / 2, .8, -zf)], [(0, -.05), (.08, -.05), (.08, .05), (0, .05)], (0, 0), closed=True, smooth=False)
    # front: pilasters every 4 m with fluted bronze inlays; tall bronze-framed windows between them, warm inside
    tower = 9.5
    def bay_windows(xs, z, n, facing):
        for x in xs:
            if abs(x) < tower + .5: continue
            box('limestone', x, 3.7, z + .16 * facing, .7, 5.8, .32, .03)
            box('bronze', x, 3.7, z + .33 * facing, .08, 5.0, .02, .005)
            for k in (-1, 1): box('goldlight', x + k * .18, 3.7, z + .33 * facing, .02, 4.4, .01)
    xs = np.arange(-30, 31, 4.0)
    bay_windows(xs, zf, 1, 1)
    for x in xs[:-1] + 2:
        if abs(x) < tower + 1: continue
        # window: glass showing a lit interior, a bronze frame, a transom and a limestone sill
        u0 = (int(x) * 7 % 5) / 5 * .5
        face('interior', [(x - 1.3, 1.1, zf + .02), (x + 1.3, 1.1, zf + .02), (x + 1.3, 5.5, zf + .02), (x - 1.3, 5.5, zf + .02)], [(u0, 0), (u0 + .5, 0), (u0 + .5, 1), (u0, 1)], hint=(0, 0, 1))
        box('bronze', x, 1.08, zf + .06, 2.7, .08, .1, .01); box('bronze', x, 5.52, zf + .06, 2.7, .08, .1, .01)
        box('bronze', x - 1.33, 3.3, zf + .06, .07, 4.5, .1, .01); box('bronze', x + 1.33, 3.3, zf + .06, .07, 4.5, .1, .01)
        box('bronze', x, 3.3, zf + .06, .05, 4.4, .08, .01); box('bronze', x, 4.5, zf + .06, 2.6, .05, .08, .01)
        box('limestone', x, 1.0, zf + .12, 2.9, .1, .24, .02)
        # a relief panel over each window: a sunburst of stone fins
        for k in range(7):
            a = pi * (k + 1) / 8
            box('limestone', x + .9 * cos(a) * .9, 5.95 + .3 * sin(a), zf + .05, .06, .45, .08)
    # the side and back walls: plain bays with pilasters
    for x in xs:
        box('limestone', x, 3.7, -zf - .14, .6, 5.8, .28, .03)
    for z in np.arange(-20, 21, 5.0):
        for sx in (-1, 1): box('limestone', sx * (W / 2 + .14), 3.7, z, .28, 5.8, .6, .03)
    box('metalgrey', 8, 1.5, -zf - .05, 3, 3, .1, .02); box('metalgrey', -12, 1.2, -zf - .05, 1.2, 2.4, .1, .02)   # service doors
    for x, z in [(-15, -8), (0, -12), (15, -6), (22, 8)]:                            # roof plant
        box('metalgrey', x, H - .4 + .7, z, 3.2, 1.4, 2.2, .05); box('roof', x, H - .4 + 1.43, z, 2.6, .06, 1.6)
    # the entrance pavilion: taller, set a little forward, a great bronze-mullioned window and the crown on top
    tz = zf + .35; TH = 14.5
    extrude('limestone', [(-tower, zf - 2), (tower, zf - 2), (tower, tz), (-tower, tz)], -.6, TH, center=(0, zf - .8))
    for x in (-tower - .2, tower + .2):
        box('limestone', x, TH / 2, tz - .9, .9, TH + .3, 2.2, .05)
        box('bronze', x, TH / 2 + 1, tz + .22, .1, TH - 4, .02)
    sweep('limestone', [(-tower - .6, TH, tz + .2), (tower + .6, TH, tz + .2), (tower + .6, TH, zf - 2.2), (-tower - .6, TH, zf - 2.2)], [(0, 0), (.25, .1), (.25, .4), (0, .5)], (0, zf - 1), closed=True, smooth=False)
    # the great window: 12 m high, a stepped deco head, mullions and a lit interior
    gw, gh0, gh1 = 5.0, 7.2, 12.6
    face('interior', [(-gw, gh0, tz + .02), (gw, gh0, tz + .02), (gw, gh1, tz + .02), (-gw, gh1, tz + .02)], [(0, 0), (1, 0), (1, 1), (0, 1)], hint=(0, 0, 1))
    for k in range(-4, 5): box('bronze', k * gw / 4, (gh0 + gh1) / 2, tz + .07, .07 if k % 2 else .12, gh1 - gh0, .12, .01)
    for y in np.arange(gh0, gh1 + .01, 1.24): box('bronze', 0, y, tz + .07, 2 * gw + .1, .05, .1, .01)
    for k, (wd, y) in enumerate([(gw + .5, gh1 + .25), (gw - .4, gh1 + .75), (gw - 1.4, gh1 + 1.2)]):
        box('limestone', 0, y, tz + .1, 2 * wd, .5, .2, .03)
    for k in range(9):                                                              # a sunburst over the window
        a = pi * (k + 1) / 10
        box('goldlight', 2.6 * cos(a), gh1 + .8 + 1.0 * sin(a), tz + .23, .05, .9, .02)
    # the crown: five gilded points on a stepped base, at the very top
    box('limestone', 0, TH + .7, zf - .9, 7, 1.0, 2.0, .05); box('brass', 0, TH + 1.25, zf - .9, 6.6, .1, 1.8, .02)
    for k in range(5):
        x = -2.6 + k * 1.3; h = 1.3 if k % 2 else 2.0
        if k == 2: h = 2.4
        face('brass', [(x - .5, TH + 1.3, zf + .02), (x + .5, TH + 1.3, zf + .02), (x, TH + 1.3 + h, zf + .02)], hint=(0, 0, 1))
        face('brass', [(x - .5, TH + 1.3, zf - .1), (x + .5, TH + 1.3, zf - .1), (x, TH + 1.3 + h, zf - .1)], hint=(0, 0, -1))
        lathe('goldlight', x, TH + 1.3 + h, zf - .04, [(0, -.16), (.16, 0), (0, .16)], 10, smooth=False)
    box('goldlight', 0, TH + 1.38, zf + .03, 6.2, .04, .02)
    # the name: lit gold letters on a black band across the pavilion
    box('lacquer', 0, 6.15, tz + .2, 2 * tower - .6, 1.5, .25, .04)
    lettering('KILN & CROWN', 0, 6.15, tz + .34, 1.05, depth=.06)
    box('goldlight', 0, 6.95, tz + .34, 2 * tower - .8, .03, .02); box('goldlight', 0, 5.35, tz + .34, 2 * tower - .8, .03, .02)
    lettering('CASINO  ·  READING', 0, TH + .7, zf + .12, .34, 'goldlight', depth=.02)
    # transom: lit glass between the doors and the canopy
    face('interior', [(-4.1, 3.1, tz + .02), (4.1, 3.1, tz + .02), (4.1, 4.3, tz + .02), (-4.1, 4.3, tz + .02)], [(0, .55), (1, .55), (1, 1), (0, 1)], hint=(0, 0, 1))
    for k in range(-4, 5): box('bronze', k * 1.025, 3.7, tz + .06, .05, 1.2, .08, .01)
    # blade signs on the pavilion's corners: CASINO, top to bottom, in a bulb-studded frame
    for sx in (-1, 1):
        bx = sx * (tower + .2)
        box('lacquer', bx, 9.0, tz + 1.0, .3, 6.2, 1.4, .05)
        for i, ch in enumerate('CASINO'):
            for face_dir in (1, -1):
                o = lettering(ch, bx + .16 * face_dir, 11.4 - i * .95, tz + 1.0, .75, 'redglow', depth=.03)
                o.rotation_euler = (pi / 2, 0, pi / 2 if face_dir > 0 else -pi / 2)
        for i in range(20):
            y = 6.0 + i * .31
            for zz in (tz + .35, tz + 1.65):
                for s in (1, -1): lathe('bulb', bx + .16 * s, y, zz, [(0, -.04), (.04, 0), (0, .04)], 6, smooth=False)
    # canopy: a marquee projecting 5 m over the doors, bulbs along its fascia, downlights beneath
    cy, cd, cw = 4.4, 5.2, 7.6
    box('lacquer', 0, cy + .35, tz + cd / 2, 2 * cw, .7, cd, .06)
    box('brass', 0, cy + .72, tz + cd / 2, 2 * cw + .1, .04, cd + .1, .01)
    box('brass', 0, cy - .02, tz + cd / 2, 2 * cw + .1, .04, cd + .1, .01)
    grid('soffit', (-cw + .1, cy - .05, tz + cd - .1), (2 * cw - .2, 0, 0), (0, 0, -(cd - .2)), 8, 3, (0, -1, 0))
    for x in np.linspace(-cw + .6, cw - .6, 10):
        for z in np.linspace(tz + .8, tz + cd - .8, 3):
            lathe('downlight', x, cy - .055, z, [(0, 0), (.08, 0), (0, -.001)], 10)
    for k in range(48):                                                             # fascia bulbs, two rows
        x = -cw + .2 + k * (2 * cw - .4) / 47
        for y in (cy + .18, cy + .52):
            lathe('bulb', x, y, tz + cd + .04, [(0, -.045), (.045, 0), (0, .045)], 6, smooth=False)
    for k in range(18):
        z = tz + .3 + k * (cd - .5) / 17
        for x in (-cw - .04, cw + .04):
            for y in (cy + .18, cy + .52): lathe('bulb', x, y, z, [(0, -.045), (.045, 0), (0, .045)], 6, smooth=False)
    for x in (-cw + .4, cw - .4):                                                  # two brass columns
        lathe('brass', x, 0, tz + cd - .4, [(0, 0), (.2, 0), (.2, .12), (.12, .2), (.1, cy - .25), (.16, cy - .1), (.16, cy), (0, cy)], 16)
    # the doors: a revolving door between two glass leaves, in a bronze surround
    rz0 = tz + .2
    lathe('glass', 0, 0, rz0, [(1.5, .05), (1.5, 2.6)], 28, a0=pi * .15, a1=pi * .85, smooth=True)
    lathe('glass', 0, 0, rz0, [(1.5, .05), (1.5, 2.6)], 28, a0=pi * 1.15, a1=pi * 1.85, smooth=True)
    lathe('bronze', 0, 2.6, rz0, [(0, 0), (1.56, 0), (1.56, .45), (0, .45)], 28)
    lathe('bronze', 0, 0, rz0, [(0, 0), (1.56, 0), (1.56, .05), (0, .05)], 28)
    for k in range(4):
        a = k * pi / 2 + .4
        q = [(0, .06, rz0), (1.45 * cos(a), .06, rz0 + 1.45 * sin(a)), (1.45 * cos(a), 2.58, rz0 + 1.45 * sin(a)), (0, 2.58, rz0)]
        face('glass', q, hint=(-sin(a), 0, cos(a))); face('glass', q[::-1], hint=(sin(a), 0, -cos(a)))
        box('bronze', .72 * cos(a), 1.3, rz0 + .72 * sin(a), .05 + 1.4 * abs(cos(a)) * .0, .04, .05)
    for sx in (-1, 1):
        x = sx * 2.9
        box('glass', x, 1.4, tz + .02, 2.2, 2.8, .03); box('bronze', x, 2.85, tz + .05, 2.4, .1, .1, .01)
        box('bronze', x - sx * 1.12, 1.45, tz + .05, .08, 2.9, .1, .01); box('bronze', x + sx * 1.12, 1.45, tz + .05, .08, 2.9, .1, .01)
        box('brass', x - sx * .25, 1.2, tz + .1, .03, .8, .03)
    face('interior', [(-4.1, 0, tz + .025), (4.1, 0, tz + .025), (4.1, 3.05, tz + .025), (-4.1, 3.05, tz + .025)], [(0, 0), (1, 0), (1, .45), (0, .45)], hint=(0, 0, 1))
    # forecourt: polished granite apron, a red carpet, brass stanchions and velvet ropes, planters and lamps
    grid('paving', (-cw - 1, .005, tz + cd + 1.2), (2 * cw + 2, 0, 0), (0, 0, -(cd + 1.2 - .1)), 8, 3, (0, 1, 0))
    box('redcarpet', 0, .015, tz + cd / 2 + .4, 3.0, .02, cd + 1.2, .005)
    for sx in (-1, 1):
        for k in range(5):
            z = tz + 1.2 + k * 1.1; x = sx * 1.9
            lathe('brass', x, 0, z, [(0, 0), (.16, 0), (.15, .03), (.03, .05), (.025, .9), (.045, .93), (.03, 1.0), (0, 1.0)], 12)
            if k < 4:
                rope = [(x, .88 - .18 * sin(pi * t), z + 1.1 * t) for t in np.linspace(0, 1, 9)]
                sweep('velvet', rope, [(-.02, -.02), (.02, -.02), (.02, .02), (-.02, .02)], (0, z + .5))
        for k in range(2):                                                         # planters with clipped cones
            x = sx * (cw - 1.6 - k * 2.4); z = tz + cd + .6
            box('granite', x, .45, z, 1.0, .9, 1.0, .05)
            lathe('leaf', x, .9, z, [(0, 0), (.42, 0), (.38, .5), (.25, 1.2), (.1, 1.7), (0, 1.9)], 12)
        x = sx * (cw + 2.2)                                                          # lamp posts
        lathe('bronze', x, 0, tz + cd, [(0, 0), (.25, 0), (.22, .3), (.08, .5), (.06, 3.6), (.1, 3.7), (0, 3.7)], 14)
        lathe('bulb', x, 3.7, tz + cd, [(0, 0), (.2, .1), (.22, .3), (.14, .5), (0, .55)], 12)
        # big lit screens on the wings, showing the cabinets' art
        for (gx, art) in [(-22 if sx < 0 else 22, 'corsair' if sx < 0 else 'prism')]:
            box('bronze', gx, 3.4, zf + .12, 4.6, 4.4, .2, .05)
            face(art, [(gx - 2.1, 1.4, zf + .23), (gx + 2.1, 1.4, zf + .23), (gx + 2.1, 5.4, zf + .23), (gx - 2.1, 5.4, zf + .23)], [(0, 0), (1, 0), (1, 1), (0, 1)], hint=(0, 0, 1))
    # uplights washing the pilasters at night
    for x in xs:
        if abs(x) < tower + .5: continue
        lathe('bulb', x, .0, zf + .45, [(0, 0), (.08, 0), (.08, .05), (0, .05)], 8)


# ---------------------------------------------------------------------------------------------------------------------
def build_objects():
    objs = []
    groups = {}
    for (g, mat), b in BATCH.items():
        mesh = bpy.data.meshes.new(g + '_' + mat); mesh.from_pydata(b['v'], [], b['f'])
        uvl = mesh.uv_layers.new(name='UVMap')
        flat = np.array(b['uv'], np.float32).reshape(-1)
        uvl.data.foreach_set('uv', flat)
        mesh.materials.append(material(mat)); mesh.update()
        o = bpy.data.objects.new(mesh.name, mesh); bpy.context.collection.objects.link(o); o['kiln_group'] = g
        groups.setdefault(g, []).append(o)
    BATCH.clear()
    # lettering -> meshes, put with their group
    texts = [o for o in bpy.data.objects if o.type == 'FONT']
    for t in texts:
        bpy.ops.object.select_all(action='DESELECT'); t.select_set(True); bpy.context.view_layer.objects.active = t
        bpy.ops.object.convert(target='MESH')
        t = bpy.context.view_layer.objects.active
        if not t.data.uv_layers: t.data.uv_layers.new(name='UVMap')
        groups.setdefault(t.get('kiln_group', 'main'), []).append(t)
    # one object per material in the main group (text included); the moving groups become one object each
    for g, lst in groups.items():
        if g == 'main':
            bymat = {}
            for o in lst: bymat.setdefault(o.data.materials[0].name, []).append(o)
            for mat, os_ in bymat.items():
                objs.append(join(os_, 'kiln_' + mat))
        else:
            o = join(lst, g)
            px, py, pz = PIVOT[g]; piv = Vector((px, -pz, py))
            o.data.transform(__import__('mathutils').Matrix.Translation(-piv)); o.location = piv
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


def tidy(o):
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bm.to_mesh(o.data); bm.free()
    o.data.shade_smooth()
    o.data.set_sharp_from_angle(angle=math.radians(38))


# ---------------------------------------------------------------------------------------------------------------------
def bake(objs, kind):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 1; sc.cycles.transmission_bounces = 2
    sc.render.threads_mode = 'AUTO'
    world = bpy.data.worlds.new('w'); sc.world = world
    bg = world.node_tree.nodes.get('Background')
    if kind == 'ao':
        bg.inputs['Color'].default_value = (1, 1, 1, 1); bg.inputs['Strength'].default_value = 1
        world.light_settings.distance = 2.5
    else:
        bg.inputs['Color'].default_value = (.02, .012, .01, 1); bg.inputs['Strength'].default_value = 1
        for k, loc, power, size, col, size_y, rot in LIGHTS:
            ld = bpy.data.lights.new('L', k); ld.energy = power; ld.color = col
            if k == 'AREA':
                ld.shape = 'RECTANGLE'; ld.size = size; ld.size_y = size_y or size
            elif k == 'SPOT': ld.spot_size = .9; ld.spot_blend = .6; ld.shadow_soft_size = size
            else: ld.shadow_soft_size = size
            lo = bpy.data.objects.new('L', ld); sc.collection.objects.link(lo)
            lo.location = (loc[0], -loc[2], loc[1]); lo.rotation_euler = rot
    for o in objs:
        a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        o.data.color_attributes.active_color = a
        o.data.attributes.active_color = a
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    t = time.time()
    if kind == 'ao': bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    else: bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    print('bake', kind, len(objs), 'objects', round(time.time() - t, 1), 's', flush=True)
    for o in list(sc.objects):
        if o.type == 'LIGHT': bpy.data.objects.remove(o)
    # clean: points buried in other geometry come out black; give them their neighbours' light, then smooth a touch
    allc = []
    for o in objs:
        me = o.data; n = len(me.vertices)
        c = np.zeros(n * 4, np.float32); me.color_attributes['Col'].data.foreach_get('color', c); c = c.reshape(n, 4)[:, :3]
        e = np.zeros(len(me.edges) * 2, np.int64); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2)
        lum = c @ np.array([.3, .59, .11])
        for it in range(6):
            nb = np.zeros_like(c); cnt = np.zeros(n); nbl = np.zeros(n)
            np.add.at(nb, e[:, 0], c[e[:, 1]]); np.add.at(nb, e[:, 1], c[e[:, 0]])
            np.add.at(cnt, e[:, 0], 1); np.add.at(cnt, e[:, 1], 1)
            np.maximum.at(nbl, e[:, 0], lum[e[:, 1]]); np.maximum.at(nbl, e[:, 1], lum[e[:, 0]])
            avg = nb / np.maximum(cnt, 1)[:, None]
            bad = (lum < .12 * nbl) & (cnt > 0)
            if not bad.any(): break
            c[bad] = avg[bad]; lum = c @ np.array([.3, .59, .11])
        if kind != 'ao':
            nb = np.zeros_like(c); cnt = np.zeros(n)
            np.add.at(nb, e[:, 0], c[e[:, 1]]); np.add.at(nb, e[:, 1], c[e[:, 0]]); np.add.at(cnt, e[:, 0], 1); np.add.at(cnt, e[:, 1], 1)
            c = np.where(cnt[:, None] > 0, c * .6 + .4 * nb / np.maximum(cnt, 1)[:, None], c)
        allc.append(c)
    scale = 1.0
    if kind != 'ao':
        lum = np.concatenate([c @ np.array([.3, .59, .11]) for c in allc])
        scale = float(np.percentile(lum, 99.3)) or 1.0
    for o, c in zip(objs, allc):
        c = np.clip(c / scale, 0, 1)
        if kind == 'ao': c = .25 + .75 * c                                            # keep some light in creases
        rgba = np.concatenate([c, np.ones((len(c), 1), np.float32)], 1).reshape(-1)
        o.data.color_attributes['Col'].data.foreach_set('color', rgba.astype(np.float32))
    return scale


def pack(raw, out):
    """Meshopt-compress the hall (gltfpack: float positions, 12-bit light, named nodes and materials kept)."""
    cmd = os.getenv('GLTFPACK') or 'gltfpack'
    for c in ([cmd], ['npx', '--yes', 'gltfpack']):
        try:
            subprocess.run(c + ['-i', str(raw), '-o', str(out), '-cc', '-kn', '-km', '-vc', '12', '-vpf'], check=True)
            raw.unlink(); return
        except Exception as e: print('gltfpack', c[0], 'failed:', e)
    shutil.move(raw, out)


def export(name, objs, compress=False):
    src = ROOT / 'art/casino'; src.mkdir(parents=True, exist_ok=True)
    bpy.ops.file.pack_all()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(src / (name + '.blend')), compress=True, copy=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    raw = OUT / (name + ('.raw.glb' if compress else '.glb'))
    bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True, use_selection=True,
                              export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                              export_image_format='AUTO', export_materials='EXPORT', export_normals=True, export_texcoords=True)
    if compress: pack(raw, OUT / (name + '.glb'))
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    for c in (bpy.data.meshes, bpy.data.lights, bpy.data.curves):
        for d in list(c): c.remove(d)


if ONLY in ('', 'frontage'):
    frontage(); objs = build_objects(); bake(objs, 'ao'); export('frontage', objs)
if ONLY in ('', 'hall'):
    hall(); objs = build_objects(); light_scale = bake(objs, 'light'); export('hall', objs, compress=True)
    for theme in SCREENS: shutil.copyfile(TEX / (theme + '.png'), OUT / (theme + '.png'))
    (OUT / 'floor.json').write_text(json.dumps(dict(stations=STATIONS, obstacles=SOLIDS, light=round(light_scale, 4)), separators=(',', ':')) + '\n')
print('done')
