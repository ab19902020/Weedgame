const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.argv[2],'utf8');
const ctx={Math,console,compass28:()=>'',team59:()=>true,at:class{
 constructor(){this.rotation={set:(x,y,z)=>Object.assign(this.rotation,{x,y,z})};this.position={set:(x,y,z)=>Object.assign(this.position,{x,y,z})}}
 removeFromParent(){this.parent.delete(this)}
}};
vm.runInNewContext(src.slice(src.indexOf('class Incidents87'),src.indexOf('class Open59 extends'))+';this.D=Incidents87',ctx);
function fixture(seed){
 const p={x:0,y:0,z:0,hp:100,heading:0},scene=new Set(),events=[],blasts=[];
 const g={brothers:{me:p},traffic:{list:[]},camInfo:{visible:()=>true},tiles:{ground:()=>0,bodyClear:()=>true},hud:{banner:msg=>events.push(msg)},
 fleet58:{fr:{get:()=>({m:{},g:{far:{}}})}},scene:{add(o){o.parent=scene;scene.add(o)}},peds:{list:[]},carDyn:{makeLoose(){}},fireFx:{explosion(...args){blasts.push(args)}}};
 const r={active:true,open59:true,time:0,popFeed:t=>events.push(t),sfx(){},pn88:{on:true,c:[],L:{man:true},spin(c){c.skid=true;c.lost88=1}}};
 const b={r,g,began:true,fiT:3,crT:60,spawnCrate(){this.crate={}}},d=new ctx.D(b,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
 return {p,g,r,b,d,scene,events,blasts};
}
const car=(id,x)=>({id,x,y:0,z:0,kind:'traffic',heading:0,v:12,def:{wheels:4,mass:1400}});
for(const hz of [30,60,120]){
 const {p,g,r,b,d,scene,events,blasts}=fixture(17);
 r.net63={on:()=>true};d.tick(1);assert.equal(d.clock,0);delete r.net63;
 g.traffic.list=[car(1,42),car(2,29),{...car(3,39),owner:true}];
 for(let i=0;i<35*hz;i++){r.time+=1/hz;d.tick(1/hz)}
 assert(g.traffic.list[0].skid&&g.traffic.list[1].skid&&!g.traffic.list[2].skid);
 d.sound({x:10,y:0,z:2},'TEST',2,40);
 const z={id:'z2',x:15,y:0,z:2};assert(d.hear(z,12));assert(!d.hear(z,2));assert(!d.hear({...z,boss35:true},10));
 for(let i=0;i<120*hz;i++){r.time+=1/hz;d.tick(1/hz);assert(scene.size<=1)}
 assert.equal(blasts.length,1);assert.equal(scene.size,0);assert(Math.hypot(blasts[0][0],blasts[0][2])>65);
 assert(d.air(p));d.clear();assert(!scene.size&&!d.noise&&!d.chain);
}
for(let seed=1;seed<=40;seed++){
 const {d,r,p,blasts,scene,events,b}=fixture(seed);
 for(let i=0;i<27000;i++){
   r.time+=.1;d.tick(.1);assert(d.target(18,12)<=18);assert(d.delay(12)>.65);
   if(i%600===0)b.crate=null;
 }
 assert(r.active&&d.level===4&&blasts.length>=3&&blasts.length<=6);
 assert(events.some(s=>s.includes('40 MINUTES')));assert(d.boost>0);
 p.hp=8;d.tick(.1);assert.equal(d.boost,0);assert(d.quiet>0);d.clear();assert(!scene.size);
}
{
 const {d,g,p,r,scene}=fixture(3);
 g.tiles.ground=()=>null;assert(!d.air(p));assert.equal(scene.size,0);
 r.open59=false;d.tick(90);assert.equal(d.clock,0);
 r.open59=true;r.over=true;d.tick(90);assert.equal(d.clock,0);
}
console.log('PASS 40 simulated 45-minute runs, alarms, collision chain, owner exclusions, airframe cleanup, failed terrain and online isolation');
