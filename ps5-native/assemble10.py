"""Reproduce the native Preview 10 title from the verified Preview 09 assets."""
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
dest = work / 'PPSA99196'
if dest.exists():
    raise SystemExit(f'Keeping existing {dest}')
base = Path(sys.argv[2]).resolve() if len(sys.argv)>2 else work / 'PPSA99195'
if not base.is_dir() and len(sys.argv)==2:
    subprocess.run([sys.executable,root/'assemble09.py',work],check=True)
data = b''.join(p.read_bytes() for p in sorted((root/'packages').glob('Preview10.overlay??')))
if hashlib.sha256(data).hexdigest() != '2e5a17f85a4c79b4d9f3355cd60431f90460f11af3403b3a7948caf7a259ca28':
    raise SystemExit('Damaged or incomplete Preview 10 overlay')
with tempfile.TemporaryDirectory(dir=work) as tmp, zipfile.ZipFile(io.BytesIO(data)) as z:
    folder = Path(tmp)/dest.name
    lines = (root/'parity/CONTENTS10.sha256').read_text().splitlines()
    if len(lines)!=18:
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
print('Verified all 18 Preview 10 files',dest.name)
