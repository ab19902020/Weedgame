"""Reproduce the native Preview 12 title from the verified Preview 11 assets."""
import hashlib
import io
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

root = Path(__file__).resolve().parent
work = Path(sys.argv[1]).resolve()
work.mkdir(parents=True, exist_ok=True)
dest = work / 'PPSA99198'
if dest.exists():
    raise SystemExit(f'Keeping existing {dest}')
base = Path(sys.argv[2]).resolve() if len(sys.argv)>2 else work / 'PPSA99197'
if not base.is_dir() and len(sys.argv)==2:
    subprocess.run([sys.executable,root/'assemble11.py',work],check=True)
data = b''.join(p.read_bytes() for p in sorted((root/'packages').glob('Preview12.overlay??')))
if hashlib.sha256(data).hexdigest() != '03d5b01a2f5259afa051b0f3701eb4308eebb70fb911d05b33e2b69632970e9d':
    raise SystemExit('Damaged or incomplete Preview 12 overlay')
with tempfile.TemporaryDirectory(dir=work) as tmp, zipfile.ZipFile(io.BytesIO(data)) as z:
    folder = Path(tmp)/dest.name
    lines = (root/'parity/CONTENTS12.sha256').read_text().splitlines()
    if len(lines)!=20:
        raise ValueError('Missing file hashes')
    for line in lines:
        digest, name = line.split('  ./')
        if Path(name).is_absolute() or '..' in Path(name).parts:
            raise ValueError(name)
        target = folder/name
        target.parent.mkdir(parents=True, exist_ok=True)
        with (z.open(name) if name in z.namelist() else (base/name).open('rb')) as src, target.open('xb') as dst:
            shutil.copyfileobj(src,dst,1024*1024)
        with target.open('rb') as stream:
            if hashlib.file_digest(stream,'sha256').hexdigest()!=digest:
                raise ValueError(f'Verification failed for {name}')
        target.chmod(0o755)
    folder.rename(dest)
print('Verified all 20 Preview 12 files',dest.name)
