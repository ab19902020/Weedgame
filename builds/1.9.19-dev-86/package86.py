"""Repackage the verified full dev-85 Android build with the new game bundle."""
from pathlib import Path
import zipfile,sys,struct,hashlib
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'builds/1.9.12-dev-79/scripts'))
from repack_dev78 import patch_manifest
source,destination=sys.argv[1:3]
assert hashlib.sha256(Path(source).read_bytes()).hexdigest()=='0015f1d192ee5999b489cd3a582d762abd1bd7c7f1b3a6585fa04f62a195a278'
with zipfile.ZipFile(source) as old,open(destination,'wb') as f,zipfile.ZipFile(f,'w',allowZip64=False) as new:
 for info in old.infolist():
  name=info.filename
  if name.startswith('META-INF/'):continue
  data=old.read(info)
  if name=='AndroidManifest.xml':
   data=patch_manifest(data,'1.9.19',10926)
   for a,b in [('uk.greencounty.sports0085','uk.greencounty.sports0086'),('Run the County Dev 85','Run the County Dev 86')]:
    assert len(a)==len(b) and data.count(a.encode('utf-16le'))==1
    data=data.replace(a.encode('utf-16le'),b.encode('utf-16le'))
  if name=='assets/www/app.js':data=(root/'game/www/app.js').read_bytes()
  z=zipfile.ZipInfo(name,(2026,12,30,0,0,0));z.external_attr=0o644<<16
  z.compress_type=info.compress_type
  if z.compress_type==0:
   k=-(f.tell()+30+len(name.encode())+6)%4
   z.extra=struct.pack('<HHH',0xd935,k+2,4)+bytes(k)
  new.writestr(z,data,compresslevel=6)
