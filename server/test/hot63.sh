#!/bin/bash
# hot63.sh: put the methods of Peer63/Net63/NetUi63/Play63/Race63 from the sources into the running page (no rebuild)
cd "$(dirname "$0")"; python3 - <<'E'
import json
s=''.join(open('../dev56/src/'+f).read() for f in('net63.js','netui63.js','netgame63.js','netz63.js','netbank63.js','netscore63.js','netship63.js','netdrop63.js','netbus63.js','networks63.js'))
open('hot63.js','w').write("""const src=%s;const names=['Link63','Peer63','Net63','NetUi63','Play63','Race63','Zed63','Crew63','Bank63','Score63','Ship63','Drop63','Bus63','Works63'];const R=__ev('(function(){'+src.replace('@@NET63@@','')+';return {'+names.join(',')+',EMO63,SAYS63}})()');for(const n of names){const T=__ev(n);for(const k of Object.getOwnPropertyNames(R[n].prototype))if(k!=='constructor')Object.defineProperty(T.prototype,k,Object.getOwnPropertyDescriptor(R[n].prototype,k))}return 'hot'"""%json.dumps(s))
E
curl -s --max-time 30 --data-binary @hot63.js localhost:9331/eval; echo
