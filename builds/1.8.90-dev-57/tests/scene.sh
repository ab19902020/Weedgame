#!/bin/bash
# scene.sh PORT NAME kind secs [dist] [fov] [night] : make a street scene happen and photograph it
cd "$(dirname "$0")"; P=$1
./ev.sh $P "$(cat crowd.js life.js scene.js);Q.hud(false);for(const e of document.querySelectorAll('body *'))if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.visibility='hidden';const PP=GC.post;if(!Q._ss){Q._ss=PP.setScale.bind(PP);PP.setScale=()=>{}}Q._ss(1);Q.off(true);return 1" >/dev/null
timeout 80 ./ev.sh $P "return await Q.scene('$3',$4,${7:-false})"; echo
./ev.sh $P "Q.look(Q.mid(__s.p),${5:-5.5},${6:-46});Q.off(false);for(let k=0;k<3;k++){await Q.frames(1,20000)}Q.look(Q.mid(__s.p),${5:-5.5},${6:-46});await Q.frames(1,20000);return 1" >/dev/null
./ev.sh $P shot $2; ./ev.sh $P "Q.off(true);return 1" >/dev/null
