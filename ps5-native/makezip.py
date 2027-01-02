"""Package an exact Preview 09 folder for testing, without installing anything."""
import hashlib
from pathlib import Path
import shutil
import sys
import tempfile
import zipfile

root = Path(__file__).resolve().parent
manifest = root / 'parity/CONTENTS09.sha256'
expected = {}
for line in manifest.read_text().splitlines():
    if line.strip():
        digest, key = line.split('  ./')
        expected[key] = digest

def build(src, output):
    if src.name != 'PPSA99195' or len(expected) != 18:
        raise ValueError('Expected the Preview 09 title and its original manifest')
    if output.exists():
        raise FileExistsError(output)
    inputs = sorted(src.rglob('*'))
    if any(f.is_symlink() for f in inputs) or src.is_symlink():
        raise ValueError('Title must have no symlinks')
    if {f.relative_to(src).as_posix() for f in inputs if f.is_file()} != set(expected):
        raise ValueError('Unexpected or missing title files')
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        archive = Path(tmp) / output.name
        with zipfile.ZipFile(archive, 'x') as z:
            for f in [src, *inputs]:
                name = f.relative_to(src.parent).as_posix()
                info = zipfile.ZipInfo(name + ('/' if f.is_dir() else ''), (2027,1,1,0,0,0))
                info.create_system = 3
                if f.is_dir():
                    info.external_attr = (0o40777 << 16) | 16
                    z.writestr(info, b'')
                    continue
                info.external_attr = 0o100777 << 16
                if f.name != 'detail.bin':
                    info.compress_type = zipfile.ZIP_DEFLATED
                with f.open('rb') as inp, z.open(info, 'w') as dst:
                    shutil.copyfileobj(inp, dst, 1024 * 1024)
        with zipfile.ZipFile(archive) as z:
            for name, digest in expected.items():
                with z.open(src.name + '/' + name) as f:
                    if hashlib.file_digest(f,'sha256').hexdigest() != digest:
                        raise ValueError('Incorrect file ' + name)
        archive.rename(output)
    print('Verified all 18 files in',output)

if __name__ == '__main__':
    build(Path(sys.argv[1]), Path(sys.argv[2]))
