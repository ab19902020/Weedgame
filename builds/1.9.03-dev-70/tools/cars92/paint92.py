# marks the painted panels of the black SUV (part 3) and gives the estate and the off-roader their paint colour, so all three can be any colour
import json,numpy as np
from PIL import Image
D='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/vehicles/'
j=json.load(open('/tmp/claude-0/carpack.orig.json'));b=bytearray(open('/tmp/claude-0/carpack.orig.bin','rb').read());h=j['layout'];n=j['vertices']
U=np.frombuffer(b,'<u2',n*2,h['uv']['offset']).reshape(-1,2)/65535;K=np.frombuffer(b,'u1',n,h['part']['offset']).copy();I=np.frombuffer(b,'<u2',j['indices'],h['index']['offset']).astype(int)
im=np.asarray(Image.open(D+'carpack.jpg').convert('L')).astype(int)
c=[c for c in j['cars'] if c['name']=='suv2'][0];v=c['vStart'];t=I[c['iStart']:c['iStart']+c['iCount']].reshape(-1,3)+v
uv=U[t].mean(1);px=np.clip((uv*2048).astype(int),0,2047);l=im[px[:,1],px[:,0]];ok=(l>=6)&(l<34)&(K[t[:,0]]==0)
yes=np.zeros(n,int);no=np.zeros(n,int)
for a in range(3): np.add.at(yes,t[ok][:,a],1);np.add.at(no,t[~ok][:,a],1)
m=(yes>0);print('painted corners',m.sum(),'shared with other parts',(m&(no>0)).sum());m&=yes>=no;K[m]=3
b[h['part']['offset']:h['part']['offset']+n]=K.tobytes();open(D+'carpack.bin','wb').write(b)
lin=lambda q:round((q/255/12.92 if q<=10 else ((q/255+.055)/1.055)**2.4),4)
for c in j['cars']:
    if c['name']=='suv2': c['paint']=[lin(16)]*3;c['masked']=True
    if c['name']=='wagon': c['paint']=[lin(92),lin(149),lin(160)]
    if c['name']=='offroad': c['paint']=[lin(32),lin(48),lin(1)]
json.dump(j,open(D+'carpack.json','w'),separators=(',',':'));print([c['paint'] for c in j['cars']])
