const assert=require('node:assert/strict'),vm=require('node:vm')
const world={road10:()=>true}
vm.runInNewContext(require('../drive.cjs'),world)
function run(id,hz,seconds,gas,steer=0,hand=0,surface=12,prev=null){
 let a=prev||[0,0,0]
 for(let i=0;i<Math.round(seconds*hz);i++){
  a=world.drive10(id,a[0],a[1],a[2],Math.fround(1/hz),gas,steer,hand,surface,0,0,!prev&&!i)
  assert(a.every(Number.isFinite))
 }
 return a
}
for(let m=0;m<10;m++){
 assert(world.drive10(m,0,0,0,0,0,0,0,12,0,0,1).every(Number.isFinite))
 const a=run(m,60,6,1),b=run(m,30,6,1)
 assert(a[3]>14&&a[4]>1&&Math.abs(a[3]-b[3])<.1)
 const rev=run(m,60,8,-1,0,0,12,a)
 assert(rev[3]<0&&rev[4]===-1)
 const grass=run(m,60,6,1,0,0,3)
 assert(grass[10]<a[10]&&grass[3]<a[3])
 const donut=run(m,60,2,1,1,1)
 assert(donut[2]>1&&donut[7]>.5)
 const l=run(m,60,2,1,-.5),r=run(m,60,2,1,.5)
 assert(l[0]<0&&r[0]>0&&Math.abs(l[0]+r[0])<.01)
 console.log('Model',m,'6s mph',Math.round(a[3]*2.23694),'gear',a[4],'rpm',Math.round(a[5]),'grass mph',Math.round(grass[3]*2.23694))
}
world.road10=(x,z)=>z>=-10
const hit=run(0,60,4,1)
assert(hit[1]>=-10&&hit[1]<-9.9&&hit[3]<.2)
console.log('Passed 10 models, 30/60 Hz, reverse, grass, donut, steering symmetry and blocked road')
