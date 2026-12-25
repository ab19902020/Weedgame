#!/bin/bash
# startq.sh WWW RIG : page 9330 with exact memory figures and the /live profiler
cd "$(dirname "$0")"; for q in $(pgrep -x node); do grep -qa "rig[gpq]" /proc/$q/cmdline && { kill $q; sleep .5; kill -9 $q 2>/dev/null; }; done; sleep 1
(W=780 H=360 GPU=1 NOSUB=1 setsid nohup node ${2:-rigq}.cjs $1 9330 "time=13&weather=clear&quality=high&fresh=1" ../shots > rig9330.log 2>&1 &)
for i in $(seq 90); do r=$(timeout 4 ./ev.sh 9331 "return [!!window.GC,!!GC.hud?.menu,!!GC.interiors,!!GC.brothers?.me].join(' ')" 2>/dev/null); [[ $r == "true true true true"* ]] && break; sleep 1; done
for f in perf62 race1 racerun leak62 heap; do ./ev.sh 9331 "$(cat $f.js)" >/dev/null; done
./ev.sh 9331 "GC.renderer.setAnimationLoop(null);for(let i=0;i<60;i++)MY(1/30,true);return GC.racing.events.length+' '+await HP()"
