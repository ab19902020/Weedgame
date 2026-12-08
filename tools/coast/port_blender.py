# North Bay container port: the owner's Meshy AI models (source-assets/incoming/meshy-ai on the
# add-orange-mclaren-supercar branch) made fit for a phone. Each is turned to face +X with its base
# on the ground and scaled to real metres. The three shipping containers (half a million to two
# million triangles each, too broken up to decimate cleanly) become one clean low-poly ISO box
# with real corrugated sides, and each model's paint, rust and markings are baked onto it from the
# original. The ship and the harbour office are decimated, the ship with a normal map baked from
# its original. Colour maps are cut to 1024 px (the ship's 2048). Run with Blender 5.1+ (or the bpy module):
#   blender -b --python tools/coast/port_blender.py -- <meshy dir> <out dir>
# then tools/coast/build-port.sh packs the GLBs with gltfpack into www/assets/port/.
import bpy, sys, os, math
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SRC, OUT = args[0], args[1]
ONLY = os.environ.get('PORT_ONLY', '')
os.makedirs(OUT, exist_ok=True)

# name, source file, target triangles, turn (deg about up), size: ('box', L, W, H) stretches to exact
# metres; ('len', L) or ('height', H) scales uniformly; texture size
MODELS = [
    ('ship', 'Meshy_AI_Rainbow_Container_Ship_20260730_texture.glb', 14000, 0, ('len', 118.0), 2048, True),
    ('office', 'Meshy_AI_Harbor_Office_Hideout_20261115_texture.glb', 12000, 0, ('height', 2.9), 1024, False),
]
# a 20 ft ISO container: 6.06 x 2.44 x 2.59 m
CL, CW, CH = 6.06, 2.44, 2.59
CONTAINERS = [
    ('container_blue', 'Meshy_AI_ShipContainer_20260915_texture.glb', 90),
    ('container_yellow', 'Meshy_AI_Rustic_Yellow_Container_20260206_texture.glb', 0),
    ('container_red', 'Meshy_AI_Rusty_Red_Shipping_Container_20261127_texture.glb', 0),
]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def load(path):
    bpy.ops.import_scene.gltf(filepath=path)
    ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    # drop the importer's empties so the mesh stands alone, keeping its world transform
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    for e in [x for x in bpy.context.scene.objects if x.type != 'MESH']: bpy.data.objects.remove(e)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def bounds(o):
    pts = [o.matrix_world @ v.co for v in o.data.vertices]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi


def normalise(o, turn, size):
    """Turn to face +X, centre on the origin with the base at z=0, scale to metres."""
    o.data.transform(Matrix.Rotation(math.radians(turn), 4, 'Z'))
    lo, hi = bounds(o)
    c = (lo + hi) / 2
    o.data.transform(Matrix.Translation(Vector((-c.x, -c.y, -lo.z))))
    d = hi - lo
    if size[0] == 'box': s = (size[1] / d.x, size[2] / d.y, size[3] / d.z)
    elif size[0] == 'len': s = (size[1] / d.x,) * 3
    else: s = (size[1] / d.z,) * 3
    o.data.transform(Matrix.Diagonal((s[0], s[1], s[2], 1)))
    o.data.update()


def base_image(mat):
    for n in mat.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            l = n.inputs['Base Color'].links
            if l and l[0].from_node.type == 'TEX_IMAGE': return l[0].from_node.image
    for n in mat.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image: return n.image
    return None


def process(name, file, target, turn, size, texpx, bake_normals):
    reset()
    hi = load(os.path.join(SRC, file)); hi.name = 'hi'
    print('PORT', name, 'source tris', tris(hi), flush=True)
    normalise(hi, turn, size)
    # the low-poly copy: same UVs and materials, collapse decimation
    lo = hi.copy(); lo.data = hi.data.copy(); lo.name = name
    bpy.context.scene.collection.objects.link(lo)
    ratio = min(1.0, target / max(1, tris(hi)))
    if ratio < 1:
        m = lo.modifiers.new('dec', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = ratio; m.use_collapse_triangulate = True
        bpy.ops.object.select_all(action='DESELECT'); lo.select_set(True); bpy.context.view_layer.objects.active = lo
        bpy.ops.object.modifier_apply(modifier='dec')
    for p in lo.data.polygons: p.use_smooth = True
    print('PORT', name, 'low tris', tris(lo), flush=True)

    # one material: the colour map cut down, plus a normal map baked from the original
    src_mat = lo.data.materials[0]
    col = base_image(src_mat)
    col_small = None
    if col:
        col_small = col.copy(); col_small.name = name + '_col'
        if max(col_small.size) > texpx: col_small.scale(texpx, texpx)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = 0.62 if name != 'ship' else 0.5
    bsdf.inputs['Metallic'].default_value = 0.35 if name.startswith('container') else 0.15
    if col_small:
        tc = nt.nodes.new('ShaderNodeTexImage'); tc.image = col_small
        nt.links.new(tc.outputs['Color'], bsdf.inputs['Base Color'])
    lo.data.materials.clear(); lo.data.materials.append(mat)
    if bake_normals:
        nrm = bpy.data.images.new(name + '_nrm', texpx, texpx, alpha=False, float_buffer=False)
        nrm.colorspace_settings.name = 'Non-Color'
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = nrm
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(tn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
        nt.nodes.active = tn
        bake(lo, hi, 'NORMAL'); nrm.pack()
        print('PORT', name, 'baked normals', flush=True)
    bpy.data.objects.remove(hi)
    export(lo, name)


def bake(lo, hi, kind):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1
    sc.render.bake.use_selected_to_active = True
    lo_, hi_ = bounds(lo)
    ext = max(0.1, (hi_ - lo_).length * 0.004)
    sc.render.bake.cage_extrusion = ext; sc.render.bake.max_ray_distance = ext * 2.5
    sc.render.bake.margin = 6
    bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True)
    bpy.context.view_layer.objects.active = lo
    if kind == 'NORMAL': bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT')
    else:
        sc.render.bake.use_pass_direct = False; sc.render.bake.use_pass_indirect = False; sc.render.bake.use_pass_color = True
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'})


def export(lo, name, objs=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs or [lo]: o.select_set(True)
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_image_format='JPEG',
                              export_jpeg_quality=86, export_apply=True, export_yup=True, export_normals=True,
                              export_tangents=False, export_materials='EXPORT', export_animations=False)
    print('PORT', name, 'wrote', path, os.path.getsize(path), flush=True)


def container_mesh():
    """The low-poly box: corner posts, top and bottom rails, trapezoid-corrugated sides and front end,
    a door end with locking bars, roof and floor. About 900 triangles, uniquely unwrapped."""
    V, F = [], []
    def quad(a, b, c, d):
        i = len(V); V.extend([a, b, c, d]); F.append((i, i + 1, i + 2, i + 3))
    def box(x0, x1, y0, y1, z0, z1):
        p = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        for f in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)): quad(*[p[k] for k in f])
    L2, W2, P, R = CL / 2, CW / 2, 0.16, 0.15
    for sx in (-1, 1):
        for sy in (-1, 1):
            x0, x1 = sorted((sx * L2, sx * (L2 - P))); y0, y1 = sorted((sy * W2, sy * (W2 - P)))
            box(x0, x1, y0, y1, 0, CH)
    for sy in (-1, 1):   # side rails (bottom deeper than top)
        y0, y1 = sorted((sy * W2, sy * (W2 - 0.13)))
        box(-L2 + P, L2 - P, y0, y1, 0, 0.2); box(-L2 + P, L2 - P, y0, y1, CH - R, CH)
    for sx in (-1, 1):   # end rails
        x0, x1 = sorted((sx * L2, sx * (L2 - 0.13)))
        box(x0, x1, -W2 + P, W2 - P, 0, 0.24); box(x0, x1, -W2 + P, W2 - P, CH - 0.2, CH)
    def corrugate(u0, u1, depth=0.036):
        # trapezoid profile: outer flat, slope, inner flat, slope; returns (u, inset) breakpoints
        n = max(1, round((u1 - u0) / 0.278)); per = (u1 - u0) / n; pts = []
        for k in range(n):
            a = u0 + k * per
            pts += [(a, 0), (a + per * .27, 0), (a + per * .5, depth), (a + per * .77, depth)]
        pts.append((u1, 0)); return pts
    z0, z1 = 0.2, CH - R
    for sy in (-1, 1):   # long sides, ribs vertical
        prof = corrugate(-L2 + P, L2 - P)
        for (ua, ia), (ub, ib) in zip(prof, prof[1:]):
            ya, yb = sy * (W2 - 0.03 - ia), sy * (W2 - 0.03 - ib)
            if sy > 0: quad((ua, ya, z0), (ub, yb, z0), (ub, yb, z1), (ua, ya, z1))
            else: quad((ub, yb, z0), (ua, ya, z0), (ua, ya, z1), (ub, yb, z1))
    prof = corrugate(-W2 + P, W2 - P, 0.03)   # front end (-X), ribs vertical
    for (ua, ia), (ub, ib) in zip(prof, prof[1:]):
        xa, xb = -(L2 - 0.03 - ia), -(L2 - 0.03 - ib)
        quad((xb, ub, 0.24), (xa, ua, 0.24), (xa, ua, CH - 0.2), (xb, ub, CH - 0.2))
    xd = L2 - 0.05   # door end (+X): two leaves and four locking bars
    quad((xd, -W2 + P, 0.24), (xd, W2 - P, 0.24), (xd, W2 - P, CH - 0.2), (xd, -W2 + P, CH - 0.2))
    for yb in (-0.78, -0.42, 0.42, 0.78):
        box(xd, xd + 0.035, yb - 0.022, yb + 0.022, 0.3, CH - 0.26)
    quad((-L2 + P, -W2 + P, CH - 0.035), (L2 - P, -W2 + P, CH - 0.035), (L2 - P, W2 - P, CH - 0.035), (-L2 + P, W2 - P, CH - 0.035))
    quad((-L2, -W2, 0.02), (-L2, W2, 0.02), (L2, W2, 0.02), (L2, -W2, 0.02))
    me = bpy.data.meshes.new('container'); me.from_pydata(V, [], F); me.update()
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('container', me); bpy.context.scene.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0.006, area_weight=0.0)
    bpy.ops.object.mode_set(mode='OBJECT')
    for p in me.polygons: p.use_smooth = False
    return o


def containers():
    reset()
    lows = []
    for name, file, turn in CONTAINERS:
        before = set(bpy.context.scene.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, file))
        new = [o for o in bpy.context.scene.objects if o not in before]
        ms = [o for o in new if o.type == 'MESH']
        bpy.ops.object.select_all(action='DESELECT')
        for o in ms: o.select_set(True)
        bpy.context.view_layer.objects.active = ms[0]
        if len(ms) > 1: bpy.ops.object.join()
        hi = bpy.context.view_layer.objects.active
        mw = hi.matrix_world.copy(); hi.parent = None; hi.matrix_world = mw
        for e in [x for x in new if x.type != 'MESH']: bpy.data.objects.remove(e)
        bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        normalise(hi, turn, ('box', CL, CW, CH))
        lo = container_mesh(); lo.name = name; lo.data.name = name
        img = bpy.data.images.new(name + '_col', 1024, 1024, alpha=False)
        mat = bpy.data.materials.new(name); mat.use_nodes = True; nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
        bsdf.inputs['Roughness'].default_value = 0.58; bsdf.inputs['Metallic'].default_value = 0.3
        tc = nt.nodes.new('ShaderNodeTexImage'); tc.image = img; nt.links.new(tc.outputs['Color'], bsdf.inputs['Base Color']); nt.nodes.active = tc
        lo.data.materials.append(mat)
        bake(lo, hi, 'DIFFUSE'); img.pack()
        bpy.data.objects.remove(hi)
        print('PORT', name, 'tris', tris(lo), 'baked colour', flush=True)
        lows.append(lo)
    export(None, 'containers', lows)


if not ONLY or 'containers' in ONLY.split(','): containers()
for m in MODELS:
    if ONLY and m[0] not in ONLY.split(','): continue
    process(*m)
