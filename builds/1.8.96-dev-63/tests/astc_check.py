import json,base64,numpy as np,texture2ddecoder as t
from PIL import Image
import astc_encoder as ae
from astc_encoder import *
o=json.load(open('o.json'));rows=[]
for k,q in enumerate(o):
    a=base64.b64decode(q['a']);r=np.frombuffer(base64.b64decode(q['r']),np.uint8).reshape(512,512,4)
    d=np.frombuffer(t.decode_astc(a,512,512,4,4),np.uint8).reshape(512,512,4)[:,:,[2,1,0,3]]
    # second, independent: ARM's own unpacker
    try:
        cfg=ASTCConfig(ASTCProfile.LDR,4,4);c=ASTCContext(cfg);im=ASTCImage(ASTCType.U8,512,512,1);c.decompress(a,im,ASTCSwizzle());d2=np.frombuffer(im.data,np.uint8).reshape(512,512,4)
        im2=ASTCImage(ASTCType.U8,512,512,1,r.tobytes());ref=c.compress(im2,ASTCSwizzle());im3=ASTCImage(ASTCType.U8,512,512,1);c.decompress(ref,im3,ASTCSwizzle());d3=np.frombuffer(im3.data,np.uint8).reshape(512,512,4)
    except Exception as e: d2=d3=None;print(e)
    ps=lambda x:round(10*np.log10(65025/max(1e-9,((x[:,:,:3].astype(float)-r[:,:,:3])**2).mean())),1)
    print(q['n'],'mip',q['m'],'low alpha',q['low'],'PSNR',ps(d),'ARM unpack',ps(d2) if d2 is not None else None,'ARM pack',ps(d3) if d3 is not None else None,'max',np.abs(d[:,:,:3].astype(int)-r[:,:,:3]).max())
    rows.append(np.concatenate([r[100:356,100:356,:3],d[100:356,100:356,:3]],1))
Image.fromarray(np.concatenate(rows[:6],0)).save('cmp.png')
