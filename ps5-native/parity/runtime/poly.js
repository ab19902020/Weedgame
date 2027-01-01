import 'fast-text-encoding'
import {URL,URLSearchParams} from 'whatwg-url'
import {fromByteArray,toByteArray} from 'base64-js'
const G=globalThis
Object.assign(G,{URL,URLSearchParams})
G.btoa=s=>fromByteArray(Uint8Array.from(s,x=>x.charCodeAt(0)))
G.atob=s=>{let v=toByteArray(s),r='';for(let i=0;i<v.length;i+=4096)r+=String.fromCharCode(...v.subarray(i,i+4096));return r}
G.queueMicrotask=f=>Promise.resolve().then(f)
G.console={}
for(const k of ['log','debug','info','warn','error','trace','group','groupEnd','groupCollapsed','time','timeEnd'])G.console[k]=(...a)=>print(a.map(x=>x?.stack?String(x)+" "+x.stack:String(x)).join(' '))
G.console.assert=(v,...a)=>{if(!v)console.error(...a)}
G.performance={now:G.clock,mark(){},measure(){},clearMarks(){},clearMeasures(){}}
const tasks=new Map();let seq=0
G.setTimeout=(fn,ms,...args)=>{tasks.set(++seq,{time:clock()+(ms||0),fn:()=>fn(...args)});return seq}
G.setInterval=(fn,ms,...args)=>{const n=setTimeout(fn,ms,...args);tasks.get(n).repeat=ms||1;return n}
G.clearInterval=G.clearTimeout=n=>tasks.delete(n)
G.tickTimers=()=>{const now=clock();for(const [id,t] of [...tasks])if(t.time<=now&&tasks.has(id)){if(t.repeat)t.time=now+t.repeat;else tasks.delete(id);t.fn()}}
const urls=new Map()
URL.createObjectURL=b=>{const url='blob:rtc'+ ++seq;urls.set(url,b);return url}
URL.revokeObjectURL=k=>urls.delete(k)
G.Blob=class{
 constructor(parts=[],opts={}){this.type=opts.type||'';const arrays=parts.map(v=>typeof v==='string'?new TextEncoder().encode(v):v instanceof Blob?v.bytes:ArrayBuffer.isView(v)?new Uint8Array(v.buffer,v.byteOffset,v.byteLength):new Uint8Array(v));this.size=arrays.reduce((n,a)=>n+a.length,0);if(arrays.length===1&&arrays[0].buffer.byteLength===this.size)this.bytes=arrays[0];else{this.bytes=new Uint8Array(this.size);let at=0;for(const a of arrays){this.bytes.set(a,at);at+=a.length}}}
 async arrayBuffer(){return this.bytes.buffer}
 async text(){return decodeUTF8(this.bytes.buffer)}
 stream(){return {pipeThrough:stream=>stream.decode(this.bytes.buffer)}}
}
G.DecompressionStream=class{constructor(k){if(k!=='deflate')throw Error(k)}decode(b){return inflate(b)}}
G.Headers=class extends Map{constructor(o){super(Object.entries(o||{}))}append(k,v){this.set(k,v)}}
G.Request=class{constructor(u,o){this.url=String(u);Object.assign(this,o)}}
G.Response=class{
 constructor(b,o={}){this.data=b;this.status=o.status||200;this.ok=this.status>=200&&this.status<300;this.headers=new Headers(o.headers);this.body=null}
 async arrayBuffer(){return this.data}
 async text(){return decodeUTF8(this.data)}
 async json(){return JSON.parse(await this.text())}
 async blob(){return new Blob([this.data])}
 clone(){return new Response(this.data,this)}
}
G.fetch=async u=>{
 u=String(u.url||u)
 if(urls.has(u))return new Response(await urls.get(u).arrayBuffer())
 if(u.startsWith('data:'))return new Response(toByteArray(u.slice(u.indexOf(',')+1)).buffer)
 const url=new URL(u,location.href)
 if(url.origin!==location.origin)return new Response(null,{status:403})
 const file=decodeURIComponent(url.pathname),unpacked=file.endsWith('.glb')?readFile('cache/unpacked'+file):null
 if(unpacked)console.log('Meshopt cache',file)
 const b=unpacked||readFile('www'+file)
 return new Response(b,{status:b?200:404})
}
G.WorkerGlobalScope=class{}
G.Worker=class{
 constructor(url){
  const self=Object.assign(new WorkerGlobalScope(),{postMessage:data=>queueMicrotask(()=>this.onmessage?.({data}))})
  new Function('self',readText('www/'+url))(self)
  this.postMessage=data=>queueMicrotask(()=>self.onmessage({data}))
 }
 terminate(){}
}
G.AbortController=class{constructor(){this.signal=new G.EventTarget()}abort(){this.signal.aborted=true;this.signal.dispatchEvent(new Event('abort'))}}
G.TextDecoder=class{decode(v){if(!v)return '';return decodeUTF8(v instanceof ArrayBuffer?v:v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength))}}
