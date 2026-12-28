#!/bin/bash
# wf.sh N OUT COLS W : waits until N pictures are taken (at most ~40 s), then fetches the sheet
cd "$(dirname "$0")"; for i in $(seq 1 13); do n=$(EVT=6 ./ev.sh 9321 "return AR.F.length" | tr -d '"'); [ "$n" -ge "$1" ] 2>/dev/null && break; sleep 2.5; done; echo "pictures: $n"; ./ev.sh 9321 "return AR.err.slice(0,3).join('|')"; ./sh66.sh 9321 $2 ${3:-3} ${4:-560}
