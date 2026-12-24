#!/bin/bash
# fm.sh CTRL NAME "{FM settings}" [seconds] : a sheet of first-person fight pictures
cd "$(dirname "$0")"; ./bgs.sh start $1 "window.FM=$3;$(cat fm1.js)"; ./bgs.sh get $1 $2 ${4:-100}; timeout 10 ./ev.sh $1 "return JSON.stringify([...new Set(window.FMe||[])].slice(0,3))" | cut -c1-900
