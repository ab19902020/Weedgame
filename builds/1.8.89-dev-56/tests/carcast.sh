#!/bin/bash
# carcast.sh PORT NAME 'models' [ang d h fov] : photograph one car of each model with its driver, standing beside it
cd "$(dirname "$0")"; P=$1; N=$2; n=(); L=($3)
./ev.sh $P "$(cat car.js);Q.hud(false);GC.world.setHour?.(13);for(const e of document.querySelectorAll('body *'))if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.visibility='hidden';const PP=GC.post;if(!Q._ss){Q._ss=PP.setScale.bind(PP);PP.setScale=()=>{}}Q._ss(1);delete GC.traffic.update;await new Promise(r=>setTimeout(r,300));const C=Q.cars();window.__v=C.sort((a,b)=>a.v-b.v)[0];GC.traffic.update=()=>{};return __v.model" >/dev/null
for m in "${L[@]}"; do ./ev.sh $P "const v=__v;const C=GC.vehicleRenderer.constructor;v.model='$m';v.def=Q.defs?.['$m']||v.def;v.seated71=null;v.camInside=false;const m8=GC.brothers.me;m8.x=v.x-Math.cos(v.heading)*5.5;m8.z=v.z-Math.sin(v.heading)*5.5;m8.y=v.y;Q.off(false);for(let k=0;k<4;k++){Q.carcam(v,${4:-.5},${5:-2.9},${6:-1.5},${7:-42});await Q.frames(1,20000)}return 1" >/dev/null; ./ev.sh $P shot ${N}_$m >/dev/null; n+=(${N}_$m); done
./ev.sh $P 'Q.off(true);delete GC.traffic.update;return 1' >/dev/null; python3 join.py $N 2 "${n[@]}"
