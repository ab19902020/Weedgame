#!/bin/bash
# nw1.sh: Zed and Mia stand in the hall of the works. Z / M = options for their bus()
[ -z "$Z" ] && Z='{gun:0,dmg:0}'; [ -z "$M" ] && M='{gun:2,dmg:0}'
./bot.sh "B.z.bus(${ZP-7,3,0},$Z);B.m.bus(${MP-9.4,3,0},$M);await wait(1200);return [B.z.u.us,B.z.u.g&&B.z.u.g.a]"
