"""Buildings of the map that really float: houseboats, moored ships, river piers, and the red columns of the old Blackfriars railway bridge.
Usage: python3 boats.py <world> . Each is taken out of its tile (class 13, nothing drawn) and handed to the hand-made shapes instead
(`boat`, `pontoon`, `bfcol`, `bfstation` in cityLondon57.js) through the city's places.json. Safe to run again.
"""
import sys, json, zlib, struct, os
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'pipeline'))
from lidar_buildings import read_tile, write_tile
W = sys.argv[1]; man = json.load(open(f'{W}/manifest.json')); SEA = 12.0
KEEP = ('London Eye', 'HMS Belfast'); SKIP = {('-4_-37', 1), ('-4_-37', 2)}                      # Tower Bridge's own piers
for c in man['cities']:
    pf = f"{W}/city/{c['key']}/places.json"
    if not os.path.exists(pf): continue
    J = json.load(open(pf)); had = [l for l in J['landmarks'] if l['id'] in ('boat', 'pontoon', 'bfcol', 'bfstation')]; known = {l['oid'] for l in had}; new = []
    marks = [np.array(l['ring']).mean(0) for l in J['landmarks'] if l not in had]
    for t in c['tiles']:
        h, a = read_tile(f'{W}/tiles/{t}.bin')
        if 'bC' not in a or not len(a['bC']): continue
        ix, iz = map(int, t.split('_')); lc = a['lc'].reshape(128, 128); M = a['bM'].reshape(-1, 16).copy(); C = a['bC'].reshape(-1, 2) / 10.; R = a['bR']; P = a['bP']; p = ri = 0; hit = False
        for b in range(len(P)):
            n = int(P[b]); q = C[p:p + int(R[ri])]; p += int(R[ri:ri + n].sum()); ri += n
            if M[b][10] == 13 or (t, b) in SKIP: continue
            i = (q / 2).astype(int).clip(0, 127); nm = h['bn'][b] if b < len(h['bn']) else ''
            if nm == 'London Blackfriars Railway Station':                                      # it stands on a bridge right across the river
                w = q + [ix * 256, iz * 256]; M[b][10] = 13; hit = True; new.append(dict(id='bfstation', name=nm, ring=[[round(float(x), 2), round(float(z), 2)] for x, z in w], base=SEA, low=SEA, wall=13, oid=f'wet{t}#{b}', parts=[], ax=[0, 1])); continue
            if (lc[i[:, 1], i[:, 0]] == 4).mean() <= .85 or nm in KEEP: continue
            w = q + [ix * 256, iz * 256]; m = w.mean(0)
            if marks and min(np.hypot(*(m - k)) for k in marks) < 12: continue
            v = np.linalg.svd(w - m, full_matrices=False)[2]; L, D = np.ptp((w - m) @ v.T, 0); wall = float(M[b][2]); M[b][10] = 13; hit = True
            if L < 7 and D < 3.5: continue                                                      # a mooring post
            kind = 'bfcol' if L < 9 and D > 4 and abs(wall - 10) < .1 else 'boat' if D < 17 and L > D * 2.1 and wall < 60 and 'Station' not in nm and not (L > 60 and D < 11 and not nm) else 'pontoon'
            new.append(dict(id=kind, name=nm, ring=[[round(float(x), 2), round(float(z), 2)] for x, z in w], base=SEA, low=SEA, wall=round(min(wall, 8), 1), oid=f'wet{t}#{b}', parts=[], ax=[round(float(v[0][0]), 3), round(float(v[0][1]), 3)], L=round(float(L), 1), D=round(float(D), 1)))
        if hit: a['bM'] = M.ravel(); write_tile(f'{W}/tiles/{t}.bin', h, a)
    new = [l for l in new if l['oid'] not in known]
    if new: J['landmarks'] += new; json.dump(J, open(pf, 'w'), separators=(',', ':'), ensure_ascii=False)
    print(c['key'], {k: sum(l['id'] == k for l in had + new) for k in ('boat', 'pontoon', 'bfcol', 'bfstation')}, 'new', len(new))
