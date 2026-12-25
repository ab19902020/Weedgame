#!/bin/bash
# go.sh : build, check, format, restart page 9330 on the formatted copy
cd /tmp/claude-0/s/402911906921/scratchpad
bash qa/build57.sh > /tmp/claude-0/b.log 2>&1; grep -q SYNTAX-OK /tmp/claude-0/b.log && grep -q TILES-OK /tmp/claude-0/b.log || { cut -c1-300 /tmp/claude-0/b.log | tail -12; exit 1; }
python3 qa/names.py & bash qa/fmt.sh 2>&1 | tail -1 & wait
[ -n "$1" ] && exit 0
cd qa; WWW=../www_fmt NOSUB=${NOSUB-1} timeout 100 bash boot62.sh 9330 "$Q" 2>&1 | tail -1; ./ev.sh 9331 "$(cat perf62.js)" >/dev/null
