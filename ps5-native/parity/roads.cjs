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
const s=unpack('world/network.bin'),out=fs.openSync(process.argv[3],'w')
let lines=[]
for(let i=0;i<s.pcount.length;i++){
 let c=s.classes[s.cls[i]]
 if(!/^(primary|secondary|tertiary|residential|unclassified|trunk|motorway|service)$/.test(c))continue
 let weight= /^(motorway|trunk|primary)$/.test(c)?3:/^(secondary|tertiary)$/.test(c)?2:1
 for(let j=1;j<s.pcount[i];j++){
  let a=(s.pstart[i]+j)*3
  lines.push(s.pts[a-3],s.pts[a-1],s.pts[a],s.pts[a+2],weight)
 }
}
fs.writeSync(out,new Uint32Array([lines.length/5]));fs.writeSync(out,new Float32Array(lines));console.log(lines.length/5)
