"""Recreate the complete signed dev-48 APK without an Android SDK."""
import hashlib,json,sys,zlib
from pathlib import Path
def digest(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  while chunk:=f.read(1024*1024):h.update(chunk)
 return h.hexdigest()
if len(sys.argv)!=2:sys.exit('Usage: python3 restore.py /path/to/dev-31-or-dev-47.apk')
base=Path(sys.argv[1])
root=Path(__file__).resolve().parent
recipe=json.loads((root/'layout81.json').read_text())
known=recipe['sha256'];current=digest(base)
if current not in known[:2]:sys.exit('Need the original unmodified 1.8.64 dev-31 or 1.8.80 dev-47 APK')
index=known.index(current)+1
data=zlib.decompress((root/'signed81.dat').read_bytes())
p=0
out=Path(recipe['apk'])
with base.open('rb') as f,out.open('xb') as g:
 for record in recipe['records']:
  count=record[0]
  if len(record)==1:
   g.write(data[p:p+count]);p+=count
  else:
   f.seek(record[index]);g.write(f.read(count))
if p!=len(data) or digest(out)!=known[-1]:sys.exit('Failed verification. Do not install this output.')
print('Verified',out,known[-1])
