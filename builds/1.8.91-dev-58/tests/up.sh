#!/bin/bash
# up.sh PORT 'query extras' : start (or reload) a test page and wait until the town has loaded. PORT is the page, PORT+1 the control
cd "$(dirname "$0")"; C=$(($1+1)); if [ "$(curl -s -m 3 -X POST --data 'return 1' 127.0.0.1:$C/eval)" = 1 ]; then ./re.sh $C; else WWW=../game57/assets/www ./startrig56.sh $1 "backend=webgl&time=13&weather=clear&quality=${2:-medium}&fresh=1"; ./ev.sh $C "$(cat lib.js)" >/dev/null; fi
./ev.sh $C "GC.hud.menu?.close?.();let i=0;for(;i<100&&document.getElementById('gcLoad')&&getComputedStyle(document.getElementById('gcLoad')).display!=='none';i++)await new Promise(r=>setTimeout(r,500));return 'loaded '+i"
