import './wasm.js'
import './store.js'
import {soundTick} from './sound.js'
// The face maker works from photos with tools the console does not have, so the title does not ask for it first
if(!globalThis.framed){localStorage.setItem('county.charPrompt74','1');sessionStorage.setItem('skipPop74','1')}
import * as T from './tree.js'
import {CanvasRenderingContext2D,source} from './canvas.js'
import {sheetFix,extras,frameTick,frameSound,around,openPage} from './page.js'
const G=globalThis,framed=G.framed
const doc=T.document,win=new T.EventTarget();G.win=win
for(const k of ['Event','EventTarget','Node','Text','Element','HTMLElement','SVGElement','DocumentFragment'])G[k]=T[k]
for(const k of ['addEventListener','removeEventListener','dispatchEvent'])G[k]=win[k].bind(win)
const media=()=>Object.assign(new T.EventTarget(),{matches:false,addListener(){},removeListener(){}})
const other=/^page=([\w\/.-]+\.html)&?/.exec(G.queryString||'')
const loc=new URL(framed?framed.url:'https://county.local/'+(other?other[1]:'index.html')+'?'+(G.queryString||'').slice(other?other[0].length:0))
// Leaving the page starts the title again
const leave=u=>{const q=new URL(u,loc.href);const page=q.pathname==='/'?'':q.pathname.slice(1);if(framed||page&&page!=='index.html'&&readText('www/'+page)==null)return print('no page '+q.href);win.dispatchEvent(new Event('pagehide'));G.saveNow();restart((page&&page!=='index.html'?'page='+page+'&':'')+q.search.slice(1))}
Object.assign(loc,{reload:()=>leave(loc.href),assign:leave,replace:leave})
const href=Object.getOwnPropertyDescriptor(URL.prototype,'href');Object.defineProperty(loc,'href',{get:()=>href.get.call(loc),set:leave})
Object.assign(G,{window:G,self:G,document:doc,location:loc,history:{replaceState(){}},screen:{width:1920,height:1080,orientation:{type:'landscape-primary'}},innerWidth:framed?.w||1920,innerHeight:framed?.h||1080,devicePixelRatio:G.outScale||1,matchMedia:media,isSecureContext:true,CSS:{escape:s=>String(s).replace(/[^\w\u0080-\uffff-]/g,c=>'\\'+c),supports:()=>true}})
Object.defineProperty(G,'navigator',{configurable:true,value:{userAgent:'County Native',hardwareConcurrency:3,language:'en-GB',platform:'PS5',getGamepads:()=>framed?framed.up.navigator.getGamepads():pads,maxTouchPoints:0,onLine:true,vibrate(){return true},clipboard:{writeText:async()=>{},readText:async()=>''}}})
const later=f=>setTimeout(f,300)
const pads=[null,null,null,null]
// Called with the state of a controller: number, buttons in the standard order, sticks and triggers
G.padInput=(i,on,bits,lx,ly,rx,ry,l2,r2)=>{
 let p=pads[i];if(!on){if(p){pads[i]=null;p.connected=false;win.dispatchEvent(Object.assign(new Event('gamepaddisconnected'),{gamepad:p}))}return}
 const fresh=!p;if(fresh)p=pads[i]={id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',index:i,connected:true,mapping:'standard',timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,touched:false,value:0})),vibrationActuator:{type:'dual-rumble',playEffect:async(_,o)=>{padRumble(i,o.strongMagnitude||0,o.weakMagnitude||0,o.duration||0);return 'complete'},reset:async()=>padRumble(i,0,0,0)}}
 if(p._b!==bits){p._b=bits;if(loc.search.includes('padlog'))later(()=>print('pad '+bits+' on '+(doc.activeElement?.textContent||'').slice(0,40)+' at '+(clock()/1000|0)))}
 const a=p.axes;a[0]=lx;a[1]=ly;a[2]=rx;a[3]=ry
 for(let k=0;k<18;k++){const b=p.buttons[k],v=k===6?l2:k===7?r2:bits>>k&1;b.value=v;b.pressed=b.touched=v>.12}
 p.timestamp=clock();if(fresh)win.dispatchEvent(Object.assign(new Event('gamepadconnected'),{gamepad:p}))
}
const frames=[]
G.requestAnimationFrame=cb=>frames.push(cb)
G.cancelAnimationFrame=id=>{frames[id-1]=null}
let turn=0
G.frame=t=>{
 soundTick()
 // A browser waits for the first key before it lets a page make a sound. A console title does not.
 if(turn%30===29&&!G.AudioContext.used)win.dispatchEvent(Object.assign(new Event('keydown'),{key:'Unidentified',code:'',keyCode:0}))
 T.newFrame();for(const fn of frames.splice(0))if(fn)fn(t);G.step?.(t);frameTick(t)
 if(!(++turn%15))T.checkSizes()
 T.animate(t);T.flush() // a canvas must be on the page before its picture goes there
 if(other&&turn%10===1&&G.nativeGL.canvas){const r=G.nativeGL.canvas.getBoundingClientRect();if(r.width)G.nativeGL._place(r.left/innerWidth,r.top/innerHeight,r.width/innerWidth,r.height/innerHeight)}
 if(lent&&turn%5===1){const c=lent.canvas,r=c.getBoundingClientRect();if(!c._live&&turn%10===1)lent._end();else if(r.width)lent._place(r.left/innerWidth,r.top/innerHeight,r.width/innerWidth,r.height/innerHeight)}
 for(const c of T.shown){if(!c._live)T.shown.delete(c);else if(c._ctx)pageShow(c._id,c._ctx._cv)}
 T.flush();if(framed)pageFrame()
}
doc.fonts=G.fontSet
doc.hasFocus=()=>true
doc.location=loc
G.HTMLCanvasElement=T.kinds.canvas=class extends T.HTMLElement{
 constructor(t){super(t||'canvas');this._w=300;this._h=150;this._cv=true}
 _set(k,v){super._set(k,v);if(k==='width'||k==='height')this._size(k==='width'?parseInt(v)||0:this._w,k==='height'?parseInt(v)||0:this._h)}
 _size(w,h){this._w=w;this._h=h;if(this._gl)this._gl._resize(w||1,h||1);else this._ctx?._reset()}
 _sync(){if(this._seen)return;this._seen=true;const w=this._a.get('width'),h=this._a.get('height');if(w)this._w=parseInt(w);if(h)this._h=parseInt(h)}
 get width(){this._sync();return this._w}set width(v){this._sync();v=Math.max(0,v|0);if(v===this._w){this._ctx?._reset();return}this._set('width',String(v))}
 get height(){this._sync();return this._h}set height(v){this._sync();v=Math.max(0,v|0);if(v===this._h){this._ctx?._reset();return}this._set('height',String(v))}
 getContext(t){this._sync();if(t==='webgl2')return framed?null:G.nativeGL.canvas&&G.nativeGL.canvas!==this&&G.nativeGL.canvas._live?second(this):webgl(this);return t==='2d'?this._ctx||=new CanvasRenderingContext2D(this):null}
 toDataURL(type='image/png'){const p=pixels(this);return 'data:image/png;base64,'+b64(new Uint8Array(encodePNG(p.data,p.width,p.height)))}
 toBlob(f){const p=pixels(this);f(new Blob([encodePNG(p.data,p.width,p.height)],{type:'image/png'}))}
 captureStream(){return null}
}
G.HTMLImageElement=T.kinds.img=class extends T.HTMLElement{
 constructor(t){super(t||'img');this.complete=true;this._nw=this._nh=0}
 _get(){const v=this._a.get('src');if(this._asked===v||!v)return;this._asked=v;this.complete=false
  this._load=picture(v).then(p=>{this._bits=p;this._nw=p.width;this._nh=p.height;this.complete=true;this.dispatchEvent(new Event('load'))},e=>{this.complete=true;console.warn(String(e));this.dispatchEvent(new Event('error'));throw e});this._load.catch(()=>{})}
 get src(){return this._a.get('src')||''}set src(v){this._set('src',String(v));this._bits=null;this._get()}
 get currentSrc(){return this.src}
 get naturalWidth(){return this._nw}get naturalHeight(){return this._nh}
 get width(){return +(this._a.get('width')||0)||this._nw}set width(v){this._set('width',String(v))}
 get height(){return +(this._a.get('height')||0)||this._nh}set height(v){this._set('height',String(v))}
 decode(){this._get();return this._load||Promise.resolve()}
 addEventListener(t,f,o){super.addEventListener(t,f,o);if(t==='load'||t==='error')this._get()}
 set onload(f){this._ol=f;if(f)this._get()}get onload(){return this._ol}
}
G.Image=class{constructor(w,h){const i=new HTMLImageElement();if(w)i.width=w;if(h)i.height=h;return i}}
const b64=b=>{let s='';for(let i=0;i<b.length;i+=8190)s+=btoa(String.fromCharCode(...b.subarray(i,i+8190)));return s}
G.createImageBitmap=async(b,...a)=>{
 const o=a.length>1?a[4]:a[0];let p=b instanceof Blob?await picture(URL.createObjectURL(b)):{...pixels(b)}
 if(o?.imageOrientation==='flipY'){const r=p.width*4,d=new Uint8Array(p.data.length);for(let y=0;y<p.height;y++)d.set(p.data.subarray(y*r,y*r+r),(p.height-1-y)*r);p={...p,data:d}}
 return new ImageBitmap(p)
}
// The racer and the football on the home console draw their own picture in three dimensions. The world stands still meanwhile, so they borrow its context, and
// their picture goes where their canvas lies: under the page, which is made clear in that place
let lent=null
function second(canvas){
 if(lent)return lent.canvas===canvas?lent:null
 const main=G.nativeGL,own=main.canvas,css=doc.createElement('style'),g=lent=Object.create(main);css.textContent='#stack72,#stack72 .tv72,#stack72 .gl72{background:none!important;box-shadow:none!important}body>*:not(#stack72):not(canvas){visibility:hidden!important}'
 doc.head.append(css);main._lend(true);g.canvas=canvas;g._resize=(w,h)=>main._resize(w,h)
 g._end=()=>{if(lent!==g)return;lent=null;css.remove();main._lend(false);main._resize(own.width||1920,own.height||1080);main._place(0,0,1,1)}
 g.getExtension=k=>k==='WEBGL_lose_context'?{loseContext:g._end}:main.getExtension(k)
 g._resize(canvas.width,canvas.height);return canvas._gl=g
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
 const ext={EXT_color_buffer_float:{},EXT_color_buffer_half_float:{},OES_texture_float_linear:{},EXT_float_blend:{},EXT_texture_compression_bptc:{COMPRESSED_RGBA_BPTC_UNORM_EXT:0x8E8C,COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:0x8E8D},
  EXT_texture_filter_anisotropic:{TEXTURE_MAX_ANISOTROPY_EXT:0x84FE,MAX_TEXTURE_MAX_ANISOTROPY_EXT:0x84FF},
  WEBGL_multi_draw:{multiDrawElementsWEBGL:g.multiDrawElementsWEBGL,multiDrawArraysWEBGL:g.multiDrawArraysWEBGL},
  KHR_parallel_shader_compile:{COMPLETION_STATUS_KHR:0x91B1},WEBGL_debug_renderer_info:{UNMASKED_VENDOR_WEBGL:0x9245,UNMASKED_RENDERER_WEBGL:0x9246},
  OES_draw_buffers_indexed:Object.fromEntries(['enableiOES','disableiOES','blendEquationiOES','blendFunciOES','blendEquationSeparateiOES','blendFuncSeparateiOES','colorMaskiOES'].map(k=>[k,g[k]])),
  EXT_clip_control:{clipControlEXT:g.clipControlEXT,LOWER_LEFT_EXT:0x8CA1,UPPER_LEFT_EXT:0x8CA2,NEGATIVE_ONE_TO_ONE_EXT:0x935E,ZERO_TO_ONE_EXT:0x935F,CLIP_ORIGIN_EXT:0x935C,CLIP_DEPTH_MODE_EXT:0x935D}}
 g.INVALID_INDEX=0xffffffff;if(other)watchGL(g)
 g._resize(canvas.width||1920,canvas.height||1080)
 return canvas._gl=g
}
// The character maker asks the drawing state back when it turns what it shows into a model for the game
function watchGL(g){
 const none={at:{}};let va=none,ab=null;const sizes=new WeakMap(),on=(k,f)=>{const was=g[k];g[k]=function(...a){f(...a);return was.apply(this,a)}},A=i=>va.at[i]||={on:false,d:0}
 const of=new WeakMap();on('bindVertexArray',v=>{if(!v)va=none;else{if(!of.has(v))of.set(v,{at:{}});va=of.get(v)};bound[0x85B5]=v||null})
 // What is bound comes back as the object that was bound, not as its number
 const bound={0x85B5:null,0x8CA6:null,0x8CAA:null},ask=g.getParameter;on('bindFramebuffer',(t,f)=>{if(t!==0x8CA8)bound[0x8CA6]=f||null;if(t!==0x8CA9)bound[0x8CAA]=f||null});g.getParameter=function(k){return k in bound?bound[k]:ask.call(this,k)}
 on('bindBuffer',(t,b)=>{if(t===g.ARRAY_BUFFER)ab=b;held[t]=b});const held={}
 on('bufferData',(t,d)=>{const b=held[t];if(b)sizes.set(b,typeof d==='number'?d:d.byteLength)})
 on('enableVertexAttribArray',i=>{A(i).on=true});on('disableVertexAttribArray',i=>{A(i).on=false});on('vertexAttribDivisor',(i,d)=>{A(i).d=d})
 on('vertexAttribPointer',(i,n,t,z,s,o)=>Object.assign(A(i),{b:ab,n,t,z,s,o,int:false}));on('vertexAttribIPointer',(i,n,t,s,o)=>Object.assign(A(i),{b:ab,n,t,z:false,s,o,int:true}))
 const K={[g.VERTEX_ATTRIB_ARRAY_ENABLED=0x8622]:a=>a.on,[g.VERTEX_ATTRIB_ARRAY_SIZE=0x8623]:a=>a.n,[g.VERTEX_ATTRIB_ARRAY_STRIDE=0x8624]:a=>a.s,[g.VERTEX_ATTRIB_ARRAY_TYPE=0x8625]:a=>a.t,[g.VERTEX_ATTRIB_ARRAY_NORMALIZED=0x886A]:a=>!!a.z,[g.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING=0x889F]:a=>a.b,[g.VERTEX_ATTRIB_ARRAY_INTEGER=0x88FD]:a=>a.int,[g.VERTEX_ATTRIB_ARRAY_DIVISOR=0x88FE]:a=>a.d}
 g.VERTEX_ATTRIB_ARRAY_POINTER=0x8645;g.BUFFER_SIZE=0x8764;g.getVertexAttrib=(i,k)=>K[k]?.(A(i))??null;g.getVertexAttribOffset=i=>A(i).o||0;g.getBufferParameter=t=>sizes.get(held[t])||0
}
G.WebGL2RenderingContext=class{}
G.status=()=>{const q=auSpent();print('   sound '+q[0].toFixed(1)+'% of a core, longest '+q[1].toFixed(2)+' ms, '+q[2]+' nodes, '+q[3]+' playing');const [d,t,u,b,x]=glStats();print('   GC '+G.GC?.frame+' tiles '+G.GC?.tiles?.loaded+' draws '+d+' tris '+t+' upload '+(u/1e6).toFixed(1)+' MB buffers '+b+' textures '+x+' page '+pageSpent().map(v=>(v/1000).toFixed(1)).join('/')+' ms, asked '+(G.boxAsks||0));G.boxAsks=0}
const baked=JSON.parse(G.readText('cache/bake.json')||'{}')
G.bake=(k,fn)=>{if(k in baked)return baked[k];print('not baked: '+k);return fn()}
G.restoreNet=(u,Net,Index,Grid,Coast)=>{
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
 u.bridges56=data.bridges;u.coastRoads=Object.setPrototypeOf(data.coast,Coast.prototype)
 return d
}
G.Option=class{constructor(text='',value=text,def=false,sel=false){const o=doc.createElement('option');o.textContent=text;o.value=value;if(sel)o.selected=true;return o}}
G.HTMLMediaElement=G.Audio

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
G.frameSound=frameSound
// Fonts and the page itself
const font=(n,f,w=0,i=false)=>{const b=readFile(f);if(b)uiFont(n,w,i,b);else print('no font '+f)}
if(!framed){
for(const [n,f,w,i] of [['GCSans','gcsans-latin-ext'],['GCSans','gcsans-latin'],['GCDisplay','gcdisplay-latin-ext'],['GCDisplay','gcdisplay-latin'],['RG','rg',800,true],['Publican','pub',700],['Dead65','dead',400],['Scrawl65','scrawl',400]])font(n,'www/fonts/'+f+'.woff2',w,i)
for(const s of ['normal','italic'])for(const l of ['latin-ext','latin'])font('Roboto','fonts/roboto-'+l+'-'+s+'.ttf',0,s==='italic')
font('Mono','fonts/mono.ttf');font('Symbols','fonts/symbols.ttf',400);font('Math','fonts/math.ttf',400);font('Signs','fonts/signs.ttf',400);font('Emoji','fonts/emoji-colour.ttf',400);font('Line Emoji','fonts/emoji-line.ttf')
}
if(framed){
 around();G.closeRealm=()=>{frames.length=0;G.AudioContext.closeAll?.();pageStop()}
 G.sizeRealm=(w,h)=>{G.innerWidth=G.visualViewport.width=w;G.innerHeight=G.visualViewport.height=h;pageSize(w,h);win.dispatchEvent(new Event('resize'))}
 pageStart(extras,innerWidth,innerHeight,loc.pathname.slice(1))
}else if(other){
 // Another page of the game, such as the character maker
 pageStart(extras+'html,body,#app,#stage{background:transparent!important}'
  // Reading a face from a photo needs a camera or a gallery, which the console does not give a title
  +'.big .main,.big+.note{display:none!important}',innerWidth,innerHeight,other[1]);G.startPage=()=>openPage(readText('www/'+other[1]))
}else{
 doc.body.innerHTML='<div id="boot">Loading…</div><div id="hud"></div>'
 // The game's own canvas lies under the page here
 pageStart(sheetFix(readText('www/hud.css'))+'html,body{background:transparent!important}'+extras,innerWidth,innerHeight,'index.html')
}
