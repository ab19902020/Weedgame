#!/bin/bash
# night.sh OUT hour weather heading "js1" "js2" ... : same view, different light settings, one below the other two by two
cd "$(dirname "$0")"; O=$1; H=$2; W=$3; D=$4; shift 4; i=0
for v in "$@"; do i=$((i+1)); J="const g=GC;const T=__ev('tune58');window.T0||=JSON.stringify(T);Object.assign(T,JSON.parse(T0));$v;g.world.setHour($H);g.world.force('$W');g.peds.list.length=0;const s=g.world.s.seg;for(let k=0;k<30;k++){s.blend=.01;MY(1/20,false)}for(let k=0;k<4;k++)MY(1/30,true);window._skh=null;const m=g.brothers.me,h=$D,e=[m.x,m.y+(${EY:-2.2}),m.z],a=[m.x+Math.cos(h)*20,m.y+(${AY:-3.4}),m.z+Math.sin(h)*20];g.post.setScale(.95);await VW(e,a,{n:3});return [g.U.night.value,g.scene.environmentIntensity,g.renderer.toneMappingExposure].map(x=>+(x||0).toFixed(2)).join()+' '+T0"
 echo "$i: $(EVT=500 ./ev.sh ${PT:-9321} "$J")"; curl -s "http://127.0.0.1:${PT:-9321}/grab?name=ntt$i" >/dev/null; done
cd ../shots; python3 - $O $i <<'P'
import sys
from PIL import Image
import numpy as np
n=int(sys.argv[2]);ims=[Image.open(f'ntt{i+1}.jpg').convert('RGB') for i in range(n)];w,h=ims[0].size;c=2 if n>1 else 1
o=Image.new('RGB',(w*c,h*((n+c-1)//c)))
for k,i in enumerate(ims):o.paste(i,((k%c)*w,(k//c)*h));a=np.asarray(i,float).mean(2);print(k+1,'mean',a.mean().round(1),'p5/25/50/75/95',np.percentile(a,[5,25,50,75,95]).round())
o.save(sys.argv[1]+'.jpg',quality=90)
P
