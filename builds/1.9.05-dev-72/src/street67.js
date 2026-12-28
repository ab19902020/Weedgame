// (1.8.98) Street races: the roads stay open. No walls, no hoardings, no marshals; traffic, people and the police are all still there.
// A pot of money if you want one, and at night a car meet at the start line.
const ST67=[
 {id:'st-london-westend',name:'London: West End Loop',loop:true,laps:2,prize:7000,wp:[[-6470,-9307],[-6833,-9988],[-5432,-10161],[-5758,-9158]]},
 {id:'st-london-embankment',name:'London: Embankment Run',loop:false,prize:6500,wp:[[-4827,-6853],[-4234,-8639],[-2796,-9940],[-449,-9620]]},
 {id:'st-london-docklands',name:'London: Docklands Dash',loop:false,prize:5000,wp:[[2538,-8515],[2488,-9350],[4276,-9976]]},
 {id:'st-manchester-northern',name:'Manchester: Northern Quarter Loop',loop:true,laps:2,prize:6000,wp:[[-1014,-15959],[-560,-15713],[-733,-16335],[-1129,-15991]]},
 {id:'st-manchester-eastlands',name:'Manchester: Eastlands Loop',loop:true,laps:2,prize:6000,wp:[[1020,-15334],[938,-15225],[-373,-15910]]},
 {id:'st-manchester-mancunian',name:'Manchester: Mancunian Way Blast',loop:false,prize:6000,wp:[[-5366,-13272],[-3584,-14453],[-641,-14920],[1184,-14403]]},
 {id:'st-liverpool-dockroad',name:'Liverpool: Dock Road Run',loop:false,prize:5500,wp:[[-12146,-13710],[-12291,-12016],[-11642,-9988],[-11123,-9307]]},
 {id:'st-liverpool-georgian',name:'Liverpool: Georgian Quarter Loop',loop:true,laps:2,prize:5500,wp:[[-10195,-9478],[-10818,-9304.5],[-10405,-10540],[-9885,-10201]]},
 {id:'st-bristol-harbour',name:'Bristol: Harbourside Loop',loop:true,laps:2,prize:5500,wp:[[-12967,-5148],[-13281,-5574],[-14048,-4998]]},
 {id:'st-bristol-bedminster',name:'Bristol: Bedminster Bridge Loop',loop:true,laps:3,prize:4500,wp:[[-12669,-3901],[-12259,-4058],[-12648,-4314]]},
 {id:'st-bristol-portway',name:'Bristol: Portway to Temple Way',loop:false,prize:6000,wp:[[-15166,-7004],[-14614,-5584],[-13118,-4851],[-11461,-5353]]},
 {id:'st-reading-idr',name:'Reading: IDR Midnight Loop',loop:true,laps:2,prize:4500,wp:[[-7327,-2985],[-7173,-2714],[-7641,-1859]]},
 {id:'st-reading-a33',name:'Reading: A33 Blast',loop:false,prize:4500,wp:[[-7770,-1920],[-8022,782],[-8433,4432]]},
 {id:'st-wokingham-road',name:'Reading: Wokingham Road Run',loop:false,prize:4500,wp:[[-5846,-2185],[-3344,-648],[-903,398]]},
 {id:'st-bracknell',name:'Bracknell: Roundabout Loop',loop:true,laps:2,prize:4500,wp:[[7206,2834],[7235,2514],[8147,2012]]}];
const POT67=[0,500,2000,10000];
// the race is on and the roads are open: parked cars that stand in the way are put away, and nobody steps off the pavement in front of you
function open67(R){
 const g=R.G,s=R.race,V=s.V,net=P.net63?.play?.kind('race').on(),o=g9();
 if(net){R.clearStreets();return}   // friends each see their own traffic, so with friends the roads are empty (still no walls)
 if(!R.cleared)R.cleared={hidden:[],peds:[]};
 const n=s.racers.length;R.open67=true;g.peds.noCross=true;g.traffic.raceCap=n+(night67(g)?11:15);sweep67(R);
 const me=g.brothers.me,each=Math.min(o.stake,He(me))<o.stake?0:o.stake;
 if(each){me.cash=He(me)-each;s.pot67={each,all:each*n};g.save?.now?.()}
 if(o.police!=='off'&&Math.random()<(each>=2000?.9:.7))s.heat67={at:22+Math.random()*50,lv:each>=10000?2:1};
 // night: some of them have lights under the car
 if(night67(g))for(const r of s.racers)if(!r.player&&!r.v.custom&&Math.random()<.75)r.v.custom=cpt({paint:r.v.paint,neon:1+Math.floor(Math.random()*15)},r.v.paint);
 if(o.stake&&!each)g.hud.toast?.('Not enough cash for a £'+o.stake.toLocaleString('en-GB')+' stake: you race for the prize only',4);
}
const night67=g=>{const h=g.world.hours();return h>=19.5||h<5};
function sweep67(R){
 const c=R.cleared,s=R.race,g=R.G;if(!c||!s)return;const V=s.V,L=V._li||=nk(V);
 for(const f of g.traffic.list)if(f.parked&&!f.player&&!f.owner&&!f.free&&!f.hidden&&!f.racer&&!f.meet67&&!f.persistent&&Xw(V,L,f.x,f.z,.6)){f.hidden=true;f.raceHidden=true;c.hidden.push(f)}
}
// drivers hear them coming and pull in to the side; a car that was hit and blocks a racer is shoved to the kerb
function way67(R,dt){
 if(!R.open67)return;const s=R.race,V=s.V,g=R.G;if(s.state!=='racing')return;
 for(const p of s.racers){const v=p.v;if(p.done!=null||p.dnf)continue;const c=Math.cos(v.heading),q=Math.sin(v.heading),sp=Math.abs(v.sp||0);
  for(const f of g.traffic.list){if(f.parked||f.racer||f.player||f.hidden||f.siren||f.kind==='police'||f===v)continue;const x=f.x-v.x,z=f.z-v.z,d2=x*x+z*z;if(d2>6400)continue;const a=x*c+z*q,b=-x*q+z*c;
   if(!f.crashed&&sp>8&&a>4&&a<28+sp*1.5&&Math.abs(b)<9&&f.route){const same=Math.cos(f.heading-v.heading)>.3;f.yieldTo=Math.max(f.yieldTo||0,1.3);f.latT=Math.max(f.latT||0,.95);f.way67=1.4;if(same&&f.v>6)f.slow=Math.min(f.slow||1,.72);else if(!same)f.slow=Math.min(f.slow||1,.5)}
   const soon=sp>6&&a>6&&a<60&&Math.abs(b)<2.6; // waiting at a light in the middle of the road: pulls over before they get there
   if((soon||d2<150&&sp<2.6)&&s.t>3&&Math.abs(f.v||f.sp||0)<1.5){f.jam67=soon?Math.max(1.2,f.jam67||0):(f.jam67||0)+dt;if(f.jam67>1.1){
    let i=p.i,m=1e9;for(let k=-3;k<8;k++){const j=wn(V,p.i+k),D=(V.X[j]-f.x)**2+(V.Z[j]-f.z)**2;if(D<m){m=D;i=j}}
    const j=wn(V,i+1),h=Math.atan2(V.Z[j]-V.Z[i],V.X[j]-V.X[i]),nx=-Math.sin(h),nz=Math.cos(h),l=(f.x-V.X[i])*nx+(f.z-V.Z[i])*nz,e=l>=0?1:-1,w=((e>0&&V.RX?V.RX[i]:V.HW[i])||4)+(f.def?.W||1.8)/2-.2;
    if(Math.abs(l)<w){f._offLane=true;f.x+=nx*e*2.8*dt;f.z+=nz*e*2.8*dt;const F=g.carDyn.ph?.(f);if(F&&g.carDyn.loose?.has(f)){F.vx=nx*e*2.2;F.vz=nz*e*2.2}}}}
   else if(f.jam67)f.jam67=Math.max(0,f.jam67-dt*.3)}}
 for(const f of g.traffic.list)if(f.way67>0&&(f.way67-=dt)<=0){f.way67=0;f.slow=null;if(!f.passing&&!f.busInd)f.latT=0}
}
// a rival that cannot get on is put back on the road past whatever is in the way
function past67(R,m,p){
 const kn=p.knot67;p.knot67=false;if(!R.open67&&!kn)return wn(m,p.i-4);
 for(let k=3;k<18;k+=2){if(p.i+k>m.n-2)break;const j=wn(m,p.i+k);if(!R.G.traffic.list.some(f=>f!==p.v&&!f.hidden&&(f.x-m.X[j])**2+(f.z-m.Z[j])**2<36))return j}
 return wn(m,p.i-4)}
// rivals that have knotted themselves together: no progress for a few seconds = back on the road past the knot
const mxKind67=(R,V)=>V.kind67??=R.G.motocross?.list.find(q=>q.V===V)?.T?.kind||'enduro';
function knot67(R,dt){
 const s=R.race,V=s.V;if(s.state!=='racing'||s.t<5||V.f1)return;const cam=R.G.camera?.position,me=s.me.v;
 // motocross: the tyre walls run all the way round. Over the bank and behind them there is no way back, so after a few seconds my bike is put on the track again (the scrambles have no walls: only when it stands still)
 if(V.mx&&s.me.done==null){const p=s.me,out=(p.off||0)>(V.HW[p.i]||4)+.9&&(Math.abs(me.sp||0)<3||mxKind67(R,V)!=='enduro');p.out67=out?(p.out67||0)+dt:0;if(p.out67>3.5){p.out67=0;R.resetCar()}}
 for(const p of s.racers){if(p.player||p.done!=null||p.dnf)continue;const a=(p.lap||0)*V.n+p.i,k=p.pg67||(p.pg67={a,t:0});if(a-k.a>=3||a<k.a-V.n/2){k.a=a;k.t=0;continue}
  k.t+=dt;const far=Math.hypot(p.v.x-me.x,p.v.z-me.z)>60||(cam&&R.G.camInfo?.visible?.(p.v.x,(p.v.y||0)+1,p.v.z,3)===false);
  if(k.t>(far?4:8.5)){k.t=0;k.a=a;p.knot67=true;p.offT=9;p.unstuck=9}}
}
function heat67(R){
 const s=R.race,h=s.heat67,g=R.G;if(!h||h.out||s.state!=='racing'||s.t<h.at||s.me.done!=null)return;h.out=true;
 if(!g.wanted.level)g.wanted.reportIn(s.me.v.x,s.me.v.z,h.lv,'street racing on '+(g.roadName?.(s.me.v.x,s.me.v.z)||'the main road'),1.5);
}
// winner takes the pot, second gets the stake back
function pot67(s,place,c){const p=s.pot67;if(!p)return c;s.potWon67=place===1?p.all:place===2?p.each:0;return c+s.potWon67}
const sub67=V=>(V.loop?V.laps+' laps of '+(V.total/1609.34).toFixed(1)+' miles':(V.total/1609.34).toFixed(1)+' miles')+' · open roads, no barriers · prize £'+V.prize.toLocaleString('en-GB');
function toast67(R,V){const p=R.race.pot67;return V.name+' · '+sub67(V)+(p?' · £'+p.all.toLocaleString('en-GB')+' in the pot':'')}
const stakes67=()=>{const k=g9().stake;return `<h4>Your stake in street races</h4><div class="phSeg">${POT67.map(v=>`<button class="${v===k?'on':''}" data-act="raceOpt" data-arg="stake:${v}">${v?'£'+v.toLocaleString('en-GB'):'None'}</button>`).join('')}</div>`};
const segs67=(o,k,t)=>`<h4>${t}</h4><div class="phSeg">${[['on','Yes'],['off','No']].map(([v,n])=>`<button class="${o[k]===v?'on':''}" data-act="raceOpt" data-arg="${k}:${v}">${n}</button>`).join('')}</div>`;

// ---- people and cars that stand about at night: car meets at the street race starts, doormen and queues at the clubs ----
class Night67{
 constructor(G){this.G=G;this.on=new Map();this.t=0;this.n=0}
 ped(x,z,h,clip,look,o={}){
  const g=this.G,y=g.tiles.ground(x,z,(g.brothers.me.y||0)+3);if(y==null)return null;
  const p={id:'n67-'+(++this.n),x,y,z,heading:h,look,speed:0,speedNow:0,mode:'scene',sceneT:1e6,scenePose:'idle',idle58:clip,sceneX:x+Math.cos(h)*4,sceneZ:z+Math.sin(h)*4,t:0,phase:this.n%6,alpha:1,visible:true,h:3,s:1,sideSign:1,lane:0,hp:100,night67:true,...o};
  g.peds.list.push(p);return p}
 free(x,z,r=.5){const Q=this.G.peds;for(const [a,b] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]])if(!Q.bodyOK(x+a,z+b)||Q.isRoad(x+a,z+b))return false;return true}
 // a club: two on the door, a line of people along the wall
 club(s){
  const g=this.G,h=Math.atan2(-s.ay[1],-s.ay[0]),out=[Math.cos(h),Math.sin(h)],al=[s.ax[0],s.ax[1]],d=s.door,P=[],at=(u,v)=>[d.x+al[0]*u+out[0]*v,d.z+al[1]*u+out[1]*v],suit={...rgLook47(s.id,'club'),female:false,skin:[0x724633,0xe2ac87][s.id%2],top:0x0d0e12,top2:0x0d0e12,legs:0x0d0e12,hair:0x161417,build:.62,h:1.04,cap:false,beanie:false,hood:false};
  for(const u of [-1.35,1.35]){const [x,z]=at(u,.9);if(this.free(x,z,.25))P.push(this.ped(x,z,h,u<0?'idle_fold':'idle_back',{...suit,skin:u<0?0x9a6040:suit.skin},{staff:true}))}
  const side=[1,-1].map(q=>{let n=0;for(let k=0;k<9;k++){const [x,z]=at(q*(2.5+k*.86),.95);if(!this.free(x,z,.3))break;n++}return [n,q]}).sort((a,b)=>b[0]-a[0])[0];
  const clips=['idle_text','idle_look','idle_fold','idle_call','idle_hips','idle','idle_drink','idle_text','idle_phone'];
  for(let k=0;k<Math.min(side[0],8);k++){const [x,z]=at(side[1]*(2.5+k*.86),.95+((k*7)%3-1)*.12),to=Math.atan2(-al[1]*side[1],-al[0]*side[1])+((k*5)%3-1)*.35;P.push(this.ped(x,z,to,clips[(k+s.id)%9],rgLook47(s.id*7+k*5,'club')))}
  return {peds:P.filter(Boolean),cars:[]}}
 // a car meet: cars half on the pavement along the start straight, bonnets to the road, and people round them
 meet(V){
  const g=this.G,peds=[],cars=[],n=V.n,w=i=>V.loop?(i%n+n)%n:Math.max(0,Math.min(n-2,i)),loaded=[...Object.keys(Os)].filter(k=>(Os[k].wheels??4)===4&&Os[k].pack&&Ba.loaded.has(k)&&zN(k)),pool=loaded.length?loaded:['porsche911'],clear=(x,z,h)=>{const c=Math.cos(h),q=Math.sin(h);for(const [a,b] of [[0,0],[2.3,.9],[2.3,-.9],[-2.3,.9],[-2.3,-.9],[0,1],[0,-1]]){const X=x+c*a-q*b,Z=z+q*a+c*b;if(!g.peds.bodyOK(X,Z)||g.peds.isRoad(X,Z))return false}return !cars.some(k=>Math.hypot(k.x-x,k.z-z)<(k.par||Math.abs(Math.sin(k.heading-h))<.3?3.1:5.4))};
  // all four wheels on the same ground: at a quay edge or a bank one car hung in the air
  const level=(x,z,h,top)=>{const c=Math.cos(h),q=Math.sin(h),y=g.tiles.ground(x,z,top);return y!=null&&[[2,.85],[2,-.85],[-2,.85],[-2,-.85]].every(([a,b])=>{const e=g.tiles.ground(x+c*a-q*b,z+q*a+c*b,top);return e!=null&&Math.abs(e-y)<.4})};
  for(let k=-16;k<=26&&cars.length<7;k+=1)for(const side of [1,-1]){
   if(cars.length>=7)break;const i=w(V.start+k),j=w(i+1),h=Math.atan2(V.Z[j]-V.Z[i],V.X[j]-V.X[i]),nx=-Math.sin(h)*side,nz=Math.cos(h)*side,hw=(side>0&&V.RX?V.RX[i]:V.HW[i])||4;let ok=null;
   for(const [turn,off] of [[Math.PI/2,3.2],[Math.PI/2,4.6],[Math.PI/2,6.4],[Math.PI/2,8.5],[0,1.7],[0,2.6]]){const x=V.X[i]+nx*(hw+off),z=V.Z[i]+nz*(hw+off),a=turn?Math.atan2(-nz,-nx):h;if(clear(x,z,a)&&level(x,z,a,(V.Y[i]||0)+2)){ok={x,z,a,par:!turn};break}}
   if(!ok)continue;const y=g.tiles.ground(ok.x,ok.z,(V.Y[i]||0)+2);if(y==null||Math.abs(y-V.Y[i])>1.4)continue;
   const paint=[0x101216,0xc21a1a,0x1a4fd0,0xf2f2ee,0xff7a00,0x5a1fb0,0x0c8f6a,0xe8c21a][(cars.length*3+V.n)%8],v=g.traffic.add({id:'meet67-'+(++this.n),kind:'parked',model:pool[(cars.length*5+V.n)%pool.length],paint,x:ok.x,y,z:ok.z,heading:ok.a,parked:true,persistent:true});
   v.meet67=true;v.par=ok.par;v.lights=true;v.custom=cpt({paint,neon:[1,3,2,5,8,9,10][cars.length%7],wheel:cars.length%6,tint:2},paint);cars.push(v)}
  const clips=['idle_text','idle_fold','dance_04','idle_call','idle_drink','clap','idle_look','idle_hips','idle_text','idle'];
  for(const [q,v] of cars.entries())for(let k=0;k<3&&peds.length<16;k++){
   const c=Math.cos(v.heading),s=Math.sin(v.heading),[a,b]=[[1.2,1.9],[-.6,-1.9],[2.9,.9]][k],x=v.x+c*a-s*b,z=v.z+s*a+c*b;if(!this.free(x,z,.3)||cars.some(o=>o!==v&&Math.hypot(o.x-x,o.z-z)<2.1))continue;
   const p=this.ped(x,z,Math.atan2(v.z-z,v.x-x)+(k-1)*.5,clips[(q*3+k)%clips.length],rgLook47(q*11+k*17+V.n,k?'street':'club'));p&&peds.push(p)}
  return {peds,cars}}
 clear(k){
  const o=this.on.get(k),g=this.G;if(!o)return;this.on.delete(k);
  for(const p of o.peds)if(p.mode==='scene'||p.gone){const i=g.peds.list.indexOf(p);i>=0&&g.peds.list.splice(i,1)}else{p.idle58=null}
  for(const v of o.cars)if(!v.player&&!v.taken67&&g.traffic.byId.has(v.id)&&g.brothers.me.vehicle!==v.id)g.traffic.remove(v)}
 busy(){const g=this.G;return !!(g.outbreak?.active||g.royale?.active||g.shipment?.active||g.heist?.active||g.fight28||g.karting?.session||g.prison?.inside)}
 update(dt){
  const g=this.G,me=g.brothers?.me;if(!me||(this.t-=dt)>0)return;this.t=.7;
  const ok=night67(g)&&!this.busy(),want=new Map();
  for(const o of this.on.values())for(const v of o.cars)if(v.player)v.taken67=true;
  if(ok&&!g._needGround){
   const h=g.world.hours();
   if((h>=20.5||h<4)&&me.inside==null&&g.world.cur.rain<.5)for(const s of g.interiors?.sites||[])if(s.club){const d=Math.hypot(s.door.x-me.x,s.door.z-me.z),k='c'+s.id;if(d<(this.on.has(k)?170:95))want.set(k,()=>this.club(s))}
   if(me.inside==null)for(const V of g.racing?.events||[])if(V.type==='street'){const d=Math.hypot(V.X[V.start]-me.x,V.Z[V.start]-me.z),k='m'+V.id;if(d<(this.on.has(k)?420:190))want.set(k,()=>this.meet(V))}
   if(me.inside!=null)for(const k of this.on.keys())want.set(k,null)}
  for(const k of [...this.on.keys()])want.has(k)||this.clear(k);
  // one a turn, once the ground under it is there
  for(const [k,f] of want)if(f&&!this.on.has(k)&&g.tiles.pending.size<3){const o=f();if(o.peds.length||o.cars.length||(this.miss=(this.miss||0)+1)>8){this.miss=0;this.on.set(k,o)}break}
 }
}
function deck67(V,t,v,s){let n=t,a=1e18;for(let r=-8;r<=s;r++){const l=wn(V,t+r),h=Math.abs((v.y||0)-V.Y[l]),c=(V.X[l]-v.x)**2+(V.Z[l]-v.z)**2+(h>1.6?900:0);if(c<a){a=c;n=l}}return {i:n,d:a>=900?Math.hypot(V.X[n]-v.x,V.Z[n]-v.z):Math.sqrt(a)}}
// a rival too far away to be seen still brakes for corners and has to pull away again (it used to take every corner flat out)
function far67(V,p,v,T,t){
 const g=T.mu*p.grip,at=i=>{const k=V.VMAX[i]*Math.sqrt(g)*p.pace;return Math.min(k*Math.sqrt(UM(T,k)),T.vmax*.97)},sp=Math.abs(v.sp||0),st=V.total/V.n||4;let b=at(p.i);
 for(let k=2;k<44;k+=2){const u=at(wn(V,p.i+k));if(u<b)b=Math.min(b,Math.sqrt(u*u+2*7.5*k*st))}
 const e=sp/Math.max(20,T.vmax);return b>sp?Math.min(b,sp+(6.2*(1-e*e)+.4)*t):Math.max(b,sp-10*t)}
