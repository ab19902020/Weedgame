#!/bin/bash
# build, then page 9330 with the new build; W H NOSUB NOR Q from the environment
cd /tmp/claude-0/s/402911906921/scratchpad/qa; bash go.sh x | grep -v real | tail -3 || exit 1
(WWW=../www_fmt NOSUB=$([ -z "$NOR" ] && echo 1) NOR=$NOR W=${W:-780} H=${H:-360} bash boot62.sh ${P:-9330} "$Q" | tail -1); p=$((${P:-9330}+1)); for f in perf62 race1 racerun mem62 view62; do ./ev.sh $p "$(cat $f.js)" >/dev/null; done; ./ev.sh $p "for(let i=0;i<${N:-90};i++){MY(1/60,${R:-true});if(i%20==0)await PF.wait(1)};return JSON.stringify(PIPE)+' '+GERR.slice(0,3).join(' // ')"
curl -s http://127.0.0.1:$p/log | grep -v "favicon\|toNonIndexed\|not found on geom" | cut -c1-700 | head -5
