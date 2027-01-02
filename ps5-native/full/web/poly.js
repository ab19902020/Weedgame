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
G.blobData=u=>{const b=urls.get(u);return b?'data:'+(b.type||'image/png')+';base64,'+fromByteArray(b.bytes):u}
URL.revokeObjectURL=k=>urls.delete(k)
G.Blob=class{
 constructor(parts=[],opts={}){this.type=opts.type||'';const arrays=parts.map(v=>typeof v==='string'?new TextEncoder().encode(v):v instanceof Blob?v.bytes:ArrayBuffer.isView(v)?new Uint8Array(v.buffer,v.byteOffset,v.byteLength):new Uint8Array(v));this.size=arrays.reduce((n,a)=>n+a.length,0);if(arrays.length===1&&arrays[0].buffer.byteLength===this.size)this.bytes=arrays[0];else{this.bytes=new Uint8Array(this.size);let at=0;for(const a of arrays){this.bytes.set(a,at);at+=a.length}}}
 async arrayBuffer(){return this.bytes.buffer}
 async text(){return decodeUTF8(this.bytes.buffer)}
 stream(){return {pipeThrough:stream=>stream.decode(this.bytes.buffer)}}
}
G.DecompressionStream=class{constructor(k){if(k!=='deflate'&&k!=='gzip')throw Error(k)}decode(b){return inflate(b)}}
G.Headers=class extends Map{constructor(o){super(Object.entries(o||{}))}append(k,v){this.set(k,v)}}
G.Request=class{constructor(u,o){this.url=String(u);Object.assign(this,o)}}
G.Response=class{
 constructor(b,o={}){this.data=b;this.status=o.status||200;this.ok=this.status>=200&&this.status<300;this.headers=new Headers(o.headers)}
 get body(){let left=this.data;return left==null?null:{getReader:()=>({read:async()=>{const value=left&&new Uint8Array(left);left=null;return value?{done:false,value}:{done:true}},cancel(){}}),pipeThrough:s=>new Blob([left]).stream().pipeThrough(s)}}
 async arrayBuffer(){return this.data}
 async text(){return decodeUTF8(this.data)}
 async json(){return JSON.parse(await this.text())}
 async blob(){return new Blob([this.data])}
 clone(){return new Response(this.data,this)}
}
const later=(f,x)=>new Promise(ok=>f(x,(...r)=>ok(r)))
G.fetch=async u=>{
 u=String(u.url||u)
 if(urls.has(u))return new Response(await urls.get(u).arrayBuffer())
 if(u.startsWith('data:')){const i=u.indexOf(','),t=u.slice(i+1);return new Response(u.slice(0,i).endsWith('base64')?toByteArray(t).buffer:new TextEncoder().encode(decodeURIComponent(t)).buffer)}
 const url=new URL(u,location.href)
 if(url.origin!==location.origin)throw new TypeError('offline '+url.origin)
 const file=decodeURIComponent(url.pathname)
 const [b]=await later(readAsync,'www'+file)
 return new Response(b,{status:b?200:404})
}
// Decoded pictures keep their pixels as {width,height,data}
G.picture=async u=>{
 u=String(u);let src
 if(urls.has(u)||u.startsWith('data:'))src=await (await fetch(u)).arrayBuffer()
 else src='www'+decodeURIComponent(new URL(u,location.href).pathname)
 const [data,width,height]=await later(decodeAsync,src)
 if(!data)throw Error('picture '+u.slice(0,80))
 return {width,height,data:new Uint8Array(data)}
}
G.ImageBitmap=class{constructor(p){Object.assign(this,p)}close(){this.data=null}}
G.MessageChannel=class{constructor(){const a={postMessage:d=>setTimeout(()=>b.onmessage?.({data:d})),close(){},start(){}},b={postMessage:d=>setTimeout(()=>a.onmessage?.({data:d})),close(){},start(){}};this.port1=a;this.port2=b}}
G.WorkerGlobalScope=class{}
const workers=new Map()
G.Worker=class{
 constructor(url,o){
  url=String(url).replace(/^https:\/\/county\.local\//,'');let code=null
  if(urls.has(url))code=decodeUTF8(urls.get(url).bytes)
  this.id=workerStart(code?'':'www/'+url.split('?')[0],code||'',o?.type==='module');workers.set(this.id,this)
 }
 postMessage(d){workerPost(this.id,d)}
 terminate(){workerStop(this.id);workers.delete(this.id)}
 addEventListener(k,f){this['on'+k]=f}
}
G.workerMessage=(id,data)=>workers.get(id)?.onmessage?.({data})
G.AbortController=class{constructor(){this.signal=new G.EventTarget()}abort(){this.signal.aborted=true;this.signal.dispatchEvent(new Event('abort'))}}
G.TextDecoder=class{decode(v){if(!v)return '';return decodeUTF8(v instanceof ArrayBuffer?v:v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength))}}
