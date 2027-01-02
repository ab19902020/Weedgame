from pathlib import Path
import hashlib,zlib,sys,json
p=Path(sys.argv[1])
step=4*1024**2
meta=dict(size=p.stat().st_size,step=step,blocks=[])
with p.open('rb') as f:
 while b:=f.read(step):
  meta['blocks'].append([hashlib.sha256(b).hexdigest(),zlib.crc32(b)])
Path(sys.argv[2]).write_text(Path(__file__).with_name('test10.html').read_text().replace('__DATA__',json.dumps(meta)))
