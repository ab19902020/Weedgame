import zipfile,hashlib,json,zlib
from pathlib import Path
old,new=[Path('Run-the-County-1.8.'+v+'.apk') for v in ('63-dev-30','64-dev-31')]
a=old.read_bytes();b=new.read_bytes();A=zipfile.ZipFile(old);B=zipfile.ZipFile(new)
data=bytearray();blocks=[]
def add(src,offset,size):
 if blocks and blocks[-1][0]==src and sum(blocks[-1][1:])==offset:blocks[-1][2]+=size
 else:blocks.append([src,offset,size])
def patch(buf):
 if buf:add(1,len(data),len(buf));data.extend(buf)
at=0
for i in B.infolist():
 pos=i.header_offset
 end=pos+30+int.from_bytes(b[pos+26:pos+28],'little')+int.from_bytes(b[pos+28:pos+30],'little')+i.compress_size
 if i.filename not in A.namelist():continue
 oldpos=A.getinfo(i.filename).header_offset
 if a[oldpos:oldpos+end-pos]==b[pos:end]:
  patch(b[at:pos]);add(0,oldpos,end-pos);at=end
patch(b[at:])
Path('signed64.dat').write_bytes(zlib.compress(data,7))
Path('layout64.json').write_text(json.dumps([hashlib.sha256(a).hexdigest(),hashlib.sha256(b).hexdigest(),blocks]))
print(len(blocks),len(data))
