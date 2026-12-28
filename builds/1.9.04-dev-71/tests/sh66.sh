#!/bin/bash
# sh66.sh CTRL OUTNAME COLS W : fetch the contact sheet of AR.F
cd "$(dirname "$0")"; ./ev.sh $1 "return await AR.sheet(${3:-3},${4:-640})" | python3 -c "
import sys,base64;s=sys.stdin.read().strip().strip('\"');open('../shots/$2.jpg','wb').write(base64.b64decode(s.split(',')[1]))"; ls -l ../shots/$2.jpg | awk '{print $5}'
