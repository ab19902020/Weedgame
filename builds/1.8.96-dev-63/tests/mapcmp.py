# compares the drawn map (home overview, then city sheets) with the game's own coast. usage: mapcmp.py OUT [fix]
import json,sys,os
from PIL import Image
W='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/world/';m=json.load(open(W+'manifest.json'))
X0,Z0,X1,Z1=-18432,-18432,15360,9216;K=24;w,h=(X1-X0)//K,(Z1-Z0)//K;C=Image.new('RGB',(w,h),(141,207,226));o=m['overview'];fix=len(sys.argv)>2
def sheet(o,path):
    b=o['tile']*o['mpx']
    for i in range(-(-o['w']//o['tile'])):
        for j in range(-(-o['h']//o['tile'])):
            f=W+path%(i,j)
            if not os.path.exists(f):continue
            p=Image.open(f).convert('RGBA').resize((b//K,b//K),Image.NEAREST)
            if 0:
                d=p.load()
                for y in range(p.height):
                    for x in range(p.width):
                        if d[x,y][:3]==(141,207,226):d[x,y]=(0,0,0,0)
            C.paste(p,((o['x0']+i*b-X0)//K,(o['z0']+j*b-Z0)//K),p)
sheet(o,'overview/%d_%d.png')
for c in m['cities']:sheet(c['map'],'city/'+c['key']+'/map/%d_%d.png')
L=open('/tmp/claude-0/sea.txt').read().split('\n');px=C.load();a=b=n=0;D=C.copy();q=D.load()
for j,r in enumerate(L):
    for i,ch in enumerate(r):
        x,y=i*4+2,j*4+2
        if x>=w or y>=h:continue
        sea=abs(px[x,y][0]-141)<6 and abs(px[x,y][1]-207)<6 and abs(px[x,y][2]-226)<6;n+=1
        if ch=='0' and sea:
            a+=1
            for u in range(4):
                for v in range(4):q[i*4+u,j*4+v]=(255,0,0)
        if ch=='1' and not sea:
            b+=1
            for u in range(4):
                for v in range(4):q[i*4+u,j*4+v]=(160,0,200)
print('cells',n,'land in the game but sea on the map',a,'(red)  sea in the game but land on the map',b,'(purple)');D.save(sys.argv[1])
