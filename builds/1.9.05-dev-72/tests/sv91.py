import json,sys,os
T={};bad=0
for i in range(4):
    if not os.path.exists(f'/tmp/claude-0/sd{i}.json'):continue
    d=json.load(open(f'/tmp/claude-0/sd{i}.json'));bad+=len(d['bad'])
    for k,r in d['S'].items():
        t=T.setdefault(k,{'tiles':0,'len':0,'tris':0,'max':0,'road':0,'home':0,'track':0,'m':0,'kinds':{},'F':[]})
        for q in('tiles','len','tris','road','home','track','m'):t[q]+=r[q]
        t['max']=max(t['max'],r['max']);t['F']+=r['F']
        for a,b in r['kinds'].items():t['kinds'][a]=t['kinds'].get(a,0)+b
for k,t in T.items():print(k,'tiles',t['tiles'],'track km',round(t['len']/1000,1),'wall faces km',round(t['m']/1000,1),'tris/tile',round(t['tris']/t['tiles']),'max',round(t['max']),'kinds',t['kinds'],'IN road',t['road'],'home',t['home'],'track',t['track'])
print('bad',bad);json.dump({k:t['F'] for k,t in T.items()},open('/tmp/claude-0/faces90.json','w'))
