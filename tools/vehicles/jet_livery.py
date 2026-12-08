#!/usr/bin/env python3
# (v1.7.2) The Kestrel F-9's livery: the Meshy stealth fighter came painted navy blue with orange lightning bolts and
# white eagles on its fins, a cartoon. This repaints its texture (the base colour map out of www/props/aircraft/jet.glb)
# as a real one is: the low-observable two-tone grey of a stealth fighter, the darker panels a shade darker as they
# were, the radar-absorbent edging round the intakes, wings and panels lighter, the eagles kept as low-visibility
# dark-grey markings, the bolts gone, the canopy (the darkest navy) a smoked dark grey, and a little grime and wear. Writes
# www/props/aircraft/jet_livery.jpg, which flight.js and flyovers.js put on the model in place of its own.
#   python3 tools/vehicles/jet_livery.py [www/props/aircraft/jet.glb] [www/props/aircraft/jet_livery.jpg]
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageFilter

src = sys.argv[1] if len(sys.argv) > 1 else 'www/props/aircraft/jet.glb'
out = sys.argv[2] if len(sys.argv) > 2 else 'www/props/aircraft/jet_livery.jpg'

b = open(src, 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20 + n])
bin0 = 20 + n + 8
tex = j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]
im = j['images'][tex['source']]
bv = j['bufferViews'][im['bufferView']]
o = bin0 + bv.get('byteOffset', 0)
img = Image.open(io.BytesIO(b[o:o + bv['byteLength']])).convert('RGB')
a = np.asarray(img).astype(np.float32) / 255.0
H, W = a.shape[:2]


def lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
def ss(e0, e1, x): t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)


L = lin(a)
lum = L @ np.array([0.2126, 0.7152, 0.0722], np.float32)
r, g, bl = a[..., 0], a[..., 1], a[..., 2]
mx, mn = a.max(-1), a.min(-1)
sat = (mx - mn) / (mx + 1e-4)

# what each texel is (soft weights, so the JPEG's fringes go with what they fringe)
orange = ss(0.18, 0.32, r - bl) * ss(0.35, 0.5, r)                       # the lightning bolts
white = ss(0.72, 0.85, mn) * (1 - ss(0.12, 0.2, sat))                    # the eagles
blue = ss(0.03, 0.08, bl - (r + g) / 2) * (1 - orange)                   # the navy paint and its lilac edging
# the eagles and the bolts sit on navy: dilated a little so no fringe of either is left round them
def grow(m, k=5): return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(k))).astype(np.float32) / 255
orange, white = np.maximum(orange, grow(orange) * 0.9), np.maximum(white, grow(white, 3) * 0.85)

# the greys (linear): the paint, and how much each texel's brightness against the navy it was carries over
NAVY = 0.032   # the navy's luminance (linear), the paint's reference
GREY = np.array([0.100, 0.112, 0.128], np.float32)    # ~#595f66: a stealth fighter's slightly cool mid grey
k = np.clip(lum / NAVY, 0.15, 5.0) ** 0.6             # darker panels darker (the canopy darkest), the edging lighter
paint = GREY * k[..., None]
# low-frequency mottling and grime (the patches' own UV space: it reads as wear across a panel)
rng = np.random.default_rng(7)
def noise(scale):
    m = rng.random((max(2, H // scale), max(2, W // scale))).astype(np.float32)
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
grime = (noise(64) * 0.5 + noise(16) * 0.3 + noise(4) * 0.2) - 0.5
paint *= (1 + grime * 0.12)[..., None]
eagle = GREY * 0.55                                     # low-visibility markings: dark grey
plain = GREY * 1.0

res = L.copy()
w_blue = blue[..., None]
res = res * (1 - w_blue) + paint * w_blue
res = res * (1 - orange[..., None]) + (plain * (1 + grime * 0.12)[..., None]) * orange[..., None]
res = res * (1 - white[..., None]) + eagle * white[..., None]
Image.fromarray((srgb(res) * 255 + 0.5).astype(np.uint8)).save(out, quality=90)
print('wrote', out, W, H, 'navy %.1f%% bolts %.1f%% eagles %.2f%%' % (blue.mean() * 100, orange.mean() * 100, white.mean() * 100))
