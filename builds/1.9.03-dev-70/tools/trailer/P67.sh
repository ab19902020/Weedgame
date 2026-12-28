#!/bin/bash
# P67.sh PORT W H quality hour: trailer page
cd "$(dirname "$0")"; P=$1; E=$((P+1)); W=$2 H=$3 timeout 58 bash boot62.sh $P "time=${5:-13}&weather=clear&quality=${4:-high}&fixedres=1&nohud=1" 2>&1 | tail -1
for f in perf62 view62 a66 cam67 rec67 lib68; do ./ev.sh $E "$(cat $f.js)" >/dev/null; done; ./ev.sh $E "GC.traffic&&1;return [GC.quality,GC.post?.scale,GC.budget.outH]"
