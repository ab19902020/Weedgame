#!/bin/bash
# indoor.sh PORT NAME kind n [hour] : go into a building and photograph the people in it
cd "$(dirname "$0")"; P=$1
./ev.sh $P "$(cat indoor.js)
Q.hud(false);GC.world.setHour?.(${5:-14});Q.off(true);" >/dev/null; ./ev.sh $P "return await Q.indoor('$3',${4:-0})"; echo; ./ev.sh $P "return await Q.inlook()" >/dev/null; ./ev.sh $P shot $2; ./ev.sh $P "Q.off(true);Q.cam(null);return 1" >/dev/null
