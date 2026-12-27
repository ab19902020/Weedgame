#!/bin/bash
# btq.sh "query" : a fresh test page of www_o without building, with the test tools loaded
cd "$(dirname "$0")"
cd ../qa; WWW=../www_o W=${W:-1280} H=${H:-720} timeout 110 bash boot62.sh 9350 "$1" 2>&1 | tail -1; for f in perf62 view62 a66 cam67; do ./ev.sh 9351 "$(cat $f.js)" >/dev/null; done
