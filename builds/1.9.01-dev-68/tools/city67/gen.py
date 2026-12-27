import json,math
S='/tmp/claude-0/s/402911906921/scratchpad/city67/'
want={'london':(3,8,3,7),'manchester':(2,5,2,6),'liverpool':(2,5,2,6),'bristol':(2,5,2,6)}
CL={'london':['Ministry of Noise','Fabrick','Heavenly'],'manchester':["The Hacienda't",'Warehouse 42'],'liverpool':['Cream Soda','The Cavernous'],'bristol':['Motion Sickness','Treacle']}
JW={'london':['Hatton & Carat','Mayfair Rocks','Bling & Bond'],'manchester':['Deansgate Diamonds','Cotton & Carat'],'liverpool':['Liver Gold','Scouse & Sparkle'],'bristol':['Clifton Carats','Brizzle Bling']}
BK=['Barkleys','Floyds Bank','NatBest','Hellifax','Sandtander','Nationwild','Tee Ess Bee','HSB Sea']
out=[];cid=8810;bid=8830;jid=8860;gid=8880;club=6;AF={'london':(-2674,-7584),'manchester':(-1910,-13200),'liverpool':(-10424,-8499),'bristol':(-12080,-2949)}
r2=lambda v:round(v,2)
def rec(r,kind,W,D,**k):
    x0=0;Wn=min(W,r['W']);Dn=min(D,r['D']);x0=max(0,min(r['W']-Wn,r['doorX']-Wn/2));dx=r['doorX']-x0
    ax,ay=r['ax'],r['ay'];o=[r['o'][0]+ax[0]*x0,r['o'][1]+ax[1]*x0]
    j=[o[0]+ax[0]*dx,o[1]+ax[1]*dx];dw=r['dw']
    s=dict(id=0,auto=False,kind=kind,name='',street=r['street'],district=r['district'].split(' (')[0],bkey=r['key'],bi=-1-r['s'],base=r['base'],wall=r['wall'],lv=1,lvT=r['lvT'],floorH=r['floorH'],o=[r2(o[0]),r2(o[1])],ax=ax,ay=ay,W=r2(Wn),D=r2(Dn),doorX=r2(dx),paint=None,door=dict(x=r2(j[0]-ay[0]*(dw+.7)),z=r2(j[1]-ay[1]*(dw+.7)),wall=dw,heading=round(math.atan2(ay[1],ay[0]),4)),seed=r['seed'])
    s.update(k);return s
fr={}
for c,(nc,nb,nj,ng) in want.items():
    d=json.load(open(S+f'c_{c}.json'));used=[]
    def take(L,n,lim,free,key=None):
        o=[]
        L=[r for r in L if not r.get('bad') and max(abs(v) for v in r['g'])<=lim and r['free']>=free and r['kind']!='church']
        if key:L.sort(key=key)
        for r in L:
            if len(o)>=n:break
            if any(math.hypot(r['x']-q['x'],r['z']-q['z'])<60 for q in used):continue
            if any(r['street']==q['street'] for q in o):continue
            if math.hypot(r['x']-AF[c][0],r['z']-AF[c][1])<500:continue
            o.append(r);used.append(r)
        if len(o)<n:print(c,'short',len(o),n)
        return o
    def dist(L):pass
    for i,r in enumerate(take(d['club'],nc,.3,8,lambda r:-min(r['L0']+r['L1'],24)-min(r['wall'],9)*.6)):
        club+=1;fh=min(4.2,max(3.3,r['wall']-.3)) if False else 3.3
        s=rec(r,'pub',15,18,name=CL[c][i],club=club,floorH=3.3);s['id']=cid;cid+=1;out.append(s);lim=min(r['L0'],r['L1'])
        lo,hi=min(r['L0'],8.4),min(r['L1'],8.4);fr[club]=(round((lo+hi)/2,2),round((lo-hi)/2,2));print(c,'club',club,s['name'],s['street'],s['district'],'W',s['W'],'D',s['D'],'wall',s['wall'],'front',fr[club],'g',r['g'],'free',r['free'])
    for i,r in enumerate(take(d['bank'],nb,.32,6,lambda r:max(abs(v) for v in r['g'])*4-r['D']*.05)):
        s=rec(r,'bank',15,20,name=BK[(i+{'london':0,'manchester':2,'liverpool':4,'bristol':1}[c])%8]);s['id']=bid;bid+=1;out.append(s);print(c,'bank',s['name'],s['street'],s['district'],s['W'],s['D'],s['wall'],'free',r['free'])
    for i,r in enumerate(take(d['jewel'],nj,.3,5)):
        s=rec(r,'shop',16,14,name=JW[c][i],jewel=1);s['id']=jid;jid+=1;out.append(s);print(c,'jewel',s['name'],s['street'],s['district'],s['W'],s['D'],s['wall'])
    n=0
    for r in take([r for r in d['grow'] if r['street']!='Little Titchfield Street'],ng,.45,3):
        s=rec(r,r['kind'],99,99,grow=True,lv=2,paint=r['doorX'],snap67=1);s['id']=gid;gid+=1;out.append(s);n+=1;print(c,'grow',s['kind'],s['street'],s['district'],s['W'],s['D'],s['wall'])
json.dump(out,open(S+'sites67.json','w'));json.dump(fr,open(S+'front67.json','w'));print(len(out),fr)
