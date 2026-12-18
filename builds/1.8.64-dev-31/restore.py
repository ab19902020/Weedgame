import hashlib,json,zlib,sys
from pathlib import Path
folder=Path(__file__).resolve().parent
old,new,blocks=json.loads((folder/'layout64.json').read_text())
base=Path(sys.argv[1]).read_bytes()
if hashlib.sha256(base).hexdigest()!=old:raise SystemExit('Requires the original signed 1.8.63 dev-30 APK')
data=[base,zlib.decompress((folder/'signed64.dat').read_bytes())]
dest=Path('Run-the-County-1.8.64-dev-31.apk')
digest=hashlib.sha256()
with dest.open('xb') as f:
 for k,start,n in blocks:
  part=data[k][start:start+n];digest.update(part);f.write(part)
if digest.hexdigest()!=new:
 dest.unlink()
 raise SystemExit('Checksum mismatch')
print(dest,new)
