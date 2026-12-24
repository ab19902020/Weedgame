#!/bin/bash
# isl.sh OUT 'name,x,z;…' [dist] [height] : each place seen from four sides
cd "$(dirname "$0")"; ./sheet.sh 8095 $1 "const S=Q.sheet(4,570,320);GC.world.setHour?.(9.2);for(const t of '$2'.split(';')){const[n,x,z,q,up]=t.split(',');const D=+(q||${3:-300}),H8=+(up||${4:-95});await Q.go(+x,+z);const y=GC.brothers.me.y;for(let a=0;a<4;a++){const h=a*Math.PI/2+.5;Q.cam([+x+Math.cos(h)*D,y+H8,+z+Math.sin(h)*D],[+x,y+22,+z],46);await Q.frames(2);await S.add(n+' '+a)}}return S.url()"
