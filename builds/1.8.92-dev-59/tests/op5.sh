#!/bin/bash
# op5.sh CTRL NAME SECONDS : the staged picture
cd "$(dirname "$0")"; ./bgs.sh start $1 "window.OPT=$3;$(cat op5.js)" >/dev/null 2>&1
for i in $(seq 50); do sleep 1.5; r=$(timeout 10 ./ev.sh $1 "return Q.job" 2>/dev/null); case "$r" in done*|ERR*) break;; esac; done; echo "$r" | cut -c1-600; timeout 10 ./ev.sh $1 "GC.post.setScale(1);return Q.out" | cut -c1-500
curl -s "127.0.0.1:$1/shot?name=$2" >/dev/null; timeout 10 ./ev.sh $1 "Q.off(true);delete GC.outbreak.update;delete GC.peds.update;return 1" >/dev/null
