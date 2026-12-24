#!/bin/bash
# startrig.sh PORT 'query' : serve the game and keep one headless page open
cd "$(dirname "$0")"; P=$1; setsid nohup node rig.cjs ${WWW:-../game56/assets/www} $P "$2" ../shots > rig$P.log 2>&1 < /dev/null &
for i in $(seq 1 80); do r=$(curl -s -m 4 -X POST --data 'return !!(window.GC&&GC.hud&&GC.brothers)' localhost:$((P+1))/eval 2>/dev/null); [[ "$r" == *true* ]] && { echo up after $i; exit 0; }; sleep 1; done; echo "not up: $r"; tail -3 rig$P.log
