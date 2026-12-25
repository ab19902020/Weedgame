#!/bin/bash
# rpic.sh OUT race hour weather "sec[:js]" ... : pictures during a race through the game's own camera
cd "$(dirname "$0")"; O=$1; R=$2; H=$3; W=$4; shift 4; p=${PT:-9321}; i=0
EVT=500 ./ev.sh $p "const r=await RC.start('$R');GC.world.setHour($H);GC.world.force('$W');const s=GC.world.s.seg;for(let k=0;k<20;k++){s.blend=.01;MY(1/60,true)}GC.skyBake.update(0,true);GC.ibl?.update(0,true);GC.post.setScale(.95);window.NOSUB=0;window.NOR=0;GC.post.render();window.NOR=1;return r"
for v in "$@"; do i=$((i+1)); s=${v%%:*}; J=""; [[ "$v" == *:* ]] && J=${v#*:}; EVT=560 ./ev.sh $p "GC.world.setHour($H);window.NOSUB=1;const T0=performance.now();const a=await RC.run($s);window.NOSUB=0;const T1=performance.now();$J;GC.post.setScale(.95);window.NOSUB=0;window.NOR=0;GC.skyBake.update(0,true);GC.ibl?.update(0,true);window.NOR=1;return ((T1-T0)/1000|0)+'s run '+a+' | '+await SNAP()"; curl -s "http://127.0.0.1:$p/grab?name=rp$i" >/dev/null; done
cd ../shots; python3 - $O $i <<'P'
import sys
from PIL import Image
n=int(sys.argv[2]);ims=[Image.open(f'rp{i+1}.jpg').convert('RGB') for i in range(n)];w,h=ims[0].size;c=2 if n>1 else 1
o=Image.new('RGB',(w*c,h*((n+c-1)//c)))
for k,i in enumerate(ims):o.paste(i,((k%c)*w,(k//c)*h))
o.save(sys.argv[1]+'.jpg',quality=90)
P
