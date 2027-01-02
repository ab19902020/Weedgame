"""Makes the Preview 14 overlay from a finished console build: package14.py <PPSA99200 from build-ps5.sh> <run folder from build-host.sh> <licences file>
The game's own files are taken from game/www when the title is assembled, so the overlay holds only what the port adds."""
import hashlib, io, sys, zipfile
from pathlib import Path
root = Path(__file__).resolve().parent
title, run, licences = (Path(p).resolve() for p in sys.argv[1:4])
files = {f.relative_to(title).as_posix(): f for f in title.rglob('*') if f.is_file() and f.name != 'about.txt'}
for name in ['app.mjs', 'worker.mjs', 'rapier.js', 'web.js', 'worker-web.js']: files['assets/' + name] = run / name
for f in (root / 'full/fonts').iterdir(): files['assets/fonts/' + f.name] = f
for f in (run / 'cache').iterdir(): files['assets/cache/' + f.name] = f
files['assets/LICENCES.txt'] = licences
if not {'eboot.bin', 'sce_module/libc.prx', 'sce_sys/param.json', 'assets/cache/network.json', 'assets/cache/bake.json'} <= set(files): raise SystemExit('The build is incomplete')
buf, lines = io.BytesIO(), {}
with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for name in sorted(files):
        data = files[name].read_bytes()
        z.writestr(zipfile.ZipInfo(name), data, zipfile.ZIP_DEFLATED, 9)
        lines[name] = hashlib.sha256(data).hexdigest()
www = root.parent / 'game/www'
for f in www.rglob('*'):
    if f.is_file(): lines['assets/www/' + f.relative_to(www).as_posix()] = hashlib.sha256(f.read_bytes()).hexdigest()
data, size = buf.getvalue(), 4 << 20
for old in (root / 'packages').glob('Preview14.overlay??'): old.unlink()
for i in range(0, len(data), size): (root / f'packages/Preview14.overlay{i // size:02d}').write_bytes(data[i:i + size])
text = ''.join(f'{lines[n]}  ./{n}\n' for n in sorted(lines))
(root / 'full/CONTENTS14.sha256').write_text(text)
(root / 'full/OVERLAY14.sha256').write_text(hashlib.sha256(data).hexdigest() + '\n')
print(f'{len(files)} files in the overlay, {len(data) / 1e6:.1f} MB, {len(lines)} in the title')
