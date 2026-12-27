#!/bin/bash
# otv.sh NAME "views" [nogo] : pictures round Old Trafford
S=/tmp/claude-0/s/402911906921/scratchpad; cd $S/qa; bash run66.sh 9340 ot1.js "${3:+const NOGO=1;}AR.F=[];const V=[$2];" >/dev/null; bash res66.sh 9340 200 | tail -30 | tr -d '\n ' | cut -c1-600; echo; bash sh66.sh 9341 $1 ${COLS:-2} ${WID:-960}
