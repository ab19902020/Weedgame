#!/bin/bash
# cost.sh PORT : drawing cost at fixed cameras (4 directions, median of 8 frames), once the map has loaded
P=$1; ./ev.sh $P "$(cat lib.js)" >/dev/null; ./ev.sh $P "GC.hud.menu?.close?.();Q.hud(false);GC.world.setHour?.(13);GC.world.force?.('clear');return 1" >/dev/null
for s in "Reading centre|-7400,-2200" "Hungerford Drive|-7881.4,-3023.3" "Estate|-7349,3762" "Suburb|-4595.4,774.4" "Beach|-4310,-6200"; do n=${s%%|*}; c=${s##*|}
./ev.sh $P "Q.cam(null);await Q.go($c,0);await Q.wait(()=>!(GC.tiles.pending?.size),20000);const m=GC.brothers.me,x=m.x,y=m.y,z=m.z,c=[],t=[];const med=a=>a.sort((x,y)=>x-y)[a.length>>1];for(const a of [0,1.57,3.14,4.71]){Q.cam([x,y+3,z],[x+Math.cos(a)*50,y+2,z+Math.sin(a)*50],70);await Q.frames(2);for(let k=0;k<2;k++){await Q.frames(1);const i=Q.info().i;c.push(i.calls);t.push(i.tris)}}return '$n: '+med(c)+' calls, '+Math.round(med(t)/1000)+'k triangles'"; echo; done
