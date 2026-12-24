#!/bin/bash
# st.sh NAME 'js that sets the view' : one photo of the stand-alone stage
cd "$(dirname "$0")"; ./ev.sh 8095 "STF=()=>{};$2;return ST.fx.m.geometry.instanceCount+' '+ZZ.stats.tris" | cut -c1-600; ./ev.sh 8095 shot $1; curl -s 127.0.0.1:8095/log | sort | uniq -c | tail -6 | cut -c1-900
