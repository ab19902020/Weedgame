"""Buildings the real map draws twice (an outline inside another outline, on any island): python3 dedupe.py WWW [--dry]
The lesser of a pair is taken out (class 13, which the game draws nothing for, so every index stays as it was); a taller
one standing on a wider one has its shared walls drawn in by half a metre, so the two fronts never fight over one plane."""
import sys, os, glob, json
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import numpy as np, shapely
from multiprocessing import Pool
from lidar_buildings import read_tile, write_tile
WWW = sys.argv[1]; DRY = '--dry' in sys.argv; T = 256
path = lambda k: f'{WWW}/world/tiles/{k}.bin'

def read(f):
    k = os.path.basename(f)[:-4]; ix, iz = map(int, k.split('_')); h, A = read_tile(f)
    if not len(A.get('bM', ())): return []
    M = A['bM'].reshape(-1, 16); P, R, C = A['bP'].astype(int), A['bR'].astype(int), A['bC'].reshape(-1, 2) / 10.; o = []; a = b = 0
    for i in range(len(M)):
        n = R[a]; ring = C[b:b + n] + [ix * T, iz * T]; at = b; b += int(R[a:a + P[i]].sum()); a += P[i]
        if n > 2 and M[i][10] != 13: o.append((k, i, ring, float(M[i][0]) + h.get('hmin', 0) + float(M[i][2]), at, float(M[i][2]), M[i][14] > .5))
    return o

def fix(job):
    k, gone, moved = job; h, A = read_tile(path(k)); M = A['bM'].reshape(-1, 16).copy(); C = A['bC'].reshape(-1, 2).copy()
    for i in gone: M[i][10] = 13
    ix, iz = map(int, k.split('_'))
    for at, ring in moved: C[at:at + len(ring)] = np.round((np.array(ring) - [ix * T, iz * T]) * 10).astype(C.dtype)
    A['bM'] = M.ravel(); A['bC'] = C.ravel(); write_tile(path(k), h, A)

if __name__ == '__main__':
    with Pool(4) as p: B = [b for q in p.imap(read, sorted(glob.glob(path('*'))), chunksize=40) for b in q]
    site = {(s['bkey'], s['bi']) for s in json.load(open(WWW + '/world/interiors.json'))['sites'] if s.get('bkey')}
    G = shapely.make_valid(shapely.polygons([shapely.linearrings(b[2]) for b in B])); A = shapely.area(G); t = shapely.STRtree(G)
    i, j = t.query(G, predicate='intersects'); m = i < j; i, j = i[m], j[m]; I = shapely.area(shapely.intersection(G[i], G[j])); f = I / np.maximum(np.minimum(A[i], A[j]), .1)
    gone = {}; moved = {}; n = dict(same=0, inside=0, stands=0, enterable=0, partly=0)
    for a, b, q in sorted(((a, b, q) for a, b, q, w in zip(i, j, f, I) if q > .6 and w > 4), key=lambda v: -A[v[0]] - A[v[1]]):
        if A[a] < A[b]: a, b = b, a                                                  # a: the wider, b: the one inside it
        if a in gone or b in gone: continue
        sa, sb = (B[v][6] or (B[v][0], B[v][1]) in site for v in (a, b)); r = A[b] / A[a]; up = B[b][3] > B[a][3] + .8
        if sb and not sa: d = a if r > .55 else None; n['enterable'] += 1            # a landmark, or a place you can walk into, always stays
        elif sa and sb: d = None; n['enterable'] += 1
        elif r > .85: d = b if sa or not up else a; n['same'] += 1
        elif not up or sa: d = b; n['inside'] += 1
        else: d = None; n['stands'] += 1
        if d is not None: gone[d] = 1; continue
        if q < .85: n['partly'] += 1; continue
        g = G[b].buffer(-.5) if not sb else None; e = G[a].boundary
        if g is None or g.is_empty: continue
        if g.geom_type != 'Polygon': continue
        near = shapely.distance(shapely.points(B[b][2]), e) < .45; ring = [list(map(float, shapely.get_coordinates(shapely.shortest_line(shapely.Point(v), g.boundary))[1])) if c else list(map(float, v)) for v, c in zip(B[b][2], near)]
        if near.any(): moved.setdefault(B[b][0], []).append((B[b][4], ring))
    jobs = {}
    for d in gone: jobs.setdefault(B[d][0], [[], []])[0].append(B[d][1])
    for k, v in moved.items(): jobs.setdefault(k, [[], []])[1].extend(v)
    print('buildings', len(B), 'taken out', len(gone), 'drawn in', sum(map(len, moved.values())), n, 'tiles', len(jobs))
    if not DRY:
        with Pool(4) as p: p.map(fix, [(k, g, m) for k, (g, m) in jobs.items()])
