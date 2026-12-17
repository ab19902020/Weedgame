const assert=require("assert/strict"),src=require('fs').readFileSync('updated.mjs','utf8')
eval(src.slice(src.indexOf("function low45"),src.indexOf("function flight44")))
for(const dt of [1/30,1/60,1/120]) for(const steer of [0,1,-1])for(const m of [850,1650,3200]){
 let p={vx:0,vz:0,w:0,rpm:900,steer:0},car={x:0,z:0,heading:0,player:true,def:{},ph:p},spec={m,wb:2.7,redline:6800},input={handbrake:true,throttle:1,brake:0,steer};
 assert.equal(low45(car),.23)
 for(let k=0;k<6/dt;k++)assert(spin45(car,p,spec,dt,input))
 assert(p.slip>.9&&p.rpm>5000)
 if(!steer)assert.equal(Math.hypot(car.x,car.z),0)
 else assert(car.heading*steer>2*Math.PI&&Math.hypot(car.x,car.z)<9)
 assert(!spin45(car,p,spec,dt,{...input,handbrake:false}))
 for(const sp of [8,12,25,45,70]){car.sp=sp;assert.equal(low45(car),1)}
 p.jump30={air:true};assert(!spin45(car,p,spec,dt,input))
}
const C7=()=>1,M3=()=>false,XL=()=>false
let stop=[],shot=0
const a=eval('({'+src.slice(src.indexOf('engineStart(t,e){'),src.indexOf('cutStart(t=.025){')).replace(/}$/,'},')+src.slice(src.indexOf('cutStart(t=.025){'),src.indexOf('play(t,e,s,i,n=.4){',src.indexOf('cutStart(t=.025){')))+'})')
Object.assign(a,{on:true,loadEngine:async()=>{},ctx:{currentTime:5},packShot(){shot++;return{volume:{gain:{cancelScheduledValues(){},setTargetAtTime(){}}},source:{stop(t){stop.push(t)}},len:1.7}}})
a.engineStart({def:{},model:"saloon"});assert.equal(shot,1);assert(stop[0]<=5.36);a.cutStart(.012);assert(stop[1]<5.08)
a.engineStart({def:{},model:"saloon",sp:4});assert.equal(shot,1)
assert(!src.includes("speechSynthesis"));assert(!src.includes("GCNative.stadium"))
console.log('PASS stationary spin, circular motion both ways, release, air, speed mix, ignition, no native TTS')
