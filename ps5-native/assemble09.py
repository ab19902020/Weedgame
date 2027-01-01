"""Build Preview 09 from a Preview 08 folder or the original branch assets."""
from pathlib import Path
import hashlib, io, shutil, subprocess, sys, tempfile, zipfile

root = Path(__file__).resolve().parent
work = Path(sys.argv[1]).resolve()
work.mkdir(parents=True, exist_ok=True)
destination = work/'PPSA99195'
if destination.exists():
    raise SystemExit(f'Keeping existing {destination}')
base = Path(sys.argv[2]).resolve() if len(sys.argv)>2 else work/'PPSA99194'
if not base.exists() and len(sys.argv)==2:
    subprocess.run([sys.executable,root/'assemble08.py',work],check=True)
patch = b''.join(p.read_bytes() for p in sorted((root/'packages').glob('Preview09.overlay??')))
if hashlib.sha256(patch).hexdigest()!='e8ef9c87189382be6133721cfb10f9d2fc5a4e59d7ec3a70a1dc37ab5768517b':
    raise SystemExit('Incomplete or modified Preview 09 overlay')
with tempfile.TemporaryDirectory(dir=work) as temp:
    out = Path(temp)/'PPSA99195'
    with zipfile.ZipFile(io.BytesIO(patch)) as z:
        for line in (root/'parity/CONTENTS09.sha256').read_text().splitlines():
            expected,name = line.split('  ',1)
            path = Path(name)
            if path.is_absolute() or '..' in path.parts:
                raise ValueError(name)
            file = out/path
            file.parent.mkdir(parents=True,exist_ok=True)
            if str(path)=='assets/media.bin':
                with file.open('wb') as dst:
                    for chunk in sorted((root/'packages').glob('Preview09.media??')):
                        dst.write(chunk.read_bytes())
            elif str(path) in z.namelist():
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
