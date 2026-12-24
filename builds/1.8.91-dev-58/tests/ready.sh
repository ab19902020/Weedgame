#!/bin/bash
# ready.sh PORT [x z] : reload the page, load every helper, stop drawing (fast simulation) and go somewhere
cd "$(dirname "$0")"; ./re.sh $1 >/dev/null; ./ev.sh $1 "$(cat crowd.js line.js life.js scene.js car.js prf.js parkst.js)
Q.off(true)" >/dev/null; [ -n "$2" ] && ./ev.sh $1 "await Q.go($2,$3,0);return JSON.stringify([GC.brothers.me.x|0,GC.brothers.me.z|0,GC.peds.list.length])"
