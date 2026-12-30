const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync(process.argv[2],'utf8'),ctx={Math,console,HD58:4,CH58:2,UP58:1,LF58:7,RF58:11,
 ax58:(x,y,z,v)=>{assert(Number.isFinite(v));return v},turn58:(q,k,v)=>q.push([k,v])};
vm.runInNewContext(s.slice(s.indexOf('const Citizens85='),s.indexOf('const People80='))+';this.C=Citizens85',ctx);
const C=ctx.C;
for(const hz of [30,60,120]){
 const ped=(id,x,z)=>({id,x,z,y:0,heading:0,mode:'walk',speedNow:1.45,t:10});
 const a=ped('p1',0,0),b=ped('p5',1.75,.45);b.heading=Math.PI;
 const v={x:-8,z:0,v:9,len:4,heading:0,y:0};
 const sys={list:[a,b],G:{traffic:{list:[]},tiles:{rayBlocked:()=>false}}};
 const tick=()=>C.tick(sys,.2,a);
 tick();assert(C.pace(b,1)<.8);assert(C.look(a)<0);
 const q=[];a.t+=.36;C.pose(q,a,{h:8},1/hz,10);assert(q[0][1]>.15);
 a.fight58=true;assert.equal(C.pace(a,1),1);assert.equal(C.look(a),0);a.fight58=false;
 b.x=.8;assert(C.crowd(a,1,0)>0);b.y=5;tick();assert.equal(C.crowd(a,1,0),0);
 sys.G.traffic.list=[v];tick();assert(C.stop(v,1/hz)<6);
 v.siren=true;assert.equal(C.stop(v,1/hz),Infinity);v.siren=false;
 a.mode='inCar';tick();assert.equal(C.stop(v,1/hz),Infinity);
 a.mode='cross';a.z=2;a.heading=-Math.PI/2;tick();assert(C.stop(v,1/hz)<6);
 sys.G.tiles.rayBlocked=()=>true;tick();assert.equal(C.stop(v,1/hz),Infinity);
 sys.G.tiles.rayBlocked=()=>false;tick();for(let i=0;i<hz;i++)C.stop(v,1/hz);
 assert.equal(C.stop(v,1/hz),Infinity);a.z=0;b.z=0;b.y=0;a.law=b.law={};
 const police={officers:[a,b],los:()=>true};
 assert(C.flank(police,a,10,0)[1]*C.flank(police,b,10,0)[1]<0);
 police.los=()=>false;assert.equal(C.flank(police,a,10,0)[1],0);
 for(const data of [{strain68:2},{life58:{at:true,p:[a,b],speaker80:b,t:4,beat80:2}}]){
   const pose=[];C.pose(pose,data,{h:7},1/hz,4);assert(pose.length>=2);
 }
}
console.log('PASS approach, greeting, combat priority, escape, traffic, bridge, occlusion, siren, release, flank, pose at 30/60/120 Hz')
