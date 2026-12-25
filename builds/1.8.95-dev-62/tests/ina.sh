#!/bin/bash
# ina.sh OUT room corner hour "js1" "js2" ...
cd "$(dirname "$0")"; O=$1; R=$2; C=$3; H=$4; shift 4; i=0
for v in "$@"; do i=$((i+1)); J="const g=GC,L=__ev('look62');window.L0||=JSON.stringify(L);Object.assign(L,JSON.parse(L0));$v;g.world.setHour($H);g.world.force('clear');for(let k=0;k<20;k++)MY(1/20,false);const[e,a]=ROOM62('$R',$C);for(let k=0;k<6;k++)MY(1/30,true);window._skh=null;g.post.setScale(.95);await VW(e,a,{n:3,fov:72});return g.brothers.me.inside+' '+g.renderer.toneMappingExposure.toFixed(2)"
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
