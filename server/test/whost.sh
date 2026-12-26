#!/bin/bash
# whost.sh [story|over] : the Night Bus with Zed as the lead (their phone counts the rounds and drives the bus); this phone and Mia are guests. ZO = extra options for Zed's bus()
C=${1-story}; pgrep -f net63bot.mjs >/dev/null || { (setsid nohup node net63bot.mjs > /tmp/claude-0/bot.log 2>&1 < /dev/null) >/dev/null 2>&1 & sleep 1; }
R=$(EVT=20 ./ev.sh 9331 "$(grep -o 'const Y=GC.net63.play;.*GC.net63.world?.code' busrun.sh | sed 's/\\"/"/g')" | tr -d '"'); echo "room $R"
./bot.sh "for(const b of [B.z,B.m])try{b?.ws?.terminate()}catch{};B.z=new Bot(1,'Zed');B.m=new Bot(2,'Mia');await B.z.on();await B.m.on();for(const b of [B.z,B.m]){b.say({t:'join',room:'$R'});b.fr=[];b.stand(-2146,-15508,34.2,0)}
B.z.ongame=async g=>{if(g.host!==B.z.world.you)return;B.z.g=g;await wait(300);B.z.evt('rdy',{id:g.id},'g');B.z.rd={};const o=B.z.onev;B.z.onev=m=>{o?.(m);if(m.k==='rdy')B.z.rd[m.n]=1};for(let i=0;i<400&&Object.keys(B.z.rd).length<2;i++)await wait(100);const at=Date.now()+B.z.off+2500;B.z.go=at;B.z.evt('at',{id:g.id,at},'g')};
B.m.ongame=async g=>{B.m.g=g;await wait(600);B.m.evt('rdy',{id:g.id},'g')};await wait(500);return B.z.world.who.length"
./ev.sh 9331 "const N=GC.net63;await W8(300);N.say('plead',{n:[...N.peers.values()].find(p=>p.name==='Zed').n});await W8(500);return N.party.lead" 
./bot.sh "B.z.say({t:'pick',g:'works:$C',a:0});await wait(400);return 'picked'"
EVT=55 ./ev.sh 9331 "const N=GC.net63,Y=N.play;await W8(300);Y.answer(true);const t0=performance.now();while(!(Y.cur?.go&&GC.fight28?.ready)&&performance.now()-t0<48000)await W8(100);return JSON.stringify([Y.cur?.host,Y.cur?.me,Y.cur?.go,!!GC.fight28?.ready,Math.round(performance.now()-t0)])"
[ -z "$WK" ] && WK='{r:1,a:0,l:0,d:0,al:0,b:62,t:-1,n:1,o:["Switch on the breaker","West wall",0.95,1.5,2.8],h:[0,230,230,230,230,230],w:0,q:[100,100],k:-1}' 
[ -z "$ZO" ] && ZO='dmg:0'; ./bot.sh "B.z.wk=$WK;return 1"; Z="{gun:0,host:true,$ZO}" ./nw1.sh
