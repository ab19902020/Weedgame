#!/bin/bash
# ws.sh SHEET 'js' 'js' ... : run each piece of js in the zombie game, one picture after each, four to a sheet
cd "$(dirname "$0")"; n=$1; shift; i=0; L=(); for j in "$@"; do i=$((i+1)); ./ev.sh ${C:-8095} "$j" | tr -d '\n ' | cut -c1-260; echo; ./ev.sh ${C:-8095} shot "ws_$n$i" >/dev/null; L+=("ws_$n$i"); done; echo "${L[@]}"
python3 sheet.py ../shots/$n.jpg $(for l in "${L[@]}"; do echo ../shots/$l.jpg; done); curl -s 127.0.0.1:${C:-8095}/log | sort | uniq -c | tail -5 | cut -c1-500
