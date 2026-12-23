#!/bin/bash
# f1rain.sh PORT name hour weather : a moving race shot from behind, straight to the grid
./ev.sh $1 "const w=GC.world;w.force?.('$4');w.setHour?.($3);w.s&&(w.s.wet=1);document.getElementById('hud').style.display='none';const b=GC.brothers;b.cam.car=${5:-0};await Q.wait(()=>GC.racing.race?.state==='racing',50000);const Z=__ev('Z');GC.input.keys.add('KeyW');for(let i=0;i<${6:-16};i++)await Q.frames(1);return [Z.wet.value,Z.night.value,GC.wet54?.level,GC.wet54?.spray?.n,b.vehicleOf(b.me)?.sp,Q.info().i]" | tr -d '\n '; ./ev.sh $1 shot $2
