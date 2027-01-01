"""Build Preview 08 from a Preview 07 folder or the original branch assets."""
from pathlib import Path
import hashlib, io, shutil, subprocess, sys, tempfile, zipfile

root = Path(__file__).resolve().parent
work = Path(sys.argv[1]).resolve()
work.mkdir(parents=True, exist_ok=True)
destination = work/'PPSA99194'
if destination.exists():
    raise SystemExit(f'Keeping existing {destination}')
base = Path(sys.argv[2]).resolve() if len(sys.argv)>2 else work/'PPSA99193'
if not base.exists() and len(sys.argv)==2:
    subprocess.run([sys.executable,root/'assemble07.py',work],check=True)
patch = b''.join(p.read_bytes() for p in sorted((root/'packages').glob('Preview08.overlay??')))
if hashlib.sha256(patch).hexdigest()!='c25d952d7983c843648221ad12d615740c95566430c0ecdc1506ab2fd45333b8':
    raise SystemExit('Incomplete or modified Preview 08 overlay')
with tempfile.TemporaryDirectory(dir=work) as temp:
    out = Path(temp)/'PPSA99194'
    with zipfile.ZipFile(io.BytesIO(patch)) as z:
        for line in (root/'parity/CONTENTS08.sha256').read_text().splitlines():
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
