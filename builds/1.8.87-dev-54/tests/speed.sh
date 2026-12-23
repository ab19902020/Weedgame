#!/bin/bash
# speed.sh PORT name frames kmh : push every racer to speed, then shoot
./ev.sh $1 "const r=GC.racing.race;for(let i=0;i<$3;i++){for(const p of r.racers){const v=p.v,s=$4/3.6;if((v.sp||0)<s){v.sp=s;v.v=s;if(v.ph){v.ph.vx=Math.cos(v.heading)*s;v.ph.vz=Math.sin(v.heading)*s}}}await Q.frames(1)}const v=GC.brothers.vehicleOf(GC.brothers.me);return [v.sp,GC.wet54.spray?.n,GC.wet54.glow?.n,Q.info().i]" | tr -d '\n '; ./ev.sh $1 shot $2
