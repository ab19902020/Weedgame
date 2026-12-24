#!/bin/bash
# after the city builds: merge, network dump, tile build check, road check
cd /tmp/claude-0/s/402911906921/scratchpad/qa
for c in liv man; do until tail -n 1 ../city/b$c.log | grep -q '^exit'; do sleep 2; done; tail -n 1 ../city/b$c.log; done
./build56.sh world | tail -n 3
timeout 300 node dumpnet56.cjs ../game56/assets/www ./net56.v8 | tail -n 2
python3 - <<'P'
import json
m=json.load(open('../game56/assets/www/world/manifest.json'));K=[k for c in m['cities'] for k in c['tiles']]
for i in range(2): open(f'out/k{i}','w').write(','.join(K[i::2]))
print('city tiles',len(K))
P
rm -f out/cbad.txt
python3 - <<'P'
K=[k for i in (0,1) for k in open(f'out/k{i}').read().split(',')]
K.sort(key=lambda k:[int(v) for v in k.split('_')])
for i in range(3): open(f'out/q{i}','w').write(','.join(K[i::3]))
P
for i in 0 1 2; do node roads2.cjs ../game56/assets/www ./net56.v8 0/1 out/cq$i.json "$(cat out/q$i)" > out/cq$i.log 2>&1 & done; wait
cat out/cq?.log; node sumroads.cjs out/cq0.json out/cq1.json out/cq2.json
(node ctiles.cjs 0/2 > out/ct0.log 2>&1) & (node ctiles.cjs 1/2 > out/ct1.log 2>&1) & wait
cat out/ct0.log out/ct1.log
