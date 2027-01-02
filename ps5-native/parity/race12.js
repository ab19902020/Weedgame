// Races on dev-87 rules. The steering, lines, tiers, drafting and payouts are the shipped functions.
let R=null
const SEEN=(x,z)=>typeof loaded12!=='function'||loaded12(x,z)
const venues=[]
globalThis.bake12=raw=>{
 const V=el(raw);hmt(V);V.medals=Iqt(V)
 return V
}
globalThis.load12=buf=>{
 const u=new Uint32Array(buf,4,1)[0],bytes=new Uint8Array(buf,8,u)
 let txt='';for(let i=0;i<u;i+=4096)txt+=String.fromCharCode(...bytes.subarray(i,Math.min(u,i+4096)))
 let at=8+u
 for(const V of JSON.parse(txt)){
  for(const k of ['X','Y','Z','HW','S','VMAX','VC','RL']){V[k]=new Float32Array(buf,at,V.n);at+=4*V.n}
  venues.push(V)
 }
 if(at!==buf.byteLength)throw Error('race data')
 return venues.length
}
const placeCar=(v,x,z,h,y)=>{
 const ph=engine.ph(v)
 Object.assign(v,{x,z,heading:h,sp:0,v:0,y:SEEN(x,z)?terrain(x,z,y):y})
 ph.vx=ph.vz=ph.w=0;ph.steer=0;ph.gear=1
}
const prog=p=>imt(p.line||R.V,p)
const field=()=>R?R.field:null
function nitro12(p){
 if(!p||p.boostT>0||(p.nitro||0)<.15||R.state!=='racing')return
 p.boostT=.6+p.nitro*3.6;p.nitro=0
}
// Where the player's car goes on the grid: x, z and native yaw.
globalThis.grid12=(k,solo)=>{
 const g=venues[k].grid[solo?4:5]||venues[k].grid[0]
 return [g[0],g[1],g[2]+Math.PI/2,venues[k].Y[g[3]]]
}
globalThis.start12=(k,model,solo)=>{
 const V=venues[k];R=null
 const pick=aK(specs[model],null,5,specs.filter(zN))
 const tiers=RN.map((t,i)=>({t,k:-i+Math.random()*2.2})).sort((a,b)=>b.k-a.k).map(b=>b.t)
 const names=[...kqt].sort(()=>Math.random()-.5),racers=[]
 const slots=solo?[4]:[0,1,2,3,5,4],mine=solo?0:4
 slots.forEach((slot,b)=>{
  const y=V.grid[slot]||V.grid[0]
  if(b===mine){racers.push({v:null,player:true,name:'You',i:y[3],lap:0,cp:0,done:null});return}
  const c=pick.pop(),E=racers.filter(r=>!r.player).length,T=tiers[E%tiers.length],k=(Math.random()-.5)*.02
  const v={model:c.model,def:Os[c.model],tune:c.tune,driven:true,racer:true,dmg:[0,0,0,0]}
  placeCar(v,y[0],y[1],y[2],V.Y[y[3]])
  racers.push({v,player:false,name:names[b],tier:T.tier,i:y[3],lap:0,cp:0,done:null,line:null,
   grip:T.grip+k,skill:T.skill+k,brakeG:T.brakeG,nitroMin:T.nitroMin,aggr:T.aggr,slip:T.slip,
   formP:Math.random()*6.28,formW:2*Math.PI/(40+Math.random()*30),pace:1,lat:0,latT:0})
 })
 R={V,racers,me:racers.find(p=>p.player),state:'countdown',t:-4,wrongT:0,splits:[],lapStart:0,place:racers.length,solo:!!solo,field:[],prize:0,far:0}
 return racers.map(p=>p.name).join('|')
}
globalThis.stop12=()=>{R=null}
globalThis.locked12=()=>!!R&&R.state==='countdown'
function lap12(t,e,s){
 if(e.done!=null)return
 if(t.loop){
  if(e.i>t.n*.4&&e.i<t.n*.6)e.half=true
  if(e.half&&s>t.n*.8&&e.i<t.n*.2){e.lap++;e.half=false;if(e.lap>=t.laps)e.done=R.t}
 }else if(e.i>=(t.fin62??t.n-2))e.done=R.t
}
function tow12(p,t){
 const m=p.v,A=Math.cos(m.heading),g=Math.sin(m.heading),x=Math.abs(m.sp||0);let b=0,y=null
 if(x>18)for(const M of R.field){
  if(M===m)continue
  const v=M.x-m.x,E=M.z-m.z;if(v*v+E*E>676)continue
  const T=Dht(v*A+E*g,-v*g+E*A);if(T>b){b=T;y=M}
 }
 m.draft=(m.draft||0)+(b-(m.draft||0))*-Math.expm1(-3.078*t)
 m.draftFrom=b>0?y:m.draft>.05?m.draftFrom:null
 const w=p.towCh=m.draft>.35?Math.min(1,(p.towCh||0)+t*.6):Math.max(0,(p.towCh||0)-t*.35)
 if(m.draft>.35)p.towFrom=m.draftFrom
 else if(p.towFrom&&m.draft<.15){
  const M=p.towFrom,v=M.x-m.x,E=M.z-m.z,T=zht(v*A+E*g,-v*g+E*A,w)
  p.towFrom=null;if(T>0){m.sling=T;m.slingT=Fj;p.towCh=0}
 }
 if(m.slingT>0)m.slingT=Math.max(0,m.slingT-t);else m.sling=0
 p.nitro=Math.min(1,(p.nitro??.35)+t*((p.player?.018:.025)+m.draft*.12))
 if(p.boostT>0){p.boostT-=t;m.boost=Math.min(1,(m.boost||0)+t*4)}else m.boost=Math.max(0,(m.boost||0)-t*3)
}
function drive12(v,t,input){
 engine.lastX=v.x;engine.lastZ=v.z;engine.lastHeading=v.heading;engine.impact=0
 engine.drive(v,t,input)
}
function along12(V,p,t){
 const A=p.v,T=$A(A.model),S=p.i,sp=far67(V,p,A,T,t);let C=(p.frac||0)+sp*t,L=1
 for(let I=0;I<60;I++){
  const q=wn(V,p.i+1);if(q===p.i){C=0;break}
  L=Math.hypot(V.X[q]-V.X[p.i],V.Z[q]-V.Z[p.i])||1;if(C<L)break
  C-=L;p.i=q
 }
 p.frac=C
 const B=wn(V,p.i+1),D=Math.min(1,C/L),F=Math.atan2(V.Z[B]-V.Z[p.i],V.X[B]-V.X[p.i]),N=engine.ph(A)
 A.x=V.X[p.i]+(V.X[B]-V.X[p.i])*D;A.z=V.Z[p.i]+(V.Z[B]-V.Z[p.i])*D
 {const y=V.Y[p.i]+(V.Y[B]-V.Y[p.i])*D+.05;A.y=SEEN(A.x,A.z)?terrain(A.x,A.z,y):y}A.heading=F;A.sp=sp;A.v=Math.abs(sp);A.pitch=A.roll=0
 N.vx=Math.cos(F)*sp;N.vz=Math.sin(F)*sp;N.w=0
 lap12(V,p,S)
}
// Any unfinished rival is timed from how far it had come, as the game does at the flag.
function finish12(){
 const V=R.V
 for(const u of R.racers)if(u.done==null)u.done=R.t/la(imt(V,u)/(V.laps*V.total),.05,.999)
 const order=[...R.racers].sort((a,b)=>a.done-b.done),place=order.indexOf(R.me)+1,m=V.medals
 R.ranked=order;R.place=place;R.state='finished'
 if(R.solo){
  const d=R.me.done;R.medal=d<=m.gold?3:d<=m.silver?2:d<=m.bronze?1:0
  R.prize=[0,400,800,1500][R.medal]
 }else R.prize=place===1?V.prize:place===2?Math.round(V.prize*.4):place===3?Math.round(V.prize*.2):0
}
globalThis.reset12=()=>{
 if(!R||R.state!=='racing')return null
 const e=R.V,s=R.me,back=(s.off||0)>(e.HW[s.i]||4)+40&&s.lastCpI!=null
 const n=back?s.lastCpI:wn(e,s.i-2),a=wn(e,n+1),h=Math.atan2(e.Z[a]-e.Z[n],e.X[a]-e.X[n])
 s.i=n;R.px=e.X[n];R.pz=e.Z[n];R.back=6
 return [e.X[n],e.Z[n],h+Math.PI/2,e.Y[n]]
}
// Called once a frame after the player's own car has moved.
globalThis.tick12=(dt,boost)=>{
 if(!R||!car)return null
 const s=R,V=s.V,me=s.me;me.v=car
 if(R.back){const ph=engine.ph(car);ph.vx=Math.cos(car.heading)*R.back;ph.vz=Math.sin(car.heading)*R.back;R.back=0}
 dt=$w(dt,.05);s.field=s.racers.map(p=>p.v)
 if(dt>0&&s.state!=='finished')step12(s,V,me,dt,boost)
 else if(dt>0)for(const p of s.racers)if(!p.player&&SEEN(p.v.x,p.v.z))drive12(p.v,dt,{throttle:0,brake:.6,steer:0,handbrake:false,assists:1})
 const c=V.checkpoints[Math.min(me.cp,V.checkpoints.length-1)]
 const states={countdown:0,racing:1,finished:2}
 const out=[states[s.state],s.state==='finished'?me.done:s.t,s.place,s.racers.length,me.lap,V.laps,
  V.X[c],V.Z[c],me.cp,V.checkpoints.length,me.nitro??.35,me.boostT>0?1:0,s.wrongT>1.2?1:0,s.prize,s.medal||0,
  la(imt(V,me)/(V.laps*V.total),0,1),car.draft||0]
 for(const p of s.racers)if(!p.player){
  const v=p.v,j=(s.ranked||s.racers).indexOf(p)
  out.push(specs.indexOf(v.model),v.x,v.y+(v.ph?.jump30?.body||0),v.z,v.heading+Math.PI/2,v.pitch||0,v.roll||0,...(v.dmg||[0,0,0,0]),j,prog(p)-prog(me))
 }
 return out
}
function step12(s,V,me,t,boost){
 s.t+=t
 if(s.state==='countdown'){
  const ph=engine.ph(car);ph.vx=ph.vz=ph.w=0
  if(s.t>=0){s.state='racing';s.t=0;s.px=car.x;s.pz=car.z}
  return
 }
 for(const p of s.racers)tow12(p,t)
 if(boost)nitro12(me)
 const l=s.ranked||s.racers,c=prog(me)
 for(const p of s.racers){
  if(p.player)continue
  const A=p.v,m=V
  if(s.t>4&&!(p.boostT>0)&&p.nitro>p.nitroMin&&p.done==null&&Math.abs(A.sp||0)>15&&m.VMAX[wn(m,p.i+20)]>Math.abs(A.sp)*1.18&&m.VMAX[wn(m,p.i+10)]>Math.abs(A.sp)*1.12&&p.brkF<.08&&Math.abs(p.steerF||0)<.38&&(A.ph?.surf??1)>.68&&[4,8,14,20].every(k=>m.VMAX[wn(m,p.i+k)]>Math.abs(A.sp)+3))nitro12(p)
  if(p.done!=null&&!V.loop){
   const away=Math.hypot(A.x-car.x,A.z-car.z)>240||!SEEN(A.x,A.z)
   // Home far ahead of you: parked at the side, first come furthest on, with the middle left free (home62).
   if(away&&!p.park){
    p.park=true;const k=s.parked=(s.parked??-1)+1,i=Math.max(2,V.n-2-2*k),h=Math.atan2(V.Z[i+1]-V.Z[i],V.X[i+1]-V.X[i]),l=(k%2?-1:1)*Math.max(2.9,V.HW[i]-1.2)
    placeCar(A,V.X[i]-Math.sin(h)*l,V.Z[i]+Math.cos(h)*l,h,V.Y[i])
   }
   if(!away)drive12(A,t,p.park?{throttle:0,brake:1,steer:0,handbrake:true,assists:1}:{throttle:0,brake:.6,steer:0,handbrake:false,assists:1})
   continue
  }
  const g=prog(p),x=g-c,b=l.indexOf(p),y=b>0?l[b-1]:null,w=1+.015*Math.sin(s.t*p.formW+p.formP)
  A.aiPow=_ht(p.skill,x);A.aiGrip=Cht(p.skill,x)
  p.pace=p.skill*Math.min(1.08,Sht(x)*(y&&!y.player?Fht(prog(y)-g):1))*w*(p.done!=null?.6:1)
  // Android simulates rivals within 500 m. Here the map is streamed, so the same far rule starts at 240 m or the edge of the map.
  if(Math.hypot(A.x-car.x,A.z-car.z)>240||!SEEN(A.x,A.z)){along12(m,p,t);continue}
  const k=p.i,v=amt(m,p,A,engine.ph(A),s.field,t,game.tiles,null)
  drive12(A,t,v);engine.events.length=0;lap12(m,p,k)
  p.offT=p.off>(m.HW[p.i]||4)+18||p.unstuck>3?(p.offT||0)+t:0
  if(p.offT>3){
   const T=wn(m,p.i-4),q=wn(m,T+1)
   placeCar(A,m.X[T],m.Z[T],Math.atan2(m.Z[q]-m.Z[T],m.X[q]-m.X[T]),m.Y[T]);p.offT=0;p.unstuck=0;p.i=T;s.far++
  }
 }
 const d=car
 if(me.done==null){
  const q=d3(V,me.i,d.x,d.z,60),A=s.px??d.x,g=s.pz??d.z
  me.i=q.i;me.off=q.d;s.px=d.x;s.pz=d.z
  if(Rht(V,me,A,g,d.x,d.z)){
   me.lastCpI=V.checkpoints[me.cp];me.cp++
   if(me.cp>=V.checkpoints.length){
    me.cp=0;me.lap++;s.splits.push(s.t-s.lapStart);s.lapStart=s.t
    if(me.lap>=V.laps){me.done=s.t;finish12();return}
   }
  }
  const x=wn(V,me.i-1),b=wn(V,me.i+1),h=Math.atan2(V.Z[b]-V.Z[x],V.X[b]-V.X[x])
  s.wrongT=Math.abs(d.sp||0)>4&&Math.abs(KA(d.heading-h))>2.1?s.wrongT+t:0
 }
 for(const p of s.racers){
  if(p._fl!==p.lap){p._fl=p.lap;p.far=false}
  if(V.loop&&p.i>V.n*.3&&p.i<V.n*.6)p.far=true
  p._p=prog(p)
 }
 s.ranked=[...s.racers].sort((p,m)=>p.done!=null||m.done!=null?(p.done??1e9)-(m.done??1e9):m._p-p._p)
 s.place=s.ranked.indexOf(me)+1
}
// The shipped driver at the player's wheel. Used only by tests.
globalThis.auto12=past=>{
 if(!R||R.state!=='racing'||!car)return null
 const b=R.bot||(R.bot={skill:1.05,grip:1.09,brakeG:.87,aggr:.7,pace:1,lat:0,latT:0});b.i=R.me.i;b.cp=R.me.cp
 const a=amt(R.V,b,car,engine.ph(car),past?R.racers.filter(p=>!p.player&&p.done==null).map(p=>p.v):R.field,1/60,game.tiles,null)
 return [a.brake>.05?-a.brake:a.throttle,a.steer,+a.handbrake]
}
