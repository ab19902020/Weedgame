"""Stage 1 of the Meshy cars' bake (v1.3.4, run inside Blender or a Python with the bpy module): the high-quality
Meshy cars (one textured mesh each, 300,000 triangles, wheels and all, with base colour, metallic-roughness and
normal maps) made ready for the game. Run by tools/vehicles/bake-meshy-cars.sh.

  blender -b --python tools/vehicles/meshycars_blender.py -- <dir with <name>.glb> <work dir>

For each car, at full detail first:
  - which end is the front, from its texture (the tail lights are the reddest texels), and its size from its length
  - the wheels cut away (the game draws its own, rolling and steering): the tyres are all that reaches the ground at
    the corners; each one's width near the ground gives its axle, the biggest ring of vertices standing on the ground
    there its size, and everything inside that wheel's cylinder near the side of the car goes (tyre, rim, brake)
then the body alone is brought down to its triangle budget (and again to a light one for far away), shaded smooth
with creases kept, and every triangle sorted by what it is from where it sits and the texture under it:
  - 2 lamps (light with the car's lights): bright white texels at the corners of the nose, red ones across the tail
  - 1 glass: the windows Meshy painted, found texel by texel in the texture inside the glasshouse (glass_of); the
    texel mask goes in the red of <name>_mr.png, and the game cuts each window's edge by it
  - 3 paint (takes the car's paint, keeping the texture's light and shade): the texels of the car's own paint
  - 0 the rest (chrome, carbon, grille, trim) keeps its texture
Writes, in the game's frame (+x to the nose, y up from the ground under the tyres, z to the right):
  <name>.npz and <name>_far.npz (P, N, UV, K: three corners per triangle), <name>.json (the wheels' wheelbase,
  radius, track and the axles' offset from the body's middle; the paint's colour), and the maps as <name>_tex.png
  (base colour), <name>_n.png (normal) and <name>_mr.png (metallic-roughness).
"""
import os, sys, json, math
import bpy
import bmesh
import numpy as np

CARS = [
    # tris: the body's budget near the camera (the wheels gone first); far: beyond the renderer's far-LOD distance
    # glass (v1.3.6): where the windows are (up: from this share of the car's height; along: the glasshouse's length,
    # nose +; flat: the roof too, a glass roof) and what Meshy painted in them (luminance band, most saturation)
    dict(name='hyperw16', length=4.46, tris=60000, far=6000, paint='blue', head=(0.54, 0.7, 0.4, 0.9),
         glass=dict(up=0.6, along=(-0.7, 1.08), lum=(0.03, 0.36), sat=0.12, flat=True, not_=[(-1.0, 0.32, 0.3)])),   # (not the carbon spine)
    dict(name='lux_saloon', length=5.27, tris=52000, far=6000, paint='black',
         glass=dict(up=0.6, along=(-2.4, 1.35), lum=(0.16, 0.68), sat=0.09, flat=True)),
    dict(name='lux_tourer', length=4.81, tris=52000, far=6000, paint='silver', head=(0.64, 0.8, 0.5, 1.0),
         glass=dict(up=0.55, along=(-2.1, 1.25), lum=(0.0, 0.16), sat=0.1, flat=True)),   # (its roof is glass)
    # (v1.3.6) the project owner's orange supercar (a Meshy model, 1.28 million triangles: Orange_McLaren_Supercar_Meshy_AI.glb
    # as supplied, no badges): front given (its tail lamps are painted pale, no red to find the tail by: tinted red here
    # so they light as tail and stop lamps); its windows grey, the rear glass black, the roof black and not glass
    dict(name='orange_super', length=4.55, tris=60000, far=6000, paint='orange', front=-1, red_tail=True,
         glass=dict(up=0.55, along=(-1.9, 1.3), lum=(0.08, 0.42), sat=0.12, flat=True, not_=[(-0.72, 0.36, 0.6)])),   # (its black roof)
]


# (v1.5.3) the emergency services, from the owner's Meshy uploads (source-assets/incoming/meshy-ai): a police SUV
# (Police_Patrol_at_the_Construction_Site), a police van (Police_Van_On_Patrol) and a box ambulance
# (Modern_Box_Ambulance). They keep their own liveries (paint 'none': no part 3); their blue roof lights are beacons
# (part 4, flashing with the siren): the bright blue texels above `beacon` of the vehicle's height. Lighter budgets:
# several are out at once in a chase. Baked into www/vehicles/services.* (tools/vehicles/bake-services.sh)
SERVICES = [
    dict(name='police', length=4.95, tris=26000, far=3500, paint='none', beacon=0.86,
         glass=dict(up=0.55, along=(-2.2, 1.05), lum=(0.0, 0.3), sat=0.14, flat=False)),
    dict(name='policevan', length=5.93, tris=24000, far=3500, paint='none', beacon=0.88,
         glass=dict(up=0.5, along=(1.2, 2.7), lum=(0.0, 0.3), sat=0.14, flat=False)),
    dict(name='ambulance', length=6.3, tris=24000, far=3500, paint='none', beacon=0.84,
         glass=dict(up=0.5, along=(1.6, 3.0), lum=(0.0, 0.3), sat=0.14, flat=False)),
]


# (v1.7.16) the project owner's Meshy F1 car (source-assets/supplied/meshy/f1_car.glb, 675,000 triangles): open wheels,
# no windows (no glass), its teal and orange livery kept as it is. Only on the circuit (circuit.js) and in the garage
# you buy it from. Baked into www/vehicles/f1car.* (tools/vehicles/bake-f1.sh)
F1 = [dict(name='f1', length=5.2, tris=80000, far=6000, paint='none')]   # (v1.7.19: twice the detail, smoother)
# (v1.7.18) the owner's second F1 car (f1_race_car.glb.xz, 3,047,000 triangles), its own model on the grid beside the first:
# baked into www/vehicles/f1car2.* (bash tools/vehicles/bake-f1.sh <python> <dir with f1b.glb> f1b)
F1B = [dict(name='f1b', length=5.3, tris=80000, far=6000, paint='none', front=-1)]   # (its nose is -x in the source: the tail finder had it backwards)


def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for o in bpy.context.scene.objects: o.select_set(o in ms)
    bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    mw = ob.matrix_world.copy(); ob.parent = None; ob.matrix_world = mw
    for o in [o for o in bpy.context.scene.objects if o != ob]: bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return ob


def maps(ob):
    """the images feeding the material's base colour, roughness and normal sockets"""
    out = {}
    for m in ob.data.materials:
        if not m or not m.use_nodes: continue
        bsdf = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not bsdf: continue

        def src(sock):
            links = sock.links
            while links:
                n = links[0].from_node
                if n.type == 'TEX_IMAGE': return n.image
                ins = [i for i in n.inputs if i.links]
                if not ins: return None
                links = ins[0].links
            return None
        for k, s in (('base', 'Base Color'), ('mr', 'Roughness'), ('normal', 'Normal')):
            img = src(bsdf.inputs[s])
            if img is not None and k not in out: out[k] = img
    return out


def pixels(img):
    W_, H_ = img.size
    return np.array(img.pixels[:], dtype=np.float32).reshape(H_, W_, img.channels)[:, :, :3]   # (rows bottom up, as UVs)


def arrays(ob, smooth=False):
    """per triangle corner: positions, split normals, UVs (the object's mesh with its modifiers)"""
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles()
    nv, nl, nt = len(me.vertices), len(me.loops), len(me.loop_triangles)
    V = np.zeros(nv * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
    TV = np.zeros(nt * 3, np.int64); me.loop_triangles.foreach_get('vertices', TV)
    TL = np.zeros(nt * 3, np.int64); me.loop_triangles.foreach_get('loops', TL)
    SN = np.zeros(nt * 9); me.loop_triangles.foreach_get('split_normals', SN)
    UV = np.zeros(nl * 2); me.uv_layers.active.data.foreach_get('uv', UV); UV = UV.reshape(-1, 2)
    ev.to_mesh_clear()
    return V[TV].reshape(-1, 3, 3), SN.reshape(-1, 3, 3), UV[TL].reshape(-1, 3, 2)


def sample(px, uv):
    H_, W_ = px.shape[:2]
    ix = np.clip((uv[..., 0] % 1) * W_, 0, W_ - 1).astype(int); iy = np.clip((uv[..., 1] % 1) * H_, 0, H_ - 1).astype(int)
    return px[iy, ix]


def texels(px, UVs):
    """the texel under each triangle: the median of its middle and the middles of its three halves towards each corner
    (a triangle on a trim line takes the colour most of it shows)"""
    c = UVs.mean(1)
    pts = [c] + [(c + UVs[:, k]) / 2 for k in range(3)]
    s = np.stack([sample(px, p) for p in pts], 1)
    return np.median(s, 1)


def posmap(P, tris, UVs, W_, H_):
    """each texel's place on the car (game frame), for the triangles given: their texels, by barycentric weights (rows
    bottom-up, as Blender's pixels); NaN where none of them is drawn"""
    F = np.full((H_, W_, 3), np.nan, np.float32)
    for t in tris:
        uv = UVs[t] % 1; x = uv[:, 0] * W_; y = uv[:, 1] * H_
        x0, x1 = max(int(x.min()), 0), min(int(np.ceil(x.max())) + 1, W_); y0, y1 = max(int(y.min()), 0), min(int(np.ceil(y.max())) + 1, H_)
        d = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
        if x1 <= x0 or y1 <= y0 or abs(d) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        l0 = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / d
        l1 = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / d
        l2 = 1 - l0 - l1; ins = (l0 >= -0.02) & (l1 >= -0.02) & (l2 >= -0.02)
        if ins.any():
            p = l0[..., None] * P[t, 0] + l1[..., None] * P[t, 1] + l2[..., None] * P[t, 2]
            F[y0:y1, x0:x1][ins] = p[ins]
    return F


def glass_of(cfg, P, UVs, base, mr, fn, Hm):
    """(v1.3.6) the windows, as Meshy painted them, texel by texel: the texels of the glasshouse (each texel's own place
    on the car: above the belt, along the cabin, in from the body's sides, not metal, out of the boxes a car's dark roof
    or spine is in; on triangles in from the mirrors and not a mirror's back) that are window-coloured, specks dropped
    and pinholes (a seat, a reflection) filled. Returns the triangles wholly in them (part 1) and the texel mask, which
    goes in the red of the car's metal-rough map for the shader to cut each window's edge by (the decimated mesh's
    triangles are too big to follow it: v1.3.4/5 took whole triangles, in teeth along the door tops and the roof)."""
    from PIL import Image, ImageFilter
    g = cfg['glass']; H_, W_ = base.shape[:2]
    c = P.mean(1); fa, up, side = c[:, 0], c[:, 1], c[:, 2]
    body = np.percentile(np.abs(side[(up > Hm * 0.3) & (up < Hm * 0.55)]), 99)
    out = np.abs(P[..., 2]).max(1)
    cand = (P[..., 1].max(1) > Hm * g['up']) & (out < body - 0.06) & ~((fn[:, 0] < -0.6) & (fa > 0.2))
    if not g['flat']: cand &= np.abs(fn[:, 1]) < 0.97
    # (and not a triangle the decimation stretched across a seam in the texture: its texels per square metre far off the
    # rest's, its texels anywhere; at the hypercar's windscreen foot they went in as glass, in teeth)
    a3 = 0.5 * np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1)
    du, dv = UVs[:, 1] - UVs[:, 0], UVs[:, 2] - UVs[:, 0]
    dens = 0.5 * np.abs(du[:, 0] * dv[:, 1] - du[:, 1] * dv[:, 0]) / np.maximum(a3, 1e-9)
    med = np.median(dens[cand & (a3 > 1e-6)])
    cand &= (dens < med * 2.5) & (dens > med / 2.5)
    F = posmap(P, np.nonzero(cand)[0], UVs, W_, H_)
    pf, pu, ps = F[..., 0], F[..., 1], F[..., 2]
    mh, mw = mr.shape[:2]
    metal = mr[(np.arange(H_) * mh // H_)[:, None], (np.arange(W_) * mw // W_)[None, :], 2]
    with np.errstate(invalid='ignore'):
        R = (metal < 0.5) & (np.abs(ps) < body - 0.12) & (pu > Hm * g['up']) & (pf > g['along'][0]) & (pf < g['along'][1])
        for f0, f1, smax in g.get('not_', ()): R &= ~((pf > f0) & (pf < f1) & (np.abs(ps) < smax))
    lum = base @ np.array([0.2126, 0.7152, 0.0722]); sat = base.max(2) - base.min(2)
    m = Image.fromarray(((R & (lum >= g['lum'][0]) & (lum <= g['lum'][1]) & (sat <= g['sat'])) * 255).astype(np.uint8))
    m = m.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))   # (pinholes filled)
    m = m.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))   # (specks gone)
    M = (np.asarray(m) > 127) & R
    at = lambda uv: M[np.clip((uv[..., 1] % 1) * H_, 0, H_ - 1).astype(int), np.clip((uv[..., 0] % 1) * W_, 0, W_ - 1).astype(int)]
    cu = UVs.mean(1); whole = at(cu)
    for k in range(3): whole &= at(cu + (UVs[:, k] - cu) * 0.8)
    return cand & whole, M


def classify(cfg, P, UVs, base, mr, lo_ground, Lh, halfW, Hm):
    """the part of each triangle (game frame: P[..., 0] to the nose, 1 up, 2 to the right)"""
    col = np.clip(texels(base, UVs), 0, 1)   # (an 8-bit image's pixels come as stored: display values)
    m = texels(mr, UVs); rough, metal = m[:, 1], m[:, 2]
    lum = col @ np.array([0.2126, 0.7152, 0.0722]); sat = col.max(1) - col.min(1)
    c = P.mean(1); fa, up, side = c[:, 0], c[:, 1], c[:, 2]
    fn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12
    K = np.zeros(len(c), np.int8)
    red = (col[:, 0] > 0.42) & (col[:, 1] < 0.24) & (col[:, 2] < 0.24)
    # the lamps: white at the corners of the nose (not the grille between them, nor chrome), red across the tail
    nose = (fa > Lh * 0.8) & (up > 0.32) & (up < Hm * 0.78) & (lum > 0.8) & (sat < 0.16) & (np.abs(side) > halfW * 0.34) & (metal < 0.5)
    tail = red & (fa < -Lh * 0.72) & (up > 0.3)
    if cfg.get('red_tail'):   # (lenses painted pale: the bright ones out at the tail's corners, not the plate between)
        at_back = (fa < -Lh * 0.8) & (up > 0.35) & (up < Hm * 0.75) & (np.abs(side) > halfW * 0.35) & (metal < 0.5)
        tail = at_back & (lum > 0.5) & (sat < 0.25)
        # (and each lens's twin across the car: the supercar's left one is painted dimmer, and went unfound)
        q = lambda i, sd: zip(*(np.round(v[i] / 0.03).astype(int) for v in (fa, up, side * sd)))
        twin = set(q(np.nonzero(tail)[0], -1)); cand = np.nonzero(at_back & ~tail & (lum > 0.25))[0]
        tail[cand[np.array([k in twin for k in q(cand, 1)], bool)]] = True
    K[nose | tail] = 2
    kind = cfg['paint']
    glass, M = glass_of(cfg, P, UVs, base, mr, fn, Hm) if cfg.get('glass') else (np.zeros(len(c), bool), np.zeros(base.shape[:2], bool))
    if kind == 'blue':
        paint = (sat > 0.2) & (col[:, 2] > col[:, 0] + 0.1) & (col[:, 2] > col[:, 1] + 0.04) & (metal < 0.5)
    elif kind == 'black':
        # (and the lighter streaks Meshy painted into the black as reflections, above the bumpers)
        paint = (metal < 0.5) & (sat < 0.08) & ((lum < 0.13) | ((lum < 0.45) & (up > 0.5)))
    elif kind == 'orange':
        paint = (sat > 0.3) & (col[:, 0] > col[:, 1] + 0.18) & (col[:, 1] > col[:, 2]) & (metal < 0.5)
    elif kind == 'none':   # (a livery kept as it is: no paint part)
        paint = np.zeros(len(c), bool)
    else:   # silver (its bonnet a darker grey, evened out with the rest of the paint: even_paint)
        paint = (lum > 0.3) & (lum < 0.9) & (sat < 0.1) & (up > 0.3) & ((metal > 0.5) | (lum > 0.33))
    K[(K == 0) & glass] = 1
    K[(K == 0) & paint] = 3
    if cfg.get('beacon'):   # (the blue roof lights: beacons, part 4)
        blue = (col[:, 2] > col[:, 0] + 0.18) & (col[:, 2] > col[:, 1] + 0.08) & (lum > 0.12)
        K[(K != 2) & blue & (up > Hm * cfg['beacon'])] = 4
    if cfg.get('head'):   # (v1.3.6: headlamps not white enough to find by colour, in a box on the nose: y, out to the side)
        y0, y1, s0, s1 = cfg['head']
        K[(K == 0) & (fa > Lh * 0.75) & (up > y0) & (up < y1) & (np.abs(side) > s0) & (np.abs(side) < s1) & (lum > 0.3) & (sat < 0.15)] = 2
    pc = col[K == 3]
    ref = np.median(pc, 0) if len(pc) else np.array([0.5, 0.5, 0.5])
    return K, ref, M


def even_paint(img_path, UVs, K, size=None):
    """the paint's brightness evened out across the texture (a panel Meshy painted a shade darker, the tourer's bonnet,
    would stay a shade darker in every colour the game paints it): the paint triangles drawn into a mask in texture
    space, and each paint texel scaled by the paint's median brightness over its neighbourhood's (a wide blur within
    the mask), so broad shading goes and the fine detail (panel lines, vents) stays"""
    from PIL import Image, ImageDraw
    im = Image.open(img_path).convert('RGB'); W_, H_ = im.size
    mask = Image.new('L', (W_, H_), 0); dr = ImageDraw.Draw(mask)
    for t in UVs[K == 3]:
        dr.polygon([(float(u % 1) * W_, (1 - float(v % 1)) * H_) for u, v in t], fill=255)
    a = np.asarray(im, dtype=np.float32) / 255; M = np.asarray(mask, dtype=np.float32) / 255
    lum = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    def box(x, r):
        for ax_ in (0, 1):
            c = np.cumsum(np.pad(x, [(r + 1, r) if k == ax_ else (0, 0) for k in (0, 1)], mode='edge'), axis=ax_, dtype=np.float64)
            x = ((np.take(c, range(2 * r + 1, c.shape[ax_]), axis=ax_) - np.take(c, range(0, c.shape[ax_] - 2 * r - 1), axis=ax_)) / (2 * r + 1)).astype(np.float32)
        return x
    blur = lambda x: box(box(box(x, 14), 14), 14)   # (three box passes: near enough a Gaussian of 24 texels)
    bl = blur(lum * M) / np.maximum(blur(M), 1e-3)
    tgt = float(np.median(lum[M > 0.5])) if (M > 0.5).any() else 0.5
    f = np.where(M > 0.5, np.clip(tgt / np.maximum(bl, 1e-3), 0.75, 2.4), 1.0)
    out = np.clip(a * f[:, :, None], 0, 1)
    Image.fromarray(np.round(out * 255).astype(np.uint8)).save(img_path)
    return float((M > 0.5).mean())


def tint_tail(img_path, P, UVs, K, rgb):
    """(v1.3.6) a car's pale tail lamps made red: the texels on the back of the car inside the box round its lamp
    triangles, mirrored so both lenses get it (the supercar's left one is painted dimmer, and fewer of its triangles are
    found), but not its paint; each keeps its light and shade"""
    from PIL import Image
    im = Image.open(img_path).convert('RGB'); W_, H_ = im.size
    c = P.mean(1); rear = (K == 2) & (c[:, 0] < 0); cr = c[rear]
    f0, y0, y1 = cr[:, 0].min() - 0.02, cr[:, 1].min() - 0.02, cr[:, 1].max() + 0.02
    s0, s1 = np.abs(cr[:, 2]).min() - 0.02, np.abs(cr[:, 2]).max() + 0.02
    F = posmap(P, np.nonzero(c[:, 0] < cr[:, 0].max() + 0.1)[0], UVs, W_, H_)[::-1]   # (rows top-down, as the image)
    a = np.asarray(im, dtype=np.float32) / 255
    with np.errstate(invalid='ignore'):
        M = (F[..., 0] < cr[:, 0].max() + 0.02) & (F[..., 0] > f0) & (F[..., 1] > y0) & (F[..., 1] < y1) & (np.abs(F[..., 2]) > s0) & (np.abs(F[..., 2]) < s1)
    M &= ~((a[..., 0] > a[..., 1] + 0.18) & (a[..., 1] > a[..., 2]) & (a.max(2) - a.min(2) > 0.3))   # (not the orange paint)
    lum = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    a[M] = np.array(rgb, dtype=np.float32)[None, :] * (0.35 + 0.65 * lum[M])[:, None]
    Image.fromarray(np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)).save(img_path)
    return int(M.sum())


def to_game(P, N, ax, fsign, s, mid, ground):
    """Blender (z up) to the game's frame: x to the nose, y up, z to the right"""
    ac = 1 - ax
    # the right-hand side: nose along +x(ax=0) with +y to the left, so right is -y (and the mirror for the others)
    rs = -fsign if ax == 0 else fsign
    X = (P[..., ax] - mid[ax]) * s * fsign
    Y = (P[..., 2] - ground) * s
    Z = (P[..., ac] - mid[ac]) * s * rs
    NX = N[..., ax] * fsign; NY = N[..., 2]; NZ = N[..., ac] * rs
    return np.stack([X, Y, Z], -1), np.stack([NX, NY, NZ], -1)


def decimate(ob, tris):
    n0 = len(ob.data.polygons)
    if n0 > tris:
        d = ob.modifiers.new('dec', 'DECIMATE'); d.ratio = tris / n0; d.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier=d.name)
    me = ob.data
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.set_sharp_from_angle(angle=math.radians(42))
    me.update()


def main(src, work, cars=None):
    os.makedirs(work, exist_ok=True)
    for cfg in cars or CARS:
        name = cfg['name']
        ob = load(os.path.join(src, name + '.glb'))
        imgs = maps(ob)
        base, mr = pixels(imgs['base']), pixels(imgs['mr'])
        for k, f in (('base', '_tex'), ('mr', '_mr'), ('normal', '_n')):
            img = imgs[k]; img.filepath_raw = os.path.join(work, name + f + '.png'); img.file_format = 'PNG'; img.save()
        # ---- at full detail: the frame, the size and the wheels
        Ps, Ns, UVs = arrays(ob)
        col = np.clip(texels(base, UVs), 0, 1)
        c = Ps.mean(1); lo, hi = Ps.reshape(-1, 3).min(0), Ps.reshape(-1, 3).max(0)
        ax = 0 if hi[0] - lo[0] >= hi[1] - lo[1] else 1; ac = 1 - ax
        s = cfg['length'] / (hi[ax] - lo[ax])
        mid = (lo + hi) / 2
        along = (c[:, ax] - mid[ax]) * s; side = (c[:, ac] - mid[ac]) * s; up = (c[:, 2] - lo[2]) * s
        halfW = (hi[ac] - lo[ac]) * s / 2; Lh = cfg['length'] / 2
        # which end's the tail: where the red texels are
        red = (col[:, 0] > 0.45) & (col[:, 1] < 0.25) & (col[:, 2] < 0.25) & (np.abs(along) > Lh * 0.6) & (up > 0.3)
        tail = (-1.0 if along[red].mean() < 0 else 1.0) if red.any() else -1.0
        fsign = cfg.get('front') or -tail
        fa = along * fsign   # + towards the nose
        Pv = Ps.reshape(-1, 3); vf = ((Pv[:, ax] - mid[ax]) * s) * fsign; vs = (Pv[:, ac] - mid[ac]) * s; vu = (Pv[:, 2] - lo[2]) * s
        cut = np.zeros(len(c), bool); wheels = []
        for fr in (1, -1):
            for sd in (1, -1):
                q = (np.sign(vf) == fr) & (np.sign(vs) == sd) & (np.abs(vs) > halfW - 0.5) & (np.abs(vf) > Lh * 0.25) & (np.abs(vf) < Lh * 0.9)
                # the axle: over the middle of the tyre's contact patch (nothing else comes within 2.5 cm of the ground; a
                # little higher, a splitter or a steered tyre's corner can)
                for h in (0.025, 0.04, 0.06):
                    m = q & (vu < h)
                    if m.sum() >= 12: break
                a0, a1 = np.percentile(vf[m], [2, 98]); x = float((a0 + a1) / 2)
                m = q & (vu < 0.14) & (np.abs(vf - x) < 0.3); z = float(np.percentile(np.abs(vs[m]), 90)) * sd
                # the tread's size from its silhouette on the side towards the middle of the car (the side away from the
                # bumpers, splitters and diffusers that come down as low): the lowest point of the tyre's outer face at
                # dx from the axle stands h off the ground, r = (dx^2 + h^2) / 2h, taken where h is 5 to 22 cm (lower, the
                # tyre's flattened contact patch reads too big)
                band = q & (np.abs(vs) > abs(z) - 0.12); est = []
                for dx in np.arange(0.1, 0.4, 0.015):
                    mm = band & (np.abs(vf - (x - fr * dx)) < 0.008) & (vu < 0.6)
                    if not mm.any(): continue
                    hh = float(vu[mm].min())
                    if 0.05 <= hh <= 0.22: est.append((dx * dx + hh * hh) / (2 * hh))
                ch = (a1 - a0) / 2
                r = float(np.median(est)) if len(est) >= 3 else float((ch * ch + h * h) / (2 * h))
                wheels.append(dict(f=fr, s=sd, x=x, y=r, r=r, z=z))
        assert len(wheels) == 4, f'{name}: found {len(wheels)} wheels'
        rr = float(np.median([w['r'] for w in wheels]))
        # each wheel's own cylinder: a triangle goes when its middle and two of its corners are inside (an arch's lip, half
        # out, stays)
        def in_wheel(w, pts, pad=1.03, deep=0.36):
            pf = ((pts[..., ax] - mid[ax]) * s) * fsign; pu = (pts[..., 2] - lo[2]) * s; ps = (pts[..., ac] - mid[ac]) * s
            return (np.hypot(pf - w['x'], pu - w['y']) < w['r'] * pad) & (np.sign(ps) == w['s']) & (np.abs(ps) > abs(w['z']) - deep)
        # (and round it, out to a fifth more, the tyre's rubber: dark, rough and not metal; the arch's lip is paint)
        mrs = texels(mr, UVs); lum0 = col @ np.array([0.2126, 0.7152, 0.0722])
        rubber = (mrs[:, 1] > 0.34) & (mrs[:, 2] < 0.5) & (lum0 < 0.2)
        for w in wheels:
            n_in = sum(in_wheel(w, Ps[:, k]).astype(int) for k in range(3))
            cut |= in_wheel(w, c) & (n_in >= 2)
            cut |= in_wheel(w, c, pad=1.2) & rubber
        # and what that leaves loose in a wheel arch (a tyre's lip, a spoke's tip): pieces of fewer than 1,500 triangles
        # with their middle in a wheel
        me0 = ob.data; TV = np.zeros(len(me0.polygons) * 3, np.int64); me0.polygons.foreach_get('vertices', TV); TV = TV.reshape(-1, 3)
        keep = ~cut; lab = np.arange(len(me0.vertices))
        tk = TV[keep]
        for _ in range(400):
            mn = np.minimum(np.minimum(lab[tk[:, 0]], lab[tk[:, 1]]), lab[tk[:, 2]])
            old = lab.copy()
            for k in range(3): np.minimum.at(lab, tk[:, k], mn)
            lab = lab[lab]
            if np.array_equal(old, lab): break
        tl = lab[TV[:, 0]]
        ids, cnt = np.unique(tl[keep], return_counts=True)
        small = ids[cnt < 1500]
        if len(small):
            sm = keep & np.isin(tl, small)
            for w in wheels:
                ins = in_wheel(w, c, pad=1.25, deep=0.5)
                for comp in np.unique(tl[sm & ins]):
                    cm = keep & (tl == comp)
                    if ins[cm].mean() > 0.6: cut |= cm
        n_cut = int(cut.sum())
        # ---- the wheels gone, the body at its budgets
        bm = bmesh.new(); bm.from_mesh(ob.data); bm.faces.ensure_lookup_table()
        assert len(bm.faces) == len(cut), 'expected a mesh of triangles only'
        bmesh.ops.delete(bm, geom=[f for f, k in zip(bm.faces, cut) if k], context='FACES')
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        bm.to_mesh(ob.data); bm.free(); ob.data.update()
        body_tris = len(ob.data.polygons)
        far = ob.copy(); far.data = ob.data.copy(); bpy.context.scene.collection.objects.link(far)
        ground = lo[2]
        fx = [w['x'] for w in wheels if w['f'] > 0]; rx = [w['x'] for w in wheels if w['f'] < 0]
        out = {}
        for tag, o, budget in (('', ob, cfg['tris']), ('_far', far, cfg['far'])):
            decimate(o, budget)
            P, N, UV = arrays(o)
            Pg, Ng = to_game(P, N, ax, fsign, s, mid, ground)
            # (the body's middle along its length: the game measures the axles from it)
            if tag == '':
                xc = (Pg[..., 0].max() + Pg[..., 0].min()) / 2; zc = (Pg[..., 2].max() + Pg[..., 2].min()) / 2
                Hm = float(Pg[..., 1].max()); Wd = float(np.ptp(Pg[..., 2]))
            Pg[..., 0] -= xc; Pg[..., 2] -= zc
            K, ref, M = classify(cfg, Pg, UV, base, mr, ground, Lh, Wd / 2, Hm)
            if tag == '':
                out['paint'] = [round(float(v), 4) for v in ref]
                cover = even_paint(os.path.join(work, name + '_tex.png'), UV, K)
                if cfg.get('red_tail'): print(name, 'tail texels tinted', tint_tail(os.path.join(work, name + '_tex.png'), Pg, UV, K, (0.86, 0.05, 0.03)), flush=True)
                # (the windows' texels in the metal-rough map's red, unused by glTF: the shader's glass)
                from PIL import Image
                mp = os.path.join(work, name + '_mr.png'); im = np.array(Image.open(mp).convert('RGB'))
                gm = np.asarray(Image.fromarray((M[::-1] * 255).astype(np.uint8)).resize((im.shape[1], im.shape[0]), Image.BILINEAR))
                im[..., 0] = gm; Image.fromarray(im).save(mp)
                out['glass_texels'] = int(M.sum())
            np.savez_compressed(os.path.join(work, name + tag + '.npz'), P=Pg.reshape(-1, 3).astype(np.float32), N=Ng.reshape(-1, 3).astype(np.float32),
                                UV=UV.reshape(-1, 2).astype(np.float32), K=np.repeat(K, 3))
            print(f'{name}{tag}: {len(K)} triangles; lamps {int((K == 2).sum())}, glass {int((K == 1).sum())}, paint {int((K == 3).sum())}, beacons {int((K == 4).sum())}, trim {int((K == 0).sum())}', flush=True)
        # (fa's zero is the middle of the whole mesh: the body's middle is xc from it)
        fxm, rxm = float(np.mean(fx)), float(np.mean(rx))
        geo = dict(wb=round(fxm - rxm, 3), r=round(rr, 3), wx=round((fxm + rxm) / 2 - float(xc), 3),
                   track=round(float(np.mean([abs(w['z']) for w in wheels])) * 2 - 0.2, 3))
        json.dump(dict(name=name, length=cfg['length'], wheels=geo, paint=out['paint'], glass_texels=out['glass_texels'], tex=name + '_tex.png', ntex=name + '_n.png', mrtex=name + '_mr.png'),
                  open(os.path.join(work, name + '.json'), 'w'))
        print(name, 'front', ('+' if fsign > 0 else '-') + 'xy'[ax], 'wheels', [(w['f'], w['s'], round(w['x'], 2), round(w['r'], 2), round(w['z'], 2)) for w in wheels],
              'cut', n_cut, 'body', body_tris, 'geo', geo, 'paint', out['paint'], flush=True)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    main(a[0], a[1], {'services': SERVICES, 'f1': F1, 'f1b': F1B}.get(a[2]) if len(a) > 2 else None)
