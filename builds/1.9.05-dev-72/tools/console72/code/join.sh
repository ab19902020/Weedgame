#!/bin/bash
# the console's parts become one source for the game
cd "$(dirname "$0")"; O=../../dev56/src/stack72.js
(echo "// 1.9.05: PlayStack 5, the games console in the living room (made by tv/code/join.sh from its parts)"; echo "const{Stack72,Seat72}=(()=>{"; cat kit.js; [ -f gl.js ] && cat gl.js || echo "class Gl72{}"
echo "const LMS72=(()=>{"; cat lms_pre.js lms_core.js lms.js; echo "return Lms72})();"
for g in race foot; do U=$(echo $g|tr a-z A-Z)72; if [ -f $g.js ]; then echo "const $U=(()=>{"; cat $g.js $( [ -f ${g}2.js ] && echo ${g}2.js ); echo "return Game})();"; else echo "const $U=LMS72;"; fi; done
cat os.js; [ -f seat.js ] && cat seat.js || echo "class Seat72{}"; echo "return{Stack72,Seat72}})();") > $O; cp stack72.css ../../dev56/src/stack72.css
node --check $O && echo JOIN-OK $(wc -c < $O)
