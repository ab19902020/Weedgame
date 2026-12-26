#!/bin/bash
# pg63.sh LS "query extra": the page for the online tests, ready and stepping in real time, online and in a room (prints the code)
cd "$(dirname "$0")"; LS=$1 WWW=../www_fmt NOR=1 NOSUB=1 W=${W:-960} H=${H:-443} timeout 45 bash boot62.sh 9330 "time=15&weather=clear&quality=low&net=ws://127.0.0.1:8787$2" 2>&1 | tail -1
for f in perf62 view62; do ./ev.sh 9331 "$(cat $f.js)" >/dev/null; done; EVT=25 ./ev.sh 9331 "await PF.settle(20000);return [GC.frame,GC.tiles.pending.size,GC._needGround].join()"; ./ev.sh 9331 "$(cat net63a.js)" >/dev/null
EVT=15 ./ev.sh 9331 "RUN.on();const N=GC.net63;N.pr.name=N.pr.name||'Cal';if(N.L.st!=='on')N.start();for(let i=0;i<40&&N.L.st!=='on';i++)await W8(100);if(!N.world)N.say('create');for(let i=0;i<30&&!N.world;i++)await W8(100);return N.world?.code||N.L.st" | tr -d '"'
