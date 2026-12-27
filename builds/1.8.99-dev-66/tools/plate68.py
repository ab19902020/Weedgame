#!/usr/bin/env python3
"""plate68.py VEHICLES_DIR: the number plates in the texture of the orange supercar carried two sets of letters on top of each other. Draws one clean plate, front and rear."""
import sys
from PIL import Image, ImageDraw, ImageFont
import numpy as np
D = sys.argv[1] + '/meshycars_orange_super'; T = 'RT66 RTC'; K = 8
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def warp(quad, size):  # picture of the text pushed onto four corners (top left, top right, bottom right, bottom left)
    w, h = size; src = [(0, 0), (w, 0), (w, h), (0, h)]; A = []
    for (x, y), (u, v) in zip(quad, src): A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
    return np.linalg.solve(np.array(A, float), np.array([c for p in src for c in p], float))
def plate(w, h):
    im = Image.new('RGB', (w, h), (232, 233, 230)); d = ImageDraw.Draw(im); s = int(h * 1.02); f = ImageFont.truetype(FONT, s); b = d.textbbox((0, 0), T, font=f)
    t = Image.new('RGB', (b[2] - b[0], b[3] - b[1]), (232, 233, 230)); ImageDraw.Draw(t).text((-b[0], -b[1]), T, font=f, fill=(12, 12, 14)); W = int(w * .84); H = int(h * .68)
    im.paste(t.resize((W, H), Image.LANCZOS), ((w - W) // 2, (h - H) // 2)); return im
quads = [[(1753.5, 316.5), (1613, 316.5), (1613, 280.5), (1750.5, 280.5)], [(500, 1008 - 0), (0, 0), (0, 0), (0, 0)]]
quads[1] = [(460 + 202 / 5, 905 + (518 - 400) / 5), (460 + 874 / 5, 905 + (562 - 400) / 5), (460 + 868 / 5, 905 + (733 - 400) / 5), (460 + 198 / 5, 905 + (692 - 400) / 5)]
im = Image.open(D + '.jpg').convert('RGB'); nm = Image.open(D + '_n.jpg').convert('RGB'); mr = Image.open(D + '_mr.jpg').convert('RGB')
for q in quads:
    x0, y0 = int(min(p[0] for p in q)) - 1, int(min(p[1] for p in q)) - 1; x1, y1 = int(max(p[0] for p in q)) + 2, int(max(p[1] for p in q)) + 2
    big = ((x1 - x0) * K, (y1 - y0) * K); p = plate(1120, 288); c = warp([((x - x0) * K, (y - y0) * K) for x, y in q], p.size)
    a = p.transform(big, Image.PERSPECTIVE, tuple(c), Image.BICUBIC); m = Image.new('L', p.size, 255).transform(big, Image.PERSPECTIVE, tuple(c), Image.BICUBIC)
    a = a.resize((x1 - x0, y1 - y0), Image.LANCZOS); m = m.resize((x1 - x0, y1 - y0), Image.LANCZOS); im.paste(a, (x0, y0), m)
    for o in (nm, mr):  # flat and evenly smooth where the old letters stood out
        k = o.size[0] / im.size[0]; b = (int(x0 * k) + 1, int(y0 * k) + 1, int(x1 * k), int(y1 * k)); r = np.array(o.crop(b)); col = tuple(int(v) for v in np.median(r.reshape(-1, 3), 0)); mm = m.resize((b[2] - b[0], b[3] - b[1]))
        o.paste(Image.new('RGB', mm.size, (128, 128, 255) if o is nm else col), b[:2], mm)
im.save(D + '.jpg', quality=88, optimize=True); nm.save(D + '_n.jpg', quality=88, optimize=True); mr.save(D + '_mr.jpg', quality=88, optimize=True)
