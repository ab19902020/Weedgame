#!/bin/bash
# water.sh PORT PREFIX [HOUR] [which...] : beach, surface, swimmer, under, up, deep
P=$1; N=$2; H=${3:-13}; shift 3; ./ev.sh $P "$(cat sea.js);GC.world.setHour?.($H);Q.hud(false);if(Math.abs(GC.brothers.me.z+6240)>250||Math.abs(GC.brothers.me.x+4310)>200)await Q.go(-4310,-6215);return 1" >/dev/null
for w in "${@:-beach surface swimmer under up deep}"; do case $w in
 beach) c="Q.cam([-4300,14.6,-6165],[-4345,11.4,-6225],62)";;
 surface) c="await Q.swimAt(-4310,-6300);Q.cam([-4322,13.6,-6312],[-4290,12,-6230],62)";;
 swimmer) c="await Q.swimAt(-4310,-6330);Q.cam([-4312.6,13.2,-6332.2],[-4309.6,11.9,-6329],58)";;
 under) c="await Q.swimAt(-4310,-6372);Q.cam([-4310,8.2,-6372],[-4330,5.2,-6345],70)";;
 up) c="await Q.swimAt(-4310,-6372);Q.cam([-4310,6.2,-6372],[-4321,12,-6362],72)";;
 deep) c="await Q.swimAt(-4310,-6392);Q.cam([-4310,4.5,-6395],[-4350,-2,-6440],70)";;
 esac; ./ev.sh $P "$c;await Q.frames(12);return JSON.stringify([Q.info().i,GC.brothers.me.swimming,GC.underwater.on])" | tr -d '\n'; timeout 30 ./ev.sh $P shot $N$w; done
