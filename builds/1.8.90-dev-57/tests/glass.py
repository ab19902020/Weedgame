import json,numpy as np,sys
from PIL import Image
W='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/vehicles/'
for f in ['carpack','realcars','sportcars','supercars','trucks','extras','meshycars','services']:
    J=json.load(open(W+f+'.json'));B=open(W+f+'.bin','rb').read();h=J['layout'];d=J['vertices']
    P=np.frombuffer(B,np.float32,d*3,h['position']['offset']).reshape(-1,3);N=np.frombuffer(B,np.int8,d*4,h['normal']['offset']).reshape(-1,4)
    U=np.frombuffer(B,np.uint16,d*2,h['uv']['offset']).reshape(-1,2)/65535;Q=np.frombuffer(B,np.uint8,d,h['part']['offset'])
    I=np.frombuffer(B,np.uint32 if h['index'].get('type')=='u32' else np.uint16,J['indices'],h['index']['offset'])
    for c in J['cars']:
        i=I[c['iStart']:c['iStart']+c['iCount']].reshape(-1,3).astype(int)+c['vStart'];p=P[i];A=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1)/2
        tex=c.get('tex') or f+'.jpg';im=np.asarray(Image.open(W+tex).convert('RGB'));uv=U[i].mean(1);px=im[np.clip((uv[:,1]*im.shape[0]).astype(int),0,im.shape[0]-1),np.clip((uv[:,0]*im.shape[1]).astype(int),0,im.shape[1]-1)]
        H=c['H'];y=p[:,:,1].mean(1);up=y>H*.6;side=np.abs(N[i].mean(1)[:,1])<100;pt=Q[i[:,0]];dark=px.max(1)<60
        g=(pt==1)&up;k=(pt!=1)&up&dark&side
        print(f"{f:10}{c['name']:14} glass {A[g].sum():5.2f} m2  dark not glass up high {A[k].sum():5.2f}  glassMap {c.get('glassMap',0)}  parts {np.bincount(pt).tolist()}")
