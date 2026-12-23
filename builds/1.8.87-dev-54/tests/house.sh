#!/bin/bash
# house.sh PORT PREFIX KIND N X Z HOUR room:corner:level... : reload-free, go into a house and photograph rooms
P=$1; N=$2; K=$3; I=$4; ./ev.sh $P "$(cat inside.js);GC.world.setHour?.($7);await Q.go($5,$6);return JSON.stringify(await Q.inside('$K',$I))" | cut -c1-700; shift 7; i=0
for r in "$@"; do IFS=: read a c l <<<"$r"; i=$((i+1)); ./ev.sh $P "return JSON.stringify(await Q.room('$a',$c,0))" | tr -d '\n'; ./ev.sh $P shot $N$i; done
