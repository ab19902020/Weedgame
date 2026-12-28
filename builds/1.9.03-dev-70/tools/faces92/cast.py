# The nineteen invented people of Photohuman as heads for the street: one picture for all, one file of small meshes.
import json,struct,sys,os
from PIL import Image
S='/tmp/claude-0/s/402911906921/scratchpad/';H=S+'heads/';O=S+'game57/assets/www/faces/'
W={'ingrid','mei','rosa','ellen','anjali','clara','helen','ruth','freya'};OLD={'samuel','walter','kenji','frank','ellen','ruth'}
P=json.load(open('/home/user/super3/photohuman/assets/people/index.json'));G=(4,5);C=(512,256)
at=Image.new('RGB',(G[0]*C[0],G[1]*C[1]));al=Image.new('L',(G[0]*256,G[1]*160));out=b'';J=[]
size={'p':(6),'q':3,'b':2,'t':4}
for k,p in enumerate(P):
    d=p['id'];b=open(H+d+'.bin','rb').read();assert b[:4]==b'HD92';n=struct.unpack('<I',b[4:8])[0];j=json.loads(b[8:8+n]);L=dict(j['lods'][1]);o=8+n;B=b'';N={}
    for key,ln in (('p',L['n']*6),('q',L['n']*3),('b',L['n']*2),('t',L['n']*4),('i',L['tris']*6)):
        a=b[o+L[key]:o+L[key]+ln];N[key]=len(B);B+=a+b'\0'*(-len(a)%4)
    for q in('shut','open'):L.pop(q,None)
    L.update(N);h=json.dumps({'v':1,'lods':[L],'tone':j['tone'],'hair':j['hair'],'bald':j['bald']},separators=(',',':')).encode();h+=b' '*(-len(h)%4);f=b'HD92'+struct.pack('<I',len(h))+h+B
    J.append({'id':d,'f':int(d in W),'old':d in OLD,'tone':[round(x,4)for x in j['tone']],'hair':[round(x,4)for x in j['hair']],'o':len(out),'n':len(f)});out+=f
    x,y=k%G[0],k//G[0];at.paste(Image.open(H+d+'_color.webp').convert('RGB').resize(C,Image.LANCZOS),(x*C[0],y*C[1]));al.paste(Image.open(H+d+'_alpha.webp').convert('L').resize((256,160),Image.LANCZOS),(x*256,y*160))
    print(d,L['tris'],L['n'],len(f))
at.save(O+'cast.jpg',quality=88,subsampling=0,optimize=True);al.save(O+'casta.jpg',quality=88,optimize=True);open(O+'cast.bin','wb').write(out);json.dump({'grid':G,'people':J},open(O+'cast.json','w'),separators=(',',':'))
print({f:os.path.getsize(O+f)for f in os.listdir(O)});at.resize((1024,640)).save(S+'shots/cast.jpg')
