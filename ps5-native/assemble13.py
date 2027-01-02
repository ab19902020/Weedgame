"""Puts the full-port Preview 13 title together from this repository: python3 ps5-native/assemble13.py <output folder>"""
import hashlib, io, shutil, sys, tempfile, zipfile
from pathlib import Path
root = Path(__file__).resolve().parent
www = root.parent / 'game/www'
work = Path(sys.argv[1]).resolve()
work.mkdir(parents=True, exist_ok=True)
dest = work / 'PPSA99199'
if dest.exists(): raise SystemExit(f'Keeping existing {dest}')
data = b''.join(p.read_bytes() for p in sorted((root / 'packages').glob('Preview13.overlay??')))
if hashlib.sha256(data).hexdigest() != (root / 'full/OVERLAY13.sha256').read_text().strip(): raise SystemExit('Damaged or incomplete Preview 13 overlay')
with tempfile.TemporaryDirectory(dir=work) as tmp, zipfile.ZipFile(io.BytesIO(data)) as z:
    folder, held, count = Path(tmp) / dest.name, set(z.namelist()), 0
    for line in (root / 'full/CONTENTS13.sha256').read_text().splitlines():
        digest, name = line.split('  ./', 1)
        if Path(name).is_absolute() or '..' in Path(name).parts: raise SystemExit(f'Bad name {name}')
        if name not in held and not name.startswith('assets/www/'): raise SystemExit(f'Missing {name}')
        target = folder / name
        target.parent.mkdir(parents=True, exist_ok=True)
        with (z.open(name) if name in held else (www / name.removeprefix('assets/www/')).open('rb')) as src, target.open('xb') as dst: shutil.copyfileobj(src, dst, 1 << 20)
        with target.open('rb') as f:
            if hashlib.file_digest(f, 'sha256').hexdigest() != digest: raise SystemExit(f'Verification failed for {name}')
        target.chmod(0o755)
        count += 1
    folder.rename(dest)
print('Verified all', count, 'Preview 13 files in', dest)
