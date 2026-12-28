#!/bin/bash
# carsheet.sh NAME from to cols width : a sheet of some of the photos in TR.F, which stay in the page
cd "$(dirname "$0")"; ./ev.sh 9341 "AR.F=TR.F.slice($2,$3);return AR.F.length" | tr -d '\n'; EVT=60 ./sh66.sh 9341 $1 ${4:-4} ${5:-640}
