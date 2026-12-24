#!/bin/bash
# op3.sh PAGE CTRL WHAT NAME [frames] [wait ms] : find it, look at it, take the picture, drawing off again
cd "$(dirname "$0")"; ./bgs.sh start $2 "window.OPC='$3';window.OPN=${5:-3};window.OPW=${6:-25000};$(cat op3.js)" >/dev/null 2>&1
for i in $(seq 45); do sleep 1.5; r=$(timeout 10 ./ev.sh $2 "return Q.job" 2>/dev/null); case "$r" in done*|err*) break;; esac; done; echo "$r"; timeout 10 ./ev.sh $2 "GC.post.setScale(1);return Q.out" | cut -c1-420
curl -s "127.0.0.1:$2/shot?name=$4" >/dev/null; timeout 10 ./ev.sh $2 "Q.cam(null);Q.off(true);GC.outbreak.update=OU[0];GC.peds.update=OU[1];delete GC.outbreak.update;delete GC.peds.update;return 1" >/dev/null; ls -la ../shots/$4.jpg | awk '{print $5,$9}'
