// Roads, paths and bridges whose surface is not the terrain: river bridges, flyovers, ramps, cuttings and tunnels.
// RTCD, count, {ax,ay,az,bx,by,bz,halfwidth}..., cells, {cell x, cell z, first, count}..., items, u32...
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib')
const root=path.resolve(process.argv[2]),read=p=>fs.readFileSync(path.join(root,p))
function unpack(name){
 const buf=z.inflateSync(read(name)),size=buf.readUInt32LE(4),h=JSON.parse(buf.subarray(8,size+8))
 const types={u1:Uint8Array,u2:Uint16Array,u4:Uint32Array,i1:Int8Array,i2:Int16Array,i4:Int32Array,f4:Float32Array}
 for(const [k,[t,o,n]] of Object.entries(h.arrays))h[k]=new types[t](buf.buffer,buf.byteOffset+8+size+o,n)
 return h
}
const s=unpack('world/network.bin'),keys=JSON.parse(read('world/manifest.json')).tiles,tiles=new Map()
for(const k of keys){const t=unpack('world/tiles/'+k+'.bin');tiles.set(t.ix+'_'+t.iz,{h:Float32Array.from(t.h,v=>t.hmin+.01*v)})}
// Same triangles as the native terrain.
function terrain(x,z){
 const i=Math.floor(x/256),j=Math.floor(z/256),t=tiles.get(i+'_'+j);if(!t)return null
 x=Math.min(63.999,(x-i*256)/4);z=Math.min(63.999,(z-j*256)/4)
 const k=Math.floor(x)+65*Math.floor(z),a=t.h,u=x%1,v=z%1
 return u+v<=1?a[k]+(a[k+1]-a[k])*u+(a[k+65]-a[k])*v:a[k+66]+(a[k+65]-a[k+66])*(1-u)+(a[k+1]-a[k+66])*(1-v)
}
// Real decks, then the road either side of them for as long as it is still clear of the ground. That way there is no step at the end.
const segs=[],flag=s.flags,at=new Map()
function add(a,b,half,up,always){
 if(terrain(a[0],a[2])==null&&terrain(b[0],b[2])==null)return
 let off=0
 const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/2))
 for(let q=0;q<=n;q++){
  const y=terrain(a[0]+(b[0]-a[0])*q/n,a[2]+(b[2]-a[2])*q/n)
  if(y!=null)off=Math.max(off,Math.abs(a[1]+(b[1]-a[1])*q/n-y))
 }
 if(off<.12&&!always)return
 const i=segs.length
 segs.push({d:[a[0],a[1]+up,a[2],b[0],b[1]+up,b[2],half],deep:off>.6||always,keep:false})
 for(const q of [a,b]){const key=q[0]+'_'+q[2];if(!at.has(key))at.set(key,[]);at.get(key).push(i)}
}
for(let e=0;e<s.pcount.length;e++)for(let j=0;j<s.pcount[e]-1;j++){
 const k=(s.pstart[e]+j)*3,p=s.pts
 add([p[k],p[k+1],p[k+2]],[p[k+3],p[k+4],p[k+5]],s.width[e]/2,flag[e]&16?.045:.02,(flag[e]&12)!==0)
}
// Race lines run between carriageways too, and carry their own height and width.
for(const v of JSON.parse(read('world/races.json')).venues)for(let i=0;i<v.line.length-(v.kind==='circuit'?0:1);i++){
 const a=v.line[i],b=v.line[(i+1)%v.line.length]
 if(Math.hypot(a[0]-b[0],a[2]-b[2])<20)add(a,b,Math.min(a[3],b[3]),.02,false)
}
const todo=[]
segs.forEach((v,i)=>{if(v.deep){v.keep=true;todo.push([i,0])}})
for(let n=0;n<todo.length;n++){
 const [i,far]=todo[n],d=segs[i].d
 if(far>40)continue
 for(const key of [d[0]+'_'+d[2],d[3]+'_'+d[5]])for(const j of at.get(key))if(!segs[j].keep){
  segs[j].keep=true;todo.push([j,segs[j].deep?0:far+Math.hypot(segs[j].d[3]-segs[j].d[0],segs[j].d[5]-segs[j].d[2])])
 }
}
const out=segs.filter(v=>v.keep).map(v=>v.d)
console.log('Off the ground',segs.length,'deep',segs.filter(v=>v.deep).length,'kept',out.length)
const cells=new Map(),C=32
out.forEach((d,i)=>{
 const r=d[6]+.7
 for(let x=Math.floor((Math.min(d[0],d[3])-r)/C);x<=Math.floor((Math.max(d[0],d[3])+r)/C);x++)
  for(let y=Math.floor((Math.min(d[2],d[5])-r)/C);y<=Math.floor((Math.max(d[2],d[5])+r)/C);y++){
   const k=x+'_'+y;if(!cells.has(k))cells.set(k,[x,y,[]]);cells.get(k)[2].push(i)
  }
})
const list=[...cells.values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),items=[],table=[]
for(const [x,y,v] of list){table.push(x,y,items.length,v.length);items.push(...v)}
const u=v=>Buffer.from(new Uint32Array([v]).buffer)
fs.writeFileSync(process.argv[3],Buffer.concat([Buffer.from('RTCD'),u(out.length),Buffer.from(new Float32Array(out.flat()).buffer),u(list.length),Buffer.from(new Int32Array(table).buffer),u(items.length),Buffer.from(new Uint32Array(items).buffer)]))
console.log('Decks',out.length,'cells',list.length,'items',items.length,'most in a cell',list.reduce((a,l)=>Math.max(a,l[2].length),0))
