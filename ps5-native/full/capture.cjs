const fs=require('fs'),path=require('path'),root=path.resolve(process.argv[2])
const read=p=>fs.readFileSync(path.join(root,p))
process.on('unhandledRejection',e=>{console.error('reject',e?.stack||e);process.exit(1)})
global.readFile=p=>new Uint8Array(fs.readFileSync(p)).buffer
global.readText=p=>fs.readFileSync(p,'utf8')
global.cacheNet=(d,u)=>{
 fs.mkdirSync('cache',{recursive:true})
 let n=0
 // JSON keeps neither classes nor shared objects, so both are looked for. restoreNet must know every one named here
 const at=new Map(),odd={};const look=(v,w)=>{if(!v||typeof v!=='object'||ArrayBuffer.isView(v))return;const where=w.replace(/\[\d+\]/g,'[]');if(at.has(v)){const k='shared '+at.get(v)+' = '+where;odd[k]=(odd[k]||0)+1;return}at.set(v,where)
  const P=Object.getPrototypeOf(v);if(P&&![Object.prototype,Array.prototype,Map.prototype,Set.prototype].includes(P)){const k='class '+where;odd[k]=(odd[k]||0)+1}
  if(v instanceof Map)for(const [,x] of v)look(x,w+'{}');else if(v instanceof Set)for(const x of v)look(x,w+'<>');else if(Array.isArray(v))v.forEach((x,i)=>look(x,w+'['+i+']'));else for(const k in v)look(v[k],w+'.'+k)}
 look(d,'d');look(u.bridges56,'bridges');look(u.coastRoads,'coast');for(const k in odd)console.log('network',k,odd[k])
 const txt=JSON.stringify({d,bridges:u.bridges56,coast:u.coastRoads},(k,v)=>{
  if(ArrayBuffer.isView(v)){const f='cache/a'+n++;fs.writeFileSync(f,v);return {arrayFile:f,typed:v.constructor.name}}
  if(v instanceof Set)return {rtcSet:[...v]}
  if(v instanceof Map)return {rtcMap:[...v]}
  return v
 })
 fs.writeFileSync('cache/network.json',txt)
 console.log('stored',n,txt.length)
}
const baked={}
fs.writeFileSync('capture.mjs',fs.readFileSync('app.mjs','utf8').replace('let T=new HT({antialias:E','let T=new CountyRenderer({antialias:E'))
global.bake=(k,fn)=>baked[k]=fn()
global.queryString='quality=low&post=0&shadows=0'
require('./node-host.cjs')
global.bake=(k,fn)=>baked[k]=fn()
global.Request=class{constructor(url,o){this.url=new URL(url,location).href;Object.assign(this,o)}};global.ProgressEvent=class extends Event{constructor(t,o){super(t);Object.assign(this,o)}}
global.fetch=async p=>{await new Promise(r=>setImmediate(r));let f=new URL(p.url||p,location.href);if(f.origin!==location.origin)return new Response(null,{status:404});try{return new Response(read(decodeURIComponent(f.pathname)))}catch{return new Response(null,{status:404})}}
global.inspectNet=(d,u)=>{console.log(Object.entries(d).map(([k,v])=>[k,v?.constructor?.name,typeof v==="function"?String(v).slice(0,150):null]));console.log("net_ready")}
global.Worker=class{constructor(url){global.WorkerGlobalScope??=class{};let self=Object.assign(new WorkerGlobalScope(),{postMessage:data=>queueMicrotask(()=>this.onmessage?.({data}))});new Function('self',read(url).toString())(self);this.postMessage=data=>{if(data.type==="init"&&data.pts&&!fs.existsSync("init.v8"))fs.writeFileSync("init.v8",require("v8").serialize(data));if(data.type==="tile")console.log(data);self.onmessage({data})}}terminate(){}}
;(async()=>{
 try{
sessionStorage.setItem("go63","1");global.sceneFrame=(s,c)=>{if(!GC.frame)console.log("scene",s.children.length,c.position)}
 await import(path.resolve('capture.mjs'))
 console.log('START',!!global.step,GC.scene.children.length,GC.brothers.me.x,document.body.textContent.slice(0,150))
 for(let i=0;i<2;i++){frame(performance.now());await new Promise(r=>setTimeout(r,17));if(i%5===0)console.log('tick',i,GC.frame,GC.tiles.loaded,GC._needGround,GC.people.rigs.templates.size)}
 fs.writeFileSync('cache/bake.json',JSON.stringify(baked));console.log('baked',Object.keys(baked).length);process.exit()
 }catch(e){console.error(String(e),e.stack);process.exit(1)}
})()
