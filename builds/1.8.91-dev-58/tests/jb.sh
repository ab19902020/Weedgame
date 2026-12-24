#!/bin/bash
# jb.sh TAG : board each airliner by its own prompt at the stand, take off, look at it; the last two at night
cd "$(dirname "$0")"; T=$1

for K in ${2:-sleazy ruin pui brutish verging}; do H=13; case $K in brutish|verging) H=22;; esac
./sheet.sh 8095 $T-$K "Q.full();const S=Q.sheet(3,640,330);const F=GC.flight,f=GC.fleet58,out=[];if(F.active)F.end();GC.world.s.t=$H*3600;await Q.prt('manchester');await Q.wait(()=>F.objOf('$K'),20000);const s=f.slots.find(s=>s.port==='manchester'&&s.k==='$K'),fl=f.constructor,J=F.obj['$K'];const L=GC.fleet58.fr.get('$K').J;{const m=GC.brothers.me;m.x=s.x+L.W+2.2;m.z=s.z-L.xn+9;m.y=s.y;m.heading=Math.PI;GC.brothers.cam.yaw=.6}await Q.frames(6);const p=F.prompt();out.push(p?.text);await S.add('$K '+(p?.text||'no prompt'));if(p){F.use();await Q.wait(()=>F.active,9000);await new Promise(r=>setTimeout(r,900));await Q.frames(3);out.push(F.type,F.st.p.x-f.ports.find(p=>p.key==='manchester').x0|0,F.st.onGround);await S.add('lined up');const r=Q.fly(23,Q.up(9));out.push(r);await Q.frames(3);await S.add(r);GC.brothers.cam.air=3;Q.fly(.3,Q.up(5));await Q.wait(()=>f.deck.S,20000);await Q.frames(3);await S.add('deck');GC.brothers.cam.air=0;F.end()}return S.url()+' '+JSON.stringify(out)"; done
curl -s 127.0.0.1:8095/log | grep -v "toNonIndexed\|Q.ap" | tail -4 | cut -c1-400; echo done
