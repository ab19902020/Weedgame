import json,struct,numpy as np,sys
W='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/'
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(f):
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];d=json.loads(b[20:20+n]);bin_=b[20+n+8:]
    def acc(i):
        a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);c=NC[a['type']];t=np.dtype(CT[a['componentType']]);st=v.get('byteStride',0) or t.itemsize*c
        raw=np.frombuffer(bin_,np.uint8,count=st*(a['count']-1)+t.itemsize*c,offset=o)
        idx=(np.arange(a['count'])[:,None]*st+np.arange(t.itemsize*c)[None]);x=raw[idx].copy().view(t).reshape(a['count'],c)
        if a.get('normalized'): x=x/np.iinfo(t).max
        return x
    return d,bin_,acc
def mat(n):
    if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
    t=np.array(n.get('translation',[0,0,0]));x,y,z,w=n.get('rotation',[0,0,0,1]);s=np.array(n.get('scale',[1,1,1]))
    R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    M=np.eye(4);M[:3,:3]=R*s;M[:3,3]=t;return M
