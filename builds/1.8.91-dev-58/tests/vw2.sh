#!/bin/bash
# vw2.sh PORT OUT HOUR cols w h 'name|x|up|z|tx|up|tz|fov' … : settled light, sharp picture
cd "$(dirname "$0")"; P=$1 O=$2 HR=$3 C=$4 W=$5 H=$6; shift 6; L=$(printf '%s;' "$@")
./sheet.sh $P $O "Q.hud(false);Q.full?.();GC.world.s.scale=0;const S=Q.sheet($C,$W,$H);await Q.lit($HR);for(const t of '$L'.split(';').filter(Boolean)){const[n,x,a,z,X,b,Z8,f]=t.split('|');await Q.go(+x,+z,0);await Q.wait(()=>!(GC.tiles.pending?.size>2),14000).catch(()=>{});const g=(u,v)=>GC.tiles.terrain(u,v)??12;Q.cam([+x,g(+x,+z)+ +a,+z],[+X,g(+X,+Z8)+ +b,+Z8],+f||50);await Q.frames(${NF:-6});await S.add(n)}GC.world.s.scale=30;return S.url()"
