import * as lib from 'linkedom'
const G=globalThis
const {document:doc}=lib.parseHTML('<!doctype html><html lang="en"><head></head><body><div id="boot">Loading…</div><div id="hud"></div></body></html>')
const win=new lib.EventTarget()
for(const k of ['Event','CustomEvent','EventTarget','Element','Node','HTMLCanvasElement','HTMLElement','HTMLImageElement','DOMParser','Document','SVGElement'])G[k]=lib[k]
for(const k of ['addEventListener','removeEventListener','dispatchEvent'])G[k]=win[k].bind(win)
const media=()=>Object.assign(new lib.EventTarget(),{matches:false,addListener(){},removeListener(){}})
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),key:i=>[...m.keys()][i],get length(){return m.size},removeItem:k=>m.delete(k),clear:()=>m.clear()}}
const loc=new URL('https://county.local/index.html?quality=low&backend=webgl&post=0&ibl=0&skybake=0&shadows=0&qa=1')
Object.assign(G,{window:G,self:G,document:doc,location:loc,history:{replaceState(){}},screen:{width:1920,height:1080,orientation:{type:'landscape-primary'}},innerWidth:1920,innerHeight:1080,devicePixelRatio:1,localStorage:store(),sessionStorage:store(),matchMedia:media,isSecureContext:true,getComputedStyle:t=>t.style,ResizeObserver:class{observe(){}unobserve(){}disconnect(){}},MutationObserver:doc.defaultView.MutationObserver})
Object.defineProperty(G,'navigator',{configurable:true,value:{userAgent:'County Native',hardwareConcurrency:3,language:'en-GB',platform:'PS5',getGamepads:()=>G.pads||[],maxTouchPoints:0}})
const frames=[]
G.requestAnimationFrame=cb=>frames.push(cb)
G.cancelAnimationFrame=id=>{frames[id-1]=null}
G.frame=t=>{for(const fn of frames.splice(0))if(fn)fn(t);G.step?.(t)}
doc.fonts={ready:Promise.resolve(),load:async()=>[],check:()=>true,add(){}}
doc.hasFocus=()=>true
doc.location=loc
const cp=lib.HTMLCanvasElement.prototype
cp.getContext=function(type){
 if(type!=='2d')return null
 return this._ctx??=new Proxy({canvas:this,measureText:s=>({width:String(s).length*10}),createLinearGradient:gradient,createRadialGradient:gradient,createConicGradient:gradient,createPattern:gradient,createImageData:image,getImageData:(x,y,w,h)=>image(w,h),getLineDash:()=>[]},{get:(o,k)=>k in o?o[k]:()=>{}})
}
function gradient(){return {addColorStop(){},setTransform(){}}}
function image(width,height){return {width,height,data:new Uint8ClampedArray(width*height*4)}}
G.ImageData=class{constructor(...a){Object.assign(this,a.length===2?image(...a):{data:a[0],width:a[1],height:a[2]})}}
G.OffscreenCanvas=class{constructor(w,h){return Object.assign(doc.createElement('canvas'),{width:w,height:h})}}
const ip=lib.HTMLImageElement.prototype
Object.defineProperty(ip,'src',{get(){return this.getAttribute('src')||''},set(v){this.setAttribute('src',v);Promise.resolve().then(()=>{this.width=this.height=64;this.dispatchEvent(new Event('load'));this.onload?.()})}})
G.Image=class{constructor(){return doc.createElement('img')}}
G.createImageBitmap=async b=>({width:b.width||64,height:b.height||64,close(){}})
G.CountyRenderer=class{
 constructor(){this.domElement=doc.createElement('canvas');this.backend={isWebGLBackend:true};this.shadowMap={};this.info={render:{drawCalls:0,triangles:0},memory:{},reset(){this.render.drawCalls=this.render.triangles=0}};this.capabilities={getMaxAnisotropy:()=>4};this.xr={isPresenting:false};this.nodes={}}
 init(){}setOpaqueSort(){}setPixelRatio(v){this.pr=v}getPixelRatio(){return this.pr}
 setSize(w,h){this.domElement.width=w;this.domElement.height=h}
 getSize(t){return t.set(this.domElement.width,this.domElement.height)}
 getDrawingBufferSize(t){return this.getSize(t)}
 setAnimationLoop(fn){G.step=fn}
 compileAsync(){return Promise.resolve()}compile(){}initTexture(){}initTextureAsync(){return Promise.resolve()}
 getRenderTarget(){return null}setRenderTarget(){}clear(){}getMaxAnisotropy(){return 4}
 render(scene,camera){G.sceneFrame?.(scene,camera)}
}
G.Path2D=class{constructor(path){this.path=path;this.ops=[]}}
for(const op of 'arc moveTo lineTo ellipse rect closePath quadraticCurveTo bezierCurveTo addPath roundRect arcTo'.split(' '))G.Path2D.prototype[op]=function(...a){this.ops.push([op,...a])}
G.restoreNet=(u,Net,Index,Grid)=>{
 const data=JSON.parse(G.readText('cache/network.json'),(k,v)=>{
  if(v?.arrayFile)return new G[v.typed](G.readFile(v.arrayFile))
  if(v?.rtcMap)return new Map(v.rtcMap)
  if(v?.rtcSet)return new Set(v.rtcSet)
  return v
 })
 const d=Object.assign(Object.create(Net.prototype),data.d)
 d.clsName=i=>d.classes[d.cls[i]]
 for(const k of ['outD','outW','inD'])Object.setPrototypeOf(d[k],Index.prototype)
 Object.setPrototypeOf(d.grid,Grid.prototype)
 u.bridges56=data.bridges;u.coastRoads=data.coast
 return d
}
G.Option=class{constructor(text,value=text,def=false,sel=false){const opt=doc.createElement('option');opt.textContent=text;opt.value=value;opt.selected=sel;return opt}}
const select=lib.HTMLSelectElement.prototype
select.add=function(opt){this.appendChild(opt)}
Object.defineProperty(select,'value',{get(){return [...this.options].find(o=>o.selected)?.value||this.options[0]?.value||''},set(v){for(const o of this.options)o.selected=o.value==v}})
G.ProgressEvent=class extends Event{constructor(t,o){super(t);Object.assign(this,o)}}
G.Audio=class extends G.EventTarget {
 constructor(src=''){super();this.src=src;this.volume=1;this.currentTime=0;this.paused=true}
 load(){}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}canPlayType(){return ''}
 removeAttribute(k){delete this[k]}
}
G.HTMLMediaElement=G.Audio
G.AudioContext=undefined
G.visualViewport=Object.assign(new G.EventTarget(),{width:1920,height:1080,scale:1})
if(!G.AbortSignal){
 G.AbortSignal=class extends G.EventTarget{
  constructor(){super();this.aborted=false}
  static any(items){const c=new AbortController();for(const i of items){if(i.aborted){c.abort(i.reason);break}i.addEventListener('abort',()=>c.abort(i.reason),{once:true})}return c.signal}
  throwIfAborted(){if(this.aborted)throw this.reason}
 }
 G.AbortController=class{constructor(){this.signal=new AbortSignal()}abort(reason=new Error('Aborted')){if(this.signal.aborted)return;this.signal.aborted=true;this.signal.reason=reason;this.signal.dispatchEvent(new Event('abort'))}}
}
