"""Create a mountable UFS2 FFPKG, then read every packaged file back before publishing."""
from pathlib import Path
import hashlib, json, os, struct, subprocess, sys, tempfile

src, dest = (Path(x).resolve() for x in sys.argv[1:])
if dest.exists() or dest.suffix != '.ffpkg':
    raise SystemExit('Choose a new .ffpkg path')
meta = json.loads((src/'sce_sys/param.json').read_text())
if meta['titleId'] != 'PPSA99194' or meta['contentVersion'] != '1.000.008':
    raise SystemExit('Expected Preview 08')
tool = os.environ.get('UFS2TOOL', 'UFS2Tool')

def manifest(root):
    result = {}
    for p in sorted(root.rglob('*')):
        if p.is_symlink():
            raise ValueError(p)
        if p.is_file():
            with p.open('rb') as stream:
                result[str(p.relative_to(root))] = hashlib.file_digest(stream,'sha256').hexdigest()
    return result

expected = manifest(src)
if expected.get('assets/detail.bin') != '85951182e0c038adc6198fe067ffece9f623bf1e64f629cd598c8668c870e0fe':
    raise SystemExit('Expected complete dev-87 tile data')
for name in ['eboot.bin','sce_module/libc.prx','assets/detail.bin','assets/guns.bin','assets/rig.bin','assets/infected.bin','assets/models.bin']:
    if name not in expected:
        raise SystemExit('Missing '+name)
with tempfile.TemporaryDirectory(dir=dest.parent) as work:
    image = Path(work)/dest.name
    subprocess.run([tool,'makefs','-S','4096','-b','20%','-t','ffs','-o',
                    'version=2,density=32768,maxbpcg=1024,bsize=32768,fsize=4096,minfree=0,softupdates=0,optimization=space',
                    image,src], check=True)
    with image.open('rb') as f:
        f.seek(0x1055c)
        if f.read(4) != struct.pack('<I',0x19540119):
            raise SystemExit('Missing UFS2 superblock')
    output = Path(work)/'extracted'
    subprocess.run([tool,'extract',image,output],check=True)
    actual = manifest(output)
    if expected != actual:
        raise SystemExit('Readback differs '+str([k for k in actual.keys()|expected.keys() if actual.get(k)!=expected.get(k)]))
    print('Verified UFS2 magic and',len(actual),'files by SHA-256')
    with image.open('rb') as f:
        print(hashlib.file_digest(f,'sha256').hexdigest(),dest.name)
    os.link(image,dest)
