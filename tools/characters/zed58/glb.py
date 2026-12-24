# reading the game's own model files: nodes, clips
import json,struct,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)
class Glb:
    def __init__(s,f):
        b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+n]);s.b=b[28+n:];s.ext=s.j.get('extensionsUsed',[])
    def acc(s,i):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t=CT[a['componentType']];c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride')
        x=np.frombuffer(s.b,t,a['count']*c,o).reshape(-1,c) if not st or st==c*t().nbytes else np.stack([np.frombuffer(s.b,t,c,o+k*st) for k in range(a['count'])])
        if a.get('normalized'):x=np.maximum(x/np.iinfo(t).max,-1)
        return x.astype(np.float64)
    def clips(s):
        N=s.j['nodes'];r={}
        for a in s.j.get('animations',[]):
            ch={}
            for c in a['channels']:
                q=a['samplers'][c['sampler']];ch[(N[c['target']['node']].get('name'),c['target']['path'])]=(s.acc(q['input']).ravel(),s.acc(q['output']),q.get('interpolation','LINEAR'))
            r[a['name']]=ch
        return r
if __name__=='__main__':
    import sys
    for f in sys.argv[1:]:
        g=Glb(f);print(f.split('/')[-1],g.ext,len(g.j['nodes']),'joints',[len(k['joints']) for k in g.j.get('skins',[])])
        if any('meshopt' in e or 'draco' in e for e in g.ext):print('  compressed')
        for n,c in g.clips().items():print('  %-18s %.2fs %d channels'%(n,max(x[0][-1] for x in c.values()),len(c)),set(x[2] for x in c.values()))
