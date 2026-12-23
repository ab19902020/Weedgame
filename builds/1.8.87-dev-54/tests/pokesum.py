import json,collections
P=[];C=[]
for i in range(3):
    f=f'/tmp/claude-0/s/402911906921/scratchpad/qa/out/poke{i}_3.json'
    P+=json.load(open(f)); C+=json.load(open(f.replace('poke','cross')))
print('walls still in a lane',len(P),'passage walls',len(C),'depth',sorted(collections.Counter(int(p[3]*2)/2 for p in P).items()),'enterable',sum(p[4] for p in P))
for p in sorted(P,key=lambda p:-p[3])[:16]: print(p)
