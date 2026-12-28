#!/bin/bash
# the silo's parts become one source for the game
cd "$(dirname "$0")"; O=../../dev56/src/silo72.js
(echo "// 1.9.05: the silo under the wood at Woodley (made by silo/code/join.sh from its parts)"; echo "const{Site72,Silo72,SILO72}=(()=>{"; cat core.js rooms.js plan.js mat.js shaft.js finds.js world.js; [ -f zeds.js ] && cat zeds.js || echo "class Silo72{}"; echo "return{Site72,Silo72,SILO72:{Kit,bakery,Lit7,MT,SILO,levelY,Deep72,Look7,roomType,TYPE_NAMES,relic72,to72,top72,PL72,FIND72,RELIC72,PAGE72,THREE,silo72menu,silo72best}}})();") > $O
(echo "const ae={TSL:new Proxy({},{get:()=>()=>({})})};let Zt,ee,we,at,Qt,Bo,ve,He,fc,CAL63,Works58,Stage58;"; cat $O) > /tmp/claude-0/chk.js; node --check /tmp/claude-0/chk.js && echo JOIN-OK $(wc -c < $O)
