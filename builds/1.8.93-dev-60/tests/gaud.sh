#!/bin/bash
# gaud.sh PORT PART : at High on WebGPU, go through a group of modes; every shader is really built, nothing is drawn.
cd "$(dirname "$0")"; P=$1;C=$((P+1)); for q in $(pgrep -f "node rigg.cjs .* $P "); do kill $q; sleep .5; kill -9 $q 2>/dev/null; done
(NOSUB=1 GPU=1 W=480 H=216 setsid nohup node rigg.cjs ${WWW:-../game57/assets/www} $P "backend=webgpu&time=${T:-13}&weather=${WX:-clear}&quality=${QL:-high}&fresh=1" ../shots > rig$P.log 2>&1 &)
for i in $(seq 1 20); do r=$(timeout 4 ./ev.sh $C "return [!!window.GC,!!GC.hud?.menu,!!GC.brothers?.me,typeof __ev('LastBus58')].join(' ')" 2>/dev/null); [[ $r == *function* ]] && break; sleep 1.5; done
timeout 9 ./ev.sh $C "$(cat lib.js)" >/dev/null; timeout 9 ./ev.sh $C "window.Q??={};window.AE=[];const oe=console.error;console.error=(...a)=>{AE.push(a.map(x=>x?.stack||String(x)).join(' ').slice(0,300));oe(...a)};GC.hud.menu.close();return 1" >/dev/null
[ "$2" = bus ] || ./ready.sh $C 60; timeout 100 ./ev.sh $C "const PART='$2';$(cat gaud.js)"
