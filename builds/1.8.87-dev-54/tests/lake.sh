#!/bin/bash
# lake.sh PORT PREFIX : South Lake from the surface and from below; the reef must stay out of it
./ev.sh $1 "$(cat sea.js);Q.hud(false);GC.world.setHour?.(13);await Q.go(-3445,-1263);await Q.swimAt(-3330,-1131);const w=GC.tiles.waterLevel(-3330,-1131),t=GC.tiles.terrain(-3330,-1131);Q.cam([-3330,w+1.6,-1131],[-3360,w-2,-1160],62);await Q.frames(8);return JSON.stringify([w,t,GC.brothers.me.swimming])"
timeout 25 ./ev.sh $1 shot $2lake
./ev.sh $1 "const w=GC.tiles.waterLevel(-3330,-1131),t=GC.tiles.terrain(-3330,-1131);Q.cam([-3330,(w+t)/2,-1131],[-3345,(w+t)/2-.3,-1145],70);await Q.frames(10);const R=GC.underwater.reef54;return JSON.stringify([GC.underwater.on,GC.underwater.sea54,R.kinds.map(k=>k.M.count),R.big.map(b=>b.m.visible),Q.info().i])"
timeout 25 ./ev.sh $1 shot $2lakeu
