#!/bin/bash
# gputour.sh PORT : go to each place whose shaders changed, draw it, and collect any renderer error
P=$1; ./ev.sh $P "$(cat lib.js)" >/dev/null; ./ev.sh $P "GC.hud.menu?.close?.();$(cat sea.js);$(cat inside.js);return 1" >/dev/null
st(){ echo "$1 $(./ev.sh $P "$2;await Q.frames(${3:-3});return JSON.stringify([GC.backend,window.__fellBack||0,Q.info().i])" | tr -d '\n' | cut -c1-300) errors: $(curl -s localhost:$((P))/log | grep -v "already non-indexed\|PCFSoft" | sort | uniq -c | sort -rn | head -4 | cut -c1-500)"; ./ev.sh $P shot gt$1 >/dev/null; }
st street "Q.hud(false);await Q.go(-7349,3762,0)" 6
st house "const I=GC.interiors,S=I.byId.get(2);await Q.go(S.dx,S.dz);I.enter(S,'front',true);await Q.wait(()=>GC.brothers.me.inside===S.id,20000);Q.site=S;await Q.room(S.plan.levels[0].rooms[0].name,0,0)"
st sea "GC.brothers.me.inside=null;await Q.go(-4310,-6215);await Q.swimAt(-4310,-6300);Q.cam([-4322,13.6,-6312],[-4290,12,-6230],62)"
st under "await Q.swimAt(-4310,-6372);Q.cam([-4310,8.2,-6372],[-4330,5.2,-6345],70)"
st up "Q.cam([-4310,6.2,-6372],[-4321,12,-6362],72)"
st f1 "Q.cam(null);const r=GC.circuit.list()[0];await Q.go(r.x,r.z,0);GC.circuit.enter();await Q.wait(()=>GC.racing.race,120000);GC.world.force?.('rain');GC.world.s&&(GC.world.s.wet=1);GC.world.setHour?.(21);GC.brothers.cam.car=3" 8
st f1b "GC.brothers.cam.car=0" 5
echo TOUR-END
