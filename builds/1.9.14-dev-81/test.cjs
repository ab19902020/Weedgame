const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.argv[2],'utf8');
const manifest=JSON.parse(fs.readFileSync(process.argv[3]));
const land=new Set(manifest.tiles);
function section(a,b){let i=source.indexOf(a),j=source.indexOf(b,i+1);assert(i>=0&&j>i,a);return source.slice(i,j)}
const ctx={console,Math,Sn:(x,a,b)=>Math.max(a,Math.min(x,b)),N0:{skate_radical:{top:7.7,deck:.112}},AP:(a,b)=>a-b,Tg:9.81,Nte:()=>0,badge28(){},Vt:class{},Is:class{}};
vm.runInNewContext(section('const Survival81=','class WaterRace79 {')+';this.game={Bay80,People80,Roads80,CountyTour80,Survival81,Ride81,Boots81,Pad81,Grounds81};',ctx);
const {Boots81:K,Grounds81:A,Roads80:R,CountyTour80:W,Ride81:ride}=ctx.game;
assert.equal(R.rounds.length,12);assert.equal(W.calendar().length,12);
for(const hz of [30,60,120]){
 const k={pushT:0,v:0};
 for(let i=0;i<hz*3;i++)ride.push(k,true,true,7,1,1/hz);
 assert(k.v>7&&k.v<=8.6);
 for(let i=0;i<hz;i++)ride.push(k,false,false,7,0,1/hz);
 assert.equal(k.kick81,0);
}
const b={x:0,y:0,z:0,heading:0},p={x:1,z:0,y:0,infected:true};
const presses=new Set,axes=[0,-1,0,0],events=[];
const g={brothers:{me:b,actor:[{}],cam:{},b:[b]},aim:{padH:1,padV:1},input:{look:{dx:0,dy:0},pressed:presses,consume:q=>presses.delete(q)},hud:{menu:{}},tiles:{bodyClear:()=>true},peds:{hurt:(...v)=>events.push(v)},outbreak:{active:true}};
const C=g.combat={G:g,s:[{mag:{gun:0}}],meleePool:()=>[{...p,infected:false,x:.7},p],weapon:()=>({key:'gun'}),clipMove(i,n,target){this.s[i].move={name:n,target,t:0,at:.4,dur:.9}}};
const poll=section('poll(t){let e=this.G,s=e.input,i=e.hud,n=i.menu','garagePad(t,e,s,i,n){');
Object.assign(ctx,{document:{querySelector:()=>null,getElementById:()=>null},performance,pad89:{share(){}},ipt:x=>x,npt:x=>x});
vm.runInNewContext('var '+section('sh=0,ih=1,CM=2,Lu=3,','RWt={')+'unused=0;this.driver={'+poll+'}',ctx);
let buttons=[];
const d=Object.assign(ctx.driver,{G:g,previous:[],showCursor(){},panel(){},pad:()=>({axes,buttons})});
function read(...keys){presses.clear();buttons=Array.from({length:18},(_,i)=>({pressed:keys.includes(i),value:+keys.includes(i)}));d.poll(.016)}
function tap(...keys){read();read(...keys)}
for(const sprint of [true,false]){
 g.stickSprint=sprint;
 for(const [key,q] of [[11,'boot81'],[2,'jump'],[7,'hit'],[sprint?0:10,'crouch'],[3,'use']]){tap(key);assert(presses.has(q),q)}
 tap(sprint?10:0);assert(g.input.padRun);
 g.aimAssist=true;tap(6,11);assert(presses.has('nextTarget')&&!presses.has('boot81'));
}
tap(11);K.play(C,0,false,false);assert.equal(C.s[0].move.name,'frontKick');
C.s[0].move.t=.43;K.play(C,0,false,false);K.play(C,0,false,false);assert.equal(events.length,1);assert(p.floor81>0);
C.s[0].move=null;K.play(C,0,true,false);assert(C.s[0].move.stamp);
C.s[0].move.t=.34;K.play(C,0,false,false);assert.equal(events[1][4].zone,'head');
C.s[0].move=null;p.z=5;assert(!K.play(C,0,true,false));
g.boards={riding:true};tap(0,1,2,7);assert(g.input.padRun&&g.input.padCoil81&&!d.padFire&&presses.has('jump')&&presses.has('hit')&&presses.has('crouch'));
g.boards.riding=false;let boosts=0;g.boat={driving:true};g.waterRace79={triggerBoost(){boosts++}};tap(7,0);assert.equal(boosts,1);assert.equal(g.input.padY,-1);assert(!presses.has('hit'));
g.boat.driving=false;b.vehicle=1;tap(1,7);assert(presses.has('nitro')&&!presses.has('hit'));
b.vehicle=null;b.swimming=true;tap(1,2);assert(g.input.padDive&&g.input.padUp);
for(const mode of ['garden','stadium','flight','drone','fishing']){
 let n=0;const test=()=>n++;g[mode]={active:true,pad:test};g[mode+'Hud']={padInput:test};read(11,7);assert(n===1&&!presses.size);g[mode].active=false
}
const P={landmarks:[]},T={};for(const city of manifest.cities)A.load(city.key,P,T);
assert.equal(P.landmarks.length,8);assert(T.extraFootprints.every(f=>f.pts.every(Number.isFinite)));
for(const q of A.sites)assert(land.has(Math.floor(q[2]/256)+'_'+Math.floor(q[3]/256)),q[1]);
const wreck={G:g,fires:[]};A.impact(wreck,0,30,0,{x:0,z:0},2.6,3);assert.equal(wreck.fires.length,4);
for(const f of wreck.fires){assert(Number.isFinite(f.x));f.t=2;A.burn.call(wreck,f);assert(f.flare81)}
for(const f of wreck.fires){f.incident81.put=true;A.burn.call(wreck,f);assert.equal(f.heat,0)}
const geo={Math,cbCol56:()=>[1,1,1],CB56:{},pitch56(k,y){k.turf=y},hoard58(){}};
vm.runInNewContext(section('class CityGeo56','// (dev-68) The cities')+section('function aisle58','LM56.stand=')+section('function bowl56','LM56.dockstadium=')+';this.Geo=CityGeo56',geo);
Object.assign(ctx,{bowl56:geo.bowl56});
for(const v of P.landmarks){
 const k=new geo.Geo;A.build(k,{oid:v.oid,r:v.ring.map(([x,z])=>[x-A.sites[v.oid][2],z-A.sites[v.oid][3]])});
 assert(k.p.length>10000&&k.p.every(Number.isFinite)&&k.nn.every(Number.isFinite));
}
console.log('PASS calendars, skating, controller, combat, venues and fire response');
