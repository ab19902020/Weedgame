#!/bin/bash
# gpu.sh PORT CITY "query" : Night Bus on WebGPU with a phone's feature set, straight from the title
cd "$(dirname "$0")"; P=$1;C=$((P+1)); for q in $(pgrep -f "node rigg.cjs .* $P "); do kill $q; sleep .5; kill -9 $q 2>/dev/null; done;  (DEBUG=pw:browser GPU=${GPU-1} setsid nohup node rigg.cjs ${WWW:-../game57/assets/www} $P "${3:-backend=webgpu&time=13&weather=clear&quality=medium&fresh=1}" ../shots > rig$P.log 2>&1 &)
for i in $(seq 1 24); do r=$(timeout 4 ./ev.sh $C "return [!!window.GC,!!GC.hud?.menu,!!GC.interiors,!!GC.brothers?.me,typeof __ev('LastBus58'),window.GERR?.length].join(' ')" 2>/dev/null); [[ $r == *function* || $r == *closed* ]] && break; sleep 1.5; done; echo "start $i $r"
timeout 9 ./ev.sh $C "$(cat lib.js)" >/dev/null; timeout 9 ./ev.sh $C "window.Q??={};GC.hud.menu.close();window.STEP=null;window.LBCITY='$2';$(cat lb0.js)" | head -c 300
for i in $(seq 1 50); do sleep 1.5; r=$(timeout 5 ./ev.sh $C "return [!!window.STEP,!!window.LB?.ready,!!window.LB?.closed,window.LBT||0,LBE?.length,window.GERR?.length,JSON.stringify(window.PIPE||0),GC.renderer.backend.isWebGPUBackend].join(' ')" 2>&1|head -c 300); [[ $r == true* ]] && break; done; echo "$2 $r"
timeout 5 ./ev.sh $C "return [...new Set(window.GERR||[])].slice(0,8).join('\n=====\n')+'\nLBE '+(window.LBE||[]).slice(0,4).join('\n')" | cut -c1-1500 | head -60
