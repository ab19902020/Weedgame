#!/bin/bash
# vw.sh PORT OUT cols w h 'name|x|up|z|tx|up|tz|fov' … : one picture per line, heights above the ground below
cd "$(dirname "$0")"; P=$1 O=$2 C=$3 W=$4 H=$5; shift 5; L=$(printf '%s;' "$@")
./sheet.sh $P $O "const S=Q.sheet($C,$W,$H);GC.world.setHour?.(${HR:-17.2});for(const t of '$L'.split(';').filter(Boolean)){const[n,x,a,z,X,b,Z8,f]=t.split('|');await Q.go(+x,+z);const g=(u,v)=>GC.tiles.terrain(u,v)??12;Q.cam([+x,g(+x,+z)+ +a,+z],[+X,g(+X,+Z8)+ +b,+Z8],+f||50);await Q.frames(${NF:-3});await S.add(n)}return S.url()"
