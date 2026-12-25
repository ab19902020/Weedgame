#!/bin/bash
# scn.sh OUT "x z heading hour weather|dx dy dz dist" ... : old (9321) left, new (9331) right, same place, hour and weather
O=$1; shift; i=0
for v in "$@"; do i=$((i+1)); set -- $v; J="const g=GC;const at=Math.abs((window._sx??1e9)-($1))+Math.abs((window._sz??1e9)-($2));if(at>1){await PF.go($1,$2,$3);window._sx=$1;window._sz=$2}g.world.setHour($4);g.world.force('$5');g.peds.list.length=0;const s=g.world.s.seg;for(let k=0;k<30;k++){s.blend=.01;MY(1/20,false)}for(let k=0;k<4;k++)MY(1/30,true);const m=g.brothers.me,h=$3,e=[m.x,m.y+${6:-3.2},m.z],a=[m.x+Math.cos(h)*20,m.y+${7:-3.4},m.z+Math.sin(h)*20];g.post.setScale(.9);await VW(e,a,{n:3});return [g.world.cur.rain,g.world.cur.snow,g.U.night.value].map(x=>+(x||0).toFixed(2)).join()"
 (timeout 150 ./ev.sh 9321 "$J" > /tmp/claude-0/s1; curl -s "http://127.0.0.1:9321/grab?name=so$i" >/dev/null) & (timeout 150 ./ev.sh 9331 "$J" > /tmp/claude-0/s2; curl -s "http://127.0.0.1:9331/grab?name=sn$i" >/dev/null) & wait; echo "$i $v: $(cat /tmp/claude-0/s1) | $(cat /tmp/claude-0/s2)"; done
cd ../shots; python3 - $O $i <<'P'
import sys
from PIL import Image
n=int(sys.argv[2]);ims=[Image.open(f'{a}{i+1}.jpg') for i in range(n) for a in('so','sn')];w,h=ims[0].size
o=Image.new('RGB',(w*2,h*n))
for k,i in enumerate(ims):o.paste(i,((k%2)*w,(k//2)*h))
o.save(sys.argv[1]+'.jpg',quality=90)
P
