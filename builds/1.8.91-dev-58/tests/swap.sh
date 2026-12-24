#!/bin/bash
# swap.sh PORT WWW [quality] : restart my own test page on another copy of the game
cd "$(dirname "$0")"; for p in $(pgrep -f "node rig.cjs.* $1 "); do pkill -P $p; kill $p 2>/dev/null; sleep 1; kill -9 $p 2>/dev/null; done
for i in $(seq 1 20); do pgrep -f "node rig.cjs.* $1 " >/dev/null || curl -s -m 1 -o /dev/null 127.0.0.1:$1/ || break; sleep 1; done
for i in $(seq 1 20); do (echo > /dev/tcp/127.0.0.1/$1) 2>/dev/null || (echo > /dev/tcp/127.0.0.1/$(($1+1))) 2>/dev/null || break; sleep 1; done
WWW=$2 ./startrig56.sh $1 "backend=webgl&time=13&weather=clear&quality=${3:-medium}&fresh=1"; ./ev.sh $(($1+1)) "$(cat lib.js)" >/dev/null; timeout 30 ./ev.sh $(($1+1)) "$(cat /tmp/claude-0/_all.js what.js surf58.js wl.js); GC.hud.menu?.close?.();return 'helpers in'"
