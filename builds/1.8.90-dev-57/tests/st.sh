#!/bin/bash
# st.sh PORT : quick state of the page, 15 s at most
curl -s --max-time 15 --data-binary 'const m=GC.brothers.me;const f=GC.frame,t=performance.now();await new Promise(r=>setTimeout(r,2500));return JSON.stringify({me:[m.x|0,+m.y.toFixed(1),m.z|0],frames:GC.frame-f,ms:Math.round(performance.now()-t),need:!!GC._needGround,pend:[...GC.tiles.pending.keys?.()||[]].slice(0,6),npend:GC.tiles.pending.size,tiles:GC.tiles.tiles.size,near:window.Q?.near?.(),g:GC.tiles.terrain(m.x,m.z),info:GC.perf?.info?.()})' localhost:$1/eval; echo
