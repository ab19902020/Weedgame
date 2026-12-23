#!/bin/bash
# spot.sh PORT PREFIX i... : look along the road at numbered spots
P=$1;N=$2;shift 2;for i in $@;do s=$(python3 -I -c "import json;print(json.dumps(json.load(open('out/spots9.json'))[$i]))");./ev.sh $P "const s=$s;Q.hud(false);GC.world.setHour?.(13);await Q.go(s.cx-s.ux*14,s.cz-s.uz*14,Math.atan2(s.uz,s.ux));Q.cam([s.cx-s.ux*9,s.y+3.2,s.cz-s.uz*9],[s.x,s.y+.3,s.z],62);await Q.frames(8);return 1">/dev/null;timeout 25 ./ev.sh $P shot $N$i;done
