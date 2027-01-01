const fs=require('fs'),assert=require('assert/strict'),vm=require('vm')
const app=fs.readFileSync(process.argv[2]+'/app.js','utf8')
const src=require('./swarm.cjs')(app)
let grenades=0,state,life,blasts=0,refills=0,seed=87
const ctx=vm.createContext({compass28:()=>'N',height:()=>0,clear8:()=>true,capacity8:()=>15,boom8(){blasts++},
 state8(...a){state=a},vitals8(...a){life=a},refill8(i,n){if(i===7)grenades=n;refills++},notice(){},pose8(i,k,a,t){assert.ok(k>=0&&k<11&&a>=0&&a<12&&t>=0)},foe8(){},loot8(){},random:()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)})
vm.runInContext('Math.random=random;'+src+';start8()',ctx)
const run=vm.runInContext('round8',ctx),s=run.bus27,p=run.G.brothers.me
function tick(dt=.05){ctx.tick8(dt,p.x,0,p.z,p.hp,0,60)}
tick()
assert.deepEqual(state.slice(0,4),[1,0,15,0])
for(let i=0;i<100;i++)tick()
assert.ok(run.G.peds.list.length>0)
ctx.hit8(0,0,500,1,0)
assert.equal(s.headshots,1)
assert.equal(s.score,150)
run.damagePlayer(12)
assert.equal(run.armour,42)
for(let w=1;w<=8;w++){
 let tries=0
 while(!s.gap){
  assert.ok(++tries<1000)
  if(!run.G.peds.list.length)run.spawn(p,false)
  ctx.hit8(0,0,9999,0,0)
  tick()
 }
 assert.equal(s.wave,w)
 assert.equal(s.bosses,Math.floor(w/3))
 assert.equal(s.gap,6.5)
 while(s.gap)tick()
 assert.ok(s.crate)
 const pos=s.crate
 p.x=pos.x;p.z=pos.z;tick()
 assert.equal(s.crate,null)
 if(w<7)assert.equal(life[5],w);if(w===7)assert.equal(grenades,3)
}
assert.ok(blasts>0&&refills>0)
console.log('Passed 8 waves, armour, headshot, crates, reloads, bosses and bloater blasts',state)
