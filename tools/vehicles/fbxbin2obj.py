#!/usr/bin/env python3
"""A binary FBX (6.x or 7.x) to OBJ + MTL, for models Blender's FBX importer refuses ("Version 6100 unsupported, must be
7100 or later"): the Audi R8 (v0.98). Meshes only. In a 6.x file each Model of type "Mesh" carries its own geometry
(Vertices, PolygonVertexIndex: the last index of a polygon stored as -(i + 1), LayerElementUV and
LayerElementMaterial); in 7.x the geometry is a separate Geometry object joined to its Model in the Connections. Each
mesh is placed by its Model's Lcl Translation / Rotation (XYZ, degrees) / Scaling. Y up, as the FBX is (Blender's OBJ
import turns it to Z up). Every model becomes an OBJ object ("o"), each material a "usemtl".

  python3 tools/vehicles/fbxbin2obj.py in.fbx out.obj
"""
import math, os, struct, sys, zlib


def read(path):
    b = open(path, 'rb').read()
    assert b[:20] == b'Kaydara FBX Binary  ', 'not a binary FBX'
    ver = struct.unpack_from('<I', b, 23)[0]
    wide = ver >= 7500   # (64-bit node offsets from 7.5)

    def prop(o):
        t = chr(b[o]); o += 1
        if t == 'Y': return struct.unpack_from('<h', b, o)[0], o + 2
        if t == 'C': return b[o] != 0, o + 1
        if t == 'I': return struct.unpack_from('<i', b, o)[0], o + 4
        if t == 'F': return struct.unpack_from('<f', b, o)[0], o + 4
        if t == 'D': return struct.unpack_from('<d', b, o)[0], o + 8
        if t == 'L': return struct.unpack_from('<q', b, o)[0], o + 8
        if t in 'SR':
            n = struct.unpack_from('<I', b, o)[0]; o += 4; v = b[o:o + n]
            return (v.decode('utf-8', 'replace') if t == 'S' else v), o + n
        if t in 'fdlib':
            n, enc, ln = struct.unpack_from('<III', b, o); o += 12; raw = b[o:o + ln]; o += ln
            if enc == 1: raw = zlib.decompress(raw)
            fmt = {'f': 'f', 'd': 'd', 'l': 'q', 'i': 'i', 'b': 'b'}[t]
            return list(struct.unpack('<%d%s' % (n, fmt), raw[:n * struct.calcsize(fmt)])), o
        raise ValueError('property type ' + t)

    def node(o):
        if wide: end, nprops, plen = struct.unpack_from('<QQQ', b, o); o += 24
        else: end, nprops, plen = struct.unpack_from('<III', b, o); o += 12
        if end == 0: return None, o
        nl = b[o]; name = b[o + 1:o + 1 + nl].decode('ascii', 'replace'); o += 1 + nl
        props = []
        for _ in range(nprops): v, o = prop(o); props.append(v)
        kids = []
        null = 25 if wide else 13
        while o < end - null or (o < end and b[o:o + null] != b'\0' * null):
            k, o2 = node(o)
            if k is None: o = o2; break
            kids.append(k); o = o2
        return [name, props, kids], end

    top, o = [], 27
    while o < len(b) - 13:
        n, o2 = node(o)
        if n is None: break
        top.append(n); o = o2
    return ver, top


def child(n, name):
    for k in n[2]:
        if k[0] == name: return k
    return None


def kids(n, name): return [k for k in n[2] if k[0] == name]


def nums(n):
    """A node's numbers: one array property (7.x, and most 6.x), or (some 6.x writers) a property per number."""
    return n[1][0] if len(n[1]) == 1 and isinstance(n[1][0], list) else n[1]


def p70(model):
    """The Model's transform from its Properties60 (6.x) or Properties70 (7.x): Lcl Translation / Rotation / Scaling,
    and the Pre and Post rotations (3ds Max writes its Z-up as a PreRotation of -90 degrees about X)."""
    out = {'Lcl Translation': (0, 0, 0), 'Lcl Rotation': (0, 0, 0), 'Lcl Scaling': (1, 1, 1), 'PreRotation': (0, 0, 0), 'PostRotation': (0, 0, 0)}
    for blk in ('Properties60', 'Properties70'):
        P = child(model, blk)
        if not P: continue
        for p in P[2]:
            if p[1] and p[1][0] in out: out[p[1][0]] = tuple(float(x) for x in p[1][-3:])
    return out


def rot(e):
    """An XYZ Euler rotation (degrees) as a 3x3 matrix, R = Rz * Ry * Rx (x applied first)."""
    rx, ry, rz = (math.radians(a) for a in e)
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    return mm([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]], mm([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], [[1, 0, 0], [0, cx, -sx], [0, sx, cx]]))


def mm(A, B): return [[sum(A[i][k] * B[k][j] for k in range(3)) for j in range(3)] for i in range(3)]


def matrix(T):
    # world = T * Rpre * R * Rpost^-1 * S (no pivots: none of the supplied models use them)
    t, (sx, sy, sz) = T['Lcl Translation'], T['Lcl Scaling']
    Rp = rot(T['PostRotation']); RpT = [[Rp[j][i] for j in range(3)] for i in range(3)]
    R = mm(rot(T['PreRotation']), mm(rot(T['Lcl Rotation']), RpT))
    return lambda v: tuple(R[i][0] * v[0] * sx + R[i][1] * v[1] * sy + R[i][2] * v[2] * sz + t[i] for i in range(3))


def meshes(ver, top):
    objs = next(n for n in top if n[0] == 'Objects')
    conns = next((n for n in top if n[0] == 'Connections'), ['', [], []])
    if ver < 7000:
        # 6.x: names are strings ("Model::name"); geometry inside the Model; materials connected "OO", mat, model
        models = [m for m in kids(objs, 'Model') if len(m[1]) > 1 and m[1][1] == 'Mesh']
        nm = lambda s_: s_.split('\x00')[0].split('::')[-1]   # (binary names: "name\x00\x01Class"; ASCII-era ones "Class::name")
        mats = {m[1][0]: nm(m[1][0]) for m in kids(objs, 'Material')}
        order = {}
        for c in conns[2]:
            if c[0] == 'Connect' and c[1][0] == 'OO' and c[1][1] in mats: order.setdefault(c[1][2], []).append(mats[c[1][1]])
        for m in models: yield nm(m[1][0]), m, m, order.get(m[1][0], [])
    else:
        geos = {g[1][0]: g for g in kids(objs, 'Geometry')}
        models = {m[1][0]: m for m in kids(objs, 'Model')}
        mats = {m[1][0]: m[1][1].split('\x00')[0] for m in kids(objs, 'Material')}
        geo_of, mat_of = {}, {}
        for c in conns[2]:
            if c[0] != 'C' or c[1][0] != 'OO': continue
            a, bb = c[1][1], c[1][2]
            if a in geos and bb in models: geo_of[bb] = a
            if a in mats and bb in models: mat_of.setdefault(bb, []).append(mats[a])
        for mid, g in geo_of.items():
            yield models[mid][1][1].split('\x00')[0], models[mid], geos[g], mat_of.get(mid, [])


def layer(geo, name, key, idx):
    L = child(geo, name)
    if not L: return None
    data = nums(child(L, key)); I = child(L, idx)
    mapping = child(L, 'MappingInformationType')[1][0]; ref = child(L, 'ReferenceInformationType')[1][0]
    return data, (nums(I) if I else None), mapping, ref


def main(src, out):
    ver, top = read(src)
    base = os.path.splitext(out)[0]
    V, VT, lines, mtl = [], [], ['mtllib ' + os.path.basename(base) + '.mtl'], set()
    for name, model, geo, matnames in meshes(ver, top):
        P = nums(child(geo, 'Vertices')); PI = nums(child(geo, 'PolygonVertexIndex'))
        tf = matrix(p70(model))
        v0 = len(V); V += [tf(P[i:i + 3]) for i in range(0, len(P), 3)]
        uv = layer(geo, 'LayerElementUV', 'UV', 'UVIndex')
        mat = layer(geo, 'LayerElementMaterial', 'Materials', 'Materials')
        t0 = len(VT)
        if uv: VT += [uv[0][i:i + 2] for i in range(0, len(uv[0]), 2)]
        lines.append('o ' + name)
        poly, corner, cur, npoly = [], 0, None, 0

        def uvi(vi, c):
            data, I, mp, ref = uv
            if mp == 'ByPolygonVertex': j = I[c] if ref == 'IndexToDirect' else c
            else: j = I[vi] if ref == 'IndexToDirect' else vi
            return t0 + j + 1
        for raw in PI:
            poly.append((raw if raw >= 0 else ~raw, corner)); corner += 1
            if raw >= 0: continue
            # the polygon's material (ByPolygon, or AllSame)
            mi = 0
            if mat and matnames: arr = mat[0]; mi = arr[0] if mat[2] == 'AllSame' else arr[min(len(arr) - 1, npoly)]
            mname = matnames[mi] if matnames and mi < len(matnames) else 'default'
            if mname != cur: lines.append('usemtl ' + mname); cur = mname; mtl.add(mname)
            lines.append('f ' + ' '.join(f'{v0 + vi + 1}/{uvi(vi, c)}' if uv else f'{v0 + vi + 1}' for vi, c in poly))
            poly = []; npoly += 1
    with open(out, 'w') as f:
        f.write('\n'.join(f'v {x:.6f} {y:.6f} {z:.6f}' for x, y, z in V) + '\n')
        f.write('\n'.join(f'vt {u:.6f} {v:.6f}' for u, v in VT) + '\n')
        f.write('\n'.join(lines) + '\n')
    with open(base + '.mtl', 'w') as f:
        for m in sorted(mtl): f.write(f'newmtl {m}\nKd 0.8 0.8 0.8\n\n')
    print('fbx', ver, 'vertices', len(V), 'uvs', len(VT), 'materials', sorted(mtl))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
