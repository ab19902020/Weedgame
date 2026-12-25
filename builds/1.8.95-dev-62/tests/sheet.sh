#!/bin/bash
# sheet.sh PORT NAME 'js that sets window.SH=CR.sheet(..) and returns text'
cd "$(dirname "$0")"; timeout 170 ./ev.sh $1 "$3" | cut -c1-${4:-2500}; timeout 30 curl -s --data-binary "return window.SH?SH.url():''" localhost:$1/eval > /tmp/claude-0/sh$1.txt; python3 -I - "$2" /tmp/claude-0/sh$1.txt <<'P'
import sys,base64
d=open(sys.argv[2]).read().strip()
if ',' in d: open('/tmp/claude-0/s/402911906921/scratchpad/shots/'+sys.argv[1]+'.jpg','wb').write(base64.b64decode(d.split(',',1)[1]))
P
