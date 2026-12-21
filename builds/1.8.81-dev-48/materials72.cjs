const fs=require('fs')
global.disk72=fs
global.window=global;global.self=global;global.addEventListener=()=>{}
let ctx=new Proxy({measureText:()=>({width:12}),createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,getImageData:()=>({data:new Uint8ClampedArray(1024*1024*4)})},{get:(o,k)=>o[k]??(()=>{})})
function elem(){return new Proxy({style:{},getContext:()=>ctx,addEventListener(){},classList:ctx},{get:(o,k)=>o[k]??(()=>{})})}
global.document={createElement:elem,createElementNS:elem,getElementById:elem,querySelector:elem,body:elem(),addEventListener(){}}
global.location={href:'http://localhost/',search:'',protocol:'http:'};global.localStorage={getItem(){return null},setItem(){}}
global.fetch=async u=>new Response(fs.readFileSync(fs.existsSync("next63/"+u)?"next63/"+u:u))
let src=fs.readFileSync('stage.js','utf8')
src=src.slice(0,src.indexOf('function check53(')).replaceAll("import.meta.url","location.href")+fs.readFileSync('materials72.js','utf8')
new (Object.getPrototypeOf(async function(){}).constructor)(src)().then(()=>process.exit(0)).catch(e=>{console.log(e.stack.slice(0,590));process.exit(1)})
