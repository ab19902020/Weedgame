# Buildings on hills, once more: nothing buried, nothing to bump a head on.
W='worker.js'
# a building whose slope would cover more than half its wall stands a storey (or two) higher; sheds only as much as they need
before(W,'function seat57(ring,',r'''
function lift58(base,h,ring,storey,kind,g){
 if(kind===13||!(h>1.8))return h
 const S=Nn(ring,g,256);if(!S||S.length<4)return h;S.sort((a,b)=>a-b)
 const bur=S[Math.floor((S.length-1)*.95)]-base;if(!(bur>h*.46)||bur>(h>6?18:13))return h
 if(kind===8)return bur>h*.55?Math.min(h+7,bur+2.6):h
 if(kind===4||kind===5||h<3.1&&bur<h+1.1)return Math.min(h+3,bur+1.75)
 const st=Math.max(2.5,Math.min(3.6,storey||2.8)),n=Math.ceil((bur+st*.92-h)/st);return h+Math.max(0,Math.min(h>10?5:4,n))*st
}
''')
rep(W,'gt=Math.min(gt,G5.low,tt-.55);ho=tt+Mt;t.base62[et]=tt-x}}','gt=Math.min(gt,G5.low,tt-.55);ho=tt+Mt;t.base62[et]=tt-x}}\nif(tt<11.4&&!(ft[14]>.5)&&isle57(t.ix,t.iz)&&qt&&qt.length>2){tt=13.05;gt=Math.min(gt,11.2);ho=tt+Mt;t.base62[et]=tt-x}\nif(qt&&qt.length>2){const h58=lift58(tt,Mt,qt,S0,Rt,o);if(h58>Mt){Mt=h58;ft[2]=h58;ho=tt+Mt}}\n')
# the doorstep is as high as the higher side of the door
rep(W," return{u,y:y+(work?.035:.06+(seed%3)*.055),low:S[0]-.6}"," for(const k of[-1,1]){const h=at(Math.max(0,Math.min(1,u+k*(work?.85:.5)/W.L)));if(h!=null&&h>y&&h<y+1.4)y=h}\n return{u,y:y+(work?.035:.06+(seed%3)*.055),low:S[0]-.6}")
# signs: at least 2.35 m over the pavement along their whole length, or on the level part of the front, or none
rep(W,'if(b5-a5<2.1){a5=','''if(b5-a5<2.1){let p0=-1,pb=0,pe=0;for(let q=0;q<=c+.01;q+=.6){const y5=at57(arguments[9],d+u*q+p*.6,M+m*q+y*.6),ok=y5==null||y5-arguments[10]<.13&&y5-arguments[10]>-1.15;if(ok){if(p0<0)p0=q;if(q-p0>pe-pb){pb=p0;pe=q}}else p0=-1}if(pe-pb>2.6){a5=pb+.1;b5=Math.min(pe-.1,a5+F)}}
if(b5-a5<2.1){a5=''')
rep(W,'let C=i??(a.canopy?.5:.72);return t.push({x0:d+u*A+p*v','''let C=i??(a.canopy?.5:.72);{const M8=arguments[8]??s,cap=M8-g.h-.1;let dy=Math.max(g.dy,Math.min(2.5,cap));if(arguments[9]){let top=-1e9;for(let q=0;q<=F+.01;q+=.5){const y5=at57(arguments[9],d+u*(A+q)+p*.3,M+m*(A+q)+y*.3);if(y5!=null)top=Math.max(top,y5-arguments[10])}if(top>-1e8&&dy-top<2.35)dy=Math.min(Math.max(dy,cap),top+2.4);if(top>-1e8&&dy-top<2.2)return{fl:c,box:g,doorU:w+l.L*C}}g.dy=dy}return t.push({x0:d+u*A+p*v''')
# warehouses and trade units carry a trade's name, a different one on each, local to the city
before(W,'function seat57(ring,',r'''
const TRP58={london:['Bermondsey','Old Kent','Lea Valley','Docklands','Vauxhall','Rotherhithe','Camden Lock','Hackney','Poplar','Nine Elms','Wapping','Lambeth','Mile End','Borough'],bristol:['Avonside','Temple','St Philips','Feeder Road','Bedminster','Cumberland','Totterdown','Malago','Gorge','Barton Hill','Severnside','Brunel','Easton','West Country'],liverpool:['Mersey','Stanley Dock','Waterloo','Brunswick','Toxteth','Everton Valley','Kirkdale','Liver','Wapping','Vauxhall Road','Dingle','Northern','Regent Road','Birkenhead'],manchester:['Ancoats','Ardwick','Cornbrook','Irwell','Strangeways','Cheetham','Ordsall','Pomona','Bee','Medlock','Salford','Piccadilly','Red Bank','Trafford'],'':['Thames Valley','Kennet','Loddon','Forest','Oracle','Holy Brook','Chiltern','Berkshire','Royal','Tilehurst','Caversham','Suttons','Amner','Winnersh']},
 TRD58=['Freight','Timber','Motor Spares','Tile Company','Cash & Carry','Steel Stock','Catering Supplies','Flooring','Van Hire','Removals','Glassworks','Electrical Wholesale','Joinery','Tool Hire','Packaging','Print Works','Plumbing Supplies','Builders Merchants','Bodyshop','Tyre Depot','Coffee Roasters','Upholstery','Signs','Marine Stores','Cycles Warehouse','Ice Company'],
 trade58=(isle,h)=>{const p=TRP58[isle]||TRP58[''];return p[h%p.length]+' '+TRD58[Math.floor(h/p.length)%TRD58.length]};
''')
rep(W,'if(!n&&!d0&&F0&&Rt!==13&&Rt!==8&&(d0=','if(!n&&!d0&&F0&&Rt===8&&Mt>=5.4&&!k0)d0=Co(trade58(isle57(t.ix,t.iz),mix57(t.ix,t.iz,et)>>>3),!0);if(!n&&!d0&&F0&&Rt!==13&&Rt!==8&&(d0=')
# no window looks out into the hillside, however many floors the slope covers
rep(W,'!entry&&G57&&j<3&&over57(a,b)>lo-.04','!entry&&G57&&top57>lo-.12&&over57(a,b)>lo-.12')
rep(W,'const over57=(a,b)=>{','const top57=G57?Math.max(...G57):-99,over57=(a,b)=>{')
# where the pavement climbs under a hanging sign, its bracket or a basket until it is below head height, that one is left off
rep(W,'let ht=i.pack();ht.indices67',r'''if(!n){const P=i.p,X=i.x,low=[];for(let q=0,v5=P.length/3;q<v5;q++){const c=X[q*4+3]%32|0;if(c<14||c>17||c===16)continue;const y=o(P[q*3],P[q*3+2]);if(y>-1e3&&P[q*3+1]-y<2.08)low.push(q)}
if(low.length){const S={};for(const q of low)(S[Math.floor(X[q*4+2])]||=[]).push([P[q*3],P[q*3+2]]);for(let q=0,v5=P.length/3;q<v5;q++){const c=X[q*4+3]%32|0;if(c<14||c>17||c===16)continue;const L5=S[Math.floor(X[q*4+2])];if(L5&&L5.some(e=>Math.abs(e[0]-P[q*3])+Math.abs(e[1]-P[q*3+2])<3.4)){P[q*3]=L5[0][0];P[q*3+1]=-60;P[q*3+2]=L5[0][1]}}}}
let ht=i.pack();ht.indices67''')
