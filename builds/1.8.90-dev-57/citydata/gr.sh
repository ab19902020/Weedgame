#!/bin/bash
# gr.sh CITY.. : only the ground and the shore, all at once
cd /home/user/Weedgame/tools/pipeline/cities; D=/tmp/claude-0/s/402911906921/scratchpad/city
for c in "$@"; do (CITY=$c timeout 100 python3 city_ground.py $D > $D/g${c:0:3}.log 2>&1; echo "exit $?" >> $D/g${c:0:3}.log) & done; wait; for c in "$@"; do echo "== $c"; tail -n 7 $D/g${c:0:3}.log; done
