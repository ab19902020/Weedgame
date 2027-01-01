const fs=require('fs'),v=require('v8'),z=require('zlib'),path=require('path')
const [root,init,dir,start,step]=process.argv.slice(2)
const read=f=>fs.readFileSync(path.join(root,f))
global.self=global;global.fetch=async f=>new Response(read(f))
new Function(read('worker.js').toString())()
const county=fs.readFileSync(process.argv[7])
let off=8
for(let k=0;k<county.readUInt32LE(4);k++)off+=64+8*county.readUInt32LE(off+48)
const centers=new Set()
for(let j=0;j<county.readUInt32LE(off);j++){
 let i=off+4+j*64+48;centers.add(Math.floor(county.readFloatLE(i)/256)+'_'+Math.floor(county.readFloatLE(i+4)/256))
}
const keys=JSON.parse(read('world/manifest.json')).tiles.filter(k=>{
 let [x,y]=k.split('_').map(Number)
 return process.env.RTC_ALL==="1"||centers.has(k)||Math.abs(y+10)<=3&&(Math.abs(x+29)<=3||Math.abs(x+12)<=3)
})
self.postMessage=m=>{
 if(m.error)throw Error(m.error)
 let list=[]
 for(let key of ['buildings','ground','struct','markings','plant90']){
  const a=m[key];if(!a)continue
  let n=a.indices67?.length??a.count
  if(n%3)throw Error('triangles')
  let b=Buffer.alloc(n*8)
  for(let i=0;i<n;i++){
   let j=a.indices67?.[i]??i
   for(let d=0;d<3;d++){
    let f=a.position[j*3+d]-(d===1?m.hmin:128)
    b.writeInt16LE(Math.round(Math.min(32767,Math.max(-32768,f*100))),i*8+d*2)
   }
   const type=key==='buildings'?0:key==='ground'?1:key==='struct'?2:key==='markings'?3:4
   b[i*8+6]=type?Math.round(a.extra[j]*4):a.extra[j*4+3]&63
   b[i*8+7]=type?type:8+(a.extra[j*4+1]%8)
  }
  list.push(b)
 }
 let data=Buffer.concat(list),h=Buffer.alloc(12),signs=m.signs?.text??[]
 h.writeFloatLE(m.hmin);h.writeUInt32LE(data.length/8,4);h.writeUInt32LE(signs.length,8)
 let names=Buffer.alloc(76*signs.length)
 signs.forEach((s,i)=>{for(let j=0;j<7;j++)names.writeFloatLE(m.signs.data[i*7+j],i*76+j*4);names.write(s.split('\0')[0].normalize('NFKD').replace(/[’]/g,"'").replace(/[^ -~]/g,''),i*76+28,47)})
 let raw=Buffer.concat([h,data,names])
 const dest=path.join(dir,m.key+'.z');fs.writeFileSync(dest+'.tmp',z.deflateSync(raw,{level:2}));fs.renameSync(dest+'.tmp',dest);console.log(m.key,data.length/8,signs.length)
}
;(async()=>{
 await onmessage({data:v.deserialize(fs.readFileSync(init))})
 for(let i=+start;i<keys.length;i+=+step){
  let key=keys[i];if(fs.existsSync(path.join(dir,key+'.z')))continue
  await onmessage({data:{type:'tile',url:'world/tiles/'+key+'.bin',key,lod:0}})
 }
})()
