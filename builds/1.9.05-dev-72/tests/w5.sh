#!/bin/bash
# w5.sh NAME "[[name,x,z,yaw,pitch],..]" "js first"
cd "$(dirname "$0")"; rm -f ../shots/$1?.* ../shots/$1s.jpg ../shots/$1.jpg; ./ev.sh 9341 "window.PTS=$2;$3;return 1" >/dev/null; ./run66.sh 9340 w5.js >/dev/null; ./wait7.sh 105; ./sheet6.sh $1 0 0 1600 900 >/dev/null
