#!/bin/bash
# vgo.sh "0 2 5": start photographing the known views with these numbers and return; vget.sh NAME collects the sheet
P=${P:-9340}; E=$((P+1)); cd "$(dirname "$0")"; ./ev.sh $E "$(cat rec67.js)" >/dev/null; ./ev.sh $E "TR.S=1;TR.scale(1);AR.F=[];await TR.hour(${HOUR:-14});return 1" >/dev/null
bash run66.sh $P sv2.js "const VS=$(python3 -c "import json,sys;v=json.load(open('views.json'));print(json.dumps([v[int(i)] for i in sys.argv[1].split()]))" "$1");"
