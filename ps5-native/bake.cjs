const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib')
const root=path.resolve(process.argv[2]||'game/www')
const read=p=>fs.readFileSync(path.join(root,p))
function unpack(name){
 const buf=z.inflateSync(read(name)), size=buf.readUInt32LE(4)
 const h=JSON.parse(buf.subarray(8,size+8))
 const types={u1:Uint8Array,u2:Uint16Array,u4:Uint32Array,i1:Int8Array,i2:Int16Array,i4:Int32Array,f4:Float32Array}
 for(const [k,[t,o,n]] of Object.entries(h.arrays))h[k]=new types[t](buf.buffer,buf.byteOffset+8+size+o,n)
 return h
}
global.self=global
global.fetch=async url=>new Response(read(url))
require(path.join(root,'worker.js'))
async function run(){
 const s=unpack('world/network.bin')
 await self.onmessage({data:{...s,type:'init',driveCls:s.classes.map((v,i)=>/footway|path|pedestrian|steps|cycleway|bridleway|corridor/.test(v)?-1:i).filter(i=>i>=0),crossings:s.crossings||[],approaches:(s.controllers||[]).flatMap(c=>c.approaches),platforms:[],railLines:[]}})
 const out=fs.openSync(process.argv[3]||'reading.bin','w')
 const write=a=>fs.writeFileSync(out,a)
 const routes=[]
 for(let i=0;i<s.pstart.length;i++){
   if(!/^(primary|secondary|tertiary|residential|unclassified)$/.test(s.classes[s.cls[i]]))continue
   let line=[]
   for(let j=0;j<s.pcount[i];j++){
     const v=(s.pstart[i]+j)*3,x=s.pts[v]+7424,z=s.pts[v+2]+2560
     if(x<5||x>251||z<5||z>251)break
     line.push([x,z])
     if(line.length===32)break
   }
   if(line.length>=4){
     let len=0
     for(let j=1;j<line.length;j++)len+=Math.hypot(line[j][0]-line[j-1][0],line[j][1]-line[j-1][1])
     routes.push({line,len,name:s.names[s.name[i]]})
   }
 }
 routes.sort((a,b)=>b.len-a.len)
 console.log(routes[0])
 write(Buffer.from('RTC2'));write(new Uint32Array([routes[0].line.length]));write(new Float32Array(routes[0].line.flat()))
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
 const layers={terrain:0x72865b,water:0x436f81,ground:0x65666b,buildings:0xb78569,struct:0xa29c90,plant90:0x475f37,markings:0xf8efce}
 let tile
 self.postMessage=a=>tile=a
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
   const key=(-29+i)+'_'+(-10+j)
   await self.onmessage({data:{type:'tile',key,url:'world/tiles/'+key+'.bin',lod:0}})
   if(tile.error)throw Error(tile.error)
   console.log(key,tile.buildings?.destinations?.[0]?.name)
   write(tile.heights)
   for(const [k,col] of Object.entries(layers)){
     const g=tile[k]
     if(!g){write(new Uint32Array([0]));continue}
     mesh(g.position,g.index||g.indices67,v=>{
       if(k==='buildings')return Math.abs(g.normal[v*3+1])>.6?0x625958:[0xc4ad92,0x964d3b,0xc48261,0xcfc5b5][Math.floor(g.extra[v*4+1])&3]
       if(k==='ground'&&g.extra[v]!==0)return 0x98948b
       return col
     },256*i,256*j)
   }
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
 const car=read('vehicles/carpack.bin'),{layout:l,cars}=JSON.parse(read('vehicles/carpack.json')),c=cars[0]
 const ct=texture(read('vehicles/carpack.jpg')),cp=[]
 for(let i=0;i<c.vCount;i++)cp.push(car.readFloatLE(i*12+8),car.readFloatLE(i*12+4),-car.readFloatLE(i*12))
 mesh(cp,new Uint16Array(car.buffer,car.byteOffset+l.index.offset,c.iCount),i=>ct(car.readUInt16LE(l.uv.offset+i*4)/65536,car.readUInt16LE(l.uv.offset+i*4+2)/65536))
 fs.closeSync(out)
}
run()
