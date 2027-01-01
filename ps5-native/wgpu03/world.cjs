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
// Use the original worker's ring triangulation without starting a browser.
const worker=read('worker.js').toString()
if(!worker.includes('function Yo(t,e,n=2)'))throw Error('Expected dev-87 worker')
new Function(worker.replace('function Yo(t,e,n=2)','self.triangulate=Yo;function Yo(t,e,n=2)'))()
const s=unpack('world/network.bin'), manifest=JSON.parse(read('world/manifest.json'))
const fd=fs.openSync(process.argv[3]||'county.bin','w')
let pos=0
function put(buf){fs.writeFileSync(fd,buf);pos+=buf.byteLength}
const u=(...v)=>put(new Uint32Array(v)),f=(...v)=>put(new Float32Array(v))
const name=v=>{const b=Buffer.alloc(48);b.write(v.normalize('NFKD').replace(/[^ -~]/g,''),0,47);put(b)}
const road=i=>/^(primary|secondary|tertiary|residential|unclassified|trunk|motorway)$/.test(s.classes[s.cls[i]])
const point=i=>[s.pts[i*3],s.pts[i*3+2]]
put(Buffer.from('RTC3'))
const venues=JSON.parse(read('world/races.json')).venues
u(venues.length)
for(const v of venues){
 name(v.name);u(v.line.length,v.laps,v.prize,v.kind==='circuit'?1:0)
 for(const p of v.line)f(p[0],p[2])
}
u(manifest.districts.length)
for(const d of manifest.districts){
 let dist=Infinity,p
 for(let i=0;i<s.pcount.length;i++){
  if(!road(i))continue
  for(let j=1;j<s.pcount[i];j++){
   const k=s.pstart[i]+j,x=s.pts[k*3]-d.x,y=s.pts[k*3+2]-d.z
   if(x*x+y*y<dist){dist=x*x+y*y;p=k}
  }
 }
 name(d.name);f(...point(p-1),...point(p))
}
u(manifest.tiles.length)
const start=pos,table=new Int32Array(manifest.tiles.length*4)
put(table)
let max=0,buildings=0
for(const [id,key] of manifest.tiles.entries()){
 const t=unpack('world/tiles/'+key+'.bin'),parts=[],add=a=>parts.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
 const tex=Buffer.alloc(512*512)
 for(let y=0;y<512;y++)for(let x=0;x<512;x++)tex[y*512+x]=t.lc[(y>>2)*128+(x>>2)]%8
 const faces=[]
 function tri(a,b,c,col){faces.push(...a,...b,...c,col)}
 function paint(layer,col){
  if(!t[layer+"P"])return
  let q=0,r=0
  for(let i=0;i<t[layer+'P'].length;i++){
   const coords=[],holes=[],segments=[]
   let lo=512,hi=0
   for(let ring=0;ring<t[layer+'P'][i];ring++){
    let n=t[layer+'R'][r++],from=coords.length
    if(ring)holes.push(from/2)
    for(let j=0;j<n;j++)coords.push(t[layer+'C'][q++]/10,t[layer+'C'][q++]/10)
    for(let j=from;j<coords.length;j+=2){
     let k=j===from?coords.length-2:j-2
     let x=coords[k],y=coords[k+1],X=coords[j],Y=coords[j+1]
     if(layer==='b'){
      const l=i*16,a=t.hmin+t.bM[l+1]-1,h=t.hmin+t.bM[l]+Math.max(2,t.bM[l+2]),style=20+(t.bM[l+13]&3)
      tri([x,a,y],[X,a,Y],[X,h,Y],style);tri([x,a,y],[X,h,Y],[x,h,y],style)
     }else if(y!==Y){
      lo=Math.min(lo,y*2);hi=Math.max(hi,y*2)
      segments.push([x*2,y*2,Y*2,(X-x)/(Y-y)])
     }
    }
   }
   if(layer==='b'){
    buildings++
    const idx=triangulate(coords,holes),l=i*16,h=t.hmin+t.bM[l]+Math.max(2,t.bM[l+2])
    const v=k=>[coords[2*k],h,coords[2*k+1]]
    for(let j=0;j<idx.length;j+=3)tri(v(idx[j]),v(idx[j+1]),v(idx[j+2]),24)
   }else{
    for(let y=Math.max(0,Math.floor(lo));y<Math.min(512,hi);y++){
     let row=[],cy=y+.5
     for(const [x,a,b,m] of segments)if((cy>=a)!==(cy>=b))row.push(x+(cy-a)*m)
     row.sort((a,b)=>a-b)
     for(let j=1;j<row.length;j+=2){
      let a=Math.max(0,Math.round(row[j-1])),b=Math.min(512,Math.round(row[j]))
      if(b>a)tex.fill(col,y*512+a,y*512+b)
     }
    }
   }
  }
 }
 paint('wt',8);paint('path',9);paint('plaza',10);paint('pave',11);paint('road',12);paint('b',0)
 add(new Float32Array([t.hmin]));add(t.h);parts.push(tex)
 const lanes=[]
 for(const i of t.edges||[]){
  if(!road(i)||s.pcount[i]<3)continue
  for(let j=0;j<s.pcount[i]-2;j+=15){
   const a=point(s.pstart[i]+j),b=point(s.pstart[i]+j+1)
   if(Math.floor(a[0]/256)!==t.ix||Math.floor(a[1]/256)!==t.iz)continue
   const line=[]
   for(let k=j;k<Math.min(j+16,s.pcount[i]);k++)line.push(...point(s.pstart[i]+k))
   lanes.push(line)
  }
 }
 lanes.sort((a,b)=>b.length-a.length)
 const n=Math.min(16,lanes.length)
 add(new Uint32Array([n]))
 for(const l of lanes.slice(0,n)){add(new Uint32Array([l.length/2]));add(new Float32Array(l))}
 const trees=[]
 for(const list of [t.tr,t.lp])for(let i=0;i<list.length;i+=4){
  const x=list[i],y=list[i+1]
  if(x>=0&&x<256&&y>=0&&y<256&&tex[Math.floor(y*2)*512+Math.floor(x*2)]!==12)
   trees.push(x,y,list===t.lp?0:4+((i*31+id)%7))
  if(trees.length>=1800)break
 }
 add(new Uint32Array([trees.length/3]));add(new Float32Array(trees))
 add(new Uint32Array([faces.length/10]))
 const g=Buffer.alloc(faces.length*2)
 for(let i=0;i<faces.length;i++){
  let v=i%10===9?faces[i]:Math.round(faces[i]*50)
  if(!Number.isFinite(v))throw Error(key+' geometry')
  g.writeInt16LE(Math.max(-32767,Math.min(32767,v)),i*2)
 }
 parts.push(g)
 const raw=Buffer.concat(parts),def=z.deflateSync(raw,{level:3})
 max=Math.max(raw.length,max)
 table.set([t.ix,t.iz,pos,def.length],id*4);put(def)
 if(id%500===0)console.log(id,pos,max,buildings)
}
fs.writeSync(fd,table,0,table.byteLength,start)
fs.closeSync(fd);console.log('Finished',manifest.tiles.length,pos,max,buildings)
