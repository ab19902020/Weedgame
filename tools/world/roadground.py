"""Where a road or path that is no bridge or tunnel runs well above or below the ground under it (the game would raise a wall or cut a
trench there): python3 roadground.py WWW [metres]"""
import sys, os, glob, json, collections
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'pipeline'))
from lidar_buildings import read_tile
import zlib, struct
W = sys.argv[1] + '/world'; LIM = float(sys.argv[2]) if len(sys.argv) > 2 else 2.5; DT = {'f4': np.float32, 'i2': np.int16, 'u2': np.uint16, 'u1': np.uint8, 'i4': np.int32, 'u4': np.uint32, 'i1': np.int8}
b = zlib.decompress(open(W + '/network.bin', 'rb').read()); n = struct.unpack('<I', b[4:8])[0]; H = json.loads(b[8:8 + n]); N = {k: np.frombuffer(b, DT[t], c, 8 + n + off) for k, (t, off, c) in H['arrays'].items()}
P = N['pts'].reshape(-1, 3); E = np.repeat(np.arange(len(N['pstart'])), N['pcount']); assert (N['pstart'][1:] >= N['pstart'][:-1]).all(); I = np.concatenate([np.arange(s, s + c) for s, c in zip(N['pstart'], N['pcount'])]); Q = P[I]
fl = N['flags'][E]; ok = (fl & 12) == 0; ok &= fl != 0; Q, E = Q[ok], E[ok]; T = np.floor(Q[:, [0, 2]] / 256).astype(int); g = np.full(len(Q), np.nan); o = np.lexsort((T[:, 1], T[:, 0])); s = np.flatnonzero(np.r_[True, (np.diff(T[o], axis=0) != 0).any(1)]); man = json.load(open(W + '/manifest.json')); isl = {k: c['key'] for c in man['cities'] for k in c['tiles']}
for a, z in zip(s, np.r_[s[1:], len(o)]):
    i = o[a:z]; ix, iz = T[i[0]]; f = f'{W}/tiles/{ix}_{iz}.bin'
    if not os.path.exists(f): continue
    h, A = read_tile(f); G = A['h'].reshape(65, 65) / 100 + h['hmin']; u, v = (Q[i, 0] - ix * 256) / 4, (Q[i, 2] - iz * 256) / 4; c, r = np.minimum(u.astype(int), 63), np.minimum(v.astype(int), 63); u, v = u - c, v - r
    g[i] = (G[r, c] * (1 - u) + G[r, c + 1] * u) * (1 - v) + (G[r + 1, c] * (1 - u) + G[r + 1, c + 1] * u) * v
d = Q[:, 1] - g; bad = np.abs(d) > LIM; W2 = collections.defaultdict(list)
for k in np.flatnonzero(bad): W2[E[k]].append(k)
C = collections.Counter(); L = []
for e, k in W2.items(): j = max(k, key=lambda q: abs(d[q])); key = isl.get(f'{T[j][0]}_{T[j][1]}', 'county'); drive = bool(N['flags'][e] & 16); C[key, 'road' if drive else 'path', 'above' if d[j] > 0 else 'below'] += 1; L.append((abs(d[j]), key, int(e), H['classes'][N['cls'][e]], round(float(d[j]), 1), len(k), int(N['pcount'][e]), [round(float(v), 1) for v in Q[j]], int(N['flags'][e]), H['names'][N['name'][e]] if N['name'][e] >= 0 else ''))
print('roads and paths', len(N['ea']), 'off the ground by more than', LIM, 'm:', len(L)); [print(' ', *k, v) for k, v in sorted(C.items())]
for q in sorted(L, reverse=True)[:int(sys.argv[3]) if len(sys.argv) > 3 else 40]: print(*q[1:])
