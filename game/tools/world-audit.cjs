// Run after game/build.sh. Measure perimeter samples against the worker terrain,
// including neighbouring tiles, before expensive geometry and texture emission.
const fs=require('node:fs'), zlib=require('node:zlib'), path=require('node:path')
const root=path.join(__dirname,'../www/world'),heights=new Map(),edges=[],stats={}
const files=fs.readdirSync(path.join(root,'tiles')).filter(s=>s.endsWith('.bin'))
function read(file){
 const b=zlib.inflateSync(fs.readFileSync(path.join(root,file)))
 return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
function perimeter(ring,g){
 let min=Infinity,max=-Infinity
 for(let i=0;i<ring.length;i++){
  const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)))
  for(let j=0;j<n;j++){
   const h=g(x+(u-x)*j/n,z+(v-z)*j/n)
   if(!Number.isFinite(h))throw Error('Missing terrain')
   min=Math.min(min,h);max=Math.max(max,h)
  }
 }
 return {min,max}
}
function measure(row,ring,g,low,top){
 const {min,max}=perimeter(ring,g)
 if(low>min+.05)row.gaps++
 if(top<=max+.2)row.buried++
}
function check(ix,iz,area,ring,g,low,top,special){
 const row=stats[area||'county']??={count:0,special:0,edges:0,gaps:0,buried:0}
 row.count++
 if(!Number.isFinite(low+top)||!ring?.length)throw Error('Invalid building')
 if(special){row.special++;return}
 if(ring.some(([x,z])=>x<0||x>256||z<0||z>256)){
  row.edges++;edges.push({ix,iz,row,ring,low,top})
 }else measure(row,ring,g,low,top)
}
function surface(x,z){
 const a=Math.floor(x/256),b=Math.floor(z/256),h=heights.get(a+'_'+b)
 if(!h)throw Error('Missing neighbour '+a+'_'+b)
 const u=(x-256*a)/4,v=(z-256*b)/4,i=Math.min(63,Math.floor(u)),j=Math.min(63,Math.floor(v)),q=i+j*65,r=u-i,s=v-j
 const value=r>=s?h[q]*(1-r)+h[q+1]*(r-s)+h[q+66]*s:h[q]*(1-s)+h[q+65]*(s-r)+h[q+66]*r
 if(!Number.isFinite(value))throw Error(JSON.stringify({x,z,a,b,u,v,i,j,q}))
 return value
}
let code=fs.readFileSync(path.join(root,'../worker.js'),'utf8')
function inject(marker,value){
 if(code.split(marker).length!==2)throw Error('Worker changed at '+marker)
 code=code.replace(marker,()=>value+marker)
}
inject('let J0=Hn({cls:Rt,','check(t.ix,t.iz,isle57(t.ix,t.iz),qt,o,gt,ho,ft[14]>.5);continue;')
inject('h.buildings=_r(rt,it,n,x,o,s,l),','heights.set(tile66,r);_r(rt,it,n,x,o,s,l);return;')
inject('self.onmessage=',`self.audit=async()=>{
 const {arrays,header}=Wn(read('network.bin'))
 or({...header,...arrays,approaches:[],driveCls:header.classes.flatMap((v,i)=>/footway|path|pedestrian|steps|cycleway|bridleway|corridor/.test(v)?[]:[i])})
 const sites=await tr('interiors.json')
 if(!sites.size)throw Error('No interior sites')
 for(const file of files){
  const {header:t,arrays:e}=Wn(read('tiles/'+file))
  if(t.bn)t.bn=Ce(t.bn);if(t.sn)t.sn=Ce(t.sn)
  $e=sites.get(file.slice(0,-4))||null
  zr(t,e,0)
 }
};`)
const worker={}
new Function('self','read','files','check','heights','fetch',code)(worker,read,files,check,heights,async file=>({ok:true,json:()=>JSON.parse(fs.readFileSync(path.join(root,file)))}))
worker.audit().then(()=>{
 for(const {ix,iz,row,ring,low,top} of edges)measure(row,ring,(x,z)=>surface(ix*256+x,iz*256+z),low,top)
 console.log(files.length,'tiles');console.table(stats)
 if(heights.size!==files.length||!files.length||!Object.keys(stats).length||Object.values(stats).some(r=>r.gaps||r.buried))process.exitCode=1
}).catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1})
