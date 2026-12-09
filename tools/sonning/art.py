"""Original textures for Sonning House, all made here (numpy + Pillow), each one seamless:
oak boards, Portland stone, white render, Calacatta marble, travertine, walnut, lawn, resin-bound gravel, granite
setts, the pool's glass mosaic, polished concrete, oak slats, wool, linen, cedar cladding and zinc.
  python tools/sonning/art.py        (tools/sonning/model.py reads tools/sonning/textures)"""
from PIL import Image, ImageFilter
from pathlib import Path
import numpy as np

OUT = Path(__file__).resolve().parent / 'textures'
OUT.mkdir(exist_ok=True)
N = 512
rng = np.random.default_rng(1924)


def noise(n=N, scale=8, octaves=5, aniso=(1.0, 1.0), seed=None):
    """Periodic fractal noise in [0, 1] (summed random Fourier modes, so it tiles)."""
    r = np.random.default_rng(seed) if seed is not None else rng
    fy, fx = np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n, indexing='ij')
    f = np.hypot(fx * aniso[0], fy * aniso[1]) + 1e-6
    amp = np.zeros_like(f)
    for o in range(octaves):
        k = scale * 2 ** o
        amp += np.exp(-((f - k) / (k * .6)) ** 2) / (1.6 ** o)
    spec = amp * np.exp(2j * np.pi * r.random((n, n)))
    a = np.real(np.fft.ifft2(spec))
    a -= a.min(); a /= a.max() + 1e-9
    return a


def save(a, name, q=88):
    a = np.clip(a, 0, 1)
    Image.fromarray((a * 255).astype(np.uint8)).save(OUT / name, quality=q)


def tint(g, lo, hi):
    lo, hi = np.array(lo, float) / 255, np.array(hi, float) / 255
    return lo + (hi - lo) * g[..., None]


def boards(name, lo, hi, n_boards=4, grain=60, seam=(.35, .25, .18)):
    """Wide planks across the texture, staggered joints, fine grain along them."""
    y, x = np.mgrid[0:N, 0:N] / N
    g = noise(scale=3, octaves=4, aniso=(.08, 1.0))
    fine = noise(scale=grain, octaves=2, aniso=(.05, 1.0))
    row = np.floor(y * n_boards).astype(int)
    shade = rng.random(n_boards)[row] * .25
    a = .45 * g + .3 * fine + shade
    a = (a - a.min()) / (a.max() - a.min())
    img = tint(a, lo, hi)
    edge = np.minimum((y * n_boards) % 1, 1 - (y * n_boards) % 1) < .012
    off = rng.random(n_boards)[row]
    joint = np.abs(((x + off) % .5) - .25) > .2485
    img[edge | joint] = seam
    save(img, name)


def stone(name, base, var=.12, courses=4, joint=(.62, .6, .56)):
    """Coursed ashlar: long blocks, fine fossil speckle."""
    y, x = np.mgrid[0:N, 0:N] / N
    g = noise(scale=6, octaves=5) * var + noise(scale=90, octaves=1) * var * .5
    row = np.floor(y * courses).astype(int)
    off = (row % 2) * .5
    img = np.array(base, float)[None, None] / 255 * (1 - var + g[..., None])
    jx = np.abs(((x + off) % .5) - .25) > .2475
    jy = np.minimum((y * courses) % 1, 1 - (y * courses) % 1) < .01
    img[jx | jy] = joint
    save(img, name)


def marble(name, base=(238, 235, 230), vein=(120, 110, 100), warp=7, strength=.85):
    y, x = np.mgrid[0:N, 0:N] / N
    w = noise(scale=2, octaves=5, seed=7)
    t = np.sin(2 * np.pi * (x + y) * 2 + warp * w)
    v = np.exp(-(t ** 2) * 160) * strength + np.exp(-(np.sin(2 * np.pi * (x - y) * 1 + 2.5 * noise(scale=2, seed=8)) ** 2) * 400) * .3
    g = noise(scale=24, octaves=3) * .06
    img = tint(np.clip(v, 0, 1), base, vein) - g[..., None]
    save(img, name)


def mosaic(name, tile=16):
    """Glass mosaic: 16 x 16 tesserae in sea blues and a few greens, pale grout."""
    n = N // tile
    cols = np.array([(20, 98, 140), (28, 120, 160), (40, 140, 175), (18, 84, 120), (60, 160, 180), (30, 130, 140)]) / 255
    pick = rng.integers(0, len(cols), (tile, tile))
    img = cols[pick].repeat(n, 0).repeat(n, 1) * (.9 + .2 * rng.random((tile, tile, 1)).repeat(n, 0).repeat(n, 1))
    y, x = np.mgrid[0:N, 0:N]
    grout = (x % n < 2) | (y % n < 2)
    img[grout] = (.82, .84, .82)
    save(img, name)


def setts(name):
    """Granite setts in stretcher bond, silver-grey with a little warmth."""
    y, x = np.mgrid[0:N, 0:N] / N
    rows = 8
    row = np.floor(y * rows).astype(int)
    off = (row % 2) * .0625
    cell = np.floor((x + off) * 8).astype(int) + row * 17
    tone = (rng.random(400) * .18)[cell % 400]
    g = noise(scale=80, octaves=2) * .25 + tone[..., None][..., 0]
    img = tint(np.clip(g + .35, 0, 1), (88, 86, 84), (190, 186, 178))
    jy = np.minimum((y * rows) % 1, 1 - (y * rows) % 1) < .04
    jx = np.minimum(((x + off) * 8) % 1, 1 - ((x + off) * 8) % 1) < .03
    img[jx | jy] = (.25, .24, .22)
    save(img, name)


def gravel(name):
    g = noise(scale=120, octaves=2) * .6 + noise(scale=30, octaves=2) * .4
    speck = rng.random((N, N)) ** 6
    img = tint(np.clip(g * .8 + speck * .4, 0, 1), (122, 98, 70), (222, 198, 160))
    save(img, name)


def lawn(name):
    """A mown lawn: blade noise, faint stripes from the mower, a little clover."""
    y, x = np.mgrid[0:N, 0:N] / N
    blades = noise(scale=150, octaves=2, aniso=(1, .4))
    patch = noise(scale=3, octaves=3)
    stripe = .06 * np.sign(np.sin(2 * np.pi * x * 2))
    a = .55 * blades + .35 * patch + stripe
    a = (a - a.min()) / (a.max() - a.min())
    img = tint(a, (34, 70, 22), (104, 150, 54))
    save(img, name)


def plain(name, base, var=.06, scale=40):
    g = noise(scale=scale, octaves=3)
    img = np.array(base, float)[None, None] / 255 * (1 - var + 2 * var * g[..., None])
    save(img, name)


def weave(name, base, var=.14):
    y, x = np.mgrid[0:N, 0:N]
    w = ((np.sin(x * np.pi / 2) * np.sin(y * np.pi / 2)) > 0) * .5 + .5
    g = noise(scale=50, octaves=3)
    img = np.array(base, float)[None, None] / 255 * (1 - var + var * (w * .6 + g * .8)[..., None])
    save(img, name)


def slats(name, lo, hi, n=16, gap=.86):
    y, x = np.mgrid[0:N, 0:N] / N
    g = noise(scale=3, octaves=4, aniso=(1.0, .08))
    a = .6 * g + .4 * noise(scale=60, octaves=2, aniso=(1.0, .05))
    a = (a - a.min()) / (a.max() - a.min())
    img = tint(a, lo, hi)
    if gap < 1: img[((x * n) % 1) > gap] = (.05, .04, .035)
    save(img, name)


def zinc(name):
    y, x = np.mgrid[0:N, 0:N] / N
    g = noise(scale=12, octaves=4) * .1
    img = np.array((112, 118, 122), float)[None, None] / 255 * (.95 + g[..., None])
    seam = ((x * 4) % 1) > .985
    img[seam] = (.3, .32, .33)
    save(img, name)


def painting(name, seed):
    """Original abstract canvases for the walls: soft colour fields, a gestural sweep, a band of gold."""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:N, 0:N] / N
    pal = [np.array(c) / 255 for c in r.choice([(32, 52, 74), (182, 92, 58), (214, 186, 140), (58, 88, 72), (140, 40, 44), (232, 226, 214), (24, 24, 30), (196, 150, 64)], 4, replace=False)]
    img = np.zeros((N, N, 3)) + pal[0]
    for k, c in enumerate(pal[1:]):
        y0, y1 = sorted(r.random(2)); m = np.clip(1 - np.abs(y - (y0 + y1) / 2) / ((y1 - y0) / 2 + .05), 0, 1) ** .6
        m *= .55 + .45 * noise(scale=4, octaves=3, seed=seed + k)
        img = img * (1 - m[..., None]) + c * m[..., None]
    t = np.sin(2 * np.pi * (x * r.uniform(.5, 1.5) + noise(scale=2, seed=seed + 9) * .8))
    sweep = np.exp(-((y - .5 - .25 * t) / .03) ** 2) * (noise(scale=40, octaves=2, seed=seed + 3) > .45)
    img = img * (1 - .8 * sweep[..., None]) + pal[3] * .8 * sweep[..., None]
    img *= .92 + .08 * noise(scale=120, octaves=1, seed=seed + 4)[..., None]
    save(img, name, 92)


def clipped(name, dark, light, seed, n=11000, size=(9, 4)):
    """(v1.7.0) A clipped hedge or box ball close to: thousands of small overlapping leaves, lit from above, with
    dark gaps between them (seamless: leaves over an edge are drawn again on the far side)."""
    from PIL import ImageDraw
    r = np.random.default_rng(seed)
    im = Image.new('RGB', (N, N), tuple(int(c * .32) for c in dark)); d = ImageDraw.Draw(im)
    dark, light = np.array(dark, float), np.array(light, float)
    for k in range(n):
        x, y = r.random() * N, r.random() * N; a = r.random() * np.pi; L = size[0] * (.7 + .6 * r.random()); W = size[1] * (.7 + .6 * r.random())
        t = r.random() ** .8 * (.55 + .45 * k / n)                         # (the later, uppermost leaves catch more light)
        c = tuple(int(v) for v in np.clip(dark + (light - dark) * t + r.normal(0, 6, 3), 0, 255))
        ca, sa = np.cos(a), np.sin(a)
        pts = [(L * ca * u - W * sa * v, L * sa * u + W * ca * v) for u, v in ((-1, 0), (-.3, .9), (.5, .7), (1, 0), (.5, -.7), (-.3, -.9))]
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                if -20 < x + ox < N + 20 and -20 < y + oy < N + 20: d.polygon([(x + ox + px, y + oy + py) for px, py in pts], fill=c)
    im = im.filter(ImageFilter.GaussianBlur(.5))
    im.save(OUT / name, quality=88)


for i in range(4): painting(f'art{i}.jpg', 40 + i * 7)
def resin(name):
    """(v1.7.0) The garage floor: a dark polished resin over concrete, softly clouded, a fine joint at the tile's edge."""
    g = noise(scale=6, octaves=4, seed=81) * .08 + noise(scale=60, octaves=2, seed=82) * .03
    img = np.array((44, 46, 50), float)[None, None] / 255 * (.94 + g[..., None])
    img[:3, :] = img[:, :3] = (.1, .1, .11)
    save(img, name)


resin('resin.jpg')
clipped('yewleaf.jpg', (14, 36, 18), (58, 96, 44), 71, 14000, (7, 3))
clipped('boxleaf.jpg', (24, 52, 20), (96, 138, 58), 72, 11000, (9, 5))
boards('oak.jpg', (120, 84, 52), (196, 156, 108), n_boards=5)
boards('walnut.jpg', (52, 32, 20), (118, 78, 48), n_boards=3, grain=80)
stone('portland.jpg', (222, 214, 196))
stone('travertine.jpg', (214, 196, 168), var=.16, courses=4, joint=(.7, .64, .56))
plain('render.jpg', (240, 238, 232), .03, 60)
marble('marble.jpg')
marble('nero.jpg', base=(30, 30, 32), vein=(200, 196, 190), strength=.6)
lawn('lawn.jpg')
gravel('gravel.jpg')
setts('setts.jpg')
mosaic('mosaic.jpg')
plain('concrete.jpg', (150, 150, 146), .1, 20)
slats('slats.jpg', (128, 86, 50), (190, 140, 90))
weave('wool.jpg', (214, 206, 190))
weave('linen.jpg', (226, 220, 206), .08)
slats('cedar.jpg', (96, 62, 40), (166, 118, 80), n=10)
zinc('zinc.jpg')
plain('soil.jpg', (62, 48, 36), .25, 60)
# (v1.7.7) the car gallery under the lawn (model.py garage()), after the user's reference: a pale polished floor, pale
# board-formed concrete, pale oak for the slats and baffles, an aluminium tread plate for the turntable, and original
# pop-art panels of a car for the lounge's wall
def epoxy(name):
    """A pale grey polished resin floor: soft clouding, a faint sparkle of aggregate, no joints (it's poured)."""
    g = noise(scale=4, octaves=4, seed=91) * .05 + noise(scale=48, octaves=2, seed=92) * .025
    img = np.array((206, 207, 206), float)[None, None] / 255 * (.95 + g[..., None])
    sp = rng.random((N, N)) > .9975
    img[sp] = img[sp] * .82
    save(img, name)


def formwork(name):
    """Pale board-formed concrete: one 2.4 x 1.2 m panel, its boards' faint grain across it, darker joints round it
    and four tie holes."""
    y, x = np.mgrid[0:N, 0:N] / N
    g = noise(scale=5, octaves=5, seed=93) * .09 + noise(scale=30, octaves=2, aniso=(.12, 1.0), seed=94) * .045
    board = (np.floor(y * 6) % 2) * .015
    img = np.array((198, 198, 194), float)[None, None] / 255 * (.93 + g[..., None] + board[..., None])
    j = (x < .004) | (x > .996) | (y < .008) | (y > .992)
    img[j] = img[j] * .72
    for tx in (.125, .375, .625, .875):
        for ty in (.25, .75):
            d = np.hypot((x - tx) * 2, y - ty)
            img[d < .018] = img[d < .018] * .55
    save(img, name)


def tread(name):
    """Aluminium tread plate: brushed metal with raised diamonds in a herringbone, each catching the light on one
    side and dark on the other."""
    y, x = np.mgrid[0:N, 0:N] / N
    base = .62 + noise(scale=60, octaves=2, aniso=(1.0, .04), seed=95) * .06
    img = np.repeat(base[..., None], 3, 2) * np.array((1.0, 1.01, 1.03))
    n = 12
    u, v = (x * n) % 1, (y * n) % 1
    par = (np.floor(x * n) + np.floor(y * n)) % 2
    for flip in (0, 1):
        m = par == flip
        a = (u - .5) * .9 + (v - .5) * (.9 if flip else -.9)
        b = (u - .5) * (.9 if flip else -.9) * -1 + (v - .5) * .9
        bar = (np.abs(a) < .32) & (np.abs(b) < .07)
        hi = bar & (b > 0) & m; lo = bar & (b <= 0) & m
        img[hi] = np.minimum(1, img[hi] * 1.32); img[lo] = img[lo] * .62
    save(img, name)


def popart(name, seed):
    """An original four-up pop-art panel: one low sports car's silhouette, in four loud colourways."""
    from PIL import ImageDraw
    r = np.random.default_rng(seed)
    pals = [((255, 214, 0), (230, 30, 90)), ((0, 190, 230), (255, 120, 0)), ((150, 60, 220), (90, 240, 120)), ((255, 70, 50), (40, 60, 210)),
            ((250, 250, 245), (20, 20, 24)), ((255, 140, 200), (0, 140, 120))]
    order = r.permutation(len(pals))[:4]
    im = Image.new('RGB', (N, N)); d = ImageDraw.Draw(im)
    car = [(.05, .66), (.07, .55), (.2, .5), (.33, .36), (.6, .34), (.76, .47), (.93, .51), (.96, .62), (.95, .68), (.05, .68)]
    win = [(.36, .45), (.43, .385), (.58, .375), (.68, .46)]
    for k, pi_ in enumerate(order):
        bg, fg = pals[pi_]; ox, oy = (k % 2) * N // 2, (k // 2) * N // 2; w = N // 2
        d.rectangle([ox, oy, ox + w, oy + w], fill=bg)
        for i in range(0, w, 9):                                       # halftone dots behind the car
            for j in range(0, w, 9):
                rr = 1.4 + 1.6 * (j / w)
                d.ellipse([ox + i - rr, oy + j - rr, ox + i + rr, oy + j + rr], fill=tuple(int(c * .82) for c in bg))
        P = [(ox + px * w, oy + py * w) for px, py in car]; d.polygon(P, fill=fg)
        d.polygon([(ox + px * w, oy + py * w) for px, py in win], fill=bg)
        for cx in (.25, .76):
            d.ellipse([ox + (cx - .085) * w, oy + .58 * w, ox + (cx + .085) * w, oy + .75 * w], fill=(18, 18, 20))
            d.ellipse([ox + (cx - .04) * w, oy + .625 * w, ox + (cx + .04) * w, oy + .705 * w], fill=bg)
    im.save(OUT / name, quality=92)


epoxy('epoxy.jpg')
formwork('formwork.jpg')
tread('tread.jpg')
slats('timber.jpg', (170, 126, 82), (222, 180, 128), n=1, gap=1)
for i in range(3): popart(f'gart{i}.jpg', 300 + i)
print('textures in', OUT)
