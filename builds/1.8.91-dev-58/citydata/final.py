# final.py : the road heights as the game settles them at start-up (from the network dump), saved for the city builds' railways
import sys,json,zlib,struct,subprocess,numpy as np
S='/tmp/claude-0/s/402911906921/scratchpad'; W=S+'/game56/assets/www/world'
subprocess.run(['node','-e',"const v8=require('v8'),fs=require('fs');const m=v8.deserialize(fs.readFileSync('%s/qa/net56.v8')).msg;const p=Float32Array.from(m.pts),s=Uint32Array.from(m.pstart),c=Uint32Array.from(m.pcount);fs.writeFileSync('/tmp/claude-0/fp.bin',Buffer.from(p.buffer));fs.writeFileSync('/tmp/claude-0/fs.bin',Buffer.from(s.buffer));fs.writeFileSync('/tmp/claude-0/fc.bin',Buffer.from(c.buffer))"%S],check=True)
P=np.fromfile('/tmp/claude-0/fp.bin',np.float32).reshape(-1,3); st=np.fromfile('/tmp/claude-0/fs.bin',np.uint32); ct=np.fromfile('/tmp/claude-0/fc.bin',np.uint32)
src=open('/home/user/Weedgame/tools/world/merge_city.py').read(); i=src.index('DT ='); exec(src[i:src.index('\n',i)]); i=src.index('def read(f)'); exec(src[i:src.index('def pack')])
for c in json.load(open(W+'/manifest.json'))['cities']:
    a,b=c['net']; k=c['key']; q=np.concatenate([P[st[e]:st[e]+ct[e]] for e in range(a,b)]); h,n=read(f'{S}/city/out/{k[:3]}/network.bin'); o=n['pts'].reshape(-1,3)
    if len(o)!=len(q): print(k,"points differ",len(o),len(q)); continue
    d=q[:,1]-o[:,1]; e=np.repeat(np.arange(b-a),ct[a:b]); drv=(n['flags'][e]&16)>0; t=(n['flags'][e]&8)>0; dd=np.abs(d)[drv&~t]
    print(k,'plan moved',round(float(np.abs(q[:,[0,2]]-o[:,[0,2]]).max()),3),'driveable points',len(dd),'over .1:',int((dd>.1).sum()),'over .5:',int((dd>.5).sum()),'over 2:',int((dd>2).sum()),'max',round(float(dd.max()),2)); np.save(f'{S}/city/{k}/roads_final.npy',np.c_[q,o[:,1]])
