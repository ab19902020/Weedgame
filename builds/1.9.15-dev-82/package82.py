"""Create the unsigned offline APK from the game and the dev-41 Android shell."""
import zipfile,struct,sys
from pathlib import Path
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'builds/1.9.12-dev-79/scripts'))
from repack_dev78 import patch_manifest
files={'assets/www/'+p.relative_to(root/'game/www').as_posix():p for p in (root/'game/www').rglob('*') if p.is_file()}
for n in ['classes.dex','classes2.dex']:files[n]=root/'builds/1.9.05-dev-72/shell'/n
assert len(files)==11565,len(files)
with zipfile.ZipFile(sys.argv[1]) as old:
 extra={i.filename:old.read(i) for i in old.infolist() if not i.is_dir() and not i.filename.startswith(('assets/www/','META-INF/')) and i.filename not in files}
 assert len(extra)==11,extra.keys()
 manifest=patch_manifest(extra['AndroidManifest.xml'],'1.9.15',10922)
 for a,b in [('uk.greencounty.county1812','uk.greencounty.sports0082'),('Run the County 1.9.15','Run the County Dev 82')]:
  assert len(a)==len(b) and manifest.count(a.encode('utf-16le'))==1
  manifest=manifest.replace(a.encode('utf-16le'),b.encode('utf-16le'))
 extra['AndroidManifest.xml']=manifest
 with open(sys.argv[2],'wb') as f,zipfile.ZipFile(f,'w',allowZip64=False) as new:
  for name in list(extra)+sorted(files):
   data=extra[name] if name in extra else files[name].read_bytes()
   z=zipfile.ZipInfo(name,(2026,12,30,0,0,0));z.external_attr=0o644<<16
   stored=name=='resources.arsc' or name.endswith(('.dex','.mp3','.opus','.ogg','.jpg','.png','.webp','.gz','.woff2','.mp4')) or name.startswith('assets/www/world/tiles/')
   if stored:
    k=-(f.tell()+30+len(name.encode())+6)%4
    z.extra=struct.pack('<HHH',0xd935,k+2,4)+bytes(k)
   else:z.compress_type=8
   new.writestr(z,data,compresslevel=6)
