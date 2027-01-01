"""Restore route corridors over water in the simplified terrain layer."""
import sys,struct,zlib,os
from PIL import Image,ImageDraw
f=open(sys.argv[1],'rb')
def read(fmt):
 return struct.unpack('<'+fmt,f.read(struct.calcsize('<'+fmt)))
assert f.read(4)==b'RTC3'
corridors={}
for i in range(read('I')[0]):
 name,n,laps,prize,loop=read('48s4i')
 line=[read('ff') for _ in range(n)]
 for (x,z),(u,v) in zip(line,line[1:]):
  if (x-u)**2+(z-v)**2>400:continue
  for a in range(int((min(x,u)-4)//256),1+int((max(x,u)+4)//256)):
   for b in range(int((min(z,v)-4)//256),1+int((max(z,v)+4)//256)):
    corridors.setdefault((a,b),[]).append(((x-a*256)*2,(z-b*256)*2,(u-a*256)*2,(v-b*256)*2))
f.seek(64*read('I')[0],1)
count=read('I')[0]
start=f.tell()
index=[read('iiii') for _ in range(count)]
f.seek(0)
out=open(sys.argv[1]+'.new','wb')
out.write(f.read(start+16*count))
entries=[]
for i,j,offset,size in index:
 f.seek(offset)
 data=f.read(size)
 if (i,j) in corridors:
  b=bytearray(zlib.decompress(data));a=8454
  im=Image.frombytes('L',(512,512),bytes(b[a:a+262144]));pen=ImageDraw.Draw(im)
  for seg in corridors[i,j]:pen.line(seg,fill=12,width=11)
  b[a:a+262144]=im.tobytes()
  data=zlib.compress(b,3)
 entries.append((i,j,out.tell(),len(data)));out.write(data)
out.seek(start)
for entry in entries:out.write(struct.pack('<4i',*entry))
out.close();f.close();os.replace(sys.argv[1]+'.new',sys.argv[1])
