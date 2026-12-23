#!/bin/bash
# air.sh PORT PREFIX : the open sea from a height
./ev.sh $1 "$(cat sea.js);GC.world.setHour?.(13);Q.hud(false);await Q.go(-4310,-6215);Q.cam([-4310,42,-6420],[-4380,12,-6560],60);await Q.frames(8);return JSON.stringify(Q.info().i)"; timeout 25 ./ev.sh $1 shot $2air
./ev.sh $1 "Q.cam([-4310,22,-6290],[-4330,12,-6340],60);await Q.frames(6);return 1"; timeout 25 ./ev.sh $1 shot $2air2
