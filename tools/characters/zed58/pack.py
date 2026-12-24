# pack.py : the finished creatures as small binaries for the game: three levels of detail, 25 joints, four weights a corner
import sys,json,os,numpy as np;from PIL import Image;from anim import JN,IX,P0
OUT='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/characters/zed';os.makedirs(OUT,exist_ok=True);R={}
G2=lambda g:g
for kind in ['stray','patient','guard','bloater','flayed','boss','driver','suit','lass','lad','bobby']:
    if not os.path.exists(f'out/{kind}.npz'):continue
    d=np.load(f'out/{kind}.npz')
    if len(d['P'])>60000:print('too big',kind);continue
    nm=[str(x) for x in d['names']];MAP=np.array([IX[n] if n in IX else IX['hand_'+n.split('_')[-1]] for n in nm]);B=b'';L=[]
    for l in('','1','2'):
        P,N,UV,I,J,W,g=[d[k+l] for k in('P','N','UV','I','J','W','g')];J=MAP[J];n=len(P);w=np.zeros((n,len(JN)));np.add.at(w,(np.arange(n)[:,None],J),W);top=np.argsort(-w,1)[:,:4];tw=np.take_along_axis(w,top,1);tw/=tw.sum(1,keepdims=True);q=np.round(tw*255).astype(int);q[:,0]+=255-q.sum(1)
        # order the triangles for the graphics chip: by place along the body
        p=np.concatenate([np.round(P/2.2*32767),g[:,None].astype(int)*1000],1).astype('<i2');nn=np.concatenate([np.round(np.clip(N,-1,1)*127),np.zeros((n,1))],1).astype('i1');uv=np.round(np.clip(UV,0,1)*65535).astype('<u2');assert n<65536
        o=len(B);B+=p.tobytes()+nn.tobytes()+uv.tobytes()+top.astype('u1').tobytes()+q.astype('u1').tobytes();ix=I.astype('<u2').ravel();B+=ix.tobytes();B+=b'\0'*(-len(B)%4);L.append(dict(o=o,v=n,i=len(ix)))
    open(f'{OUT}/{kind}.bin','wb').write(B);R[kind]=L
    a=Image.open(f'out/{kind}_a.png').convert('RGB');nmap=Image.open(f'out/{kind}_n.png').convert('RGB');a.save(f'{OUT}/{kind}_a.webp',quality=84,method=6);nmap.save(f'{OUT}/{kind}_n.webp',quality=82,method=6);print(kind,[(x['v'],x['i']//3) for x in L],len(B)//1024,'KB',os.path.getsize(f'{OUT}/{kind}_a.webp')//1024,os.path.getsize(f'{OUT}/{kind}_n.webp')//1024)
m=json.load(open('out/zedclips.json'));m['kinds']=R;json.dump(m,open(f'{OUT}/zed.json','w'),separators=(',',':'));open(f'{OUT}/clips.bin','wb').write(open('out/zedclips.bin','rb').read())
