#!/usr/bin/env python3
"""Stage 2 of the sports-car bake: the arrays tools/vehicles/sportcars_blender.py wrote (one per car) into
www/vehicles/sportcars.bin / .json / .jpg, the same layout as realcars.* (vehicles.js loadSet).

  python3 tools/vehicles/bake-sport-cars.py <work dir> <unpacked uploads dir> [out dir]

Each car is turned to the traffic renderer's frame (+x forward, y up from the ground under the tyres, z across),
scaled to its real length, and measured from its wheels: wheelbase, wheel radius, track and the axles' offset from
the body's middle (the game draws its own rolling, steering wheels there). Lamps take white at the front and red
at the back; paint is a flat swatch of the car's paint colour, which the game repaints per car; everything else is
a flat swatch of its own colour, except the G-Class, which keeps its texture. Vertices shared by a car's corners
(same place, normal and texture coordinate) are merged.
"""
import json, os, sys
import numpy as np
from PIL import Image

WORK, SRC = (sys.argv + ['', ''])[1:3]
OUT = sys.argv[3] if len(sys.argv) > 3 and not sys.argv[3].startswith('-') else os.path.join(os.path.dirname(__file__), '..', '..', 'www', 'vehicles')
NAMES = ['porsche911', 'audittrs', 'maseratigt', 'jaguargt2', 'gclass']
CLS = {'porsche911': 'coupe', 'audittrs': 'coupe', 'maseratigt': 'coupe', 'jaguargt2': 'coupe', 'gclass': 'suv'}
WHITE_LAMP, RED_LAMP = (0.92, 0.92, 0.86), (0.78, 0.04, 0.03)
AT, SW = 2048, 8
FRONT = {'-y': (0.0, -1.0), '+y': (0.0, 1.0), '-x': (-1.0, 0.0), '+x': (1.0, 0.0)}


def key_paint(img, lo, hi, key, keep=None):
    """(v1.3.3) a textured car whose paint has no hue of its own (black, silver): its paint's texels, the near-grey
    ones between luminances lo and hi, turned to a key colour (keeping their light and shade as a brightness ratio),
    so vehicles.js's hue mask (def.hueMask, with the key as the car's paint reference) repaints just those."""
    a = np.asarray(img, dtype=np.float64) / 255; lum = a @ np.array([0.2126, 0.7152, 0.0722]); sat = a.max(2) - a.min(2)
    ss = lambda e0, e1, x: np.clip((x - e0) / (e1 - e0), 0, 1) ** 2 * (3 - 2 * np.clip((x - e0) / (e1 - e0), 0, 1))
    w = ss(lo - 0.03, lo + 0.02, lum) * (1 - ss(hi - 0.02, hi + 0.03, lum)) * (1 - ss(0.06, 0.12, sat))
    if keep is not None: w = w * (1 - keep)   # (v1.3.6: the windows, meshycars_blender.py find_glass, aren't paint)
    w = (w > 0.5).astype(np.float64)   # (hard edged: a half-keyed texel keeps a tint of the key the respray then misses)
    ml = lum[w > 0.5].mean()
    kc = np.array(key)[None, None, :] * np.clip(lum / ml, 0.45, 1.7)[:, :, None]
    out = a * (1 - w[:, :, None]) + kc * w[:, :, None]
    return Image.fromarray(np.clip(np.round(out * 255), 0, 255).astype(np.uint8))


def main(NAMES=NAMES, CLS=CLS, SET='sportcars', SOURCE='Supplied by the project owner: Porsche, Audi TT RS, Maserati GranTurismo, Jaguar XKR GT2, Mercedes-Benz G-Class (see docs/SOURCES.md)', KEYS=None, SUB=None):
    # (KEYS, v1.3.3: per textured car, (lo, hi, key) for key_paint, or (None, None, ref): a car whose paint has a hue
    # of its own, ref its paint colour)
    KEYS = KEYS or {}
    atlas = Image.new('RGB', (AT, AT), (20, 20, 22))
    slots = [(1024, 0), (0, 1024), (1024, 1024)]   # (a textured car's texture in a quarter of its own: the swatches take the first)
    swatches = {}

    def swatch(rgb):
        key = tuple(int(round(min(1, max(0, c)) * 255)) for c in rgb)
        if key not in swatches:
            i = len(swatches); x, y = (i % (1024 // SW)) * SW, (i // (1024 // SW)) * SW
            atlas.paste(key, (x, y, x + SW, y + SW)); swatches[key] = ((x + SW / 2) / AT, (y + SW / 2) / AT)
        return swatches[key]

    out_P, out_N, out_UV, out_T, out_I, meta = [], [], [], [], [], []
    vbase = ibase = 0
    for name in NAMES:
        d = np.load(os.path.join(WORK, name + '.npz')); cfg = json.load(open(os.path.join(WORK, name + '.json')))
        P, N, UVs, K, C = d['P'].astype(np.float64), d['N'].astype(np.float64), d['UV'].astype(np.float64), d['K'], d['C']
        f = np.array(FRONT[cfg['front']]); r = np.array([f[1], -f[0]])
        body = K >= 0
        along = P[:, :2] @ f
        s = cfg['length'] / np.ptp(along[body]); P = P * s
        along = P[:, :2] @ f; across = P[:, :2] @ r; up = P[:, 2]
        xc = (along[body].max() + along[body].min()) / 2; zc = (across[body].max() + across[body].min()) / 2
        # wheels: the four corners of the wheel geometry (front/rear by the middle of the wheels, left/right by the body)
        w = ~body
        wa, wz, wu = along[w], across[w], up[w]
        mid = (wa.max() + wa.min()) / 2
        quads = []
        for isFront, fr in ((True, wa >= mid), (False, wa < mid)):
            for side in (wz >= zc, wz < zc):
                m = fr & side
                if m.sum() < 3: continue
                quads.append(dict(front=isFront, x=(wa[m].max() + wa[m].min()) / 2, z=(wz[m].max() + wz[m].min()) / 2, r=(wu[m].max() - wu[m].min()) / 2, lo=wu[m].min()))
        fq = [q for q in quads if q['front']]
        front_x = np.mean([q['x'] for q in fq])
        if cfg.get('wheels'):
            wr = cfg['wheels']['r']; rear_x = front_x - cfg['wheels']['wb']; ground = min(q['lo'] for q in fq)
            track = cfg['wheels'].get('track') or float(np.mean([abs(q['z'] - zc) for q in fq]) * 2)
        else:
            rq = [q for q in quads if not q['front']]
            rear_x = np.mean([q['x'] for q in rq]); wr = float(np.mean([q['r'] for q in quads])); ground = min(q['lo'] for q in quads)
            track = float(np.mean([abs(q['z'] - zc) for q in quads]) * 2)
        wb = float(front_x - rear_x); wx = float((front_x + rear_x) / 2 - xc)
        # the body in the game's frame
        b = body
        Pl = np.c_[along[b] - xc, up[b] - ground, across[b] - zc]
        Nl = np.c_[N[b][:, :2] @ f, N[b][:, 2], N[b][:, :2] @ r]
        T = K[b].astype(np.int64); Cb = C[b]; UVb = UVs[b]
        # (triangles stay whole: the body corners come in threes)
        assert len(Pl) % 3 == 0
        tri = Pl.reshape(-1, 3, 3); fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        Nl = Nl.reshape(-1, 3, 3); bad = (Nl * fn[:, None, :]).sum(2) < 0; Nl[bad] *= -1; Nl = Nl.reshape(-1, 3)
        if cfg.get('textured'):
            img = Image.open(os.path.join(SRC, cfg['textured'])).convert('RGB').resize((1024, 1024), Image.LANCZOS)
            if name in KEYS:
                lo_, hi_, key = KEYS[name]; cfg['paint'] = list(key)
                keep = np.asarray(Image.open(os.path.join(SRC, cfg['glass'])).convert('L').resize((1024, 1024), Image.NEAREST), dtype=np.float64) / 255 if cfg.get('glass') else None
                if lo_ is not None: img = key_paint(img, lo_, hi_, key, keep)
            sx, sy = slots.pop(0)
            atlas.paste(img, (sx, sy))
            # (v1.7.7: the G-Class's glb carries its texture coordinates the other way up: read as the others, its side
            # panels wore the wheel and the grille. Its v is taken as it comes)
            vv = UVb[:, 1] % 1.0 if name == 'gclass' else 1 - UVb[:, 1] % 1.0
            uv = np.c_[(sx + np.clip(UVb[:, 0] % 1.0, 0.001, 0.999) * 1024) / AT, (sy + np.clip(vv, 0.001, 0.999) * 1024) / AT]
        else:
            uv = np.zeros((len(Pl), 2))
            for i in range(0, len(Pl), 3):
                c = Cb[i]
                if c[0] < 0: c = WHITE_LAMP if Pl[i:i + 3, 0].mean() > 0 else RED_LAMP
                uv[i:i + 3] = swatch(c)
        # merge corners that are the same vertex
        # (and of the same part: a corner shared by a paint and a trim triangle would blend the part across both)
        key = np.c_[np.round(Pl * 2000), np.round(Nl * 60), np.round(uv * 8000), T].astype(np.int64)
        _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
        inv = inv.reshape(-1)
        Pv, Nv, UVv, Tv = Pl[first], Nl[first], uv[first], T[first]
        I = inv.astype(np.int64)
        nv = len(Pv); assert nv < 65536, f'{name}: {nv} vertices'
        L = float(np.ptp(Pv[:, 0])); Wd = float(np.ptp(Pv[:, 2])); H = float(Pv[:, 1].max())
        paint = cfg.get('paint', [0.5, 0.5, 0.5])
        meta.append(dict(name=name, cls=CLS[name], L=round(L, 3), W=round(Wd, 3), H=round(H, 3), wb=round(wb, 3), wr=round(float(wr), 3), wx=round(wx, 3), track=round(track, 3),
                         paint=[round(float(v), 3) for v in paint], full=True, vStart=vbase, vCount=nv, iStart=ibase, iCount=len(I)))
        print('%-11s L %.2f W %.2f H %.2f wb %.2f wr %.2f wx %+.2f track %.2f tris %d verts %d' % (name, L, Wd, H, wb, wr, wx, track, len(I) // 3, nv))
        out_P.append(Pv); out_N.append(Nv); out_UV.append(UVv); out_T.append(Tv); out_I.append(I)
        vbase += nv; ibase += len(I)
    os.makedirs(OUT, exist_ok=True)
    P = np.concatenate(out_P).astype(np.float32); N = np.concatenate(out_N); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    Nq = np.c_[np.clip(np.round(N * 127), -127, 127), np.zeros(len(N))].astype(np.int8)
    UV = np.clip(np.round(np.concatenate(out_UV) * 65535), 0, 65535).astype(np.uint16)
    T = np.concatenate(out_T).astype(np.uint8); I = np.concatenate(out_I).astype(np.uint16)
    layout = {}; data = b''; off = 0
    for k, arr in [('position', P), ('normal', Nq), ('uv', UV), ('part', T), ('index', I)]:
        bts = arr.tobytes(); layout[k] = dict(offset=off, bytes=len(bts)); data += bts; off += len(bts); pad = (-off) % 4; data += b'\0' * pad; off += pad
    open(os.path.join(OUT, SET + '.bin'), 'wb').write(data)
    json.dump(dict(source=SOURCE,
                   vertices=int(vbase), indices=int(ibase), layout=layout, cars=meta), open(os.path.join(OUT, SET + '.json'), 'w'), indent=1)
    # (SUB 0, v1.3.6: colour kept at full resolution, so a key colour's edge, the Meshy cars' glass, stays sharp)
    atlas.save(os.path.join(OUT, SET + '.jpg'), quality=86, optimize=True, **({} if SUB is None else dict(subsampling=SUB)))
    print('wrote', len(data) // 1024, 'KB +', os.path.getsize(os.path.join(OUT, SET + '.jpg')) // 1024, 'KB atlas,', len(swatches), 'swatches')


if __name__ == '__main__':
    main()
