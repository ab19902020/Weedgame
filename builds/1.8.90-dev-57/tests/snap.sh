#!/bin/bash
# snap.sh PORT NAME 'js giving people (an array) to look at' [dist] [fov] : photograph what they're up to right now
cd "$(dirname "$0")"; P=$1
./ev.sh $P "Q.hud(false);for(const e of document.querySelectorAll('body *'))if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.visibility='hidden';const PP=GC.post;if(!Q._ss){Q._ss=PP.setScale.bind(PP);PP.setScale=()=>{}}Q._ss(1);window.__a=(()=>{$3})();return (__a||[]).map(p=>(PPLst(p)?.clip||'?')+'/'+PPLst(p)?.p?.n).join(' ')"; echo
./ev.sh $P "if(!__a?.length)return;Q.look(Q.mid(__a),${4:-5.5},${5:-46});Q.off(false);for(let k=0;k<3;k++)await Q.frames(1,20000);Q.look(Q.mid(__a),${4:-5.5},${5:-46});await Q.frames(1,20000);return 1" >/dev/null
./ev.sh $P shot $2; ./ev.sh $P "Q.off(true);return 1" >/dev/null
