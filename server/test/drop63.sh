#!/bin/bash
# drop63.sh [game] [place]: fresh friends, start the plane drop, both jump along
G=${1-drop:squad:berkshire}; A=${2-Reading West}
[ -n "$GO" ] || EVT=40 ./ev.sh 9331 "window.KD='$G';window.AR='$A';$(cat net63d3a.js)"
EVT=58 ./ev.sh 9331 "$(cat net63d3b.js)" 2>&1 | tr -d '\n' > /tmp/claude-0/d3.json; cut -c1-300 /tmp/claude-0/d3.json; echo; python3 - "$G" <<'E' > /tmp/claude-0/d3.js
import json,sys
d=json.load(open('/tmp/claude-0/d3.json'));z=1 if 'solo' in sys.argv[1] else 4
s={n:i for n,i in d['seats']};a=d['a'];import os;g=a[2] or float(os.environ.get('GY','54.6'))
print(f"const S={json.dumps(s)};B.z.drop(S[B.z.world.you],{d['go']},{json.dumps(d['p'])},{{jump:8,x:{a[0]+8},z:{a[1]+4},gy:{g},dmg:30,size:{z}}});B.m.drop(S[B.m.world.you],{d['go']},{json.dumps(d['p'])},{{jump:9,x:{a[0]-300},z:{a[1]+40},gy:{g},dmg:30,size:{z}}});return [B.z.world.you,B.m.world.you]")
E
./bot.sh "$(cat /tmp/claude-0/d3.js)"
