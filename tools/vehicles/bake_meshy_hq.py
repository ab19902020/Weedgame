#!/usr/bin/env python3
"""Stage 2 of the Meshy cars' bake (v1.3.4): the arrays tools/vehicles/meshycars_blender.py wrote (already in the
game's frame) into www/vehicles/meshycars.bin / .json, the same layout as the other car sets (vehicles.js loadSet),
with each car's own maps beside them instead of a quarter of a shared atlas:
  meshycars_<name>.jpg     base colour, 2048
  meshycars_<name>_n.jpg   normal map (tangent space, read without tangents: vehicles.js), 1024
  meshycars_<name>_mr.jpg  metallic-roughness (green roughness, blue metalness, as glTF; red the windows, v1.3.6), 1024
and a light body for each car (its 'far' entry) that the renderer draws beyond its far-LOD distance. A car with more
than 65,535 vertices makes the set's indices 32-bit (layout.index.type 'u32').

  python3 tools/vehicles/bake_meshy_hq.py <work dir> [out dir]
"""
import json, os, sys
import numpy as np
from PIL import Image

WORK = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', '..', 'www', 'vehicles')
SET = 'meshycars'
NAMES = ['hyperw16', 'lux_saloon', 'lux_tourer', 'orange_super']
CLS = {'hyperw16': 'coupe', 'lux_saloon': 'saloon', 'lux_tourer': 'coupe', 'orange_super': 'coupe'}
SOURCE = "Generated with Meshy (Meshy-6, PBR textures) through the project owner's Meshy account: three from text prompts, the orange supercar supplied by the owner (see docs/SOURCES.md)"
# (v1.5.3) the emergency services' set: python3 bake_meshy_hq.py <work> <out> services
if len(sys.argv) > 3 and sys.argv[3] == 'services':
    SET = 'services'
    NAMES = ['police', 'policevan', 'ambulance']
    CLS = {'police': 'suv', 'policevan': 'van', 'ambulance': 'van'}
    SOURCE = "The project owner's Meshy AI models (source-assets/incoming/meshy-ai): a police SUV, a police van and a box ambulance, in their own liveries"
# (v1.7.16) the F1 car: python3 bake_meshy_hq.py <work> <out> f1
if len(sys.argv) > 3 and sys.argv[3] == 'f1':
    SET = 'f1car'
    NAMES = ['f1']
    CLS = {'f1': 'coupe'}
    SOURCE = "The project owner's Meshy F1 car (source-assets/supplied/meshy/f1_car.glb); its cyan livery takes each car's own paint"
# (v1.7.18) the second F1 car: python3 bake_meshy_hq.py <work> <out> f1b
if len(sys.argv) > 3 and sys.argv[3] == 'f1b':
    SET = 'f1car2'
    NAMES = ['f1b']
    CLS = {'f1b': 'coupe'}
    SOURCE = "The project owner's second Meshy F1 car (source-assets/supplied/meshy/f1_race_car.glb.xz)"


# (v1.7.17-18) the F1 cars' paint references: the first car's cyan livery, the second's white panels
PAINT = {'f1': [0.157, 0.733, 0.769], 'f1b': [0.86, 0.87, 0.89]}


def merge(P, N, UV, T):
    """corners that are the same vertex (place, normal, texture coordinate and part) made one"""
    key = np.c_[np.round(P * 2000), np.round(N * 60), np.round(UV * 16000), T].astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    return P[first], N[first], UV[first], T[first], inv.reshape(-1).astype(np.int64)


def main():
    out_P, out_N, out_UV, out_T, out_I, meta = [], [], [], [], [], []
    vbase = ibase = 0
    big = False

    def add(name, tag):
        nonlocal vbase, ibase, big
        d = np.load(os.path.join(WORK, name + tag + '.npz'))
        P, N, UVs, K = d['P'].astype(np.float64), d['N'].astype(np.float64), d['UV'].astype(np.float64), d['K'].astype(np.int64)
        assert len(P) % 3 == 0
        # (normals facing out of their triangle's front)
        tri = P.reshape(-1, 3, 3); fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        Nl = N.reshape(-1, 3, 3); bad = (Nl * fn[:, None, :]).sum(2) < 0; Nl[bad] *= -1; N = Nl.reshape(-1, 3)
        uv = np.c_[np.clip(UVs[:, 0] % 1.0, 0.0005, 0.9995), np.clip(1 - UVs[:, 1] % 1.0, 0.0005, 0.9995)]
        Pv, Nv, UVv, Tv, I = merge(P, N, uv, K)
        nv = len(Pv); big |= nv > 65535
        e = dict(vStart=vbase, vCount=nv, iStart=ibase, iCount=len(I))
        out_P.append(Pv); out_N.append(Nv); out_UV.append(UVv); out_T.append(Tv); out_I.append(I)
        vbase += nv; ibase += len(I)
        return e, Pv

    for name in NAMES:
        cfg = json.load(open(os.path.join(WORK, name + '.json')))
        if name in PAINT: cfg['paint'] = PAINT[name]   # (v1.7.19: the colour the game repaints, measured off the texture)
        near, Pv = add(name, '')
        far, _ = add(name, '_far')
        L = float(np.ptp(Pv[:, 0])); Wd = float(np.ptp(Pv[:, 2])); H = float(Pv[:, 1].max())
        g = cfg['wheels']
        tex = f'{SET}_{name}.jpg'; ntex = f'{SET}_{name}_n.jpg'; mrtex = f'{SET}_{name}_mr.jpg'
        im = Image.open(os.path.join(WORK, cfg['tex'])).convert('RGB')
        if max(im.size) > 2048: im = im.resize((2048, 2048), Image.LANCZOS)   # (the services' 4096 maps: 2048 is plenty)
        im.save(os.path.join(OUT, tex), quality=88, optimize=True)
        Image.open(os.path.join(WORK, cfg['ntex'])).convert('RGB').resize((1024, 1024), Image.LANCZOS).save(os.path.join(OUT, ntex), quality=92, subsampling=0, optimize=True)
        Image.open(os.path.join(WORK, cfg['mrtex'])).convert('RGB').resize((1024, 1024), Image.LANCZOS).save(os.path.join(OUT, mrtex), quality=92, subsampling=0, optimize=True)
        meta.append(dict(name=name, cls=CLS[name], L=round(L, 3), W=round(Wd, 3), H=round(H, 3), wb=g['wb'], wr=g['r'], wx=g['wx'], track=g['track'],
                         paint=cfg['paint'], full=SET != 'services', tex=tex, ntex=ntex, mrtex=mrtex, glassMap=True, **near, far=far))
        print('%-11s L %.2f W %.2f H %.2f wb %.2f wr %.2f wx %+.2f track %.2f  near %d tris %d verts, far %d tris' % (
            name, L, Wd, H, g['wb'], g['r'], g['wx'], g['track'], near['iCount'] // 3, near['vCount'], far['iCount'] // 3))
    P = np.concatenate(out_P).astype(np.float32); N = np.concatenate(out_N); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    Nq = np.c_[np.clip(np.round(N * 127), -127, 127), np.zeros(len(N))].astype(np.int8)
    UV = np.clip(np.round(np.concatenate(out_UV) * 65535), 0, 65535).astype(np.uint16)
    T = np.concatenate(out_T).astype(np.uint8); I = np.concatenate(out_I).astype(np.uint32 if big else np.uint16)
    layout = {}; data = b''; off = 0
    for k, arr in [('position', P), ('normal', Nq), ('uv', UV), ('part', T), ('index', I)]:
        bts = arr.tobytes(); layout[k] = dict(offset=off, bytes=len(bts)); data += bts; off += len(bts); pad = (-off) % 4; data += b'\0' * pad; off += pad
    if big: layout['index']['type'] = 'u32'
    open(os.path.join(OUT, SET + '.bin'), 'wb').write(data)
    json.dump(dict(source=SOURCE, vertices=int(vbase), indices=int(ibase), layout=layout, cars=meta), open(os.path.join(OUT, SET + '.json'), 'w'), indent=1)
    old = os.path.join(OUT, SET + '.jpg')
    if os.path.exists(old): os.remove(old)   # (the v1.3.3 shared atlas: each car has its own maps now)
    print('wrote', len(data) // 1024, 'KB,', 'u32' if big else 'u16', 'indices')


if __name__ == '__main__':
    main()
