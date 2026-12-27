import json,math,random
S='/tmp/claude-0/s/402911906921/scratchpad/city67/'
races=json.load(open(S+'../game57/assets/www/world/races.json')) if False else None
WANT={'london':(8,3,3,7),'manchester':(5,2,2,6),'liverpool':(5,2,2,6),'bristol':(5,2,2,6)}
out={}
for k,(nb,nc,nj,ng) in WANT.items():
    B=json.load(open(S+f'b_{k}.json'))
    K='key s u sh kind W D wall lvT dg rd x z dw h o ax ay doorX base floorH street district seed lc'.split()
    R=[dict(zip(K,b)) for b in B]
    R=[r for r in R if r['street'] and r['district'] and abs(r['dg'])<.45 and 3<r['rd']<13 and r['dw']<1.2 and r['lc']!=1]
    def pick(rows,n,sep,score,used):
        rows=sorted(rows,key=score);p=[]
        for r in rows:
            if len(p)>=n:break
            if any(math.hypot(r['x']-q['x'],r['z']-q['z'])<sep for q in p):continue
            if any(math.hypot(r['x']-q['x'],r['z']-q['z'])<45 for q in used):continue
            p.append(r)
        used+=p;return p
    used=[]
    big=[r for r in R if r['kind'] in('shop','office') and r['W']>=12 and r['D']>=12 and r['wall']>=4.2 and r['wall']/max(1,r['lvT'])>2.6]
    club=pick([r for r in big if r['W']>=14 and r['D']>=15 and r['wall']>=5.5],nc*4,260,lambda r:(abs(r['W']-20)*.3+(0 if r['sh'] else 3)+abs(r['rd']-7)),used)
    bank=pick([r for r in big if r['W']>=13],nb*3,210,lambda r:(abs(r['W']-20)*.2+(0 if r['sh'] else 2)+abs(r['rd']-7)+abs(r['dg'])*4),used)
    jew=pick([r for r in R if r['kind']=='shop' and 7<=r['W']<=16 and r['D']>=8 and r['wall']>=3],nj*4,300,lambda r:(abs(r['W']-11)+abs(r['rd']-7)*.5+abs(r['dg'])*4),used)
    grow=pick([r for r in R if r['kind'] in('terrace','detached','cottage') and r['W']>=5 and r['D']>=7.5 and r['lvT']>=2 and r['wall']>=4.6],ng*3,330,lambda r:(-min(r['W'],9)*.6-min(r['D'],11)*.4+abs(r['dg'])*6+random.Random(r['seed']).random()*3),used)
    out[k]=dict(club=club,bank=bank,jewel=jew,grow=grow)
    print(k,{a:len(b) for a,b in out[k].items()});
    for a in ('club','bank'): print('  ',a,[(r['district'],r['street'],r['W'],r['D'],r['wall']) for r in out[k][a]][:9])
json.dump(out,open(S+'cand.json','w'))
