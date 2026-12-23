"""What build_world.py does differently for a city island: the cut edge, the coast road, the shore, the map picture."""
import heapq, scipy.sparse, scipy.sparse.linalg, os, re, json, math, base64
import numpy as np, shapely
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union
from scipy import ndimage
from PIL import Image
from geo import CITY as C, E0, N0, K, TILE
SEA = 12.0
RANK = {'motorway': 10, 'trunk': 9, 'primary': 8, 'secondary': 7, 'tertiary': 6, 'motorway_link': 8, 'trunk_link': 7, 'primary_link': 6,
        'secondary_link': 5, 'tertiary_link': 5, 'unclassified': 4, 'residential': 3}
# the same colours as the county's map picture (tools/world/rebuild_overview.mjs)
PAL = np.array([[214, 232, 196], [242, 242, 238], [241, 239, 233], [196, 184, 172], [141, 207, 226], [164, 206, 144], [236, 234, 204], [190, 226, 168], [230, 227, 222],
                [212, 206, 212], [233, 229, 218], [226, 236, 214], [245, 240, 231], [178, 222, 160], [210, 226, 184], [192, 216, 168], [198, 222, 188], [232, 226, 230], [190, 181, 166], [250, 220, 146]], np.uint8)
w_ = lambda e, n: ((e - E0) / K, -(n - N0) / K)


def heights(buildings, data, key):
    """Heights the map leaves out: known towers first (citylook.TALL), then the open Overture set (Microsoft's measured
    heights, ODbL) for the bigger buildings; it reads small houses and tall towers low, so it's not used for those."""
    from citylook import TALL
    f = os.path.join(data, key + '_heights.json'); H = json.load(open(f)) if os.path.exists(f) else {}; n = [0, 0]; out = []
    for oid, rings, t in buildings:
        t = dict(t); k = TALL[key].get(t.get('name', ''))
        if k: t['height'] = str(k); n[0] += 1
        elif not t.get('height') and not t.get('building:levels') and t['building'] not in ('house', 'terrace', 'semidetached_house', 'detached', 'bungalow', 'garage', 'garages', 'shed', 'roof'):
            h = H.get(oid)
            if h and h[0] > 3.2 and h[1] > 140: t['height'] = f'{h[0] * 1.08 + (.8 if h[0] > 11 else 0):.1f}'; t['roof:height'] = t.get('roof:height', '0') if h[1] > 500 else t.get('roof:height', '2.5'); n[1] += 1
        out.append((oid, rings, t))
    print('heights: known', n[0], 'open set', n[1], flush=True); return out


class Shore:
    SEA = SEA

    def __init__(s, data, tm):
        s.tm = tm; s.cls, s.dist, s.dock, s.dout = np.load(os.path.join(data, 'shore.npy'))
        j = json.load(open(os.path.join(data, 'shore.json'))); s.cover = Polygon(j['cover']).buffer(0); s.airport = Polygon(j['airport'])
        s.landside = Polygon(j['landside']).buffer(0) if j['landside'] else None
        land = s.cls > 0; H, W = land.shape
        near = ndimage.distance_transform_edt(~land) * tm['res'] < 135; s.near = near
        def runs(m, q=4):     # rows of boxes 16 m deep, joined: the outline to 16 m
            m = m[:H // q * q, :W // q * q].reshape(H // q, q, W // q, q).any((1, 3)); out = []
            for r in range(m.shape[0]):
                c = np.flatnonzero(np.diff(np.r_[0, m[r].astype(int), 0]))
                for a, b in zip(c[::2], c[1::2]): x0, z0 = s.world(a * q, r * q); x1, z1 = s.world(b * q, (r + 1) * q); out.append(box(x0, z0, x1, z1))
            return unary_union(out)
        s.land_poly = runs(land); s.tile_area = runs(near); s.landings = {}; s.vols = {}; s.volout = []; s.handparts = {}; s.things = []; s.dockrings = [Polygon(r) for r in j.get('docks', [])]
        s.river = unary_union([Polygon(r).buffer(0) for r in j.get('river', [])]).difference(unary_union([Polygon(r).buffer(0) for r in j.get('riverholes', [])])) if j.get('river') else Polygon()

    # grid cell edges (col, row) -> world
    def world(s, c, r): t = s.tm; return w_(t['e_min'] + c * t['res'], t['n_max'] - r * t['res'])
    def cell(s, x, z):
        t = s.tm; c = (np.asarray(x) * K + E0 - t['e_min']) / t['res']; r = (t['n_max'] - (N0 - np.asarray(z) * K)) / t['res']
        return np.clip(np.floor(c).astype(int), 0, s.cls.shape[1] - 1), np.clip(np.floor(r).astype(int), 0, s.cls.shape[0] - 1)
    def tile_needed(s, ix, iz):
        if C.get('tiles') and not any(a <= ix <= c_ and b <= iz <= d for a, b, c_, d in C['tiles']): return False      # (that tile is the next island's)
        c0, r0 = s.cell(ix * TILE, iz * TILE); c1, r1 = s.cell((ix + 1) * TILE, (iz + 1) * TILE); return bool(s.near[r0:r1 + 1, c0:c1 + 1].any())

    # ------------------------------------------------------------------ roads
    def roads(s, highways, proj, to_ll, DEM, CLS, DRIVE):
        cov = s.cover; prep = shapely.prepared.prep(cov); edge = cov.exterior; ring_line = None
        out, cross, nid = [], [], [-1]
        def new():
            nid[0] -= 1; return nid[0]
        def tunnel(t): return t.get('tunnel') not in (None, 'no', 'building_passage')
        # pavements drawn as paths of their own become the road's kerbed pavement again; no paths indoors or across car parks' bays
        walks = []; keep_ = []; drop = 0
        for w in highways:
            t = w[3]; h = t.get('highway'); f = t.get('footway') or t.get('cycleway') or t.get('path')
            if h in ('footway', 'path', 'cycleway') and f in ('sidewalk', 'crossing', 'traffic_island', 'access_aisle', 'link'):
                if f == 'sidewalk' and len(w[2]) > 1: walks.append(LineString(proj(w[2])))
                drop += 1; continue
            if h in ('corridor', 'elevator', 'platform', 'bus_stop', 'rest_area', 'services') or t.get('indoor') in ('yes', 'room', 'corridor'): drop += 1; continue
            if h == 'service' and t.get('service') in ('parking_aisle', 'drive-through') : drop += 1; continue
            keep_.append(w)
        wt = shapely.STRtree(walks) if walks else None
        for i, w in enumerate(keep_):
            t = w[3]
            if wt is not None and t.get('highway') in ('primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'trunk') and t.get('sidewalk', 'separate') == 'separate' and len(w[2]) > 1 and not t.get('sidewalk:left'):
                l = LineString(proj(w[2])); q = wt.query(l.buffer(16)); n_ = sum(walks[j].intersection(l.buffer(16)).length for j in q)
                keep_[i] = (w[0], w[1], w[2], {**t, 'sidewalk': 'both' if n_ > l.length * .5 or t.get('sidewalk') == 'separate' else t.get('sidewalk', '')} if n_ > l.length * .5 or t.get('sidewalk') == 'separate' else {k: v for k, v in t.items()})
        print('paths folded into pavements or left out', drop, 'of', len(highways), flush=True); highways = keep_
        for wid, nids, ll, t in highways:
            if len(ll) < 2: continue
            xs = proj(ll); ln = LineString(xs)
            if not prep.intersects(ln): continue
            if tunnel(t) and (ln.length > 260 or not prep.contains(ln)): continue      # (the Mersey tunnels, and the like)
            if t.get('highway') in ('proposed', 'construction', 'raceway'): continue
            if prep.contains(ln): out.append((wid, nids, ll, t)); continue
            run, rn = [], []
            def flush():
                if len(run) > 1: out.append((wid, list(rn), [to_ll(*p) for p in run], dict(t)))
                run.clear(); rn.clear()
            ins = [prep.contains(Point(p)) for p in xs]
            for i in range(len(xs)):
                if ins[i]:
                    run.append(tuple(xs[i])); rn.append(nids[i])
                if i + 1 < len(xs) and ins[i] != ins[i + 1]:
                    q = LineString([xs[i], xs[i + 1]]).intersection(edge); q = q if q.geom_type == 'Point' else (list(q.geoms)[0] if hasattr(q, 'geoms') and len(q.geoms) else None)
                    if q is None or q.geom_type != 'Point': flush(); continue
                    a, b = (xs[i], xs[i + 1]) if ins[i] else (xs[i + 1], xs[i]); d = np.array(b) - a; d = d / (np.hypot(*d) or 1); n_ = new()
                    if ins[i]: run.append((q.x, q.y)); rn.append(n_); cross.append((n_, (q.x, q.y), d, t, wid, 'out')); flush()
                    else: flush(); run.append((q.x, q.y)); rn.append(n_); cross.append((n_, (q.x, q.y), d, t, wid, 'in'))
            flush()
        # the coast road: 45 m out from the city's edge, on the island's own shore land only
        off = cov.buffer(45, 24).exterior; L = off.length; ds = np.arange(0, L, 6.0); P = np.array([off.interpolate(d).coords[0] for d in ds])
        c, r = s.cell(P[:, 0], P[:, 1]); ok = (s.cls[r, c] >= 2) & (s.dist[r, c] >= 34)
        if ok.all(): runs_ = [(P, True)]
        else:
            k0 = int(np.flatnonzero(~ok)[0]); o = np.roll(ok, -k0); q = np.flatnonzero(np.diff(np.r_[0, o.astype(int), 0])); R0 = np.roll(P, -k0, 0)
            runs_ = [(R0[a:b], False) for a, b in zip(q[::2], q[1::2]) if (b - a) * 6 > 420]
            if not s.river.area: runs_ = [max(runs_, key=lambda v: len(v[0]))]      # (a river cuts the coast road into one stretch on each bank)
        prof, made, s.rings, taken = [], [], [], set(); joined = 0; drvn = 0
        def add(pts, t, ids):
            made.append(pts); out.append((nid[0] * 1000 - len(made), ids, [to_ll(*p) for p in pts], t))
        lines_ = [LineString(np.vstack([k, k[:1]]) if c else k) for k, c in runs_]
        crossed = lambda v: v[3].get('highway') in RANK and v[3].get('access') not in ('no', 'private') and not (v[3].get('bridge') and v[3].get('layer', '1') not in ('0', '1')) and v[3].get('tunnel') in (None, 'no')
        # bridges between the islands: each goes straight on from the main road it's named for
        lands = []
        for name, (e, n), via, title in C['landings']:
            p = Point(*w_(e, n)); v = None
            if via is not None:
                cand = [v for v in cross if crossed(v) and (via in (v[3].get('ref', '') or '').split(';') if via else RANK[v[3]['highway']] >= 8)]
                v = min(cand, key=lambda v: Point(v[1]).distance(p), default=None)
                if v is None or Point(v[1]).distance(p) > 420: print('LANDING: no road', name, via, None if v is None else round(Point(v[1]).distance(p)), flush=True); v = None
                else: p = Point(v[1])
            lands.append((name, p, v, title, min(range(len(lines_)), key=lambda i: lines_[i].distance(p))))
        for ri, (ring, (keep, closed)) in enumerate(zip(lines_, runs_)):
            near = [v for v in cross if crossed(v) and Point(v[1]).distance(ring) < 60]; mine = [l for l in lands if l[4] == ri]; must = [id(l[2]) for l in mine if l[2] is not None]
            drv = near; drvn += len(drv)
            picks = []
            for v in sorted(drv, key=lambda v: (id(v) not in must, -RANK[v[3]['highway']])):
                m = ring.project(Point(v[1])); rk = RANK[v[3]['highway']]
                if any(abs(m - q) < (26 if rk >= 7 and r2 >= 7 else 150 if rk < 6 else 70) for q, _, r2 in picks): continue
                picks.append((m, v, rk))
            if not closed and picks:      # the ends come in on the last road that crosses, not at a dead end by the river
                ms = [p[0] for p in picks if p[2] >= 6] or [p[0] for p in picks]; m0, m1 = min(ms), max(ms)
                picks = [p for p in picks if m0 <= p[0] <= m1]
            else: m0, m1 = 0, ring.length
            joined += len(picks)
            if m1 - m0 > 1 : s.rings.append(shapely.ops.substring(ring, m0, m1) if not closed else ring)
            joints = [(m, ('road', v)) for m, v, _ in picks]
            # the other carriageway of a dual road comes in at the same junction
            for v in near:
                if any(v is q[1] for q in picks) or not v[3].get('ref'): continue
                w = [(abs(ring.project(Point(v[1])) - m), m) for m, q, _ in picks if q[3].get('ref') == v[3]['ref'] and (q[5] != v[5] or q[3].get('oneway') == 'yes')]
                if w and min(w)[0] < 48: joints.append((min(w)[1], ('road', v)))
            for name, p, v, title, _ in mine:
                m = float(np.clip(ring.project(p), m0, m1)); q = [k for k, u, _ in picks if u is v]; m = q[0] if q else m
                if not q:      # not on top of another junction
                    for k, _, _ in picks:
                        if abs(k - m) < 24: m = k
                j = ring.interpolate(m); c_ = edge.interpolate(edge.project(j)); u = np.array([j.x - c_.x, j.y - c_.y]); u = u / (np.hypot(*u) or 1); e_ = Point(j.x + u[0] * 460, j.y + u[1] * 460)
                joints.append((m, ('land' if v is not None else 'foot', name, title, v, e_)))
            aw = C['airport']; ap = Point(*w_((aw['e'][0] + aw['e'][1]) / 2 - 150, aw['n'][1] - 6))
            if min(range(len(lines_)), key=lambda i: lines_[i].distance(ap)) == ri: joints.append((float(np.clip(ring.project(ap), m0, m1)), ('air', ap)))
            joints.sort(key=lambda v: v[0]); ids = {}; at_ = {}
            for m, j in joints:
                k = next((k for k in at_ if abs(k - m) < 1), None)
                if k is None: k = m; at_[k] = new()
                ids[id(j)] = at_[k]
            node_at = sorted(at_.items())
            t_ring = dict(highway='secondary', name=C['ring'], lit='yes', sidewalk='both', maxspeed='50 mph', lanes='2')
            marks = [(m0, None)] + node_at + [(m1, None)] if not closed else node_at + [(node_at[0][0] + ring.length, node_at[0][1])]
            for (a, na), (b, nb) in zip(marks[:-1], marks[1:]):
                if b - a < 1: continue
                dd = np.arange(a, b, 9.0); dd = np.r_[dd, b] if b - dd[-1] > 2 else np.r_[dd[:-1], b]
                pts = [ring.interpolate(d % ring.length if closed else d).coords[0] for d in dd]; add(pts, t_ring, [na if na else new()] + [new() for _ in pts[2:]] + [nb if nb else new()])
            for m, j in joints:
                q = ring.interpolate(m); jn = ids[id(j)]
                if j[0] == 'road':
                    n_, p, d, t, wid, way = j[1]; far = np.array([q.x, q.y]); mid = (np.array(p) + far) / 2 + np.array(d) * 8; one = t.get('oneway') == 'yes'
                    pts = [tuple(p), tuple(mid * .5 + np.array(p) * .5), tuple(mid * .5 + far * .5), (q.x, q.y)]; ns = [n_, new(), new(), jn]
                    if one and way == 'in': pts, ns = pts[::-1], ns[::-1]
                    add(pts, {**{k: v for k, v in t.items() if k in ('highway', 'name', 'ref', 'lit', 'sidewalk', 'maxspeed', 'lanes')}, 'oneway': 'yes' if one else 'no', 'lanes': t.get('lanes', '2') if one else '2'}, ns)
                else:
                    e_ = j[-1]; L_ = q.distance(e_); k = max(2, int(L_ / 12)); a = np.array([q.x, q.y]); b = np.array([e_.x, e_.y]); pts = [tuple(a + (b - a) * i / k) for i in range(k + 1)]
                    if j[0] != 'air':
                        hs = [float(DEM[tuple(np.clip([int((s.tm['n_max'] - (N0 - z * K)) / s.tm['res']), int((x * K + E0 - s.tm['e_min']) / s.tm['res'])], 0, [DEM.shape[0] - 1, DEM.shape[1] - 1]))]) for x, z in pts]; m_ = 3
                        while m_ < k and hs[m_ + 1] > (max(15.5, hs[0] - .075 * L_ * (m_ + 1) / k - .6) if j[0] == 'land' else 13.6): m_ += 1
                        pts = pts[:m_ + 1]
                    t = dict(highway='secondary', name='Airport Way', lit='yes', sidewalk='both', lanes='2') if j[0] == 'air' else dict(highway='footway', name=j[2], lit='yes') if j[0] == 'foot' else \
                        dict(highway='trunk' if RANK[j[3][3]['highway']] >= 9 else 'primary', name=j[2] + ' Approach', ref=j[3][3].get('ref', ''), lit='yes', sidewalk='both', lanes='4', maxspeed='50 mph')
                    add(pts, {**t, 'city:end': 'air' if j[0] == 'air' else j[1]}, [jn] + [new() for _ in pts[2:]] + [new()])
        # grade the ground under every new road: an even slope along it, level across, eased into the land beside it
        tm = s.tm; H, W = DEM.shape; tgt = np.full(DEM.shape, np.nan, np.float32)
        def cr(p): return (p[:, 0] * K + E0 - tm['e_min']) / tm['res'] - .5, (tm['n_max'] - (N0 - p[:, 1] * K)) / tm['res'] - .5
        prof = []       # the coast road first, then what joins it
        for g in s.rings + [LineString(p) for p in made]:
            own = any(g is r for r in s.rings)
            if not own and any(all(r.distance(Point(q)) < .5 for q in g.coords) for r in s.rings): continue
            d = np.arange(0, g.length + 2, 2.0); p = np.array([g.interpolate(v).coords[0] for v in d]); cc, rr = cr(p); closed = own and g.is_ring
            h = ndimage.map_coordinates(DEM, [rr, cc], order=1, mode='nearest').astype(float)
            h2 = ndimage.gaussian_filter1d(np.pad(h, 200, mode='wrap' if closed else 'edge'), 45 if own else 14)[200:-200]
            if not own:           # its ends keep the heights they join
                e0_, e1_ = h[0], h[-1]
                for i, q in ((0, Point(p[0])), (1, Point(p[-1]))):
                    r = min(prof, key=lambda v: v[0].distance(q), default=None)
                    if r is not None and r[0].distance(q) < 1:
                        hr = float(np.interp(r[0].project(q), r[1], r[2]))
                        if i: e1_ = hr
                        else: e0_ = hr
                u = np.linspace(0, 1, len(d)); h2 = h2 + (e0_ - h2[0]) * (1 - u) ** 2 + (e1_ - h2[-1]) * u ** 2 if len(d) > 30 else e0_ + (e1_ - e0_) * u
            else: prof.append((g, d, h2))
            ci, ri = np.clip(np.round(cc).astype(int), 0, W - 1), np.clip(np.round(rr).astype(int), 0, H - 1); tgt[ri, ci] = h2
        m = ~np.isnan(tgt); dd, (ri, ci) = ndimage.distance_transform_edt(~m, return_indices=True); dd *= tm['res']; k = np.clip((dd - 11) / 26, 0, 1); k = k * k * (3 - 2 * k)
        g = tgt[ri, ci]; g = np.where(dd < 40, g, 0)
        ok = (s.cls >= 2) & (dd < 38) | ((s.cls == 1) & (dd < 14)); D2 = np.where(ok, g * (1 - k) + DEM * k, DEM); D2 = np.where((s.cls == 1) & ok, DEM + (D2 - DEM) * np.clip(1 - (s.dout == 0) * dd / 14, 0, 1), D2)
        print(f'coast road {sum(r.length for r in s.rings) / 1000:.1f} km in {len(s.rings)}, joins {joined} of {drvn} cut roads', flush=True)
        s.made = made
        return out, D2.astype(np.float32)

    # ------------------------------------------------------------------ water, buildings, ground
    def water(s, bodies):
        out = []
        for p, k, n in bodies:
            for g in shapely.get_parts(p):
                if g.geom_type == 'Polygon' and g.area > 12 and not g.buffer(-1.2).is_empty: out.append((g, k, n))
        return out

    def parts3d(s, bpolys, parts):
        """Buildings whose 3D parts are mapped: the building itself stands to its lowest main part, and every part that
        rises past that (towers, domes, set-back storeys, wings) goes to src/cityBuild.js as a volume of its own."""
        from citylook import HAND
        hand = HAND[os.environ['CITY']]; num = lambda v: float(m.group()) if v and (m := re.match(r'-?[0-9.]+', str(v).replace(',', '.'))) else None
        P = []
        for oid, p, t in parts:
            if p is None or p.is_empty: continue
            top = num(t.get('height')); lv = num(t.get('building:levels')); mn = num(t.get('min_height')); ml = num(t.get('building:min_level'))
            if top is None: top = lv * 3.5 + (num(t.get('roof:levels')) or 0) * 2.6 if lv else None
            if top is None: continue
            mn = mn if mn is not None else (ml or 0) * 3.5
            for g in shapely.get_parts(p):
                if g.geom_type == 'Polygon' and g.area > 3 and top - mn > .5: P.append((g, mn, top, t))
        tree = shapely.STRtree([v[0] for v in P]); used = set(); out = []; s.vols = {}; n = 0
        for oid, p, t in sorted(bpolys, key=lambda v: -v[1].area):
            q = [j for j in tree.query(p) if j not in used and p.covers(P[j][0].representative_point()) and P[j][0].area < p.area * 1.15]
            used |= set(q)
            if q and oid in hand:
                s.handparts[oid] = [dict(ring=[[round(x, 2), round(z, 2)] for x, z in P[j][0].simplify(.12).exterior.coords[:-1]], y0=round(P[j][1], 1), y1=round(P[j][2], 1), roof=P[j][3].get('roof:shape', 'flat'), rh=num(P[j][3].get('roof:height')) or 0, colour=P[j][3].get('building:colour', ''), mat=P[j][3].get('building:material', '')) for j in sorted(q, key=lambda j: -P[j][0].area)[:420]]
            if not q or oid in hand: out.append((oid, p, t)); continue
            A = p.area; cov = unary_union([P[j][0] for j in q]).intersection(p).area / A; own = num(t.get('height')) or (num(t.get('building:levels')) or 0) * 3.5
            low = [P[j][2] for j in q if P[j][1] < 1.5 and P[j][2] >= 4.2 and P[j][0].area > .10 * A]
            base = min(low) if low and cov > .55 else min([own] + low) if own else (min(low) if low else None)
            if base is None: out.append((oid, p, t)); continue
            t = dict(t); t['height'] = f'{base:.1f}'; V = []
            big = P[max(q, key=lambda j: P[j][0].area)][3]     # its ground floors are of the same stuff as what stands on them
            for a in ('building:colour', 'building:material'):
                if big.get(a) and not t.get(a): t[a] = big[a]
            if cov > .5: t['roof:shape'] = 'flat'; t.pop('roof:height', None)
            for j in q:
                g, mn, top, pt = P[j]
                if top < base + 1.0: continue
                V.append(dict(ring=[[round(x, 2), round(z, 2)] for x, z in g.simplify(.12).exterior.coords[:-1]], y0=round(max(mn, base - .3) if mn < base + .5 else mn, 1), y1=round(top, 1), roof=pt.get('roof:shape', 'flat'), rh=num(pt.get('roof:height')) or 0,
                              colour=pt.get('building:colour') or t.get('building:colour', ''), rcolour=pt.get('roof:colour') or t.get('roof:colour', ''), mat=pt.get('building:material') or t.get('building:material', '')))
            if V: s.vols[oid] = V; n += len(V)
            out.append((oid, p, t))
        order = {oid: i for i, (oid, _, _) in enumerate(bpolys)}; out.sort(key=lambda v: order[v[0]])
        print('3D parts', len(P), 'in use as volumes', n, 'on', len(s.vols), 'buildings', flush=True); return out

    def finish(s, rec, t, h32):
        """Finishes the map leaves out, in the city's own proportions (cityLook.py), and which buildings are modelled by hand."""
        from citylook import look
        look(os.environ['CITY'], rec, t, h32, C)
        if rec['oid'] in s.vols: s.volout.append([round(rec['base'], 2), rec['finish'], rec['name'], s.vols[rec['oid']]])

    def dress(s, A, ix, iz, NR, RAS, LC, terrain, gx, gz, hgt):
        ox, oz = ix * TILE, iz * TILE; lc = A['lc'].reshape(NR, NR)
        X, Z = np.meshgrid(ox + (np.arange(NR) + .5) * RAS, oz + (np.arange(NR) + .5) * RAS); y = terrain(X.ravel(), Z.ravel()).reshape(NR, NR)
        c, r = s.cell(X, Z); k = s.cls[r, c]; d = s.dist[r, c].astype(int); free = lc == LC['grass']
        n = lambda q, a, b: np.sin(X / q + a) * np.cos(Z / (q * 1.13) + b) + .5 * np.sin((X + Z) / (q * .47) + a * 2) + .35 * np.sin((X - Z * 1.3) / (q * .31) + b * 3)
        f = (k == 2) & free; v = n(95, ix * 0 + 1.3, .7)
        # in town, ground the map says nothing about is paved; round the terraces and works behind, it's yards and verges
        from scipy.ndimage import binary_dilation
        e_ = X * K + E0; n_ = N0 - Z * K; core = np.zeros_like(free)
        for ce, cn, cr, lv in C['cores']: core |= np.hypot(e_ - ce, n_ - cn) < cr + 26 * np.sin(X / 41) + 26 * np.sin(Z / 37)
        for ce, cn, cr in C.get('paved', []): core |= np.hypot(e_ - ce, n_ - cn) < cr
        town = (k == 1) & np.isin(lc, (LC['grass'], LC['garden'], LC['brown'], LC['plaza'], LC['hard'])); lc[town & core] = LC['pavement']; lc[(k == 1) & (lc == LC['plaza'])] = LC['pavement']; lc[(k == 1) & (lc == LC['brown'])] = LC['hard']
        rest = (k == 1) & (lc == LC['grass']) & ~core; blk = binary_dilation(np.isin(lc, (LC['building'], LC['road'], LC['parking'], LC['hard'])), iterations=4); lc[rest & blk & (n(23, .4, 1.9) > -.15)] = LC['hard']
        lc[f] = LC['park']; lc[f & (v > .75)] = LC['wood']; lc[f & (v < -.8)] = LC['scrub']; lc[f & (np.abs(v) < .16)] = LC['grass']
        lc[f & ((y < 14.0 + .35 * n(9, 2, 1)) | (d < 14))] = LC['sand']; lc[f & (d >= 14) & (y >= 13.7) & (y < 15.6) & (v > -.2)] = LC['scrub']
        gy, gx_ = np.gradient(y, RAS); lc[f & (np.hypot(gx_, gy) > .72)] = LC['brown']
        a = (k == 3) & free; lc[a] = LC['pitch']
        lc[(k == 3) & s.runway(X, Z)] = LC['hard']
        lc[(k == 0) & (y < SEA - .1)] = LC['water']; lc[(k == 0) & (y >= SEA - .1) & free] = LC['sand']
        A['lc'] = lc.astype(np.uint8).ravel()

    def runway(s, X, Z):
        r = s.airfield(); q = r['runway']; p = r['apron']
        return ((X > q['x0'] - 3) & (X < q['x1'] + 3) & (Z > q['z0'] - 3) & (Z < q['z1'] + 3)) | ((X > p['x0'] - 2) & (X < p['x1'] + 2) & (Z > p['z0'] - 2) & (Z < p['z1'] + 2)) | ((X > r['taxi']['x0']) & (X < r['taxi']['x1']) & (Z >= p['z1'] - 2) & (Z <= q['z0'] + 2))

    def airfield(s):
        x0, z0, x1, z1 = s.airport.bounds; cx = (x0 + x1) / 2; rz = z1 - 62
        return dict(name=C['airport']['name'], y=C['airport']['y'], cx=round(cx, 1), cz=round((z0 + z1) / 2, 1), runway=dict(x0=round(x0 + 25), x1=round(x1 - 25), z0=round(rz - 20), z1=round(rz + 20)),
                    apron=dict(x0=round(cx - 260), x1=round(cx + 160), z0=round(z0 + 66), z1=round(z0 + 176)), taxi=dict(x0=round(cx - 60), x1=round(cx - 36)), terminal=dict(x=round(cx - 150), z=round(z0 + 44), w=150, d=40, h=14))

    def sea_level(s, A, hgt):
        m = hgt < SEA
        if m.any():
            wl = A.get('wl', np.full(hgt.size, 32767, np.int16)).copy(); wl[m & (wl == 32767)] = int(SEA * 100); A['wl'] = wl.astype(np.int16)

    def overview(s, ov, opt, MPX, x0, z0): pass

    # the stone and brick sides of the rivers and canals through the middle of town: lines with the water on their left
    def banks(s):
        zone = unary_union([Point(*w_(e, n)).buffer(r + 260) for e, n, r, _ in C['cores']] + [Point(*w_(e, n)).buffer(r + 60) for e, n, r in C.get('paved', [])]).intersection(s.cover.buffer(-14))
        dock = unary_union(s.dockrings).buffer(4) if s.dockrings else Polygon(); out = []
        for kind in ('canal', 'bank'):
            gs = [g for g, k, n in s.waters if k not in ('lake', 'stream', 'ditch', 'drain') and (kind == 'canal') == (k == 'canal' or 'Canal' in n) and g.intersects(zone)]
            if not gs: continue
            u = unary_union([g.buffer(.4, join_style='mitre') for g in gs]).buffer(-.4, join_style='mitre').simplify(.35)
            for p in shapely.get_parts(u):
                if p.geom_type != 'Polygon' or p.area < 120: continue
                p = shapely.geometry.polygon.orient(p, 1)
                for ring in (p.exterior, *p.interiors):
                    c = np.array(shapely.segmentize(ring, 24).coords); m = (c[:-1] + c[1:]) / 2; pt = shapely.points(m)
                    ok = shapely.contains(zone, pt) & ~shapely.contains(dock, pt); run = []
                    for i in range(len(ok) + 1):
                        if i < len(ok) and ok[i]:
                            if not run: run = [c[i]]
                            run.append(c[i + 1])
                        elif run:
                            q = np.array(run); lv = s.level_at(*(q.mean(0)[:, None])); lv = float(np.ravel(lv)[0])
                            if np.isfinite(lv) and np.hypot(*(np.diff(q, axis=0).T)).sum() > 8: out.append([kind, [[round(float(x), 1), round(float(z), 1)] for x, z in q], round(lv, 2)])
                            run = []
        return out

    # ------------------------------------------------------------------ flyovers and tracks
    def near_roads(s, edges, DRIVE, keep=lambda e: True):
        L = [(shapely.LineString(e['pts']), i) for i, e in enumerate(edges) if e['cls'] in DRIVE and not e['tunnel'] and len(e['pts']) > 1 and keep(e)]
        return [l for l, _ in L], [i for _, i in L], shapely.STRtree([l for l, _ in L])
    @staticmethod
    def height_on(e, line, pt):
        p = e['pts']; c = np.r_[0, np.cumsum(np.hypot(np.diff(p[:, 0]), np.diff(p[:, 1])))]; return float(np.interp(line.project(pt), c, e['y']))
    # Every height in the city's network, settled once (the game leaves them as they are): streets lie on the smoothed ground; a deck
    # runs straight between its ends; whatever passes under it has its headroom; and what lifts a deck eases off along the roads.
    def settle(s, edges, node_xyz, railways, waterlines, proj, DRIVE):
        T = s.terrain; nn = len(node_xyz); ids, X, Z, off = [], [node_xyz[:, 0]], [node_xyz[:, 2]], nn
        wet = unary_union([Polygon(g.exterior, [h for h in g.interiors if Polygon(h).area > 9000]) for g in shapely.get_parts(s.river)]) if s.river.area else None; over = 0      # (bridge piers are not islands)
        if wet is not None:      # whatever crosses the river, or runs along it, is a deck: pieces of a bridge the map leaves unmarked, piers and their gangways
            shapely.prepare(wet)
            for e in edges:
                if e['bridge'] or e['tunnel'] or e['cls'] == 'steps' or len(e['pts']) < 2: continue
                l = LineString(e['pts']); k = l.intersection(wet).length if wet.intersects(l) else 0
                if k > .55 * l.length or (e['cls'] in DRIVE and k > 3): e['bridge'] = True; over += 1
            print('pieces over the river made into decks', over, flush=True)
        for e in edges:
            if e['bridge']: e['pts'], e['y'], at = s.fine(e['pts'], np.zeros(len(e['pts'])), 7); e['marks'] = [(q, at[k]) for q, k in e['marks']]
            m = len(e['pts']) - 2; ids.append(np.r_[e['a'], np.arange(off, off + m), e['b']].astype(int)); X.append(e['pts'][1:-1, 0]); Z.append(e['pts'][1:-1, 1]); off += m
        X, Z = np.concatenate(X), np.concatenate(Z); G = T(X, Z).astype(float); drv = [e['cls'] in DRIVE for e in edges]
        if wet is not None:      # at the river's edge a deck starts from the top of the river wall, not from the bed; steps go down as far as the water
            r = np.flatnonzero(shapely.contains_xy(wet.buffer(3), X, Z)); dk = np.zeros(off, bool)
            for e, q in zip(edges, ids):
                if e['bridge']: dk[q] = True
            G[r] = np.maximum(G[r], SEA - .5); r = r[dk[r]]; rim = wet.buffer(9).boundary; f_ = shapely.line_interpolate_point(rim, shapely.line_locate_point(rim, shapely.points(X[r], Z[r]))); c_ = shapely.get_coordinates(f_); G[r] = np.maximum(T(c_[:, 0], c_[:, 1]), SEA + 1.4)
        B = G.copy()
        pr = lambda sel: tuple(np.concatenate(v) for v in zip(*[(q[:-1], q[1:], np.hypot(np.diff(e['pts'][:, 0]), np.diff(e['pts'][:, 1])).clip(.5)) for e, q, d in zip(edges, ids, drv) if sel(e, d)]))
        a, b, d = pr(lambda e, d: d and not e['bridge'] and not e['tunnel']); w = 1 / d.clip(2)
        W = np.bincount(a, w, off) + np.bincount(b, w, off); on = W > 0
        def smooth(V, n_, base, by):
            for _ in range(n_):
                A = np.bincount(a, w * V[b], off) + np.bincount(b, w * V[a], off); V = V.copy(); V[on] += .5 * (A[on] / W[on] - V[on]); V = np.clip(V, base - by, base + by)
            return V
        B = smooth(B, 24, G, .8)
        # no street is steeper than about 1 in 7: a hole (a canal's cut, a dock wall) is filled, a spike in the survey is halved
        deg = np.zeros(nn, int)
        for e, d_ in zip(edges, drv):
            if d_: deg[e['a']] += 1; deg[e['b']] += 1
        link = lambda e: deg[e['a']] > 2 and deg[e['b']] > 2 and LineString(e['pts']).length < 20     # (short links between two junctions: all but level)
        g_ = np.concatenate([np.full(len(q) - 1, .04 if link(e) else .125 if e['cls'] not in ('service', 'residential', 'living_street', 'unclassified', 'track') else .155) for e, q, d_ in zip(edges, ids, drv) if d_ and not e['bridge'] and not e['tunnel']]) * d
        nb = {}
        for p, q, v in zip(a.tolist(), b.tolist(), g_.tolist()): nb.setdefault(p, []).append((q, v)); nb.setdefault(q, []).append((p, v))
        def cone(V):
            V = V.copy(); H = [(-V[p], p) for p, l in nb.items() if any(V[p] - v > V[q] + .02 for q, v in l)]; heapq.heapify(H)
            while H:
                v, p = heapq.heappop(H); v = -v
                if v < V[p] - 1e-9: continue
                for q, c in nb[p]:
                    if v - c > V[q] + .01: V[q] = v - c; heapq.heappush(H, (c - v, q))
            return V
        U, Lo = cone(B), -cone(-B); cuts = [LineString(e['pts']).buffer(26) for e in edges if e['bridge']] + [LineString(proj(ll)).buffer(16) for _, ll, t in waterlines if len(ll) > 1] + [p.exterior.buffer(12) for p in s.dockrings]
        ch = np.flatnonzero(on & (U - Lo > .05)); inn = np.zeros(off, bool)
        if len(ch): inn[ch[np.unique(shapely.STRtree(cuts).query(shapely.points(X[ch], Z[ch]), predicate='within')[0])]] = True
        fill = np.where(inn, U, (U + Lo) / 2); fill = (cone(fill) - cone(-fill)) / 2; lim = int((np.abs(fill - B)[on] > .3).sum()); B[on] = smooth(fill, 14, fill, .5)[on]
        # decks: straight between the points where they leave the ground, however many pieces they are in
        a, b, d = pr(lambda e, d: e['bridge']); ground = np.zeros(off, bool); mid = {}
        for e, q in zip(edges, ids):
            if not e['bridge']: ground[q] = True
            elif e['cls'] in DRIVE: mid.setdefault(e['a'], []).append(q[1]); mid.setdefault(e['b'], []).append(q[-2])
        # a side street that joins halfway along a bridge comes up to the deck; the deck does not come down to it
        def through(k, l):
            v = [np.array([X[q] - X[k], Z[q] - Z[k]]) for q in l]; v = [u / (np.hypot(*u) or 1) for u in v]
            return any(v[p] @ v[q] < -.8 for p in range(len(v)) for q in range(p))
        mid = [k for k, l in mid.items() if ground[k] and len(l) > 1 and through(k, l)]; ground[mid] = False
        deck = np.zeros(off, bool); deck[a] = deck[b] = True; w = 1 / d; base = B.copy()
        for again in range(3):
            free = np.flatnonzero(deck & ~ground); num = np.full(off, -1); num[free] = np.arange(len(free)); n = len(free)
            if not n: break
            rows, cols, vals, rhs, dia = [], [], [], 1e-7 * G[free], np.full(n, 1e-7)
            for p, q in ((a, b), (b, a)):
                k = num[p] >= 0; np.add.at(dia, num[p[k]], w[k]); f = k & (num[q] >= 0); rows.append(num[p[f]]); cols.append(num[q[f]]); vals.append(-w[f]); g = k & (num[q] < 0); np.add.at(rhs, num[p[g]], w[g] * B[q[g]])
            M = scipy.sparse.csr_matrix((np.concatenate(vals + [dia]), (np.concatenate(rows + [np.arange(n)]), np.concatenate(cols + [np.arange(n)]))), (n, n)); B[free] = scipy.sparse.linalg.spsolve(M.tocsc(), rhs)
            low = [k for k in mid if not ground[k] and B[k] < base[k]]
            if low: ground[low] = True; B[low] = base[low]
            up = cone(B); B[on] = up[on]
            if not low and again: break
        # what passes under what
        L = [(LineString(e['pts']), i, 5.3 if drv[i] else 2.9) for i, e in enumerate(edges) if len(e['pts']) > 1]
        L += [(LineString(proj(ll)), -1, 6.1 if t.get('railway') == 'rail' else 5.1) for _, ll, t in railways if t.get('bridge') in (None, 'no') and t.get('tunnel') in (None, 'no') and len(ll) > 1] + [(LineString(proj(ll)), -1, 1.4) for _, ll, t in waterlines if len(ll) > 1]
        tree = shapely.STRtree([l for l, _, _ in L]); cr = []
        cum = lambda e: np.r_[0, np.cumsum(np.hypot(np.diff(e['pts'][:, 0]), np.diff(e['pts'][:, 1])))]
        for i, e in enumerate(edges):
            if not e['bridge']: continue
            line = LineString(e['pts']); c = cum(e)
            for j in tree.query(line):
                l2, u, clear = L[j]
                if u == i: continue
                f = edges[u] if u >= 0 else None; mine = {e['a'], e['b']}; share = mine & {f['a'], f['b']} if f else ()
                if f and (f['tunnel'] or f['layer'] >= e['layer'] and (f['bridge'] or share)): continue
                x = line.intersection(l2)
                for pt in ([x] if x.geom_type == 'Point' else [g for g in getattr(x, 'geoms', []) if g.geom_type == 'Point']):
                    if share and min(np.hypot(node_xyz[q, 0] - pt.x, node_xyz[q, 2] - pt.y) for q in share) < 18: continue
                    sp = line.project(pt); k = min(len(c) - 2, max(0, int(np.searchsorted(c, sp, 'right')) - 1))
                    if f is None:
                        t0, t1 = l2.interpolate(max(0, l2.project(pt) - 2)), l2.interpolate(l2.project(pt) + 2); v = np.array([t1.x - t0.x, t1.y - t0.y]); h = e['pts'][k + 1] - e['pts'][k]
                        if clear > 2 and abs(v @ h) / ((np.hypot(*v) * np.hypot(*h)) or 1) > .87: continue     # (rails laid along the bridge)
                        cr.append((i, k, None, 0, float(T(pt.x, pt.y)) + clear))
                    else:
                        c2 = cum(f); s2 = l2.project(pt); m = min(len(c2) - 2, max(0, int(np.searchsorted(c2, s2, 'right')) - 1)); cr.append((i, k, u, (m, (s2 - c2[m]) / ((c2[m + 1] - c2[m]) or 1)), clear))
        adj = {}; foot = set(); street = np.zeros(off, bool)     # (a footbridge never lifts the street its stairs come down to)
        for e, q, dr_ in zip(edges, ids, drv):
            if dr_: street[q] = True
        for e, q, dr_ in zip(edges, ids, drv):
            if e['tunnel']: continue
            g = .05 if e['bridge'] else .06 if dr_ and e['cls'] not in ('service', 'residential', 'living_street', 'unclassified', 'track') else .085 if dr_ else .16; ds = np.hypot(np.diff(e['pts'][:, 0]), np.diff(e['pts'][:, 1])) * g
            for p, r_, v in zip(q[:-1].tolist(), q[1:].tolist(), ds.tolist()): adj.setdefault(p, []).append((r_, v)); adj.setdefault(r_, []).append((p, v)); foot.update(() if dr_ else ((p, r_), (r_, p)))
        # a road that joins the deck's own approach close by can't push it up again; nor can any footpath
        far = {}
        def reach(i):
            if i not in far:
                q = [(0., edges[i]['a']), (0., edges[i]['b'])]; seen = {}
                while q:
                    v, k = heapq.heappop(q)
                    if k in seen: continue
                    seen[k] = v
                    for r_, c in adj.get(k, ()):
                        if v + c < 9 and r_ not in seen: heapq.heappush(q, (v + c, r_))
                far[i] = seen
            return far[i]
        fixed = [u is not None and not edges[u]['bridge'] and (not drv[u] or not {edges[u]['a'], edges[u]['b']}.isdisjoint(reach(i))) for i, _, u, _, _ in cr]
        # the ground dips into the cut right at some bridges' ends: the end stands level with the road a few metres back
        dips = {}
        for e, q, dr_ in zip(edges, ids, drv):
            if e['bridge'] or e['tunnel'] or not dr_: continue
            c = cum(e)
            for nd, ds in ((q[0], c), (q[-1], c[-1] - c)):
                if not deck[nd]: continue
                k = (ds > 6) & (ds < 17)
                if k.any(): dips.setdefault(int(nd), []).append(float(np.median(B[q[k]])))
        dips = {q: max(v) for q, v in dips.items() if max(v) > B[q] + .25 and max(v) < B[q] + 9}
        D = np.zeros(off); lifts = 0
        for rnd in range(5):
            Y = B + D; H = [] if rnd else [(B[q] - v, q) for q, v in dips.items()]
            for (i, k, u, at, clear), fx in zip(cr, fixed):
                V = B if fx else Y; need = clear if u is None else clear + V[ids[u][at[0]]] * (1 - at[1]) + V[ids[u][at[0] + 1]] * at[1]
                for q in ids[i][k:k + 2].tolist():
                    if need > Y[q] + .05: H.append((-(need - B[q]), q))
            if not H: break
            lifts += len(H); heapq.heapify(H)
            while H:
                v, q = heapq.heappop(H); v = -v
                if v <= D[q] + .005: continue
                D[q] = v
                for r_, c in adj.get(q, ()):
                    if v - c > D[r_] + .005 and not (street[r_] and (q, r_) in foot): heapq.heappush(H, (c - v, r_))
        # and those stairs and ramps climb no steeper than stairs do
        Y = B + D; H = [(float(Y[q]), int(q)) for q in np.flatnonzero(street)]; cap = {}; heapq.heapify(H); fd = {}
        for e, q, dr_ in zip(edges, ids, drv):
            if dr_ or e['tunnel']: continue
            for p, r_, v in zip(q[:-1].tolist(), q[1:].tolist(), (np.hypot(np.diff(e['pts'][:, 0]), np.diff(e['pts'][:, 1])) * .58).tolist()): fd.setdefault(p, []).append((r_, v)); fd.setdefault(r_, []).append((p, v))
        while H:
            v, q = heapq.heappop(H)
            if q in cap: continue
            cap[q] = v
            for r_, c in fd.get(q, ()):
                if r_ not in cap and not street[r_] and v + c < Y[r_] + 1: heapq.heappush(H, (v + c, r_))
        stairs = 0
        for q, v in cap.items():
            if not street[q] and v < Y[q] - .01 and D[q] > .01: Y[q] = max(v, B[q]); stairs += 1
        node_xyz[:, 1] = Y[:nn]
        for e, q in zip(edges, ids): e['y'] = Y[q].copy()
        return dict(crossings=len(cr), stairs=stairs, eased=lim, dips=len(dips), lifted=lifts, highest=round(float(D.max()), 1), short=len(H) if H else 0)
    @staticmethod
    def fine(p, y, step):
        P, Y, at = [p[0]], [y[0]], [0]
        for a, b, ya, yb in zip(p[:-1], p[1:], y[:-1], y[1:]):
            n = max(1, int(math.ceil(np.hypot(*(b - a)) / step)))
            for k in range(1, n + 1): P.append(a + (b - a) * k / n); Y.append(ya + (yb - ya) * k / n)
            at.append(len(P) - 1)
        return np.array(P), np.array(Y), at     # (at: where each old point is now; signals and crossings are kept by point number)
    # Roads whose lanes overlap (a slip road joining, a side road's mouth, two carriageways side by side) are one surface: the lesser
    # road takes the greater one's height there and eases back to its own at 1 in 16. A road running along under the edge of a deck
    # well above it moves over instead, clear of the deck.
    def agree(s, edges, DRIVE):
        L, I, tree = s.near_roads(edges, DRIVE); rank = lambda i: (edges[i]['width'], edges[i]['cls'] in ('motorway', 'trunk', 'primary'), -i); done = dict(levelled=0, moved=0)
        ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (v - a) / (b - a))))
        for l, i in sorted(zip(L, I), key=lambda q: rank(q[1]), reverse=True):     # the greater roads first, so theirs are settled
            e = edges[i]; P, Y, at = s.fine(e['pts'], e['y'], 5); n = len(P); held = {at[k] for _, k in e['marks']}; near = [j for j in tree.query(l.buffer(e['width'] / 2 + 9)) if I[j] != i and rank(I[j]) > rank(i)]
            if n < 3 or not near: continue
            near = [(shapely.LineString(edges[I[j]]['pts']), edges[I[j]]) for j in near]; D = np.zeros(n); M = np.zeros((n, 2)); S = np.r_[0, np.cumsum(np.hypot(np.diff(P[:, 0]), np.diff(P[:, 1])))]
            for k in range(1, n - 1):
                pt = Point(*P[k]); t = P[k + 1] - P[k - 1]; t = t / (np.hypot(*t) or 1); best = (0, 0, None)
                for q, f in near:
                    d = q.distance(pt); h, H = f['width'] / 2, f['width'] / 2 + e['width'] / 2
                    if d >= H + .5: continue
                    a = q.project(pt); dy = s.height_on(f, q, pt) - Y[k]
                    if abs(dy) > 1.3:     # one above the other: only a road running along beside it has to move, never one crossing
                        a0, a1 = q.interpolate(max(0, a - 2)), q.interpolate(a + 2); u = np.array([a1.x - a0.x, a1.y - a0.y]); u = u / (np.hypot(*u) or 1)
                        if abs(u @ t) > .9 and abs(dy) < 7 and d > .8 and not e['bridge']:
                            c = q.interpolate(a); m = (P[k] - [c.x, c.y]) / d * min(5, H + .6 - d)
                            if np.hypot(*m) > np.hypot(*M[k]): M[k] = m
                    elif d < H:
                        w = 1 if d <= h else (H - d) / (H - h)
                        if w > best[0]: best = (w, dy, f)
                if best[2] is not None: D[k] = best[1] * best[0]
            if np.abs(D).max() < .06 and np.abs(M).max() < .1: continue
            # ease both back along the road; the ends stay on their junctions
            far = np.abs(S[:, None] - S[None, :]); up = np.max(D[None, :].clip(0) - far * .0625, 1).clip(0); dn = np.max((-D[None, :]).clip(0) - far * .0625, 1).clip(0); E = up - dn; E[D != 0] = D[D != 0]; en = np.minimum(S, S[-1] - S) * .09; E = np.clip(E, -en, en)
            m = np.hypot(M[:, 0], M[:, 1]); g = (m[None, :] - far * .14).clip(0); b = g.argmax(1); W = g[np.arange(n), b]; W = np.minimum(W, np.minimum(S, S[-1] - S) * .2); U = M[b] / np.maximum(m[b], 1e-6)[:, None]; P2 = P + U * W[:, None]
            done['levelled'] += int((np.abs(E) > .02).sum()); done['moved'] += int((W > .1).sum()); Y2 = Y + E
            keep = [0]     # only the points that bend the line or its height are kept
            for k in range(1, n - 1):
                a, c = keep[-1], k + 1; r = (S[k] - S[a]) / ((S[c] - S[a]) or 1)
                if k in held or S[c] - S[a] > 40 or np.hypot(*(P2[a] + (P2[c] - P2[a]) * r - P2[k])) > .05 or abs(Y2[a] + (Y2[c] - Y2[a]) * r - Y2[k]) > .015: keep.append(k)
            keep.append(n - 1); e['pts'], e['y'] = P2[keep], Y2[keep]; new = {k: q for q, k in enumerate(keep)}; e['marks'] = [(q, new[at[k]]) for q, k in e['marks']]
        return done
    # the pavements of a bridge are mapped as paths of their own: they ride on its deck, and the paths that meet them there ease up to it
    def kerbside(s, edges, node_xyz, DRIVE):
        L, I, tree = s.near_roads(edges, DRIVE, keep=lambda e: e['bridge'] and not e['tunnel']); done = 0; moved = {}
        if not L: return 0
        at = {}
        for i, e in enumerate(edges): at.setdefault(e['a'], []).append((i, 0)); at.setdefault(e['b'], []).append((i, -1))
        for i, e in enumerate(edges):
            if e['cls'] in DRIVE or e['tunnel'] or not e['bridge'] or len(e['pts']) < 2: continue
            P = np.asarray(e['pts'], float); Y = np.asarray(e['y'], float).copy(); S = np.r_[0, np.cumsum(np.hypot(np.diff(P[:, 0]), np.diff(P[:, 1])))]; hit = np.full(len(P), np.nan)
            for k in range(len(P)):
                pt = Point(*P[k]); t = P[min(k + 1, len(P) - 1)] - P[max(k - 1, 0)]; t = t / (np.hypot(*t) or 1); best = 1e9
                for j in tree.query(pt.buffer(16)):
                    f = edges[I[j]]; d = L[j].distance(pt)
                    if f['layer'] != e['layer'] or d > f['width'] / 2 + 4.5 or d >= best: continue
                    a = L[j].project(pt); a0, a1 = L[j].interpolate(max(0, a - 3)), L[j].interpolate(a + 3); u = np.array([a1.x - a0.x, a1.y - a0.y]); u = u / (np.hypot(*u) or 1)
                    if abs(u @ t) < .9: continue
                    best = d; hit[k] = s.height_on(f, L[j], pt)
            ok = np.isfinite(hit)
            if ok.mean() < .6 or not S[-1]: continue
            N_ = np.interp(S, S[ok], hit[ok])
            if np.abs(N_ - Y).max() < .15: continue
            e['y'] = N_; done += 1; moved[e['a']] = float(N_[0]); moved[e['b']] = float(N_[-1]); e['_kerb'] = True
        for nd, y in moved.items():
            if any(edges[i]['cls'] in DRIVE for i, _ in at.get(nd, ())): continue
            node_xyz[nd, 1] = y
            for i, end in at.get(nd, ()):
                e = edges[i]
                if e.get('_kerb'): continue
                P = np.asarray(e['pts'], float); S = np.r_[0, np.cumsum(np.hypot(np.diff(P[:, 0]), np.diff(P[:, 1])))]; S = S if end == 0 else S[-1] - S; Y = np.asarray(e['y'], float).copy(); dy = y - Y[end]; r = min(max(S), abs(dy) * 8 + 1)
                W = Y + dy * np.clip(1 - S / (r or 1), 0, 1); e['y'] = np.minimum(W, np.maximum(Y, y)) if dy > 0 else np.maximum(W, np.minimum(Y, y))     # (never humped above both)
        for e in edges: e.pop('_kerb', None)
        return done
    # a junction that sits partly under a greater road's deck moves clear of it, and one lying on a greater road's lanes takes its height;
    # the streets that meet there ease back to where they were
    def nudge(s, edges, node_xyz, DRIVE):
        L, I, tree = s.near_roads(edges, DRIVE); rank = lambda i: (edges[i]['width'], edges[i]['cls'] in ('motorway', 'trunk', 'primary'), -i); at = {}
        for i, e in enumerate(edges):
            if len(e['pts']) < 2 or e['tunnel']: continue
            at.setdefault(e['a'], []).append((i, 0)); at.setdefault(e['b'], []).append((i, -1))
        todo, done = [], dict(moved=0, levelled=0)
        for nd, inc in at.items():
            mine = [i for i, _ in inc if edges[i]['cls'] in DRIVE]
            if not mine: continue
            top = max(rank(i) for i in mine); pt = Point(*node_xyz[nd, [0, 2]]); y = node_xyz[nd, 1]; w = max(edges[i]['width'] for i in mine) / 2; mov = np.zeros(2); dh = (0, 0)
            for j in tree.query(pt.buffer(16)):
                f = edges[I[j]]
                if rank(I[j]) <= top or nd in (f['a'], f['b']): continue
                q = L[j]; d = q.distance(pt); h, H = f['width'] / 2, f['width'] / 2 + w
                if d >= H + .5 or d < .05: continue
                a = q.project(pt)
                if a < 1 or a > q.length - 1: continue
                dy = s.height_on(f, q, pt) - y
                if abs(dy) > 1.3:
                    if abs(dy) > 7 or any(edges[i]['bridge'] for i, _ in inc): continue
                    a0, a1 = q.interpolate(max(0, a - 2)), q.interpolate(a + 2); u = np.array([a1.x - a0.x, a1.y - a0.y]); u /= np.hypot(*u) or 1; ok = []
                    for i in mine:
                        g = LineString(edges[i]['pts']); e0 = edges[i]['a'] == nd; far = g.interpolate(min(12, g.length) if e0 else max(0, g.length - 12)); v = np.array([far.x - pt.x, far.y - pt.y]); ok.append(abs(v @ u) / (np.hypot(*v) or 1) > .8)
                    if not all(ok): continue
                    c = q.interpolate(a); m = (np.array([pt.x, pt.y]) - [c.x, c.y]) / d * min(5, H + .6 - d)
                    if np.hypot(*m) > np.hypot(*mov): mov = m
                elif d < H:
                    k = 1 if d <= h else (H - d) / (H - h)
                    if k > dh[0]: dh = (k, dy)
            if np.hypot(*mov) > .15 or abs(dh[0] * dh[1]) > .08: todo.append((nd, mov, dh[0] * dh[1]))
        for nd, m, dy in todo:
            done['moved'] += bool(np.hypot(*m) > .15); done['levelled'] += bool(abs(dy) > .08); node_xyz[nd, [0, 2]] += m; node_xyz[nd, 1] += dy
            for i, end in at[nd]:
                e = edges[i]; P, Y, new = s.fine(e['pts'], e['y'], 6); S = np.r_[0, np.cumsum(np.hypot(np.diff(P[:, 0]), np.diff(P[:, 1])))]; S = S if end == 0 else S[-1] - S; T = S.max()
                k = (1 - S / max(1, min(T, max(12, np.hypot(*m) / .14, abs(dy) / .05)))).clip(0); k = k * k * (3 - 2 * k)
                e['pts'], e['y'] = P + m[None, :] * k[:, None], Y + dy * k; e['marks'] = [(q, new[v]) for q, v in e['marks']]
        return done
    # every track with its height. Kinds: 0 on ballast, 1 set flush in the street (trams, level crossings), 2 on a bridge
    def tracks(s, rails, edges, DRIVE):
        L, I, tree = s.near_roads(edges, DRIVE); cores = [Point(*w_(e, n)).buffer(r) for e, n, r, _ in C['cores']] + [Point(*w_(e, n)).buffer(r) for e, n, r in C.get('paved', [])]; paved = shapely.prepared.prep(unary_union(cores)); out = []; need = {}; count = dict(flush=0, dropped=0, bridged=0)
        key = lambda q: (round(q[0]), round(q[1])); br = lambda t: t.get('bridge') not in (None, 'no'); gnd = {key(l.coords[q]) for l, t in rails if not br(t) for q in (0, -1)}; hang = {}
        for l, t in rails:
            if br(t):
                for q in (0, -1): hang.setdefault(key(l.coords[q]), []).append((key(l.coords[-1 - q]), max(1., l.length)))
        ht = {k: float(s.terrain(*k)) + .32 for k in hang}; loose = [k for k in hang if k not in gnd and len(hang[k]) > 1]
        for _ in range(400):
            for k in loose: ht[k] = sum(ht[o] / d for o, d in hang[k]) / sum(1 / d for _, d in hang[k])
        for l, t in rails:
            n = max(1, int(math.ceil(l.length / 4))); P = np.array([l.interpolate(k / n, normalized=True).coords[0] for k in range(n + 1)]); Y = s.terrain(P[:, 0], P[:, 1]).astype(float) + .32; K = np.zeros(len(P), int); tram = t.get('railway') == 'light_rail'
            if t.get('bridge') not in (None, 'no'): K[:] = 2; Y = np.linspace(ht[key(l.coords[0])], ht[key(l.coords[-1])], len(P))
            road = np.full(len(P), np.nan); lay = int(float(t.get('layer') or (1 if K[0] == 2 else 0)))
            for k, (x, z) in enumerate(P):
                pt = Point(x, z); near = 9
                for j in tree.query(pt.buffer(9)):
                    e = edges[I[j]]
                    if L[j].distance(pt) >= e['width'] / 2 + .6: continue
                    if K[0] == 2 and e['bridge'] and e['layer'] >= lay:
                        if e['layer'] == lay and tram: K[k] = 1; road[k] = np.nanmax([road[k], s.height_on(e, L[j], pt)])     # rails in the deck of a road bridge
                        continue
                    if K[k] == 1: continue
                    v = L[j].distance(pt) / e['width']     # (the street it runs in, not the one alongside)
                    if v < near: near = v; road[k] = s.height_on(e, L[j], pt)
            on = ~np.isnan(road)
            if K[0] != 2:
                runs = np.flatnonzero(np.diff(np.r_[0, on.astype(int), 0]))
                for a, b in zip(runs[::2], runs[1::2]):
                    side = np.r_[Y[max(0, a - 6):max(0, a - 1)], Y[b + 1:b + 6]]; h = (np.median(side) if len(side) else Y[a:b].mean()) - np.median(road[a:b])
                    if not tram and h > 2.2: K[max(0, a - 1):b + 1] = 2; count['bridged'] += 1
                    elif not tram and h < -2.2: K[a:b] = -1; count['dropped'] += 1
                    else: K[a:b] = 1; count['flush'] += 1
                if tram: K[(K == 0) & np.array([paved.contains(Point(*q)) for q in P])] = 1
            Y = np.where(K == 1, np.where(on, np.nan_to_num(road), Y - .32), Y); out.append([P, Y, K])
            for k in np.flatnonzero((K == 2) & on): need[len(out) - 1, k] = road[k] + 5.9
        # a bridge clears the road below it, and the line climbs to it at 1 in 33
        at = {}
        for i, (P, Y, K) in enumerate(out):
            for k in (0, len(P) - 1): at.setdefault(key(P[k]), []).append((i, k))
        H = [(-v, i, k) for (i, k), v in need.items() if v > out[i][1][k]]; heapq.heapify(H)
        while H:
            v, i, k = heapq.heappop(H); v = -v; P, Y, K = out[i]
            if v <= Y[k] + .01 or K[k] in (1, -1): continue
            Y[k] = v; nb = [(i, k - 1), (i, k + 1)] + (at.get(key(P[k]), []) if k in (0, len(P) - 1) else [])
            for a, b in nb:
                if 0 <= b < len(out[a][0]) and (a, b) != (i, k):
                    u = v - .03 * float(np.hypot(*(out[a][0][b] - P[k])))
                    if u > out[a][1][b] + .01: heapq.heappush(H, (-u, a, b))
        res = []
        for P, Y, K in out:
            a = 0
            while a < len(P) - 1:
                b = a + 1; kind = K[a] if K[a] == K[b] else max(K[a], K[b]) if -1 not in (K[a], K[b]) else -1
                while b < len(P) - 1 and (K[b + 1] if K[b + 1] == K[b] else max(K[b], K[b + 1]) if -1 not in (K[b], K[b + 1]) else -1) == kind: b += 1
                if kind >= 0: res.append((int(kind), P[a:b + 1], Y[a:b + 1]))
                a = b
        return res, count

    # the city from far away: its ground on a 96 m grid and its larger buildings as plain blocks, for the skyline across the
    # water where the tiles aren't loaded
    def far(s, recs):
        x0, z0, x1, z1 = s.cover.bounds; c = 96.; x0 = math.floor(x0 / c) * c - c; z0 = math.floor(z0 / c) * c - c; w = int((x1 - x0) / c) + 3; h = int((z1 - z0) / c) + 3
        X, Z = np.meshgrid(x0 + np.arange(w) * c, z0 + np.arange(h) * c); y = s.terrain(X.ravel(), Z.ravel()); y = np.where(shapely.contains_xy(s.cover, X.ravel(), Z.ravel()), y, np.minimum(y, SEA - 6))
        B = []
        for rs in recs.values():
            for r in rs:
                if r.get('hand'): continue
                p = r['poly']; top = r['base'] + r['wall'] + .5 * r['rh']; H = top - r['low']
                if H < 7.5 or p.area < 70: continue
                q = p.minimum_rotated_rectangle
                if q.geom_type != 'Polygon': continue
                a, b, d = [np.array(v) for v in q.exterior.coords[:3]]; u = b - a; v = d - b; L, W = np.hypot(*u), np.hypot(*v)
                if L < 2 or W < 2: continue
                k = math.sqrt(min(1, p.area / (L * W))); m = (a + d) / 2; B.append((H * math.sqrt(p.area), [m[0], m[1], r['low'], H, L * k, W * k, math.atan2(u[1], u[0]) % math.pi, int(r.get('finish') or 0) & 31]))
        B.sort(key=lambda t: -t[0]); B = np.array([b for _, b in B[:5200]], float)
        q = np.empty((len(B), 8), np.int16); q[:, 0] = np.round((B[:, 0] - x0) * 4); q[:, 1] = np.round((B[:, 1] - z0) * 4); q[:, 2] = np.round(B[:, 2] * 20); q[:, 3] = np.round(B[:, 3] * 20); q[:, 4] = np.round(B[:, 4] * 20); q[:, 5] = np.round(B[:, 5] * 20); q[:, 6] = np.round(B[:, 6] * 5000); q[:, 7] = B[:, 7]
        b64 = lambda a: base64.b64encode(a.tobytes()).decode()
        return dict(x0=x0, z0=z0, cell=c, w=w, h=h, y=b64(np.round(y * 20).astype(np.int16)), n=len(B), b=b64(q))

    # ------------------------------------------------------------------ what the game reads
    def out(s, key, recs, rails, edges, names):
        lm = []
        for k, rs in recs.items():
            for i, r in enumerate(rs):
                if r.get('hand'): lm.append(dict(id=r['hand'], name=r['name'], ring=[[round(x, 2), round(z, 2)] for x, z in r['poly'].exterior.coords[:-1]], base=round(r['base'], 2), low=round(r['low'], 2), wall=r['wall'], oid=r['oid'], parts=s.handparts.get(r['oid'], [])))
        ends = {}
        for i, e in enumerate(edges):
            q = e['t'].get('city:end')
            if q: ends.setdefault(q, []).append((i, e['b'], [round(float(v), 2) for v in e['pts'][-1]], round(float(e['y'][-1]), 2), [round(float(v), 4) for v in (e['pts'][-1] - e['pts'][-2]) / np.hypot(*(e['pts'][-1] - e['pts'][-2]))]))
        ends = {k: max(v, key=lambda q: q[0]) for k, v in ends.items()}
        # the river wall and the dock walls: lines with the quay on one side and water on the other
        walls = []
        if C['coastline']:
            cv = s.cover.exterior
            for g in shapely.get_parts(shapely.line_merge(cv.intersection(s.landside.exterior.buffer(2.5)))):
                if g.geom_type == 'LineString' and g.length > 12: walls.append(['river', [[round(x, 1), round(z, 1)] for x, z in g.simplify(.4).coords]])
        if s.river.area:
            for r in shapely.get_parts(s.river):
                for h in [r.exterior, *r.interiors]:
                    for g in shapely.get_parts(shapely.line_merge(h.intersection(s.cover.buffer(-3)))):
                        if g.geom_type == 'LineString' and g.length > 12: walls.append(['river', [[round(x, 1), round(z, 1)] for x, z in g.simplify(.4).coords]])
        for p in s.dockrings:
            q = p.simplify(.3)
            for g in shapely.get_parts(q):
                if g.geom_type == 'Polygon' and s.cover.contains(g.representative_point()): walls.append(['dock', [[round(x, 1), round(z, 1)] for x, z in g.exterior.coords], C['dock_level']])
        walls += s.banks()
        thing = [[t.get('name', ''), t.get('artwork_type') or t.get('historic') if t.get('historic') not in ('yes', None) or t.get('artwork_type') else t.get('man_made') or t.get('tourism') or t.get('amenity') or '', x, z, t.get('height', '')] for oid, x, z, t in s.things if s.cover.contains(Point(x, z))]
        m = 8; H, W = s.cls.shape; a = (s.cls > 0)[:H // m * m, :W // m * m].reshape(H // m, m, W // m, m).any((1, 3)); x0, z0 = s.world(0, 0)
        return dict(key=key, name=C['name'], bounds=[round(v) for v in s.tile_area.bounds], cover=[[round(x, 1), round(z, 1)] for x, z in s.cover.exterior.coords], airfield=s.airfield(), landings=ends, landmarks=lm, walls=walls, vols=s.volout, things=thing, far=s.far(recs),
                    mask=dict(x0=round(x0, 1), z0=round(z0, 1), cell=round(m * s.tm['res'] / K, 4), w=int(a.shape[1]), h=int(a.shape[0]), bits=base64.b64encode(np.packbits(a)).decode()))
