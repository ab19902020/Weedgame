const fs=require('fs')
global.disk73=fs;global.innerWidth=1080;global.innerHeight=540;global.createImageBitmap=async()=>({width:1024,height:1024,close(){}});global.ProgressEvent=class{constructor(t,data){Object.assign(this,data)}};global.Image=class{set src(s){queueMicrotask(()=>this.onload())}}
global.window=global;global.self=global;global.addEventListener=()=>{}
let ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:()=>({width:12}),createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})},{get:(o,k)=>o[k]??(()=>{})})
function elem(){return new Proxy({style:{},getContext:()=>ctx,addEventListener(){},classList:ctx},{get:(o,k)=>o[k]??(()=>{})})}
global.document={createElement:elem,createElementNS:elem,getElementById:elem,querySelector:elem,body:elem(),addEventListener(){}}
global.location={href:'http://localhost/',search:'',protocol:'http:'};global.localStorage={getItem(){return null},setItem(){}}
const nativeFetch=global.fetch;global.fetch=async u=>String(u).startsWith("blob:")?nativeFetch(u):new Response(fs.readFileSync(fs.existsSync("assets/www/"+u)?"assets/www/"+u:u))
global.Request=class{constructor(url){this.url=url} toString(){return this.url}}
let src=fs.readFileSync('stage.js','utf8')
src=src.slice(0,src.indexOf('function check53(')).replaceAll("import.meta.url","location.href")+fs.readFileSync('motion81.js','utf8')
new (Object.getPrototypeOf(async function(){}).constructor)(src)().then(()=>process.exit(0)).catch(e=>{console.log(e.stack.slice(0,590));process.exit(1)})
