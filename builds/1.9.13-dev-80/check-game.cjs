const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.argv[2],'utf8');
const manifest=JSON.parse(fs.readFileSync(process.argv[3]));
const land=new Set(manifest.tiles);
function section(a,b){let i=source.indexOf(a),j=source.indexOf(b,i+1);assert(i>=0&&j>i,a);return source.slice(i,j)}
const ctx={console,Math,Sn:(x,a,b)=>Math.max(a,Math.min(x,b)),N0:{skate_radical:{top:7.7,deck:.112}},AP:(a,b)=>a-b,
 Tg:9.81,Nte:()=>0,badge28(){},Vt:class{},Is:class{}};
vm.runInNewContext(section('const Roads80=','class WaterRace79 {')+';this.game={Bay80,People80,Roads80,CountyTour80};'+
 'this.Board=class{'+section('clip(t,e={}){let s=this.G.brothers.actor','startPaddle(){let')+'};',ctx);
const {Bay80:B,People80:N,Roads80:R,CountyTour80:W}=ctx.game;
for(const ids of R.rounds)assert(ids.some(id=>source.includes('"'+id+'"')||source.includes("'"+id+"'")||['woodley','island_tour'].includes(id)));
for(const event of W.calendar().filter(c=>c.points80)){
 const pts=event.points80;
 for(let i=0;i<pts.length;i++){
  const a=pts[i],b=pts[(i+1)%pts.length];
  for(let f=0;f<=1;f+=.02){
    const x=Math.floor((a.x+(b.x-a.x)*f)/256),z=Math.floor((a.z+(b.z-a.z)*f)/256);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)assert(!land.has((x+dx)+'_'+(z+dz)),event.name);
  }
 }
}
const road=R.blank();
for(let i=0;i<12;i++){
 road.pending={season:true,bet:i===0,model:'porsche911',reward:'rival',id:i};
 R.settle(road,[0,1,2,3,4,5],false);
}
assert.equal(road.cups,1);assert.equal(R.table(road)[0].pts,300);assert.equal(road.fleet.length,2);
road.pending={season:false,bet:true,model:'rival'};R.settle(road,[1,2,3,4,5,0],true);
assert.equal(road.results.length,12);assert.equal(road.fleet.length,1);
for(const layout of Object.values(B.layouts)){
 const lines=B.lines({world:(a,b)=>[a,b]},layout);
 for(const l of lines)assert(l.len>3&&Number.isFinite(l.ux+l.uz));
 for(let x=-28;x<28;x+=.2)for(let z=-10;z<10;z+=.4)assert(B.height(layout,x,z)>=0);
}
const got=new Set();
for(const hz of [30,60,120])for(const run of [true,false])for(const side of [-1,0,1])for(const buttons of [['hit'],['crouch'],['hit','crouch']]){
 const b=new ctx.Board();
 b.cur={type:'skate_radical'};b.score=0;b.G={time:1,tiles:{ground:()=>0},brothers:{vel:{x:2.5,z:0},me:{x:0,y:0,z:0,heading:0},cam:{yaw:Math.PI},actor:[{t:0}],followCam(){}}};
 b.startSkate();
 for(let i=0;i<1.45*hz;i++){
  b.G.time+=1/hz;const taps=new Set(i===0?['jump']:i===2?buttons:[]);
  b.skate(1/hz,{axis:()=>({x:i===2?side:0,y:0}),held:new Set(run?['run']:[]),consume:k=>taps.delete(k)});
  if(b.k.trick)got.add(b.k.trick.kind);
  assert(Number.isFinite(b.cur.roll+b.cur.pitch+b.cur.h+b.k.y));
 }
 assert(!b.k.air&&b.score>0&&Math.abs(b.cur.roll)<.001);
}
assert.equal(got.size,11);
const a={},b={},s={p:[a,b],t:1,at:.2,say:0,talk:true};
const L={say(){},face(){},r:()=>3};
N.chat(L,s,.016);assert.equal(s.speaker80,b);s.say=0;N.chat(L,s,.016);assert.equal(s.speaker80,a);
console.log('PASS actual skate methods, 11 tricks at 30/60/120 Hz, 3 parks, road title, standalone forfeit, 4 island course clearances, speakers');
const moves=[];
const body={getObjectByName:n=>({rotateX:f=>moves.push([n,f]),rotateY:f=>moves.push([n,f]),rotateZ:f=>moves.push([n,f])})};
const actor={id:'brother0'},model={body},g={boards:{mode:'skate',k:{air:true,lift80:.8,trick:{roll:1,yaw:2}}},brothers:{active:0}};
assert(B.rig(g,model,actor));assert(!B.rig(g,model,{id:'npc'}));
assert(moves.length>12&&moves.every(([n,v])=>Number.isFinite(v)));
const arrays=['LF58','RF58','UP58','HD58','CH58'];let calls=0;
Object.assign(ctx,{hash58:()=>5,turn58:(q,idx,axis)=>{calls++;assert(axis.every(Number.isFinite))},ax58:(...a)=>a});
arrays.forEach(n=>ctx[n]=[]);
for(const hz of [30,60,120]){
 const p={id:'ped',x:0,z:0,phase:0,speedNow:0},dt=1/hz,state={h:12,v:1.4};
 for(let i=0;i<2*hz;i++){
  const v=N.pace(p,1.4,dt),x=p.x;p.x+=v*dt;N.step(p,x,0,dt,v);
  const hip=[0,0,0];N.gait([],hip,p,state,dt,Math.sin(p.phase),true,false);
  assert(hip.every(Number.isFinite)&&Math.abs(hip[1])<.004);
 }
 const phase=p.phase;N.step(p,p.x,0,dt,1.4);assert.equal(p.phase,phase);
 p.yield80=5;p.t=1;assert(N.pace(p,1.4,dt)<1.39);
}
assert(calls>1200);
console.log('PASS rider bone calls, NPC movement, stationary step lock, yielding and finite upper-body offsets');
