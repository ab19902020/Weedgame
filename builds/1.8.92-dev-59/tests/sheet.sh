#!/bin/bash
# sheet.sh PORT OUT "js using S (a Q.sheet) and ending in return S.url()" : save a sheet made inside the page as shots/OUT.jpg
cd "$(dirname "$0")"; ./ev.sh $1 "$3" > /tmp/claude-0/_s$1.txt; python3 -I - "$2" /tmp/claude-0/_s$1.txt <<'P'
import sys,re,base64;t=open(sys.argv[2]).read();m=re.search(r'base64,([A-Za-z0-9+/=]+)',t)
if not m:print(t[:600])
else:
    b=base64.b64decode(m[1]);open('/tmp/claude-0/s/402911906921/scratchpad/shots/'+sys.argv[1]+'.jpg','wb').write(b);print(len(b),t[m.end():][:300])
P
