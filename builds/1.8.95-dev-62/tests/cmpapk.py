# the signed installer holds exactly what was packed and tested; package name and version from the manifest
import zipfile,sys
a,b=(zipfile.ZipFile(p) for p in sys.argv[1:3])
A={i.filename:(i.CRC,i.file_size) for i in a.infolist()};B={i.filename:(i.CRC,i.file_size) for i in b.infolist()}
print('packed',len(A),'signed',len(B),'missing',[k for k in A if k not in B][:3],'changed',[k for k in A if k in B and A[k]!=B[k]][:3],'extra',[k for k in B if k not in A][:5])
m=b.read('AndroidManifest.xml')
for w in ('uk.greencounty.county1812','1.8.94','Run the County 1.8.94'):print(w,w.encode('utf-16le') in m or w.encode() in m)
print('code 10901',(10901).to_bytes(4,'little') in m)
