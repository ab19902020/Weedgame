#!/bin/bash
# brun.sh BID REV : drive one bridge and print the result
cd "$(dirname "$0")"; PORT=${PORT:-8095}; ./ev.sh $PORT "Q.off(true);window.brd=null;const BID='$1',REV=$2,LIM=${3:-260},SPD=36;$(cat bdrive.js)" > /dev/null
for i in $(seq 1 90); do r=$(./ev.sh $PORT 'const L=window.brd;return L&&JSON.stringify({done:L.done,err:L.err,t:Math.round(L.t),i:L.i,end:L.v,near:L.traffic,top:+(L.top||0).toFixed(1),bad:L.bad.length,b:L.bad.slice(0,5)})'); [[ "$r" == *'"done":true'* || "$r" == *'"err":"'* ]] && break; sleep 2; done; echo "$1 rev=$2 $r" | cut -c1-500
