#!/bin/bash
# tt.sh script [w h]: runs pre.js + the script in the console's test page
cd /tmp/claude-0/s/402911906921/scratchpad/tv; export NODE_PATH=$(npm root -g); F=/tmp/claude-0/tt_$(basename $1 .js).js; cat t/pre.js t/$1 > $F; timeout ${T:-110} node t.cjs $F $2 $3 2>&1 | grep -v "404\|ReadPixels"
