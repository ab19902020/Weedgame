# hide.py: which triangles of the hero's bodies are his own head and neck (skin and hair above the collar), as a bit mask; and where his eyes are
import json,struct,numpy as np,sys,base64,io
from PIL import Image,ImageDraw
S='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/characters/'
def load(f):
    b=open(S+f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:'f4',5123:'u2',5121:'u1',5125:'u4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or np.dtype(t).itemsize*k
        r=np.stack([np.frombuffer(B,t,k,o+i*st) for i in range(a['count'])]);return r/np.iinfo(t).max if a.get('normalized') else r
    out=[]
    for m in j['meshes']:
        for p in m['primitives']:
            A=p['attributes'];sk=j['skins'][0];mt=j['materials'][p['material']];ti=mt.get('pbrMetallicRoughness',{}).get('baseColorTexture');im=None
            if ti:
                im=j['images'][j['textures'][ti['index']].get('source',j['textures'][ti['index']].get('extensions',{}).get('EXT_texture_webp',{}).get('source'))];v=j['bufferViews'][im['bufferView']];im=Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB')
            out.append(dict(name=m['name'],P=acc(A['POSITION']),U=acc(A['TEXCOORD_0']),J=acc(A['JOINTS_0']),W=acc(A['WEIGHTS_0']),I=acc(p['indices']).reshape(-1,3),names=[j['nodes'][i]['name'] for i in sk['joints']],ib=acc(sk['inverseBindMatrices']).reshape(-1,4,4),im=im))
    return out
def draw(P,I,col,views,y0,y1,Z=1500,name='o'):
    w=int(.36*Z);W=Image.new('RGB',(w*len(views),int((y1-y0)*Z)),(235,235,235));D=ImageDraw.Draw(W);T=P[I];c=T.mean(1)
    for k,(u,d,sg) in enumerate(views):
        o=np.where((c[:,1]>y0)&(c[:,1]<y1)&(abs(c[:,0])<.18))[0];o=o[np.argsort(sg*c[o][:,d])]
        for t in o:D.polygon([(w*k+w/2+(sg if u==0 else -sg)*T[t,q,u]*Z,(y1-T[t,q,1])*Z) for q in range(3)],fill=tuple(int(x) for x in col[t]))
    for y in np.arange(np.ceil(y0*50)/50,y1,.02):D.line([(0,(y1-y)*Z),(w*len(views),(y1-y)*Z)],fill=(150,150,200));D.text((2,(y1-y)*Z-5),f'{y:.2f}',fill=(0,0,0))
    W.save(name)
if __name__=='__main__':
    for f in sys.argv[1:]:
        for m in load(f):
            P=m['P'];print(f,m['name'],P.min(0).round(3),P.max(0).round(3),len(m['I']),m['im'].size if m['im'] else None);w={}
            for k,n in enumerate(m['names']):
                q=(m['W']*(m['J']==k)).sum(1)
                if (q>.5).any() and n.lower() in('head','headfront','neck','neck01','head_end','spine02','spine2'):print(' ',n,k,(q>.5).sum(),P[q>.5].min(0).round(3),P[q>.5].max(0).round(3),np.linalg.inv(m['ib'][k].T.astype(float))[:3,3].round(3))
            im=np.asarray(m['im']);uv=m['U'][m['I']].mean(1)%1;col=im[(uv[:,1]*(im.shape[0]-1)).astype(int),(uv[:,0]*(im.shape[1]-1)).astype(int)]
            top=P[:,1].max();draw(P,m['I'],col,[(0,2,1),(2,0,1),(0,2,-1)],top-.42,top+.01,name='/tmp/claude-0/hd_%s.jpg'%f[:-4])
