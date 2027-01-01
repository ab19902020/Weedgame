"""Check every converted tile, district spawn and race sample."""
import struct,zlib,sys,math
f=open(sys.argv[1],'rb')
def read(fmt):
 return struct.unpack('<'+fmt,f.read(struct.calcsize('<'+fmt)))
assert f.read(4)==b'RTC3'
routes=[]
for i in range(read('I')[0]):
 name,n,laps,prize,loop=read('48s4i')
 routes.append((name.rstrip(b'\0'),[read('ff') for _ in range(n)]))
places=[read('48sffff') for _ in range(read('I')[0])]
index=[read('iiii') for _ in range(read('I')[0])]
assert len({(i,j) for i,j,_,_ in index})==6035
samples={}
for i,(name,points) in enumerate(routes):
 for x,y in points:samples.setdefault((x//256,y//256),[]).append((x,y,i))
for name,x,y,u,v in places:samples.setdefault((x//256,y//256),[]).append((x,y,-1))
water=[0]*len(routes)
for i,j,offset,size in index:
 f.seek(offset)
 b=zlib.decompress(f.read(size))
 assert len(b)<=2097152
 a=8454
 for x,y,k in samples.pop((i,j),[]):
  if b[a+int((x%256)*2)+512*int((y%256)*2)]==8:
   if k==-1:print('spawn water',x,y)
   else:water[k]+=1
 a+=262144
 n=struct.unpack_from('<I',b,a)[0];a+=4
 assert n<=16
 for _ in range(n):
  v=struct.unpack_from('<I',b,a)[0];a+=4+v*8
  assert 3<=v<=16
 t=struct.unpack_from('<I',b,a)[0];a+=4+t*12
 m=struct.unpack_from('<I',b,a)[0]
 assert a+4+20*m==len(b) and t<=610 and m*3+t*36+24576<=250000
print('Tiles, districts, routes, samples',len(index),len(places),len(routes),sum(len(v) for _,v in routes))
print('Missing tiles',list(samples)[:12],'water crossings',water)
assert not samples
assert not any(water)
