"""Join finished city islands (tools/pipeline, CITY=...) to the county's world folder.

Usage: python3 merge_city.py <county world> <out world> <city build> [<city build> ...]
The county's own files are read, never changed: its roads keep their numbers, the city's follow after them. Writes
manifest.json (tiles, districts, `cities`), network.bin, stops.json and the city's tiles (their road numbers moved up),
and city/<key>/map/<i>_<j>.png, the city's own piece of the map picture (4 m a pixel, as the county's).
"""
import sys, os, json, zlib, struct
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'pipeline', 'cities'))
DT = {'f4': np.float32, 'i2': np.int16, 'u2': np.uint16, 'u1': np.uint8, 'i4': np.int32, 'u4': np.uint32, 'i1': np.int8}
PAL = np.array([[214, 232, 196], [242, 242, 238], [241, 239, 233], [196, 184, 172], [141, 207, 226], [164, 206, 144], [236, 234, 204], [190, 226, 168], [230, 227, 222], [212, 206, 212], [233, 229, 218],
                [226, 236, 214], [245, 240, 231], [178, 222, 160], [210, 226, 184], [192, 216, 168], [198, 222, 188], [232, 226, 230], [190, 181, 166], [250, 220, 146]], np.uint8)
def read(f):
    b = zlib.decompress(open(f, 'rb').read()); assert b[:4] == b'GCT1'; n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); o = 8 + n
    return h, {k: np.frombuffer(b, DT[t], c, o + off).copy() for k, (t, off, c) in h['arrays'].items()}
def pack(a, meta):
    hd = {'arrays': {}, **{k: v for k, v in meta.items() if k != 'arrays'}}; bl, off = [], 0
    for k, v in a.items():
        b = v.tobytes(); hd['arrays'][k] = [{v: q for q, v in DT.items()}[v.dtype.type], off, int(v.size)]; p = (-len(b)) % 8; bl += [b, b'\0' * p]; off += len(b) + p
    j = json.dumps(hd, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * ((-(len(j) + 8)) % 8); return b'GCT1' + struct.pack('<I', len(j)) + j + b''.join(bl)
base, out, cities = sys.argv[1], sys.argv[2], sys.argv[3:]
man = json.load(open(f'{base}/manifest.json')); H, N = read(f'{base}/network.bin'); stops = json.load(open(f'{base}/stops.json'))
man['countyTiles'] = len(man['tiles']); man['cities'] = []; N['lift'] = np.zeros(0, np.uint16); have = set(man['tiles']); names = H['names']; ni = {n: i for i, n in reversed(list(enumerate(names)))}
for d in cities:
    m = json.load(open(f'{d}/manifest.json')); h, a = read(f'{d}/network.bin'); assert h['classes'] == H['classes']; C = m['city']; key = C['key']
    assert not have & set(m['tiles']), 'a city tile lands on one already there'
    ne, nn, npt, nc, ns = len(N['ea']), len(N['nodes']) // 3, len(N['pts']) // 3, len(H['controllers']), len(H['busStops'])
    nm = np.array([ni.setdefault(n, len(names)) if n in ni or not names.append(n) and not ni.update({n: len(names) - 1}) else 0 for n in h['names']], np.int32)
    for k in ('name', 'ref'): a[k] = nm[a[k]]
    for k in ('ea', 'eb'): a[k] = a[k] + nn
    a['pstart'] = a['pstart'] + npt
    for k in ('sigA', 'sigB'): a[k] = np.where(a[k] >= 0, a[k] + nc, a[k]).astype(np.int32)
    for k in N: N[k] = np.concatenate([N[k], a[k].astype(N[k].dtype)])
    for c in h['controllers']:
        for q in c['approaches']: q[0] += ne
        H['controllers'].append(c)
    for c in h['crossings']: c[0] += ne; H['crossings'].append(c)
    H['busStops'] += h['busStops']; stops['stops'] += [[s[0], s[1], s[0], s[1]] for s in h['busStops']]
    for r in h['routes']:
        for q in r['seq']: q[0] += ne
        for q in r['stops']: q[0] += ns
        H['routes'].append(r)
    for k, v in C['landings'].items(): v[0] += ne; v[1] += nn
    man['tiles'] += m['tiles']; have |= set(m['tiles']); seen = {x['name'] for x in man['districts']}
    for x in m['districts']:
        x['city'] = key
        if x['name'] in seen: x['name'] = f"{x['name']} ({C['name']})"
        man['districts'].append(x)
    os.makedirs(f'{out}/tiles', exist_ok=True); T = [tuple(map(int, t.split('_'))) for t in m['tiles']]; x0, z0 = min(t[0] for t in T) // 4 * 4, min(t[1] for t in T) // 4 * 4; x1, z1 = max(t[0] for t in T) + 1, max(t[1] for t in T) + 1
    im = np.empty(((z1 - z0) * 64, (x1 - x0) * 64, 3), np.uint8); im[:] = PAL[4]; dry = []; low = {}
    for ix, iz in T:
        th, ta = read(f'{d}/tiles/{ix}_{iz}.bin'); th['edges'] = [e + ne for e in th['edges']]; b = ta['brM']
        if len(b): b = b.reshape(-1, 4); b[:, 3] = np.where(b[:, 3] >= 0, b[:, 3] + ne, b[:, 3]); ta['brM'] = b.ravel()
        open(f'{out}/tiles/{ix}_{iz}.bin', 'wb').write(zlib.compress(pack(ta, th), 6)); low[ix, iz] = th['hmin'] + ta['h'].min() / 100
        lc = PAL[ta['lc'].reshape(128, 128)].astype(np.uint16); im[(iz - z0) * 64:(iz - z0 + 1) * 64, (ix - x0) * 64:(ix - x0 + 1) * 64] = ((lc[::2, ::2] + lc[1::2, ::2] + lc[::2, 1::2] + lc[1::2, 1::2]) // 4).astype(np.uint8)
    # dry land: no sea in the tile or any beside it (the sea is drawn everywhere else, wherever the ground is below it)
    for (ix, iz) in T:
        if all(low.get((ix + p, iz + q), 0) >= 12.02 for p in (-1, 0, 1) for q in (-1, 0, 1)): dry.append(f'{ix}_{iz}')
    im = np.concatenate([im, np.tile(PAL[4], (im.shape[0], -im.shape[1] % 256, 1))], 1); im = np.concatenate([im, np.tile(PAL[4], (-im.shape[0] % 256, im.shape[1], 1))], 0)     # sea out to the edge of the last pictures
    pic = Image.fromarray(im.astype(np.uint8)); os.makedirs(f'{out}/city/{key}/map', exist_ok=True)
    for i in range(0, pic.width, 256):
        for j in range(0, pic.height, 256): pic.crop((i, j, i + 256, j + 256)).quantize(200).save(f'{out}/city/{key}/map/{i // 256}_{j // 256}.png', optimize=True)
    C['map'] = dict(x0=x0 * 256, z0=z0 * 256, mpx=4, w=(pic.width + 255) // 256 * 256, h=(pic.height + 255) // 256 * 256, tile=256); C['dry'] = dry; C['tiles'] = m['tiles']; C['net'] = [ne, ne + len(a['ea'])]
    json.dump(C.pop('far'), open(f'{out}/city/{key}/far.json', 'w'), separators=(',', ':')); lm = C.pop('landmarks'); json.dump(dict(landmarks=lm, walls=C.pop('walls'), vols=C.pop('vols'), things=C.pop('things')), open(f'{out}/city/{key}/places.json', 'w'), separators=(',', ':')); man['cities'].append(C)
    print(C['name'], len(T), 'tiles', len(dry), 'dry', len(a['ea']), 'roads and paths', len(lm), 'landmarks', 'roads from', ne)
json.dump(man, open(f'{out}/manifest.json', 'w'), separators=(',', ':'), ensure_ascii=False); json.dump(stops, open(f'{out}/stops.json', 'w'), separators=(',', ':'))
# a county road that ran on past the old edge of the map stops there now: an island may lie beyond it
CT = have - set(man['tiles'][:man['countyTiles']]); cut = set(); P = N['pts'].reshape(-1, 3); ND = N['nodes'].reshape(-1, 3); K = np.floor(P[:, [0, 2]] / 256).astype(int); inC = np.array([f'{i}_{j}' in CT for i, j in K])
for e in range(len(read(f'{base}/network.bin')[1]['ea'])):
    s, n = int(N['pstart'][e]), int(N['pcount'][e]); c = inC[s:s + n]
    if not c.any() or N['flags'][e] & 4: continue
    keep = np.flatnonzero(~c); a, b = (int(keep[0]), int(keep[-1])) if len(keep) else (0, 0)
    if b - a < 1:     # wholly beyond the edge: a stub no one can use, that shapes no ground (the numbers of the rest must not move)
        N['flags'][e] = 8; N['pcount'][e] = 2; N['name'][e] = -1; P[s + 1] = P[s] + [1, 0, 0]; N['len'][e] = 1; cut.add(e); continue
    if a > 0: ND[N['ea'][e]] = P[s + a]; N['cutA'][e] = 0
    if b < n - 1: ND[N['eb'][e]] = P[s + b]; N['cutB'][e] = 0
    N['pstart'][e] = s + a; N['pcount'][e] = b - a + 1; q = P[s + a:s + b + 1]; N['len'][e] = np.hypot(np.diff(q[:, 0]), np.diff(q[:, 2])).sum(); cut.add(e)
N['pts'], N['nodes'] = P.ravel(), ND.ravel(); H['crossings'] = [c for c in H['crossings'] if c[0] not in cut]; print('county roads ended at the coast', len(cut))
H.pop('arrays'); open(f'{out}/network.bin', 'wb').write(zlib.compress(pack(N, H), 6)); print('all', len(N['ea']), 'roads and paths', len(N['pts']) // 3, 'points', os.path.getsize(f'{out}/network.bin'), 'bytes')
