#!/bin/bash
# pic2.sh PAGE CTRL X Z NAME HOUR SECONDS [angle]
cd "$(dirname "$0")"; ./op2.sh $1 $2 $3 $4; ./bgs.sh start $2 "window.PH=$6;window.PT=$7;window.PA=${8:-null};$(cat pic2.js)" >/dev/null 2>&1
for i in $(seq 60); do sleep 1.5; r=$(timeout 10 ./ev.sh $2 "return Q.job" 2>/dev/null); case "$r" in done*|ERR*) break;; esac; done; echo "$r" | cut -c1-600; timeout 10 ./ev.sh $2 "GC.post.setScale(1);return Q.out" | cut -c1-500; curl -s "127.0.0.1:$2/shot?name=$5" >/dev/null; echo "$5 ready"
