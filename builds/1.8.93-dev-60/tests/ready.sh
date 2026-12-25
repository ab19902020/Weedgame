#!/bin/bash
# ready.sh CTRL [secs] : wait until the loading cover has really gone
cd "$(dirname "$0")"; t=$((SECONDS+${2:-100})); while [ $SECONDS -lt $t ]; do r=$(timeout 8 ./ev.sh $1 "return [document.getElementById('gcLoad')?'loading':'ready',performance.now()|0,GC.frame].join(' ')" 2>/dev/null); [[ $r == *ready* ]] && break; sleep 3; done; echo "$r"
