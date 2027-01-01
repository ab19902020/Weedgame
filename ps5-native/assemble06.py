"""Create a separate Preview 06 folder using the prebuilt executable and local dev-87 data."""
import hashlib,io,pathlib,shutil,sys,tempfile,subprocess,zipfile
root=pathlib.Path(__file__).resolve().parent
work=pathlib.Path(sys.argv[1]).resolve()
work.mkdir(parents=True,exist_ok=True)
destination=work/'PPSA99192'
if destination.exists():raise SystemExit(f'Already exists, keeping {destination}')
base=root/'Run-the-County-PS5-WGPU-04.zip'
if not base.exists() or not (root/'wgpu04/init.v8').is_file():
 subprocess.run([sys.executable,str(root/'restore.py')],check=True)
with base.open('rb') as f:
 if hashlib.file_digest(f,'sha256').hexdigest()!='189ceb11f4f5b1de5328a342c4c71ff88d434ca0923b7e052e264d71e73b5718':raise SystemExit('Run restore.py again to repair Preview 04')
patch=b''.join(p.read_bytes() for p in sorted((root/'packages').glob('Preview06.overlay??')))
if hashlib.sha256(patch).hexdigest()!='4d4154437c2a9f949cc48550eaf66f062fd2c5a7bb9161a2eaaacf343b57042d':raise SystemExit('Damaged Preview 06 overlay')
with tempfile.TemporaryDirectory(dir=work) as temp:
 out=pathlib.Path(temp)/'PPSA99192'
 with zipfile.ZipFile(base) as z:
  for f in z.namelist():
   if f.endswith('/') or f.endswith('detail.bin'):continue
   p=out/pathlib.Path(f).relative_to('PPSA99190')
   p.parent.mkdir(exist_ok=True,parents=True)
   with z.open(f) as src,p.open('wb') as dst:shutil.copyfileobj(src,dst)
 with zipfile.ZipFile(io.BytesIO(patch)) as overlay:overlay.extractall(out)
 if len(sys.argv)>2: detail=pathlib.Path(sys.argv[2])
 else:
  cache=work/'generated'
  subprocess.run(['bash',str(root/'parity/generate.sh'),str(root.parent/'game/www'),str(out/'assets/county.bin'),str(cache)],check=True)
  detail=cache/'detail.bin'
 shutil.copyfile(detail,out/'assets/detail.bin')
 for line in (root/'parity/CONTENTS06.sha256').read_text().splitlines():
  expected,name=line.split('  ',1)
  file=out/name
  with file.open('rb') as f: actual=hashlib.file_digest(f,'sha256').hexdigest()
  if expected!=actual:raise SystemExit(f'{name} differs from the published build. Check source versions, Node and zlib.')
  file.chmod(0o755)
 out.rename(destination)
print('Verified',destination)
