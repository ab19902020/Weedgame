"""(v1.3.4) The car dealerships' buildings, modelled in Blender (5.1) and exported as glTF for dealers.js:
  www/props/dealers/prestige.glb   a glass showroom under a floating anthracite roof: frameless glazing, a brushed steel
                                   entrance portal, porcelain floor, walnut feature wall, three turntables under halo
                                   lights, a curved reception desk and a lounge; a totem sign, flagpoles, lighting
                                   columns and clipped box hedges in steel planters on the forecourt
  www/props/dealers/motors.glb     an approved-used showroom (aluminium curtain wall, white cassette cladding, a blue
                                   entrance canopy, sales desks) with its preparation workshop (profiled steel, one
                                   shutter up on a two-post lift, one down); a pylon sign, floodlight columns and feather
                                   flags
  www/props/dealers/lot.glb        the back-street lot's bits: a grubby portakabin office on blocks with its sign up on
                                   scaffold tubes, a hand-painted board, a floodlight pole, tyre stacks, drums and junk
                                   (dealers.js lays its fence and bunting along the ground itself)

  python tools/dealers/build_dealers.py -- <texture dir> [out dir]     (Blender's Python: bpy 5.1)

Coordinates are the lot's own frame as dealers.js uses it: x along the road, y up, z away from the road (+z is the
back of the lot), metres, the origin at the middle of the lot; y = 0 is the showroom's floor (the lot's ground for the
back-street lot). Objects named fc_* stand on the forecourt: dealers.js sets each one's height to the forecourt's under
its origin (the forecourt follows the land; the showroom's floor is level). Objects named sign_* and flag* get each
dealer's own name and colours (canvas textures, dealers.js). Everything else is one mesh per material.
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
TEX = os.path.abspath(argv[0])
OUT = os.path.abspath(argv[1]) if len(argv) > 1 else os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'www', 'props', 'dealers'))
os.makedirs(OUT, exist_ok=True)


def lin(c):
    """sRGB hex -> linear rgb"""
    out = []
    for k in (16, 8, 0):
        v = ((c >> k) & 255) / 255
        out.append(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
    return out


# ------------------------------------------------------------------ materials
# name: colour, roughness, metalness, base texture, normal map, metallic-roughness map, emission, alpha, metres a repeat
MAT = {
    'granite': dict(c=0x2b2c2f, r=0.32),
    'porcelain': dict(c=0xffffff, tex='floor_porcelain.png', mr='floor_porcelain_mr.png', rep=4.8),
    'floorgrey': dict(c=0xffffff, tex='floor_grey.png', mr='floor_grey_mr.png', rep=2.4),
    'epoxy': dict(c=0x7c8086, r=0.35),
    'steeldark': dict(c=0x24272b, r=0.38, m=0.6),
    'alu': dict(c=0xb9bdc2, r=0.32, m=0.85),
    'brushed': dict(c=0xffffff, tex='brushed.png', mr='brushed_mr.png', rep=1.0, m=1.0, r=1.0),
    'glass': dict(c=0x16202a, r=0.04, m=0.2, a=0.32),
    'anthracite': dict(c=0xffffff, tex='panel_anthracite.png', n='panel_n.png', mr='panel_anthracite_mr.png', rep=3.0, m=1.0, r=1.0),
    'whitepanel': dict(c=0xffffff, tex='panel_white.png', n='panel_n.png', mr='panel_white_mr.png', rep=3.0, m=1.0, r=1.0),
    'profiled': dict(c=0xffffff, tex='profiled.png', n='profiled_n.png', rep=2.0, r=0.45, m=0.45),
    'shutter': dict(c=0xffffff, tex='profiled.png', n='profiled_n.png', rep=1.2, r=0.5, m=0.4, rot=True),
    'corrugated': dict(c=0xffffff, tex='corrugated.png', n='corrugated_n.png', rep=(1.2, 2.6), r=0.55, m=0.25),
    'plaster': dict(c=0xefeeea, r=0.9),
    'ceiling': dict(c=0xf3f3f1, r=0.92),
    'soffit': dict(c=0xe9e9e6, r=0.7),
    'walnut': dict(c=0xffffff, tex='walnut.png', rep=1.2, r=0.55),
    'woodtop': dict(c=0x5c3b24, r=0.38),
    'gloss': dict(c=0xf3f3f1, r=0.12),
    'fabric': dict(c=0xffffff, tex='fabric.png', rep=0.5, r=0.95),
    'rug': dict(c=0x6d7074, r=1.0),
    'planter': dict(c=0x2a2c30, r=0.5, m=0.3),
    'foliage': dict(c=0x2f5a26, r=0.85),
    'hedge': dict(c=0xffffff, tex='hedge.png', n='hedge_n.png', rep=1.0, r=0.9),
    'turntable': dict(c=0x17191c, r=0.16),
    'roof': dict(c=0xffffff, tex='roof.png', rep=4.0, r=0.8),
    'concrete': dict(c=0xffffff, tex='concrete.png', rep=2.0, r=0.92),
    'wallgrey': dict(c=0x9b9ea1, r=0.85),
    'rubber': dict(c=0x151515, r=0.85),
    'palette': dict(c=0xffffff, tex='palette.png', r=0.6, pal=True),
    'screen': dict(c=0x05070a, r=0.1, e=0x2d4f7a, es=0.8),
    'lightwarm': dict(c=0xfff4e0, r=0.5, e=0xfff1d6, es=6.0),
    'lightcool': dict(c=0xf4f8ff, r=0.5, e=0xeef4ff, es=6.0),
    'sign': dict(c=0xffffff, r=0.4),
    'flag': dict(c=0xffffff, r=0.8),
    'wire': dict(c=0x8a8f94, r=0.4, m=0.8),
    'brandblue': dict(c=0x1f5fbf, r=0.38, m=0.1),
}
_mats = {}


def material(name):
    if name in _mats: return _mats[name]
    d = MAT[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(d.get('c', 0xffffff)), 1)
    b.inputs['Roughness'].default_value = d.get('r', 0.5)
    b.inputs['Metallic'].default_value = d.get('m', 0.0)

    def img(file, colour):
        n = nt.nodes.new('ShaderNodeTexImage')
        n.image = bpy.data.images.load(os.path.join(TEX, file), check_existing=True)
        n.image.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'
        return n
    if 'tex' in d:
        t = img(d['tex'], True); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if d.get('a') is not None or d['tex'] == 'chainlink.png': nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
    if 'n' in d:
        t = img(d['n'], False); nm = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(t.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    if 'mr' in d:
        t = img(d['mr'], False); sp = nt.nodes.new('ShaderNodeSeparateColor')
        nt.links.new(t.outputs['Color'], sp.inputs['Color'])
        nt.links.new(sp.outputs['Green'], b.inputs['Roughness']); nt.links.new(sp.outputs['Blue'], b.inputs['Metallic'])
    if 'e' in d:
        b.inputs['Emission Color'].default_value = (*lin(d['e']), 1); b.inputs['Emission Strength'].default_value = d.get('es', 1.0)
    if d.get('a') is not None:
        b.inputs['Alpha'].default_value = d['a']
        try: m.surface_render_method = 'BLENDED'
        except Exception: m.blend_method = 'BLEND'
    _mats[name] = m
    return m


MAT['chainlink'] = dict(c=0xffffff, tex='chainlink.png', rep=1.0, r=0.4, m=0.7)
# palette swatches (textures.py PAL): name -> index
SW = dict(red=0, yellow=1, blue=2, green=3, white=4, orange=5, black=6, grey=7, navy=8, maroon=9, brown=10, beige=11,
          dkgreen=12, cream=13, charcoal=14, silver=15, gold=16, jet=17, chrome=18, steel=19, walnut=20, offwhite=21,
          royal=22, brightred=23)


# ------------------------------------------------------------------ geometry in the lot's frame
def B(x, y, z):
    """the lot's frame (x along the road, y up, z away from it) -> Blender's (z up); glTF export turns it back"""
    return Vector((x, -z, y))


class Part:
    """the faces of one mesh (one material), gathered as they're made; uv per corner"""
    def __init__(self, mat):
        self.mat = mat; self.bm = bmesh.new(); self.uv = self.bm.loops.layers.uv.verify()


class Model:
    def __init__(self, name):
        self.name = name; self.parts = {}

    def part(self, mat, obj=None):
        k = obj or mat
        if k not in self.parts: self.parts[k] = Part(mat)
        p = self.parts[k]
        assert p.mat == mat or obj, (k, p.mat, mat)
        return p

    # every primitive is made in its own bmesh (the lot's frame already mapped to Blender's), given its texture
    # coordinates there, then copied into its part
    def add(self, t, mat, obj=None, swatch=None, uvs=None, smooth=None):
        d = MAT[mat]; uvl = t.loops.layers.uv.verify()
        if uvs is not None:
            pass   # (made with its own uv already)
        elif swatch is not None or d.get('pal'):
            i = SW[swatch] if isinstance(swatch, str) else (swatch or 0)
            u, v = ((i % 8) + 0.5) / 8, 1 - ((i // 8) + 0.5) / 8
            for f in t.faces:
                for l in f.loops: l[uvl].uv = (u, v)
        else:
            rep = d.get('rep', 1.0); ru, rv = (rep, rep) if not isinstance(rep, tuple) else rep
            rot = d.get('rot', False)
            for f in t.faces:
                n = f.normal; ax = max(range(3), key=lambda k: abs(n[k]))
                for l in f.loops:
                    c = l.vert.co
                    if ax == 2: u, v = c.x, c.y          # floors and roofs
                    elif ax == 0: u, v = -c.y * (1 if n.x > 0 else -1), c.z     # walls facing +-x (v up)
                    else: u, v = c.x * (1 if n.y < 0 else -1), c.z            # walls facing +-z (v up)
                    if rot: u, v = v, u
                    l[uvl].uv = (u / ru, v / rv)
        p = self.part(mat, obj)
        vm = {}
        for v in t.verts: vm[v] = p.bm.verts.new(v.co)
        for f in t.faces:
            try:
                nf = p.bm.faces.new([vm[v] for v in f.verts])
            except ValueError:
                continue
            nf.smooth = f.smooth if smooth is None else smooth
            for a, b in zip(f.loops, nf.loops): b[p.uv].uv = a[uvl].uv
        t.free()

    # -------------------------------------------------------------- primitives (lot frame)
    def box(self, mat, x0, x1, y0, y1, z0, z1, bevel=0.0, seg=2, obj=None, swatch=None, skip=()):
        t = bmesh.new()
        bmesh.ops.create_cube(t, size=1.0)
        lo, hi = B(min(x0, x1), min(y0, y1), max(z0, z1)), B(max(x0, x1), max(y0, y1), min(z0, z1))
        for v in t.verts:
            v.co = Vector((lo.x + (v.co.x + 0.5) * (hi.x - lo.x), lo.y + (v.co.y + 0.5) * (hi.y - lo.y), lo.z + (v.co.z + 0.5) * (hi.z - lo.z)))
        if skip:
            # faces left out (hidden against something): 'top', 'bottom', 'front' (-z), 'back' (+z), 'left' (-x), 'right' (+x)
            dirs = {'top': Vector((0, 0, 1)), 'bottom': Vector((0, 0, -1)), 'front': Vector((0, 1, 0)), 'back': Vector((0, -1, 0)), 'left': Vector((-1, 0, 0)), 'right': Vector((1, 0, 0))}
            t.normal_update()
            kill = [f for f in t.faces if any(f.normal.dot(dirs[s]) > 0.9 for s in skip)]
            bmesh.ops.delete(t, geom=kill, context='FACES_ONLY')
        if bevel > 0 and not skip:
            bmesh.ops.bevel(t, geom=list(t.edges), offset=bevel, segments=seg, affect='EDGES', profile=0.5)
        t.normal_update()
        self.add(t, mat, obj, swatch)

    def cyl(self, mat, cx, cz, y0, y1, r, n=20, r1=None, obj=None, swatch=None, cap=True, smooth=True):
        t = bmesh.new()
        bmesh.ops.create_cone(t, cap_ends=cap, cap_tris=False, segments=n, radius1=r, radius2=r if r1 is None else r1, depth=abs(y1 - y0))
        c = B(cx, (y0 + y1) / 2, cz)
        for v in t.verts: v.co = v.co + c
        for f in t.faces: f.smooth = smooth and len(f.verts) == 4
        t.normal_update()
        self.add(t, mat, obj, swatch)

    def rod(self, mat, p0, p1, r, n=10, obj=None, swatch=None, cap=True):
        """a cylinder from point p0 to p1 (lot frame)"""
        a, b = B(*p0), B(*p1); d = b - a; L = d.length
        if L < 1e-6: return
        t = bmesh.new()
        bmesh.ops.create_cone(t, cap_ends=cap, cap_tris=False, segments=n, radius1=r, radius2=r, depth=L)
        q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        M = Matrix.Translation((a + b) / 2) @ q.to_matrix().to_4x4()
        for v in t.verts: v.co = M @ v.co
        for f in t.faces: f.smooth = len(f.verts) == 4
        t.normal_update()
        self.add(t, mat, obj, swatch)

    def sphere(self, mat, c, r, n=12, obj=None, swatch=None, sy=1.0):
        t = bmesh.new()
        bmesh.ops.create_uvsphere(t, u_segments=n, v_segments=max(4, n // 2), radius=r)
        cc = B(*c)
        for v in t.verts: v.co = Vector((v.co.x, v.co.y, v.co.z * sy)) + cc
        for f in t.faces: f.smooth = True
        t.normal_update()
        self.add(t, mat, obj, swatch)

    def torus(self, mat, c, R, r, n1=40, n2=10, axis='y', obj=None, swatch=None):
        """a ring: axis 'y' lies flat, 'x' stands facing along x (a tyre rolling along z), 'z' faces along z"""
        t = bmesh.new(); rows = []
        for i in range(n1):
            a = 2 * math.pi * i / n1; row = []
            for j in range(n2):
                b = 2 * math.pi * j / n2; rr = R + r * math.cos(b); h = r * math.sin(b)
                if axis == 'y': p = (c[0] + rr * math.cos(a), c[1] + h, c[2] + rr * math.sin(a))
                elif axis == 'x': p = (c[0] + h, c[1] + rr * math.sin(a), c[2] + rr * math.cos(a))
                else: p = (c[0] + rr * math.cos(a), c[1] + rr * math.sin(a), c[2] + h)
                row.append(t.verts.new(B(*p)))
            rows.append(row)
        for i in range(n1):
            for j in range(n2):
                f = t.faces.new([rows[i][j], rows[(i + 1) % n1][j], rows[(i + 1) % n1][(j + 1) % n2], rows[i][(j + 1) % n2]]); f.smooth = True
        bmesh.ops.recalc_face_normals(t, faces=t.faces)
        t.normal_update()
        self.add(t, mat, obj, swatch)

    def arc(self, mat, cx, cz, r0, r1, a0, a1, y0, y1, n=24, obj=None, swatch=None):
        """a curved solid: the ring between radii r0 and r1, from angle a0 to a1 (degrees, from +x towards +z)"""
        t = bmesh.new(); ring = []
        for i in range(n + 1):
            a = math.radians(a0 + (a1 - a0) * i / n); ca, sa = math.cos(a), math.sin(a)
            ring.append([t.verts.new(B(cx + r * ca, y, cz + r * sa)) for (r, y) in ((r0, y0), (r1, y0), (r1, y1), (r0, y1))])
        for i in range(n):
            a, b = ring[i], ring[i + 1]
            for k in range(4):
                f = t.faces.new([a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]]); f.smooth = k in (1, 3)
        t.faces.new(ring[0][::-1]); t.faces.new(ring[-1])
        bmesh.ops.recalc_face_normals(t, faces=t.faces)
        t.normal_update()
        self.add(t, mat, obj, swatch)

    def quad(self, mat, pts, uv=((0, 0), (1, 0), (1, 1), (0, 1)), obj=None):
        """one face through four points (lot frame), with its own texture coordinates"""
        t = bmesh.new(); uvl = t.loops.layers.uv.verify()
        vs = [t.verts.new(B(*p)) for p in pts]
        f = t.faces.new(vs)
        for l, w in zip(f.loops, uv): l[uvl].uv = w
        t.normal_update()
        self.add(t, mat, obj, uvs=True)

    def sign(self, obj, cx, cz, nx, nz, w, y0, y1):
        """a sign's face looking out along (nx, nz), w wide, from y0 to y1: its texture reads the right way round to
        whoever looks at it (their right is the face's -x in its texture)"""
        dx, dz = -nx, -nz; rx, rz = -dz, dx          # the viewer looks along d; their right is d x up
        bl = (cx - rx * w / 2, y0, cz - rz * w / 2); br = (cx + rx * w / 2, y0, cz + rz * w / 2)
        self.quad('sign', [bl, br, (br[0], y1, br[2]), (bl[0], y1, bl[2])], obj=obj)

    def grid(self, mat, fn, nu, nv, obj=None):
        """a sheet: fn(u, v) -> point (lot frame) for u, v in 0..1, its texture 0..1 across it (flags)"""
        t = bmesh.new(); uvl = t.loops.layers.uv.verify()
        V = [[t.verts.new(B(*fn(i / nu, j / nv))) for i in range(nu + 1)] for j in range(nv + 1)]
        for j in range(nv):
            for i in range(nu):
                f = t.faces.new([V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]]); f.smooth = True
                for l, (a, b) in zip(f.loops, [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]): l[uvl].uv = (a / nu, b / nv)
        t.normal_update()
        self.add(t, mat, obj, uvs=True)

    # -------------------------------------------------------------- out
    def export(self, path):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        _mats.clear()
        for k, p in self.parts.items():
            bm = p.bm
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
            bm.normal_update()
            # sharp edges split (anything over 35 degrees), the rest shaded smooth: boxes stay crisp, rounds go round
            sharp = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > math.radians(35)]
            sharp += [e for e in bm.edges if not e.is_manifold]
            for f in bm.faces:
                if not f.smooth:
                    sharp += list(f.edges)
            bmesh.ops.split_edges(bm, edges=list(set(sharp)))
            for f in bm.faces: f.smooth = True
            me = bpy.data.meshes.new(k); bm.to_mesh(me); bm.free()
            me.materials.append(material(p.mat))
            ob = bpy.data.objects.new(k, me); bpy.context.scene.collection.objects.link(ob)
        # group the fc_ pieces under one object each (fc_<name>/<part>): its origin in the middle of it, at y = 0
        groups = {}
        for ob in list(bpy.context.scene.collection.objects):
            if '/' in ob.name: groups.setdefault(ob.name.split('/')[0], []).append(ob)
        for g, obs in groups.items():
            lo = Vector((1e9, 1e9, 1e9)); hi = -lo
            for o in obs:
                for v in o.data.vertices: lo = Vector(map(min, lo, v.co)); hi = Vector(map(max, hi, v.co))
            base = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, 0.0))   # (y = 0: where it meets the forecourt)
            e = bpy.data.objects.new(g, None); bpy.context.scene.collection.objects.link(e); e.location = base
            for o in obs:
                o.data.transform(Matrix.Translation(-base)); o.parent = e; o.name = g + '_' + o.data.name.split('/')[1]
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=86,
                                  export_yup=True, export_apply=False, export_animations=False, export_cameras=False,
                                  export_lights=False, export_extras=False, export_materials='EXPORT')
        nt = sum(len(o.data.polygons) for o in bpy.context.scene.collection.objects if o.type == 'MESH')
        print('%s: %d meshes, %d faces -> %s (%d KB)' % (self.name, sum(1 for o in bpy.context.scene.collection.objects if o.type == 'MESH'), nt, path, os.path.getsize(path) // 1024))


# ------------------------------------------------------------------ shared pieces
def lamp_column(M, name, x, z, h, arm_dir, heads=1):
    """a slim lighting column with a flat LED head on a short arm (arm_dir: +-1 along x)"""
    o = lambda m: name + '/' + m
    M.cyl('steeldark', x, z, 0, 0.5, 0.16, 16, obj=o('steeldark'))          # (the base shroud)
    M.cyl('steeldark', x, z, 0.5, h, 0.075, 14, r1=0.055, obj=o('steeldark'))
    for k in range(heads):
        dz = (k - (heads - 1) / 2) * 0.5
        M.box('steeldark', x, x + arm_dir * 0.9, h - 0.08, h, z + dz - 0.04, z + dz + 0.04, obj=o('steeldark'))
        hx = x + arm_dir * 1.1
        M.box('steeldark', hx - 0.32, hx + 0.32, h - 0.12, h + 0.02, z + dz - 0.16, z + dz + 0.16, bevel=0.02, obj=o('steeldark'))
        M.box('lightcool', hx - 0.27, hx + 0.27, h - 0.13, h - 0.12, z + dz - 0.12, z + dz + 0.12, obj=o('lightcool'))


def planter_run(M, name, x, z0, z1, w=0.8):
    o = lambda m: name + '/' + m
    M.box('steeldark', x - w / 2, x + w / 2, -0.25, 0.6, z0, z1, bevel=0.01, obj=o('steeldark'))
    M.box('hedge', x - w / 2 + 0.06, x + w / 2 - 0.06, 0.6, 1.25, z0 + 0.06, z1 - 0.06, bevel=0.08, seg=3, obj=o('hedge'))


def potted_plant(M, x, z, h=1.9, s=1.0):
    M.cyl('planter', x, z, 0, 0.62 * s, 0.3 * s, 18, r1=0.26 * s)
    M.cyl('rubber', x, z, 0.55 * s, 0.6 * s, 0.25 * s, 14)
    for k in range(7):
        a = k * 2.4; r = 0.18 * s
        M.sphere('foliage', (x + math.cos(a) * r, 0.62 * s + (h - 0.62 * s) * (0.35 + 0.1 * (k % 3)), z + math.sin(a) * r), 0.36 * s, 10, sy=1.5)
    M.sphere('foliage', (x, h * 0.92, z), 0.3 * s, 10, sy=1.4)


def chair(M, x, z, face, mat='fabric'):
    """a simple upholstered office / visitor chair facing angle face (radians, in the x-z plane)"""
    ca, sa = math.cos(face), math.sin(face)
    M.cyl('steeldark', x, z, 0.0, 0.03, 0.28, 10)
    M.cyl('alu', x, z, 0.03, 0.42, 0.025, 8)
    M.cyl(mat, x, z, 0.42, 0.5, 0.25, 14)
    bx, bz = x - ca * 0.24, z - sa * 0.24
    M.rod(mat, (bx, 0.5, bz), (bx, 0.92, bz), 0.2, 12)


# ------------------------------------------------------------------ PRESTIGE
def prestige():
    M = Model('prestige')
    X0, X1, Z0, Z1, H = -16.6, 16.6, 3.4, 15.6, 6.0
    # the plinth (granite, into the ground) and the porcelain floor on it
    M.box('granite', X0 - 0.35, X1 + 0.35, -1.8, -0.02, Z0 - 0.35, Z1 + 0.35, skip=('bottom',))
    M.box('porcelain', X0 - 0.35, X1 + 0.35, -0.02, 0.0, Z0 - 0.35, Z1 + 0.35, skip=('bottom',))
    # columns: slim anthracite steel at the corners and between the big panes
    for x in (X0 + 0.11, -11.0, -5.5, 5.5, 11.0, X1 - 0.11):
        M.box('steeldark', x - 0.11, x + 0.11, 0, H, Z0 - 0.02, Z0 + 0.2)
    for z in (9.5, Z1 - 0.11):
        M.box('steeldark', X0, X0 + 0.22, 0, H, z - 0.11, z + 0.11)
    # frameless glazing: the front (round the entrance portal) and the left side, 2.4 m panes with black joints
    gz = Z0 + 0.04
    M.quad('glass', [(X0 + 0.22, 0.0, gz), (-2.25, 0.0, gz), (-2.25, H, gz), (X0 + 0.22, H, gz)], obj='glass')
    M.quad('glass', [(2.25, 0.0, gz), (X1 - 0.22, 0.0, gz), (X1 - 0.22, H, gz), (2.25, H, gz)], obj='glass')
    M.quad('glass', [(-2.25, 4.25, gz), (2.25, 4.25, gz), (2.25, H, gz), (-2.25, H, gz)], obj='glass')
    M.quad('glass', [(X0 + 0.02, 0.0, Z1 - 0.2), (X0 + 0.02, 0.0, Z0 + 0.2), (X0 + 0.02, H, Z0 + 0.2), (X0 + 0.02, H, Z1 - 0.2)], obj='glass')
    x = X0 + 0.22
    while x < X1 - 0.3:
        if not (-2.4 < x < 2.4) and min(abs(x - c) for c in (-11.0, -5.5, 5.5, 11.0)) > 0.4:
            M.box('steeldark', x - 0.008, x + 0.008, 0, H, gz - 0.012, gz + 0.012)
        x += 2.4
    for z in (5.8, 8.2, 10.8, 13.2):
        M.box('steeldark', X0 - 0.01, X0 + 0.03, 0, H, z - 0.008, z + 0.008)
    # the entrance: a deep brushed steel portal round a pair of sliding glass doors
    M.box('brushed', -2.3, -1.75, 0.0, 4.25, Z0 - 0.75, Z0 + 0.3, bevel=0.015)
    M.box('brushed', 1.75, 2.3, 0.0, 4.25, Z0 - 0.75, Z0 + 0.3, bevel=0.015)
    M.box('brushed', -2.3, 2.3, 3.7, 4.25, Z0 - 0.75, Z0 + 0.3, bevel=0.015)
    M.box('lightwarm', -1.6, 1.6, 3.68, 3.7, Z0 - 0.6, Z0 - 0.45)                 # (a light strip in the portal's head)
    for sx in (-1, 1):
        M.quad('glass', [(sx * 0.02, 0.02, gz - 0.03), (sx * 1.72, 0.02, gz - 0.03), (sx * 1.72, 3.66, gz - 0.03), (sx * 0.02, 3.66, gz - 0.03)], obj='glass')
        M.box('brushed', sx * 0.02 if sx > 0 else -0.06, 0.06 if sx > 0 else -0.02, 0.02, 3.66, gz - 0.06, gz)   # (the meeting stiles)
        M.box('brushed', min(sx * 0.4, sx * 0.43), max(sx * 0.4, sx * 0.43), 0.9, 1.9, gz - 0.12, gz - 0.07)   # (pull handles)
    M.box('brushed', -1.75, 1.75, 0.0, 0.05, gz - 0.06, gz + 0.02)
    # the solid right-hand wall and the back wall: anthracite cassettes outside, plaster and walnut slats inside
    M.box('anthracite', X1 - 0.22, X1 + 0.05, 0, H, Z0, Z1 + 0.05)
    M.box('anthracite', X0, X1 + 0.05, 0, H, Z1 - 0.22, Z1 + 0.05)
    M.box('plaster', X1 - 0.26, X1 - 0.22, 0, H - 0.1, Z0 + 0.2, Z1 - 0.22, skip=('right',))
    M.box('walnut', -10.5, 10.5, 0, H - 0.1, Z1 - 0.3, Z1 - 0.22, skip=('back',))
    M.box('plaster', X0 + 0.22, -10.5, 0, H - 0.1, Z1 - 0.26, Z1 - 0.22, skip=('back',))
    M.box('plaster', 10.5, X1 - 0.26, 0, H - 0.1, Z1 - 0.26, Z1 - 0.22, skip=('back',))
    M.box('screen', -2.6, 2.6, 1.7, 4.6, Z1 - 0.36, Z1 - 0.3)                    # (a big screen on the feature wall)
    M.box('steeldark', -2.66, 2.66, 1.64, 4.66, Z1 - 0.34, Z1 - 0.3)
    M.sign('sign_wall', 0.0, Z1 - 0.31, 0, -1, 8.4, 4.85, 5.55)
    M.box('lightwarm', -10.4, 10.4, 5.82, 5.86, Z1 - 0.42, Z1 - 0.36)           # (the wall-washer over the slats)
    # the floating roof: a deep anthracite band all round (a parapet over the membrane), out over the forecourt in front
    R0, R1, RZ0, RZ1, RT = X0 - 0.8, X1 + 0.8, 1.2, Z1 + 0.6, 7.6
    M.box('anthracite', R0, R1, H, RT, RZ0, RZ0 + 0.3)
    M.box('anthracite', R0, R1, H, RT, RZ1 - 0.3, RZ1)
    M.box('anthracite', R0, R0 + 0.3, H, RT, RZ0 + 0.3, RZ1 - 0.3)
    M.box('anthracite', R1 - 0.3, R1, H, RT, RZ0 + 0.3, RZ1 - 0.3)
    M.box('alu', R0 - 0.02, R1 + 0.02, RT, RT + 0.05, RZ0 - 0.02, RZ0 + 0.32)     # (coping)
    M.box('alu', R0 - 0.02, R1 + 0.02, RT, RT + 0.05, RZ1 - 0.32, RZ1 + 0.02)
    M.box('alu', R0 - 0.02, R0 + 0.32, RT, RT + 0.05, RZ0 + 0.32, RZ1 - 0.32)
    M.box('alu', R1 - 0.32, R1 + 0.02, RT, RT + 0.05, RZ0 + 0.32, RZ1 - 0.32)
    M.box('roof', R0 + 0.3, R1 - 0.3, H + 0.1, 7.25, RZ0 + 0.3, RZ1 - 0.3, skip=('bottom',))
    # its underside: a white soffit with downlights out front, the ceiling inside with LED lines and three halo pendants
    M.box('soffit', R0 + 0.3, R1 - 0.3, H - 0.04, H + 0.1, RZ0 + 0.3, Z0 - 0.05, skip=('top',))
    M.box('soffit', R0 + 0.3, X0 - 0.05, H - 0.04, H + 0.1, Z0 - 0.05, RZ1 - 0.3, skip=('top',))
    M.box('soffit', X1 + 0.05, R1 - 0.3, H - 0.04, H + 0.1, Z0 - 0.05, RZ1 - 0.3, skip=('top',))
    M.box('soffit', X0, X1, H - 0.04, H + 0.1, Z1 + 0.05, RZ1 - 0.3, skip=('top',))
    for k in range(15):
        x = -15.4 + k * 2.2
        if abs(x) > 2.5: M.cyl('lightwarm', x, 2.3, H - 0.06, H - 0.04, 0.09, 12, smooth=False)
    M.box('ceiling', X0 + 0.02, X1 - 0.22, H - 0.12, H - 0.02, Z0 + 0.02, Z1 - 0.22, skip=('top',))
    for z in (5.4, 12.6):
        for x0 in (-15.5, -5.0, 5.5):
            M.box('lightwarm', x0, x0 + 9.5, H - 0.16, H - 0.12, z - 0.04, z + 0.04)
    TT = [(-10.2, 9.3), (0.0, 9.9), (10.2, 9.3)]
    for x, z in TT:
        M.torus('lightwarm', (x, 4.85, z), 1.7, 0.045, 64, 8)
        M.torus('steeldark', (x, 4.915, z), 1.7, 0.035, 64, 6)
        for a in (0, 120, 240):
            M.rod('steeldark', (x + 1.7 * math.cos(math.radians(a)), 4.9, z + 1.7 * math.sin(math.radians(a))), (x + 1.7 * math.cos(math.radians(a)), H - 0.12, z + 1.7 * math.sin(math.radians(a))), 0.006, 4)
        # the turntables: a dark gloss disc in a brushed steel ring, 10 cm up
        M.cyl('brushed', x, z, 0.0, 0.085, 2.75, 64)
        M.cyl('turntable', x, z, 0.085, 0.1, 2.62, 64)
        M.torus('lightcool', (x, 0.012, z), 2.77, 0.012, 64, 4)
    # the reception desk: a curved white gloss counter with a walnut top and a lit plinth, two chairs and a screen
    cx, cz = 14.6, 15.2
    M.arc('gloss', cx, cz, 2.55, 3.1, 180, 270, 0.06, 1.06, 30)
    M.arc('woodtop', cx, cz, 2.5, 3.2, 180, 270, 1.06, 1.11, 30)
    M.arc('woodtop', cx, cz, 2.1, 2.55, 182, 268, 0.72, 0.76, 26)
    M.arc('lightcool', cx, cz, 3.06, 3.11, 180, 270, 0.0, 0.06, 30)
    for a in (205, 245):
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        chair(M, cx + ca * 1.6, cz + sa * 1.6, math.radians(a), 'fabric')
        M.box('steeldark', cx + ca * 2.3 - 0.28, cx + ca * 2.3 + 0.28, 0.76, 1.12, cz + sa * 2.3 - 0.03, cz + sa * 2.3 + 0.03)
    # the lounge: a rug, two sofas facing over a round walnut table, a floor lamp
    M.box('rug', -15.6, -10.8, 0.0, 0.012, 11.4, 14.9)
    for sz, face in ((11.9, 1), (14.4, -1)):
        M.box('fabric', -14.6, -11.8, 0.0, 0.42, sz - 0.45, sz + 0.45, bevel=0.04)
        bz = sz - face * 0.38
        M.box('fabric', -14.6, -11.8, 0.42, 0.85, bz - 0.12, bz + 0.12, bevel=0.05)
        for ax in (-14.75, -11.65):
            M.box('fabric', ax - 0.15, ax + 0.15, 0.0, 0.62, sz - 0.45, sz + 0.45, bevel=0.05)
        for ax in (-14.0, -12.4):
            M.box('fabric', ax - 0.68, ax + 0.68, 0.42, 0.52, sz - 0.3 + face * 0.0, sz + 0.3, bevel=0.06)
    M.cyl('woodtop', -13.2, 13.15, 0.38, 0.42, 0.55, 32)
    M.cyl('alu', -13.2, 13.15, 0.0, 0.38, 0.05, 10)
    M.cyl('alu', -13.2, 13.15, 0.0, 0.02, 0.3, 20)
    M.cyl('alu', -15.9, 15.0, 0.0, 1.55, 0.015, 8)
    M.cyl('lightwarm', -15.9, 15.0, 1.4, 1.75, 0.22, 20, r1=0.17)
    # plants in tall pots by the glass and the feature wall
    for x, z, s in ((-15.7, 4.3, 1.0), (-15.7, 8.7, 0.8), (-7.0, 14.6, 1.1), (7.0, 14.6, 1.1), (15.6, 4.3, 1.0)):
        potted_plant(M, x, z, 2.0 * s, s)
    # brochure stands by the cars
    for x, z in ((-6.5, 6.4), (5.2, 6.6)):
        M.box('brushed', x - 0.2, x + 0.2, 0.0, 1.1, z - 0.15, z + 0.15)
        M.box('palette', x - 0.18, x + 0.18, 1.1, 1.38, z - 0.02, z + 0.05, swatch='white')
    # rooftop plant (seen from the hills and the drone)
    for x in (9.5, 12.0):
        M.box('whitepanel', x - 0.6, x + 0.6, 7.25, 8.2, 12.6, 13.6)
        M.cyl('rubber', x, 13.1, 8.2, 8.22, 0.42, 20)
    # the fascia sign over the entrance (dealers.js draws the name on it)
    M.sign('sign_fascia', 0.0, RZ0 - 0.012, 0, -1, 16.0, 6.15, 7.45)
    # ---- the forecourt pieces (dealers.js stands each on the forecourt)
    # the totem: an anthracite monolith at the front corner, its faces along the road
    o = lambda m: 'fc_totem/' + m
    tx, tz = -16.3, -14.0
    M.box('granite', tx - 0.6, tx + 0.6, -0.5, 0.25, tz - 1.1, tz + 1.1, obj=o('granite'))
    M.box('anthracite', tx - 0.25, tx + 0.25, 0.25, 6.6, tz - 0.8, tz + 0.8, bevel=0.03, obj=o('anthracite'))
    M.box('brushed', tx - 0.27, tx + 0.27, 6.6, 6.7, tz - 0.82, tz + 0.82, obj=o('brushed'))
    M.sign('fc_totem/sign_totem', tx - 0.26, tz, -1, 0, 1.32, 1.2, 6.3)
    M.sign('fc_totem/sign_totem', tx + 0.26, tz, 1, 0, 1.32, 1.2, 6.3)
    # three flagpoles at the other front corner
    for i, fx in enumerate((12.4, 14.2, 16.0)):
        o = lambda m, i=i: 'fc_flag%d/' % (i + 1) + m
        fz = -15.0
        M.cyl('concrete', fx, fz, -0.4, 0.08, 0.28, 14, obj=o('concrete'))
        M.cyl('gloss', fx, fz, 0.08, 9.0, 0.065, 12, r1=0.045, obj=o('gloss'))
        M.sphere('brushed', (fx, 9.06, fz), 0.08, 10, obj=o('brushed'))
        ph = 0.6 * i

        def flag(u, v, fx=fx, fz=fz, ph=ph):
            return (fx + 0.06 + u * 1.9, 8.85 - (1 - v) * 0.95 - u * u * 0.12, fz + math.sin(u * 5.0 + ph) * 0.13 * u)
        M.grid('flag', flag, 10, 2, obj=o('flag'))
    # lighting columns down both sides
    for i, (x, z, d) in enumerate(((-17.4, -14.6, 1), (17.4, -13.0, -1), (-17.4, -2.0, 1), (17.4, -2.0, -1))):
        lamp_column(M, 'fc_lamp%d' % (i + 1), x, z, 7.0, d)
    # clipped box hedges in steel planters along the sides, in four lengths each
    for side, x in (('L', -17.5), ('R', 17.5)):
        for k in range(4):
            z0 = -11.2 + k * 3.55
            planter_run(M, 'fc_hedge%s%d' % (side, k + 1), x, z0, z0 + 3.35, 0.7)
    return M


# ------------------------------------------------------------------ MOTORS
def motors():
    M = Model('motors')
    X0, XW, X1, Z0, Z1, H, HW = -19.6, 5.6, 19.6, 3.0, 13.6, 5.6, 6.6
    M.box('concrete', X0 - 0.2, X1 + 0.2, -1.8, -0.02, Z0 - 0.25, Z1 + 0.2, skip=('bottom',))
    M.box('floorgrey', X0, XW, -0.02, 0.0, Z0, Z1, skip=('bottom',))
    M.box('epoxy', XW, X1, -0.02, 0.0, Z0, Z1, skip=('bottom',))
    for z in (Z0 + 0.6, Z1 - 0.6):
        M.box('palette', XW + 0.3, X1 - 0.3, 0.0, 0.004, z - 0.05, z + 0.05, swatch='yellow')
    # the showroom: an aluminium curtain wall, 1.56 m bays, a transom at 2.7 m, sliding doors under a blue canopy
    gz, GH = Z0 + 0.06, 3.9
    M.quad('glass', [(X0 + 0.1, 0.0, gz), (XW - 0.1, 0.0, gz), (XW - 0.1, GH, gz), (X0 + 0.1, GH, gz)], obj='glass')
    n = 16
    for i in range(n + 1):
        x = X0 + 0.1 + (XW - X0 - 0.2) * i / n
        M.box('alu', x - 0.04, x + 0.04, 0.0, GH, gz - 0.07, gz + 0.06)
    for y in (0.0, 2.7, GH - 0.06):
        M.box('alu', X0 + 0.1, XW - 0.1, y, y + 0.08, gz - 0.07, gz + 0.06)
    dx0, dx1 = -8.1, -5.0
    M.box('alu', dx0, dx1, 2.55, 2.75, gz - 0.12, gz + 0.06)
    M.box('alu', (dx0 + dx1) / 2 - 0.03, (dx0 + dx1) / 2 + 0.03, 0.0, 2.55, gz - 0.1, gz - 0.05)
    M.box('brandblue', dx0 - 1.6, dx1 + 1.6, 3.15, 3.5, Z0 - 1.7, Z0 + 0.05, bevel=0.02)
    for x in (dx0 - 0.8, (dx0 + dx1) / 2, dx1 + 0.8):
        M.cyl('lightwarm', x, Z0 - 0.85, 3.13, 3.15, 0.08, 10, smooth=False)
    # the fascia over the glass: white cassettes, a blue band; the name sign on it
    M.box('whitepanel', X0 - 0.1, XW + 0.05, GH, H, Z0 - 0.12, Z0 + 0.25)
    M.box('brandblue', X0 - 0.1, XW + 0.05, GH + 0.02, GH + 0.24, Z0 - 0.15, Z0 - 0.11)
    M.sign('sign_fascia', -7.25, Z0 - 0.155, 0, -1, 15.5, 4.35, 5.45)
    # walls: white cassettes; the roof with an aluminium coping
    M.box('whitepanel', X0 - 0.1, X0 + 0.15, 0, H, Z0 - 0.12, Z1 + 0.05)
    M.box('whitepanel', X0 - 0.1, XW, 0, H, Z1 - 0.2, Z1 + 0.05)
    M.box('roof', X0 - 0.1, XW + 0.05, H - 0.3, H - 0.05, Z0 - 0.12, Z1 + 0.05, skip=('bottom',))
    M.box('alu', X0 - 0.14, XW + 0.08, H - 0.05, H, Z0 - 0.16, Z0 + 0.1)
    M.box('alu', X0 - 0.14, X0 + 0.1, H - 0.05, H, Z0 + 0.1, Z1 + 0.08)
    M.box('alu', X0 - 0.14, XW + 0.08, H - 0.05, H, Z1 - 0.1, Z1 + 0.08)
    # inside: the ceiling with square LED panels, plaster walls, a sign on the back wall, three sales desks, a counter
    M.box('ceiling', X0 + 0.15, XW - 0.1, GH - 0.05, GH + 0.05, Z0 + 0.25, Z1 - 0.2, skip=('top',))
    for x in (-17.0, -12.5, -8.0, -3.5, 1.0):
        for z in (5.6, 8.6, 11.4):
            M.box('lightwarm', x - 0.58, x + 0.58, GH - 0.07, GH - 0.05, z - 0.58, z + 0.58)
    M.box('plaster', X0 + 0.15, XW - 0.15, 0.0, GH - 0.05, Z1 - 0.24, Z1 - 0.2, skip=('back',))
    M.box('plaster', X0 + 0.15, X0 + 0.19, 0.0, GH - 0.05, Z0 + 0.25, Z1 - 0.24, skip=('left',))
    M.box('plaster', XW - 0.19, XW - 0.15, 0.0, GH - 0.05, Z0 + 0.25, Z1 - 0.24, skip=('right',))
    M.box('brandblue', -13.6, -0.4, 2.05, 3.35, Z1 - 0.27, Z1 - 0.24)
    M.sign('sign_wall', -7.0, Z1 - 0.275, 0, -1, 12.4, 2.2, 3.2)
    for x in (-16.5, -11.5):
        M.box('gloss', x - 0.8, x + 0.8, 0.72, 0.76, 11.6, 12.4)
        for lx in (x - 0.75, x + 0.75):
            M.box('steeldark', lx - 0.03, lx + 0.03, 0.0, 0.72, 11.65, 12.35)
        M.box('steeldark', x - 0.3, x + 0.3, 0.76, 1.12, 12.25, 12.29)
        chair(M, x, 12.85, -math.pi / 2, 'fabric')
        for cxo in (-0.45, 0.45):
            chair(M, x + cxo, 11.0, math.pi / 2, 'fabric')
    M.box('gloss', 0.6, 4.6, 0.0, 1.05, 11.9, 12.6, bevel=0.03)
    M.box('woodtop', 0.5, 4.7, 1.05, 1.1, 11.8, 12.7)
    M.box('brandblue', 0.6, 4.6, 0.1, 0.25, 11.88, 11.9)
    for x, z in ((-18.8, 4.0), (4.8, 4.0), (-6.5, 12.9)):
        potted_plant(M, x, z, 1.6, 0.85)
    # the preparation workshop: profiled steel, a shallow pitched roof, two shutter doors on to the forecourt
    for x0, x1 in ((XW, 7.4), (11.6, 13.6), (17.8, X1 + 0.05)):
        M.box('profiled', x0, x1, 0, HW, Z0 - 0.08, Z0 + 0.06)
    for x0, x1 in ((7.4, 11.6), (13.6, 17.8)):
        M.box('profiled', x0, x1, 4.45, HW, Z0 - 0.08, Z0 + 0.06)
        M.box('steeldark', x0 - 0.12, x0, 0.0, 4.45, Z0 - 0.14, Z0 + 0.06)
        M.box('steeldark', x1, x1 + 0.12, 0.0, 4.45, Z0 - 0.14, Z0 + 0.06)
        M.box('profiled', x0 - 0.12, x1 + 0.12, 4.45, 5.05, Z0 - 0.42, Z0 - 0.08, bevel=0.02)   # (the shutter's coil box)
    M.box('shutter', 13.6, 17.8, 0.0, 4.45, Z0 - 0.05, Z0 - 0.02)
    M.box('steeldark', 13.6, 17.8, 0.0, 0.08, Z0 - 0.07, Z0 - 0.02)
    M.box('profiled', X1 - 0.12, X1 + 0.05, 0, HW, Z0, Z1 + 0.05)
    M.box('profiled', XW, X1 + 0.05, 0, HW, Z1 - 0.1, Z1 + 0.05)
    zm = (Z0 + Z1) / 2
    for zs in (-1, 1):
        za, zb = (Z0 - 0.25, zm) if zs < 0 else (zm, Z1 + 0.25)
        t = bmesh.new(); uvl = t.loops.layers.uv.verify()
        ya, yb = (HW, HW + 0.7) if zs < 0 else (HW + 0.7, HW)
        vs = [t.verts.new(B(*p)) for p in ((XW, ya, za), (X1 + 0.25, ya, za), (X1 + 0.25, yb, zb), (XW, yb, zb))]
        f = t.faces.new(vs if zs > 0 else vs)
        bmesh.ops.solidify(t, geom=list(t.faces), thickness=0.08)
        t.normal_update(); M.add(t, 'profiled')
    for x in (XW + 0.02, X1 + 0.03):   # (the gable ends)
        t = bmesh.new()
        vs = [t.verts.new(B(*p)) for p in ((x, HW, Z0 - 0.08), (x, HW + 0.7, zm), (x, HW, Z1 + 0.05))]
        t.faces.new(vs); t.normal_update(); M.add(t, 'profiled')
    M.sign('sign_prep', 12.6, Z0 - 0.1, 0, -1, 10.0, 5.35, 6.2)
    # in the workshop: dark walls, strip lights, a two-post lift, a tool chest, a bench, a stack of tyres
    M.box('wallgrey', XW + 0.02, X1 - 0.14, 0.0, HW - 0.02, Z1 - 0.14, Z1 - 0.1)
    M.box('wallgrey', XW + 0.02, XW + 0.06, 0.0, HW - 0.02, Z0 + 0.06, Z1 - 0.1)
    M.box('wallgrey', X1 - 0.16, X1 - 0.12, 0.0, HW - 0.02, Z0 + 0.06, Z1 - 0.1)
    M.box('wallgrey', XW + 0.02, X1 - 0.12, HW - 0.04, HW - 0.02, Z0 + 0.06, Z1 - 0.1)
    for x in (8.5, 12.6, 16.7):
        M.box('lightcool', x - 0.08, x + 0.08, HW - 0.12, HW - 0.04, Z0 + 1.5, Z1 - 1.5)
    for lx in (7.6, 11.4):
        M.box('palette', lx - 0.18, lx + 0.18, 0.0, 3.9, 8.0, 8.36, swatch='red')
        M.box('palette', lx - 0.32, lx + 0.32, 0.0, 0.06, 7.8, 8.56, swatch='grey')
        M.box('palette', lx - 0.06 + (0.25 if lx < 9 else -0.25), lx + 0.06 + (0.25 if lx < 9 else -0.25), 1.15, 1.25, 6.8, 9.5, swatch='yellow')
    M.box('palette', 7.6, 11.4, 3.85, 4.0, 8.05, 8.3, swatch='red')
    M.box('palette', 18.0, 19.3, 0.0, 1.05, 11.8, 13.3, bevel=0.02, swatch='red')
    for y in (0.2, 0.42, 0.64, 0.86):
        M.box('palette', 17.98, 17.99, y, y + 0.16, 11.85, 13.25, swatch='black')
    M.box('woodtop', 13.0, 16.4, 0.88, 0.94, 12.7, 13.4)
    M.box('steeldark', 13.0, 16.4, 0.0, 0.88, 12.75, 13.35, skip=('front',))
    for k in range(5):
        M.torus('rubber', (18.7, 0.12 + k * 0.23, 5.6), 0.3, 0.11, 24, 8)
    # ---- the forecourt pieces
    # the pylon sign at the front corner, its faces along the road
    o = lambda m: 'fc_pylon/' + m
    px, pz = -18.9, -12.6
    M.box('concrete', px - 0.5, px + 0.5, -0.5, 0.15, pz - 1.7, pz + 1.7, obj=o('concrete'))
    for zz in (pz - 1.15, pz + 1.15):
        M.box('alu', px - 0.12, px + 0.12, 0.15, 3.7, zz - 0.12, zz + 0.12, obj=o('alu'))
    M.box('whitepanel', px - 0.22, px + 0.22, 3.6, 7.1, pz - 1.45, pz + 1.45, bevel=0.03, obj=o('whitepanel'))
    M.box('brandblue', px - 0.24, px + 0.24, 6.6, 7.1, pz - 1.47, pz + 1.47, obj=o('brandblue'))
    M.sign('fc_pylon/sign_pylon', px - 0.23, pz, -1, 0, 2.6, 3.75, 6.5)
    M.sign('fc_pylon/sign_pylon', px + 0.23, pz, 1, 0, 2.6, 3.75, 6.5)
    # floodlight columns, twin heads
    for i, (x, z, d) in enumerate(((-19.7, -9.0, 1), (19.7, -13.0, -1), (-19.7, 0.4, 1), (19.7, 0.4, -1))):
        lamp_column(M, 'fc_lamp%d' % (i + 1), x, z, 8.0, d, heads=2)
    # feather flags by the pylon and at the far corner
    for i, (fx, fz) in enumerate(((-17.4, -13.3), (19.0, -13.6))):
        o = lambda m, i=i: 'fc_feather%d/' % (i + 1) + m
        M.cyl('concrete', fx, fz, 0.0, 0.12, 0.22, 12, obj=o('concrete'))
        M.cyl('steeldark', fx, fz, 0.12, 4.3, 0.02, 6, obj=o('steeldark'))

        def sail(u, v, fx=fx, fz=fz):
            # a feather: straight along the pole, its free edge bowed, the top rounded over
            y = 0.9 + v * 3.3
            w = 0.75 * (1 - max(0, v - 0.75) / 0.25 * 0.55) * (1 - 0.1 * (1 - v))
            return (fx + 0.03 + u * w, y + (0.12 * math.sin(u * math.pi) * v * v), fz + math.sin(u * 3.0) * 0.06)
        M.grid('flag', sail, 4, 10, obj=o('flagfeather'))
    return M


# ------------------------------------------------------------------ the back-street lot
def lot():
    M = Model('lot')
    # the portakabin office on concrete blocks at the back right, its door to the front (dealers.js: OFFICE)
    o = lambda m: 'fc_office/' + m
    x0, x1, z0, z1, y0, y1 = 6.0, 13.2, 6.0, 9.0, 0.38, 2.95
    for bx in (6.4, 9.6, 12.8):
        for bz in (z0 + 0.3, z1 - 0.3):
            M.box('concrete', bx - 0.22, bx + 0.22, -0.3, y0, bz - 0.11, bz + 0.11, obj=o('concrete'))
    M.box('steeldark', x0, x1, y0, y0 + 0.16, z0, z1, obj=o('steeldark'))
    M.box('corrugated', x0 + 0.02, x1 - 0.02, y0 + 0.16, y1, z0 + 0.02, z1 - 0.02, obj=o('corrugated'))
    M.box('steeldark', x0 - 0.04, x1 + 0.04, y1, y1 + 0.12, z0 - 0.04, z1 + 0.04, obj=o('steeldark'))
    for cx in (x0, x1):   # (corner posts)
        for cz in (z0, z1):
            M.box('steeldark', cx - 0.07, cx + 0.07, y0, y1, cz - 0.07, cz + 0.07, obj=o('steeldark'))
    # the door (steel, a little open) up two steps; two barred windows; a strip light over the door
    dx0, dx1 = 7.0, 7.95
    M.box('palette', dx0, dx1, y0 + 0.18, y0 + 2.18, z0 - 0.04, z0 - 0.01, obj=o('palette'), swatch='grey')
    M.box('palette', dx1 - 0.15, dx1 - 0.08, y0 + 1.0, y0 + 1.06, z0 - 0.1, z0 - 0.04, obj=o('palette'), swatch='black')
    for k, (sy, sz) in enumerate(((0.19, 0.55), (0.0, 0.28))):
        M.box('steeldark', dx0 - 0.15, dx1 + 0.15, y0 - 0.19 * (k + 1) + 0.0, y0 - 0.19 * k - 0.02, z0 - 0.28 * (k + 1) - 0.02, z0 - 0.28 * k, obj=o('steeldark'))
    M.rod('alu', (dx1 + 0.2, -0.1, z0 - 0.6), (dx1 + 0.2, y0 + 1.0, z0 - 0.6), 0.02, 6, obj=o('alu'))
    M.rod('alu', (dx1 + 0.2, y0 + 1.0, z0 - 0.6), (dx1 + 0.2, y0 + 1.0, z0 - 0.05), 0.02, 6, obj=o('alu'))
    for wx0 in (8.6, 11.0):
        M.box('palette', wx0, wx0 + 1.6, 1.25, 2.3, z0 - 0.02, z0 + 0.04, obj=o('palette'), swatch='charcoal')
        M.box('lightwarm', wx0 + 0.06, wx0 + 1.54, 1.31, 2.24, z0 - 0.025, z0 - 0.02, obj=o('lightwarm'))
        for k in range(6):
            bx = wx0 + 0.13 + k * 0.27
            M.box('steeldark', bx - 0.012, bx + 0.012, 1.25, 2.3, z0 - 0.06, z0 - 0.03, obj=o('steeldark'))
        M.box('steeldark', wx0 - 0.04, wx0 + 1.64, 1.2, 1.25, z0 - 0.08, z0 + 0.02, obj=o('steeldark'))
    M.box('lightwarm', dx0 + 0.05, dx1 - 0.05, y0 + 2.28, y0 + 2.34, z0 - 0.12, z0 - 0.04, obj=o('lightwarm'))
    M.box('palette', 7.05, 7.9, y0 + 2.4, y0 + 2.62, z0 - 0.03, z0 - 0.01, obj=o('palette'), swatch='white')
    # the sign up on scaffold tubes over the roof (dealers.js paints the name on it)
    for sx in (6.6, 12.6):
        M.rod('alu', (sx, y1, z0 + 0.6), (sx, y1 + 2.4, z0 + 0.6), 0.024, 8, obj=o('alu'))
        M.rod('alu', (sx, y1, z0 + 1.6), (sx, y1 + 1.4, z0 + 0.6), 0.024, 8, obj=o('alu'))
    M.box('palette', 6.2, 13.0, y1 + 1.15, y1 + 2.65, z0 + 0.55, z0 + 0.6, obj=o('palette'), swatch='white')
    M.sign('fc_office/sign_roof', 9.6, z0 + 0.545, 0, -1, 6.7, y1 + 1.2, y1 + 2.6)
    # the hand-painted board at the front corner on two posts
    o = lambda m: 'fc_board/' + m
    bx, bz = -11.6, -9.0
    for px in (bx - 1.7, bx + 1.7):
        M.box('palette', px - 0.05, px + 0.05, -0.4, 2.7, bz - 0.05, bz + 0.05, obj=o('palette'), swatch='brown')
    M.box('palette', bx - 1.95, bx + 1.95, 0.8, 2.75, bz + 0.05, bz + 0.09, obj=o('palette'), swatch='white')
    M.sign('fc_board/sign_board', bx, bz + 0.045, 0, -1, 3.8, 0.85, 2.7)
    # a floodlight on a scaffold pole by the office
    o = lambda m: 'fc_flood/' + m
    fx, fz = 4.8, 8.6
    M.box('concrete', fx - 0.35, fx + 0.35, -0.2, 0.35, fz - 0.35, fz + 0.35, obj=o('concrete'))
    M.rod('alu', (fx, 0.35, fz), (fx, 6.2, fz), 0.024, 8, obj=o('alu'))
    for k, dx in enumerate((-0.35, 0.35)):
        M.rod('alu', (fx, 6.0, fz), (fx + dx, 6.0, fz - 0.15), 0.02, 6, obj=o('alu'))
        M.box('steeldark', fx + dx - 0.2, fx + dx + 0.2, 5.75, 6.15, fz - 0.32, fz - 0.15, obj=o('steeldark'))
        M.box('lightwarm', fx + dx - 0.17, fx + dx + 0.17, 5.78, 6.12, fz - 0.33, fz - 0.32, obj=o('lightwarm'))
    # junk: tyre stacks, oil drums, a jerry can, a plastic chair, a pallet with an engine on it, cones, a bucket
    o = lambda m: 'fc_junk1/' + m
    for k in range(6):
        M.torus('rubber', (2.6, 0.12 + k * 0.23, 9.2), 0.31, 0.11, 24, 8, obj=o('rubber'))
    for k in range(3):
        M.torus('rubber', (3.4, 0.12 + k * 0.23, 8.6), 0.31, 0.11, 24, 8, obj=o('rubber'))
    M.torus('rubber', (3.2, 0.33, 9.55), 0.31, 0.11, 24, 8, axis='x', obj=o('rubber'))
    o = lambda m: 'fc_junk2/' + m
    for k, (dx, dz, sw) in enumerate(((0, 0, 'blue'), (0.62, 0.1, 'blue'), (0.3, 0.6, 'red'))):
        M.cyl('palette', -12.6 + dx, 8.6 + dz, 0.0, 0.88, 0.29, 16, obj=o('palette'), swatch=sw)
        M.torus('palette', (-12.6 + dx, 0.3, 8.6 + dz), 0.29, 0.015, 20, 4, obj=o('palette'), swatch=sw)
        M.torus('palette', (-12.6 + dx, 0.6, 8.6 + dz), 0.29, 0.015, 20, 4, obj=o('palette'), swatch=sw)
    M.box('palette', -11.5, -11.2, 0.0, 0.45, 8.9, 9.25, bevel=0.03, obj=o('palette'), swatch='red')
    o = lambda m: 'fc_junk3/' + m
    M.box('palette', -4.6, -3.4, 0.0, 0.14, 8.8, 9.6, obj=o('palette'), swatch='brown')
    M.box('palette', -4.4, -3.6, 0.14, 0.62, 8.95, 9.45, bevel=0.04, obj=o('palette'), swatch='charcoal')
    M.box('palette', -4.3, -3.7, 0.62, 0.78, 9.0, 9.4, obj=o('palette'), swatch='grey')
    M.cyl('palette', -2.6, 9.3, 0.0, 0.42, 0.22, 14, r1=0.18, obj=o('palette'), swatch='white')        # (a plastic chair, its back)
    M.box('palette', -2.82, -2.38, 0.42, 0.88, 9.47, 9.52, obj=o('palette'), swatch='white')
    M.cyl('palette', -1.7, 9.4, 0.0, 0.3, 0.16, 12, r1=0.14, obj=o('palette'), swatch='yellow')       # (a bucket)
    for k, (cx, cz) in enumerate(((-13.2, -9.4), (13.2, -9.4))):
        o = lambda m, k=k: 'fc_cone%d/' % (k + 1) + m
        M.box('palette', cx - 0.2, cx + 0.2, 0.0, 0.04, cz - 0.2, cz + 0.2, obj=o('palette'), swatch='black')
        M.cyl('palette', cx, cz, 0.04, 0.72, 0.15, 14, r1=0.03, obj=o('palette'), swatch='orange')
        M.cyl('palette', cx, cz, 0.36, 0.48, 0.105, 14, r1=0.085, obj=o('palette'), swatch='white')
    return M


for build in (prestige, motors, lot):
    m = build()
    m.export(os.path.join(OUT, m.name + '.glb'))
