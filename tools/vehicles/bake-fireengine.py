#!/usr/bin/env python3
"""Stage 2 of the v0.99.3 fire engine bake: the triangles fireengine_blender.py took out of the project owner's supplied
fire engine, into www/vehicles/fireengine.bin / .json / .jpg (the layout of the other car sets, vehicles.js loadSet).

The model came without its textures (and with another city's markings on them), so it's painted here, as a local
pump: Green County Fire & Rescue (the game's own county; an invented service, no real brigade's name or crest).
Each body panel takes a box projection on to a livery sheet painted below: the sides (two, so the lettering reads the
right way round on both), the front, the back and the roof; the lockers' roller shutters their own ribbed aluminium.
UK style: red, a white roof with its call sign, a yellow-and-red Battenburg band along the sides, the service's name
along the top of the lockers and on the cab doors with its crest, FIRE & RESCUE mirrored above the windscreen, red and
yellow chevrons across the back. Its four red lamps on the roof become blue beacons (part 4: the game flashes them
with the siren). The glass is the game's own tinted glass; the wheels are left out (the game draws its own).

  python3 tools/vehicles/bake-fireengine.py <fe.npz> [out dir]
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', '..', 'www', 'vehicles')
LENGTH = 7.6                     # m, bumper to bumper (a two-axle UK pump: 7.5 to 8 m)
AT = 2048                        # the atlas: flat swatches top left, the livery sheets on the right and below
RED, YELLOW, WHITE, BLACK = (178, 18, 24), (245, 205, 0), (238, 238, 232), (18, 18, 20)
FONT = next((f for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf',
                         '/usr/share/fonts/truetype/crosextra/Carlito-Bold.ttf'] if os.path.exists(f)), None)
font = (lambda px: ImageFont.truetype(FONT, int(px))) if FONT else (lambda px: ImageFont.load_default())

d = np.load(SRC); mats = [str(m) for m in d['mats']]
P0, N0, M, O = d['P'].astype(np.float64), d['N'].astype(np.float64), d['M'], d['O']
# ---- the game's frame: +x forward (the model's front is -y), y up from the ground under the tyres, z across
x, y, z = -P0[:, 1], P0[:, 2], -P0[:, 0]
s = LENGTH / np.ptp(x); P = np.c_[x, y, z] * s; N = np.c_[-N0[:, 1], N0[:, 2], -N0[:, 0]]
P[:, 0] -= (P[:, 0].max() + P[:, 0].min()) / 2; P[:, 1] -= P[:, 1].min(); P[:, 2] -= (P[:, 2].max() + P[:, 2].min()) / 2
T = P.reshape(-1, 3, 3); C = T.mean(1); nt = len(C)
fn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); area = np.linalg.norm(fn, axis=1) / 2; fn /= 2 * area[:, None] + 1e-12
mat = np.array([mats[i] for i in M])
isBody, isWin, isGear, isLamp = mat == 'FE-Body', mat == 'FE-Window', mat == 'FE-Wheels', mat == 'Red Light'
isStuff, isSeat = mat == 'FEStuff', mat == 'FEStuff-seats'
# ---- the wheels: the tyres' feet mark the axles, the wheel tops their radius; a wheel is the gear inside that circle
low = isGear & (C[:, 1] < 0.15)
xs = np.sort(C[low, 0]); gap = np.argmax(np.diff(xs)); axles = [xs[:gap + 1].mean(), xs[gap + 1:].mean()]   # rear, front
side = isGear & (np.abs(C[:, 2]) > 0.75)
# (the top of the tyre straight over each axle; the lower of the two: behind the rear one the arch's liner comes down)
r = float(min(C[side & (np.abs(C[:, 0] - a) < 0.06), 1].max() for a in axles) / 2)
wheel = np.zeros(nt, bool)
for a in axles: wheel |= isGear & (np.hypot(C[:, 0] - a, C[:, 1] - r) < r * 1.04) & (np.abs(C[:, 2]) > 0.55)
bodyW = float(np.ptp(P[np.repeat(isBody, 3), 2])); H = float(P[np.repeat(~np.repeat(wheel, 1), 3), 1].max())
track = float(np.mean(np.abs(C[wheel, 2])) * 2) * 0.93
# the cab: back to the back of its rear window; the lockers behind it, their shutters the gear on the sides there
cabX = float(C[isWin, 0].min()) - 0.05
shut = isGear & ~wheel & (np.abs(fn[:, 2]) > 0.8) & (C[:, 0] < cabX - 0.05) & (C[:, 1] > 0.3)
def wpct(v, w, q): o = np.argsort(v); c = np.cumsum(w[o]); return float(v[o][np.searchsorted(c, c[-1] * q)])
# (by area: the shutters are a few big panels; their frames' little bits reach up to the roof)
sy0, sy1 = (wpct(C[shut, 1], area[shut], 0.01), wpct(C[shut, 1], area[shut], 0.985) + 0.05) if shut.any() else (0.55, 2.2)
roofY = float(C[isBody, 1].max()); winY = float(C[isWin, 1].min())
xF, xR = float(P[:, 0].max()), float(P[:, 0].min()); L = xF - xR
print('fire engine: L %.2f W %.2f H %.2f  axles %s  r %.2f  track %.2f  cab back %.2f  shutters %.2f-%.2f  window %.2f roof %.2f' %
      (L, bodyW, H, [round(a, 2) for a in axles], r, track, cabX, sy0, sy1, winY, roofY))

# ---- the livery sheets (pixels per metre: K)
K = 128
atlas = Image.new('RGB', (AT, AT), (20, 20, 22))
def sheet(w_m, h_m, base=RED): return Image.new('RGB', (int(round(w_m * K)), int(round(h_m * K))), base)
Hs = roofY + 0.05   # a side sheet: the length, ground to roof

def text(g, xy, s, px, fill=WHITE, anchor='mm', stroke=0, sfill=BLACK):
    g.text(xy, s, font=font(px), fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=sfill)

def battenburg(g, x0, x1, ytop, rows=2, sq=0.30):
    """two rows of yellow and red squares from ytop (m above the ground) down, between x0 and x1 (sheet pixels)"""
    q = int(sq * K)
    for row in range(rows):
        py = int((Hs - ytop) * K) + row * q
        for i, px in enumerate(range(int(x0), int(x1), q)):
            g.rectangle([px, py, min(px + q, int(x1)) - 1, py + q - 1], fill=YELLOW if (i + row) % 2 == 0 else RED)

def crest(g, cx, cy, h):
    """the service's crest: a shield, green with a gold oak leaf and a white ladder over it, in a gold rim"""
    w = h * 0.82
    pts = [(cx - w / 2, cy - h / 2), (cx + w / 2, cy - h / 2), (cx + w / 2, cy + h * 0.1), (cx, cy + h / 2), (cx - w / 2, cy + h * 0.1)]
    g.polygon(pts, fill=YELLOW); k = 0.86
    g.polygon([(cx + (px - cx) * k, cy + (py - cy) * k) for px, py in pts], fill=(18, 92, 46))
    g.ellipse([cx - w * 0.18, cy - h * 0.28, cx + w * 0.18, cy + h * 0.12], fill=YELLOW)
    for dx in (-0.12, 0.12): g.line([(cx + dx * w, cy - h * 0.3), (cx + dx * w, cy + h * 0.25)], fill=WHITE, width=max(2, int(h * 0.05)))
    for i in range(5): yy = cy - h * 0.25 + i * h * 0.11; g.line([(cx - 0.12 * w, yy), (cx + 0.12 * w, yy)], fill=WHITE, width=max(2, int(h * 0.035)))

def side_sheet(front_right):
    """a side as seen standing beside it: the front on the right (its right-hand side) or on the left"""
    im = sheet(L, Hs); g = ImageDraw.Draw(im)
    X = (lambda xm: (xm - xR) * K) if front_right else (lambda xm: (xF - xm) * K)
    Y = lambda ym: (Hs - ym) * K
    # the band along the bottom of the cab and the locker valance: Battenburg
    battenburg(g, 0, L * K, 1.27, rows=2, sq=0.21)   # (it shows on the cab and the red panels; the shutters are their own)
    # a white line under the roof
    g.rectangle([0, Y(roofY - 0.02), L * K, Y(roofY - 0.08)], fill=WHITE)
    # along the top of the lockers, the service's name
    top = (sy1 + roofY) / 2; band = roofY - 0.1 - sy1
    if band > 0.08:
        a, b = sorted((X(cabX - 0.1), X(xR + 0.15)))
        text(g, ((a + b) / 2, Y(top)), 'GREEN COUNTY FIRE & RESCUE SERVICE', min(band * K * 0.62, 0.2 * K))
    # the cab door: the crest and the name; 999 under the windows
    a, b = sorted((X(cabX + 0.05), X(xF - 0.25)))
    mid = (a + b) / 2, Y((winY + 1.27) / 2)
    crest(g, mid[0] - 0.36 * K * (1 if front_right else -1), mid[1], 0.4 * K)
    text(g, (mid[0] + 0.16 * K * (1 if front_right else -1), mid[1] - 0.1 * K), 'FIRE &', 0.17 * K)
    text(g, (mid[0] + 0.16 * K * (1 if front_right else -1), mid[1] + 0.1 * K), 'RESCUE', 0.17 * K)
    return im

def front_sheet():
    im = sheet(bodyW + 0.2, Hs); g = ImageDraw.Draw(im); Wp = im.width
    Y = lambda ym: (Hs - ym) * K
    g.rectangle([0, Y(roofY + 0.05), Wp, Y(roofY - 0.18)], fill=WHITE)
    # FIRE & RESCUE above the windscreen, mirrored so it reads right in a mirror ahead
    t = Image.new('RGBA', (Wp, int(0.3 * K)), (0, 0, 0, 0)); text(ImageDraw.Draw(t), (Wp / 2, t.height / 2), 'FIRE & RESCUE', 0.2 * K, fill=BLACK)
    t = t.transpose(Image.FLIP_LEFT_RIGHT); im.paste(t, (0, int(Y(roofY - 0.04))), t)
    battenburg(g, 0, Wp, 0.95, rows=2, sq=0.2)
    return im

def rear_sheet():
    im = sheet(bodyW + 0.2, Hs); g = ImageDraw.Draw(im); Wp, Hp = im.size
    # red and yellow chevrons up to waist height (an upside-down V, as on every UK emergency vehicle's back), the name above
    cut = int((Hs - 1.6) * K); q = int(0.2 * K)
    yy, xx = np.mgrid[0:Hp - cut, 0:Wp]; band = ((np.abs(xx - Wp / 2) + yy) // q) % 2 == 0
    arr = np.array(im); sub = arr[cut:]; sub[band] = YELLOW; arr[cut:] = sub; im.paste(Image.fromarray(arr)); g = ImageDraw.Draw(im)
    text(g, (Wp / 2, (cut) / 2 + int(0.1 * K)), 'KEEP BACK', 0.22 * K)
    return im

def roof_sheet():
    im = sheet(L, bodyW + 0.2, WHITE); g = ImageDraw.Draw(im)
    text(g, (im.width * 0.62, im.height / 2), 'G21', im.height * 0.55, fill=BLACK)   # (the call sign, read from the air)
    return im

def shutter_sheet():
    im = Image.new('RGB', (512, 512), (172, 176, 180)); g = ImageDraw.Draw(im)
    for yy in range(0, 512, 8): g.line([(0, yy), (512, yy)], fill=(120, 124, 128), width=2); g.line([(0, yy + 3), (512, yy + 3)], fill=(205, 208, 212), width=1)
    return im

# lay the sheets out: the swatches keep the top-left 1024 x 256
regions = {}
def place(name, im, x0, y0, w, h):
    im = im.resize((w, h), Image.LANCZOS); atlas.paste(im, (x0, y0)); regions[name] = (x0, y0, w, h)
place('sideR', side_sheet(True), 1024, 0, 1024, 384)        # the +z side: you see its front on your right
place('sideL', side_sheet(False), 1024, 384, 1024, 384)
place('front', front_sheet(), 1024, 768, 512, 512)
place('rear', rear_sheet(), 1536, 768, 512, 512)
place('roof', roof_sheet(), 1024, 1280, 1024, 384)
place('shutter', shutter_sheet(), 0, 1024, 512, 512)
SW = 8; swatches = {}
def swatch(rgb):
    key = tuple(int(round(min(1, max(0, c)) * 255)) for c in rgb)
    if key not in swatches:
        i = len(swatches); px, py = (i % 128) * SW, (i // 128) * SW
        atlas.paste(key, (px, py, px + SW, py + SW)); swatches[key] = ((px + SW / 2) / AT, (py + SW / 2) / AT)
    return swatches[key]

def uv_in(name, u, v):
    """u, v 0..1 across a region (v down from its top) to atlas coordinates, kept a texel inside it"""
    x0, y0, w, h = regions[name]
    return np.c_[(x0 + np.clip(u, 0.002, 0.998) * w) / AT, (y0 + np.clip(v, 0.002, 0.998) * h) / AT]

# ---- the parts and texture coordinates, triangle by triangle
part = np.zeros(nt, np.int64); UV = np.zeros((nt * 3, 2))
V = P.reshape(-1, 3, 3)
def corners(mask): return np.repeat(mask, 3)
ax = np.abs(fn)
sideF, frontF, upF = (ax[:, 2] >= ax[:, 0]) & (ax[:, 2] >= ax[:, 1]), (ax[:, 0] > ax[:, 2]) & (ax[:, 0] >= ax[:, 1]), (ax[:, 1] > ax[:, 0]) & (ax[:, 1] > ax[:, 2])
pv = P
for nm, m in [('sideR', isBody & sideF & (fn[:, 2] > 0)), ('sideL', isBody & sideF & (fn[:, 2] <= 0))]:
    c = corners(m); u = (pv[c, 0] - xR) / L if nm == 'sideR' else (xF - pv[c, 0]) / L
    UV[c] = uv_in(nm, u, (Hs - pv[c, 1]) / Hs)
bw = bodyW + 0.2
m = isBody & frontF & (fn[:, 0] > 0); c = corners(m); UV[c] = uv_in('front', (pv[c, 2] + bw / 2) / bw, (Hs - pv[c, 1]) / Hs)
m = isBody & frontF & (fn[:, 0] <= 0); c = corners(m); UV[c] = uv_in('rear', (bw / 2 - pv[c, 2]) / bw, (Hs - pv[c, 1]) / Hs)
m = isBody & upF & (fn[:, 1] > 0); c = corners(m); UV[c] = uv_in('roof', (pv[c, 0] - xR) / L, (pv[c, 2] + bw / 2) / bw)
m = isBody & upF & (fn[:, 1] <= 0); c = corners(m); UV[c] = swatch((0.08, 0.08, 0.09))
# the shutters: ribbed aluminium, the ribs across them (about 4 cm apart)
c = corners(shut); UV[c] = uv_in('shutter', (pv[c, 0] * 0.5) % 1.0, (pv[c, 1] / 2.0) % 1.0)
# everything else by what it is
def flat(mask, rgb): c = corners(mask); UV[c] = swatch(rgb)
gear = isGear & ~wheel & ~shut
flat(gear & (C[:, 1] < 0.9), (0.06, 0.06, 0.065))                 # bumpers, steps, the chassis
flat(gear & (C[:, 1] >= 0.9), (0.55, 0.56, 0.58))                 # grab rails, mirrors' arms, the pump panel's fittings
flat(isStuff & (C[:, 1] > roofY - 0.05), (0.72, 0.73, 0.74))      # the ladder and its gantry: aluminium
flat(isStuff & (C[:, 1] <= roofY - 0.05), (0.09, 0.09, 0.1))       # the dash and the cab's fittings
flat(isSeat, (0.07, 0.08, 0.12))
flat(isWin, (0.1, 0.12, 0.14)); part[isWin] = 1
flat(isLamp, (0.15, 0.35, 1.0)); part[isLamp] = 4                   # the beacons: blue, flashing with the siren
# ---- out: the body (the wheels go), corners merged, the set's arrays
keep = ~wheel
kc = corners(keep)
Pl, Nl, UVl, Tl = P[kc], N[kc], UV[kc], np.repeat(part[keep], 3)
tri = Pl.reshape(-1, 3, 3); f2 = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
Nl = Nl.reshape(-1, 3, 3); bad = (Nl * f2[:, None, :]).sum(2) < 0; Nl[bad] *= -1; Nl = Nl.reshape(-1, 3)
key = np.c_[np.round(Pl * 2000), np.round(Nl * 60), np.round(UVl * 8000), Tl].astype(np.int64)
_, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
Pv, Nv, UVv, Tv, I = Pl[first], Nl[first], UVl[first], Tl[first], inv.reshape(-1).astype(np.int64)
assert len(Pv) < 65536, f'{len(Pv)} vertices'
wb = float(axles[1] - axles[0]); wx = float((axles[0] + axles[1]) / 2)
meta = [dict(name='fire', cls='van', L=round(L, 3), W=round(bodyW, 3), H=round(float(Pv[:, 1].max()), 3), wb=round(wb, 3), wr=round(r, 3), wx=round(wx, 3), track=round(track, 3),
             paint=None, full=True, vStart=0, vCount=int(len(Pv)), iStart=0, iCount=int(len(I)))]
print('fire       L %.2f W %.2f H %.2f wb %.2f wr %.2f wx %+.2f track %.2f tris %d verts %d' % (L, bodyW, meta[0]['H'], wb, r, wx, track, len(I) // 3, len(Pv)))
Nn = Nv / (np.linalg.norm(Nv, axis=1, keepdims=True) + 1e-12)
arrs = [('position', Pv.astype(np.float32)), ('normal', np.c_[np.clip(np.round(Nn * 127), -127, 127), np.zeros(len(Nn))].astype(np.int8)),
        ('uv', np.clip(np.round(UVv * 65535), 0, 65535).astype(np.uint16)), ('part', Tv.astype(np.uint8)), ('index', I.astype(np.uint16))]
layout = {}; data = b''; off = 0
for k, arr in arrs:
    b = arr.tobytes(); layout[k] = dict(offset=off, bytes=len(b)); data += b; off += len(b); pad = (-off) % 4; data += b'\0' * pad; off += pad
os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'fireengine.bin'), 'wb').write(data)
json.dump(dict(source='Supplied by the project owner: a fire engine model (its textures not supplied: repainted here in an invented local livery, see docs/SOURCES.md)',
               vertices=int(len(Pv)), indices=int(len(I)), layout=layout, cars=meta), open(os.path.join(OUT, 'fireengine.json'), 'w'), indent=1)
atlas.save(os.path.join(OUT, 'fireengine.jpg'), quality=88, optimize=True)
print('wrote', len(data) // 1024, 'KB +', os.path.getsize(os.path.join(OUT, 'fireengine.jpg')) // 1024, 'KB atlas')
