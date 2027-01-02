// node race12.cjs game/www races.bin [first [step]]  Full races on flat ground at 60 Hz with the shipped AI at the player's wheel.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const w={road10:()=>true,height:()=>0,loaded12:()=>true,console}
const code=require('../drive.cjs')
vm.runInNewContext(code,w)
const b=fs.readFileSync(process.argv[3]);assert.equal(w.load12(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),22)
vm.runInNewContext('Math.random=(s=>()=>((s=Math.imul(s^s>>>15,2246822519)+1013904223|0)>>>8)/16777216)(87)',w)
const venues=JSON.parse(fs.readFileSync(process.argv[2]+'/world/races.json')).venues
function race(k,{solo=false,pilot=true,model=7,limit=1500}={}){
 let a=w.grid12(k,solo),o,t=0,moved=0,peak=0,places=new Set,reset=true,hits=0
 w.stop12();a=w.drive10(model,...a,1/60,0,0,0,12,0,1,true)
 const names=w.start12(k,model,solo).split('|');assert.equal(names.length,solo?1:6);assert.equal(new Set(names).size,names.length)
 const sx=a[0],sz=a[1]
 for(;t<limit;t+=1/60){
  const c=pilot&&w.auto12()||[0,0,0]
  a=w.drive10(model,a[0],a[1],a[2],1/60,c[0],c[1],c[2],12,0,1,false)
  assert(a.every(Number.isFinite));if(a[8]>1)hits++
  o=w.tick12(1/60,pilot&&a[3]>20&&o[10]>.9&&Math.abs(c[1])<.15);assert(o.every(Number.isFinite),'state')
  if(o[0]===0){assert(Math.hypot(a[0]-sx,a[1]-sz)<.5,'held on the grid')}
  places.add(o[2]);peak=Math.max(peak,a[3])
  if(o[0]===2)break
 }
 return {o,t,places:[...places],mph:Math.round(peak*2.237),names,hits}
}
const first=+(process.argv[4]||0),step=+(process.argv[5]||1)
for(let k=first;k<22;k+=step){
 const r=race(k);assert.equal(r.o[0],2,venues[k].name+' did not finish '+r.o.slice(0,12))
 const V=venues[k],want=r.o[2]===1?V.prize:r.o[2]===2?Math.round(V.prize*.4):r.o[2]===3?Math.round(V.prize*.2):0
 assert.equal(r.o[13],want);console.log(k,V.name,'time',r.o[1].toFixed(1),'place',r.o[2],'prize',r.o[13],'top mph',r.mph,'contacts',r.hits)
}
if(!first){
 const idle=race(5,{pilot:false,limit:60});assert.equal(idle.o[2],6);assert.equal(idle.o[0],1)
 const solo=race(0,{solo:true});assert.equal(solo.o[0],2);assert.equal(solo.o[3],1);console.log('Solo medal',solo.o[14],'prize',solo.o[13],'time',solo.o[1].toFixed(1))
 console.log('Passed idle last place and solo time trial')
}
