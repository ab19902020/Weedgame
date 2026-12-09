#!/usr/bin/env python3
"""(v1.7.7) Smooth a car set's faceted bodies by angle, in place, as Blender's "smooth by angle" does.

Several pack cars came flat-shaded or half so (every triangle its own normal), which read as blocky panels in the
game. For each vertex this averages the normals of every triangle that meets at its position within ANGLE degrees
of the vertex's own normal (weighted by each triangle's corner angle and area), so curved panels shade smoothly
while real creases (window frames, panel breaks, arches) stay sharp. Only the normals change. Positions, texture
coordinates, parts and indices are kept, and so is each car's far body, smoothed the same way.

  python3 tools/vehicles/smooth_normals.py <set> <car>[,<car>...] [angle degrees, default 35]
"""
import json, os, sys
import numpy as np

SET, NAMES = sys.argv[1], sys.argv[2].split(',')
ANGLE = float(sys.argv[3]) if len(sys.argv) > 3 else 35.0
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'www', 'vehicles')
J = json.load(open(os.path.join(D, SET + '.json'))); L = J['layout']
B = bytearray(open(os.path.join(D, SET + '.bin'), 'rb').read())
u32 = L['index'].get('type') == 'u32'
P = np.frombuffer(B, np.float32, L['position']['bytes'] // 4, L['position']['offset']).reshape(-1, 3).astype(np.float64)
NQ = np.frombuffer(B, np.int8, L['normal']['bytes'], L['normal']['offset']).reshape(-1, 4).copy()
I = np.frombuffer(B, np.uint32 if u32 else np.uint16, L['index']['bytes'] // (4 if u32 else 2), L['index']['offset'])
cos_t = np.cos(np.radians(ANGLE))


def smooth(e):
    vs, vc = e['vStart'], e['vCount']
    t = I[e['iStart']:e['iStart'] + e['iCount']].astype(np.int64).reshape(-1, 3)
    p = P[vs:vs + vc]; n0 = NQ[vs:vs + vc, :3].astype(np.float64); n0 /= np.linalg.norm(n0, axis=1, keepdims=True) + 1e-9
    fn = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); area2 = np.linalg.norm(fn, axis=1)
    ok = area2 > 1e-12; fu = np.zeros_like(fn); fu[ok] = fn[ok] / area2[ok, None]
    # (a face whose winding disagrees with its own vertex normals: take its normal the way they point)
    flip = (n0[t].sum(1) * fu).sum(1) < 0; fu[flip] *= -1
    # corner angles
    ang = np.zeros(t.shape)
    for k in range(3):
        a = p[t[:, (k + 1) % 3]] - p[t[:, k]]; b = p[t[:, (k + 2) % 3]] - p[t[:, k]]
        ang[:, k] = np.arccos(np.clip((a * b).sum(1) / (np.linalg.norm(a, axis=1) * np.linalg.norm(b, axis=1) + 1e-12), -1, 1))
    # every corner keyed by its position (2 mm)
    key = np.round(p / 0.002).astype(np.int64); _, pid = np.unique(key, axis=0, return_inverse=True); pid = pid.reshape(-1)
    cv = t.reshape(-1); cf = np.repeat(np.arange(len(t)), 3); cw = (ang.reshape(-1) * np.sqrt(area2[cf])) * ok[cf]
    cp = pid[cv]
    order = np.argsort(cp, kind='stable'); cp_s = cp[order]
    starts = np.searchsorted(cp_s, np.arange(pid.max() + 2))
    out = n0.copy()
    for v in range(vc):
        g = pid[v]; cs = order[starts[g]:starts[g + 1]]
        f = cf[cs]; d = fu[f] @ n0[v]
        m = d > cos_t
        if not m.any(): continue
        s = (fu[f[m]] * cw[cs[m], None]).sum(0); ln = np.linalg.norm(s)
        if ln > 1e-9: out[v] = s / ln
    changed = np.degrees(np.arccos(np.clip((out * n0).sum(1), -1, 1)))
    NQ[vs:vs + vc, :3] = np.clip(np.round(out * 127), -127, 127).astype(np.int8)
    return float((changed > 2).mean() * 100), float(np.percentile(changed, 95))


for c in J['cars']:
    if c['name'] not in NAMES: continue
    a = smooth(c); b = smooth(c['far']) if c.get('far') else (0, 0)
    print('%-12s near: %.0f%% of normals turned (95th pct %.1f deg); far: %.0f%%' % (c['name'], a[0], a[1], b[0]))
o = L['normal']; B[o['offset']:o['offset'] + o['bytes']] = NQ.tobytes()
open(os.path.join(D, SET + '.bin'), 'wb').write(bytes(B))
