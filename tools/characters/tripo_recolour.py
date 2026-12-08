import numpy as np, sys
from PIL import Image
src, outA, outB = sys.argv[1:4]
im = np.asarray(Image.open(src).convert('RGB'))
# the black between the atlas's islands filled from the nearest island first (or it bleeds in along the seams)
from scipy import ndimage
gap = ndimage.binary_dilation(im.max(-1) < 6, iterations=2)
im = im[tuple(ndimage.distance_transform_edt(gap, return_distances=False, return_indices=True))].astype(np.float32) / 255
r, g, b = im[..., 0], im[..., 1], im[..., 2]
mx, mn = im.max(-1), im.min(-1); s = (mx - mn) / np.maximum(mx, 1e-4)
h = np.zeros_like(mx); d = np.maximum(mx - mn, 1e-5)
h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
maroon = ((h > 315) | (h < 8)) & (s > 0.28) & (mx < 0.75)
skin = (h >= 8) & (h < 40) & (s > 0.22) & (mx > 0.25)
# soften the masks' edges a touch
from PIL import ImageFilter
def soft(m): return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)[..., None] / 255
M, K = soft(maroon), soft(skin)
lum = (0.3 * r + 0.59 * g + 0.11 * b)[..., None]
def save(cloth, skinMul, out):
    c = np.clip(lum * 2.1, 0, 1) * np.array(cloth, np.float32)            # the tracksuit's shading, in a new colour
    o = im * (1 - M) + c * M
    o = o * (1 - K) + (o * np.array(skinMul, np.float32)) * K
    Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8)).save(out)
    print(out, 'maroon', maroon.mean().round(3), 'skin', skin.mean().round(3))
save([0.16, 0.165, 0.18], [1, 1, 1], outA)                 # black tracksuit
save([0.13, 0.19, 0.30], [0.62, 0.55, 0.5], outB)          # navy tracksuit, darker skin
