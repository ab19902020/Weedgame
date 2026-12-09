"""Preview renders of Sonning House (docs/sonning/*.png): the four models imported as the game draws them (the rooms
and the garage by their baked light, the house and grounds lit by a sun and sky with their baked AO), from the lane,
the air, the garden, the hall, the pool and the garage.
  SONNING_RAWDIR=/some/dir blender -b -P tools/sonning/model.py      (uncompressed copies to import)
  blender -b -P tools/sonning/preview.py -- /some/dir [out dir]"""
import bpy, math, os, sys
from pathlib import Path
from mathutils import Vector
sys.path.insert(0, str(Path(__file__).resolve().parent))
from palette import SPEC

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SRC = Path(args[0]); OUTD = Path(args[1] if len(args) > 1 else Path(__file__).resolve().parents[2] / 'docs/sonning'); OUTD.mkdir(parents=True, exist_ok=True)
SAMPLES = int(os.getenv('SONNING_PREVIEW_SAMPLES', '24'))
bpy.ops.wm.read_factory_settings(use_empty=True)
UNLIT = {'interior': 1.5, 'garage': 1.6}
GLOW = {'lamp': 6, 'glow': 3, 'cove': 4, 'poolglow': 4, 'padlight': 4, 'fire': 6, 'screen': 2, 'stars': 8, 'sign': 4, 'water': .6}

for name in ('grounds', 'house', 'interior', 'garage'):
    f = SRC / (name + '.glb')
    if not f.exists(): continue
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(f))
    for o in set(bpy.data.objects) - before:
        if o.type != 'MESH': continue
        me = o.data; col = me.color_attributes[0].name if len(me.color_attributes) else None
        for slot in o.material_slots:
            m = slot.material
            if not m or m.get('done'): continue
            base = m.name.split('.')[0]; nt = m.node_tree; bs = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            img = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None) if (base not in SPEC or SPEC[base][5]) else None
            out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
            colr = (*SPEC[base][0], 1) if base in SPEC else (1, 1, 1, 1)
            for n in list(nt.nodes):
                if n not in (img, out): nt.nodes.remove(n)
            mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
            mix.inputs['A'].default_value = colr
            if img: nt.links.new(img.outputs['Color'], mix.inputs['A'])
            if col:
                ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = col; nt.links.new(ca.outputs['Color'], mix.inputs['B'])
            else: mix.inputs['B'].default_value = (1, 1, 1, 1)
            if base == 'glass':
                sh = nt.nodes.new('ShaderNodeBsdfPrincipled'); sh.inputs['Base Color'].default_value = (.6, .7, .72, 1); sh.inputs['Roughness'].default_value = .03
                sh.inputs['Alpha'].default_value = .18
            elif base in GLOW or name in UNLIT:
                sh = nt.nodes.new('ShaderNodeEmission'); nt.links.new(mix.outputs['Result'], sh.inputs['Color'])
                sh.inputs['Strength'].default_value = GLOW.get(base, UNLIT.get(name, 1))
            else:
                sh = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(mix.outputs['Result'], sh.inputs['Base Color'])
                sh.inputs['Roughness'].default_value = .6
                if base in ('bronze', 'brass', 'steel', 'zinc', 'mirror'): sh.inputs['Metallic'].default_value = .9; sh.inputs['Roughness'].default_value = .3
            nt.links.new(sh.outputs[0], out.inputs['Surface'])
            m['done'] = True
            try: m.surface_render_method = 'BLENDED' if base == 'glass' else 'DITHERED'
            except Exception: pass
        if name in UNLIT: o.visible_shadow = False

sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = bool(os.getenv('SONNING_DENOISE', '1' if bpy.app.version >= (4, 2, 0) else ''))
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
w = bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True
sky = w.node_tree.nodes.new('ShaderNodeTexSky')
try: sky.sky_type = 'NISHITA'; sky.sun_elevation = math.radians(32); sky.sun_rotation = math.radians(200)
except Exception: pass
bg = w.node_tree.nodes['Background']; w.node_tree.links.new(sky.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = .35
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
sun.data.energy = 3.2; sun.rotation_euler = (math.radians(58), 0, math.radians(200))
# a river and the meadow beyond the fence, so the house isn't floating
bpy.ops.mesh.primitive_plane_add(size=1, location=(-100, 0, -1.2)); r = bpy.context.object; r.scale = (40, 400, 1)
mr = bpy.data.materials.new('river'); mr.use_nodes = True; mr.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.08, .14, .12, 1); mr.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .05; r.data.materials.append(mr)
bpy.ops.mesh.primitive_plane_add(size=1, location=(40, 0, -.02)); g = bpy.context.object; g.scale = (500, 500, 1)
mg = bpy.data.materials.new('meadow'); mg.use_nodes = True; mg.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.12, .2, .06, 1); g.data.materials.append(mg)
g.location.z = -.6


UNDER = {'garage', 'gallery', 'lounge', 'oculus', 'eastend', 'lobby', 'wheels'}     # (v1.7.7: the garage's ceiling is above the meadow's level)


def shot(name, eye, at, lens=24, night=False):
    g.hide_render = name in UNDER
    cam = bpy.data.objects.new(name, bpy.data.cameras.new(name)); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = lens; cam.data.clip_end = 2000
    e = Vector((eye[0], -eye[2], eye[1])); a = Vector((at[0], -at[2], at[1]))
    cam.location = e; cam.rotation_euler = (a - e).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = str(OUTD / (name + '.png')); bpy.ops.render.render(write_still=True)
    print('rendered', name, flush=True)


only = os.getenv('SONNING_SHOTS', '')
for n, eye, at, lens in (
        ('aerial', (-120, 70, 90), (20, 0, 0), 26),
        ('gate', (156, 1.7, -1), (110, 2.5, 0), 28),
        ('front', (32, 2.2, -10), (6, 4.5, 0), 22),
        ('planter', (10.5, 1.3, -9.5), (7.7, .7, -16), 26),
        ('garden', (-52, 2.0, -6), (-6, 4.0, 0), 22),
        ('hall', (6.0, 1.7, 3.6), (-3, 3.2, -2.2), 18),
        ('pool', (-10.5, 2.4, 13), (-33, .2, 19), 20),
        ('board', (-27, 2.6, 21.5), (-33.5, 1.0, 17.5), 22),
        ('helipad', (122, 14, -6), (100, 0, -27), 26),
        ('drawing', (-1.2, 1.7, 7), (-6, 1.2, 16), 18),
        ('kitchen', (-8, 1.7, -14), (4, 1.2, -22), 18),
        ('bedroom', (-7.5, 5.6, -24), (4.5, 4.6, -21.5), 18),
        ('garage', (70, -2.1, 30.6), (70, -2.6, 46), 18),
        ('gallery', (44.5, -1.75, 40), (75, -2.6, 40), 18),
        ('lounge', (56, -2.1, 41), (43, -2.6, 42.5), 20),
        ('oculus', (62, -2.2, 47), (70, -0.4, 40), 18),
        ('eastend', (76, -2.1, 40), (97, -2.5, 40), 20),
        ('lobby', (40.6, -1.75, 41.6), (35.6, -2.3, 39.4), 20),
        ('wheels', (47.6, -1.9, 37.2), (44.6, -3.0, 33.6), 24),
        ('plants', (-7.2, 1.7, 8.6), (-8.3, 1.4, 5.8), 26),
        ('fig', (-6.3, 1.7, 15.0), (-8.3, 1.4, 17.3), 24),
        ('firepit', (-48, 3.2, 12), (-61, .2, 21), 22),
        ('ramp', (70, 2.5, -9), (70, -2, 25), 24)):
    if only and n not in only.split(','): continue
    shot(n, eye, at, lens)
