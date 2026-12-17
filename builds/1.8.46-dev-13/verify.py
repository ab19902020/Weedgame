from restore import *
a=zipfile.ZipFile('../Run-the-County-1.8.45-dev-12.apk');b=zipfile.ZipFile('../'+name)
assert b.testzip()==None and set(a.namelist())<=set(b.namelist())
print([k for k in b.namelist() if not k.startswith('META-INF/') and (k not in a.NameToInfo or b.getinfo(k).CRC!=a.getinfo(k).CRC)])
for path in ('app.js','hud.css','menu/home.webp','menu/loading.webp','fonts/rg.woff2','fonts/pub.woff2'):
 assert b.read('assets/www/'+path)==Path(path).read_bytes()
with open('signed.delta','wb') as f,open('../'+name,'rb') as h:
 def put(t,d):f.write(struct.pack('<BI',t,len(d))+d)
 for i in b.infolist():
  k=i.filename
  if k in a.NameToInfo and i.CRC==a.getinfo(k).CRC and block(b,i)==block(a,a.getinfo(k)):
   put(0,h.read(payload(b,i)-h.tell()));put(1,k.encode());h.seek(i.compress_size,1)
 put(0,h.read())
