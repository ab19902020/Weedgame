#!/bin/bash
# pp2.sh PORT SHEET COLS 'js giving [person,dist,angle,height?]...' : one larger photo per person listed
cd "$(dirname "$0")"; P=$1; S=$2
N=$(./ev.sh $P "$(cat crowd.js);Q.hud(false);for(const e of document.querySelectorAll('body *'))if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.visibility='hidden';const PP=GC.post;if(!Q._ss){Q._ss=PP.setScale.bind(PP);PP.setScale=()=>{}}Q._ss(1);window.__pp=(()=>{$4})();return __pp.length" | tr -dc 0-9)
n=(); for i in $(seq 0 $((N-1))); do ./ev.sh $P "const a=__pp[$i],go=()=>Q.face(a[0],a[1]||2.8,a[2]??.5,a[3]||1.45,a[4]||38);for(let k=0;k<3;k++){go();await Q.frames(1,20000)}go();return 1" >/dev/null; ./ev.sh $P shot ${S}_$i >/dev/null; n+=(${S}_$i); done
python3 join.py $S $3 "${n[@]}"
