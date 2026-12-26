#!/bin/bash
# zhost.sh [pick]: fresh server + bots; the page opens a room; Zed becomes the lead and picks the game (default swarm), this phone accepts
G=${1-swarm}; pkill -f net63bot.mjs; pkill -f "node server.mjs"; sleep .5
(cd /home/user/Weedgame/server; export PORT=8787; exec setsid nohup node server.mjs > /tmp/claude-0/srv.log 2>&1 < /dev/null) > /dev/null 2>&1 & setsid nohup node net63bot.mjs > /tmp/claude-0/bot.log 2>&1 < /dev/null & sleep 1
R=$(./ev.sh 9331 "const N=GC.net63;N.play.quit();for(let i=0;i<60&&!N.L.up;i++)await W8(150);await W8(1700);N.say('create');await W8(500);return N.world?.code" | tr -d '"'); echo "room $R"
./bot.sh "B.z=new Bot(1,'Zed');B.m=new Bot(2,'Mia');await B.z.on();await B.m.on();for(const b of [B.z,B.m]){b.say({t:'join',room:'$R'});b.fr=[];b.stand(-2146,-15508,34.2,0)}
B.z.ongame=async g=>{if(g.host!==B.z.world.you)return;await wait(300);B.z.stand(g.a.x,g.a.z,34.2,0,{gun:0,aim:1});B.z.hostZed(g,{n:7});B.z.evt('rdy',{id:g.id},'g');await wait(${LOAD-7000});const at=Date.now()+B.z.off+4000;B.z.H.go=at;B.z.evt('at',{id:g.id,at},'g')};
B.m.ongame=async g=>{if(${SOLO-0})return B.m.say({t:'gleave'});await wait(600);B.m.zed(g.a.x-2,g.a.z+2,34.2,{rate:900,dmg:${MD-26}});B.m.evt('rdy',{id:g.id},'g')};await wait(500);return B.z.world.who.length" >/dev/null
./ev.sh 9331 "const N=GC.net63;N.say('plead',{n:[...N.peers.values()].find(p=>p.name==='Zed').n});await W8(400);return N.party.lead" >/dev/null
./bot.sh "B.z.say({t:'pick',g:'$G',a:{x:-2149.7,z:-15507.7}});await wait(400);return 'picked'"
EVT=40 ./ev.sh 9331 "const N=GC.net63,Y=N.play;await W8(300);Y.answer(true);for(let i=0;i<220&&!Y.cur?.go;i++)await W8(100);const O=GC.outbreak;await W8(4500);return {host:Y.cur?.host,me:Y.cur?.me,go:!!Y.cur?.go,client:O.net63?.client,over:O.over}"
