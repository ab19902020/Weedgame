const assert=require('node:assert/strict'),fs=require('fs'),code=fs.readFileSync('updated.mjs','utf8')
eval(code.slice(code.indexOf('function flight44('),code.indexOf('function flight30(')))
function sim(fps,road,speed=24){
 const v={x:-12,z:0,y:0,heading:0,roll:0,pitch:0},p={vx:speed,vz:0},dt=1/fps
 let frames=0,highest=0,jumps=0,minBody=0
 for(let k=0;k<fps*3;k++){
  v.x+=dt*p.vx;let before=p.jump30?.air
  const y=road(v.x)
  flight44(v,p,{m:1500},{y,pitch:0},p.vx,dt,false,{})
  assert(Number.isFinite(v.y+v.pitch+v.roll)&&v.y>=y-.0001)
  highest=Math.max(highest,v.y-y)
  minBody=Math.min(minBody,p.jump30.body)
  if(p.jump30.air){frames++;if(!before)jumps++}
 }
 assert(!p.jump30.air);return {fps,time:frames/fps,highest,jumps,minBody}
}
for(const fps of [20,30,60,90,120]){
 const r=sim(fps,x=>Math.min(1.5,Math.max(0,x*.25)))
 console.log(r);assert.equal(r.jumps,1);assert(Math.abs(r.time-1.25)<.09);assert(r.minBody<-.03&&r.minBody>-.16)
 assert.equal(sim(fps,x=>0).jumps,0)
 assert.equal(sim(fps,x=>.04*Math.sin(x*1.6)).jumps,0)
 assert.equal(sim(fps,x=>x>0?-2:0).jumps,1)
 assert.equal(sim(fps,x=>Math.min(1,Math.max(0,x*.18)),4).jumps,0)
 for(const [L,H,W] of [[4.6,1.5,2],[5.2,2,2.1],[6,2.6,2.2],[12,3.4,2.5]]){
  let v={def:{L,H,W},y:0},c={}
  for(const speed of [0,30,60]){
   for(const aspect of [.45,.56,1,1.78,2.2]){c.aspect44=aspect;const {height,distance,pitch}=chase44(v,c,1/fps,speed,false)
   for(const y of [0,H]){
    const z=distance-L/2*Math.cos(pitch)-(y-height)*Math.sin(pitch)
    assert(W/(2*z*Math.tan(27*Math.PI/180)*aspect)<.9); const screen=.5-((y-height)*Math.cos(pitch)-L/2*Math.sin(pitch))/(2*z*Math.tan(27*Math.PI/180))
    assert(screen>.05&&screen<.93,JSON.stringify({screen,L,H}))}
   }
  }
 }
}
const rig={x:0,z:0,y:0,pitch:0,heading:0},state={vx:25,vz:0}
for(let k=0;k<90;k++){
 rig.x+=25/60;let y=k<20?0:k<30?(k-20)*.1:1
 flight44(rig,state,{m:1400},{y,pitch:0},25,1/60,false,{})
 if(k===34){assert(state.jump30.air);rig.x+=250}
 if(k===35){assert(!state.jump30.air);assert.equal(rig.y,1)}
}
console.log("PASS reset, flat road, bumps, ledge, ramp and rear framing")
