#!/bin/bash
# cars.sh PORT NAME n ang d h fov : close-ups of drivers in n different cars
cd "$(dirname "$0")"; P=$1; N=$2; n=()
./ev.sh $P "$(cat car.js);Q.hud(false);for(const e of document.querySelectorAll('body *'))if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.visibility='hidden';const PP=GC.post;if(!Q._ss){Q._ss=PP.setScale.bind(PP);PP.setScale=()=>{}}Q._ss(1);Q.off(false);await Q.frames(2,20000);GC.world.setHour?.(13);if(!Q._tu)Q._tu=GC.traffic.update;delete GC.traffic.update;await new Promise(r=>setTimeout(r,400));GC.traffic.update=()=>{};window.__c=Q.cars().slice(0,$3);Q.off(true);return __c.map(v=>v.model+(v.seated71?.pas58?'+1':'')).join(' ')"; echo
for i in $(seq 0 $(($3-1))); do ./ev.sh $P "const v=__c[$i];if(!v)return;const m=GC.brothers.me;m.x=v.x-Math.cos(v.heading)*5.5;m.z=v.z-Math.sin(v.heading)*5.5;m.y=v.y;Q.off(false);for(let k=0;k<4;k++){Q.carcam(v,${4:-.5},${5:-3.2},${6:-1.45},${7:-36});await Q.frames(1,20000)}return 1" >/dev/null; ./ev.sh $P shot ${N}_$i >/dev/null; n+=(${N}_$i); done; ./ev.sh $P 'Q.off(true);delete GC.traffic.update;return 1' >/dev/null
python3 join.py $N 2 "${n[@]}"
