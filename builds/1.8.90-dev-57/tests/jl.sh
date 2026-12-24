#!/bin/bash
# jl.sh TAG KEY : from 1.6 km out to a full stop, the slip, getting out, and the plane left behind
cd "$(dirname "$0")"
./ev.sh 8095 "const F=GC.flight,f=GC.fleet58;if(!F.active){Q.full();await Q.jet('$2','manchester')}GC.brothers.cam.air=0;const s=F.st,q=f.ports.find(p=>p.key==='bristol');f.from=f.ports.find(p=>p.key==='manchester');f.to=q;f.air=60;f.side=0;s.onGround=false;s.q.set(0,0,0,1);s.p.set(q.x0-1600,q.y+124+s.spec.gear,q.z+4);s.v.set(62,-4,0);s.spd=62;s.w.set(0,0,0);s.throttle=.2;F.camP.x=NaN;GC._needGround=false;await Q.wait(()=>GC.airports.list.find(a=>a.key===q.key).g,40000);const m0=GC.brothers.me.cash;window._ap=s=>{const x=q.x0+170-s.p.x,w=q.y+Math.max(0,x)*.07+s.spec.gear,e=w-s.p.y,d=(-4+Math.max(-4,Math.min(4,e*.25)))/57.3,h=F.agl-s.spec.gear;return s.onGround?{throttle:0,brake:1}:{pitch:Math.max(-.5,Math.min(.5,((h<11?-.004:d)-Q.nose(s))*5)),throttle:h<11?0:.12,roll:Math.max(-.3,Math.min(.3,(q.z-s.p.z)*.004-s.v.z*.02))}};const r=[Q.fly(26,_ap)];await Q.frames(4);return r"; ./ev.sh 8095 shot ${1}1
./ev.sh 8095 "const F=GC.flight,f=GC.fleet58;const c=GC.brothers.me.cash;const r=[];for(let i=0;i<60&&F.active&&!F.st.onGround;i++)r[0]=Q.fly(.5,_ap);r.push(f.touch?.vs.toFixed(2),(F.st.p.x-f.to.x0).toFixed(0));Q.fly(1.2,_ap);await Q.frames(3);return [r,c]"; ./ev.sh 8095 shot ${1}2
./ev.sh 8095 "const F=GC.flight,f=GC.fleet58;const c=GC.brothers.me.cash;Q.fly(14,_ap);await new Promise(r=>setTimeout(r,500));await Q.frames(3);return [c,GC.brothers.me.cash,document.getElementById('jet58card')?.innerText?.replace(/\n/g,' / '),F.st?.p.x-f.from.x0]"; ./ev.sh 8095 shot ${1}3
./ev.sh 8095 "const F=GC.flight;F.exit();await Q.frames(6);const m=GC.brothers.me;return [F.active,F.where['$2'],m.x|0,m.z|0,m.y,F.prompt()]"; ./ev.sh 8095 shot ${1}4
python3 - $1 <<'E'
from PIL import Image;import sys
S='/tmp/claude-0/s/402911906921/scratchpad/shots/';W=Image.new('RGB',(1920,864))
for i in range(4):W.paste(Image.open(S+sys.argv[1]+'%d.jpg'%(i+1)).resize((960,432)),((i%2)*960,(i//2)*432))
W.save(S+sys.argv[1]+'.jpg',quality=86)
E
curl -s 127.0.0.1:8095/log | grep -v "toNonIndexed\|Q.ap" | tail -3 | cut -c1-400; echo done
