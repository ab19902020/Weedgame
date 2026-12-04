#!/usr/bin/env python3
"""Where every baked car's lamps are, lens by lens: writes src/lampTable.js (v1.3.3).

Run it after baking or re-baking a vehicle set (www/vehicles/<set>.json/.bin/.jpg):

    python3 tools/vehicles/lamp-table.py            # every set in www/vehicles
    python3 tools/vehicles/lamp-table.py --check    # prints what it finds, writes nothing

For each car it samples the surface of the lamp triangles (part 2, the bake's "Optics" material) every 1.2 cm, takes
each sample's colour from the set's texture, and sorts the samples by what they light as:
    h  headlamp        front, white / clear / chrome
    t  tail lamp       red: dim with the lights on, bright on the brakes (a light bar across the back is one of these)
    s  stop lamp       red, high and in the middle, narrow: the high-level brake light (on the brakes only)
    r  reversing lamp  rear, white / clear, bright
    i  indicator       amber: front, back and the repeaters on the wings and mirrors
Samples of one kind that touch (2 cm cells) make one lens. A car baked with no lamp triangles (its lamps only painted
on its texture: the G-Class, the Renegade, the Lamborghini...) is searched over its whole front and back faces instead,
with stricter colours, and keeps only lenses that come in mirrored pairs or sit on the middle.

The table (src/lampTable.js) gives each lens as [x, y, z, x0, x1, y0, y1, z0, z1]: its centre on the surface and its
box, in the car's frame (x forward, y up, z across: the right side, +z, only; a lens with z0 < 0 straddles the middle
and is drawn once). The glows (carLights.js) sit on these centres and run along the light bars; the car-pack shader
(vehicles.js) lights the same lenses by the same colours, and for the cars with no lamp triangles inside these boxes.
"""
import json, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
VEH = os.path.join(ROOT, 'www', 'vehicles')
OUT = os.path.join(ROOT, 'src', 'lampTable.js')
STEP = 0.012          # sample spacing on the surface (m)
CELL = 0.02           # clustering cell (m)
# manual fixes for single cars, applied after the search: 'none': kinds the car hasn't got (the bright highlights in
# the hypercar's light bar and the saloon's tail lamps aren't reversing lamps); 'below': {kind: y}, drop that kind's
# lenses lower down (the M3's red bumper reflectors); 'above': {kind: y}, put the lenses above it first (the 911's
# round headlamps, not the bigger lamps in its bumper)
OVERRIDES = {
    'hyperw16': {'none': ['r']},
    'lux_saloon': {'none': ['r']},
    'bmwm3': {'below': {'t': 0.6}},
    'porsche911': {'above': {'h': 0.55}},
}
# the cars with their lamps only painted on (no lamp triangles), read off their end-on views: per kind, boxes on the
# +z side (y0, y1, z0, z1; z0 < 0 for one across the middle) at that kind's end of the car. 'c' boxes hold a lens of
# that colour, found in the box; 'f' boxes are the lens (a lamp the texture doesn't show, or one the paint's colour
# would hide: the R8's red, the T1's plain back)
PAINTED = {
    'audir8': {'h': [('f', .47, .60, .38, .74)], 't': [('f', .73, .81, .36, .74)]},
    'bentley': {'h': [('c', .64, .88, .50, .73)], 't': [('c', .74, .96, .66, .86)], 'i': [('f', .64, .71, .87, .93)]},
    'renegade': {'h': [('c', .86, 1.0, .46, .68)], 't': [('c', .98, 1.22, .55, .82)], 's': [('c', 1.6, 1.72, -.2, .2)],
                 'i': [('c', .82, 1.0, .74, .88)]},
    'lambo': {'h': [('f', .36, .42, .56, .74)], 't': [('f', .66, .78, .56, .80)]},
    'gclass': {'h': [('f', .90, 1.02, .56, .72)], 't': [('f', .66, .82, .62, .76)], 'i': [('f', 1.12, 1.18, .68, .76)]},
    'vwt1': {'h': [('c', .70, .88, .36, .70)], 'i': [('c', .92, 1.04, .44, .70)], 't': [('f', .88, .98, .74, .84)]},
    'cashtruck': {'h': [('f', .72, .86, .64, .94)], 't': [('f', .44, .58, .86, 1.06)]},
    'fire': {'h': [('f', 1.46, 1.53, .82, 1.02)], 't': [('f', .47, .60, .66, 1.05)]},
}
END = 0.75            # how far in from its end of the car a head, tail or reversing lamp can be (m)
PTS = 0.11            # spacing of the points along a wide lens (a light bar), for its glows


def colour_kind(rgb, front, tagged):
    """What a texel lights as. rgb: (n, 3) uint8 sRGB. Returns an array of kind codes (0 none)."""
    r, g, b = (rgb[:, 0].astype(np.float32), rgb[:, 1].astype(np.float32), rgb[:, 2].astype(np.float32))
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
    amber = (r >= 50) & (g >= 0.27 * r) & (g <= 0.85 * r) & (b <= 0.5 * g)
    red = (r >= 50) & (g <= 0.5 * r) & (b <= 0.75 * r) & ~amber
    neutral = (mx - mn) <= 0.3 * np.maximum(mx, 1)
    if not tagged:
        # painted on: only clearly lamp-coloured texels (a red car's paint is no tail lamp: see the pair test below)
        amber &= r >= 150
        red &= (r >= 110) & (g <= 0.35 * r)
        white = neutral & (mx >= 175)
    else:
        white = (front & ~amber & ~red & (mx >= 40)) | (~front & neutral & (mx >= 110))
    k = np.zeros(len(rgb), np.uint8)
    k[white & front] = 1          # h
    k[red & ~front] = 2           # t (s sorted out below)
    k[white & ~front] = 4         # r
    k[amber] = 5                  # i
    return k


KINDS = {1: 'h', 2: 't', 3: 's', 4: 'r', 5: 'i'}


def surface_samples(P, UV, tris):
    """Points every STEP over the triangles, with their uv."""
    pts, uvs = [], []
    for t in tris:
        a, b, c = P[t[0]], P[t[1]], P[t[2]]
        area = 0.5 * np.linalg.norm(np.cross(b - a, c - a))
        if area < 1e-7: continue
        k = max(1, int(np.ceil(np.sqrt(2 * area) / STEP)))
        i, j = np.meshgrid(np.arange(k), np.arange(k), indexing='ij'); m = (i + j) < k
        u = (i[m] + 1 / 3) / k; v = (j[m] + 1 / 3) / k
        pts.append(a + np.outer(u, b - a) + np.outer(v, c - a))
        ua, ub, uc = UV[t[0]], UV[t[1]], UV[t[2]]
        uvs.append(ua + np.outer(u, ub - ua) + np.outer(v, uc - ua))
    if not pts: return np.zeros((0, 3)), np.zeros((0, 2))
    return np.concatenate(pts), np.concatenate(uvs)


def clusters(pts):
    """Connected groups of points (26-neighbour cells of CELL)."""
    if not len(pts): return []
    cells = np.floor(pts / CELL).astype(np.int64)
    keys, inv = np.unique(cells, axis=0, return_inverse=True)
    inv = inv.ravel()
    index = {tuple(k): i for i, k in enumerate(keys)}
    parent = list(range(len(keys)))
    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]; a = parent[a]
        return a
    offs = [(dx, dy, dz) for dx in (-1, 0, 1) for dy in (-1, 0, 1) for dz in (-1, 0, 1) if (dx, dy, dz) > (0, 0, 0)]
    for i, k in enumerate(keys):
        for d in offs:
            j = index.get((k[0] + d[0], k[1] + d[1], k[2] + d[2]))
            if j is not None:
                ra, rb = find(i), find(j)
                if ra != rb: parent[ra] = rb
    roots = np.array([find(i) for i in range(len(keys))])[inv]
    return [np.nonzero(roots == r)[0] for r in np.unique(roots)]


def lens_of(p, all_pts=None):
    c = p.mean(0)
    # (v1.3.3) a wide lens (a light bar, a long cluster) also gets points along it every PTS, each on its surface
    # (the mean of its samples in that slice across), so the glows follow a bar's curve instead of hanging off its ends
    lz = {'c': c, 'min': p.min(0), 'max': p.max(0), 'n': len(p), 'area': len(p) * STEP * STEP}
    z0, z1 = lz['min'][2], lz['max'][2]
    if z1 - z0 > 0.22:
        k = max(2, int(round((z1 - z0) / PTS)) + 1); pts = []
        for zz in np.linspace(z0 + 0.04, z1 - 0.04, k):
            m = np.abs(p[:, 2] - zz) < 0.03
            if m.sum() >= 2: q = p[m].mean(0); pts.append([q[0], q[1], zz])
        lz['pts'] = pts
    return lz


def car_lamps(P, UV, T, tri, tex, car):
    L, W, H = car['L'], car['W'], car.get('H', 1.5)
    l = L / 2
    tagged = bool(((T[tri[:, 0]] == 2) & (T[tri[:, 1]] == 2) & (T[tri[:, 2]] == 2)).any())
    if tagged:
        cand = tri[(T[tri[:, 0]] == 2) & (T[tri[:, 1]] == 2) & (T[tri[:, 2]] == 2)]
    else:
        a = P[tri[:, 1]] - P[tri[:, 0]]; b = P[tri[:, 2]] - P[tri[:, 0]]
        n = np.cross(a, b); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        cx = P[tri].mean(1)
        end = np.minimum(1.0, 0.24 * L)
        cand = tri[(T[tri[:, 0]] != 1) & (T[tri[:, 0]] != 4) & (np.abs(cx[:, 0]) > l - end) & (cx[:, 1] > 0.18) & (cx[:, 1] < H * 0.86)]
    pts, uvs = surface_samples(P, UV, cand)
    if not len(pts): return {}, tagged
    th, tw = tex.shape[:2]
    px = np.clip((uvs[:, 0] * tw).astype(int), 0, tw - 1); py = np.clip((uvs[:, 1] * th).astype(int), 0, th - 1)
    kind = colour_kind(tex[py, px], pts[:, 0] > 0, tagged)
    out = {}
    min_area = 0.0004 if tagged else 0.0018
    xf, xr = P[:, 0].max(), P[:, 0].min()
    for code in (1, 2, 4, 5):
        sel = np.nonzero(kind == code)[0]
        for g in clusters(pts[sel]):
            lz = lens_of(pts[sel][g], pts[sel][g])
            if lz['area'] < min_area: continue
            k = code; c = lz['c']
            # (v1.3.3) a headlamp is at the front, a tail or reversing lamp at the back: further in, an amber lens is a
            # repeater (an indicator) and anything else isn't a lamp the game lights (the X3's grey side markers)
            if code == 1 and c[0] < xf - END: continue
            if code in (2, 4) and c[0] > xr + END: continue
            out.setdefault(KINDS[k], []).append(lz)
    # a red lens across the middle, narrow, high, and clear above the tail lamps is the high-level stop lamp; one at
    # the tail lamps' height is the middle of a light bar (the EQC's, the hypercar's), which lights with them
    ts = out.get('t', [])
    for lz in list(ts):
        centred = lz['min'][2] < -0.04 and lz['max'][2] > 0.04
        others = [o['max'][1] for o in ts if o is not lz]
        if centred and lz['max'][2] - lz['min'][2] < 0.75 and lz['c'][1] > H * 0.5 and (not others or lz['min'][1] > max(others) + 0.04):
            ts.remove(lz); out.setdefault('s', []).append(lz)
    # a lens across the front's middle is a grille or a badge, not a headlamp (when the car has headlamps either side)
    hs = out.get('h', [])
    if any(not (o['min'][2] < -0.04 and o['max'][2] > 0.04) for o in hs):
        out['h'] = [o for o in hs if not (o['min'][2] < -0.04 and o['max'][2] > 0.04)]
    if not tagged and car['name'] in PAINTED:
        return painted_lamps(P, UV, tri, tex, car, PAINTED[car['name']]), tagged
    if not tagged:
        # painted lamps: keep only mirrored pairs (or centred lenses), and nothing far inside the body's ends
        for kd in list(out):
            keep = []
            for lz in out[kd]:
                c = lz['c']
                if abs(c[0]) < l - (0.9 if kd != 'i' else 1.6): continue
                centred = lz['min'][2] < -0.04 and lz['max'][2] > 0.04
                twin = centred or any(abs(o['c'][0] - c[0]) < 0.08 and abs(o['c'][1] - c[1]) < 0.06 and abs(o['c'][2] + c[2]) < 0.08 for o in out[kd] if o is not lz)
                if twin: keep.append(lz)
            out[kd] = keep
    return out, tagged


def painted_lamps(P, UV, tri, tex, car, spec):
    """(v1.3.3) a painted car's lenses from its boxes: the lamp-coloured part of each 'c' box's outer surface, or the
    whole of an 'f' box's"""
    out = {}
    th, tw = tex.shape[:2]
    for kd, boxes in spec.items():
        for b in boxes:
            mode, y0, y1, z0, z1 = b
            for end in ((1,) if kd == 'h' else (-1,) if kd in 'tsr' else (1, -1)):
                for zs in ((1,) if z0 < 0 else (1, -1)):
                    cx = P[tri].mean(1)
                    near = tri[(cx[:, 0] * end > np.abs(P[:, 0]).max() - 1.2)]
                    pts, uvs = surface_samples(P, UV, near)
                    zz = pts[:, 2] * zs
                    inb = (pts[:, 1] >= y0) & (pts[:, 1] <= y1) & (zz >= z0) & (zz <= z1)
                    if inb.sum() < 4: continue
                    q, u = pts[inb], uvs[inb]
                    # its outer surface: the samples within 3 cm of the furthest out in each 2 cm cell across it
                    cell = np.floor(q[:, 1:] / 0.02).astype(int); key = cell[:, 0] * 100000 + cell[:, 1]
                    out_x = {}
                    for kk, xv in zip(key, q[:, 0] * end): out_x[kk] = max(out_x.get(kk, -9), xv)
                    keep = np.array([xv >= out_x[kk] - 0.03 for kk, xv in zip(key, q[:, 0] * end)])
                    q, u = q[keep], u[keep]
                    if mode == 'c':
                        rgb = tex[np.clip((u[:, 1] * th).astype(int), 0, th - 1), np.clip((u[:, 0] * tw).astype(int), 0, tw - 1)]
                        r, g, bb = (rgb[:, i].astype(np.float32) for i in range(3))
                        mx = np.maximum(np.maximum(r, g), bb); mn = np.minimum(np.minimum(r, g), bb)
                        want = {'h': ((mx - mn) <= 0.3 * mx) & (mx >= 150), 't': (r >= 70) & (g <= 0.55 * r), 's': (r >= 70) & (g <= 0.55 * r),
                                'r': ((mx - mn) <= 0.3 * mx) & (mx >= 150), 'i': (r >= 120) & (g >= 0.27 * r) & (g <= 0.85 * r) & (bb <= 0.5 * g)}[kd]
                        if want.sum() >= 6: q = q[want]
                        elif kd == 'i': continue
                    if end == -1 and kd == 'i' and mode == 'f': continue
                    out.setdefault(kd, []).append(lens_of(q))
                    if z0 < 0: break
    return out


def fold(lenses):
    """One side (+z) of a car's mirrored lenses, and its centred ones: [x, y, z, x0, x1, y0, y1, z0, z1]."""
    rows = []
    for lz in sorted(lenses, key=lambda o: -o['area']):
        c, mn, mx = lz['c'], lz['min'], lz['max']
        if mn[2] < -0.04 and mx[2] > 0.04:
            hz = max(-mn[2], mx[2])
            row = [c[0], c[1], 0.0, mn[0], mx[0], mn[1], mx[1], -hz, hz]
            pts = [p for p in lz.get('pts', [])]
        else:
            s = 1 if c[2] > 0 else -1
            z0, z1 = sorted((mn[2] * s, mx[2] * s))
            row = [c[0], c[1], abs(c[2]), mn[0], mx[0], mn[1], mx[1], z0, z1]
            pts = [[p[0], p[1], p[2] * s] for p in lz.get('pts', [])]
        if pts: row.append(pts)
        # merge with a mirror twin already in (average them)
        for r in rows:
            if all(abs(r[i] - row[i]) < 0.06 for i in (0, 1, 2)) and (r[2] > 0) == (row[2] > 0):
                for i in range(9): r[i] = (r[i] + row[i]) / 2
                if len(r) < 10 and len(row) > 9: r.append(row[9])
                break
        else:
            rows.append(row)
    rnd = lambda v: [rnd(x) for x in v] if isinstance(v, (list, tuple, np.ndarray)) else round(float(v), 3)
    return [rnd(r) for r in rows]


def main():
    check = '--check' in sys.argv
    table = {}
    for f in sorted(os.listdir(VEH)):
        if not f.endswith('.json'): continue
        name = f[:-5]
        try: J = json.load(open(os.path.join(VEH, f)))
        except Exception: continue
        if 'layout' not in J or 'cars' not in J: continue
        raw = open(os.path.join(VEH, name + '.bin'), 'rb').read()
        Lo, V = J['layout'], J['vertices']
        pos = np.frombuffer(raw, np.float32, V * 3, Lo['position']['offset']).reshape(-1, 3).astype(np.float64)
        uv = np.frombuffer(raw, np.uint16, V * 2, Lo['uv']['offset']).reshape(-1, 2) / 65535.0
        part = np.frombuffer(raw, np.uint8, V, Lo['part']['offset'])
        idt = np.uint32 if Lo['index'].get('type') == 'u32' else np.uint16   # (v1.3.6: the HQ Meshy set's are 32-bit)
        idx = np.frombuffer(raw, idt, Lo['index']['bytes'] // np.dtype(idt).itemsize, Lo['index']['offset'])
        atlas = None
        for car in J['cars']:
            if car.get('tex'): tex = np.asarray(Image.open(os.path.join(VEH, car['tex'])).convert('RGB'))   # (a car's own map)
            else:
                if atlas is None: atlas = np.asarray(Image.open(os.path.join(VEH, name + '.jpg')).convert('RGB'))
                tex = atlas
            v0, n, i0, ic = car['vStart'], car['vCount'], car['iStart'], car['iCount']
            tri = idx[i0:i0 + ic].reshape(-1, 3).astype(np.int64)
            if tri.max() >= n: tri = tri - v0
            lamps, tagged = car_lamps(pos[v0:v0 + n], uv[v0:v0 + n], part[v0:v0 + n], tri, tex, car)
            entry = {k: fold(v) for k, v in lamps.items() if v}
            if not tagged: entry['painted'] = 1
            ov = OVERRIDES.get(car['name'])
            if ov:
                for kd in ov.get('none', []): entry.pop(kd, None)
                for kd, y in ov.get('below', {}).items():
                    if kd in entry: entry[kd] = [r for r in entry[kd] if r[1] >= y]
                for kd, y in ov.get('above', {}).items():
                    if kd in entry: entry[kd].sort(key=lambda r: r[1] < y)
            # a lens inside another of its kind's box is part of it (the F40's two round lamps inside the pair's)
            for kd, rows in entry.items():
                if kd == 'painted': continue
                inside = lambda a, b: a is not b and b[3] - 0.02 <= a[0] <= b[4] + 0.02 and b[5] - 0.02 <= a[1] <= b[6] + 0.02 and b[7] - 0.02 <= a[2] <= b[8] + 0.02 and (b[8] - b[7]) > (a[8] - a[7])
                entry[kd] = [a for a in rows if not any(inside(a, b) for b in rows)]
            entry = {k: v for k, v in entry.items() if v}
            table[car['name']] = entry
            if check:
                print(f"{name}/{car['name']} {'tagged' if tagged else 'painted'}")
                for kd in 'htsri':
                    for r in entry.get(kd, []): print(f"   {kd} c=({r[0]:+.3f},{r[1]:.3f},{r[2]:.3f}) x[{r[3]:+.3f},{r[4]:+.3f}] y[{r[5]:.3f},{r[6]:.3f}] z[{r[7]:+.3f},{r[8]:+.3f}]" + (f" {len(r[9])} pts" if len(r) > 9 else ''))
    if check: return
    lines = ['// Generated by tools/vehicles/lamp-table.py from www/vehicles/*: every baked car\'s lamps, lens by lens. Do not',
             '// edit by hand: rerun the tool after baking a set. Each lens is [x, y, z, x0, x1, y0, y1, z0, z1]: its centre on',
             '// the surface and its box in the car\'s frame (x forward, y up, z across; the +z side only, mirrored, unless z0 < 0',
             '// when it straddles the middle). h headlamps, t tail lamps (and light bars), s high-level stop lamps, r reversing',
             '// lamps, i indicators; painted: the lamps are only painted on the texture (no lamp triangles)',
             'export const LAMP_TABLE = {']
    for name in sorted(table):
        e = table[name]
        parts = []
        for kd in 'htsri':
            if kd in e: parts.append(f"{kd}: {json.dumps(e[kd], separators=(',', ':'))}")
        if e.get('painted'): parts.append('painted: 1')
        lines.append(f"  {name}: {{ {', '.join(parts)} }},")
    lines.append('};')
    open(OUT, 'w').write('\n'.join(lines) + '\n')
    print('wrote', os.path.relpath(OUT, ROOT), len(table), 'cars')


if __name__ == '__main__':
    main()
