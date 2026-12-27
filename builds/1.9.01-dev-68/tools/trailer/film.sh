#!/bin/bash
# film.sh PREFIX EVERY SCALE "f1:onlyRegex f2: ..." : films groups one after the other, each in a fresh page
cd "$(dirname "$0")"; PFX=$1 EV=$2 SC=$3; shift 3
for it in $1; do f=${it%%:*}; o=${it#*:}; [ -n "$o" ] && o="/$o/" || o=null
 tree(){ local c; for c in $(pgrep -P $1); do tree $c; done; kill -9 $1 2>/dev/null; }; for q in $(pgrep -f "node rigp.cjs .* 9330"); do tree $q; done; sleep 1
 bash P67.sh 9330 1600 670 high >/dev/null 2>&1; ./ev.sh 9331 "window.Q||={};$(cat boom.js)
return 1" >/dev/null 2>&1
 pre="const E=$EV,P0='$PFX',ONLY=$o,VID='${VID:-st-liverpool-dockroad}';TR.S=$SC;TR.skip=new Set('${SKIP:-}'.split(','));"
 if [ $f = f7 ]; then bash lbrun.sh 9331 reading >/dev/null 2>&1; ./ev.sh 9331 "TR.S=$SC;$(cat zlib67.js)" >/dev/null 2>&1; fi
 echo "== $f $o $(date +%T)"; bash run66.sh 9330 $f.js "$pre" >/dev/null; bash res66.sh 9330 2800 | cut -c1-400
done; echo DONE $(date +%T)
