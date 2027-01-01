const assert=require('node:assert/strict'),fs=require('node:fs')
const crowd=new Function(fs.readFileSync(__dirname+'/crowd.js','utf8')+';return crowd87')()
const attribute=(x,y=0,z=0,w=0)=>({count:x.length,getX:i=>x[i],getY:()=>y,getZ:()=>z,getW:()=>w,itemSize:4})
const D=new Float32Array(256*72*4)
const at=(row,col,...args)=>D.set(args,4*(row*72+col))
for(const row of [0,1]){
 at(row,42,10*row,2,3,row*Math.PI/2)
 at(row,43,1,0,1,0)
 for(let joint=0;joint<5;joint++)at(row,2*joint,0,0,0,1)
}
const attr={position:attribute([16000/32767]),bone:attribute([0]),wt:attribute([1]),iRow:attribute([0,1])}
const obj={poseTable87:D,geometry:{attributes:attr,index:true,instanceCount:2}}
const run=()=>{
 const results=[]
 assert(crowd(obj,v=>results.push([...v].map(x=>Math.round(1000*x)/1000))))
 return results
}
assert.deepEqual(run(),[[1,2,3],[10,2,2]])
at(0,1,0,1,2,0)
assert.deepEqual(run()[0],[1,3,5])
obj.geometry.instanceCount=1
attr.iH=attribute([0],.025,.03);attr.bone=attribute([.5],.25);attr.position=attribute([0])
at(0,9,0,1,0,0)
assert.deepEqual(run(),[[.025,4.162,3.03]])
attr.iH=attribute([256])
assert.throws(run,/invalid crowd row/)
delete obj.poseTable87
assert.equal(crowd(obj,()=>assert.fail()),false)
console.log('Passed crowd transforms, row isolation, face weighting, invalid row and missing pose data')
