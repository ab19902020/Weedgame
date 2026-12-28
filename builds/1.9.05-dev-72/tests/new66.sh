#!/bin/bash
cd "$(dirname "$0")"; ./p66.sh 9320 | tail -1; EVT=20 ./ev.sh 9321 "$(cat c66.js)" | cut -c1-90; ./ev.sh 9321 "$(cat f66.js)" >/dev/null; EVT=1 ./ev.sh 9321 "await VW(AR.eye,[AR.eye[0]+5,34,AR.eye[2]],{n:1});window.WARM=1;return 1"
