# re-encode a GLB's images at most `size` px square, JPEG quality 85, rebuilding the binary chunk. The colour map's
# pure black gaps between its islands (Tripo's atlas) filled from the nearest island first: shrunk and mipmapped, they
# bled in as dark specks along every seam
import json, struct, sys, io
from PIL import Image
src, out, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
FILL = '--no-fill' not in sys.argv   # (a texture recoloured near black: filled before, tripo_recolour.py)
# --colour <png>: the colour map replaced with this one (a kidnapper's recoloured tracksuit)
COLOUR = sys.argv[sys.argv.index('--colour') + 1] if '--colour' in sys.argv else None
b = open(src, 'rb').read()
L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L])
bo = 20 + L; BL = struct.unpack('<I', b[bo:bo + 4])[0]; bin_ = b[bo + 8:bo + 8 + BL]
views = j['bufferViews']; new = {}
colour = {j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source'] for m in j.get('materials', []) if m.get('pbrMetallicRoughness', {}).get('baseColorTexture')}
for k, im in enumerate(j.get('images', [])):
    v = views[im['bufferView']]; raw = bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    I = Image.open(io.BytesIO(raw)); print('image', I.size, I.mode, len(raw))
    if COLOUR and k in colour: I = Image.open(COLOUR); print('  colour from', COLOUR)
    if k in colour and FILL:
        import numpy as np
        from scipy import ndimage
        A = np.asarray(I.convert('RGB')); gap = A.max(-1) < 6
        if gap.any() and gap.mean() < 0.3:
            # (grown a couple of pixels: the texels next to a gap are half black already)
            gap = ndimage.binary_dilation(gap, iterations=2)
            idx = ndimage.distance_transform_edt(gap, return_distances=False, return_indices=True)
            A = A[idx[0], idx[1]]; I = Image.fromarray(A); print('  filled', round(gap.mean(), 4))
    if max(I.size) > size: I = I.resize((size, size), Image.LANCZOS)
    o = io.BytesIO(); I.convert('RGB').save(o, 'JPEG', quality=85); new[im['bufferView']] = o.getvalue(); im['mimeType'] = 'image/jpeg'
blob = bytearray()
for i, v in enumerate(views):
    data = new.get(i) or bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    while len(blob) % 4: blob.append(0)
    v['byteOffset'] = len(blob); v['byteLength'] = len(data); blob += data
while len(blob) % 4: blob.append(0)
j['buffers'][0]['byteLength'] = len(blob)
js = json.dumps(j, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob)
open(out, 'wb').write(glb); print('out', len(glb))
