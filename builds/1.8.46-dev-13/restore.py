import zipfile,hashlib,struct,pathlib,sys
from pathlib import Path
name='Run-the-County-1.8.46-dev-13.apk'
def payload(z,i):
 z.fp.seek(i.header_offset+26)
 a,b=struct.unpack('<HH',z.fp.read(4))
 return i.header_offset+30+a+b
def block(z,i):
 z.fp.seek(payload(z,i))
 return z.fp.read(i.compress_size)
def restore(src):
 with zipfile.ZipFile(src) as z,open('signed.delta','rb') as f,open(name,'xb') as o:
  while hdr:=f.read(5):
   kind,n=struct.unpack('<BI',hdr);b=f.read(n)
   o.write(block(z,z.getinfo(b.decode())) if kind else b)
 if hashlib.sha256(Path(name).read_bytes()).hexdigest()!='a0b98194886d7545aae2bf49eead1fc6c9772c160ed8d8f14a17d648bfbefdf7':
  Path(name).unlink();sys.exit('Incorrect source APK')
 print('Verified',name)
if __name__=='__main__':restore(sys.argv[1])
