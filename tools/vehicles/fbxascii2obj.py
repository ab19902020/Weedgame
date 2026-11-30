#!/usr/bin/env python3
"""An ASCII FBX (7.x) to OBJ + MTL, for models Blender's FBX importer refuses ("ASCII FBX files are not supported"):
the Jeep Renegade. Meshes only: each Geometry's vertices, polygons (the last index of a polygon is stored as
-(i + 1)), its UVs (ByPolygonVertex, Direct or IndexToDirect) and per-polygon materials, placed by its Model's
Lcl Translation / Rotation (XYZ, degrees) / Scaling, as the Connections section links them. Y up, as the FBX is
(Blender's OBJ import turns it to Z up).

  python3 tools/vehicles/fbxascii2obj.py in.fbx out.obj
"""
import math, os, re, sys


def parse(text):
    """The FBX node tree as nested [name, props(str), children] lists."""
    root = ['root', '', []]; stack = [root]
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith(';'): continue
        if line == '}': stack.pop(); continue
        m = re.match(r'^([A-Za-z0-9_]+):\s*(.*?)\s*(\{)?$', line)
        if not m:
            # a continuation line of a long number list ("a: 1,2,\n 3,4")
            node = stack[-1][2][-1] if stack[-1][2] else None
            if node is not None: node[1] += line
            continue
        node = [m.group(1), m.group(2), []]
        stack[-1][2].append(node)
        if m.group(3): stack.append(node)
    return root


def child(n, name):
    for c in n[2]:
        if c[0] == name: return c
    return None


def nums(n):
    a = child(n, 'a')
    s = a[1] if a else n[1]
    return [float(x) for x in s.replace('\n', '').split(',') if x.strip()]


def props70(n):
    out = {}
    p = child(n, 'Properties70')
    for c in (p[2] if p else []):
        parts = [x.strip().strip('"') for x in c[1].split(',')]
        out[parts[0]] = parts[4:]
    return out


def mat_rows(t, r, s):
    rx, ry, rz = (math.radians(float(v)) for v in r)
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    # R = Rz * Ry * Rx (FBX's default XYZ order applies X first)
    R = [[cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx],
         [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx],
         [-sy, cy * sx, cy * cx]]
    sc = [float(v) for v in s]; tr = [float(v) for v in t]
    return lambda p: tuple(sum(R[i][j] * p[j] * sc[j] for j in range(3)) + tr[i] for i in range(3))


def main(src, out):
    root = parse(open(src, encoding='utf-8', errors='replace').read())
    objects = child(root, 'Objects')
    geoms, models, mats, texs = {}, {}, {}, {}
    for n in objects[2]:
        oid = n[1].split(',')[0].strip()
        name = n[1].split(',')[1].strip().strip('"').split('::')[-1] if ',' in n[1] else ''
        if n[0] == 'Geometry': geoms[oid] = n
        elif n[0] == 'Model': models[oid] = (name, n)
        elif n[0] == 'Material': mats[oid] = (name, n)
        elif n[0] == 'Texture':
            fn = child(n, 'FileName'); texs[oid] = fn[1].strip('"') if fn else ''
    links = []
    for c in child(root, 'Connections')[2]:
        parts = [x.strip().strip('"') for x in c[1].split(',')]
        if len(parts) >= 3: links.append((parts[1], parts[2]))
    geom_model = {a: b for a, b in links if a in geoms and b in models}
    model_mats = {}
    for a, b in links:
        if a in mats and b in models: model_mats.setdefault(b, []).append(a)
    mat_tex = {b: texs[a] for a, b in links if a in texs and b in mats}
    base = os.path.splitext(out)[0]
    with open(base + '.mtl', 'w') as f:
        for mid, (name, n) in mats.items():
            P = props70(n); d = P.get('DiffuseColor', ['0.7', '0.7', '0.7'])
            f.write(f'newmtl {name}\nKd {d[0]} {d[1]} {d[2]}\n')
            if mid in mat_tex: f.write(f'map_Kd {mat_tex[mid].replace(chr(92), "/")}\n')
    o = open(out, 'w'); o.write(f'mtllib {os.path.basename(base)}.mtl\n')
    vbase = tbase = 1
    for gid, g in geoms.items():
        mid = geom_model.get(gid); name, mn = models.get(mid, ('mesh', None))
        P = props70(mn) if mn else {}
        xf = mat_rows(P.get('Lcl Translation', [0, 0, 0]), P.get('Lcl Rotation', [0, 0, 0]), P.get('Lcl Scaling', [1, 1, 1]))
        V = nums(child(g, 'Vertices')); I = [int(x) for x in nums(child(g, 'PolygonVertexIndex'))]
        uvl = child(g, 'LayerElementUV'); UV, UVI = [], None
        if uvl:
            UV = nums(child(uvl, 'UV'))
            if child(uvl, 'UVIndex'): UVI = [int(x) for x in nums(child(uvl, 'UVIndex'))]
        mel = child(g, 'LayerElementMaterial'); MI = [int(x) for x in nums(child(mel, 'Materials'))] if mel and child(mel, 'Materials') else [0]
        all_same = mel is None or 'AllSame' in (child(mel, 'MappingInformationType') or ['', ''])[1]
        mlist = [mats[m][0] for m in model_mats.get(mid, [])] or ['default']
        o.write(f'o {name}_{gid}\n')
        for k in range(0, len(V), 3): x, y, z = xf((V[k], V[k + 1], V[k + 2])); o.write(f'v {x:.6f} {y:.6f} {z:.6f}\n')
        nuv = len(UV) // 2
        for k in range(nuv): o.write(f'vt {UV[k * 2]:.6f} {UV[k * 2 + 1]:.6f}\n')
        poly, corner, pi, cur = [], 0, 0, None
        for idx in I:
            last = idx < 0; vi = -idx - 1 if last else idx
            ti = (UVI[corner] if UVI else corner) if nuv else None
            poly.append((vi, ti)); corner += 1
            if last:
                m = mlist[min(len(mlist) - 1, MI[0] if all_same else MI[min(pi, len(MI) - 1)])]
                if m != cur: o.write(f'usemtl {m}\n'); cur = m
                o.write('f ' + ' '.join(f'{v + vbase}/{t + tbase}' if t is not None else f'{v + vbase}' for v, t in poly) + '\n')
                poly = []; pi += 1
        vbase += len(V) // 3; tbase += nuv
    o.close()
    print('meshes', len(geoms), 'materials', [m[0] for m in mats.values()], 'textures', list(texs.values()))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
