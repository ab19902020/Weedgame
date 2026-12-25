#!/bin/bash
# ab.sh TAG hour weather "js": the same place on both pages (old 9321, new 9331) side by side with a difference picture; mean colour of the ground printed
cd "$(dirname "$0")"; J="const g=GC;g.world.setHour($2);g.world.force('$3');g.peds.list.length=0;const s=g.world.s.seg;for(let k=0;k<30;k++){s.blend=.01;MY(1/20,false)}window._skh=null;$4;const m=g.brothers.me,h=${HD:-.6},e=[m.x,m.y+${EY:--3.2},m.z],a=[m.x+Math.cos(h)*20,m.y+${AY:--3.4},m.z+Math.sin(h)*20];g.post.setScale(.9);await VW(e,a,{n:3});return ['wet','night','ibl','puddle','snowCover'].map(k=>k+' '+(+g.U[k].value).toFixed(2)).join()+' amb '+(g.scene.environmentIntensity)"
for p in 9321 9331; do (EVT=420 ./ev.sh $p "$J"; curl -s "http://127.0.0.1:$p/grab?name=ab_$p" >/dev/null) & done; wait
cd ../shots; python3 - $1 <<'P'
import sys
from PIL import Image,ImageChops
import numpy as np
a,b=[Image.open(f'ab_{p}.jpg').convert('RGB') for p in(9321,9331)];w,h=a.size;d=ImageChops.difference(a,b).point(lambda v:min(255,v*4))
o=Image.new('RGB',(w*2,h*2));o.paste(a,(0,0));o.paste(b,(w,0));o.paste(d,(0,h));o.save(sys.argv[1]+'.jpg',quality=90)
A,B=np.asarray(a,float),np.asarray(b,float);print('mean |d|',abs(A-B).mean().round(2),'ground',A[250:,300:].mean((0,1)).round(1),B[250:,300:].mean((0,1)).round(1),'sky',A[:80].mean((0,1)).round(1),B[:80].mean((0,1)).round(1))
P
