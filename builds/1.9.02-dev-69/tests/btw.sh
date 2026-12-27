#!/bin/bash
# btw.sh "query": build into www_t, check, open a fresh test page with this query, bake its sky
S=/tmp/claude-0/s/402911906921/scratchpad; cd $S/dev56; python3 -I build54.py ../base ../www_t 2>&1 | tail -1 | cut -c1-300; cp ../www_t/app.js /tmp/claude-0/c.mjs; node --check /tmp/claude-0/c.mjs && node --check ../www_t/worker.js && echo SYNTAX-OK || exit 1
cd ../qa; bash btq.sh "$1"; bash ov.sh
