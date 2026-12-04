"""Stage 1 of the Meshy cars' bake (v1.3.2, run inside Blender): cars made with Meshy's text-to-3D (one textured mesh
each, wheels and all) made ready for the car pack, as sportcars_blender.py does for supplied models. Run by
tools/vehicles/bake-meshy-cars.sh.

  blender -b --python tools/vehicles/meshycars_blender.py -- <dir with <name>.glb> <work dir>

For each car: its parts joined and brought down to its triangle budget, which end is the front found from its
texture (the tail lights are the reddest texels), and every triangle sorted by what it is from where it sits and
the colour under it:
  - the wheels (-1: the game draws its own, rolling and steering): the tyres are all that reaches the ground at
    the corners; each one's width near the ground gives its axle, the biggest ring of vertices standing on the
    ground there its size, and everything inside that wheel's cylinder near the side of the car is cut (tyre, rim,
    the brake behind it)
  - the lamps (2: they light with the car's lights): bright white texels across the nose, red ones across the tail
  - the rest (0) keeps the texture; vehicles.js repaints it per car where the texture shows the original paint
Writes <name>.npz (P, N, UV, K, C as sportcars_blender.py) and <name>.json (with the wheels' wheelbase, radius and
track as measured from the tyres: the track 10 cm in from the tyres' outer faces), and the base colour as
<name>_tex.png.
"""
import os, sys, json
import bpy
import numpy as np

CARS = [
    # (v1.3.3) nose: the headlamps' band (height from, to; the least distance out from the middle: the grilles are
    # bright chrome too); tail: the rear lamps' band (the red reflectors low on the bumper don't light)
    dict(name='hyperw16', length=4.46, tris=26000, nose=(0.55, 0.75, 0.25), tail=(0.6, 0.95)),
    dict(name='lux_saloon', length=5.27, tris=16000, nose=(0.6, 0.95, 0.47), tail=(0.6, 1.1)),
    dict(name='lux_tourer', length=4.81, tris=16000, nose=(0.6, 0.85, 0.45), tail=(0.85, 1.1)),
]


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


def base_image(ob):
    for m in ob.data.materials:
        if not m or not m.use_nodes: continue
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                l = n.inputs['Base Color'].links
                if l and l[0].from_node.type == 'TEX_IMAGE': return l[0].from_node.image
        for n in m.node_tree.nodes:
            if n.type == 'TEX_IMAGE': return n.image
    return None


def main(src, work):
    os.makedirs(work, exist_ok=True)
    for cfg in CARS:
        name = cfg['name']
        ob = load(os.path.join(src, name + '.glb'))
        n0 = len(ob.data.polygons)
        if n0 > cfg['tris']:
            d = ob.modifiers.new('dec', 'DECIMATE'); d.ratio = cfg['tris'] / n0
        img = base_image(ob)
        W_, H_ = img.size; px = np.array(img.pixels[:], dtype=np.float32).reshape(H_, W_, img.channels)[:, :, :3]
        img.filepath_raw = os.path.join(work, name + '_tex.png'); img.file_format = 'PNG'; img.save()
        dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles()
        uvl = me.uv_layers.active.data
        V = np.array([v.co[:] for v in me.vertices], dtype=np.float64)
        tris = me.loop_triangles
        Ps = np.array([[V[t.vertices[k]] for k in range(3)] for t in tris])
        Ns = np.array([[t.split_normals[k][:] for k in range(3)] for t in tris])
        UVs = np.array([[uvl[t.loops[k]].uv[:] for k in range(3)] for t in tris])
        ev.to_mesh_clear()
        # the colour under each triangle (at its middle)
        cu = UVs.mean(1); ix = np.clip((cu[:, 0] % 1) * W_, 0, W_ - 1).astype(int); iy = np.clip((cu[:, 1] % 1) * H_, 0, H_ - 1).astype(int)
        col_s = np.clip(px[iy, ix], 0, 1)   # (an 8-bit image's pixels come as stored: display values)
        # (and at its corners: a lens's edge triangles straddle the lens and the body, and their middles miss it)
        vx = np.clip((UVs[:, :, 0] % 1) * W_, 0, W_ - 1).astype(int); vy = np.clip((UVs[:, :, 1] % 1) * H_, 0, H_ - 1).astype(int)
        col_v = np.clip(px[vy, vx], 0, 1)
        lum = col_s @ np.array([0.2126, 0.7152, 0.0722]); sat = col_s.max(1) - col_s.min(1)
        c = Ps.mean(1); lo, hi = Ps.reshape(-1, 3).min(0), Ps.reshape(-1, 3).max(0)
        ax = 0 if hi[0] - lo[0] >= hi[1] - lo[1] else 1; ac = 1 - ax
        s = cfg['length'] / (hi[ax] - lo[ax])
        mid = (lo + hi) / 2
        along = (c[:, ax] - mid[ax]) * s; side = (c[:, ac] - mid[ac]) * s; up = (c[:, 2] - lo[2]) * s
        halfW = (hi[ac] - lo[ac]) * s / 2; Hm = (hi[2] - lo[2]) * s; Lh = cfg['length'] / 2
        # which end's the tail: where the red texels are
        red = (col_s[:, 0] > 0.45) & (col_s[:, 1] < 0.25) & (col_s[:, 2] < 0.25) & (np.abs(along) > Lh * 0.6) & (up > 0.3)
        tail = -1.0 if along[red].mean() < 0 else 1.0 if red.any() else -1.0
        fsign = -tail
        front = ('+' if fsign > 0 else '-') + 'xy'[ax]
        fa = along * fsign   # + towards the nose
        # the tyres: the only things down at the ground at the corners. Each one's width at a few heights is a chord of
        # its circle (half-chord c at height h: r = (c^2 + h^2) / 2h), and its middle is the axle
        Pv = Ps.reshape(-1, 3); vf = ((Pv[:, ax] - mid[ax]) * s) * fsign; vs = (Pv[:, ac] - mid[ac]) * s; vu = (Pv[:, 2] - lo[2]) * s
        K = np.zeros(len(c), np.int8); wheels = []
        for fr in (1, -1):
            for sd in (1, -1):
                q = (np.sign(vf) == fr) & (np.sign(vs) == sd) & (np.abs(vs) > halfW - 0.5) & (np.abs(vf) > Lh * 0.25) & (np.abs(vf) < Lh * 0.9)
                est, xs = [], []
                for h in (0.05, 0.08, 0.11, 0.14):
                    m = q & (vu < h)
                    if m.sum() < 6: continue
                    a0, a1 = np.percentile(vf[m], [1, 99]); ch = (a1 - a0) / 2
                    est.append((ch * ch + h * h) / (2 * h)); xs.append((a0 + a1) / 2)
                if not est: continue
                x = float(np.median(xs)); m = q & (vu < 0.14); z = float(np.percentile(np.abs(vs[m]), 90)) * sd
                # (the chords alone read small on these meshes; the tread is the biggest circle standing on the ground
                # whose lower half is ringed all round by vertices: the rims ring inside it, the arches only above)
                qq = q & (np.abs(vs) > abs(z) - 0.35); r = float(np.median(est))
                for rt in np.arange(0.26, 0.52, 0.005):
                    d = np.hypot(vf[qq] - x, vu[qq] - rt); ang = np.degrees(np.arctan2(vu[qq] - rt, vf[qq] - x))
                    on = (np.abs(d - rt) < 0.014) & (ang < -25) & (ang > -155)
                    if len(np.unique(((ang[on] + 155) // 10).astype(int))) >= 12: r = float(rt)
                wheels.append(dict(f=fr, s=sd, x=x, y=r, r=r, z=z))
        rr = float(np.median([w['r'] for w in wheels])) if wheels else 0.36
        for w in wheels:
            cut = (np.hypot(fa - w['x'], up - w['y']) < rr * 1.01) & (np.sign(side) == w['s']) & (np.abs(side) > abs(w['z']) - 0.36)
            K[cut] = -1
        # the lamps: bright and nearly white across the nose, red across the tail
        # (v1.3.3: within each car's lamp bands, and a triangle counts if its middle or two of its corners are lamp-
        # coloured: before, the saloon's chrome grille lit as a headlamp and only patches of the lenses lit)
        lw = np.array([0.2126, 0.7152, 0.0722])
        isW = lambda c: (c @ lw > 0.55) & (c.max(-1) - c.min(-1) < 0.25)
        isR = lambda c: (c[..., 0] > 0.35) & (c[..., 1] < 0.6 * c[..., 0]) & (c[..., 2] < 0.6 * c[..., 0])   # (red, or amber)
        whiteT = isW(col_s) | (isW(col_v).sum(1) >= 2); redT = isR(col_s) | (isR(col_v).sum(1) >= 2)
        n0, n1, nz = cfg['nose']; t0, t1 = cfg['tail']
        nose = (fa > Lh * 0.8) & (up > n0) & (up < n1) & (np.abs(side) > nz) & whiteT
        rear = (fa < -Lh * 0.75) & (up > t0) & (up < t1) & redT
        K[(K == 0) & (nose | rear)] = 2
        P = Ps.reshape(-1, 3); N = Ns.reshape(-1, 3); UV = UVs.reshape(-1, 2); Kv = np.repeat(K, 3)
        np.savez_compressed(os.path.join(work, name + '.npz'), P=P.astype(np.float32), N=N.astype(np.float32), UV=UV.astype(np.float32), K=Kv, C=np.zeros((len(P), 3), np.float32))
        fx = [w['x'] for w in wheels if w['f'] > 0]; rx = [w['x'] for w in wheels if w['f'] < 0]
        geo = dict(wb=round(float(np.mean(fx) - np.mean(rx)), 3), r=round(rr, 3), track=round(float(np.mean([abs(w['z']) for w in wheels])) * 2 - 0.2, 3)) if fx and rx else None
        json.dump(dict(name=name, front=front, length=cfg['length'], textured=name + '_tex.png', wheels=geo), open(os.path.join(work, name + '.json'), 'w'))
        print(name, 'triangles', len(c), 'front', front, 'wheels', [(w['f'], w['s'], round(w['x'], 2), round(w['y'], 2), round(w['r'], 2)) for w in wheels],
              'cut', int((K == -1).sum()), 'lamps', int((K == 2).sum()), 'size', round(cfg['length'], 2), round(2 * halfW, 2), round(Hm, 2))


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    main(a[0], a[1])
