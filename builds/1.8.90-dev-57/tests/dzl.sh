#!/bin/bash
# dzl.sh TAG : Drop Zone through its own screens: lobby, pick Bristol, wheel, plane, jump, canopy, win, end screen, again, leave
cd "$(dirname "$0")"; T=$1
./ev.sh 8095 "if(GC.flight.active)GC.flight.end();Q.cam(null);Q.hud(true);GC.royale.d58.lobby();await new Promise(r=>setTimeout(r,700));[...document.querySelectorAll('button')].find(e=>e.offsetParent&&/bristol/i.test(e.textContent)).click();await new Promise(r=>setTimeout(r,300));document.querySelector('[data-x=go]').click();const R=GC.royale,t=performance.now();while(!(R.state==='plane')&&performance.now()-t<80000)await new Promise(r=>setTimeout(r,300));await Q.frames(5);return [R.state,R.arena?.name,((performance.now()-t)/1000)|0]"; ./ev.sh 8095 shot ${T}1
./ev.sh 8095 "const R=GC.royale;Q.adv(9);await Q.frames(3);return [R.state,R.t|0,R.d58.green]"; ./ev.sh 8095 shot ${T}2
./ev.sh 8095 "const R=GC.royale;const L=[];for(let i=0;i<200&&R.state==='plane';i++){Q.adv(.5);}L.push(R.state);for(let i=0;i<400&&GC.parachute.state!=='canopy'&&R.state==='drop';i++)Q.adv(.25);await Q.frames(3);return [L,R.state,GC.parachute.state,GC.brothers.me.y|0]"; ./ev.sh 8095 shot ${T}3
./ev.sh 8095 "const R=GC.royale;for(let i=0;i<800&&R.state==='drop';i++)Q.adv(.25);Q.adv(4);await Q.frames(4);return [R.state,R.alive?.length,GC.brothers.me.y|0]"; ./ev.sh 8095 shot ${T}4
./ev.sh 8095 "const R=GC.royale,me=GC.brothers.me;window._c0=window._c0||me.cash;const q=R.bots.filter(b=>!b.ally&&b.alive);for(const b of q.slice(1))R.kill(b,null,false);const b=q[0];R.kill(b,'me',true);Q.adv(1);await Q.frames(4);return [R.state,R.alive,document.querySelector('.d58kill')?.innerText]"; ./ev.sh 8095 shot ${T}5
./ev.sh 8095 "const R=GC.royale;Q.adv(6);await Q.frames(4);return [R.state,R.result?.shown,[...document.querySelectorAll('#royaleHud button')].filter(e=>e.offsetParent).map(e=>e.textContent).join('|')]"; ./ev.sh 8095 shot ${T}6
./ev.sh 8095 "const R=GC.royale,m0=performance.memory?.usedJSHeapSize/1e6|0,n0=GC.scene.children.length;[...document.querySelectorAll('#royaleHud button')].find(e=>/again/i.test(e.textContent)).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));const t=performance.now();while(R.state!=='plane'&&performance.now()-t<60000)await new Promise(r=>setTimeout(r,300));const a=[R.state,R.arena?.name];R.end(false);await Q.frames(5);const me=GC.brothers.me;return [a,R.active,R.state,document.documentElement.dataset.dz||'-',document.documentElement.className,me.x|0,me.z|0,me.y|0,n0,GC.scene.children.length,!!document.getElementById('royaleHud')]"; ./ev.sh 8095 shot ${T}7
python3 - $T <<'E'
from PIL import Image;import sys
S='/tmp/claude-0/s/402911906921/scratchpad/shots/';W=Image.new('RGB',(1920,1728))
for i in range(7):W.paste(Image.open(S+sys.argv[1]+'%d.jpg'%(i+1)).resize((960,432)),((i%2)*960,(i//2)*432))
W.save(S+sys.argv[1]+'.jpg',quality=86)
E
curl -s 127.0.0.1:8095/log | grep -v "toNonIndexed\|Q.ap" | tail -3 | cut -c1-400; echo done
