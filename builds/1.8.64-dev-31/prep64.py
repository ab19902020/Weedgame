from pathlib import Path
import zipfile
a=zipfile.ZipFile('Run-the-County-1.8.63-dev-30.apk')
for x,n in [('app.js','base63.js'),('worker.js','worker63.js')]:
 Path(n).write_bytes(a.read('assets/www/'+x))
for k in a.namelist():
 if k.startswith(('assets/www/world/','assets/www/weapons/','assets/www/sfx/gun')) and '..' not in k and not k.endswith('/'):
  p=Path(k[len('assets/www/'):]);p.parent.mkdir(exist_ok=True,parents=True);p.write_bytes(a.read(k))
