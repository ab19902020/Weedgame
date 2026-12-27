#!/bin/bash
# vget.sh NAME [cols] [width] [tries]
cd "$(dirname "$0")"; for i in $(seq 1 ${4:-34}); do r=$(bash res66.sh 9340 1 2>/dev/null | tr -d '\n '); echo "$r" | grep -q "still" || break; sleep 1; done
if echo "$r" | grep -q still; then echo "still: $(./ev.sh 9341 'return TR.F.length')"; else echo "$r" | cut -c1-${LEN:-160}; EVT=60 ./sh66.sh 9341 $1 ${2:-2} ${3:-1200} >/dev/null; fi; tail -c 900 rig9340.log | grep -iE "error|fail" | head -5
