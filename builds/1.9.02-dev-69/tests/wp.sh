#!/bin/bash
# wp.sh NAME from to cols width : wait for the photo script, then make the sheet
cd "$(dirname "$0")"; for i in $(seq 1 ${N:-9}); do r=$(./ev.sh 9341 "return [TR.F.length,window.RES?String(window.RES).slice(0,400).replace(/null/g,'-'):null]" | tr -d '\n'); echo $r | grep -q null || break; sleep 6; done; echo $r; ./carsheet.sh $1 $2 $3 $4 $5
