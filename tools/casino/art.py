"""Original artwork for the Kiln & Crown: cabinet screens, printed felts, woven carpet, marble, wood, wall silk,
stone cladding and the roulette wheel's number ring. Every texture that repeats is made periodic (it tiles with no
seam). Run with Pillow and numpy:  python tools/casino/art.py  (tools/casino/model.py reads tools/casino/textures)."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path
from math import sin, cos, pi, atan2, hypot
import numpy as np
import random

OUT = Path(__file__).resolve().parent / 'textures'
OUT.mkdir(exist_ok=True)
FONTS = Path('/usr/share/fonts')


def find_font(*names):
    for n in names:
        hit = next(FONTS.rglob(n), None)
        if hit: return str(hit)
    return None


SERIF = find_font('Caladea-Bold.ttf', 'DejaVuSerif-Bold.ttf')
SERIF_R = find_font('Caladea-Regular.ttf', 'DejaVuSerif.ttf')
SANS = find_font('Inter-SemiBold.otf', 'DejaVuSans-Bold.ttf')


def font(n, serif=True, regular=False):
    return ImageFont.truetype(SERIF_R if regular else SERIF if serif else SANS, n)


def txt(d, xy, s, n, fill='#f2d391', serif=True, regular=False, spacing=0):
    if not spacing:
        d.text(xy, s, fill=fill, font=font(n, serif, regular), anchor='mm'); return
    f = font(n, serif, regular); widths = [d.textlength(c, font=f) + spacing for c in s]
    x = xy[0] - (sum(widths) - spacing) / 2
    for c, w in zip(s, widths):
        d.text((x, xy[1]), c, fill=fill, font=f, anchor='lm'); x += w


def save(im, name, q=None):
    im = im.convert('RGB')
    if q: im.save(OUT / (name + '.jpg'), quality=q, optimize=True)
    else: im.save(OUT / (name + '.png'), optimize=True)


def hexrgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


def noise(n, power=2.0, seed=0, shape=None):
    """Periodic fractal noise in [0,1]: shaped white noise (it tiles because it is built from whole-period waves)."""
    h, w = shape or (n, n)
    rng = np.random.default_rng(seed)
    f = np.fft.fft2(rng.standard_normal((h, w)))
    fy = np.fft.fftfreq(h)[:, None] * h / max(h, w); fx = np.fft.fftfreq(w)[None, :] * w / max(h, w)
    k = np.sqrt(fx * fx + fy * fy); k[0, 0] = 1
    v = np.real(np.fft.ifft2(f / k ** power))
    v -= v.min(); return v / v.max()


def tint(v, a, b):
    """Map a [0,1] field between two colours."""
    a, b = hexrgb(a), hexrgb(b)
    return a + (b - a) * v[..., None]


def arr(im): return np.asarray(im.convert('RGB'), np.float32)
def img(a): return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


GOLD = '#e8c27d'

# --- cabinet screens: five original video slots ---------------------------------------------------------------------
themes = [('Prism Vale', 'prism', '#123247', '#60d5b8'), ('Corsair Gold', 'corsair', '#08283a', '#efaa5b'),
          ('Lunar Vault', 'lunar', '#1b1238', '#b7a4ff'), ('Orchard Sevens', 'orchard', '#4a1834', '#ffb28d'),
          ('Crown Draw', 'draw', '#12332c', '#d6b676')]
for idx, (name, key, bg, accent) in enumerate(themes):
    S = 512
    yy, xx = np.mgrid[0:S, 0:S] / S
    glow = np.exp(-((xx - .5) ** 2 * 3 + (yy - .33) ** 2 * 6))
    base = tint(glow, bg, accent) * .55 + hexrgb(bg) * .45
    im = img(base); d = ImageDraw.Draw(im); rnd = random.Random(idx)
    for i in range(90):
        x = rnd.randrange(S); y = rnd.randrange(290); r = rnd.choice([1, 1, 1, 2])
        d.ellipse((x - r, y - r, x + r, y + r), fill=GOLD if i % 3 else '#ffffff')
    if idx == 0:
        for i, c in enumerate(['#ee7887', '#eda353', '#f6dc85', '#80d2a6', '#6799d1', '#a987d8']):
            d.arc((85 + i * 10, 34 + i * 10, 430 - i * 10, 361 - i * 10), 185, 355, fill=c, width=11)
    elif idx == 1:
        d.polygon([(146, 176), (360, 176), (320, 204), (180, 202)], fill=GOLD); d.line((256, 52, 256, 182), fill=GOLD, width=5)
        for x, h in [(246, 65), (264, 90)]: d.polygon([(x, h), (x, 160), (x + (-72 if x < 256 else 64), 153)], fill=accent)
    elif idx == 2:
        d.ellipse((202, 50, 314, 162), fill=GOLD); d.ellipse((228, 35, 340, 147), fill=bg)
        d.arc((135, 114, 375, 178), 10, 178, fill=accent, width=4)
    elif idx == 3:
        for x, y in [(210, 142), (281, 153)]:
            d.ellipse((x - 32, y - 30, x + 32, y + 30), fill='#ee5560'); d.ellipse((x - 18, y - 20, x - 6, y - 8), fill='#ff98a0')
            d.line((x, y - 25, 258, 51), fill='#9ad07d', width=6)
    else:
        for x, v in [(180, 'Q'), (242, 'K'), (304, 'A')]:
            d.rounded_rectangle((x - 23, 70, x + 23, 158), 6, fill='#eeddb6'); txt(d, (x, 112), v, 32, '#722e35')
    d.rounded_rectangle((8, 8, 504, 504), 20, outline=GOLD, width=4)
    d.rounded_rectangle((16, 16, 496, 496), 15, outline='#00000080', width=2)
    txt(d, (256, 230), name.upper(), 42); txt(d, (256, 270), 'KILN & CROWN', 17, accent, False, spacing=5)
    for i, v in enumerate(['VII', '★', 'VII']):
        x = 51 + 143 * i
        d.rounded_rectangle((x, 300, x + 121, 420), 10, fill='#2a1c22', outline=GOLD, width=4)
        d.rounded_rectangle((x + 6, 306, x + 115, 414), 7, fill='#f7e5bd')
        if v == '★': d.text((x + 60, 362), v, fill='#b8862f', font=ImageFont.truetype(find_font('DejaVuSans-Bold.ttf'), 58), anchor='mm')
        else: txt(d, (x + 60, 360), v, 46, '#702f38')
    d.rectangle((40, 440, 472, 474), fill='#00000060')
    txt(d, (256, 457), ('DRAW FIVE' if idx == 4 else 'THREE REELS') + '   ·   BET 10', 17, accent, False)
    save(im, key)

# --- printed felts (table tops, top-down; the dealer's side is the top of the picture) ------------------------------
def felt(w, h, colour, seed):
    n = noise(max(w, h), 1.1, seed)[:h, :w]
    fine = np.random.default_rng(seed + 7).random((h, w))
    v = .82 + .12 * n + .06 * fine
    return img(hexrgb(colour) * v[..., None])


def table_d(name, colour, title, sub, spots, seed):
    """A D-shaped (kidney) table: the straight side at the top (dealer), the arc at the bottom (players)."""
    W, H = 1024, 540
    im = felt(W, H, colour, seed); d = ImageDraw.Draw(im)
    cx, cy, rx, ry = W / 2, 0, W / 2 - 6, H - 6           # the table's own edge
    for k, wd in [(.86, 3), (.83, 1)]:
        d.arc((cx - rx * k, cy - ry * k, cx + rx * k, cy + ry * k), 0, 180, fill=GOLD, width=wd)
    # the curved legend
    def arc_text(s, r, size, fill=GOLD, serif=True):
        f = font(size, serif); total = sum(d.textlength(c, font=f) for c in s) * 1.12
        a = pi / 2 + total / (2 * r)
        for c in s:
            cw = d.textlength(c, font=f) * 1.12; a -= cw / (2 * r)
            x, y = cx + r * cos(a) * rx / ry, cy + r * sin(a)
            g = Image.new('RGBA', (size * 2, size * 2)); gd = ImageDraw.Draw(g)
            gd.text((size, size), c, fill=fill, font=f, anchor='mm')
            g = g.rotate(-(a - pi / 2) * 180 / pi + 0, resample=Image.BICUBIC)
            im.paste(g, (int(x - size), int(y - size)), g); a -= cw / (2 * r)
    arc_text(title, ry * .62, 40)
    arc_text(sub, ry * .52, 19, '#f3e2b8', False)
    # betting spots on an arc
    for i in range(spots):
        a = pi * (.18 + .64 * i / (spots - 1))
        x, y = cx + rx * .72 * cos(a), cy + ry * .74 * sin(a)
        d.ellipse((x - 34, y - 34, x + 34, y + 34), outline=GOLD, width=3)
        d.ellipse((x - 27, y - 27, x + 27, y + 27), outline='#f3e2b860', width=1)
    # chip tray recess and logo
    d.rounded_rectangle((cx - 170, 6, cx + 170, 62), 8, fill='#151214')
    for i in range(12):
        x = cx - 160 + i * 27
        d.rounded_rectangle((x, 12, x + 22, 56), 5, fill=['#b33a3f', '#e9e1cf', '#2a5d9e', '#1d1d1f', '#3f8a52', '#7c4c9e'][i % 6])
    txt(d, (cx, 108), 'KILN  &  CROWN', 26, GOLD, spacing=3)
    txt(d, (cx, 136), '♛', 30, GOLD, False)
    return im


save(table_d('blackjack', '#174c3e', 'BLACKJACK PAYS 3 TO 2', 'DEALER MUST DRAW TO 16 AND STAND ON ALL 17s', 7, 3), 'blackjack')
save(table_d('poker', '#173d63', 'THREE CARD POKER', 'DEALER QUALIFIES WITH QUEEN HIGH  ·  ANTE  ·  PLAY', 6, 4), 'poker')
im = table_d('baccarat', '#5a1d2c', 'BACCARAT', 'PLAYER 1:1  ·  BANKER 0.95:1  ·  TIE 8:1', 7, 5)
save(im, 'baccarat')

# roulette: wheel well at the left (x - 0.31 w), number grid and outside bets on the right
W, H = 1152, 500
im = felt(W, H, '#1b5a3c', 9); d = ImageDraw.Draw(im)
d.ellipse((219 - 156, 250 - 156, 219 + 156, 250 + 156), fill='#0f2a1d')
RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]
gx, gy, cw, ch = 470, 92, 46, 80
d.polygon([(gx - 52, gy + ch * 1.5), (gx, gy), (gx, gy + 3 * ch)], fill='#1f7a4b', outline=GOLD)
txt(d, (gx - 20, gy + ch * 1.5), '0', 30, '#fff4dc')
for i in range(36):
    col, row = divmod(i, 3); x = gx + col * cw; y = gy + (2 - row) * ch
    d.rectangle((x, y, x + cw, y + ch), outline=GOLD, width=2)
    n = i + 1; c = '#b4343c' if n in RED else '#1b1b1d'
    d.ellipse((x + 6, y + ch / 2 - 17, x + cw - 6, y + ch / 2 + 17), fill=c)
    txt(d, (x + cw / 2, y + ch / 2), str(n), 21, '#fff4dc', False)
for k in range(3):
    x = gx + 12 * cw; d.rectangle((x, gy + k * ch, x + 58, gy + (k + 1) * ch), outline=GOLD, width=2)
    txt(d, (x + 29, gy + k * ch + ch / 2), '2:1', 18, '#fff4dc', False)
labels = [['1st 12', '2nd 12', '3rd 12'], ['1–18', 'EVEN', '◆', '◆', 'ODD', '19–36']]
for j, s in enumerate(labels[0]):
    x = gx + j * 4 * cw; d.rectangle((x, gy + 3 * ch, x + 4 * cw, gy + 3 * ch + 58), outline=GOLD, width=2)
    txt(d, (x + 2 * cw, gy + 3 * ch + 29), s, 24, '#fff4dc')
for j, s in enumerate(labels[1]):
    x = gx + j * 2 * cw; y = gy + 3 * ch + 58; d.rectangle((x, y, x + 2 * cw, y + 58), outline=GOLD, width=2)
    if s == '◆': d.polygon([(x + cw - 28, y + 29), (x + cw, y + 10), (x + cw + 28, y + 29), (x + cw, y + 48)], fill='#b4343c' if j == 2 else '#1b1b1d')
    else: txt(d, (x + cw, y + 29), s, 22, '#fff4dc')
txt(d, (gx + 6.6 * cw, 50), 'KILN  &  CROWN   ·   SINGLE ZERO', 26, GOLD, spacing=2)
save(im, 'roulette')

# --- wheel number ring (polar, for the 3D wheels: u = angle, v = radius) -------------------------------------------
order = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]
S = 512
im = Image.new('RGB', (S, S), '#3a2416'); d = ImageDraw.Draw(im); c = S / 2
for i, n in enumerate(order):
    a0 = -90 + (i - .5) * 360 / 37; a1 = a0 + 360 / 37
    col = '#1f7a4b' if n == 0 else '#b4343c' if n in RED else '#1a1a1c'
    d.pieslice((4, 4, S - 4, S - 4), a0, a1, fill=col, outline=GOLD)
d.ellipse((c - 175, c - 175, c + 175, c + 175), fill='#2b1a10')
for i, n in enumerate(order):                            # pockets ring
    a0 = -90 + (i - .5) * 360 / 37; a1 = a0 + 360 / 37
    d.pieslice((c - 175, c - 175, c + 175, c + 175), a0, a1, fill='#d9b46e' if i % 2 else '#c49c58', outline='#6b4a22')
d.ellipse((c - 140, c - 140, c + 140, c + 140), fill='#4a2c18')
for i, n in enumerate(order):
    a = (-90 + i * 360 / 37) * pi / 180
    g = Image.new('RGBA', (60, 60)); gd = ImageDraw.Draw(g); gd.text((30, 30), str(n), fill='#fff4dc', font=font(25, False), anchor='mm')
    g = g.rotate(-(a * 180 / pi + 90), resample=Image.BICUBIC); r = 215
    im.paste(g, (int(c + r * cos(a) - 30), int(c + r * sin(a) - 30)), g)
save(im, 'wheel')

# --- woven carpet: an art-deco fan and crown repeat, 2 m a tile ------------------------------------------------------
S = 1024
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) / S
fib = noise(S, .6, 11) * .5 + np.random.default_rng(3).random((S, S)) * .5
base = tint(noise(S, 1.6, 12), '#3e1222', '#55182c')
im = img(base * (.88 + .2 * fib[..., None])); d = ImageDraw.Draw(im, 'RGBA')
gold, teal, ink = (205, 160, 92, 255), (36, 118, 112, 255), (30, 10, 18, 255)
for k in range(-8, 9):                                   # a fine diamond trellis under the fans
    o = k * S / 8
    d.line((o, 0, o + S, S), fill=(110, 40, 58, 255), width=3); d.line((o + S, 0, o, S), fill=(110, 40, 58, 255), width=3)
for i in range(8):
    for j in range(8):
        cx, cy = (i + .5) * S / 8, (j + .5) * S / 8 - S / 16
        d.polygon([(cx, cy - 9), (cx + 9, cy), (cx, cy + 9), (cx - 9, cy)], fill=(160, 112, 66, 255))
for cy in [0, S / 2, S]:                                 # rows of fans, offset half a tile every other row
    for cx in ([0, S / 2, S] if cy != S / 2 else [S / 4, 3 * S / 4]):
        for r, col, wd in [(230, ink, 30), (214, gold, 5), (190, teal, 16), (168, gold, 3), (120, ink, 18), (104, gold, 4)]:
            d.arc((cx - r, cy - r, cx + r, cy + r), 180, 360, fill=col, width=wd)
        for k in range(9):
            a = pi + pi * (k + .5) / 9
            d.line((cx + 104 * cos(a), cy + 104 * sin(a), cx + 214 * cos(a), cy + 214 * sin(a)), fill=gold, width=3)
        d.ellipse((cx - 34, cy - 34, cx + 34, cy + 34), fill=ink); d.ellipse((cx - 22, cy - 22, cx + 22, cy + 22), outline=gold, width=4)
for cx, cy in [(S / 4, S / 4), (3 * S / 4, S / 4), (S / 4, 3 * S / 4), (3 * S / 4, 3 * S / 4)]:   # small crowns
    pts = [(-30, 18), (-30, -8), (-15, 4), (0, -22), (15, 4), (30, -8), (30, 18)]
    d.polygon([(cx + x, cy + y + 70) for x, y in pts], fill=(214, 172, 98, 255))
    for x in (-30, 0, 30): d.ellipse((cx + x - 5, cy - 8 + (-14 if x == 0 else 0) + 62, cx + x + 5, cy + 62 + (-14 if x == 0 else 0)), fill=(214, 172, 98, 255))
im = im.filter(ImageFilter.GaussianBlur(.9))
a = arr(im) * (.9 + .16 * np.random.default_rng(5).random((S, S)))[..., None]
save(img(a), 'carpet', 90)

# --- marble: cream with grey and gold veins (tiles) ------------------------------------------------------------------
S = 1024
n1, n2 = noise(S, 1.9, 21), noise(S, 1.4, 22)
v = np.sin((np.mgrid[0:S, 0:S][1] / S * 2 * pi * 3) + n1 * 14 + n2 * 4)
vein = np.exp(-np.abs(v) * 9); hair = np.exp(-np.abs(np.sin(n2 * 40)) * 30)
m = tint(noise(S, 1.2, 23), '#d9d2c4', '#efe9dd') * (1 - .45 * vein[..., None] - .12 * hair[..., None])
m += hexrgb('#b08a4a') * .18 * (vein * (n1 > .55))[..., None]
save(img(m), 'marble', 88)
# black marble for the bar fronts and columns
m = tint(noise(S, 1.3, 31), '#141416', '#202024') + hexrgb('#a08060') * .55 * np.exp(-np.abs(np.sin(n1 * 22 + n2 * 6)) * 14)[..., None]
save(img(m), 'nero', 88)
# backlit honey onyx for the bar fronts (used as light, so bright)
v = np.sin((np.mgrid[0:S, 0:S][0] / S * 2 * pi * 2) + n1 * 9 + n2 * 3) * .5 + .5
m = tint(v * .7 + noise(S, 1.5, 33) * .3, '#a2521c', '#ffd28a')
save(img(m), 'amber', 86)

# --- walnut (grain along U) -------------------------------------------------------------------------------------------
S = 512
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) / S
g = noise(S, 2.2, 41); fine = noise(S, .9, 42)
rings = .5 + .5 * np.sin((yy * 18 + g * 6) * 2 * pi)
w = tint(rings * .6 + fine * .4, '#3a170b', '#6d3519')
save(img(w), 'walnut', 88)

# --- wall silk: deep teal damask ---------------------------------------------------------------------------------------
S = 512
base = tint(noise(S, 1.5, 51), '#10302f', '#173f3c'); im = img(base * (.92 + .1 * np.random.default_rng(9).random((S, S)))[..., None])
d = ImageDraw.Draw(im, 'RGBA')
for cx, cy in [(S / 2, S / 2), (0, 0), (S, 0), (0, S), (S, S)]:
    for k in range(8):
        a = k * pi / 4
        d.ellipse((cx + 70 * cos(a) - 26, cy + 70 * sin(a) - 46, cx + 70 * cos(a) + 26, cy + 70 * sin(a) + 46), outline=(190, 150, 90, 90), width=3)
    d.ellipse((cx - 30, cy - 30, cx + 30, cy + 30), fill=(190, 150, 90, 70))
save(im, 'silk', 88)

# --- exterior: limestone cladding (2 m x 1 m panels), granite plinth, warm interior glimpsed through glass -----------
S = 512
st = tint(noise(S, 1.7, 61), '#cfc3ad', '#e4dac6') * (.94 + .1 * noise(S, .7, 62))[..., None]
im = img(st); d = ImageDraw.Draw(im)
for y in [0, S // 2]: d.line((0, y, S, y), fill='#8c826f', width=3)
for x in [0]: d.line((x, 0, x, S // 2), fill='#8c826f', width=3)
d.line((S // 2, S // 2, S // 2, S), fill='#8c826f', width=3)
save(im.filter(ImageFilter.GaussianBlur(.6)), 'limestone', 88)
gr = tint(noise(S, .8, 71), '#18181a', '#3a3a3e') + (np.random.default_rng(7).random((S, S)) > .985)[..., None] * 60
save(img(gr), 'granite', 88)
W, H = 512, 512
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
gl = np.zeros((H, W, 3), np.float32) + hexrgb('#2a1416') * (1 - yy / H)[..., None] * .8
for cx, cy, r, c in [(90, 120, 70, '#ffcf8a'), (300, 90, 90, '#ffd9a0'), (440, 150, 60, '#ffb070'), (200, 300, 120, '#7a2a30'), (420, 360, 90, '#c48a40')]:
    gl += hexrgb(c) * np.exp(-((xx - cx) ** 2 + (yy - cy) ** 2) / (2 * r * r))[..., None] * .7
save(img(gl), 'interior', 85)
print('textures written to', OUT)
