#!/bin/bash
# one.sh PORT CITY JOBFILE TAG [keep] : reload one page (unless keep), start the city, run a job, fetch the sheet
cd "$(dirname "$0")"; p=$1; if [ "$5" != keep ]; then ./re.sh $p >/dev/null 2>&1; timeout 60 ./lbrun.sh $p $2; fi; ./bgs.sh start $p "$(cat $3)"; ./bgs.sh get $p $4_$2 50; timeout 15 ./ev.sh $p "return LBS()+'\n'+LBE.slice(0,5).join('\n')" | head -c 1800
