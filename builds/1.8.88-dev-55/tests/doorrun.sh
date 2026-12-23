#!/bin/bash
# doorrun.sh PORT OUT : census in five different places
: > $2
for p in "-1748 -533" "-7437 -2577" "6866 2452" "-3900 -3300" "1200 3600"; do set -- $1 $2 $p
timeout 50 ./ev.sh $1 "await Q.go($3,$4);const r=await doorCensus();return JSON.stringify({at:[$3,$4],sites:r.sites,ok:r.ok,off:r.off.length,none:r.none.length,multi:r.multi.length,k:r.byKind,ex:r.off.slice(0,6),nx:r.none.slice(0,3),mx:r.multi.slice(0,3)})" | tee -a $2; echo; done
