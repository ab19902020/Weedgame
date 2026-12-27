#!/bin/bash
# p66.sh PORT [quality]: a quiet page on the runway with the people helpers loaded
cd "$(dirname "$0")"; P=$1; E=$((P+1)); W=960 H=540 timeout 55 bash boot62.sh $P "time=13&weather=clear&quality=${2:-medium}" 2>&1 | tail -1
for f in perf62 view62 a66; do ./ev.sh $E "$(cat $f.js)" >/dev/null; done
EVT=30 ./ev.sh $E "const m=GC.brothers.me;m.x=-10800;m.z=-8371;m.y=GC.tiles.ground(m.x,m.z,60)??33;AR.clear();try{await PF.settle(20000)}catch(e){}AR.clear();return [m.x,m.y,m.z,GC.frame].join()"
