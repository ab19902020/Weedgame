"""Where a city island's own tiles meet the county's high ground, the ground used to stop dead: a drop of up to 70 m with nothing drawn on it.
This shapes a real cliff there: a rounded edge, a steep craggy face, a scree foot running out under the sea.

Usage: python3 cliffs.py <world> [city_edges.json]
city_edges.json: [tile, dx, dz, [[metres along that side, the county's height there], ...]] for every such side (tests/edgejump.sh writes it).
Run it after merge_city.py. It is safe to run again: the untouched heights are kept in each tile as `h0`.
"""
import sys, os, json, zlib, struct
import numpy as np
DT = {'f4': np.float32, 'i2': np.int16, 'u2': np.uint16, 'u1': np.uint8, 'i4': np.int32, 'u4': np.uint32, 'i1': np.int8}
def read(f):
    b = zlib.decompress(open(f, 'rb').read()); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); o = 8 + n
    return h, {k: np.frombuffer(b, DT[t], c, o + off).copy() for k, (t, off, c) in h['arrays'].items()}
def pack(a, meta):
    hd = {'arrays': {}, **{k: v for k, v in meta.items() if k != 'arrays'}}; bl, off = [], 0
    for k, v in a.items():
        b = v.tobytes(); hd['arrays'][k] = [{v: q for q, v in DT.items()}[v.dtype.type], off, int(v.size)]; p = (-len(b)) % 8; bl += [b, b'\0' * p]; off += len(b) + p
    j = json.dumps(hd, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * ((-(len(j) + 8)) % 8); return b'GCT1' + struct.pack('<I', len(j)) + j + b''.join(bl)
SEA = 12.0; W = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(sys.argv[2] if len(sys.argv) > 2 else f'{here}/city_edges.json'))
def lattice(i, j, k): return np.modf(np.abs(np.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453))[0]
def noise(x, z, s, k):
    x, z = x / s, z / s; i, j = np.floor(x), np.floor(z); u, v = x - i, z - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return (lattice(i, j, k) * (1 - u) + lattice(i + 1, j, k) * u) * (1 - v) + (lattice(i, j + 1, k) * (1 - u) + lattice(i + 1, j + 1, k) * u) * v
pts = []
for t, dx, dz, l in E:
    tx, tz = map(int, t.split('_'))
    s = np.arange(0, 257, 4.0); h = np.interp(s, [q[0] for q in l], [q[1] for q in l])
    for u, y in zip(s, h): pts.append((tx * 256 + ((256 if dx > 0 else 0) if dx else u), tz * 256 + ((256 if dz > 0 else 0) if dz else u), y))
pts = np.array(pts); tiles = {tuple(map(int, e[0].split('_'))) for e in E}
near = {(a + i, b + j) for a, b in tiles for i in (-1, 0, 1) for j in (-1, 0, 1)}
man = json.load(open(f'{W}/manifest.json')); own = {tuple(map(int, t.split('_'))) for c in man['cities'] for t in c['tiles']}
def shape(x, z):
    """height of the cliff at each point, and how far down its face it is (0 edge, 1 foot; above 1 the sea bed)"""
    d = np.full(x.shape, 1e9); H = np.zeros(x.shape); ws = np.zeros(x.shape); wh = np.zeros(x.shape)
    box = pts[(pts[:, 0] > x.min() - 190) & (pts[:, 0] < x.max() + 190) & (pts[:, 1] > z.min() - 190) & (pts[:, 1] < z.max() + 190)]
    if not len(box): return None, None
    for px, pz, y in box: d = np.minimum(d, np.hypot(x - px, z - pz))
    for px, pz, y in box:
        q = np.hypot(x - px, z - pz); w = 1 / (q - d + 1.0) ** 2 * (q < d + 45); ws += w; wh += w * y
    H = wh / ws; D = np.maximum(0, H - SEA); n1, n2 = noise(x, z, 46, 1), noise(x, z, 17, 2)
    wide = (D * .62 + 14) * (.72 + n1 * .75); t = d / wide
    f = np.interp(t, [0, .06, .16, .34, .52, .66, .82, 1, 1.6, 2.6], [1, .985, .9, .6, .33, .19, .08, -.02, -.09, -.2])
    y = SEA + np.where(f > 0, D * f, D.clip(18) * f); face = np.interp(t, [0, .08, .2, .7, 1, 1.2], [0, .2, 1, 1, .35, 0])
    y += face * ((n2 - .5) * D * .13 + (noise(x, z, 9, 3) - .5) * np.minimum(5, D * .12)); y = np.where(d < .01, H, y); return y, t
done = buried = 0; log = []
for ix, iz in sorted(near & own):
    f = f'{W}/tiles/{ix}_{iz}.bin'
    if not os.path.exists(f): continue
    h, a = read(f); n = int(round(a['h'].size ** .5)); src = a['h0'] if 'h0' in a else a['h']; hm = h.get('hmin0', h['hmin'])
    old = hm + src.reshape(n, n).astype(np.float64) / 100; g = np.arange(n) * 256 / (n - 1); X, Z = np.meshgrid(ix * 256 + g, iz * 256 + g); y, t = shape(X, Z)
    if y is None: continue
    new = np.maximum(old, y); ch = new > old + .05
    if not ch.any(): continue
    c = np.arange(128) * 2 + 1.0; CX, CZ = np.meshgrid(ix * 256 + c, iz * 256 + c); cy, ct = shape(CX, CZ); q = lambda A, x, z: None
    # which 2 m squares are now cliff, and what covers them
    fi = c / 256 * (n - 1); i0 = np.floor(fi).astype(int).clip(0, n - 2); fr = fi - i0
    lerp = lambda A: ((A[i0][:, i0] * (1 - fr) + A[i0][:, i0 + 1] * fr).T * (1 - fr)).T + ((A[i0 + 1][:, i0] * (1 - fr) + A[i0 + 1][:, i0 + 1] * fr).T * fr).T
    o2, n2 = lerp(old), lerp(new); mine = n2 > o2 + .3; gz, gx = np.gradient(new, 256 / (n - 1)); sl = lerp(np.hypot(gx, gz)); lc0 = (a['lc0'] if 'lc0' in a else a['lc']).reshape(128, 128); lc = lc0.copy(); sc = np.zeros((128, 128), np.uint8)
    dry = mine & (n2 > SEA - .2); rock = dry & (sl > .62); sand = dry & ~rock & (n2 < SEA + 3); grass = dry & ~rock & ~sand
    lc[rock] = 18; sc[rock] = 21; lc[sand] = 19; sc[sand] = 20; lc[grass] = np.where(noise(CX, CZ, 13, 5)[grass] > .55, 15, 0)
    street = np.isin(lc0, (1, 2, 3, 8, 9, 12)) & mine & (n2 > o2 + .6); buried += int(street.sum()); 
    if street.any(): log.append((ix, iz, int(street.sum())))
    if 'h0' not in a: a['h0'] = a['h'].copy(); h['hmin0'] = h['hmin']; a['lc0'] = a['lc'].copy()
    if 'tr' in a and len(a['tr']):
        T = a.get('tr0', a['tr']).reshape(-1, 4); a['tr0'] = T.ravel().copy(); i = (T[:, 0] / 2).astype(int).clip(0, 127); j = (T[:, 1] / 2).astype(int).clip(0, 127); a['tr'] = T[~(mine[j, i] & (sl[j, i] > .45))].ravel()
    h['hmin'] = float(np.floor(new.min())); a['h'] = np.round((new - h['hmin']) * 100).astype(src.dtype); a['lc'] = lc.ravel().astype(a['lc0'].dtype); a['sc'] = sc.ravel(); done += 1
    open(f, 'wb').write(zlib.compress(pack(a, h), 6))
print('tiles reshaped', done, '| street squares covered', buried, log[:12])
