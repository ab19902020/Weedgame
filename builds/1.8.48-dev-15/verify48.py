from upgrade import *
import hashlib,subprocess
b=zipfile.ZipFile('Run-the-County-1.8.48-dev-15.apk')
assert not b.testzip()
assert set(b.namelist()).isdisjoint(exclude)
assert set(json.load(open('songs.json')))==keep
assert all(b.read(k)==v for k,v in out.items())
assert all(b.getinfo(i.filename).CRC==i.CRC for i in z.infolist() if i.filename not in out and i.filename not in exclude and i.filename!='AndroidManifest.xml' and not i.filename.startswith('META-INF/'))
for f in keep:
 subprocess.run(['ffmpeg','-v','error','-xerror','-i','pipe:0','-f','null','-'],input=b.read('assets/www/radio/'+f),check=True)
print('All audio decoded, removals and assets verified')
