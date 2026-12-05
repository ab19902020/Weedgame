#!/usr/bin/env python3
"""(v1.3.4) The car dealerships' textures, drawn with numpy (every one tiles):
  - the source maps the Blender models are built with (tools/dealers/build_dealers.py), into <work dir>;
  - the forecourts' surfaces, which dealers.js lays at each lot (they follow the land there), into www/props/dealers.

  python3 tools/dealers/textures.py <work dir> [www/props/dealers]
"""
import os, sys
import numpy as np
from PIL import Image

WORK = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', '..', 'www', 'props', 'dealers')
os.makedirs(WORK, exist_ok=True); os.makedirs(OUT, exist_ok=True)
R = np.random.default_rng(1304)


def fbm(n, beta=2.0, seed=None, shape=None):
    """tileable fractal noise in 0..1 (white noise with a 1/f^beta spectrum)"""
    r = np.random.default_rng(seed) if seed is not None else R
    h, w = shape or (n, n)
    f = np.fft.fft2(r.standard_normal((h, w)))
    fy = np.fft.fftfreq(h)[:, None]; fx = np.fft.fftfreq(w)[None, :]
    k = np.sqrt(fx * fx + fy * fy); k[0, 0] = 1
    g = np.real(np.fft.ifft2(f / k ** (beta / 2)))
    g -= g.min(); g /= g.max() or 1
    return g


def stretch(n, sx, sy, beta=2.0, seed=None):
    """noise stretched along one axis (grain, brushing): drawn small, resized up with wrap"""
    g = fbm(max(8, n // sx) if sx > 1 else n, beta, seed, (max(8, n // sy), max(8, n // sx)))
    im = Image.fromarray((g * 65535).astype(np.uint16)).resize((n, n), Image.BICUBIC)
    a = np.asarray(im).astype(np.float32) / 65535
    return np.clip(a, 0, 1)


def rgb(c):
    return np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255], np.float32) / 255


def save(img, name, where=WORK, q=None):
    a = np.clip(img * 255 + 0.5, 0, 255).astype(np.uint8)
    im = Image.fromarray(a)
    p = os.path.join(where, name)
    if name.endswith('.jpg'): im.convert('RGB').save(p, quality=q or 88, optimize=True)
    else: im.save(p, optimize=True)


def lines_mask(n, period_px, width_px, axis):
    """1 on the joints: soft lines every period_px along axis (0: vertical lines, 1: horizontal)"""
    t = np.arange(n, dtype=np.float32)
    d = np.abs(((t + period_px / 2) % period_px) - period_px / 2)
    m = np.clip(1 - (d - width_px / 2) / 1.0, 0, 1)
    return np.tile(m[None, :], (n, 1)) if axis == 0 else np.tile(m[:, None], (1, n))


def normal_from_height(h, strength):
    gy, gx = np.gradient(h)
    # (wrap the edges so the map tiles)
    gx[:, 0] = (h[:, 1] - h[:, -1]) / 2; gx[:, -1] = (h[:, 0] - h[:, -2]) / 2
    gy[0, :] = (h[1, :] - h[-1, :]) / 2; gy[-1, :] = (h[0, :] - h[-2, :]) / 2
    nx, ny = -gx * strength, gy * strength   # (OpenGL convention: +y up in the image is -row)
    nz = np.ones_like(h)
    l = np.sqrt(nx * nx + ny * ny + nz * nz)
    return np.dstack([nx / l * 0.5 + 0.5, ny / l * 0.5 + 0.5, nz / l * 0.5 + 0.5])


def mr(rough, metal=None):
    """a glTF metallic-roughness map: green roughness, blue metalness"""
    z = np.zeros_like(rough)
    return np.dstack([np.ones_like(rough), rough, z if metal is None else metal])


def tiles(n, cols, rows, base, var, joint, jw, vein=0.0, seed=0):
    """square-ish tiles: per-tile tint, a little cloud and veining, soft joints; returns colour, joint mask"""
    r = np.random.default_rng(seed)
    tw, th = n / cols, n / rows
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    ti = np.floor(xx / tw).astype(int) % cols; tj = np.floor(yy / th).astype(int) % rows
    tint = r.normal(0, var, (rows, cols))[tj, ti]
    cloud = fbm(n, 2.2, seed + 1) - 0.5
    col = np.ones((n, n, 3), np.float32) * rgb(base)[None, None, :]
    col *= (1 + tint + cloud * var * 1.6)[:, :, None]
    if vein:
        v = fbm(n, 1.4, seed + 2)
        vv = np.exp(-((v - 0.5) / 0.012) ** 2) * vein
        col *= (1 - vv)[:, :, None]
    jm = np.maximum(lines_mask(n, tw, jw, 0), lines_mask(n, th, jw, 1))
    col = col * (1 - jm[:, :, None]) + rgb(joint)[None, None, :] * jm[:, :, None]
    return np.clip(col, 0, 1), jm


# ------------------------------------------------------------------ the models' maps (into WORK)
# the showroom floor: 1.2 m porcelain squares, near white, polished (4.8 m a repeat)
c, j = tiles(1024, 4, 4, 0xebe9e4, 0.012, 0xc2bfb8, 2.6, vein=0.16, seed=10)
save(c, 'floor_porcelain.png'); save(mr(0.08 + j * 0.5), 'floor_porcelain_mr.png')
# the approved-used showroom: 600 mm light grey tiles (2.4 m a repeat)
c, j = tiles(512, 4, 4, 0xc4c5c6, 0.02, 0x8e9092, 2.0, seed=11)
c *= (1 + (fbm(512, 0.6, 12) - 0.5) * 0.08)[:, :, None]
save(np.clip(c, 0, 1), 'floor_grey.png'); save(mr(0.32 + j * 0.4), 'floor_grey_mr.png')


def panels(n, cols, rows, base, var, joint, seed):
    """composite cladding: cassette panels with dark recessed joints (and the normal map of the recess)"""
    c, j = tiles(n, cols, rows, base, var, joint, 4.0, seed=seed)
    c *= (1 + (stretch(n, 1, 6, 2.0, seed + 5) - 0.5) * 0.03)[:, :, None]
    return np.clip(c, 0, 1), normal_from_height(1 - j, 2.5), j


# anthracite and white cassette panels, 1.5 m by 1 m (a 3 m repeat)
c, nm, j = panels(1024, 2, 3, 0x2e3136, 0.015, 0x121315, 20)
save(c, 'panel_anthracite.png'); save(nm, 'panel_n.png'); save(mr(0.42 + j * 0.3, np.full_like(j, 0.35)), 'panel_anthracite_mr.png')
c, nm, j = panels(1024, 2, 3, 0xe9ebec, 0.01, 0x9ca1a6, 21)
save(c, 'panel_white.png'); save(mr(0.38 + j * 0.3, np.full_like(j, 0.1)), 'panel_white_mr.png')

# trapezoidal profiled steel (the prep workshop): ribs every 333 mm, 2 m a repeat
n = 512; x = (np.arange(n) / n * 6) % 1.0
prof = np.clip(np.where(x < 0.22, 1, np.where(x < 0.32, 1 - (x - 0.22) / 0.1, np.where(x < 0.9, 0, (x - 0.9) / 0.1))), 0, 1).astype(np.float32)
h = np.tile(prof[None, :], (n, 1))
c = np.ones((n, n, 3), np.float32) * rgb(0x8d949a)[None, None, :]
c *= (0.94 + 0.08 * h + (stretch(n, 1, 8, 2.0, 30) - 0.5) * 0.06)[:, :, None]
save(np.clip(c, 0, 1), 'profiled.png'); save(normal_from_height(h * 10, 1.2), 'profiled_n.png')

# the portakabin's corrugated steel: off-white, grubby, rust bleeding from the bottom (1.2 m by 2.6 m, one panel)
n = 512; m = 1024
x = np.arange(n) / n * 16 * 2 * np.pi
h = np.tile((np.sin(x) * 0.5 + 0.5)[None, :], (m, 1)).astype(np.float32)
c = np.ones((m, n, 3), np.float32) * rgb(0xdcd8cb)[None, None, :]
streak = stretch(512, 1, 24, 1.8, 40); streak = np.asarray(Image.fromarray((streak * 255).astype(np.uint8)).resize((n, m), Image.BICUBIC)) / 255.0
yy = np.linspace(0, 1, m)[:, None]
dirt = np.clip((yy - 0.55) * 1.6, 0, 1) * (0.5 + streak * 0.8) + streak * 0.12
rust = (fbm(512, 2.4, 41, (m, n)) > 0.83) * np.clip((yy - 0.75) * 4, 0, 1)
c = c * (1 - 0.35 * dirt[:, :, None]) * (0.96 + 0.05 * h[:, :, None])
c = c * (1 - rust[:, :, None] * 0.6) + rust[:, :, None] * rgb(0x7a4a2a)[None, None, :] * 0.6
save(np.clip(c, 0, 1), 'corrugated.png'); save(normal_from_height(h * 6, 1.0), 'corrugated_n.png')

# walnut slats on the showroom's feature wall: 60 mm slats, 15 mm black gaps (1.2 m a repeat)
n = 1024; px = n / 1.2
grain = stretch(n, 1, 40, 1.6, 50); fine = stretch(n, 1, 90, 1.0, 51)
c = np.ones((n, n, 3), np.float32) * rgb(0x5b3a22)[None, None, :]
c *= (0.8 + grain[:, :, None] * 0.35 + (fine[:, :, None] - 0.5) * 0.12)
slat = np.floor(np.arange(n) / (0.075 * px)).astype(int)
c *= (1 + np.random.default_rng(52).normal(0, 0.05, slat.max() + 1)[slat])[None, :, None]
t = (np.arange(n) % (0.075 * px)) / px
gap = (t > 0.06).astype(np.float32)[None, :]
c = c * (1 - gap[:, :, None]) + gap[:, :, None] * 0.03
save(np.clip(c, 0, 1), 'walnut.png')

# brushed stainless (1 m a repeat)
n = 512
b = stretch(n, 24, 1, 1.2, 60)
c = np.ones((n, n, 3), np.float32) * rgb(0xc2c6ca)[None, None, :] * (0.9 + b[:, :, None] * 0.16)
save(np.clip(c, 0, 1), 'brushed.png'); save(mr(0.28 + b * 0.1, np.full_like(b, 0.95)), 'brushed_mr.png')

# galvanised chain-link: 50 mm diamonds of 3 mm wire on alpha (1 m a repeat)
n = 1024; yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) / n * 20
u = (xx + yy) % 1.0; v = (xx - yy) % 1.0
du = np.minimum(u, 1 - u); dv = np.minimum(v, 1 - v)
w = 0.07
a = np.clip(1 - (np.minimum(du, dv) - w / 2) / 0.04, 0, 1)
c = np.ones((n, n, 3), np.float32) * rgb(0xa3a8a8)[None, None, :] * (0.85 + 0.25 * (1 - np.minimum(du, dv) / (w / 2 + 1e-6)).clip(0, 1))[:, :, None]
save(np.dstack([np.clip(c, 0, 1), a]), 'chainlink.png')
save(np.dstack([np.clip(c, 0, 1), a]), 'chainlink.png', OUT)   # (dealers.js fences the back-street lot with it)

# concrete (fence posts, the portakabin's blocks, kerbs): 2 m a repeat
n = 512
g = fbm(n, 1.8, 70); pores = (fbm(n, 0.2, 71) > 0.93).astype(np.float32)
c = np.ones((n, n, 3), np.float32) * rgb(0xa19f98)[None, None, :] * (0.86 + g[:, :, None] * 0.22 - pores[:, :, None] * 0.18)
save(np.clip(c, 0, 1), 'concrete.png')

# charcoal sofa fabric (0.5 m a repeat): a fine weave
n = 256; yy, xx = np.mgrid[0:n, 0:n]
weave = ((xx // 2 + yy // 2) % 2) * 0.06
c = np.ones((n, n, 3), np.float32) * rgb(0x3a3d42)[None, None, :] * (0.92 + weave[:, :, None] + (fbm(n, 1.0, 80)[:, :, None] - 0.5) * 0.08)
save(np.clip(c, 0, 1), 'fabric.png')

# clipped box hedge (1 m a repeat): small leaves, light on top of the dark
n = 512
leaf = fbm(n, 0.9, 90); big = fbm(n, 2.4, 91)
c = rgb(0x24391a)[None, None, :] * (1 - leaf[:, :, None]) + rgb(0x5b8a36)[None, None, :] * leaf[:, :, None] ** 2.2
c *= (0.75 + big[:, :, None] * 0.45)
save(np.clip(c, 0, 1), 'hedge.png'); save(normal_from_height(leaf * 4, 1.5), 'hedge_n.png')

# the flat roof's membrane (4 m a repeat): grey sheets with lapped seams
c, j = tiles(512, 4, 1, 0x5a5d61, 0.02, 0x45484c, 3.0, seed=100)
save(c, 'roof.png')

# a palette of small swatches for the little things (cones, drums, pennants, chairs): 8 by 8, each 32 px
PAL = [0xd8261c, 0xf2c619, 0x1f5fbf, 0x2f9a3e, 0xf5f5f0, 0xf26a10, 0x16181b, 0x6b6e72,
       0x1d3f8f, 0xa31d1d, 0x7d4f2a, 0xc9c2b0, 0x3d6b2a, 0xe9e2c9, 0x22252a, 0x9aa0a6,
       0xd4af37, 0x101010, 0xbfc3c7, 0x8a8f94, 0x5a3a22, 0xeeeeee, 0x0b4a8a, 0xff2a2a]
pal = np.zeros((256, 256, 3), np.float32)
for i, cc in enumerate(PAL): pal[(i // 8) * 32:(i // 8 + 1) * 32, (i % 8) * 32:(i % 8 + 1) * 32] = rgb(cc)
save(pal, 'palette.png')

# ------------------------------------------------------------------ the forecourts (into www/props/dealers)
# prestige: 900 mm light grey porcelain, honed, with a little sheen (7.2 m a repeat)
c, j = tiles(1024, 8, 8, 0xcdccc8, 0.014, 0x8f8e8a, 2.2, vein=0.08, seed=200)
save(c, 'forecourt_prestige.jpg', OUT, 86); save(mr(0.22 + j * 0.5 + (fbm(1024, 1.5, 201) - 0.5) * 0.06), 'forecourt_prestige_mr.jpg', OUT, 90)

# approved used: dense dark asphalt with pale aggregate (6 m a repeat)
n = 1024
agg = fbm(n, 0.15, 210); patchy = fbm(n, 2.6, 211)
c = rgb(0x323335)[None, None, :] * (0.85 + patchy[:, :, None] * 0.3)
stones = np.clip((agg - 0.62) * 5, 0, 1)
c = c * (1 - stones[:, :, None] * 0.5) + rgb(0x8a8984)[None, None, :] * stones[:, :, None] * 0.5
save(np.clip(c, 0, 1), 'tarmac.jpg', OUT, 86)

# the back-street lot: old tarmac, patched and cracked, oil stains, dust and gravel where it's broken (10 m a repeat)
n = 1024
base = fbm(n, 2.4, 220)
c = rgb(0x3d3d3c)[None, None, :] * (0.82 + base[:, :, None] * 0.35)
agg = np.clip((fbm(n, 0.2, 221) - 0.6) * 4, 0, 1)
c = c * (1 - agg[:, :, None] * 0.35) + rgb(0x8f8a80)[None, None, :] * agg[:, :, None] * 0.35
r = np.random.default_rng(222)
yy, xx = np.mgrid[0:n, 0:n]
for k in range(9):   # patches of newer, darker tarmac (wrapped)
    x0, y0, w, h = r.integers(0, n), r.integers(0, n), r.integers(60, 260), r.integers(40, 200)
    m = (((xx - x0) % n) < w) & (((yy - y0) % n) < h)
    c[m] = c[m] * (0.72 + 0.1 * r.random())
dust = np.clip((fbm(n, 2.0, 223) - 0.62) * 3.5, 0, 1)   # dusty gravel where it has broken up
c = c * (1 - dust[:, :, None]) + (rgb(0x8c8170)[None, None, :] * (0.8 + agg[:, :, None] * 0.4)) * dust[:, :, None]
oil = np.zeros((n, n), np.float32)
for k in range(16):   # oil stains under where the cars stand
    x0, y0, rr = r.integers(0, n), r.integers(0, n), r.integers(14, 46)
    d = np.sqrt(np.minimum((xx - x0) % n, (x0 - xx) % n) ** 2 + np.minimum((yy - y0) % n, (y0 - yy) % n) ** 2)
    oil = np.maximum(oil, np.clip(1 - d / rr, 0, 1) ** 0.6 * (0.4 + 0.4 * r.random()))
c *= (1 - oil[:, :, None] * 0.55)
crack = np.zeros((n, n), np.float32)
for k in range(28):   # cracks: random walks
    x, y, a = float(r.integers(0, n)), float(r.integers(0, n)), r.random() * 6.283
    for s in range(r.integers(60, 220)):
        a += r.normal(0, 0.35); x = (x + np.cos(a) * 1.5) % n; y = (y + np.sin(a) * 1.5) % n
        crack[int(y), int(x)] = 1
crack = np.asarray(Image.fromarray((crack * 255).astype(np.uint8)).filter(__import__('PIL.ImageFilter', fromlist=['x']).MaxFilter(3))) / 255.0
c *= (1 - crack[:, :, None] * 0.6)
save(np.clip(c, 0, 1), 'lot_tarmac.jpg', OUT, 86)
print('textures written to', WORK, 'and', OUT)
