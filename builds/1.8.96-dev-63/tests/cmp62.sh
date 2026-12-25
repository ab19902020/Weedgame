#!/bin/bash
# cmp62.sh WWW TAG : cost of the same places without drawing
cd "$(dirname "$0")"; for q in $(pgrep -f "node rig[gp].cjs"); do kill $q; done; sleep 2
(WWW=$1 NOSUB=1 W=1170 H=540 bash boot62.sh 9330 | tail -1); for f in perf62 race1 racerun mem62; do ./ev.sh 9331 "$(cat $f.js)" >/dev/null; done
for p in "town -2857 -2194" "manchester -2148 -15511" "london 1000 -9000"; do set -- $p; ./ev.sh 9331 "const t=await PF.go($2,$3,0);for(let i=0;i<60;i++)MY(1/60,true);const r=await PF.run(180);return '$1 load '+t+' ms '+JSON.stringify(r)"; done
