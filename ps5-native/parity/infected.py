"""Dev-87 infected meshes and clip matrices for the native renderer."""
from pathlib import Path
import json,struct,sys
import numpy as np
from scipy.spatial.transform import Rotation
from PIL import Image

base=Path(sys.argv[1])/'characters/zed'
meta=json.loads((base/'zed.json').read_text())
rest=np.asarray(meta['rest'])
parents=meta['parent']
assert len(rest)==23
src=np.fromfile(base/'clips.bin',dtype='<i2').reshape(-1,95)
atlas=Image.new('RGBA',(2048,1536))
names='stray patient guard bloater flayed boss driver suit lass lad bobby'.split()
with open(sys.argv[2],'wb') as out:
 def word(n):out.write(struct.pack('<I',n))
 word(0x3844455a)
 for clip in ['idle','walk','run','sprint','swipeL','swipeR','hit','roar','slam','heavy','limp','die']:
  c=meta['clips'][clip]
  frames=src[c['o']//95:c['o']//95+c['n']]
  assert len(frames)==c['n'] and not c['o']%95
  word(c['n'])
  local=Rotation.from_quat(frames[:,:92].reshape(-1,4)).as_matrix().reshape(-1,23,3,3)
  matrices=np.zeros((len(frames),23,3,4))
  pos=np.zeros((len(frames),23,3))
  for j,parent in enumerate(parents):
   if parent==-1:
    rot=local[:,j]
    pos[:,j]=rest[j]+frames[:,92:]/8000
   else:
    prev=matrices[:,parent,:,:3]
    rot=prev@local[:,j]
    pos[:,j]=pos[:,parent]+prev@(rest[j]-rest[parent])
   matrices[:,j,:,:3]=rot
   matrices[:,j,:,3]=pos[:,j]-rot@rest[j]
  assert np.isfinite(matrices).all()
  out.write(matrices.astype('<f4').tobytes())
 for i,name in enumerate(names):
  raw=(base/(name+'.bin')).read_bytes()
  a,b=(i%4)*512,(i//4)*512
  image=Image.open(base/(name+'_a.webp')).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
  atlas.paste(image,(a,b))
  for level in [0,2]:
   m=meta['kinds'][name][level]
   n,o=m['v'],m['o']
   word(n);word(m['i'])
   verts=np.frombuffer(raw,'<i2',n*4,o).reshape(n,4)[:,:3]*(2.2/32767)
   uv=np.frombuffer(raw,'<u2',n*2,o+12*n).reshape(n,2)/65535
   uv[:,1]=1-uv[:,1]
   uv=(uv*511+[a+.5,b+.5])/[2048,1536]
   bones=np.frombuffer(raw,'u1',4*n,o+16*n)
   weights=np.frombuffer(raw,'u1',4*n,o+20*n)
   indices=np.frombuffer(raw,'<u2',m['i'],o+24*n)
   assert indices.max()<n and bones.max()<23 and n<40000 and m['i']%3==0
   out.write(verts.astype('<f4').tobytes())
   out.write(np.rint(uv*65535).astype('<u2').tobytes())
   out.write(bones.tobytes());out.write(weights.tobytes());out.write(indices.tobytes())
   print(name,level,n,len(indices))
 out.write(atlas.tobytes())
