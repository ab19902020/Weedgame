#!/bin/bash
# ab88.sh rounds : both versions parked at the same place, a few frames each in turns; the ratio is what counts
cd "$(dirname "$0")"; F='const g=GC,B=[];g.scene.traverse(o=>{if(o.name==="buildings")B.push(o)});const f=async()=>{const t=performance.now();g.post.render();await DEV.queue.onSubmittedWorkDone();return performance.now()-t};await f();const a=Math.min(await f(),await f());const v=B.map(o=>o.visible);B.forEach(o=>o.visible=false);await f();const b=await f();B.forEach((o,i)=>o.visible=v[i]);return Math.round(a)+" "+Math.round(b)'
for i in $(seq 1 $1); do n=$(EVT=60 ./ev.sh 9341 "$F"|tr -d '"'); o=$(EVT=60 ./ev.sh 9351 "$F"|tr -d '"'); echo "new $n   old $o"; done
