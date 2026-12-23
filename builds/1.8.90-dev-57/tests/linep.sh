#!/bin/bash
# linep.sh PORT SHEET 'specs' [gap] [dist] [fov] [wait frames] : photo of a line of test people
cd "$(dirname "$0")"
./ev.sh $1 "$(cat crowd.js line.js);Q.hud(false);for(const e of document.querySelectorAll('body *'))if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.visibility='hidden';const PP=GC.post;if(!Q._ss){Q._ss=PP.setScale.bind(PP);PP.setScale=()=>{}}Q._ss(1);GC.brothers.me.visible=false;Q.line($3,${4:-1.1});Q.lineCam(${5:-8},1.4,${6:-38});Q.off(true);await Q.frames(${7:-25},60000);Q.off(false);await Q.frames(1,60000);return JSON.stringify(Q._line.map(e=>{const s=GC.people.c58.st.get(e);return s&&[s.p.n,s.clip,s.carry,s.near]}))"; ./ev.sh $1 shot $2
