// Native bindings. The solo run uses the release controller for waves and combat.
// Browser-specific cosmetic, achievement, haptic and DOM hooks are intentionally isolated.
const SA=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const noop8=()=>{},token28=()=>null,chime28=noop8,Survival81={hit:noop8}
const saved59=noop8,kcal59=noop8,kill74=noop8,break64=noop8
const keys8=swarmWeapons35.map(e=>e[1])
const fc=Object.fromEntries(keys8.map((key,i)=>[key,{mag:capacity8(i)}]))
let round8
function start8(){
 const me={x:0,y:0,z:0,hp:100}
 const r=round8=Object.assign(new CountySwarmRun,{
  time:0,seq:0,kills:0,immune:1.5,armour:50,swarm35:true,rush28:0,
  sfx:k=>{if(k==='blast')boom8()},flashHit:noop8,popFeed:notice,active:true,
  G:{brothers:{me,active:0},people:{constructor:{randomLook:()=>({})}},peds:{list:[]},
   tiles:{ground:height,bodyClear:clear8},world:{setHour:h=>r.hour=h,force:k=>r.weather=k},
   hud:{toast:notice,banner:notice,nav:{set:noop8}},
   combat:{key:()=>keys8[r.weapon],select:k=>{if(k==="grenade")refill8(7,3);else r.weapon=keys8.indexOf(k)},s:[{mag:{}}]}}
 })
 r.weapon=0
 r.G.combat.s[0].mag=new Proxy({}, {set(_,key,value){refill8(keys8.indexOf(key),value);return true}})
 r.bus27=new Swarm35(r)
 r.bus27.drawHud=noop8
}
function hit8(slot,yaw,amount,zone,kind){
 const z=round8.G.peds.list[slot]
 if(z&&!z.dead)round8.hit(z,yaw-Math.PI/2,amount,{zone:zone?'head':'torso',how:kind?'melee':'shot'},kind?'melee':'shot')
}
function tick8(dt,x,y,z,hp,weapon,fps,explode,fx,fz){
 const frag=explode?{x:fx,z:fz}:null
 const r=round8,g=r.G,s=r.bus27,p=g.brothers.me
 r.time+=dt;r.immune=Math.max(0,r.immune-dt);r.weapon=weapon;g._fps=fps
 Object.assign(p,{x,y,z,hp})
 const list=g.peds.list
 if(frag)for(const u of list){
  const d=Math.hypot(u.x-frag.x,u.z-frag.z)
  if(d<7)r.hit(u,Math.atan2(u.z-frag.z,u.x-frag.x),Math.round(180*(1-d/7)),{how:'grenade'})
 }
 const grid=r._zg73=new Map()
 for(const u of list)if(!u.dead){
  const k=Math.floor(u.x*.5)*65536+Math.floor(u.z*.5)
  if(!grid.has(k))grid.set(k,[])
  grid.get(k).push(u)
 }
 for(const u of list)if(!u.dead)r.step(u,dt,p,SA(p,u))
 g.peds.list=list.filter(u=>!u.dead&&(u.boss35||SA(p,u)<100))
 if(p.hp>0)r.advance(dt,p,g.peds.list.length)
 const enemies=g.peds.list
 for(let j=0;j<enemies.length;j++){
  const u=enemies[j]
  const skin=u.boss35?5:u.bloater35?3:u.sprinter29?4:[0,1,2,6,7,8,9,10][u.ward68%8]??9
  const clip=u.stun>0?6:u.swipe>0?(u.boss35?8:4+(j%2)):!u.speed?0:u.boss35?9:u.speed>4?3:u.speed>2.6?2:1
  if(u.clip8!==clip){u.clip8=clip;u.clock8=0}
  u.clock8+=dt*(clip===1?Math.max(.5,u.speed/1.68):1)
  pose8(j,skin,clip,u.clock8)
  foe8(j,u.x,u.z,u.heading+Math.PI/2,u.hp,u.type,u.boss35?1:u.bloater35?2:u.caller29?3:u.sprinter29?4:0,u.phase)
 }
 state8(s.wave,s.waveKills,s.waveTarget,s.score,s.combo,s.bestCombo,s.headshots,s.bosses)
 vitals8(p.hp,r.armour,r.kills,s.gap,s.overdrive,r.weapon,r.hour,swarmWeather35.indexOf(r.weather))
 if(s.crate)loot8(s.crate.x,s.crate.z,0)
 for(const d of s.drops)loot8(d.x,d.z,1+['med','armour','overdrive','shock','reload'].indexOf(d.kind))
}
