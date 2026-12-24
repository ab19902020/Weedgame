#!/bin/bash
# op6.sh PAGE CTRL X Z : outbreak with the sound on and the bot fighting
cd "$(dirname "$0")"; ./op2.sh $1 $2 $3 $4; timeout 20 ./ev.sh $2 "$(cat snd.js)" >/dev/null; timeout 10 ./ev.sh $2 "window.PBR=1.6;$(cat op4.js)"
