"""Build the complete offline package from game/www and the checked-in CountyGame shell."""
import sys, subprocess, shutil, zipfile, os, tempfile
from pathlib import Path
root=Path(__file__).resolve().parents[2]
web=root/'game/www'
shell=root/'builds/1.9.05-dev-72/shell'
tools=root/'tools/android'
aapt=os.getenv('AAPT2','aapt2')
with tempfile.TemporaryDirectory() as td:
    d=Path(td)
    shutil.copytree(tools/'res',d/'res')
    (d/'res/mipmap').mkdir()
    shutil.copyfile(web/'icon192.png',d/'res/mipmap/ic_launcher.png')
    m=(tools/'AndroidManifest.xml').read_text().replace('package="uk.greencounty.game"', 'package="uk.greencounty.sports0087" android:versionName="1.9.20" android:versionCode="10927"')
    m=m.replace('android:name=".Main"','android:name="uk.greencounty.game.CountyGame"').replace('android:label="Run the County"','android:label="Run the County Dev 87"')
    m=m.replace('<uses-feature','<uses-permission android:name="android.permission.INTERNET"/>\n  <uses-feature')
    (d/'AndroidManifest.xml').write_text(m)
    subprocess.run([aapt,'compile','--dir',d/'res','-o',d/'res.zip'],check=True)
    subprocess.run([aapt,'link','-o',d/'base.apk','-I',os.environ['ANDROID_JAR'],'--min-sdk-version','26','--target-sdk-version','35','--manifest',d/'AndroidManifest.xml',d/'res.zip'],check=True)
    files=sorted(p for p in web.rglob('*') if p.is_file())
    assert len(files)>=11563 and 'class Incidents87' in (web/'app.js').read_text()
    with zipfile.ZipFile(d/'base.apk') as src,zipfile.ZipFile(d/'full.apk','w',compression=8,compresslevel=6,allowZip64=False) as z:
        for name in src.namelist():z.writestr(name,src.read(name),compress_type=0)
        for name in ('classes.dex','classes2.dex'):z.write(shell/name,name,compress_type=0)
        for p in files:
            store=p.suffix.lower() in {'.mp3','.m4a','.aac','.ogg','.wav','.mp4','.webm','.webp','.jpg','.png','.woff2'}
            z.write(p,'assets/www/'+p.relative_to(web).as_posix(),compress_type=0 if store else 8)
    subprocess.run([os.getenv('ZIPALIGN','zipalign'),'-p','-f','4',d/'full.apk',sys.argv[1]],check=True)
