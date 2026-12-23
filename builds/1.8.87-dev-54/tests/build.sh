#!/bin/bash
cd /tmp/claude-0/s/402911906921/scratchpad/dev54 && python3 -I build54.py ../base ../game/assets/www && cp ../game/assets/www/app.js /tmp/claude-0/a.mjs && node --check /tmp/claude-0/a.mjs && node --check ../game/assets/www/worker.js && echo SYNTAX-OK
