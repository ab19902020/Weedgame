#!/bin/bash
# in72.sh : after a fresh page: helpers, then beside the wheel with the silo built
cd "$(dirname "$0")"; for f in cam67.js lib.js put72.js walk72.js; do [ -f $f ] && curl -s --data-binary @$f localhost:9341/eval >/dev/null; done
./run66.sh 9340 w1.js >/dev/null; ./wait7.sh 60
