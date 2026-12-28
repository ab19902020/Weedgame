#!/bin/bash
# w3.sh NAME "js before" "[[name,eye,at,fov],..]" [seconds of game first] : pictures of the world as it stands
cd "$(dirname "$0")"; rm -f ../shots/$1?.* ; ./ev.sh 9341 "window.PN='$1';window.VV=$3;window.WAIT=${4:-0};window.V0=0;window.V1=9;$2;return 1" >/dev/null; ./run66.sh 9340 w2.js >/dev/null; ./wait7.sh 95; ./sheet6.sh $1 0 0 1600 900 >/dev/null; ls ../shots/$1*
