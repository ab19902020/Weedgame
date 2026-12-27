#!/bin/bash
# P66.sh PORT... : quiet pages for the live tests, all started together
cd "$(dirname "$0")"; for p in "$@"; do ( W=640 H=360 timeout 55 bash boot62.sh $p "time=13&weather=clear&quality=low" 2>&1 | tail -1; for f in perf62 w66; do ./ev.sh $((p+1)) "$(cat $f.js)" >/dev/null; done ) & done; wait
