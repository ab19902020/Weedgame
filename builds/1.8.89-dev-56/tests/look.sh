#!/bin/bash
# look.sh PORT NAME goX goZ  camX camY(above ground) camZ  tgtX tgtY tgtZ [fov] : photograph a place
cd "$(dirname "$0")"; ./ev.sh $1 "Q.hud(false);if(!Q._h){}await Q.go($3,$4);const g=(x,z)=>GC.tiles.terrain(x,z)??12;const p=[$5,g($5,$7)+$6,$7],t=[$8,g($8,${10})+$9,${10}];Q.cam(p,t,${11:-60});await Q.wait(()=>!GC.tiles.pending.size,20000);await Q.frames(8,40000);return [GC.districtName($3,$4),g($3,$4),GC.tiles.pending.size]" | tr -d '\n'; ./ev.sh $1 shot $2
