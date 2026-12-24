#!/bin/bash
# keyaud.sh TAG : the building check on the tiles in out/keys.txt only
cd "$(dirname "$0")"; rm -f out/$1_*.json; for i in 0 1 2; do KEYS=out/keys.txt timeout 100 node --max-old-space-size=1500 baudit.cjs $i/3 all out/$1_$i.json ../game57/assets/www ./net57.v8 >/dev/null & done; wait
python3 - $1 <<'P'
import json,glob,collections,sys
R=[]
for f in glob.glob(f'out/{sys.argv[1]}_*.json'): R+=json.load(open(f))['R']
print(sys.argv[1],dict(collections.Counter(r[0] for r in R)),'door>.35',sum(r[0]=='doorburied' and r[4]>.35 for r in R),'glass>.35',sum(r[0]=='glassburied' and r[4]>.35 for r in R))
for k in('doorburied','glassburied','doorgone','glassgone'):
    for r in sorted([r for r in R if r[0]==k],key=lambda r:-r[4])[:7]: print(r[:7])
P
