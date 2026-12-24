#!/bin/bash
# lbjob.sh JOBFILE TAG CITY1 CITY2 [nob]: rebuild, start both cities, run a job in each, fetch the sheets
cd "$(dirname "$0")"; [ "$5" = nob ] || ./build57.sh 2>&1 | grep -v built
for a in "8095 $3" "8097 $4"; do ( set -- $a $1 $2; p=$1; c=$2; ./re.sh $p >/dev/null 2>&1; timeout 50 ./lbrun.sh $p $c; ./bgs.sh start $p "$(cat $3)"; ./bgs.sh get $p $4_$c 45; timeout 15 ./ev.sh $p "return LBS()+'\n'+LBE.slice(0,5).join('\n')" | head -c 1800 ) > /tmp/claude-0/lj_${a%% *}.txt 2>&1 & done; wait; cat /tmp/claude-0/lj_8095.txt /tmp/claude-0/lj_8097.txt
