#!/bin/bash
# wb.sh NAME "prefix js" file : build, fresh page, start a photo script (background use: then poll with wp.sh)
cd "$(dirname "$0")"; (W=800 H=450 timeout 118 bash btw.sh "time=14&quality=high&weather=clear") 2>&1 | tail -4; ./ev.sh 9341 "$(cat rec67.js)" >/dev/null; [ -n "$2" ] && ./run66.sh 9340 $1 "$2"
