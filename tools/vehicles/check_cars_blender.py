"""(v1.3.6) Every baked car looked at in Blender (5.2): each car of a vehicle set (www/vehicles/<set>.json/.bin and
its textures) rebuilt as the game loads it and rendered from four sides, its glass (part 1, or a glass map's texels) cyan and its lamps
(part 2) yellow over the texture, so a window cut wrong, glass on the paint or a lamp in the wrong place shows.

  python -m bpy-or-blender tools/vehicles/check_cars_blender.py -- <out dir> [set ...]
  (CHECK_SPLIT=1 draws a glass map's texels magenta, apart from the glass triangles; v1.4.3: CHECK_PAINT=1 draws the
  paint triangles (part 3, the ones the game repaints) blue, so a patch of the original paint left as texture, or trim
  taken for paint, shows; CHECK_ROOT=<dir> reads the sets from another folder, e.g. a copy from before a rebake)

Writes <out>/<car>.png (a 2x2 sheet). Needs a Blender that can render (EGL, or a display).
"""
import json, math, os, sys
import bpy, mathutils
import numpy as np

ROOT = os.environ.get('CHECK_ROOT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'www', 'vehicles')
VIEWS = [(90, 10), (30, 22), (150, 22), (0, 70)]   # (side, front three-quarter, rear three-quarter, above)


def load_set(name):
    meta = json.load(open(os.path.join(ROOT, name + '.json'))); raw = open(os.path.join(ROOT, name + '.bin'), 'rb').read()
    L = meta['layout']; arr = lambda k, dt: np.frombuffer(raw, dt, L[k]['bytes'] // np.dtype(dt).itemsize, L[k]['offset'])
    idt = np.uint32 if L['index'].get('type') == 'u32' else np.uint16
    return meta, arr('position', np.float32).reshape(-1, 3), arr('uv', np.uint16).reshape(-1, 2), arr('part', np.uint8), arr('index', idt)


def car_mesh(c, P, UV, T, I, tex):
    v0, n = c['vStart'], c['vCount']; idx = I[c['iStart']:c['iStart'] + c['iCount']].astype(np.int64)
    idx = idx - v0 if idx.max() >= v0 + n or idx.min() >= v0 else idx   # (indices per car or per set)
    p = P[v0:v0 + n]; uv = UV[v0:v0 + n] / 65535.0; t = T[v0:v0 + n]
    me = bpy.data.meshes.new(c['name']); tris = idx.reshape(-1, 3)
    me.from_pydata([(x, -z, y) for x, y, z in p], [], [tuple(f) for f in tris])
    lu = me.uv_layers.new(); lu.data.foreach_set('uv', np.c_[uv[tris.reshape(-1), 0], 1 - uv[tris.reshape(-1), 1]].reshape(-1))
    mats = []
    for k, col in enumerate([None, (0, 0.9, 1, 1), (1, 0.85, 0, 1), (0.05, 0.2, 0.9, 1)]):
        m = bpy.data.materials.new(f'{c["name"]}{k}'); m.use_nodes = True
        bs = m.node_tree.nodes['Principled BSDF']
        if col: bs.inputs['Base Color'].default_value = col; m.diffuse_color = col
        else:
            tn = m.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = tex; m.node_tree.links.new(tn.outputs[0], bs.inputs['Base Color'])
        me.materials.append(m); mats.append(m)
    part = t[tris[:, 0]]
    paintK = 3 if os.environ.get('CHECK_PAINT') else 0
    me.polygons.foreach_set('material_index', np.where(part == 1, 1, np.where(part == 2, 2, np.where(part == 3, paintK, 0))).astype(np.int32))
    ob = bpy.data.objects.new(c['name'], me); bpy.context.scene.collection.objects.link(ob)
    return ob, p


def main(out, sets):
    os.makedirs(out, exist_ok=True)
    sets = sets or sorted(f[:-5] for f in os.listdir(ROOT) if f.endswith('.json'))
    for s in sets:
        meta, P, UV, T, I = load_set(s)
        for c in meta['cars']:
            bpy.ops.wm.read_factory_settings(use_empty=True)
            sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'
            sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'
            sc.render.resolution_x, sc.render.resolution_y = 800, 450
            tex = bpy.data.images.load(os.path.join(ROOT, c.get('tex') or s + '.jpg'))
            if c.get('glassMap'):   # (v1.3.6: the windows are the metal-rough map's red, cut texel by texel; the
                from PIL import Image   # workbench shows one image, so they go into it, cyan)
                im = Image.open(os.path.join(ROOT, c['tex'])).convert('RGB'); g = Image.open(os.path.join(ROOT, c['mrtex'])).getchannel(0).resize(im.size)
                a = np.asarray(im, np.float32); k = np.asarray(g, np.float32)[..., None] / 255
                f = os.path.join(out, '_glass.png'); Image.fromarray((a * (1 - k) + np.array([255, 0, 255] if os.environ.get('CHECK_SPLIT') else [0, 230, 255]) * k).astype(np.uint8)).save(f)
                tex = bpy.data.images.load(f)
            ob, p = car_mesh(c, P, UV, T, I, tex)
            lo, hi = p.min(0), p.max(0); ctr = mathutils.Vector(((lo[0] + hi[0]) / 2, -(lo[2] + hi[2]) / 2, (lo[1] + hi[1]) / 2))
            R = float(np.linalg.norm(hi - lo))
            cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
            shots = []
            for k, (az, el) in enumerate(VIEWS):
                a, e = math.radians(az), math.radians(el)
                d = mathutils.Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
                cam.location = ctr + d * R * 1.05; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
                f = os.path.join(out, f'_{c["name"]}_{k}.png'); sc.render.filepath = f; bpy.ops.render.render(write_still=True); shots.append(f)
            from PIL import Image
            ims = [Image.open(f).convert('RGB') for f in shots]; W = Image.new('RGB', (1600, 900))
            for k, im in enumerate(ims): W.paste(im, ((k % 2) * 800, (k // 2) * 450))
            W.save(os.path.join(out, c['name'] + '.png'))
            for f in shots: os.remove(f)
            print('checked', s, c['name'], 'glass tris', int((T[c['vStart']:c['vStart'] + c['vCount']] == 1).sum()), flush=True)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    main(a[0], a[1:])
