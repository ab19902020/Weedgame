#!/bin/bash
# begin.sh : fresh zombie game in the test page, hall breaker thrown, bot ready
cd "$(dirname "$0")"; ./zdev.sh "$(cat play.js)" | tr -d '\n '; ./ev.sh ${C:-8095} "$(cat bot.js)"; ./ev.sh ${C:-8095} "$(cat ${1:-start1.js})" | tr -d '\n '; echo
