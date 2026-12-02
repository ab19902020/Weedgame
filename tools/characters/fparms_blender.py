# Cal's arms in first person (the user's upload "Fps Arms Pack [Updated]", FpsArmsLow with sleeve; free for any
# project): the arms and hands seen holding the gun when you play on foot in first person (fpArms.js). The bones
# are renamed to the names Cal's own rig uses (armIK.js HeroArms: R_Upperarm, R_Forearm, R_Hand, R_Index1..3, R_Mid,
# R_Ring, R_Pinky, R_Thumb), so the same two-bone reach and finger curl put the hands on each gun's grip and
# handguard. The skin takes the pack's own texture; the sleeve is re-coloured to Cal's dark olive bomber jacket from
# the pack's camo cloth (its weave and folds kept, the pattern dropped).
#   blender -b --python tools/characters/fparms_blender.py -- FpsArmsLow.fbx "Fps Arms Pack [Updated] FBX"/ www/characters/fparms.glb
import bpy, sys, os, re, numpy as np
SRC, PACK, OUT = sys.argv[sys.argv.index('--') + 1:][:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=SRC)
arm = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE'][0]
mesh = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
for o in list(bpy.context.scene.objects):
    if o.type == 'EMPTY' and o not in (arm.parent,) and not o.children: bpy.data.objects.remove(o)
# ---- bone names as Cal's rig has them
REN = {'Arm': 'Upperarm', 'ForeArm_': 'Forearm', 'Hand': 'Hand'}
def rename(n):
    m = re.match(r'(Right|Left)(.*)', n)
    if not m: return n
    sd, part = m.groups(); S = 'R' if sd == 'Right' else 'L'
    if part in REN: return S + '_' + REN[part]
    f = re.match(r'Hand(Thumb|Index|Middle|Ring|Pinky)(\d)', part)
    if f: return S + '_' + {'Middle': 'Mid'}.get(f.group(1), f.group(1)) + f.group(2)
    return S + '_' + part
for b in arm.data.bones: b.name = rename(b.name)   # (vertex groups follow the rename)
print('BONES', [b.name for b in arm.data.bones])
# ---- textures
def img(rel, size=None, srgb=True):
    im = bpy.data.images.load(os.path.join(PACK, rel))
    if size and (im.size[0] > size[0] or im.size[1] > size[1]): im.scale(*size)
    if not srgb: im.colorspace_settings.name = 'Non-Color'
    return im
def shade(mat, dif, nor, rough):
    mat.use_nodes = True; nt = mat.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = dif; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = nor; nm = nt.nodes.new('ShaderNodeNormalMap')
    nt.links.new(tn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = 0
skin = img('Arms_Texture/ArmsTexD.jpg', (1024, 540)); skinN = img('Arms_Texture/ArmsTexN.jpg', (1024, 540), False)
camo = img('Fps_Arms/Sleeve_Texture/sleeveCamo1.jpg', (512, 512)); clothN = img('Fps_Arms/Sleeve_Texture/sleeveCamoN.jpg', (512, 512), False)
px = np.array(camo.pixels[:], dtype=np.float32).reshape(-1, 4)
L = px[:, :3] @ np.array([0.299, 0.587, 0.114], dtype=np.float32); L = (L - L.mean()) / (L.std() + 1e-6)
OLIVE = np.array([0.047, 0.055, 0.035], dtype=np.float32)   # (linear: about #3d4233)
px[:, :3] = OLIVE[None, :] * (1 + 0.12 * L[:, None]); px[:, 3] = 1
jacket = bpy.data.images.new('JacketSleeve', camo.size[0], camo.size[1]); jacket.pixels[:] = px.ravel(); jacket.pack()
for m in mesh.data.materials:
    if m.name.startswith('ArmsTex'): shade(m, skin, skinN, 0.55)
    else: shade(m, jacket, clothN, 0.85); m.name = 'JacketSleeve'
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=False, export_image_format='JPEG', export_morph=False,
                          export_skins=True, export_yup=True)
print('DONE', len(mesh.data.polygons))
