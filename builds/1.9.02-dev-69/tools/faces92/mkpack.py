"""mkpack.py MAKER_DIR OUT_WWW [address]: the character maker for the game folder.
Program, small libraries, thumbs and licences go beside the page (they are in the app); the big data goes packed into maker/pack (website and
download only). files.js gets the list: name -> [packed size, short hash, 1 when gzip]. Run again with the address of the pushed pack folder."""
import sys, os, gzip, hashlib, json, shutil
M, W, URL = sys.argv[1], sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else ''); O = os.path.join(W, 'maker'); P = os.path.join(O, 'pack')
PEOPLE = [p['id'] for p in json.load(open(M + '/assets/people/index.json'))]
A = ['human.json', 'human.bin', 'env/index.json', 'env/office.bin', 'env/office_room.bin', 'env/office_room.webp', 'env/office_floor.webp', 'people/index.json', 'garments/index.json', 'cloth/nedo.bin']
A += ['tex/' + f for f in ('skin_verts.png skin_micro.png skin_masks.png skin_masks2.png skin_wrinkles.png skin_body.png skin_bake.bin eye_iris.jpg eye_sclera.jpg eye_light.png eye_data.json mouth_detail.jpg mouth_teeth.bin cloth_denim.png cloth_jersey.png cloth_rib.png cloth_fleece.png cloth_leather.png cloth_poplin.png').split()]
A += ['garments/' + f for f in ('tee.jpg tee.bin tee_sim.bin jeans.jpg jeans.bin sneakers.bin').split()]
A += ['photo/' + f for f in sorted(os.listdir(M + '/assets/photo'))]
for p in PEOPLE: A += ['people/%s/%s' % (p, f) for f in sorted(os.listdir(M + '/assets/people/' + p))]
A = ['assets/' + a for a in A] + ['vendor/mediapipe/vision_wasm_internal.wasm', 'vendor/onnxruntime/ort-wasm-simd-threaded.wasm']
shutil.rmtree(P, ignore_errors=True); L = {}; tot = {}
for a in A:
    b = open(os.path.join(M, a), 'rb').read(); z = gzip.compress(b, 9, mtime=0); g = int(len(z) < len(b) * .97); d = z if g else b; f = os.path.join(P, a + ('.gz' if g else '')); os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'wb').write(d)
    L[a] = [len(d), hashlib.sha256(d).hexdigest()[:10], g]; k = a.split('/')[1] if a.startswith('assets/') else 'vendor'; tot[k] = tot.get(k, 0) + len(d)
keep = ['index.html', 'maker.css', 'net.js', 'maker.js', 'LICENSES.txt', 'vendor/meshopt_simplifier.js', 'vendor/mediapipe/vision_bundle.js', 'vendor/mediapipe/vision_wasm_internal.js', 'vendor/mediapipe/LICENSE', 'vendor/onnxruntime/ort.wasm.min.js', 'vendor/onnxruntime/ort-wasm-simd-threaded.js', 'vendor/onnxruntime/LICENSE', 'vendor/onnxruntime/ThirdPartyNotices.txt']
for d, _, fs in os.walk(M + '/src'): keep += [os.path.relpath(os.path.join(d, f), M) for f in fs if f.endswith('.js')]
keep += ['thumbs/' + f for f in sorted(os.listdir(M + '/thumbs'))]
for f in keep: os.makedirs(os.path.dirname(os.path.join(O, f)) or O, exist_ok=True); shutil.copyfile(os.path.join(M, f), os.path.join(O, f))
json_ = json.dumps(L, separators=(',', ':')); open(O + '/files.js', 'w').write("self.MAKER_FILES = { from: %s, list: %s };\n" % (json.dumps(URL), json_))
print({k: round(v / 1e6, 2) for k, v in tot.items()}, 'all', round(sum(tot.values()) / 1e6, 1), 'MB; app part', round(sum(os.path.getsize(os.path.join(O, f)) for f in keep) / 1e6, 2), 'MB raw')
# every fixed file name that the program asks for must be in the list (one was forgotten once, and the photo route failed for everybody)
import re
names = set(os.path.basename(a) for a in A) | set(os.path.basename(k) for k in keep); miss = set()
for d, _, fs in os.walk(M + '/src'):
    for f in fs:
        if f.endswith('.js'):
            for n in re.findall(r"""['"`/]([a-z0-9_-]{3,}\.(?:bin|jpg|png|webp|onnx|tflite|wasm|json))['"`]""", open(os.path.join(d, f), errors='replace').read()):
                if n not in names: miss.add(n + ' (' + f + ')')
print('NOT PACKED but named in the program:', sorted(miss) or 'none')
