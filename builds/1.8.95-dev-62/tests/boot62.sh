#!/bin/bash
# boot62.sh PORT "query": the profiling page (WebGPU path, drawing commands built but not sent when NOSUB=1)
cd "$(dirname "$0")"; P=$1; for q in $(pgrep -f "node rig[gp].cjs .* $P "); do kill $q; sleep .5; kill -9 $q 2>/dev/null; done; sleep .5
(W=${W:-1170} H=${H:-540} GPU=${GPU-1} NOSUB=$NOSUB setsid nohup node rigp.cjs ${WWW:-../game57/assets/www} $P "${2:-time=13&weather=clear&quality=high&fresh=1}" ../shots > rig$P.log 2>&1 &)
for i in $(seq 1 60); do r=$(timeout 4 ./ev.sh $((P+1)) "return [!!window.GC,!!GC.hud?.menu,!!GC.interiors,!!GC.brothers?.me].join(' ')" 2>/dev/null); [[ $r == "true true true true"* ]] && break; sleep 1; done; echo "ready $P $i $(timeout 10 ./ev.sh $((P+1)) "return GC.backend+' '+GC.quality")"
