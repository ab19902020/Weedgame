#!/bin/bash
# bgs.sh start CONTROLPORT "async js returning S.url()" | bgs.sh get CONTROLPORT NAME [seconds] : long picture jobs run inside the page
cd "$(dirname "$0")"
if [ "$1" = start ]; then timeout 20 ./ev.sh $2 "window.Q??={};Q.job='run';Q.t0=performance.now();(async()=>{$3})().then(r=>{Q.out=r;Q.job='done '+((performance.now()-Q.t0)/1000|0)+'s'},e=>Q.job='ERR '+(e.stack||e).slice(0,600));return 1" >/dev/null 2>&1
else for i in $(seq 1 $(( ${4:-60}/5 ))); do r=$(timeout 10 ./ev.sh $2 "return Q.job" 2>&1 | cut -c1-700); case "$r" in done*) echo "$3 $r"; timeout 25 ./sheet.sh $2 $3 "return Q.out" | cut -c1-60; exit;; ERR*) echo "$3 $r"; exit;; esac; sleep 4; done; echo "$3 still: $r"; fi
