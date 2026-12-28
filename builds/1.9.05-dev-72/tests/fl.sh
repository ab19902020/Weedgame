#!/bin/bash
# fl.sh NAME ALTFEET "[[name,behind,up,side,ahead,down,fov],..]" : fly on to that height and take pictures round the plane
cd "$(dirname "$0")"; ./ev.sh 9341 "TR.F=[];return 1" >/dev/null; ./ev.sh 9341 "window.ALT=$2;window.VF=$3;return 1" >/dev/null; ./run66.sh 9340 fl2.js >/dev/null; ./wait7.sh 105; ./sheet6.sh $1 0 0 1600 900 >/dev/null
