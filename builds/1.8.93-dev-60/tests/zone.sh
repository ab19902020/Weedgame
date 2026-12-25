#!/bin/bash
# zone.sh PORT QUALITY CITY NAME : Night Bus on WebGPU, one of each infected in a row, a picture, and every refused shader
cd "$(dirname "$0")"; C=$(($1+1)); W=${W:-640} H=${H:-288} timeout 110 ./gpu.sh $1 $3 "backend=webgpu&time=13&weather=clear&quality=$2&fresh=1${EX}" | cut -c1-600 | head -8; timeout 9 ./ev.sh $C "(async()=>{$(cat zline.js)})().catch(e=>{window.ZR='ERR '+e;window.ZDONE=1});return 1" >/dev/null
for i in $(seq 1 90); do r=$(timeout 20 ./ev.sh $C "return window.ZDONE?ZR:''"); [ -n "$r" ] && break; sleep 2; done; echo "$r"; timeout 90 curl -s "localhost:$C/grab?name=$4"; echo; timeout 20 ./ev.sh $C "return [...new Set(GERR)].slice(0,4).join('\n---\n')" | cut -c1-900; echo DONE
