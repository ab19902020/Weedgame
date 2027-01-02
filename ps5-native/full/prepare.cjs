const fs=require('fs')
const source=fs.readFileSync((process.argv[2])+'/app.js','utf8')
const end='fixNet75(d);'
const cache=fs.existsSync('cache/network.json')
let src=source
if(cache){
 const start=src.indexOf('let h=Lht(n);Hht(n);'),stop=src.indexOf(end,start)
 if(start<0||stop<0)throw Error('network code mismatch')
 src=src.slice(0,start)+'let u=cityIslands56(s,c),d=restoreNet(u,nD,Yw,jw);'+src.slice(stop+end.length)
 src=src.replace('mD("world/network.bin")','null')
}else src=src.replace(end,end+'cacheNet(d,u);')
for(const [marker,table] of [
 ['this.group.add(M0(m));return this.near','this.D'],
 ['this.C.group.add(M0(m));return m','this.C.D']
]){
 if(src.split(marker).length!==2)throw Error('dev-87 pose binding mismatch')
 src=src.replace(marker,'m.poseTable87='+table+';'+marker)
}
// Fixed results of the world data, worked out once at build time. bake(name,fn) returns the stored value on the console.
for(const [from,to] of [
 ['this.heads=this.heads.filter((d,u)=>!h(d.x,d.z)&&!this.heads.some((f,p)=>p<u&&f.ped===d.ped&&f.ci===d.ci&&Math.hypot(f.x-d.x,f.z-d.z)<1.5))','this.heads=bake("heads",()=>this.heads.filter((d,u)=>!h(d.x,d.z)&&!this.heads.some((f,p)=>p<u&&f.ped===d.ped&&f.ci===d.ci&&Math.hypot(f.x-d.x,f.z-d.z)<1.5)))'],
 ['let f=e.route(e.startNode(a[u]),e.endNode(a[d-1]));f?l.push(...f):h()','let f=bake("bus"+e.startNode(a[u])+","+e.endNode(a[d-1]),()=>e.route(e.startNode(a[u]),e.endNode(a[d-1])));f?l.push(...f):h()'],
 ['this.tmp=[0,0,0,0,0],this.buildLinks()}','this.tmp=[0,0,0,0,0];const B=bake("links",()=>{this.buildLinks();return {n:this.linkCount,l:[...this.links]}});this.linkCount=B.n;this.links=new Map(B.l)}']
]){if(src.split(from).length!==2)throw Error('dev-87 bake point mismatch: '+from.slice(0,60));src=src.replace(from,()=>to)}
fs.writeFileSync('app.mjs',src)

// The physics module's code was compiled into the title, so its text is left out here
const rap=fs.readFileSync(process.argv[2]+'/rapier.js','utf8'),small=rap.replace(/AGFzbQ[A-Za-z0-9+/=]{1000,}/,'AGFzbQAA')
if(small.length>rap.length/2)throw Error('dev-87 physics mismatch')
fs.writeFileSync('rapier.js',small)
