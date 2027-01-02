// Bake the dev-87 venues with the shipped line solver, so the console never repeats it.
// RTCR, JSON length, JSON (padded to 4), then eight float arrays of n for each venue.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const root=process.argv[2],code=require('./drive.cjs')
const box={};vm.runInNewContext(code,box)
const list=JSON.parse(fs.readFileSync(path.join(root,'world/races.json'))).venues
const head=[],parts=[]
for(const raw of list){
 const V=box.bake12(raw)
 for(const k of ['X','Y','Z','HW','S','VMAX','VC','RL']){
  if(V[k].length!==V.n||![...V[k]].every(Number.isFinite))throw Error(raw.name+' '+k)
  parts.push(Buffer.from(V[k].buffer,V[k].byteOffset,V[k].byteLength))
 }
 const {n,loop,laps,prize,start,total,name,id,grid,checkpoints,HP,medals,gBrake,gLat}=V
 head.push({n,loop,laps,prize,start,total,name,id,grid,checkpoints,HP,medals,gBrake,gLat})
}
let json=Buffer.from(JSON.stringify(head).replace(/[^ -~]/g,''));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
const top=Buffer.from('RTCR\0\0\0\0');top.writeUInt32LE(json.length,4)
fs.writeFileSync(process.argv[3],Buffer.concat([top,json,...parts]))
console.log('Baked',head.length,'venues',head.reduce((a,v)=>a+v.n,0),'points')
