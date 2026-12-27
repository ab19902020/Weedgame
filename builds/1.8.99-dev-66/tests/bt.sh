#!/bin/bash
# bt.sh: build into the separate test copy (www_t) and open a fresh test page on 9340
S=/tmp/claude-0/s/402911906921/scratchpad; cd $S/dev56; python3 -I build54.py ../base ../www_t 2>&1 | tail -1 | cut -c1-300; cp ../www_t/app.js /tmp/claude-0/c.mjs; node --check /tmp/claude-0/c.mjs && node --check ../www_t/worker.js && echo SYNTAX-OK || exit 1
cd ../qa; WWW=../www_t W=${W:-1280} H=${H:-720} timeout 110 bash boot62.sh 9340 "time=${1:-13}&weather=clear&quality=${2:-medium}" 2>&1 | tail -1; for f in perf62 view62 a66 cam67; do ./ev.sh 9341 "$(cat $f.js)" >/dev/null; done
