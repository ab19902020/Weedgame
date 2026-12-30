"""Repack a signed dev-79 APK or verified dev-78 donor with generated dev-81 web files. Sign output separately."""
import sys,zipfile,struct,pathlib,hashlib
here=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'1.9.12-dev-79'/'scripts'))
from repack_dev78 import patch_manifest
source,app,css,dest=sys.argv[1:5]
preview='--parallel' in sys.argv
def git_id(b):
    return hashlib.sha1(('blob %d\0'%len(b)).encode()+b).hexdigest()
with zipfile.ZipFile(source) as old:
    entries=[i for i in old.infolist() if not i.is_dir() and not i.filename.startswith('META-INF/')]
    assert len(entries)==11447
    assert git_id(old.read('assets/www/app.js')) in {'466446f877fc9af92283428cff8bc5ed15055031','47150a5c9557d7bb8bf0fbc091e14376f53cee4c'}
    manifest=patch_manifest(old.read('AndroidManifest.xml'),'1.9.14',10921)
    if preview:
        for a,b in [('uk.greencounty.county1812','uk.greencounty.sports0081'),('Run the County 1.9.14','Run the County Dev 81')]:
            assert len(a)==len(b) and manifest.count(a.encode('utf-16le'))==1
            manifest=manifest.replace(a.encode('utf-16le'),b.encode('utf-16le'))
    changes={'AndroidManifest.xml':manifest,'assets/www/app.js':pathlib.Path(app).read_bytes(),'assets/www/hud.css':pathlib.Path(css).read_bytes()}
    assert b'var bht="1.9.14"' in changes['assets/www/app.js']
    with open(dest,'xb') as f,zipfile.ZipFile(f,'w',allowZip64=False) as new:
        for i in entries:
            data=changes[i.filename] if i.filename in changes else old.read(i)
            z=zipfile.ZipInfo(i.filename,i.date_time)
            z.compress_type=i.compress_type
            z.external_attr=i.external_attr
            if z.compress_type==0:
                align=16384 if i.filename.endswith('.so') else 4
                k=-(f.tell()+30+len(i.filename.encode())+6)%align
                z.extra=struct.pack('<HHH',0xd935,k+2,align)+bytes(k)
            new.writestr(z,data,compresslevel=9)
    with zipfile.ZipFile(dest) as new:
        assert not new.testzip()
        assert len(new.infolist())==len(entries)
        assert all(new.getinfo(i.filename).CRC==i.CRC for i in entries if i.filename not in changes)
        print('Verified',len(entries),'entries')
