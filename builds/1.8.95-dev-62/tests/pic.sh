#!/bin/bash
# pic.sh OUT "x z heading hour weather [up aim]" ... : pictures of the new build (page on 9321), pasted in two columns
cd "$(dirname "$0")"; O=$1; shift; i=0; p=${PT:-9321}
for v in "$@"; do i=$((i+1)); set -- $v; J="const g=GC;const at=Math.abs((window._sx??1e9)-($1))+Math.abs((window._sz??1e9)-($2));if(at>1){await PF.go($1,$2,$3);window._sx=$1;window._sz=$2}g.world.setHour($4);g.world.force('$5');if(!window.KEEP)g.peds.list.length=0;const s=g.world.s.seg;for(let k=0;k<30;k++){s.blend=.01;MY(1/20,false)}for(let k=0;k<4;k++)MY(1/30,true);const m=g.brothers.me,h=$3,e=[m.x,m.y+(${6:-2.2}),m.z],a=[m.x+Math.cos(h)*20,m.y+(${7:-3.4}),m.z+Math.sin(h)*20];g.post.setScale(.95);await VW(e,a,{n:3});return [g.world.cur.rain,g.world.cur.snow,g.U.night.value].map(x=>+(x||0).toFixed(2)).join()+' '+[m.x,m.y,m.z].map(q=>q.toFixed(0))"
 echo "$i $v: $(EVT=500 ./ev.sh $p "$J")"; curl -s "http://127.0.0.1:$p/grab?name=pic$i" >/dev/null; done
cd ../shots; python3 - $O $i <<'P'
import sys
from PIL import Image
n=int(sys.argv[2]);ims=[Image.open(f'pic{i+1}.jpg') for i in range(n)];w,h=ims[0].size;c=2 if n>1 else 1
o=Image.new('RGB',(w*c,h*((n+c-1)//c)))
for k,i in enumerate(ims):o.paste(i,((k%c)*w,(k//c)*h))
o.save(sys.argv[1]+'.jpg',quality=90)
P
