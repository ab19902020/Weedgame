#!/bin/bash
# dive.sh PORT PREFIX : a real dive with the game's camera: splash, going down, swimming along, looking up
P=$1; N=$2; I='GC.input'
./ev.sh $P "$(cat sea.js);GC.world.setHour?.(13);Q.hud(false);await Q.swimAt(-4306,-6374);Q.cam(null);const B=GC.brothers;B.cam.yaw=1.2;B.cam.pitch=.25;const i=GC.input;if(!i._ax){i._ax=i.axis.bind(i);i.axis=()=>i._f||i._ax()}i._f={x:0,y:-1};await Q.frames(14);const k=i.consume.bind(i);let once=1;i.consume=n=>n==='dive'&&once?(once=0,true):k(n);await Q.frames(5);return JSON.stringify([B.me.swimming,B.swimS])"
./ev.sh $P shot ${N}splash; ./ev.sh $P "i=GC.input;i.held.add('crouch');await Q.frames(16);return JSON.stringify(GC.brothers.swimS)"; ./ev.sh $P shot ${N}down
./ev.sh $P "GC.input.held.delete('crouch');GC.brothers.cam.pitch=.18;await Q.frames(40);return JSON.stringify([GC.brothers.swimS,Q.info().i,GC.brothers.me.y])"; ./ev.sh $P shot ${N}along
