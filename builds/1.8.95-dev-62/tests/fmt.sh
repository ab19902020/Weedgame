#!/bin/bash
# fmt.sh: a formatted copy of the built game in www_fmt, so that profiles name lines
S=/tmp/claude-0/s/402911906921/scratchpad; cd /tmp; time node --max-old-space-size=6000 /opt/node-tools/node_modules/prettier/bin/prettier.cjs --parser babel --print-width 200 --no-config $S/game57/assets/www/app.js > $S/www_fmt/app.js; wc -l $S/www_fmt/app.js
