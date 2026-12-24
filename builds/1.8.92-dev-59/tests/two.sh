#!/bin/bash
# two.sh CITY1 CITY2 : rebuild, reload both pages and start the mode in two cities at once
cd "$(dirname "$0")"; [ "$3" = nob ] || ./build57.sh 2>&1 | grep -v built; for a in "8095 $1" "8097 $2"; do set -- $a; ( ./re.sh $1 >/dev/null 2>&1; timeout 85 ./lbrun.sh $1 $2 ) > /tmp/claude-0/two_$1.txt 2>&1 & done; wait; cat /tmp/claude-0/two_8095.txt /tmp/claude-0/two_8097.txt
