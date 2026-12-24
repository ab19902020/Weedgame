#!/bin/bash
# bc.sh liverpool|manchester : ground then tiles, into out/liv or out/man
cd /home/user/Weedgame/tools/pipeline/cities; D=/tmp/claude-0/s/402911906921/scratchpad/city; o=${1:0:3}; mkdir -p $D/out/$o; rm -f $D/out/$o/tiles/*.bin
CITY=$1 python3 city_ground.py $D > $D/g$o.log 2>&1 && cd .. && CITY=$1 python3 build_world.py $D $D/out/$o > $D/b$o.log 2>&1; echo "exit $?" >> $D/b$o.log
