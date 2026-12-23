#!/bin/bash
# the city version: code from dev56, world from the county plus out/liv and out/man
S=/tmp/claude-0/s/402911906921/scratchpad; cd $S
if [ "$1" = world ]; then W=game57/assets/www/world; python3 -I /home/user/Weedgame/tools/world/merge_city.py basewww/world $W city/out/liv city/out/man city/out/lon city/out/bri || exit 1; python3 /home/user/Weedgame/tools/pipeline/cities/dedupe.py game57/assets/www || exit 1; fi
[ "$1" = world ] && { python3 -I /home/user/Weedgame/tools/world/cliffs.py $S/game57/assets/www/world && python3 /home/user/Weedgame/tools/world/boats.py $S/game57/assets/www/world; }
cd dev56 && python3 -I build54.py ../base ../game57/assets/www && cp ../game57/assets/www/app.js /tmp/claude-0/b.mjs && node --check /tmp/claude-0/b.mjs && node --check ../game57/assets/www/worker.js && echo SYNTAX-OK
cd ../qa && node onetile.cjs ../game57/assets/www
