#!/bin/bash
# jd.sh TAG KEY [hour] : take KEY off from Liverpool and photograph chase, flight deck ahead, right-down and overhead
cd "$(dirname "$0")"; ./re.sh 8095 | tail -1; ./ev.sh 8095 "$(cat /tmp/claude-0/_h.js dark.js grab.js dz.js para1.js jet58.js); return 1" >/dev/null
./ev.sh 8095 "Q.go(-10900,-8371,0);await Q.wait(()=>GC.airports.list.find(a=>a.key==='liverpool').g,30000);${3:+GC.world.s.t=$3*3600;}Q.full();Q.hud(false);const r=await Q.jet('$2');const a=Q.fly(17,Q.up(11));return [r,a]"
./sheet.sh 8095 $1 "const S=Q.sheet(2,900,460),F=GC.flight,cam=GC.brothers.cam;cam.air=0;const up=Q.up(6);Q.fly(2,up);await Q.frames(3);await S.add('climb');cam.air=3;Q.fly(1,up);await Q.wait(()=>GC.fleet58.deck.S,20000);Q.fly(1,up);await Q.frames(3);await S.add('deck');F.look.yaw=.55;F.look.pitch=-.5;F.look.t=1e9;await Q.frames(3);await S.add('deck right down');F.look.yaw=.4;F.look.pitch=.75;await Q.frames(3);await S.add('overhead');return S.url()+' '+Q.fly(.1,up)"
curl -s 127.0.0.1:8095/log | grep -v "toNonIndexed\|Q.ap" | tail -3 | cut -c1-300; echo done
