#!/bin/bash
P=${P:-9340}; cd "$(dirname "$0")"; ./ev.sh $((P+1)) "$(cat rec67.js)" >/dev/null; ./ev.sh $((P+1)) "TR.S=1;TR.scale(1);return 1" >/dev/null
bash run66.sh $P gpu85.js "const VS=$(python3 -c "import json,sys;v=json.load(open('views.json'));print(json.dumps([v[int(i)] for i in sys.argv[1].split()]))" "$1");"
