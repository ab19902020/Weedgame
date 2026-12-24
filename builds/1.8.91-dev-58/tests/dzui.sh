#!/bin/bash
# dzui.sh PORT TAG : full-screen pictures of the Drop Zone screens: lobby, wheel, match, kill card, end screen
cd "$(dirname "$0")"; P=$1 T=$2; ./re.sh $P >/dev/null; ./ev.sh $P "$(cat /tmp/claude-0/_h.js dark.js grab.js dz.js para1.js); return 1" >/dev/null
./ev.sh $P "GC.royale.d58.lobby();await new Promise(r=>setTimeout(r,1500));return document.querySelector('.d58lb,#d58lobby,.d58lobby')?.className||Object.keys(GC.royale.d58).slice(0,60).join(' ')"; ./ev.sh $P shot ${T}1
./ev.sh $P "const D=GC.royale.d58;const b=[...document.querySelectorAll('button')].filter(e=>e.offsetParent&&/bristol/i.test(e.textContent));b[0]?.click();await new Promise(r=>setTimeout(r,700));return b.length"; ./ev.sh $P shot ${T}2
./ev.sh $P "const b=document.querySelector('[data-x=go]');window._bt=b?.textContent;b?.click();await new Promise(r=>setTimeout(r,900));return _bt"; ./ev.sh $P shot ${T}3
./ev.sh $P "const R=GC.royale;await Q.wait(()=>R.state&&R.state!=='over',30000);await Q.frames(4);return [R.state,R.arena?.name,GC.brothers.me.x|0,GC.brothers.me.z|0].join(' ')"; ./ev.sh $P shot ${T}4
