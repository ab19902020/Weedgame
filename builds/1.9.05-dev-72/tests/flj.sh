#!/bin/bash
# flj.sh NAME "[x,y,z,deg]" HOUR "[[..]]"
cd "$(dirname "$0")"; ./ev.sh 9341 "TR.F=[];window.JP=$2;window.HR=$3;window.VF=$4;return 1" >/dev/null; ./run66.sh 9340 fl3.js >/dev/null; ./wait7.sh 85; ./sheet6.sh $1 0 0 1600 900 >/dev/null
