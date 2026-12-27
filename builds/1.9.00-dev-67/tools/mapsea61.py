#!/usr/bin/env python3
# mapsea61.py WWW [BACKUP]: the four city sheets of the road atlas each painted their sea over the islands next to them (the north of Reading,
# Manchester's airport, the east of Liverpool ... were drawn as water). A sea pixel stays only where the game really has sea (seamask61.json, 16 m).
import json,os,sys,zlib,base64,shutil
from PIL import Image
www=sys.argv[1];bak=sys.argv[2] if len(sys.argv)>2 else None;here=os.path.dirname(os.path.abspath(__file__))
man=json.load(open(www+'/world/manifest.json'));M=json.load(open(here+'/seamask61.json'));SEA=(141,207,226);tot=[0,0]
for c in man['cities']:
    m=c['map'];k=M[c['key']];B=zlib.decompress(base64.b64decode(k['z']));W=k['W'];q=16//m['mpx'];n=m['tile']//q
    for i in range(m['w']//m['tile']):
        for j in range(m['h']//m['tile']):
            f=f"{www}/world/city/{c['key']}/map/{i}_{j}.png";p=Image.open(f)
            if p.info.get('transparency') is not None:continue
            if bak:os.makedirs(f"{bak}/{c['key']}",exist_ok=True);shutil.copy(f,f"{bak}/{c['key']}/{i}_{j}.png")
            assert p.mode=='P';pal=p.getpalette();cols=[tuple(pal[a:a+3]) for a in range(0,len(pal),3)];sea={a for a,x in enumerate(cols) if x==SEA}
            used={v for _,v in p.getcolors(256)}
            if not sea&used:continue
            free=next(a for a in range(256) if a not in used);px=p.load();hit=0
            for y in range(p.height):
                for x in range(p.width):
                    if px[x,y] in sea:
                        t=(j*n+y//q)*W+i*n+x//q
                        if not B[t>>3]>>(t&7)&1:px[x,y]=free;hit+=1
            if hit:
                while len(pal)<(free+1)*3:pal+=list(SEA)
                pal[free*3:free*3+3]=SEA;p.putpalette(pal);p.save(f,optimize=True,transparency=free);tot[0]+=1;tot[1]+=hit
print('sheets changed',tot[0],'pixels opened',tot[1])
