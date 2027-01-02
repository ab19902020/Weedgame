const assert=require('node:assert/strict'),vm=require('node:vm')
let ramp=false,traffic=[],hits=0,other
const world={road10:()=>true,height:(x,z)=>ramp?Math.max(0,Math.min(4,(-z-55)*.2)):0,lane11:()=>traffic,move11:(id,x,z,h)=>{other=[id,x,z,h];hits++}}
vm.runInNewContext(require('../drive.cjs'),world)
function test(hz){
 let a=[0,0,0],air=0,pitch=0,land=false,impact=0,damage=0,peak=0
 for(let i=0;i<hz*6;i++){
  a=world.drive10(7,...a.slice(0,3),Math.fround(1/hz),1,0,0,12,0,0,!i)
  assert(a.every(Number.isFinite))
  if(a[14])air++
  else if(air)land=true
  pitch=Math.max(pitch,a[12]);impact=Math.max(impact,a[8]);damage=Math.max(damage,a[18]);peak=Math.max(peak,a[11])
 }
 console.log({hz,air,pitch,land,impact,damage,peak,other})
 return {air,pitch,land,impact,damage,peak}
}
ramp=true
for(let hz of [30,60]){
 let r=test(hz);assert(r.air>2&&r.land&&r.pitch>.1&&r.peak>4)
}
ramp=false;traffic=[[5,0,-85,Math.PI/2,3,8]]
const r=test(60)
assert(hits>0&&other[0]===5&&r.impact>15&&r.damage>0)
traffic=[[6,6,-85,Math.PI/2,3,8]];hits=0
assert(test(60).impact===0&&hits===0)
console.log('Passed ramp, landing, head-on impact, deformation and adjacent lane')
