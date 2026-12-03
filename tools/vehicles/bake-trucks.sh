#!/bin/bash
# The v0.95 vehicles (the Fuso Canter as the armoured cash truck's cab, the Bentley Mulsanne) from
# source-assets/supplied/cars into www/vehicles/trucks.*: unpack, Blender stage (trucks_blender.py), the truck's box
# end cut away and the Bentley's paint taken from its body mask, then the array bake (bake-sport-cars.py).
#   bash tools/vehicles/bake-trucks.sh [blender]
set -e
cd "$(dirname "$0")/../.."
B=${1:-blender}
T=$(mktemp -d); W=$T/work; mkdir -p $W $T/canter $T/Bentley
(cd $T/canter && unar -q -f "$OLDPWD/source-assets/supplied/cars/canter.rar" >/dev/null)
cp source-assets/supplied/cars/Bentley_Mulsanne.fbx $T/
(cd $T/Bentley && unzip -q -o "$OLDPWD/source-assets/supplied/cars/Bentley_Mulsanne_Textures.zip")
"$B" -b --python tools/vehicles/trucks_blender.py -- $T $W
python3 - "$W" "$T" <<'PY'
import importlib.util, sys, json, os
import numpy as np
from PIL import Image
W, T = sys.argv[1], sys.argv[2]
# the truck: everything behind the new back of the chassis goes (the shutter box's frame ends), and its length is as cut
d = dict(np.load(os.path.join(W, 'cashtruck.npz'))); cfg = json.load(open(os.path.join(W, 'cashtruck.json')))
tri = d['P'].reshape(-1, 3, 3).mean(1); keep = np.repeat(tri[:, 0] >= cfg['cutRear'], 3)
d = {k: v[keep] for k, v in d.items()}; d['P'][:, 0] = np.maximum(d['P'][:, 0], cfg['cutRear']); body = d['K'] >= 0   # (long rails and guards: cut square)
cfg['length'] = float(np.ptp(d['P'][body, 0])); np.savez_compressed(os.path.join(W, 'cashtruck.npz'), **d); json.dump(cfg, open(os.path.join(W, 'cashtruck.json'), 'w'))
# the Bentley: its paint is where the body mask is white (the rest of its texture: glass, chrome, lamps, tyres)
d = dict(np.load(os.path.join(W, 'bentley.npz'))); cfg = json.load(open(os.path.join(W, 'bentley.json')))
M = np.asarray(Image.open(os.path.join(T, cfg['paintMask'])).convert('L').resize((1024, 1024))) / 255.0
uv = d['UV'].reshape(-1, 3, 2).mean(1); px = (np.clip(uv[:, 0] % 1, 0, 0.999) * 1024).astype(int); py = (np.clip(1 - uv[:, 1] % 1, 0, 0.999) * 1024).astype(int)
paint = np.repeat(M[py, px] > 0.5, 3); K = d['K'].copy(); K[(K >= 0) & paint] = 3; d['K'] = K
np.savez_compressed(os.path.join(W, 'bentley.npz'), **d); print('bentley paint triangles', int(paint.sum()) // 3, 'of', len(K) // 3)
# (Blender before 4.1 leaves split normals empty unless asked: where they came out zero, smooth normals from the
# triangles, averaged over each corner's neighbours that meet it at under 40 degrees, so hard edges stay hard)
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
for nm in ('cashtruck', 'bentley'): normals(nm)
# the Canter's triangles face either way (its source mixes windings): every one gets a twin facing the other way, so
# the cab is solid from outside and in (the copy lit with its own, flipped normal)
d = dict(np.load(os.path.join(W, 'cashtruck.npz'))); r = np.arange(len(d['K'])).reshape(-1, 3)[:, [0, 2, 1]].reshape(-1)
d = {k: np.concatenate([v, -v[r] if k == 'N' else v[r]]) for k, v in d.items()}; np.savez_compressed(os.path.join(W, 'cashtruck.npz'), **d)
spec = importlib.util.spec_from_file_location('bsc', 'tools/vehicles/bake-sport-cars.py'); m = importlib.util.module_from_spec(spec)
sys.argv = ['x', W, T]; spec.loader.exec_module(m)
m.main(NAMES=['cashtruck', 'bentley'], CLS={'cashtruck': 'van', 'bentley': 'saloon'}, SET='trucks',
       SOURCE='Supplied by the project owner: Mitsubishi Fuso Canter (cab and chassis), Bentley Mulsanne with its textures (see docs/SOURCES.md)')
PY
rm -rf $T
