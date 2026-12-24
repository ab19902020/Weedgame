#!/bin/bash
# go.sh PORT : build, stop on an error, else reload the page with the helpers in
cd "$(dirname "$0")"; o=$(./build57.sh 2>&1); echo "$o" | grep -v "^$" | tail -4 | cut -c1-300
echo "$o" | grep -q SYNTAX-OK || { cp ../game57/assets/www/app.js /tmp/claude-0/a.mjs; node --check /tmp/claude-0/a.mjs 2>&1 | cut -c1-300 | head -8; exit 1; }
./re.sh $1; ./ev.sh $1 "$(cat boom.js fp.js gunrun.js);Q.spans=(P,s)=>{for(const t of GC.tiles.tiles.values()){if(t.col?.P!==P)continue;const n=t.data.buildings;for(let a=0;a<n.spans.length/2;a++)if(n.col[4*a]===s)return{t,a}}};return 'helpers in'"
