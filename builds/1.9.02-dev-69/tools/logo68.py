#!/usr/bin/env python3
"""logo68.py VEHICLES_DIR: paints over the makers' marks and a web address in two car textures (extras.jpg, sportcars.jpg)."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
V = sys.argv[1]; F = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def fill(im, poly, grow=0):  # smooth fill from the edge inwards
    x0, y0 = [int(min(p[k] for p in poly)) - 6 for k in (0, 1)]; x1, y1 = [int(max(p[k] for p in poly)) + 7 for k in (0, 1)]
    m = Image.new('L', (x1 - x0, y1 - y0)); ImageDraw.Draw(m).polygon([(x - x0, y - y0) for x, y in poly], fill=255); m = np.array(m) > 0
    a = np.array(im.crop((x0, y0, x1, y1))).astype(float); a[m] = a[~m & (np.pad(m, 2)[4:, 2:-2] | np.pad(m, 2)[:-4, 2:-2] | np.pad(m, 2)[2:-2, 4:] | np.pad(m, 2)[2:-2, :-4])].mean(0)
    for _ in range(900): b = (np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 4; a[m] = b[m]
    a[m] += np.random.default_rng(1).normal(0, 1.2, a[m].shape); im.paste(Image.fromarray(np.clip(a, 0, 255).astype('u1')), (x0, y0))
def disc(x, y, r): return [(x + r * np.cos(t), y + r * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 28, endpoint=False)]
P = V + '/extras.jpg'; im = Image.open(P).convert('RGB'); fill(im, [(1253, 218), (1265, 212), (1300, 201), (1308, 206), (1308, 221), (1265, 238), (1254, 236)]); fill(im, [(1040, 798), (1059.5, 798), (1059.5, 843), (1040, 843)]); im.save(P, quality=90, optimize=True)
P = V + '/sportcars.jpg'; im = Image.open(P).convert('RGB'); fill(im, disc(1161, 84, 15)); fill(im, disc(1760.5, 749, 15.5)); d = ImageDraw.Draw(im)
d.rectangle((1298, 830, 1325, 871), fill=(15, 17, 18)); d.ellipse((1305, 830, 1342, 871), fill=(15, 17, 18))
K = 8; w, h = 114, 34; t = Image.new('RGB', (w * K, h * K), (250, 250, 250)); f = ImageFont.truetype(F, h * K * 2 // 3); b = f.getbbox('RT23 CTY'); g = Image.new('RGB', (b[2] - b[0], b[3] - b[1]), (250, 250, 250)); ImageDraw.Draw(g).text((-b[0], -b[1]), 'RT23 CTY', font=f, fill=(12, 12, 14))
t.paste(g.resize((int(w * K * .88), int(h * K * .64)), 3), (int(w * K * .06), int(h * K * .18))); im.paste(t.resize((w, h), 3), (1543, 587)); d.rectangle((1520, 587, 1541, 620), fill=(8, 48, 150)); d.text((1523, 604), 'UK', font=ImageFont.truetype(F, 11), fill=(240, 240, 240)); im.save(P, quality=90, optimize=True)
