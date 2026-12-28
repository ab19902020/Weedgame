import json,struct,numpy as np,base64
S='/tmp/claude-0/s/402911906921/scratchpad/'
def load(path):
    b=open(path,'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);o=20+n;m=struct.unpack('<I',b[o:o+4])[0];B=b[o+8:o+8+m]
    def acc(i):
        a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        st=v.get('byteStride') or np.dtype(T).itemsize*k;off=v.get('byteOffset',0)+a.get('byteOffset',0);c=a['count']
        r=np.lib.stride_tricks.as_strided(np.frombuffer(B,'u1',offset=off)[:],(c,np.dtype(T).itemsize*k),(st,1)) if st!=np.dtype(T).itemsize*k else np.frombuffer(B,'u1',c*st,off).reshape(c,st)
        return np.ascontiguousarray(r).view(T).reshape(c,k)
    return J,acc
if __name__=='__main__':
    J,acc=load(S+'game57/assets/www/characters/cal.glb')
    for m in J['meshes']:
        for p in m['primitives']:
            P=acc(p['attributes']['POSITION']);I=acc(p['indices']).ravel();U=acc(p['attributes']['TEXCOORD_0']);print(m.get('name'),P.shape,I.size//3,P.min(0),P.max(0),U.min(0),U.max(0),list(p['attributes']))
    print([n.get('name') for n in J['nodes']][:40]);print(J.get('extensionsUsed'),J.get('materials'))
