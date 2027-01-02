import * as lib from 'linkedom'
const G=globalThis
const {document:doc}=lib.parseHTML('<!doctype html><html lang="en"><head></head><body><div id="boot">Loading…</div><div id="hud"></div></body></html>')
const win=new lib.EventTarget()
for(const k of ['Event','CustomEvent','EventTarget','Element','Node','HTMLCanvasElement','HTMLElement','HTMLImageElement','DOMParser','Document','SVGElement'])G[k]=lib[k]
for(const k of ['addEventListener','removeEventListener','dispatchEvent'])G[k]=win[k].bind(win)
const media=()=>Object.assign(new lib.EventTarget(),{matches:false,addListener(){},removeListener(){}})
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),key:i=>[...m.keys()][i],get length(){return m.size},removeItem:k=>m.delete(k),clear:()=>m.clear()}}
const loc=new URL('https://county.local/index.html?'+(G.queryString||''))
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
 if(type==='webgl2')return webgl(this)
 if(type!=='2d')return null
 return this._ctx??=new Proxy({canvas:this,measureText:s=>({width:String(s).length*10}),createLinearGradient:gradient,createRadialGradient:gradient,createConicGradient:gradient,createPattern:gradient,createImageData:image,getImageData:(x,y,w,h)=>image(w,h),getLineDash:()=>[]},{get:(o,k)=>k in o?o[k]:()=>{}})
}
function gradient(){return {addColorStop(){},setTransform(){}}}
function image(width,height){return {width,height,data:new Uint8ClampedArray(width*height*4)}}
G.ImageData=class{constructor(...a){Object.assign(this,a.length===2?image(...a):{data:a[0],width:a[1],height:a[2]})}}
G.OffscreenCanvas=class{constructor(w,h){return Object.assign(doc.createElement('canvas'),{width:w,height:h})}}
const ip=lib.HTMLImageElement.prototype
Object.defineProperty(ip,'src',{get(){return this.getAttribute('src')||''},set(v){
 this.setAttribute('src',v);this.complete=false
 this._load=picture(v).then(p=>{this._bits=p;this.width||=p.width;this.height||=p.height;this.naturalWidth=p.width;this.naturalHeight=p.height;this.complete=true;this.dispatchEvent(new Event('load'))},e=>{this.complete=true;console.warn(String(e));this.dispatchEvent(new Event('error'))})
}})
for(const k of ['onload','onerror'])Object.defineProperty(ip,k,{get(){return this['_'+k]},set(f){const t=k.slice(2);if(this['_'+k])this.removeEventListener(t,this['_'+k]);this['_'+k]=f;if(f)this.addEventListener(t,f)}})
ip.decode=function(){return this._load||Promise.resolve()}
G.Image=class{constructor(){return doc.createElement('img')}}
G.createImageBitmap=async(b,...a)=>{
 const o=a.length>1?a[4]:a[0];let p=b instanceof Blob?await picture(URL.createObjectURL(b)):{...pixels(b)}
 if(o?.imageOrientation==='flipY'){const r=p.width*4,d=new Uint8Array(p.data.length);for(let y=0;y<p.height;y++)d.set(p.data.subarray(y*r,y*r+r),(p.height-1-y)*r);p={...p,data:d}}
 return new ImageBitmap(p)
}
// What WebGL reads from a picture, a canvas or an ImageData
G.pixels=s=>{
 if(s.data&&s.width)return s
 if(s._bits)return s._bits
 if(s._ctx){const d=s._ctx.getImageData(0,0,s.width,s.height);return d}
 return {width:s.width||1,height:s.height||1,data:new Uint8Array((s.width||1)*(s.height||1)*4)}
}
function webgl(canvas){
 if(canvas._gl)return canvas._gl
 const g=nativeGL,U8=x=>x instanceof Uint8ClampedArray?new Uint8Array(x.buffer,x.byteOffset,x.length):x
 const dom=x=>x&&typeof x==='object'&&!ArrayBuffer.isView(x)
 const fmt=f=>f>=0x8D94&&f<=0x8D99?0x8D99:0x1908
 Object.assign(g,{
  canvas,drawingBufferColorSpace:'srgb',isContextLost:()=>false,getContextAttributes:()=>({alpha:true,depth:true,stencil:false,antialias:false}),getSupportedExtensions:()=>Object.keys(ext),getExtension:k=>ext[k]??null,
  texImage2D(t,l,i,w,h,b,f,y,d,o){
   if(arguments.length===6){const p=pixels(b);return g._texImage2D(t,l,i,p.width,p.height,0,0x1908,0x1401,U8(p.data),true)}
   if(dom(d)){const p=pixels(d);return g._texImage2D(t,l,i,w,h,0,0x1908,0x1401,U8(p.data),true)}
   g._texImage2D(t,l,i,w,h,b,f,y,o?d.subarray(o):d??null)
  },
  texSubImage2D(t,l,x,y,w,h,f,k,d,o){
   if(arguments.length===7){const p=pixels(f);return g._texSubImage2D(t,l,x,y,p.width,p.height,0x1908,0x1401,U8(p.data),true)}
   if(dom(d)){const p=pixels(d);return g._texSubImage2D(t,l,x,y,w,h,0x1908,0x1401,U8(p.data),true)}
   g._texSubImage2D(t,l,x,y,w,h,f,k,o?d.subarray(o):d)
  },
  texImage3D(t,l,i,w,h,z,b,f,y,d,o){if(dom(d)){const p=pixels(d);return g._texImage3D(t,l,i,w,h,z,0,0x1908,0x1401,U8(p.data),true)}g._texImage3D(t,l,i,w,h,z,b,f,y,o?d.subarray(o):d??null)},
  texSubImage3D(t,l,x,y,q,w,h,z,f,k,d,o){if(dom(d)){const p=pixels(d);return g._texSubImage3D(t,l,x,y,q,w,h,z,0x1908,0x1401,U8(p.data),true)}g._texSubImage3D(t,l,x,y,q,w,h,z,f,k,o?d.subarray(o):d)}
 })
 const ext={EXT_color_buffer_float:{},EXT_color_buffer_half_float:{},OES_texture_float_linear:{},EXT_float_blend:{},
  EXT_texture_filter_anisotropic:{TEXTURE_MAX_ANISOTROPY_EXT:0x84FE,MAX_TEXTURE_MAX_ANISOTROPY_EXT:0x84FF},
  WEBGL_multi_draw:{multiDrawElementsWEBGL:g.multiDrawElementsWEBGL,multiDrawArraysWEBGL:g.multiDrawArraysWEBGL},
  KHR_parallel_shader_compile:{COMPLETION_STATUS_KHR:0x91B1},WEBGL_debug_renderer_info:{UNMASKED_VENDOR_WEBGL:0x9245,UNMASKED_RENDERER_WEBGL:0x9246},
  OES_draw_buffers_indexed:Object.fromEntries(['enableiOES','disableiOES','blendEquationiOES','blendFunciOES','blendEquationSeparateiOES','blendFuncSeparateiOES','colorMaskiOES'].map(k=>[k,g[k]])),
  EXT_clip_control:{clipControlEXT:g.clipControlEXT,LOWER_LEFT_EXT:0x8CA1,UPPER_LEFT_EXT:0x8CA2,NEGATIVE_ONE_TO_ONE_EXT:0x935E,ZERO_TO_ONE_EXT:0x935F,CLIP_ORIGIN_EXT:0x935C,CLIP_DEPTH_MODE_EXT:0x935D}}
 g._resize(canvas.width||1920,canvas.height||1080)
 for(const k of ['width','height']){let v=canvas[k];Object.defineProperty(canvas,k,{configurable:true,get:()=>v,set(x){x=Math.max(1,x|0);if(x===v)return;v=x;g._resize(canvas.width,canvas.height)}})}
 return canvas._gl=g
}
G.WebGL2RenderingContext=class{}
G.Path2D=class{constructor(path){this.path=path;this.ops=[]}}
for(const op of 'arc moveTo lineTo ellipse rect closePath quadraticCurveTo bezierCurveTo addPath roundRect arcTo'.split(' '))G.Path2D.prototype[op]=function(...a){this.ops.push([op,...a])}
G.status=()=>{const [d,t,u,b,x]=glStats();print('   GC '+GC?.frame+' tiles '+GC?.tiles?.loaded+' draws '+d+' tris '+t+' upload '+(u/1e6).toFixed(1)+' MB buffers '+b+' textures '+x+' '+document.body.textContent.replace(/\s+/g,' ').slice(0,90))}
const baked=JSON.parse(G.readText('cache/bake.json')||'{}')
G.bake=(k,fn)=>{if(k in baked)return baked[k];print('not baked: '+k);return fn()}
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
if(loc.searchParams.has('go63'))G.sessionStorage.setItem('go63','1')
