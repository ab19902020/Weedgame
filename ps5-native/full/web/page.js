// A whole HTML document in this script realm: the character maker, or a game inside an iframe of the main page.
import * as T from './tree.js'
const G=globalThis,doc=T.document
// SVG icons take fill and stroke from the style sheet. The page thread reads them from properties of its own.
export const sheetFix=s=>s.replace(/@font-face\s*{[^}]*}/g,'').replace(/([{;]\s*)(fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|stroke-dasharray)\s*:\s*([^;}]*)/g,(m,a,k,v)=>a+k+':'+v+';--svg-'+k+':'+v)
export const extras='[data-prompt]{color:#93a5ad!important}'
 // A drop-down shows the option chosen; the controller steps through the rest
 +'select{display:inline-flex;align-items:center}select option{display:none!important}select option[data-on]{display:block!important;color:inherit;background:none;white-space:nowrap}'
T.hooks.sheet=sheetFix
const fileOf=u=>{const x=new URL(u,location.href);return x.origin===location.origin?'www'+decodeURIComponent(x.pathname):null}
// Runs a script element once. Scripts made later by the page itself come here too, when they enter the document
async function run(s){
 if(s._ran)return;s._ran=true
 const t=(s._a.get('type')||'').toLowerCase(),src=s._a.get('src');if(t&&t!=='module'&&!/javascript|ecmascript/.test(t))return
 try{
  if(t==='module'){await runModule(src?fileOf(src):(()=>{throw Error('inline module')})());s.dispatchEvent(new T.Event('load'));return}
  let code=s.textContent;if(src){const f=fileOf(src);code=f&&readText(f);if(code==null)throw Error('no script '+src)}
  const was=doc.currentScript;doc.currentScript=s;try{runScript(code,src||'inline '+(s._a.get('id')||code.trim().slice(0,30).replace(/\s+/g,' ')))}finally{doc.currentScript=was}
  if(src)s.dispatchEvent(new T.Event('load'))
 }catch(e){console.error(e);if(src)s.dispatchEvent(new T.Event('error'));else G.win.dispatchEvent(new ErrorEvent('error',{error:e,message:String(e)}))}
}
T.hooks.script=s=>{if(T.hooks.open)Promise.resolve().then(()=>run(s))}
export async function openPage(text){
 doc.readyState='loading';const scripts=[];let inHead=true
 doc.addEventListener('click',e=>{const f=e.target;if(f?.localName==='textarea'||f?.localName==='input'&&/^(|text|search|number|email|password|tel|url)$/.test(f.type))letters(f)})
 const style=l=>{const f=fileOf(l._a.get('href')||''),css=f&&readText(f);const s=doc.createElement('style');s.textContent=css||'';return s}
 const swap=n=>{for(const c of [...(n.childNodes||[])])if(c.localName==='link'&&/stylesheet/.test(c._a.get('rel')||''))c.replaceWith(style(c));else swap(c)}
 const place=n=>{
  if(n.localName==='html'){for(const [k,v] of n._a)doc.documentElement.setAttribute(k,v);for(const c of [...n.childNodes])place(c);return}
  if(n.localName==='head'){for(const c of [...n.childNodes])doc.head.append(c);inHead=false;return}
  if(n.localName==='body'){inHead=false;for(const [k,v] of n._a)doc.body.setAttribute(k,v);for(const c of [...n.childNodes])doc.body.append(c);return}
  if(n.nodeType===3&&!n._s.trim())return
  if(inHead&&!/^(script|style|link|meta|title|base)$/.test(n.localName))inHead=false
  ;(inHead?doc.head:doc.body).append(n)
 }
 const root=doc.createElement('div');root.append(...T.parse(text));swap(root)
 for(const n of [...root.childNodes])place(n)
 const title=doc.querySelector('title');if(title)doc.title=title.textContent
 for(const s of doc.querySelectorAll('script'))scripts.push(s)
 T.hooks.open=true
 for(const s of scripts)await run(s)
 doc.readyState='interactive';doc.dispatchEvent(new T.Event('DOMContentLoaded',{bubbles:true}))
 await new Promise(ok=>setTimeout(ok))
 doc.readyState='complete';doc.dispatchEvent(new T.Event('readystatechange'));G.win.dispatchEvent(new T.Event('load'))
}
// ---- pages inside the page -----
const frames=new Map();let made=0
const origin='https://county.local'
T.kinds.iframe=G.HTMLIFrameElement=class extends T.HTMLElement{
 get contentWindow(){return this._win||null}get contentDocument(){return this._win?.document||null}
 get src(){return this._a.get('src')||''}set src(v){this._set('src',String(v));this._start()}
 get srcdoc(){return this._a.get('srcdoc')||''}set srcdoc(v){this._doc=String(v);this._start()}
 _start(){if(!this._live||this._asked)return;if(this._doc==null&&!this._a.get('src'))return;this._asked=true;setTimeout(()=>this._live&&open(this))}
 focus(o){super.focus(o)}
}
T.hooks.frame=(n,on)=>{if(on)n._start();else if(n._win){const w=n._win;n._win=null;n._asked=false;frames.delete(n);try{w.dispatchEvent(new w.Event('pagehide'))}catch(e){console.error(e)}w.closeRealm()}}
const sizeOf=n=>{const b=n.getBoundingClientRect();return [Math.max(1,Math.round(b.width)),Math.max(1,Math.round(b.height))]}
function open(n){
 const [w,h]=sizeOf(n),url=n._doc!=null?new URL('index.html',location.href).href:new URL(n._a.get('src'),location.href).href
 const text=n._doc??readText(fileOf(url));if(text==null)return console.warn('no page '+url)
 const win=frameOpen(++made,n._id,{up:G,url,w,h,element:n});n._win=win;n._size=w+'x'+h;frames.set(n,win)
 win.openPage(text).then(()=>{if(n._win===win)n.dispatchEvent(new T.Event('load'))},e=>console.error(e))
}
let turn=0
// The frames inside live by the clock of the page around them
export function frameTick(t){
 if(!frames.size)return;const look=!(++turn%15)
 for(const [n,w] of frames){if(look){const [a,b]=sizeOf(n),z=a+'x'+b;if(z!==n._size&&a>1){n._size=z;w.sizeRealm(a,b)}}
  try{w.tickTimers();w.frame(t)}catch(e){console.error(e)}}
}
export const frameSound=id=>{for(const w of frames.values())if(w.soundOver(id))return true}
// What the code inside sees of the window around it
export function around(){
 const f=G.framed,up=f.up
 const parent={postMessage(data){setTimeout(()=>{const e=new up.MessageEvent('message',{data,origin});e.source=G;up.dispatchEvent(e)})},location:{href:up.location.href,origin},get document(){return up.document},focus(){}}
 G.parent=G.top=parent;G.frameElement=f.element
}
G.postMessage=(data)=>setTimeout(()=>{const e=new MessageEvent('message',{data,origin});e.source=G.parent;G.win.dispatchEvent(e)})
G.openPage=openPage
// ---- letters and figures without a keyboard, for pages that bring none of their own -----
let board=null
function letters(f){
 board?.remove();let up=!f.value;const num=f.type==='number'||f.inputMode==='numeric',rows=num?['123','456','789','0.']:['1234567890','qwertyuiop',"asdfghjkl'",'zxcvbnm-.!']
 const e=board=doc.createElement('div');e.style.cssText='position:fixed;left:50%;bottom:4%;transform:translateX(-50%);z-index:2147483000;background:#14161cf5;border:1px solid #ffffff40;border-radius:12px;padding:12px;display:grid;gap:6px;font:600 20px GCSans,system-ui,sans-serif;color:#fff'
 const key=(t,w)=>'<button type="button" data-key="'+t+'" style="min-width:'+(w||48)+'px;height:46px;padding:0 10px;border:1px solid #ffffff30;border-radius:7px;background:#2a2e3a;color:#fff;font:inherit;text-transform:none">'+({space:'Space',del:'⌫',ok:'OK',up:'Aa'}[t]||t)+'</button>'
 const draw=()=>{const now=doc.activeElement?.dataset?.key;e.innerHTML='<output style="display:block;min-height:26px;padding:2px 6px;background:none;color:#fff">'+(f.value?f.value.replace(/&/g,'&amp;').replace(/</g,'&lt;'):'<i style="opacity:.5">'+(f.placeholder||'')+'</i>')+'</output>'+rows.map(r=>'<div style="display:flex;gap:6px;justify-content:center">'+[...r].map(c=>key(up?c.toUpperCase():c)).join('')+'</div>').join('')+'<div style="display:flex;gap:6px;justify-content:center">'+(num?'':key('up',70)+key('space',220))+key('del',70)+key('ok',110)+'</div>'
  const b=[...e.querySelectorAll('button')];(b.find(x=>x.dataset.key.toLowerCase()===(now||'').toLowerCase())||b.find(x=>/^[g5]$/i.test(x.dataset.key)))?.focus()}
 const put=v=>{let p=Object.getPrototypeOf(f),d;while(p&&!(d=Object.getOwnPropertyDescriptor(p,'value')))p=Object.getPrototypeOf(p);d.set.call(f,v);f.dispatchEvent(new T.Event('input',{bubbles:true}))}
 for(const n of ['pointerdown','pointerup','mousedown'])e.addEventListener(n,v=>v.stopPropagation())
 e.addEventListener('click',v=>{v.stopPropagation();const k=v.target.closest('button')?.dataset.key;if(!k)return
  if(k==='ok'){e.remove();board=null;f.dispatchEvent(new T.Event('change',{bubbles:true}));f.focus();return}
  if(k==='up')up=!up;else if(k==='del')put(f.value.slice(0,-1));else if(!(+f.maxLength>0&&f.value.length>=+f.maxLength)){put(f.value+(k==='space'?' ':k));if(k!=='space')up=false}draw()})
 const near=f.closest('#sheet,[role=dialog]')||doc.body;near.append(e);draw()
}
