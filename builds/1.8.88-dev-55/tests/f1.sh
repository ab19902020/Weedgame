#!/bin/bash
# f1.sh PORT : put the player on the F1 grid, driver's view
./ev.sh $1 "GC.hud.menu?.close?.();await Q.wait(()=>GC.brothers.me.y>0,30000);const r=GC.circuit.list()[0];await Q.go(r.x,r.z,0);GC.circuit.enter();await Q.wait(()=>GC.racing.race,60000);await Q.frames(4);GC.brothers.cam.car=3;await Q.frames(4);const v=GC.brothers.vehicleOf(GC.brothers.me);window.at=(f,r,u)=>{const c=Math.cos(v.heading),s=Math.sin(v.heading);return [v.x+c*f-s*r,v.y+u,v.z+s*f+c*r]};return [v.model,GC.racing.race.state,Q.info()]" | tr -d '\n '
