from upgrade import *
m=z.read('AndroidManifest.xml')
assert m.count((10854).to_bytes(4,'little'))==1
out['AndroidManifest.xml']=m.replace((10854).to_bytes(4,'little'),(10855).to_bytes(4,'little')).replace('1.8.47'.encode('utf-16le'),'1.8.48'.encode('utf-16le'))
with zipfile.ZipFile('unsigned.apk','w') as dest:
 for entry in z.infolist():
  k=entry.filename
  if k.startswith('META-INF/') or k in exclude:continue
  dest.writestr(entry,out.pop(k) if k in out else z.read(k))
 for k,v in out.items():dest.writestr(k,v)
