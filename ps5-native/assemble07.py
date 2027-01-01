"""Build Preview 07 from a Preview 06 folder or the original branch assets."""
from pathlib import Path
import hashlib, io, shutil, subprocess, sys, tempfile, zipfile

root = Path(__file__).resolve().parent
work = Path(sys.argv[1]).resolve()
work.mkdir(parents=True, exist_ok=True)
destination = work/'PPSA99193'
if destination.exists():
    raise SystemExit(f'Keeping existing {destination}')
base = Path(sys.argv[2]).resolve() if len(sys.argv)>2 else work/'PPSA99192'
if not base.exists() and len(sys.argv)==2:
    subprocess.run([sys.executable,root/'assemble06.py',work],check=True)
patch = b''.join(p.read_bytes() for p in sorted((root/'packages').glob('Preview07.overlay??')))
if hashlib.sha256(patch).hexdigest()!='ef5d85b9c348514b43f48e2fe483226c8b6d1ae4e8f3b56314dcc598d6d29ebf':
    raise SystemExit('Incomplete or modified Preview 07 overlay')
with tempfile.TemporaryDirectory(dir=work) as temp:
    out = Path(temp)/'PPSA99193'
    with zipfile.ZipFile(io.BytesIO(patch)) as z:
        for line in (root/'parity/CONTENTS07.sha256').read_text().splitlines():
            expected,name = line.split('  ',1)
            path = Path(name)
            if path.is_absolute() or '..' in path.parts:
                raise ValueError(name)
            file = out/path
            file.parent.mkdir(parents=True,exist_ok=True)
            if str(path) in z.namelist():
                with z.open(str(path)) as src, file.open('wb') as dst:
                    shutil.copyfileobj(src,dst)
            else:
                shutil.copyfile(base/path,file)
            with file.open('rb') as f:
                if hashlib.file_digest(f,'sha256').hexdigest()!=expected:
                    raise ValueError(f'Verification failed for {file.name}')
            file.chmod(0o755)
    out.rename(destination)
print('Verified',destination)
