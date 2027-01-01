const fs=require('fs'),path=require('path'),root=path.resolve(process.env.RTC_WWW||'../assets/www')
const read=p=>fs.readFileSync(path.join(root,p))
process.on('unhandledRejection',e=>{console.error('reject',e?.stack||e);process.exit(1)})
require('./prepare.cjs')
global.readFile=p=>new Uint8Array(fs.readFileSync(p)).buffer
global.readText=p=>fs.readFileSync(p,'utf8')
global.cacheNet=(d,u)=>{
 fs.mkdirSync('cache',{recursive:true})
 let n=0
 const txt=JSON.stringify({d,bridges:u.bridges56,coast:u.coastRoads},(k,v)=>{
  if(ArrayBuffer.isView(v)){const f='cache/a'+n++;fs.writeFileSync(f,v);return {arrayFile:f,typed:v.constructor.name}}
  if(v instanceof Set)return {rtcSet:[...v]}
  if(v instanceof Map)return {rtcMap:[...v]}
  return v
 })
 fs.writeFileSync('cache/network.json',txt)
 console.log('stored',n,txt.length)
}
require('./host.cjs')
global.Request=class{constructor(url,o){this.url=new URL(url,location).href;Object.assign(this,o)}};global.ProgressEvent=class extends Event{constructor(t,o){super(t);Object.assign(this,o)}}
global.fetch=async p=>{await new Promise(r=>setImmediate(r));let f=new URL(p.url||p,location.href);if(f.origin!==location.origin)return new Response(null,{status:404});try{return new Response(read(decodeURIComponent(f.pathname)))}catch{return new Response(null,{status:404})}}
global.inspectNet=(d,u)=>{console.log(Object.entries(d).map(([k,v])=>[k,v?.constructor?.name,typeof v==="function"?String(v).slice(0,150):null]));console.log("net_ready")}
global.Worker=class{constructor(url){global.WorkerGlobalScope??=class{};let self=Object.assign(new WorkerGlobalScope(),{postMessage:data=>queueMicrotask(()=>this.onmessage?.({data}))});new Function('self',read(url).toString())(self);this.postMessage=data=>{if(data.type==="init"&&data.pts&&!fs.existsSync("init.v8"))fs.writeFileSync("init.v8",require("v8").serialize(data));if(data.type==="tile")console.log(data);self.onmessage({data})}}terminate(){}}
;(async()=>{
 try{
sessionStorage.setItem("go63","1");global.sceneFrame=(s,c)=>{if(!GC.frame)console.log("scene",s.children.length,c.position)}
 await import('./_app.mjs')
 console.log('START',!!global.step,GC.scene.children.length,GC.brothers.me.x,document.body.textContent.slice(0,150))
 for(let i=0;i<Number(process.argv[2]||10);i++){frame(performance.now());await new Promise(r=>setTimeout(r,17));if(i%5===0)console.log('tick',i,GC.frame,GC.tiles.loaded,GC._needGround,GC.people.rigs.templates.size)}
 process.exit()
 }catch(e){console.error(String(e),e.stack);process.exit(1)}
})()
