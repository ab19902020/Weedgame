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
# manual fixes for single cars, applied after the search: {car: {'drop': [(kind, index)], 'add': {kind: [lens...]}}}
OVERRIDES = {}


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


def lens_of(p):
    c = p.mean(0)
    return {'c': c, 'min': p.min(0), 'max': p.max(0), 'n': len(p), 'area': len(p) * STEP * STEP}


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
    for code in (1, 2, 4, 5):
        sel = np.nonzero(kind == code)[0]
        for g in clusters(pts[sel]):
            lz = lens_of(pts[sel][g])
            if lz['area'] < min_area: continue
            k = code
            centred = lz['min'][2] < -0.04 and lz['max'][2] > 0.04
            if code == 2 and centred and lz['max'][2] - lz['min'][2] < 0.75 and lz['c'][1] > H * 0.55: k = 3   # high-level stop lamp
            out.setdefault(KINDS[k], []).append(lz)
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


def fold(lenses):
    """One side (+z) of a car's mirrored lenses, and its centred ones: [x, y, z, x0, x1, y0, y1, z0, z1]."""
    rows = []
    for lz in sorted(lenses, key=lambda o: -o['area']):
        c, mn, mx = lz['c'], lz['min'], lz['max']
        if mn[2] < -0.04 and mx[2] > 0.04:
            hz = max(-mn[2], mx[2])
            row = [c[0], c[1], 0.0, mn[0], mx[0], mn[1], mx[1], -hz, hz]
        else:
            s = 1 if c[2] > 0 else -1
            z0, z1 = sorted((mn[2] * s, mx[2] * s))
            row = [c[0], c[1], abs(c[2]), mn[0], mx[0], mn[1], mx[1], z0, z1]
        # merge with a mirror twin already in (average them)
        for r in rows:
            if all(abs(r[i] - row[i]) < 0.06 for i in (0, 1, 2)) and (r[2] > 0) == (row[2] > 0):
                for i in range(9): r[i] = (r[i] + row[i]) / 2
                break
        else:
            rows.append(row)
    return [[round(float(v), 3) for v in r] for r in rows]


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
        idx = np.frombuffer(raw, np.uint16, J['indices'], Lo['index']['offset'])
        tex = np.asarray(Image.open(os.path.join(VEH, name + '.jpg')).convert('RGB'))
        for car in J['cars']:
            v0, n, i0, ic = car['vStart'], car['vCount'], car['iStart'], car['iCount']
            tri = idx[i0:i0 + ic].reshape(-1, 3).astype(np.int64)
            if tri.max() >= n: tri = tri - v0
            lamps, tagged = car_lamps(pos[v0:v0 + n], uv[v0:v0 + n], part[v0:v0 + n], tri, tex, car)
            entry = {k: fold(v) for k, v in lamps.items() if v}
            if not tagged: entry['painted'] = 1
            ov = OVERRIDES.get(car['name'])
            if ov:
                for kd, i in sorted(ov.get('drop', []), key=lambda d: -d[1]):
                    if kd in entry and i < len(entry[kd]): entry[kd].pop(i)
                for kd, rows in ov.get('add', {}).items(): entry.setdefault(kd, []).extend(rows)
            table[car['name']] = entry
            if check:
                print(f"{name}/{car['name']} {'tagged' if tagged else 'painted'}")
                for kd in 'htsri':
                    for r in entry.get(kd, []): print(f"   {kd} c=({r[0]:+.3f},{r[1]:.3f},{r[2]:.3f}) x[{r[3]:+.3f},{r[4]:+.3f}] y[{r[5]:.3f},{r[6]:.3f}] z[{r[7]:+.3f},{r[8]:+.3f}]")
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
