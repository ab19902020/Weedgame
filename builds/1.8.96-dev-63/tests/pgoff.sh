#!/bin/bash
# pgoff.sh PORT LS: the game with the internet cut (a proxy that is not there; only the game's own files on localhost), stepping in real time
cd "$(dirname "$0")"; P=$1; E=$((P+1)); export HTTPS_PROXY=http://127.0.0.1:9 HTTP_PROXY=http://127.0.0.1:9 https_proxy=http://127.0.0.1:9 http_proxy=http://127.0.0.1:9 NO_PROXY=localhost,127.0.0.1 no_proxy=localhost,127.0.0.1
LS=$2 WWW=../game57/assets/www NOR=1 NOSUB=1 W=${W:-960} H=${H:-443} timeout 48 bash boot62.sh $P "time=15&weather=clear&quality=low" 2>&1 | tail -1
for f in perf62 view62; do ./ev.sh $E "$(cat $f.js)" >/dev/null; done; EVT=25 ./ev.sh $E "await PF.settle(20000);return [GC.frame,GC._needGround].join()"; ./ev.sh $E "$(cat net63a.js)" >/dev/null; ./ev.sh $E "RUN.on();return 1"
