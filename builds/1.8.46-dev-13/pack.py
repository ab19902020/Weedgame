import zipfile
from pathlib import Path
z=zipfile.ZipFile('../Run-the-County-1.8.45-dev-12.apk')
m=z.read('AndroidManifest.xml')
assert m.count((10852).to_bytes(4,'little'))==1
assert '1.8.45'.encode('utf-16le') in m
out={'AndroidManifest.xml':m.replace((10852).to_bytes(4,'little'),(10853).to_bytes(4,'little')).replace('1.8.45'.encode('utf-16le'),'1.8.46'.encode('utf-16le'))}
for path in ('app.js','hud.css','menu/home.webp','menu/loading.webp','fonts/rg.woff2','fonts/pub.woff2','fonts/LICENSE-barlow-condensed.txt','fonts/LICENSE-bitter.txt'):
 out['assets/www/'+path]=Path(path).read_bytes()
with zipfile.ZipFile('unsigned.apk','w') as dest:
 for entry in z.infolist():
  k=entry.filename
  if k.startswith('META-INF/'):continue
  dest.writestr(entry,out.pop(k) if k in out else z.read(k))
 for k,v in out.items():dest.writestr(k,v)
