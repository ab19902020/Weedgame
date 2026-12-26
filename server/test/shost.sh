#!/bin/bash
# shost.sh [ship:coop]: fresh server + bots; Zed is the lead and runs the shootout, this phone accepts
G=${1-ship:coop}; pkill -f net63bot.mjs; pkill -f "node server.mjs"; sleep .5
(cd /home/user/Weedgame/server; export PORT=8787; exec setsid nohup node server.mjs > /tmp/claude-0/srv.log 2>&1 < /dev/null) > /dev/null 2>&1 & setsid nohup node net63bot.mjs > /tmp/claude-0/bot.log 2>&1 < /dev/null & sleep 1
R=$(./ev.sh 9331 "const N=GC.net63;N.play.quit();for(let i=0;i<60&&!N.L.up;i++)await W8(150);await W8(1700);N.say('create');await W8(500);return N.world?.code" | tr -d '"'); echo "room $R"
V='{cx:3120,cz:-6214,ax:[1,0],ay:[0,-1],y:15.57}'
./bot.sh "B.z=new Bot(1,'Zed');B.m=new Bot(2,'Mia');await B.z.on();await B.m.on();for(const b of [B.z,B.m]){b.say({t:'join',room:'$R'});b.fr=[];b.stand(3110,-6210,15.6,0)}
B.z.ongame=async g=>{await wait(400);B.z.evt('rdy',{id:g.id},'g');await wait(7000);const at=Date.now()+B.z.off+4000;B.z.evt('at',{id:g.id,at},'g');await wait(4500);const w=[g.host,...g.who.filter(n=>n!==g.host)].map(x=>x.n??x).sort((a,b)=>a-b),T=[[],[]];w.forEach((n,i)=>T['$G'.includes('duel')?i%2:0].push(n));const seat=n=>{const t=T[0].includes(n)?0:1;return t*10+T[t].indexOf(n)};B.w=w;B.seat=seat;const used=new Set(w.map(seat)),l=[];for(const t of[0,1])for(let i=0;i<4;i++)if(!used.has(t*10+i))l.push([t*10+i,(t?1:-1)*(12+i*3),i*5-8]);B.me=seat(w.find(n=>n!==B.z.world.you&&n!==B.m.world.you));B.z.ship(seat(B.z.world.you),$V,{u:-8,v:3,dmg:0});B.z.hostShip(l,{tg:B.me,goal:${GOAL-40}})};
B.m.ongame=async g=>{await wait(600);B.m.evt('rdy',{id:g.id},'g');await wait(12000);B.m.ship(B.seat(B.m.world.you),$V,{u:6,v:-4,dmg:40,rate:1200})};await wait(500);return B.z.world.who.length" >/dev/null
./ev.sh 9331 "const N=GC.net63;N.say('plead',{n:[...N.peers.values()].find(p=>p.name==='Zed').n});await W8(400);return N.party.lead" >/dev/null
./bot.sh "B.z.say({t:'pick',g:'$G',a:951});await wait(400);return 'picked'"
EVT=40 ./ev.sh 9331 "const N=GC.net63,Y=N.play;await W8(300);Y.answer(true);for(let i=0;i<260&&!Y.cur?.up;i++)await W8(100);await W8(3000);const S=GC.shipment;return {host:Y.cur?.host,me:Y.cur?.me,up:Y.cur?.up,seat:Y.cur?.K.my,name:S.me.name,bots:S.bots.map(b=>[b.id63,b.n63,b.name,b.u|0,b.v|0,b.q63?1:0].join(':')),st:S.state}" | tr -d '\n '
