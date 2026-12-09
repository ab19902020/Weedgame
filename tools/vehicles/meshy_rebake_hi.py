"""(v1.7.7) Re-bake a Meshy set's maps from the full-detail Meshy models onto the game's bodies, in Blender 5.1 (bpy).

The game draws each Meshy car as a decimated copy of its 300,000-triangle model (meshycars_blender.py), sampling the
model's own texture through the decimated texture coordinates. Decimation coarsens the UV islands' borders, so the
triangles along them straddle the edge of their island and take in the next island's texels or the atlas's black
gaps. In the game that read as white and dark seam lines across the police Battenburg, white specks on the paint and
ragged edges round the panels. This script keeps the game's bodies and their texture coordinates exactly as they are
(the .bin is not touched). For each map (colour 2048, normal and metallic-roughness 1024) it bakes the full-detail
model, wearing the set's current maps through its own coordinates, onto the game body: every texel takes the colour
of the surface it lies on.
  - colour, and metallic-roughness with its window mask in red: emission bakes of the current maps (selected to active)
  - normal: a tangent-space normal bake of the full-detail surface with its normal map, against the game body's own
    vertex normals, so the bake keeps the detail decimation lost

The full-detail model is matched to the game's frame by the same rules as meshycars_blender.py (length, long axis,
ground), then by nearest-point alignment (translation; the nose either way, keeping the better fit).

  <python with bpy> tools/vehicles/meshy_rebake_hi.py -- <set> <dir of full-detail glbs named <car>.glb> [out dir]
"""
import json, math, os, sys, tempfile
import numpy as np
import bpy
from PIL import Image
from scipy.spatial import cKDTree

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SET, SRC_HI = argv[0], argv[1]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
D = os.path.join(ROOT, 'www', 'vehicles')
OUT = argv[2] if len(argv) > 2 else D
# (the maps the full-detail model wears: the set's maps as meshycars_blender.py left them, in the Meshy models' own
# texture space; REBAKE_MAPS names a copy of them, since a re-bake replaces them in D)
MAPS = os.environ.get('REBAKE_MAPS', D)
ONLY = os.environ.get('REBAKE_ONLY', '').split(',') if os.environ.get('REBAKE_ONLY') else None
J = json.load(open(os.path.join(D, SET + '.json'))); L = J['layout']
B = open(os.path.join(D, SET + '.bin'), 'rb').read()
u32 = L['index'].get('type') == 'u32'
P = np.frombuffer(B, np.float32, L['position']['bytes'] // 4, L['position']['offset']).reshape(-1, 3).astype(np.float64)
N = np.frombuffer(B, np.int8, L['normal']['bytes'], L['normal']['offset']).reshape(-1, 4)[:, :3].astype(np.float64) / 127
UV = np.frombuffer(B, np.uint16, L['uv']['bytes'] // 2, L['uv']['offset']).reshape(-1, 2) / 65535.0
I = np.frombuffer(B, np.uint32 if u32 else np.uint16, L['index']['bytes'] // (4 if u32 else 2), L['index']['offset'])
TMP = tempfile.mkdtemp()
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import meshycars_blender as MB   # (each model's length, as its first bake scaled it)
LENGTH = {c['name']: c['length'] for c in MB.CARS + MB.SERVICES}


def load_hi(path):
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


def low_body(car):
    vs, vc = car['vStart'], car['vCount']
    t = I[car['iStart']:car['iStart'] + car['iCount']].astype(np.int64).reshape(-1, 3)
    me = bpy.data.meshes.new('low')
    me.from_pydata(P[vs:vs + vc].tolist(), [], t.tolist())
    lay = me.uv_layers.new(name='uv')
    lv = np.zeros(len(me.loops), np.int64); me.loops.foreach_get('vertex_index', lv)
    u = UV[vs:vs + vc][lv]; lay.data.foreach_set('uv', np.c_[u[:, 0], 1 - u[:, 1]].reshape(-1))   # (the game reads v down)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.normals_split_custom_set_from_vertices([tuple(n) for n in N[vs:vs + vc]])
    me.update()
    ob = bpy.data.objects.new('low', me); bpy.context.scene.collection.objects.link(ob)
    return ob, P[vs:vs + vc]


def to_game(V, ax, fsign, s, mid, ground):
    ac = 1 - ax; rs = -fsign if ax == 0 else fsign
    return np.stack([(V[:, ax] - mid[ax]) * s * fsign, (V[:, 2] - ground) * s, (V[:, ac] - mid[ac]) * s * rs], -1), rs


def align(hi_ob, low_P, length):
    me = hi_ob.data; V = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
    lo, hi = V.min(0), V.max(0); ax = 0 if hi[0] - lo[0] >= hi[1] - lo[1] else 1
    s = length / (hi[ax] - lo[ax]); mid = (lo + hi) / 2
    # (measured from the game body to the full-detail one: the full model has inner detail the game body dropped)
    best = None
    for fsign in (1, -1):
        G, rs = to_game(V, ax, fsign, s, mid, lo[2]); tree = cKDTree(G); off = np.zeros(3)
        for _ in range(8):
            d, k = tree.query(low_P - off)
            m = d < np.percentile(d, 80)
            off -= (G[k[m]] - (low_P[m] - off)).mean(0)
        d, _ = tree.query(low_P - off)
        err = float(np.median(d))
        if best is None or err < best[0]: best = (err, fsign, G + off, rs, ax)
    err, fsign, G, rs, ax = best
    me.vertices.foreach_set('co', G.reshape(-1)); me.update()
    # (a mirroring frame turns every face inside out: turn them back)
    det = fsign * rs * (-1 if ax == 0 else 1)
    if det < 0:
        bpy.context.view_layer.objects.active = hi_ob
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.flip_normals(); bpy.ops.object.mode_set(mode='OBJECT')
    return err, fsign


def hi_material(hi_ob, img_path, kind):
    """the full-detail model's surface for one bake: the set's current map through its own coordinates"""
    img = bpy.data.images.load(img_path); img.colorspace_settings.name = 'Non-Color'
    mat = bpy.data.materials.new('hi_' + kind); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear()
    uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = hi_ob.data.uv_layers[0].name
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img; tx.interpolation = 'Linear'
    nt.links.new(uvn.outputs['UV'], tx.inputs['Vector'])
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    if kind == 'normal':
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.space = 'TANGENT'; nm.uv_map = uvn.uv_map
        nt.links.new(tx.outputs['Color'], nm.inputs['Color'])
        bs = nt.nodes.new('ShaderNodeBsdfDiffuse'); nt.links.new(nm.outputs['Normal'], bs.inputs['Normal'])
        nt.links.new(bs.outputs['BSDF'], out.inputs['Surface'])
    else:
        em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(tx.outputs['Color'], em.inputs['Color'])
        nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    hi_ob.data.materials.clear(); hi_ob.data.materials.append(mat)
    return img, mat


def bake(hi_ob, low_ob, src_path, size, kind, out_path):
    img, hmat = hi_material(hi_ob, src_path, kind)
    tgt = bpy.data.images.new('tgt', size, size, alpha=False, float_buffer=True); tgt.colorspace_settings.name = 'Non-Color'
    mat = bpy.data.materials.new('low'); mat.use_nodes = True; nt = mat.node_tree
    tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = tgt; nt.nodes.active = tn
    low_ob.data.materials.clear(); low_ob.data.materials.append(mat)
    bpy.ops.object.select_all(action='DESELECT'); hi_ob.select_set(True); low_ob.select_set(True)
    bpy.context.view_layer.objects.active = low_ob
    bk = bpy.context.scene.render.bake
    bk.use_selected_to_active = True; bk.cage_extrusion = 0.03; bk.max_ray_distance = 0.06
    bk.margin = 6 * size // 2048 + 2; bk.margin_type = 'EXTEND'
    if kind == 'normal':
        bk.normal_space = 'TANGENT'; bk.normal_r, bk.normal_g, bk.normal_b = 'POS_X', 'POS_Y', 'POS_Z'
        bpy.ops.object.bake(type='NORMAL', use_clear=True)
    else:
        bpy.ops.object.bake(type='EMIT', use_clear=True)
    px = np.array(tgt.pixels[:], np.float32).reshape(size, size, 4)[::-1, :, :3]
    Image.fromarray(np.clip(px * 255 + 0.5, 0, 255).astype(np.uint8)).save(out_path)
    for x in (img, tgt): bpy.data.images.remove(x)
    for m in (hmat, mat): bpy.data.materials.remove(m)


for car in J['cars']:
    name = car['name']
    if ONLY and name not in ONLY: continue
    hi_ob = load_hi(os.path.join(SRC_HI, name + '.glb'))
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1
    low_ob, lowP = low_body(car)
    err, fsign = align(hi_ob, lowP, LENGTH[name])
    print('%-12s full detail %d triangles, aligned to the game body: median gap %.1f mm (nose %+d)' % (name, len(hi_ob.data.polygons), err * 1000, fsign), flush=True)
    for key, size, kind, kw in (('tex', 2048, 'emit', dict(quality=88, optimize=True)),
                                ('mrtex', 1024, 'emit', dict(quality=92, subsampling=0, optimize=True)),
                                ('ntex', 1024, 'normal', dict(quality=92, subsampling=0, optimize=True))):
        png = os.path.join(TMP, name + '_' + key + '.png')
        bake(hi_ob, low_ob, os.path.join(MAPS, car[key]), size, kind, png)
        Image.open(png).convert('RGB').save(os.path.join(OUT, car[key]), **kw)
        print('   ', car[key], 'baked', flush=True)
