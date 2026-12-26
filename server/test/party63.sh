#!/bin/bash
# party63.sh ["&extra=query"]: server, bots, page; Zed and Mia join the page's room and accept every game. Prints the room
cd "$(dirname "$0")"; pgrep -f "node server.mjs" >/dev/null || (cd /home/user/Weedgame/server; export PORT=8787; exec setsid nohup node server.mjs > /tmp/claude-0/srv.log 2>&1 < /dev/null) > /dev/null 2>&1 &
(pgrep -f net63bot.mjs >/dev/null || setsid nohup node net63bot.mjs > /tmp/claude-0/bot.log 2>&1 < /dev/null) >/dev/null 2>&1 &
R=$(timeout 58 ./pg63.sh out/ls_dev.json "$1" | tail -1); echo "room $R"
./bot.sh "for(const b of [B.z,B.m])try{b?.ws?.terminate()}catch{};B.z=new Bot(1,'Zed');B.m=new Bot(2,'Mia');await B.z.on();await B.m.on();for(const b of [B.z,B.m]){b.say({t:'join',room:'$R'});b.fr=[];b.stand(-2146,-15508,34.2,0);b.ongame=async g=>{b.g=g;await wait(500);b.evt('rdy',{id:g.id},'g')}}await wait(400);return B.z.world.who.length"
