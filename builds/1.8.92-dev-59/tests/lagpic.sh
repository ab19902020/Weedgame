#!/bin/bash
# lagpic.sh CTRL OUT : save window.LAG as a picture
cd "$(dirname "$0")"; timeout 20 ./ev.sh $1 "return LAG" | python3 -c "
import sys,base64,re
s=sys.stdin.read();s=s[s.index('base64,')+7:].strip().strip('\"');open('../shots/$2.jpg','wb').write(base64.b64decode(re.sub(r'[^A-Za-z0-9+/=]','',s)))"
