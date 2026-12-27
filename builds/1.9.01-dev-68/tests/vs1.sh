#!/bin/bash
# vs1.sh NAME "[[label,[eye],[at],fov],...]" [cols] [width]: photograph given views
P=${P:-9340}; E=$((P+1)); cd "$(dirname "$0")"; ./ev.sh $E "$(cat rec67.js)" >/dev/null; ./ev.sh $E "TR.S=1;TR.scale(1);AR.F=[];await TR.hour(${HOUR:-14});return 1" >/dev/null; bash run66.sh $P sv2.js "const VS=$2;"; LEN=60 timeout ${TO:-90} bash vget.sh $1 ${3:-2} ${4:-1300} 40
