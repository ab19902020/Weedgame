"""Set the floor of every enterable place level with the ground outside its door.
Usage: python3 fix_site_floors.py <interiors.json> <siteb.json> [out]      (siteb.json: measured by tools/world/site_floors.cjs)"""
import json, sys
src, m = sys.argv[1:3]; out = sys.argv[3] if len(sys.argv) > 3 else src
d = json.load(open(src)); M = {q['id']: q for q in json.load(open(m))}; n = 0
for s in d['sites']:
    q = M.get(s['id'])
    if not q or q['door'] is None or s['kind'] == 'mall': continue
    e = q['door'] + .04 - s['base']
    if abs(e) > .15 or e > .06: s['base'] = round(s['base'] + e, 2); n += 1
json.dump(d, open(out, 'w'), separators=(',', ':'), ensure_ascii=False); print('floors set to the ground at the door:', n, 'of', len(M))
