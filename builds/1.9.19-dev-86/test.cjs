const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const s=fs.readFileSync(process.argv[2],'utf8'),ctx={W58:60,Math,console,hold61:()=>false};
function part(a,b,i=0){const l=s.indexOf(a,i),r=s.indexOf(b,l+1);assert(l>=0&&r>l,a);return s.slice(l,r)}
const root=path.dirname(process.argv[2])+'/characters/crowd58';
const clips=JSON.parse(fs.readFileSync(root+'.json')),models=JSON.parse(fs.readFileSync(root+'m.json'));
const raw=fs.readFileSync(root+'.bin');
ctx.PAR58=clips.parents;
vm.runInNewContext(part('const Street86=','const Citizens85=')+part('const mixq61=','// the pose of a loose')+
';this.S=Street86;this.Peds=class {'+part('hurt(t,e,s,i=0,n={}){if(t.infected','sweep(event){sweep64')+'};this.Crowd=class {'+part('frame(c,t,Q,P8,add){','pose(e,s,dt,near)')+part('place(e,s){const Q8=this.Q','if(e.drive58){const w=qv58')+'}}',ctx);
const S=ctx.S,C=new ctx.Crowd(),w={level:0,foot:[],spotted(m){this.last=m},setLevel(l){this.level=l}};
const G=w.G={wanted:w,brothers:{me:{x:0,y:0,z:0}},time:5,tiles:{insideBuilding:()=>false,ground:()=>0},peds:{reattach(p){p.attached=true}}};
const sim=Object.assign(new ctx.Peds(),{G,rand:()=>.5,queueRemove(){},ground(){}});
Object.assign(C,{R:new Int16Array(raw.buffer,raw.byteOffset,raw.length/2),Q:new Float32Array(84),Q2:new Float32Array(84),P:[0,0,0],P2:[0,0,0],X:new Float32Array(63),clip:{}});
for(const [n,f,k,v,loop,fps] of clips.clips)C.clip[n]={n,f,k,v,loop,fps};
const styles=new Set(),outfits=new Set();
for(let i=0;i<500;i++){
 const state={R:k=>(i%100)/100,f:i%2};S.gait(state,{});assert(C.clip[state.walk]);styles.add(state.walk);
 const colors=[];S.dress(state,'9',(k,c)=>colors.push(c),-1,false);outfits.add(colors.join());
}
assert(styles.size>=6&&outfits.size===12);assert.equal(S.morph(23,true),62);
assert.equal(new Set(Array.from({length:5000},(_,i)=>S.morph(i,false))).size,125);
for(const hz of [30,60,120]){
 const p={x:1,y:0,z:0,beat:{},officer:true,mode:'walk',hp:100};
 sim.hurt(p,0,'down',22,{by:'player',how:'kick'});S.assault(G,p);S.assault(G,p);
 assert.equal(w.level,2);assert.equal(w.foot.length,1);assert.equal(p.mode,'chase');
 for(let i=0;i<hz*5&&p.impact;i++)sim.updateImpact(p,1/hz);
 assert(!p.impact);assert.equal(p.mode,'chase');assert(!p.reactT);assert.equal(p.reactPose,null);
 assert(S.release(w,p)&&p.attached);w.foot=[];w.level=0;
 const c={x:0,y:0,z:0,hp:100};sim.hurt(c,0,'down',23,{by:'player'});
 for(let i=0;i<hz;i++)sim.updateImpact(c,1/hz);
 const clock=c.react.t;sim.hurt(c,1,'jab',10,{by:'player'});assert.equal(c.react.t,clock);assert.equal(c.hp,67);
 for(let i=0;i<5*hz&&c.impact;i++)sim.updateImpact(c,1/hz);assert.equal(c.reactPose,'flee');
 for(const model of models){
   const st={p:{J:model.J.flat()},row:0};
   for(let i=0;i<3.1*hz;i+=3){
     const t=i/hz;
     C.frame(C.clip.walk,0,C.Q,C.P);
     S.collapse(C,st,{react:{type:'down',t,lie:2}});
     C.place({},st);
     if(t>.1)S.ground(C.X);
     assert(C.X.every(Number.isFinite));
     if(t>1.1&&t<2){assert(C.X[13]<.36);assert(C.X[1]<.32)}
     if(t>3.04)assert(C.X[13]>1.34);
   }
 }
}
console.log('PASS kick to pursuit, release, repeat hits, civilians,',models.length,'skeletons,',styles.size,'walks, 12 palettes and 125 face codes');
// Exercise the shipped foot pursuit decision and proximity arrest with a patrol officer.
vm.runInNewContext(part('const Citizens85=','const People80=')+
 ';this.Dispatch=class {'+part('officer(t,e,s,i,n){let a=this.G,r=t.law;', 'move(t,e,s,i,n){let a=this.G')+
 part('arrest(t,e,s){let i=this.G,n=this.hold;', 'canGiveUp(){let t=this.G')+'}',ctx);
G.hud={banner(){}};
Object.assign(w,{phase:'active',los:()=>true,armedNow:()=>false,busted(reason){this.result=reason},move(p,x,z,v,dt){let k=v*dt/Math.hypot(x,z);p.x+=x*k;p.z+=z*k}});
Object.setPrototypeOf(w,ctx.Dispatch.prototype);
for(const [reaction,how] of [['down','kick'],['jab','punch']]){
 const p={x:4,z:0,y:0,officer:true,beat:{},mode:'walk',hp:100,reactPose:'flee',reactT:2};
 sim.hurt(p,0,reaction,25,{by:'player',how});S.assault(G,p);
 w.result=null;w.stillT=0;
 for(let i=0;i<500&&!w.result;i++){
   if(p.impact)sim.updateImpact(p,1/60);
   w.officer(p,1/60,{sp:0},G.brothers.me,null);w.arrest(1/60,G.brothers.me,null);
 }
 assert.equal(w.result,'Arrested');assert(p.x<1.4);assert.notEqual(p.reactPose,'flee');w.foot=[];w.level=0;
}
console.log('PASS assault, recovery, approach and arrest in both cases')
