#!/bin/bash
# tour72.sh NAME 'TOUR json' : inside pictures of the silo in the running game
cd "$(dirname "$0")"; ./ev.sh 9341 "window.TOUR=$2;return 1" >/dev/null; ./run66.sh 9340 tour72.js >/dev/null; ./wait7.sh 108; ./sheet6.sh $1 0 0 1600 900 >/dev/null
