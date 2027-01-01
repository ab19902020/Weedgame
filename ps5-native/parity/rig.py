"""Convert the dev-87 Cal skeleton, UVs, albedo and animation tracks for native play."""
from pathlib import Path
import struct,sys,json,io
import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation,Slerp
data=(Path(sys.argv[1])/'characters/cal.glb').read_bytes()
end=20+struct.unpack_from('<I',data,12)[0]
doc=json.loads(data[20:end]); nodes=doc['nodes'];skin=doc['skins'][0]
def view(i):
 v=doc['bufferViews'][i];pos=end+8+v.get('byteOffset',0)
 return data[pos:pos+v['byteLength']]
def read(i):
 a=doc['accessors'][i];k=a['bufferView'];v=doc['bufferViews'][k]
 d=np.dtype({5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']])
 n={'VEC2':2,'VEC3':3,'VEC4':4,'SCALAR':1,'MAT4':16}[a['type']]
 return np.ndarray((a['count'],n),d,view(k),a.get('byteOffset',0),strides=(v.get('byteStride',n*d.itemsize),d.itemsize)).copy()
mesh=doc['meshes'][0]['primitives'][0]
p,uv,j,w=[read(mesh['attributes'][k]) for k in ['POSITION','TEXCOORD_0','JOINTS_0','WEIGHTS_0']]
idx=read(mesh['indices']).ravel()
bind=read(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
assert len(bind)==54 and j.max()<54 and idx.max()<len(p) and len(idx)%3==0
assert np.allclose(w.sum(1),1,atol=.005)
w/=w.sum(1,keepdims=True)
tex=Image.open(io.BytesIO(view(doc['images'][0]['bufferView']))).convert('RGBA').resize((1024,1024),Image.Resampling.LANCZOS)
parents={c:i for i,node in enumerate(nodes) for c in node.get('children',[])}
clips=['standing_relax','walk','sprint','crouch_idle','crouch_walk','punch','front_kick_01','death']
def bake(name):
 a=next(c for c in doc['animations'] if c['name']==name)
 start=min(read(s['input'])[0,0] for s in a['samplers'])
 stop=max(read(s['input'])[-1,0] for s in a['samplers'])
 t=np.linspace(start,stop,round((stop-start)*30)+1)
 tracks={}
 for ch in a['channels']:
  s=a['samplers'][ch['sampler']];k=ch['target']['node'];prop=ch['target']['path']
  x=read(s['input']).ravel();y=read(s['output'])
  assert s.get('interpolation','LINEAR')=='LINEAR'
  if len(x)==1:val=np.tile(y[0],(len(t),1))
  elif prop=='rotation':val=Slerp(x,Rotation.from_quat(y))(np.clip(t,x[0],x[-1])).as_quat()
  else:val=np.stack([np.interp(t,x,col) for col in y.T],axis=1)
  tracks[k,prop]=val
 world={}
 def pose(k):
  if k in world:return world[k]
  def get(prop,default):return tracks.get((k,prop),np.tile(nodes[k].get(prop,default),(len(t),1)))
  m=np.tile(np.eye(4),(len(t),1,1))
  m[:,:3,:3]=Rotation.from_quat(get('rotation',[0,0,0,1])).as_matrix()*get('scale',[1,1,1])[:,None,:]
  m[:,:3,3]=get('translation',[0,0,0])
  if k in parents:m=pose(parents[k])@m
  world[k]=m
  return m
 m=np.stack([pose(k) for k in skin['joints']],axis=1)@bind
 root=pose(skin['joints'][0])
 for d in [0,2]:m[:,:,d,3]-=root[:,None,d,3] if name!='death' else root[0,d,3]
 # Ground from the lowest weighted vertex, retaining the source pose.
 points=np.c_[p,np.ones(len(p))]
 heights=[]
 for frame in m:
  y=np.einsum('nkj,nj,nk->n',frame[j,1,:],points,w)
  heights.append(y.ptp() if hasattr(y,'ptp') else np.ptp(y))
  frame[:,1,3]-=y.min()
 assert np.isfinite(m).all() and max(heights)<3 and min(heights)>.05
 print(name,len(t),round(min(heights),3),round(max(heights),3))
 return m[:,:,:3,:].astype('<f4')
with open(sys.argv[2],'wb') as f:
 f.write(struct.pack('<4sIII',b'RIG6',len(p),len(idx),len(clips)))
 f.write(tex.tobytes());f.write(p.tobytes());f.write(j.tobytes());f.write(w.tobytes())
 f.write(np.rint(uv.clip(0,1)*65535).astype('<u2').tobytes());f.write(idx.astype('<u4').tobytes())
 for name in clips:
  mat=bake(name);f.write(struct.pack('<I',len(mat)));f.write(mat.tobytes())
