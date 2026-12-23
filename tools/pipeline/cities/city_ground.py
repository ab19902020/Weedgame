"""Make a city's island: its real ground, the sea bed round it, and the shore between them.

Usage: CITY=liverpool python3 city_ground.py <data dir>
Reads  <data>/<osm>, <data>/<dtm> (4 m real ground heights, British grid, north row first)
Writes <data>/<city>/terrain_4m.npy, terrain_meta.json (what build_world.py reads), shore.npy + shore.json
       (a class for every 4 m cell: 0 sea, 1 city, 2 the island's own shore land, 3 airport; metres to the shoreline)
"""
import os, sys, json, math
import numpy as np, osmium, shapely
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, polygonize
from scipy import ndimage
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import geo
from pyproj import Transformer
C, KEY = geo.CITY, os.environ['CITY']; SEA = 12.0; RES = 4.0
DATA = sys.argv[1]; OUT = os.path.join(DATA, KEY); os.makedirs(OUT, exist_ok=True)
T = Transformer.from_crs(4326, 27700, always_xy=True)
e0, n0, e1, n1 = C['dtm_box']
D = np.load(os.path.join(DATA, C['dtm'])).astype(np.float64)
# room for the sea bed all round: the grid grows by 900 m on every side (sea, or land the shore cuts off anyway)
M = 225; G = np.pad(D, M, mode='edge'); e0 -= M * RES; e1 += M * RES; n0 -= M * RES; n1 += M * RES
H, W = G.shape
ndimage.gaussian_filter
def px(p): return [((e - e0) / RES - .5, (n1 - n) / RES - .5) for e, n in p]
def paint(geoms, buf=None):
    im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    for g in geoms:
        for q in ([g] if g.geom_type == 'Polygon' else getattr(g, 'geoms', [])):
            if q.geom_type != 'Polygon': continue
            d.polygon(px(q.exterior.coords), fill=1)
            for h in q.interiors: d.polygon(px(h.coords), fill=0)
    return np.array(im, bool)
cover = Polygon(C['cover'])
def ease(p):
    """The cut edge as a coast would run: rounded corners and long shallow bays, never a straight ruled line."""
    p = p.buffer(-260, 24).buffer(260, 24).buffer(160, 24).buffer(-160, 24); g = p.exterior; L = g.length; n = int(L / 20); q = []
    for i in range(n):
        d = i * L / n; a, b_ = np.array(g.interpolate(d).coords[0]), np.array(g.interpolate((d + 4) % L).coords[0]); t = b_ - a; t = t / (np.hypot(*t) or 1); u = 2 * math.pi * i / n; k = L / 1000
        w = 34 * math.sin(round(k * .55) * u + 1.1) + 22 * math.sin(round(k * 1.0) * u + 2.7) + 11 * math.sin(round(k * 1.9) * u + .4)
        q.append(tuple(a + np.array([-t[1], t[0]]) * (-abs(w) if g.is_ccw else abs(w)) * -1))
    return Polygon(q).buffer(0)
cover = ease(cover)
frame = box(e0, n0, e1, n1)
# ---- which side of the real coastline is land
landside = frame; coast = []; docks = []; rivers = []; rlines = []
fp = osmium.FileProcessor(os.path.join(DATA, C['osm'])).with_locations().with_areas()
for o in fp:
    t = o.tags
    if o.is_way() and o.id in C.get('river_lines', ()): rlines.append(LineString(np.stack(T.transform(*np.array([(n.lon, n.lat) for n in o.nodes if n.location.valid()]).T), 1)))
    if o.is_way() and t.get('natural') == 'coastline':
        c = [(n.lon, n.lat) for n in o.nodes if n.location.valid()]
        if len(c) > 1: coast.append(LineString(np.stack(T.transform(*np.array(c).T), 1)))
    if o.is_area() and ('w' if o.from_way() else 'r') + str(o.orig_id()) in C.get('rivers', ()):
        for r in o.outer_rings(): rivers.append(Polygon(np.stack(T.transform(*np.array([(n.lon, n.lat) for n in r]).T), 1), [np.stack(T.transform(*np.array([(n.lon, n.lat) for n in q]).T), 1) for q in o.inner_rings(r)]).buffer(0))
    elif o.is_area() and C['dock_level'] and (not C.get('docks') or t.get('name', '') in C['docks']) and (t.get('natural') == 'water' or t.get('waterway') == 'dock' or t.get('landuse') == 'basin'):
        for r in o.outer_rings():
            p = Polygon(np.stack(T.transform(*np.array([(n.lon, n.lat) for n in r]).T), 1), [np.stack(T.transform(*np.array([(n.lon, n.lat) for n in q]).T), 1) for q in o.inner_rings(r)]).buffer(0)
            if p.area > 300: docks.append((p, t.get('name', ''), t.get('water', '') or t.get('waterway', '')))
if C['coastline']:
    lines = unary_union([l for l in coast] + [frame.exterior])
    polys = list(polygonize(lines)); lp = Point(C['land_point'])
    side = [p for p in polys if p.contains(lp)]
    assert side, 'no land side'
    landside = side[0]; print('coastline pieces', len(coast), 'sides', len(polys), 'land side km2', round(landside.area / 1e6, 1))
if rlines:     # (a stretch whose outline runs off the map: closed with the frame)
    rivers += [g for g in polygonize(unary_union(rlines + [frame.exterior] + [r.exterior for r in rivers])) if any(g.contains(Point(q)) for q in C['river_at'])]
if rivers:
    river = unary_union([r.buffer(.6) for r in rivers]).intersection(frame).buffer(0); river = unary_union([g for g in shapely.get_parts(river) if g.area > 4000]); landside = frame.difference(river).buffer(0); print('river km2', round(river.area / 1e6, 2))
cov = (cover if rivers else cover.intersection(landside)).buffer(0)
if cov.geom_type != 'Polygon': cov = max(cov.geoms, key=lambda g: g.area)
print('city km2', round(cov.area / 1e6, 2))
A = C['airport']; air = box(A['e'][0], A['n'][0], A['e'][1], A['n'][1])
WALLS = C['coastline'] or bool(rivers); mc = paint([cov.intersection(landside)]); mair = paint([air]) & ~mc; ml = paint([landside])
# ---- the island's own shore: a wandering strip of parkland and dunes round the city's cut edges
def noise(sig, seed):
    r = np.random.default_rng(seed).standard_normal((H // 8 + 2, W // 8 + 2)); a = ndimage.zoom(ndimage.gaussian_filter(r, sig / 8), 8, order=1)[:H, :W]; return a / a.std()
base = mc | mair
d_out, (ir, ic) = ndimage.distance_transform_edt(~base, return_indices=True); d_out *= RES
f0, f1 = C['fringe']; width = np.clip((f0 + f1) / 2 + noise(60, 5) * (f1 - f0) * .35 + noise(18, 6) * 14, f0 * .8, f1 * 1.25)
tall = np.clip(ndimage.gaussian_filter(np.where(base, G + C['lift'], 0), 20) / np.maximum(ndimage.gaussian_filter(base.astype(float), 20), 1e-3) - SEA, 4, 70)
width = width + np.clip(tall[ir, ic] - 22, 0, 60) * 3.2      # higher ground comes down to the sea over a longer slope
land = (d_out < width) & ml
land = ndimage.binary_opening(land, iterations=3) | mc | (mair & ml); lab, nl = ndimage.label(land)
if rivers: big = np.flatnonzero(np.bincount(lab[mc], minlength=nl + 1) > 2500); land = np.isin(lab, big[big > 0])     # (a river cuts the island in two or more)
else: land = lab == lab[int((n1 - C['anchor'][1]) / RES), int((C['anchor'][0] - e0) / RES)]
city = mc & land
# ---- heights
Y = G + C['lift']
if C['dock_level']:       # still water, one level behind the gates; the quays stay as surveyed
    md = paint([p for p, _, _ in docks if p.intersects(cov) and not (p.area > 3e6)]) & ml
    Y = np.where(md, C['dock_level'] + .05, Y)
    quay = (ndimage.binary_dilation(md, iterations=3) & ~md & land); Y = np.where(quay, np.maximum(Y, C['dock_level'] + 1.2), Y)
else: md = np.zeros_like(land)
Yc = np.where(city, Y, 0); wsm = lambda s: ndimage.gaussian_filter(Yc, s) / np.maximum(ndimage.gaussian_filter(city.astype(float), s), 1e-4)
if mair.any():             # the airport's plateau, eased into the hill behind it
    da = ndimage.distance_transform_edt(~mair) * RES; k = np.clip(1 - da / 130, 0, 1); k = k * k * (3 - 2 * k)
    Yair = A['y'] + 0 * Y
else: k = np.zeros_like(Y); Yair = Y
edge = wsm(9)[ir, ic]; edge = ndimage.gaussian_filter(np.where(np.isfinite(edge), edge, SEA + 6), 6)
edge = np.where(mair[ir, ic], A['y'], edge)
edge = ndimage.gaussian_filter(edge, 14) * (1 - np.exp(-d_out / 60)) + edge * np.exp(-d_out / 60)
d_sea = ndimage.distance_transform_edt(land) * RES; d_land, (lr, lc) = ndimage.distance_transform_edt(~land, return_indices=True); d_land *= RES
u = d_sea / np.maximum(d_sea + d_out, 1)                 # 0 at the water, 1 at the city's edge
beach = np.clip(d_sea / 34, 0, 1)
roll = noise(14, 9) * 1.6 * np.clip(d_out / 60, 0, 1) * np.clip(d_sea / 90, 0, 1)
s = np.clip((u - .10) / .90, 0, 1); s = s * s * (3 - 2 * s) * .75 + s * .25
shoreY = SEA + .15 + beach * 1.7 + np.maximum(edge - SEA - 1.85, 0) * s + roll
fr = land & ~city
Y = np.where(fr, shoreY, Y)
Y = np.where(land, Y * (1 - k * ~city) + Yair * (k * ~city), Y); Y = np.where(mair & land, A['y'], Y)
# in the city, next to the river, the ground never dips under the river wall
real = np.zeros_like(land)
if WALLS:
    real = city & (ndimage.distance_transform_edt(ml) * RES < 40)
    Y = np.where(city & ~md, np.maximum(Y, SEA + 2.4), Y)
Y = np.where(land & ~md, np.maximum(Y, SEA + .12), Y)
walled = (city | mair)[lr, lc] & (Y[lr, lc] > SEA + 1.9) & WALLS   # the sea against a river wall is deep at once; off a beach it shelves
bed = np.where(walled, SEA - np.minimum(13, 11 + d_land * .05), SEA - np.minimum(11, .10 + d_land * .035 + np.maximum(d_land - 70, 0) * .06))
wk = ndimage.gaussian_filter(walled.astype(float), 5); bed = np.where(d_land < 2 * RES, bed, bed * 1.0)
if C.get('tiles'):
    xw = (e0 + (np.arange(W) + .5) * RES - geo.E0) / geo.K; zw = -(n1 - (np.arange(H) + .5) * RES - geo.N0) / geo.K; ins = np.zeros((H, W), bool)
    for t in C['tiles']: ins |= ((zw >= t[1] * 256) & (zw < (t[3] + 1) * 256))[:, None] & ((xw >= t[0] * 256) & (xw < (t[2] + 1) * 256))[None, :]
    de = np.where(ins, ndimage.distance_transform_edt(ins), 0) * RES; q = np.clip(1 - de / 34, 0, 1); q = q * q * (3 - 2 * q); bed = np.where(land, bed, bed * (1 - q) + 5.5 * q)
Y = np.where(land, Y, bed)
cls = np.where(~land, 0, np.where(mair, 3, np.where(city, 1, 2))).astype(np.uint8)
np.save(os.path.join(OUT, 'terrain_4m.npy'), Y.astype(np.float32))
np.save(os.path.join(OUT, 'shore.npy'), np.stack([cls, np.clip(np.where(land, d_sea, d_land), 0, 255).astype(np.uint8), (md * 1).astype(np.uint8), np.clip(d_out / 4, 0, 255).astype(np.uint8)]))
json.dump(dict(e_min=e0, n_max=n1, res=RES, width=W, height=H, source='AWS open terrain tiles zoom 15 (UK Environment Agency LIDAR DTM, Open Government Licence v3.0), moved and joined to the sea'), open(os.path.join(OUT, 'terrain_meta.json'), 'w'))
wr = lambda g: [[round((e - geo.E0) / geo.K, 1), round(-(n - geo.N0) / geo.K, 1)] for e, n in g.exterior.coords]
json.dump(dict(cover=wr(cov.simplify(1)), landside=wr(landside.simplify(.5)) if C['coastline'] else None, river=[wr(q) for q in shapely.get_parts(river.intersection(cov.buffer(700)).simplify(.4)) if q.geom_type == 'Polygon'] if rivers else [], riverholes=[wr(Polygon(h)) for q in shapely.get_parts(river.intersection(cov.buffer(700)).simplify(.4)) if q.geom_type == 'Polygon' for h in q.interiors] if rivers else [], airport=wr(air), docks=[wr(q) for p, _, _ in docks if p.intersects(cov) and not (p.area > 3e6) for q in [p] if q.geom_type == 'Polygon'] if C['dock_level'] else []), open(os.path.join(OUT, 'shore.json'), 'w'))
print('grid', W, H, 'island km2', round(land.sum() * 16 / 1e6, 2), 'y', Y.min().round(1), Y.max().round(1), 'docks', len(docks))
# a picture to check it by
gy, gx = np.gradient(Y); sh = np.clip(.72 + gx * .35 - gy * .35, .25, 1.15)
col = np.zeros((H, W, 3)); sea = np.clip((Y - 1) / 11, 0, 1)[..., None]
col[:] = np.array([18, 52, 92]) * (1 - sea) + np.array([70, 140, 170]) * sea
hh = np.clip((Y - 12) / 60, 0, 1)[..., None]
for v, a, b in ((1, (150, 140, 128), (226, 220, 210)), (2, (120, 160, 90), (170, 190, 130)), (3, (110, 112, 116), (110, 112, 116))):
    m = cls == v; col[m] = (np.array(a) * (1 - hh) + np.array(b) * hh)[m]
col[(cls == 2) & (Y < 14)] = (222, 204, 150); col[md] = (60, 110, 140)
Image.fromarray(np.clip(col * sh[..., None], 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'island.png'))
