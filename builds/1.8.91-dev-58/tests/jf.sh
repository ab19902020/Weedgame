#!/bin/bash
# jf.sh TAG KEY : full-page pictures in flight: chase with the touch controls, flight deck, then the approach and the landing slip
cd "$(dirname "$0")"; ./re.sh 8095 | tail -1; ./ev.sh 8095 "$(cat /tmp/claude-0/_h.js dark.js grab.js dz.js para1.js jet58.js); return 1" >/dev/null
./ev.sh 8095 "Q.go(-10900,-8371,0);await Q.wait(()=>GC.airports.list.find(a=>a.key==='liverpool').g,30000);Q.full();GC.brothers.cam.air=0;const r=await Q.jet('$2');Q.fly(21,Q.up(9));await Q.wait(()=>GC.fleet58.deck.S,20000);await Q.frames(3);return r"; ./ev.sh 8095 shot ${1}1
./ev.sh 8095 "GC.brothers.cam.air=3;Q.fly(.3,Q.up(3));await Q.frames(3);return 1"; ./ev.sh 8095 shot ${1}2
# put it on the slope 3.4 km out of its destination and let a simple autopilot land it
./ev.sh 8095 "const F=GC.flight,f=GC.fleet58,s=F.st,q=f.to;GC.brothers.cam.air=0;s.q.set(0,0,0,1);s.p.set(q.x0-3400,q.y+260,q.z+4);s.v.set(66,-4,0);s.spd=66;s.w.set(0,0,0);s.throttle=.3;F.camP.x=NaN;Q.go2?.();GC._needGround=false;await Q.wait(()=>GC.airports.list.find(a=>a.key===q.key).g,40000);return q.name"
./ev.sh 8095 "const F=GC.flight,f=GC.fleet58,q=f.to;const ap=s=>{const x=q.x0+170-s.p.x,w=q.y+Math.max(0,x)*.07+s.spec.gear,e=w-s.p.y,d=(-4+Math.max(-4,Math.min(4,e*.25)))/57.3,h=F.agl-s.spec.gear;return{pitch:Math.max(-.5,Math.min(.5,((h<14?.035:d)-Q.nose(s))*5)),throttle:h<9?0:.12,roll:Math.max(-.3,Math.min(.3,(q.z-s.p.z)*.004-s.v.z*.02))}};window._ap=ap;const r=[];r.push(Q.fly(24,ap));await Q.frames(4);return r"; ./ev.sh 8095 shot ${1}3
./ev.sh 8095 "const f=GC.fleet58;const r=[Q.fly(30,s=>GC.flight.agl-s.spec.gear<.5?{throttle:0,brake:1}:_ap(s)),f.touch?.vs,GC.flight.st?.p.x-f.to?.x0,f.air,f.mood,f.from?.name];await Q.frames(4);return r"; ./ev.sh 8095 shot ${1}4
python3 - $1 <<'E'
from PIL import Image;import sys
S='/tmp/claude-0/s/402911906921/scratchpad/shots/';W=Image.new('RGB',(1920,864))
for i in range(4):W.paste(Image.open(S+sys.argv[1]+'%d.jpg'%(i+1)).resize((960,432)),((i%2)*960,(i//2)*432))
W.save(S+sys.argv[1]+'.jpg',quality=86)
E
curl -s 127.0.0.1:8095/log | grep -v "toNonIndexed\|Q.ap" | tail -3 | cut -c1-300; echo done
