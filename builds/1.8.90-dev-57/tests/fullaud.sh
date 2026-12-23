#!/bin/bash
# fullaud.sh TAG : the building check on every tile, 60 slices, three at a time
cd "$(dirname "$0")"; rm -f out/$1_*.json out/$1.done
seq 0 59 | xargs -P 3 -I{} nice node --max-old-space-size=1300 baudit.cjs {}/60 all out/$1_{}.json ${WW:-../game57/assets/www} ./net57.v8 > out/$1.log 2>&1
echo done > out/$1.done
