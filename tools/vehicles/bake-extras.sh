#!/bin/bash
# The v0.98 vehicles (the Audi R8, the VW T1 camper van) from source-assets/supplied/cars into www/vehicles/extras.*:
# the R8's binary FBX 6.1 to OBJ (fbxbin2obj.py: Blender reads only 7.1 and later) and its texture unpacked, the Blender
# stage (extras_blender.py), the R8's paint found where its red and blue textures differ, then the array bake
# (bake-sport-cars.py), as bake-trucks.sh does.
#   bash tools/vehicles/bake-extras.sh [blender]
set -e
cd "$(dirname "$0")/../.."
B=${1:-blender}
T=$(mktemp -d); W=$T/work; mkdir -p $W $T/r8
python3 -I tools/vehicles/fbxbin2obj.py source-assets/supplied/cars/Audi_R8_Low_Poly.fbx $T/r8/r8.obj
(cd $T/r8 && unzip -q -o "$OLDPWD/source-assets/supplied/cars/Audi_R8_Textures.zip")
cp source-assets/supplied/cars/vw_t1.obj $T/
"$B" -b --python tools/vehicles/extras_blender.py -- $T $W
python3 - "$W" "$T" <<'PY'
import importlib.util, sys, json, os
import numpy as np
from PIL import Image
W, T = sys.argv[1], sys.argv[2]
# the R8: its paint is wherever two of its colour textures differ (the rest, glass, lamps, grille, tyres, is shared)
d = dict(np.load(os.path.join(W, 'audir8.npz'))); cfg = json.load(open(os.path.join(W, 'audir8.json')))
A, B = (np.asarray(Image.open(os.path.join(T, p)).convert('RGB').resize((1024, 1024)), dtype=np.float32) for p in cfg['paintDiff'])
M = np.abs(A - B).sum(2) > 60
uv = d['UV'].reshape(-1, 3, 2).mean(1); px = (np.clip(uv[:, 0] % 1, 0, 0.999) * 1024).astype(int); py = (np.clip(1 - uv[:, 1] % 1, 0, 0.999) * 1024).astype(int)
paint = np.repeat(M[py, px], 3); K = d['K'].copy(); K[(K >= 0) & paint] = 3; d['K'] = K
np.savez_compressed(os.path.join(W, 'audir8.npz'), **d); print('audir8 paint triangles', int(paint.sum()) // 3, 'of', len(K) // 3)
# (Blender 4.0's split normals come out empty: smooth normals from the triangles, hard edges past 40 degrees kept)
def normals(name):
    d = dict(np.load(os.path.join(W, name + '.npz'))); N = d['N']
    if np.abs(N).sum(1).min() > 0.5: return
    P = d['P'].astype(np.float64); tri = P.reshape(-1, 3, 3); fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12; F = np.repeat(fn, 3, axis=0)
    _, grp = np.unique(np.round(P * 2000).astype(np.int64), axis=0, return_inverse=True); grp = grp.reshape(-1)
    order = np.argsort(grp, kind='stable'); bounds = np.flatnonzero(np.diff(grp[order])) + 1
    out = F.copy(); cos = np.cos(np.radians(40))
    for g in np.split(order, bounds):
        if len(g) < 2: continue
        f = F[g]; w = (f @ f.T) > cos; s = w @ f; out[g] = s / (np.linalg.norm(s, axis=1, keepdims=True) + 1e-12)
    d['N'] = out.astype(np.float32); np.savez_compressed(os.path.join(W, name + '.npz'), **d); print(name, 'normals rebuilt')
for nm in ('audir8', 'vwt1'): normals(nm)
spec = importlib.util.spec_from_file_location('bsc', 'tools/vehicles/bake-sport-cars.py'); m = importlib.util.module_from_spec(spec)
sys.argv = ['x', W, T]; spec.loader.exec_module(m)
m.main(NAMES=['audir8', 'vwt1'], CLS={'audir8': 'coupe', 'vwt1': 'van'}, SET='extras',
       SOURCE='Supplied by the project owner: Audi R8 (low poly) with its textures, Volkswagen T1 camper van (see docs/SOURCES.md)')
PY
rm -rf $T
