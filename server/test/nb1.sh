#!/bin/bash
# nb1.sh: Zed (inside, by the wall) and Mia (out in front) join the running Night Bus as guests
[ -n "$Z" ] || Z='{gun:0}'; [ -n "$M" ] || M='{gun:2}'
P=$(EVT=20 ./ev.sh 9331 'const b=GC.fight28,f=b.d.f,a=f.out(2,3),c=f.out(-3,9.5);const K=Object.keys(b.Z.K.J.clips);return JSON.stringify({a,c,y:f.y,go:GC.net63.play.cur.go,w:K.indexOf("walk"),i:K.indexOf("idle"),s:K.indexOf("swipeL"),st:b.R.stops,L:b.R.L})' | tr -d '\n ' | sed 's/^"//;s/"$//;s/\\"/"/g'); echo "$P"
./bot.sh "const P=$P;for(const b of [B.z,B.m]){b.cw=P.w;b.ci=P.i;b.cs=P.s}B.z.bus(P.a[0],P.a[1],P.y+.0,$Z);B.m.bus(P.c[0],P.c[1],P.y,$M);return 'on'"
