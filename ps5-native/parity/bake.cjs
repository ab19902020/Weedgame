const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib')
const root=path.resolve(process.argv[2]||'game/www')
const read=p=>fs.readFileSync(path.join(root,p))
function run(){
 const out=fs.openSync(process.argv[3]||'reading.bin','w')
 const write=a=>fs.writeFileSync(out,a)
 function mesh(p,idx,colour,dx=0,dz=0){
   let n=idx?idx.length:p.length/3
   if(n%3)throw Error('incomplete mesh')
   write(new Uint32Array([n]))
   let b=Buffer.alloc(n*16)
   for(let j=0;j<n;j++){
     let i=idx?idx[j]:j
     const X=p[i*3]+dx,Y=p[i*3+1],Z=p[i*3+2]+dz
     if(!Number.isFinite(X+Y+Z))throw Error('invalid position')
     b.writeFloatLE(X,j*16);b.writeFloatLE(Y,j*16+4);b.writeFloatLE(Z,j*16+8)
     b.writeUInt32BE((colour(i)*256+255)>>>0,j*16+12)
   }
   write(b)
 }
 const glb=read('characters/cal.glb'),end=20+glb.readUInt32LE(12),json=JSON.parse(glb.subarray(20,end)),bin=glb.subarray(end+8)
 const view=i=>{let v=json.bufferViews[i];return bin.subarray(v.byteOffset,v.byteOffset+v.byteLength)}
 function texture(image){
   const b=require('node:child_process').execFileSync('convert',['-','-resize','512x512!','-depth','8','rgb:-'],{input:image})
   return (u,v)=>b.readUIntBE(3*((Math.floor(v*512)&511)*512+(Math.floor(u*512)&511)),3)
 }
 const tex=texture(view(json.images[0].bufferView)),vb=view(2),stride=json.bufferViews[2].byteStride
 const p=[]
 for(let i=0;i<json.accessors[0].count;i++){
   let a=i*stride,X=vb.readFloatLE(a),Y=vb.readFloatLE(a+4),Z=vb.readFloatLE(a+8)
   // Lower the arms of the bind pose for the static preview.
   let d=Math.max(0,Math.abs(X)-.205)
   p.push(X-Math.sign(X)*d*.86,Y-d*.96,Z)
 }
 mesh(p,new Uint32Array(view(3).buffer,view(3).byteOffset,json.accessors[5].count),i=>tex(vb.readFloatLE(i*stride+24),vb.readFloatLE(i*stride+28)))
 for(const [file,key] of [['vehicles/carpack','cars'],['characters/citizens','citizens']]){
  const b=read(file+'.bin'),j=JSON.parse(read(file+'.json')),l=j.layout,ct=texture(read(file+'.jpg'))
  for(const c of j[key].slice(0,key==='cars'?10:12)){
   const cp=[]
   for(let i=c.vStart;i<c.vStart+c.vCount;i++){
    const x=b.readFloatLE(i*12),y=b.readFloatLE(i*12+4),z=b.readFloatLE(i*12+8)
    if(key==='cars')cp.push(z,y,-x)
    else cp.push(x,y,z)
   }
   mesh(cp,new Uint16Array(b.buffer,b.byteOffset+l.index.offset+2*c.iStart,c.iCount),i=>ct(b.readUInt16LE(l.uv.offset+(i+c.vStart)*4)/65536,b.readUInt16LE(l.uv.offset+(i+c.vStart)*4+2)/65536))
  }
 }
 const app=read('app.js').toString()
 const jet=JSON.parse(app.slice(app.indexOf('fleet58={"sleazy"')).match(/"far":(\{[^}]+\})/)[1])
 for(const k of ['lad','bobby','bloater','sleazy']){
  const plane=k==='sleazy',file=(plane?'props/air/':'characters/zed/')+k
  const b=read(file+'.bin'),c=plane?jet:JSON.parse(read('characters/zed/zed.json')).kinds[k][2]
  const ct=texture(read(file+(plane?'':'_a')+'.webp')),cp=[]
  for(let i=0;i<c.v;i++)for(let j=0;j<3;j++)cp.push(b.readInt16LE(c.o+8*i+2*j)*(plane?c.s:1/16000))
  const offset=c.o+c.v*12
  mesh(cp,new Uint16Array(b.buffer,b.byteOffset+c.o+c.v*(plane?16:24),c.i),i=>ct(b.readUInt16LE(offset+4*i)/65536,plane?b.readUInt16LE(offset+4*i+2)/65536:1-b.readUInt16LE(offset+4*i+2)/65536))
 }
 const start=app.indexOf('class Incidents87'),stop=app.indexOf('class Open59 extends',start)
 if(start<0||stop<0)throw Error('Outbreak controller missing')
 const js=Buffer.from(app.slice(start,stop)+fs.readFileSync(path.join(__dirname,"events.js"),"utf8")+"\n"+require("./swarm.cjs")(app))
 write(new Uint32Array([js.length]));write(js)
 fs.closeSync(out)
}
run()
