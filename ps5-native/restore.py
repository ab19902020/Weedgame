"""Reassemble the tested Preview 04 ZIP and its worker input without external downloads."""
import gzip,hashlib,pathlib,shutil,tempfile,zipfile
root=pathlib.Path(__file__).resolve().parent
def join(pattern,name,expected,parts):
    files=sorted(root.glob(pattern))
    if len(files)!=parts: raise RuntimeError(f'{pattern} needs {parts} parts')
    dest=root/name
    with tempfile.NamedTemporaryFile(dir=root,delete=False) as tmp:
        for part in files:
            with part.open('rb') as src: shutil.copyfileobj(src,tmp)
    path=pathlib.Path(tmp.name)
    try:
        with path.open('rb') as f:
            digest=hashlib.file_digest(f,'sha256').hexdigest()
        if digest!=expected: raise RuntimeError('Checksum mismatch '+name)
        if name.endswith('.zip'):
            with zipfile.ZipFile(path) as z:
                if z.testzip() or 'PPSA99190/eboot.bin' not in z.namelist():raise RuntimeError('ZIP verification failed')
        path.replace(dest)
        print(name,digest)
    finally:path.unlink(missing_ok=True)
join('packages/Preview04.part???','Run-the-County-PS5-WGPU-04.zip','189ceb11f4f5b1de5328a342c4c71ff88d434ca0923b7e052e264d71e73b5718',69)
join('wgpu04/init.v8.gz.part??','wgpu04/init.v8.gz','656482371607d622eef3f7761244f409b53ce5dd50f5a89615d065029dfb5aa4',4)
with gzip.open(root/'wgpu04/init.v8.gz') as f,(root/'wgpu04/init.v8').open('wb') as dst:shutil.copyfileobj(f,dst)
