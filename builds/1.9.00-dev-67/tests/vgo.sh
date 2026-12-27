#!/bin/bash
# vgo.sh "0 2 5": start photographing the known views with these numbers and return; vget.sh NAME collects the sheet
cd "$(dirname "$0")"; ./ev.sh 9341 "$(cat rec67.js)" >/dev/null; ./ev.sh 9341 "TR.S=1;TR.scale(1);AR.F=[];await TR.hour(${HOUR:-14});return 1" >/dev/null
bash run66.sh 9340 sv2.js "const VS=$(python3 -c "import json,sys;v=json.load(open('views.json'));print(json.dumps([v[int(i)] for i in sys.argv[1].split()]))" "$1");"
