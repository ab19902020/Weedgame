#!/bin/bash
# boot.sh PORT ["query"]: a test page, ready on the runway, with the crash rig in it
cd "$(dirname "$0")"; P=$1; for q in $(pgrep -f "node rigg.cjs .* $P "); do kill $q; for k in 1 2 3 4 5 6; do kill -0 $q 2>/dev/null || break; sleep .5; done; kill -9 $q 2>/dev/null; done
(W=${W:-960} H=${H:-432} GPU=$GPU setsid nohup node rigg.cjs ${WWW:-../game57/assets/www} $P "${2:-backend=webgl&time=13&weather=clear&quality=medium&fresh=1}" ../shots > rig$P.log 2>&1 &)
for i in $(seq 1 40); do r=$(timeout 4 ./ev.sh $((P+1)) "return [!!window.GC,!!GC.hud?.menu,!!GC.interiors,!!GC.brothers?.me].join(' ')" 2>/dev/null); [[ $r == "true true true true"* ]] && break; sleep 1; done
timeout 20 ./ev.sh $((P+1)) "$(cat crash.js)" >/dev/null; timeout 20 ./ev.sh $((P+1)) "$(cat hit.js)">/dev/null; [ -n "$NOGO" ] || timeout 100 ./ev.sh $((P+1)) "await CR.go(-10800,-8371,0);return CR.err.join('|')"; echo "ready $P $i"
