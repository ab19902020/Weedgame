# (1.8.98) Makes a venue model small: positions as 16-bit, normals and colours as bytes (KHR_mesh_quantization), no change to be seen
import sys,json,struct,numpy as np
src,out=sys.argv[1:3];b=open(src,'rb').read();jl=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+jl]);bn=b[20+jl+8:]
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def rd(i):
    a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);n=a['count']*NC[a['type']];assert not v.get('byteStride')
    return np.frombuffer(bn,CT[a['componentType']],n,o).reshape(a['count'],-1),a
buf=bytearray();views=[];accs=[]
def put(arr,ct,ty,norm=False,stride=None,target=34962,mn=None,mx=None):
    while len(buf)%4:buf.append(0)
    o=len(buf);d=arr.tobytes();buf.extend(d);v={'buffer':0,'byteOffset':o,'byteLength':len(d)}
    if target:v['target']=target
    if stride:v['byteStride']=stride
    views.append(v);a={'bufferView':len(views)-1,'componentType':ct,'count':len(arr),'type':ty}
    if norm:a['normalized']=True
    if mn is not None:a['min']=mn;a['max']=mx
    accs.append(a);return len(accs)-1
mats=J.get('materials',[])
def textured(m):return m is not None and 'baseColorTexture' in mats[m].get('pbrMetallicRoughness',{})
nv=0
for nd in J['nodes']:
    if 'mesh' not in nd:continue
    M=J['meshes'][nd['mesh']];assert len(M['primitives'])==1 and 'matrix' not in nd and nd.get('translation',[0,0,0])==[0,0,0]
    for p in M['primitives']:
        A=p['attributes'];P,_=rd(A['POSITION']);mn=P.min(0);ex=(P.max(0)-mn).max();sc=float(max(ex/65535,1e-6));q=np.round((P-mn)/sc).astype(np.uint16);nv+=len(P)
        nd['translation']=[float(x) for x in mn];nd['scale']=[sc]*3
        cols={'P':q}
        N,_=rd(A['NORMAL']);n8=np.clip(np.round(N*127),-127,127).astype(np.int8)
        keys=[q.astype(np.int64),n8.astype(np.int64)]
        uv=None;co=None
        if 'TEXCOORD_0' in A and textured(p.get('material')):uv,_=rd(A['TEXCOORD_0']);keys.append(np.round(uv*4096).astype(np.int64))
        ck=[k for k in A if k.startswith('COLOR')]
        if ck:
            c,ca=rd(A[ck[0]]);f=c.astype(np.float64)/(65535 if ca['componentType']==5123 else 255 if ca['componentType']==5121 else 1);f=np.concatenate([f,np.ones((len(f),1))],1) if f.shape[1]==3 else f;co=np.clip(np.round(f*255),0,255).astype(np.uint8);keys.append(co.astype(np.int64))
        I,_=rd(p['indices']);K=np.concatenate(keys,1);_,first,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1)
        order=np.argsort(first);rank=np.empty(len(order),np.int64);rank[order]=np.arange(len(order));sel=first[order];I=rank[inv[I[:,0]]]
        q=q[sel];n8=n8[sel]
        pad=np.zeros((len(q),4),np.uint16);pad[:,:3]=q;na={}
        na['POSITION']=put(pad,5123,'VEC3',False,8,mn=[int(x) for x in q.min(0)],mx=[int(x) for x in q.max(0)])
        pn=np.zeros((len(q),4),np.int8);pn[:,:3]=n8;na['NORMAL']=put(pn,5120,'VEC3',True,4)
        if uv is not None:na['TEXCOORD_0']=put(uv[sel].astype(np.float32),5126,'VEC2')
        if co is not None:na['COLOR_0']=put(co[sel],5121,'VEC4',True,4)
        p['attributes']=na;big=len(q)>65535;p['indices']=put(I.astype(np.uint32 if big else np.uint16),5125 if big else 5123,'SCALAR',target=34963)
for im in J.get('images',[]):
    v=J['bufferViews'][im['bufferView']];o=v.get('byteOffset',0)
    while len(buf)%4:buf.append(0)
    views.append({'buffer':0,'byteOffset':len(buf),'byteLength':v['byteLength']});buf.extend(bn[o:o+v['byteLength']]);im['bufferView']=len(views)-1
while len(buf)%4:buf.append(0)
J['accessors']=accs;J['bufferViews']=views;J['buffers']=[{'byteLength':len(buf)}]
for k in('extensionsUsed','extensionsRequired'):J[k]=sorted(set(J.get(k,[]))|{'KHR_mesh_quantization'})
js=json.dumps(J,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
open(out,'wb').write(struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+bytes(buf))
import zlib;d=open(out,'rb').read();print(src,len(b),'->',len(d),'zipped',len(zlib.compress(d,9)),'verts',nv,sum(a['count'] for a in accs if a['type']=='VEC3')//2)
