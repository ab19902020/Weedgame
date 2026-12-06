# Split a bike's tyres and rims off into wheel_f / wheel_r (glbBikes.js spins them), as tools/props/meshy_game.py does
# for the dirt bikes. The bike's mesh: length along Blender Y with its front at -Y, x across, the tyres on z = 0.
# Returns the wheel objects, each placed at its axle.
import bpy, bmesh, math
from mathutils import Vector


def split_wheels(ob, half_width=0.085):
    me = ob.data
    vs = [v.co.copy() for v in me.vertices]
    lo = Vector([min(c[i] for c in vs) for i in range(3)]); hi = Vector([max(c[i] for c in vs) for i in range(3)])
    L = hi.y - lo.y
    hubs = {}
    for name, sel in (('wheel_f', lambda c: c.y < lo.y + L * 0.38), ('wheel_r', lambda c: c.y > hi.y - L * 0.38)):
        pts = [c for c in vs if sel(c) and c.z < 0.8]
        # the contact patch gives the axle's position along; the tyre's outer edge at axle height gives the radius
        zb = min(c.z for c in pts if abs(c.x) < 0.07)
        ys = [c.y for c in pts if c.z < zb + 0.025 and abs(c.x) < 0.07]
        cy = sum(ys) / len(ys)
        r = 0.33
        for _ in range(4):
            band = [c.y for c in pts if abs(c.z - zb - r) < 0.04 and abs(c.x) < 0.07]
            if not band: break
            r = (cy - min(band)) if name == 'wheel_f' else (max(band) - cy)
        hubs[name] = (cy, zb + r, r)
        print('WHEEL', name, 'centre y', round(cy, 3), 'z', round(zb + r, 3), 'r', round(r, 3), flush=True)
    bm = bmesh.new(); bm.from_mesh(me)
    out = []
    for name, (cy, cz, r) in hubs.items():
        faces = [f for f in bm.faces if all(abs(v.co.x) < half_width and 0.45 * r < math.hypot(v.co.y - cy, v.co.z - cz) < r * 1.06 for v in f.verts)]
        nb = bmesh.new(); vm = {}
        pairs = []
        for f in faces:
            nv = []
            for v in f.verts:
                if v not in vm: vm[v] = nb.verts.new(v.co - Vector((0, cy, cz)))
                nv.append(vm[v])
            try:
                nf = nb.faces.new(nv); nf.material_index = f.material_index; nf.smooth = f.smooth; pairs.append((f, nf))
            except ValueError: pass
        uvl = bm.loops.layers.uv.active
        if uvl:
            nuv = nb.loops.layers.uv.new('UVMap')
            for f, nf in pairs:
                for l, nl in zip(f.loops, nf.loops): nl[nuv].uv = l[uvl].uv
        wm = bpy.data.meshes.new(name); nb.to_mesh(wm); nb.free()
        for m in me.materials: wm.materials.append(m)
        wo = bpy.data.objects.new(name, wm); bpy.context.scene.collection.objects.link(wo); wo.location = (0, cy, cz)
        out.append(wo)
        bmesh.ops.delete(bm, geom=faces, context='FACES')
        print('WHEEL', name, 'faces', len(faces), flush=True)
    bm.to_mesh(me); bm.free()
    return out
