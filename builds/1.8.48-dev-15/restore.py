import zipfile,hashlib,struct,pathlib,sys
from pathlib import Path
name='Run-the-County-1.8.48-dev-15.apk'
def payload(z,i):
 z.fp.seek(i.header_offset+26)
 a,b=struct.unpack('<HH',z.fp.read(4))
 return i.header_offset+30+a+b
def block(z,i):
 z.fp.seek(payload(z,i))
 return z.fp.read(i.compress_size)
def restore(src):
 import io
 data=io.BytesIO(b"".join(p.read_bytes() for p in sorted(Path(".").glob("data-[0-9][0-9]"))))
 with zipfile.ZipFile(src) as z,data as f,open(name,'xb') as o:
  while hdr:=f.read(5):
   kind,n=struct.unpack('<BI',hdr);b=f.read(n)
   o.write(block(z,z.getinfo(b.decode())) if kind else b)
 if hashlib.sha256(Path(name).read_bytes()).hexdigest()!='e277ccfac102e824514cf6fde92181fbf40aec1c5877b54049b865b55de5614b':
  Path(name).unlink();sys.exit('Incorrect source APK')
 print('Verified',name)
if __name__=='__main__':restore(sys.argv[1])
