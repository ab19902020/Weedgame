#!/bin/bash
# op2.sh PAGE CTRL X Z : reload, start the open-world outbreak there with drawing off
cd "$(dirname "$0")"; ./re.sh $2 >/dev/null 2>&1; ./up.sh $1 >/dev/null 2>&1; ./bgs.sh start $2 "window.OPX=[$3,$4];$(cat op1.js)" >/dev/null 2>&1
for i in $(seq 40); do sleep 2; r=$(timeout 10 ./ev.sh $2 "return Q.job" 2>/dev/null); case "$r" in done*) break;; esac; done
timeout 10 ./ev.sh $2 "Q.off(true);clearInterval(window.GOD);window.GOD=setInterval(()=>{GC.brothers.me.hp=100;GC.outbreak.immune=1},100);return 'started '+Q.job"
