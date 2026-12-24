#!/bin/bash
# hit.sh NAME N "filter js" "view js" "fire js" times… : pick the Nth building near the player, frame it, fire, take a sheet
cd "$(dirname "$0")"; n=$1; k=$2; f=${3:-true}; v=${4:-Q.view(Q.b,Q.e,13,4,.4)}; b=${5:-Q.boom(Q.e.mx+Q.e.nx*.3,Q.b.base+1.6,Q.e.mz+Q.e.nz*.3)}; shift 5
./ev.sh 8095 "Q.off(false);Q.hud(false);GC.world.setHour?.(13);GC.world.force?.('clear');const m=GC.brothers.me;await Q.wait(()=>Q.bld(m.x,m.z,150).filter(b=>b.top-b.base>3).length>5,20000);Q.b=Q.bld(m.x,m.z,150).filter(b=>b.top-b.base>3&&($f))[$k];Q.e=Q.edge(Q.b,m.x,m.z);$v;await Q.frames(3,20000);return [Q.e.L,Q.b.A,Q.b.top-Q.b.base]" | tr -d '\n '
timeout 100 ./boomshots.sh $n "$b" "$@"
./ev.sh 8095 "return GC.crumble.list.map(r=>({cells:r.cells.size,st:[0,1,2,3].map(s=>[...r.cells.values()].filter(c=>c.st===s).length),bodies:r.bodies.length,soup:r.soup.length,v0:r.m0?.geometry.attributes.position.count,v1:r.m1?.geometry.attributes.position.count,nS:r.nS,W:!!r.W}))" | tr -d '\n '; echo
