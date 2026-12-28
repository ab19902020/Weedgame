#!/bin/bash
# air.sh [port] [hour]: helpers, then board the jet at that island's airport
cd "$(dirname "$0")"; for f in lib.js jet58.js put72.js; do curl -s --data-binary @<(cat $f; echo; echo 'return 1') localhost:9341/eval >/dev/null; done
sed -e "s/time=[0-9.]*/&/" fl1.js > /tmp/claude-0/fl1x.js; ./run66.sh 9340 /tmp/claude-0/fl1x.js >/dev/null; ./wait7.sh 60
