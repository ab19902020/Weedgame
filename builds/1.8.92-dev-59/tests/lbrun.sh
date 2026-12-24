#!/bin/bash
# lbrun.sh CONTROLPORT CITY : start Last Bus and wait until it can be played (or has given up)
cd "$(dirname "$0")"; timeout 20 ./ev.sh $1 "window.STEP=null;window.LBCITY='$2';$(cat lb0.js)" >/dev/null
for i in $(seq 1 30); do sleep 2.5; r=$(timeout 15 ./ev.sh $1 "return [!!window.STEP,!!window.LB?.ready,!!window.LB?.closed,window.LBT||0,window.LBE?.length].join(' ')"); echo "$r" | grep -qE "^.?(true true|true false true|false false true)" && break; done; echo "$2: $r"; timeout 20 ./ev.sh $1 "return LBE.slice(0,6).join('\n')" | head -c 2500
