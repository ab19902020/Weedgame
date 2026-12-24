#!/bin/bash
# re.sh PORT : reload the page and wait until the game's up, with the helpers in
cd "$(dirname "$0")"
curl -s localhost:$1/reload >/dev/null; for i in $(seq 1 28); do r=$(./ev.sh $1 'return !!(window.GC&&GC.hud&&GC.brothers)'); [[ "$r" == *true* ]] && break; sleep 1; done; ./ev.sh $1 "$(cat lib.js)" >/dev/null; ./ev.sh $1 "$(cat _all.js what.js surf58.js wl.js); return 1" >/dev/null; ./ev.sh $1 "GC.hud.menu?.close?.();return typeof Q" | tr -d '\n'; echo " ready after $i"
