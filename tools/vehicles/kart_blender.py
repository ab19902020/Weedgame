# The rental kart (v0.98): source-assets/supplied/karts/CartoonKartG.obj (supplied by the project owner) into
# www/vehicles/kart.glb, ready for karting.js to colour each kart its own way.
#   blender -b --python tools/vehicles/kart_blender.py -- source-assets/supplied/karts/CartoonKartG.obj www/vehicles/kart.glb
#
# The supplied model is one mesh with one material. It's split into its loose parts and each part sorted by where it
# sits and its size into: the bodywork (nose cone, side pods, rear bumper: the kart's main colour), the chassis and roll
# hoop (its second colour), the seat, the dark metal (floor tray, pedals, steering column, levers), the steering wheel
# (on its own, so it turns), the exhausts (polished) and the four wheels (each its own object with its origin on the
# axle, tyre and hub together, so they spin and the fronts steer). Scaled to a real rental kart (1.88 m long), sat on
# the ground, facing +Z (glTF's front), the middle of the wheelbase at the origin.
import bpy, bmesh, sys, mathutils

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
SCALE = 1.05
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.obj_import(filepath=SRC)
src = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
bpy.context.view_layer.objects.active = src; src.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
parts = [o for o in bpy.context.scene.objects if o.type == 'MESH']

def box(o):
    P = [o.matrix_world @ v.co for v in o.data.vertices]
    mn = mathutils.Vector([min(p[k] for p in P) for k in range(3)]); mx = mathutils.Vector([max(p[k] for p in P) for k in range(3)])
    return mn, mx, (mn + mx) / 2, mx - mn

# Blender frame here: x across the kart, y along it (front is -y), z up. Classify each loose part.
groups = {}
wheels = {}
for o in parts:
    mn, mx, c, d = box(o)
    n = len(o.data.vertices)
    # tyres: big round things at the corners (as wide as tall-ish, out at |x| > 0.4); hubs: thin bars at the same place
    if abs(c.x) > 0.38 and abs(c.y) > 0.4 and c.z < 0.3:
        key = ('F' if c.y < 0 else 'R') + ('L' if c.x > 0 else 'R')   # (the kart's left is +x when it faces -y)
        wheels.setdefault(key, []).append(o); continue
    if d.y > 0.3 and c.y > 0.6 and c.z > 0.45: g = 'chrome'                      # the twin exhausts, up behind the seat
    elif d.x < 0.25 and d.z < 0.25 and d.y < 0.08 and c.z > 0.45: g = 'wheel'     # the steering wheel
    elif abs(c.x) < 0.05 and 0.2 < c.y < 0.45 and d.z > 0.4: g = 'seat'
    elif n >= 600 and d.y > 1.0: g = 'frame'                                     # the tube chassis and roll hoop
    elif (c.y < -0.35 and d.x > 0.5) or (abs(c.x) > 0.2 and d.y > 0.9) or (c.y > 0.45 and d.x > 0.5): g = 'paint'   # nose, pods, rear bumper
    else: g = 'dark'
    groups.setdefault(g, []).append(o)
print('GROUPS', {k: len(v) for k, v in groups.items()}, 'WHEELS', {k: len(v) for k, v in wheels.items()})

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    m = bpy.data.materials.new(name); o.data.materials.clear(); o.data.materials.append(m)
    return o

out = {g: join(objs, g) for g, objs in groups.items()}
# the wheelbase's middle at the origin, on the ground
allmn = mathutils.Vector((1e9,) * 3); allmx = -allmn
wc = {}
for k, objs in wheels.items():
    o = join(objs, 'wheel_' + k); mn, mx, c, d = box(o); wc[k] = (o, c, d)
    allmn = mathutils.Vector(map(min, allmn, mn)); allmx = mathutils.Vector(map(max, allmx, mx))
yF = (wc['FL'][1].y + wc['FR'][1].y) / 2; yR = (wc['RL'][1].y + wc['RR'][1].y) / 2
shift = mathutils.Vector((0, -(yF + yR) / 2, -allmn.z))
for o in list(out.values()) + [w[0] for w in wc.values()]:
    o.location += shift
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True)
# each wheel's origin on its own axle (so it spins about it)
for k, (o, c, d) in wc.items():
    ctr = c + shift
    o.data.transform(mathutils.Matrix.Translation(-ctr)); o.location = ctr
    print('WHEEL', k, [round(x * SCALE, 3) for x in ctr], 'radius', round(d.z / 2 * SCALE, 3), 'width', round(d.x * SCALE, 3))
# the steering wheel's origin at its hub, turning about the column
sw = out.get('wheel')
if sw:
    mn, mx, c, d = box(sw); sw.data.transform(mathutils.Matrix.Translation(-c)); sw.location = c
    print('STEER', [round(x * SCALE, 3) for x in c])
for o in bpy.context.scene.objects:
    if o.type == 'MESH':
        o.scale = (SCALE,) * 3; o.location *= SCALE
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
mn = mathutils.Vector((1e9,) * 3); mx = -mn
for o in bpy.context.scene.objects:
    if o.type == 'MESH':
        a, b, _, _ = box(o); mn = mathutils.Vector(map(min, mn, a)); mx = mathutils.Vector(map(max, mx, b))
print('SIZE', [round(x, 3) for x in (mx - mn)], 'MIN', [round(x, 3) for x in mn])
# flat shading off: the source is smooth-shaded tubes
for o in bpy.context.scene.objects:
    if o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=False, export_apply=True, export_yup=True, export_normals=True, export_texcoords=False, export_materials='EXPORT')
