const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync(process.argv[2],'utf8');
const ctx={Math,console,bJ:()=>false};
function slice(a,b){let start=s.indexOf(a),end=s.indexOf(b,start);assert.ok(start>=0&&end>start,a);return s.slice(start,end)}
vm.runInNewContext(slice('const Response83=','// Sweep distinct road sectors')+'\n'+slice('var yJ=[["Reading police station"',';te();var Q9=')+';this.R=Response83;this.W=fG;this.count=h$t;',ctx);
const {R,W}=ctx;
assert.deepEqual([...ctx.count],[0,1,2,4,7,14]);
function scenario(){
 let id=0;const list=[],byId=new Map(),police={units:[],officers:[]};
 const G={traffic:{list,byId},police,tiles:{insideBuilding:()=>false,landcover:()=>1,vehicleGround:()=>0,rayBlocked:()=>false},brothers:{speedNow:0}};
 const w=Object.assign(Object.create(W.prototype),{G,last:{},level:5,units:[],foot:[],phase:'active',spawnT:0,evade:0,seen:true});
 w.spawnCar=()=>{const u={x:0,z:0,y:0,heading:0,id:++id,def:{W:2,L:4},v:0};list.push(u);byId.set(id,u);return u};
 return w
}
for(const hz of [30,60,120]){
 const w=scenario(),t={x:100,z:0,y:0,sp:22,vx:22,vz:0,car:{}};
 for(let i=0;i<12*hz;i++)w.bringIn(1/hz,t,t);
 assert.equal(w.units.length,14);R.pulse(w,t);
 assert.equal(new Set(w.units.map(x=>x.law.lead83)).size,4);
 const u=w.units[0];w.G.traffic.list=[u];
 w.takeWheel=a=>a.law.mode='drive';
 for(let i=0;i<1.4*hz;i++)R.recover(w,u,1/hz,100,t);
 assert.equal(u.law.mode,'drive');
 for(let i=0;i<2*hz;i++)R.recover(w,u,1/hz,100,t);
 assert.ok(u.law.revT>0);
 w.G.traffic.list.push({...u,z:0,x:-5});assert.equal(R.rearClear(w,u),false);
 w.G.traffic.list=[u];w.G.tiles.insideBuilding=()=>true;assert.equal(R.rearClear(w,u),false);
 w.G.tiles.insideBuilding=()=>false;
 R.target(w,t);w.seen=false;w.unseen=1;
 const last=R.target(w,{...t,x:900,z:700});assert.equal(last.x,122);assert.equal(last.z,0);
 w.phase='search';w.searchT=20;const peak=w.searchR();w.searchT=90;assert.ok(w.searchR()<peak);
 for(let i=0;i<22*hz;i++)R.evade(w,1/hz,true,false);
 assert.ok(w.evade>21);w.spotted(t);assert.equal(w.evade,0);
 w.G.tiles.rayBlocked=()=>true;assert.equal(w.seesPlayer({x:4,z:0,y:0},null),false);
 w.G.tiles.rayBlocked=()=>false;assert.equal(w.seesPlayer({x:4,z:0,y:0},null),true);
 w.hid='in a garage';for(let i=0;i<23*hz;i++)R.evade(w,1/hz,false,false);assert.ok(w.evade>21);
 const q={x:13,z:0,y:0,heading:0,def:{W:2,L:4},parked:true};w.G.traffic.list=[u,q];u.law.revT=0;u.siren=true;
 const pass=ctx.pass62(w,u,u.law,t,10,.1);assert.ok(pass&&Math.abs(pass.z)>1);
 w.G.traffic.list.push({...q,z:3},{...q,z:-3});assert.equal(ctx.pass62(w,u,u.law,t,10,.25),null)
}
console.log('PASS dispatch, intercept roles, stopped queue, reverse space, pass and both sides blocked, LOS, escape and hiding at 30/60/120 Hz');
