# The BMX (Drive "Assets" folder, Bike (1).fbx): one of the four bikes in the file, without its wheels (the game draws
# and spins its own), in the game's vehicle frame (+X forward, +Y up, metres; ground at y = 0, the wheelbase centred),
# scaled to a 20-inch BMX. Frame faces are flagged paintable. Writes a JSON that bake-bmx.py packs into src/bmxModel.js.
#   blender -b --python tools/vehicles/bmx_blender.py -- "Bike (1).fbx" bmx.json
import bpy, bmesh, mathutils, json, sys
SRC, OUT = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=SRC)
S = 0.287; CY = 0.245
MAT = {'Black': ((0.02,0.02,0.022),0), 'Black Metal': ((0.03,0.028,0.028),0), 'Black Plastic': ((0.035,0.035,0.038),0), 'Blue': ((1,1,1),1),
       'Chain': ((0.22,0.22,0.23),0), 'Seat': ((0.025,0.025,0.027),0), 'Silver': ((0.62,0.63,0.65),0), 'Tire': ((0.03,0.03,0.03),0), 'Lilac': ((1,1,1),1), 'Red': ((1,1,1),1)}
pos=[]; nor=[]; col=[]; paint=[]
for o in bpy.context.scene.objects:
  if o.type!='MESH': continue
  ws=[o.matrix_world @ mathutils.Vector(v) for v in o.bound_box]; cx=sum(w.x for w in ws)/8
  if abs(cx) > 1.0 or 'Wheel' in o.name: continue
  bm=bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world); bmesh.ops.triangulate(bm, faces=bm.faces[:])
  mats=[m.name if m else 'Black' for m in o.data.materials]
  for f in bm.faces:
    c,pf = MAT.get(mats[f.material_index] if mats else 'Black', ((0.5,0.5,0.5),0))
    for lp in f.loops:
      v=lp.vert.co; n=(f.normal if not f.smooth else lp.vert.normal)
      pos += [-(v.y-CY)*S, (v.z+0.05)*S, -v.x*S]; nor += [-n.y, n.z, -n.x]; col += list(c); paint.append(pf)
  bm.free()
json.dump({'pos':pos,'nor':nor,'col':col,'paint':paint}, open(OUT,'w'))
print('VERTS', len(paint))
