import hashlib,struct,zipfile,json,zlib
from pathlib import Path
from contextlib import ExitStack
def digest(path):
 with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def offset(f,z):
 f.seek(z.header_offset+26)
 return z.header_offset+30+sum(struct.unpack('<HH',f.read(4)))
with ExitStack() as stack:
 paths=[Path('Run-the-County-1.8.'+v+'.apk') for v in ('64-dev-31','80-dev-47','81-dev-48')]
 files=[stack.enter_context(p.open('rb')) for p in paths]
 dirs=[zipfile.ZipFile(p) for p in paths]
 records=[];data=bytearray()
 def add(buf):
  if not buf:return
  if records and len(records[-1])==1:records[-1][0]+=len(buf)
  else:records.append([len(buf)])
  data.extend(buf)
 end=0
 for info in sorted(dirs[-1].infolist(),key=lambda i:i.header_offset):
  at=offset(files[-1],info)
  files[-1].seek(end);add(files[-1].read(at-end))
  size=info.compress_size;end=at+size
  if not size:continue
  chunk=files[-1].read(size)
  starts=[]
  for f,z in zip(files[:-1],dirs[:-1]):
   try:b=z.getinfo(info.filename)
   except KeyError:break
   if b.CRC!=info.CRC or b.compress_size!=size:break
   pos=offset(f,b);f.seek(pos)
   if f.read(size)!=chunk:break
   starts.append(pos)
  if len(starts)==2:records.append([size,*starts])
  else:add(chunk)
 add(files[-1].read())
 Path('signed81.dat').write_bytes(zlib.compress(data,9))
 Path('layout81.json').write_text(json.dumps(dict(sha256=[digest(p) for p in paths],apk=paths[-1].name,records=records),separators=(',',':'))+'\n')
 print(len(records),len(data))
