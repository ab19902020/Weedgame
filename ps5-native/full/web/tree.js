// The page as the game's code sees it: elements, selectors, events and measurements. Changes to what is on the page go to the native page thread.
const G=globalThis
export class EventTarget{
 addEventListener(t,f,o){
  if(!f)return
  const c=o===true||!!o?.capture,L=(this._on||=new Map()).get(t)||[]
  if(L.some(l=>l.f===f&&l.c===c))return
  const l={f,c,once:!!o?.once};this._on.set(t,[...L,l])
  o?.signal?.addEventListener('abort',()=>this.removeEventListener(t,f,o))
 }
 removeEventListener(t,f,o){const c=o===true||!!o?.capture,L=this._on?.get(t);if(L)this._on.set(t,L.filter(l=>l.f!==f||l.c!==c))}
 dispatchEvent(e){
  e.target=this;const path=[this]
  if(this instanceof Node){for(let n=this.parentNode;n;n=n.parentNode)path.push(n);if(path[path.length-1]===document)path.push(G.win)}
  e._path=path
  for(let i=path.length-1;i>0&&!e._stop;i--)fire(path[i],e,1)
  if(!e._stop)fire(this,e,1,2)
  if(!e._stop)fire(this,e,0,2)
  if(e.bubbles)for(let i=1;i<path.length&&!e._stop;i++)fire(path[i],e,0)
  e.currentTarget=null;e.eventPhase=0
  return !e.defaultPrevented
 }
}
function fire(n,e,capture,phase){
 e.currentTarget=n===G.win?G:n;e.eventPhase=phase||(capture?1:3)
 const L=n._on?.get(e.type)
 if(L)for(const l of L){if(l.c!==!!capture||e._now)continue;if(l.once)n.removeEventListener(e.type,l.f,l.c);guard(()=>typeof l.f==='function'?l.f.call(e.currentTarget,e):l.f.handleEvent(e))}
 if(!capture&&!e._now){const f=(n===G.win?G:n)['on'+e.type]||n._a?.has('on'+e.type)&&inline(n,e.type);if(typeof f==='function')guard(()=>{if(f.call(e.currentTarget,e)===false)e.preventDefault()})}
}
// Handlers written in the page's own text
function inline(n,t){const s=n._a.get('on'+t),m=n._in||=new Map();let h=m.get(t);if(!h||h.s!==s)m.set(t,h={s,f:new Function('event',s)});return h.f}
function guard(f){try{f()}catch(x){console.error(x);if(G.win?._on?.get('error')?.length&&!guard.in){guard.in=true;try{G.win.dispatchEvent(new ErrorEvent('error',{error:x,message:String(x)}))}finally{guard.in=false}}}}
export class Event{
 constructor(type,o){this.type=String(type);this.bubbles=this.cancelable=this.defaultPrevented=false;if(o)for(const k in o)this[k]=o[k];this.target??=null;this.currentTarget=null;this.timeStamp=clock();this.isTrusted=!!o?.isTrusted}
 preventDefault(){if(this.cancelable)this.defaultPrevented=true}
 stopPropagation(){this._stop=true}
 stopImmediatePropagation(){this._stop=this._now=true}
 composedPath(){return this._path||[]}
 get srcElement(){return this.target}
}
for(const k of ['CustomEvent','UIEvent','ErrorEvent','MessageEvent','PromiseRejectionEvent','StorageEvent','FocusEvent','InputEvent','ProgressEvent','PopStateEvent','SubmitEvent'])G[k]={[k]:class extends Event{}}[k]
G.KeyboardEvent=class extends Event{getModifierState(){return false}}
G.MouseEvent=class extends Event{constructor(t,o){super(t,o);for(const k of ['clientX','clientY','button','buttons','movementX','movementY','detail'])this[k]??=0;this.pageX=this.x=this.clientX;this.pageY=this.y=this.clientY}getModifierState(){return false}}
G.PointerEvent=class extends MouseEvent{constructor(t,o){super(t,o);this.pointerId??=1;this.pointerType??='mouse';this.isPrimary??=true}getCoalescedEvents(){return [this]}}
G.WheelEvent=class extends MouseEvent{};G.TouchEvent=class extends Event{}

// What web/page.js adds: style sheets to rewrite, scripts to run, pages inside the page
export const hooks={sheet:s=>s,script(){},frame(){},open:false}
// ---- what goes to the page thread -----
let out=[],seq=3,version=0
const SEP='\x01'
export const flush=()=>{if(out.length){pageOps(out.join('\x02'));out=[]}}
const emit=(...a)=>{out.push(a.join(SEP));version++}
export const newFrame=()=>{version++}
const byId=new Map(),live=new Map()
const SVG='http://www.w3.org/2000/svg'
const clean=s=>s.includes('\x01')||s.includes('\x02')?s.replace(/[\x01\x02]/g,''):s
const src=v=>v.startsWith('blob:')?blobData(v):v

// ---- watchers -----
const watchers=new Set();let telling=false
function told(target,rec){
 if(!watchers.size)return
 for(const w of watchers)for(const {t,o} of w.on){
  if(!o[rec.type])continue
  if(t!==target&&!(o.subtree&&(t===document.body&&target._live||t.contains(target))))continue
  if(rec.type==='attributes'&&o.attributeFilter&&!o.attributeFilter.includes(rec.attributeName))continue
  w.q.push({target,addedNodes:[],removedNodes:[],...rec});break
 }
 if(!telling){telling=true;Promise.resolve().then(()=>{telling=false;for(const w of [...watchers])if(w.q.length){const q=w.q;w.q=[];guard(()=>w.f(q,w))}})}
}
G.MutationObserver=class{
 constructor(f){this.f=f;this.on=[];this.q=[]}
 observe(t,o){o={...o};if(o.attributeFilter||o.attributeOldValue)o.attributes=true;this.on=this.on.filter(x=>x.t!==t);this.on.push({t,o});watchers.add(this)}
 disconnect(){watchers.delete(this);this.on=[];this.q=[]}
 takeRecords(){const q=this.q;this.q=[];return q}
}
const sized=new Set()
G.ResizeObserver=class{
 constructor(f){this.f=f;this.m=new Map()}
 observe(t){this.m.set(t,null);sized.add(this)}
 unobserve(t){this.m.delete(t)}
 disconnect(){this.m.clear();sized.delete(this)}
}
// Looks at watched sizes now and then, as each look waits for the layout
export function checkSizes(){for(const r of sized){const L=[];for(const [t,was] of r.m){const b=box(t),now=b[8]+'x'+b[9];if(now!==was){r.m.set(t,now);L.push({target:t,contentRect:new DOMRect(0,0,b[8],b[9])})}}if(L.length)guard(()=>r.f(L,r))}}

// ---- the tree -----
export class Node extends EventTarget{
 constructor(type){super();this.nodeType=type;this.parentNode=null;this._live=false;this._id=0}
 get parentElement(){const p=this.parentNode;return p&&p.nodeType===1?p:null}
 get isConnected(){return this._live}
 get ownerDocument(){return document}
 get nextSibling(){const L=this.parentNode?.childNodes;return L?L[L.indexOf(this)+1]||null:null}
 get previousSibling(){const L=this.parentNode?.childNodes;return L?L[L.indexOf(this)-1]||null:null}
 contains(n){for(;n;n=n.parentNode)if(n===this)return true;return false}
 getRootNode(){let n=this;while(n.parentNode)n=n.parentNode;return n}
 remove(){if(this.parentNode)detach(this)}
 before(...L){const p=this.parentNode;if(p)for(const n of nodes(L))p.insertBefore(n,this)}
 after(...L){const p=this.parentNode,at=this.nextSibling;if(p)for(const n of nodes(L))p.insertBefore(n,at)}
 replaceWith(...L){this.before(...L);this.remove()}
 compareDocumentPosition(n){if(this.contains(n))return 20;if(n.contains(this))return 10;const up=x=>{const L=[];for(;x;x=x.parentNode)L.unshift(x);return L},a=up(this),b=up(n);let i=0;while(a[i]===b[i])i++;const k=a[i-1].childNodes;return k.indexOf(a[i])<k.indexOf(b[i])?4:2}
}
const nodes=L=>L.flatMap(n=>n instanceof Node?n.nodeType===11?[...n.childNodes]:[n]:[new Text(String(n))])
export class Text extends Node{
 constructor(s=''){super(3);this._s=String(s)}
 get nodeName(){return '#text'}
 get data(){return this._s}
 _out(){return clean(this.parentNode?.localName==='style'?hooks.sheet(this._s):this._s)}
 set data(v){v=String(v??'');if(v===this._s)return;this._s=v;if(this._live)emit('X',this._id,this._out());told(this,{type:'characterData'})}
 get nodeValue(){return this._s}set nodeValue(v){this.data=v}
 get textContent(){return this._s}set textContent(v){this.data=v}
 get length(){return this._s.length}
 cloneNode(){return new Text(this._s)}
}
function detach(n){
 const p=n.parentNode,L=p.childNodes,i=L.indexOf(n);L.splice(i,1);p._kids=null;n.parentNode=null
 if(n._live){const ids=[];down(n,ids);emit('D',ids[0],ids.slice(1).join(','))}
 told(p,{type:'childList',removedNodes:[n]})
}
function down(n,ids){
 ids.push(n._id);live.delete(n._id);n._live=false;n._id=0
 if(n.nodeType===1){const id=n._a.get('id');if(id)unindex(id,n);if(n===focused)focused=null;if(n.localName==='iframe')hooks.frame(n,false);for(const c of n.childNodes)down(c,ids)}
}
const index=(id,n)=>{const L=byId.get(id);if(L)L.push(n);else byId.set(id,[n])}
const unindex=(id,n)=>{const L=byId.get(id);if(!L)return;const i=L.indexOf(n);if(i>=0)L.splice(i,1);if(!L.length)byId.delete(id)}
function up(n){
 n._live=true;const id=n._id=++seq;live.set(id,n)
 if(n.nodeType===3){emit('T',id,n._out());return}
 const own=n._a.get('id');if(own)index(own,n)
 if(n._sty)n._a.set('style',n._sty.cssText)
 let s='E'+SEP+id+SEP+n.localName+SEP+(n._svg?1:0)
 for(const [k,v] of n._a)s+=SEP+k+SEP+clean(k==='src'||k==='href'?src(v):v)
 out.push(s);version++
 if(n._value!=null&&n.localName!=='select'||n._a.has('placeholder'))field(n)
 for(const c of n.childNodes){up(c);emit('I',c._id,id,0)}
 if(n.localName==='select')pick(n)
 if(n._cv)shown.add(n)
 if(n.localName==='script')hooks.script(n);else if(n.localName==='iframe')hooks.frame(n,true)
}
// What a text field shows: its value, or its prompt in grey while it is empty
function field(n){const v=String(n._value??n._a.get('value')??''),p=v?'':n._a.get('placeholder')||'';emit('A',n._id,'value',clean(v||p));emit(p?'A':'R',n._id,'data-prompt','')}
// Marks the chosen option of a drop-down for the page
function pick(s){if(!s?._live)return;const L=s.options,k=s.selectedIndex;L.forEach((o,i)=>{if(o._on!==(i===k)||o._onId!==o._id){o._on=i===k;o._onId=o._id;emit(o._on?'A':'R',o._id,'data-on','')}})}
export const shown=new Set()
function insert(p,n,at){
 if(n.nodeType===11){for(const c of [...n.childNodes])insert(p,c,at);return n}
 if(n===at)return n
 if(n.parentNode)detach(n)
 const L=p.childNodes;if(at){const i=L.indexOf(at);if(i<0)throw new Error('not a child');L.splice(i,0,n)}else L.push(n)
 p._kids=null;n.parentNode=p
 if(p._live){up(n);emit('I',n._id,p._id,at?at._id:0)}
 if(n.localName==='option')pick(p.localName==='select'?p:p.closest?.('select'))
 told(p,{type:'childList',addedNodes:[n]});return n
}
class Parent extends Node{
 constructor(t){super(t);this.childNodes=[];this._kids=null}
 get children(){return this._kids||=this.childNodes.filter(n=>n.nodeType===1)}
 get childElementCount(){return this.children.length}
 get firstChild(){return this.childNodes[0]||null}
 get lastChild(){return this.childNodes[this.childNodes.length-1]||null}
 get firstElementChild(){return this.children[0]||null}
 get lastElementChild(){return this.children[this.children.length-1]||null}
 hasChildNodes(){return this.childNodes.length>0}
 appendChild(n){return insert(this,n,null)}
 insertBefore(n,at){return insert(this,n,at||null)}
 removeChild(n){if(n.parentNode!==this)throw new Error('not a child');detach(n);return n}
 replaceChild(n,old){insert(this,n,old);detach(old);return old}
 append(...L){for(const n of nodes(L))insert(this,n,null)}
 prepend(...L){const at=this.firstChild;for(const n of nodes(L))insert(this,n,at)}
 replaceChildren(...L){const N=nodes(L);while(this.childNodes.length)detach(this.lastChild);for(const n of N)insert(this,n,null)}
 querySelector(s){return find(this,s,true)}
 querySelectorAll(s){return find(this,s,false)}
 getElementsByClassName(s){return this.querySelectorAll('.'+s.trim().split(/\s+/).join('.'))}
 getElementsByTagName(s){return this.querySelectorAll(s)}
 get textContent(){let s='';for(const c of this.childNodes)s+=c.textContent;return s}
 set textContent(v){
  v=v==null?'':String(v);const L=this.childNodes
  if(L.length===1&&L[0].nodeType===3&&v!==''){L[0].data=v;return}
  if(!L.length&&v==='')return
  while(L.length)detach(L[L.length-1])
  if(v!=='')insert(this,new Text(v),null)
 }
}
class Classes{
 constructor(e){this.e=e;this.s=null}
 get set(){return this.s||=new Set((this.e._a.get('class')||'').split(/\s+/).filter(Boolean))}
 put(){const s=this.s;this.e._set('class',[...s].join(' '));this.s=s}
 add(...L){const s=this.set;let n=0;for(const c of L)if(!s.has(c)){s.add(c);n++}if(n)this.put()}
 remove(...L){const s=this.set;let n=0;for(const c of L)if(s.delete(c))n++;if(n)this.put()}
 toggle(c,on){const s=this.set,had=s.has(c);if(on===undefined)on=!had;if(!on===!had)return had;if(on)s.add(c);else s.delete(c);this.put();return !!on}
 contains(c){return this.set.has(c)}
 replace(a,b){const s=this.set;if(!s.delete(a))return false;s.add(b);this.put();return true}
 get length(){return this.set.size}get value(){return this.e.className}item(i){return [...this.set][i]??null}
 [Symbol.iterator](){return this.set.values()}forEach(f){this.set.forEach(f)}toString(){return this.e.className}
}
const dash=k=>k.startsWith('webkit')?'-'+k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase()):k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())
class Style{
 constructor(e,text){this._e=e;this._m=new Map();if(text)this._read(text)}
 _read(t){let d=0,q='',at=0;const put=s=>{const i=s.indexOf(':');if(i<0)return;const k=s.slice(0,i).trim();if(k)this._m.set(k.startsWith('--')?k:k.toLowerCase(),s.slice(i+1).trim())}
  for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c===q)q=''}else if(c==='"'||c==="'")q=c;else if(c==='(')d++;else if(c===')')d--;else if(c===';'&&d<=0){put(t.slice(at,i));at=i+1}}put(t.slice(at))}
 getPropertyValue(k){return (this._m.get(k)||'').replace(/\s*!important$/,'')}
 setProperty(k,v,p){
  v=v==null?'':String(v);if(v&&p)v+=' !important'
  if((this._m.get(k)||'')===v)return
  if(v)this._m.set(k,v);else this._m.delete(k)
  const e=this._e;if(e._live)p?emit('A',e._id,'style',clean(this.cssText)):emit('S',e._id,k,clean(v))
  told(e,{type:'attributes',attributeName:'style'})
 }
 removeProperty(k){const v=this.getPropertyValue(k);this.setProperty(k,'');return v}
 get cssText(){let s='';for(const [k,v] of this._m)s+=k+':'+v+';';return s}
 set cssText(t){t=String(t);if(this._txt===t&&this._was===this.cssText)return;this._m.clear();this._read(t);this._txt=t;this._was=this.cssText;const e=this._e;if(e._live)emit('A',e._id,'style',clean(this._was));told(e,{type:'attributes',attributeName:'style'})}
 get length(){return this._m.size}
}
for(const k of 'display visibility opacity transform transformOrigin position left right top bottom inset width height minWidth maxWidth minHeight maxHeight margin marginLeft marginRight marginTop marginBottom padding paddingLeft paddingRight paddingTop paddingBottom background backgroundImage backgroundColor backgroundPosition backgroundSize backgroundRepeat color border borderColor borderWidth borderStyle borderRadius borderLeft borderRight borderTop borderBottom borderLeftColor borderBottomColor borderTopColor outline boxShadow textShadow filter backdropFilter clipPath mask maskImage zIndex overflow overflowX overflowY pointerEvents cursor animation animationName animationDuration animationDelay animationPlayState animationTimingFunction animationIterationCount transition transitionDuration transitionDelay transitionProperty font fontSize fontFamily fontWeight fontStyle fontVariationSettings letterSpacing lineHeight textAlign textTransform textDecoration textOverflow whiteSpace wordBreak flex flexDirection flexWrap flexGrow flexShrink flexBasis gap rowGap columnGap alignItems alignContent alignSelf justifyContent justifyItems justifySelf order grid gridTemplate gridTemplateColumns gridTemplateRows gridColumn gridRow gridArea float clear objectFit objectPosition aspectRatio userSelect webkitUserSelect touchAction willChange mixBlendMode isolation contain content fillRule fill stroke strokeWidth strokeDasharray strokeDashoffset scrollBehavior scrollSnapType resize appearance verticalAlign perspective rotate scale translate tableLayout listStyle accentColor caretColor imageRendering boxSizing'.split(' ')){
 const d=dash(k);Object.defineProperty(Style.prototype,k,{get(){return this.getPropertyValue(d)},set(v){this.setProperty(d,v)}})}
G.CSSStyleDeclaration=Style
G.DOMRect=class{constructor(x=0,y=0,w=0,h=0){this.x=this.left=x;this.y=this.top=y;this.width=w;this.height=h;this.right=x+w;this.bottom=y+h}}
G.DOMRectReadOnly=DOMRect
const zero=new Array(14).fill(0)
function box(e){if(!e._live)return zero;if(e._bv===version)return e._b;flush();e._b=pageBox(e._id);e._bv=version;G.boxAsks=(G.boxAsks||0)+1;return e._b}
let focused=null
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
const VOID=new Set('area base br col embed hr img input link meta source track wbr'.split(' '))
function html(n){
 if(n.nodeType===3)return esc(n._s)
 let s='<'+n.localName;if(n._sty)n._a.set('style',n._sty.cssText)
 for(const [k,v] of n._a)s+=' '+k+'="'+v.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"'
 return VOID.has(n.localName)?s+'>':s+'>'+n.childNodes.map(html).join('')+'</'+n.localName+'>'
}
export class Element extends Parent{
 constructor(tag,svg){super(1);this.localName=tag;this._svg=!!svg;this._a=new Map();this._sty=null}
 get tagName(){return this._svg?this.localName:this.localName.toUpperCase()}
 get nodeName(){return this.tagName}
 get namespaceURI(){return this._svg?SVG:'http://www.w3.org/1999/xhtml'}
 // every attribute goes through here
 _set(k,v){
  const was=this._a.get(k);if(was===v)return
  if(k==='id'&&this._live){if(was)unindex(was,this);index(v,this)}
  this._a.set(k,v);if(k==='class'&&this._cls)this._cls.s=null
  if(this._live)emit('A',this._id,k,clean(k==='src'||k==='href'?src(v):v))
  told(this,{type:'attributes',attributeName:k,oldValue:was??null})
 }
 getAttribute(k){if(k==='style'&&this._sty)return this._sty.cssText;return this._a.get(k)??null}
 setAttribute(k,v){v=String(v);if(k==='style')this.style.cssText=v;else if(k==='src'&&this._src)this.src=v;else this._set(k,v)}
 setAttributeNS(_,k,v){this.setAttribute(k,v)}
 hasAttribute(k){return this._a.has(k)||k==='style'&&!!this._sty?._m.size}
 getAttributeNames(){return [...this._a.keys()]}
 get attributes(){return [...this._a].map(([name,value])=>({name,value}))}
 removeAttribute(k){
  if(k==='style'&&this._sty){this._sty.cssText='';return}
  if(!this._a.has(k))return
  if(k==='id'&&this._live)unindex(this._a.get(k),this)
  this._a.delete(k);if(k==='class'&&this._cls)this._cls.s=null
  if(this._live)emit('R',this._id,k)
  told(this,{type:'attributes',attributeName:k})
 }
 toggleAttribute(k,on=!this.hasAttribute(k)){if(on)this.setAttribute(k,'');else this.removeAttribute(k);return on}
 get id(){return this._a.get('id')||''}set id(v){this._set('id',String(v))}
 get className(){return this._a.get('class')||''}set className(v){this._set('class',String(v))}
 get classList(){return this._cls||=new Classes(this)}
 get style(){return this._sty||=new Style(this,this._a.get('style'))}set style(v){this.style.cssText=v}
 get dataset(){return this._ds||=new Proxy(this,{get:(e,k)=>typeof k==='string'?e._a.get('data-'+dash(k)):undefined,set:(e,k,v)=>{e._set('data-'+dash(k),String(v));return true},has:(e,k)=>e._a.has('data-'+dash(k)),deleteProperty:(e,k)=>{e.removeAttribute('data-'+dash(k));return true},ownKeys:e=>[...e._a.keys()].filter(k=>k.startsWith('data-')).map(k=>k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())),getOwnPropertyDescriptor:(e,k)=>({value:e._a.get('data-'+dash(k)),enumerable:true,configurable:true})})}
 get innerHTML(){return this.childNodes.map(html).join('')}
 set innerHTML(s){while(this.childNodes.length)detach(this.lastChild);for(const n of parse(String(s??''),this._svg))insert(this,n,null)}
 get outerHTML(){return html(this)}
 set outerHTML(s){this.replaceWith(...parse(String(s)))}
 get innerText(){return this.textContent}set innerText(v){this.textContent=v}
 insertAdjacentHTML(w,s){this._put(w,parse(s,this._svg))}
 insertAdjacentElement(w,e){this._put(w,[e]);return e}
 insertAdjacentText(w,s){this._put(w,[new Text(s)])}
 _put(w,L){w=w.toLowerCase();if(w==='beforeend')this.append(...L);else if(w==='afterbegin')this.prepend(...L);else if(w==='beforebegin')this.before(...L);else this.after(...L)}
 matches(s){return compile(s).some(c=>test(this,c,this))}
 closest(s){const C=compile(s);for(let n=this;n&&n.nodeType===1;n=n.parentNode)for(const c of C)if(test(n,c,this))return n;return null}
 cloneNode(deep){const e=document.createElement(this.localName);e._svg=this._svg;if(this._sty)this._a.set('style',this._sty.cssText);e._a=new Map(this._a);if(deep)for(const c of this.childNodes)insert(e,c.cloneNode(true),null);return e}
 getBoundingClientRect(){const b=box(this);return new DOMRect(b[0],b[1],b[2],b[3])}
 getClientRects(){const b=box(this);return b[2]||b[3]||b[0]||b[1]?[new DOMRect(b[0],b[1],b[2],b[3])]:[]}
 get offsetLeft(){return box(this)[4]}get offsetTop(){return box(this)[5]}get offsetWidth(){return box(this)[6]}get offsetHeight(){return box(this)[7]}
 get clientWidth(){return this===document.documentElement?innerWidth:box(this)[8]}get clientHeight(){return this===document.documentElement?innerHeight:box(this)[9]}get scrollWidth(){return box(this)[10]}get scrollHeight(){return box(this)[11]}
 get clientLeft(){return 0}get clientTop(){return 0}
 get offsetParent(){return this._live&&box(this)[2]?this.parentElement:null}
 get scrollLeft(){return box(this)[12]}set scrollLeft(v){this._scroll(v,this.scrollTop)}
 get scrollTop(){return box(this)[13]}set scrollTop(v){this._scroll(this.scrollLeft,v)}
 _scroll(x,y){const b=box(this);if(!this._live)return;x=Math.max(0,Math.min(+x||0,b[10]-b[8]));y=Math.max(0,Math.min(+y||0,b[11]-b[9]));if(Math.abs(x-b[12])<.01&&Math.abs(y-b[13])<.01)return;emit('P',this._id,x,y);setTimeout(()=>this.dispatchEvent(new Event('scroll')))}
 scrollTo(a,b){if(typeof a==='object')this._scroll(a.left??this.scrollLeft,a.top??this.scrollTop);else this._scroll(a,b)}
 scrollBy(a,b){if(typeof a==='object')this._scroll(this.scrollLeft+(a.left||0),this.scrollTop+(a.top||0));else this._scroll(this.scrollLeft+a,this.scrollTop+b)}
 scrollIntoView(o){
  for(let p=this.parentElement;p&&p!==document.body;p=p.parentElement){const b=box(p);if(b[11]<=b[9]+1&&b[10]<=b[8]+1)continue
   if(!/auto|scroll|hidden/.test(getComputedStyle(p).overflowY))continue
   const r=box(this);const mode=o?.block||(o===false?'end':'start');let y=b[13]
   if(mode==='center')y+=r[1]+r[3]/2-b[1]-b[9]/2;else if(mode==='nearest'){if(r[1]<b[1])y-=b[1]-r[1];else if(r[1]+r[3]>b[1]+b[9])y+=r[1]+r[3]-b[1]-b[9]}else y+=mode==='end'?r[1]+r[3]-b[1]-b[9]:r[1]-b[1]
   let x=b[12];if(r[0]<b[0])x-=b[0]-r[0];else if(r[0]+r[2]>b[0]+b[8])x+=r[0]+r[2]-b[0]-b[8]
   p._scroll(x,y)}
 }
 animate(k,o){return new Animation(this,k,o)}
 getAnimations(){return [...moving].filter(a=>a.effect.target===this)}
 get hidden(){return this._a.has('hidden')}set hidden(v){if(v)this._set('hidden','');else this.removeAttribute('hidden')}
 get disabled(){return this._a.has('disabled')}set disabled(v){if(v)this._set('disabled','');else this.removeAttribute('disabled')}
 get tabIndex(){const t=this._a.get('tabindex');return t!=null?+t:/^(button|input|select|textarea|a|summary)$/.test(this.localName)?0:-1}set tabIndex(v){this._set('tabindex',String(v))}
 focus(o){
  if(focused===this||!this._live||this.disabled||this.tabIndex<0&&!this._a.has('tabindex')&&!this._a.has('contenteditable'))return
  const was=focused;focused=this
  if(was){was.dispatchEvent(new FocusEvent('blur',{relatedTarget:this}));was.dispatchEvent(new FocusEvent('focusout',{bubbles:true,relatedTarget:this}))}
  if(focused!==this)return
  emit('F',this._id);if(!o?.preventScroll)this.scrollIntoView({block:'nearest'})
  this.dispatchEvent(new FocusEvent('focus',{relatedTarget:was}));this.dispatchEvent(new FocusEvent('focusin',{bubbles:true,relatedTarget:was}))
 }
 blur(){if(focused!==this)return;focused=null;if(this._live)emit('B',this._id);this.dispatchEvent(new FocusEvent('blur'));this.dispatchEvent(new FocusEvent('focusout',{bubbles:true}))}
 click(o){
  if(this.disabled)return
  const t=this._a.get('type'),box=this.localName==='input'&&(t==='checkbox'||t==='radio'),was=box&&this.checked;if(box)this.checked=t==='radio'||!was
  const ok=this.dispatchEvent(new PointerEvent('click',{bubbles:true,cancelable:true,detail:1,...o}))
  if(!ok){if(box)this.checked=was;return}
  if(box&&this.checked!==was){this.dispatchEvent(new Event('input',{bubbles:true}));this.dispatchEvent(new Event('change',{bubbles:true}))}
  const s=this.closest('summary,label,button');
  if(s?.localName==='summary')s.parentElement?.toggleAttribute('open')
  else if(s?.localName==='label'&&!box&&this.localName!=='input'){const f=s._a.get('for'),i=f?document.getElementById(f):s.querySelector('input,select,textarea,button');if(i&&i!==this){i.focus();i.click()}}
  else if(s?.localName==='button'&&s._a.get('type')!=='button'){s.closest('form')?.dispatchEvent(new SubmitEvent('submit',{bubbles:true,cancelable:true,submitter:s}))}
 }
 setPointerCapture(id){captured.set(id,this)}releasePointerCapture(id){captured.delete(id)}hasPointerCapture(id){return captured.get(id)===this}
 requestPointerLock(){return Promise.resolve()}requestFullscreen(){return Promise.resolve()}
}
export const captured=new Map()
for(const k of ['title','type','name','placeholder','htmlFor','href','alt','lang','dir','role','rel','download','min','max','step','pattern','accept','autocomplete','inputMode','enterKeyHint','maxLength','rows','cols','ariaLabel','draggable'])
 Object.defineProperty(Element.prototype,k,{get(){return this._a.get(attr(k))??(k==='type'&&this.localName==='button'?'submit':'')},set(v){this._set(attr(k),String(v))}})
function attr(k){return k==='htmlFor'?'for':k==='ariaLabel'?'aria-label':k.toLowerCase()}
export class HTMLElement extends Element{}
export const kinds={}
const kind=(tag,C)=>{kinds[tag]=C;return C}
class Field extends HTMLElement{
 get value(){return String(this._value??(this.localName==='textarea'?this.textContent:this._a.get('value')??(/checkbox|radio/.test(this.type)?'on':'')))}
 set value(v){v=String(v??'');if(this.type==='range'){const lo=+(this.min||0),hi=+(this.max||100);v=String(Math.max(lo,Math.min(hi,+v||0)))}if(v===this._value)return;this._value=v;if(this._live)field(this);this.selectionStart=this.selectionEnd=v.length}
 get valueAsNumber(){return parseFloat(this.value)}set valueAsNumber(v){this.value=v}
 get defaultValue(){return this._a.get('value')??''}set defaultValue(v){this._set('value',String(v));if(this._live&&this._value==null)field(this)}
 get defaultChecked(){return this._a.has('checked')}set defaultChecked(v){if(v)this._set('checked','');else this._a.delete('checked')}
 get checked(){return this._ck??this._a.has('checked')}
 set checked(v){v=!!v;if(v===this.checked)return;this._ck=v;if(v&&this.type==='radio')for(const r of (this.closest('form')||document).querySelectorAll('input[type=radio]'))if(r!==this&&r.name===this.name)r.checked=false;if(this._live)emit(v?'A':'R',this._id,'checked','')}
 select(){}setSelectionRange(){}setCustomValidity(){}checkValidity(){return true}reportValidity(){return true}
 get labels(){return this.closest('label')?[this.closest('label')]:this.id?document.querySelectorAll('label[for="'+this.id+'"]'):[]}
 get form(){return this.closest('form')}get files(){return null}
}
kind('input',Field);kind('textarea',Field);G.HTMLInputElement=Field
kind('select',G.HTMLSelectElement=class extends HTMLElement{
 get options(){return this.querySelectorAll('option')}
 get selectedIndex(){const L=this.options;let i=L.findIndex(o=>o._sel);if(i<0)i=L.findIndex(o=>o._a.has('selected'));return i<0?(L.length?0:-1):i}
 set selectedIndex(n){this.options.forEach((o,i)=>{o._sel=i===n;if(i===n)o._set('selected','');else o.removeAttribute('selected')});pick(this)}
 get value(){return this.options[this.selectedIndex]?.value??''}set value(v){this.selectedIndex=this.options.findIndex(o=>o.value===String(v))}
 get selectedOptions(){const o=this.options[this.selectedIndex];return o?[o]:[]}
 add(o){this.appendChild(o)}
})
kind('option',G.HTMLOptionElement=class extends HTMLElement{get value(){return this._a.get('value')??this.textContent}set value(v){this._set('value',String(v))}get selected(){return this.closest('select')?.options.indexOf(this)===this.closest('select')?.selectedIndex}set selected(v){if(v){this._sel=true;this._set('selected','')}else{this._sel=false;this.removeAttribute('selected')}pick(this.closest('select'))}get text(){return this.textContent}})
kind('progress',class extends HTMLElement{get value(){return +(this._a.get('value')||0)}set value(v){this._set('value',String(v))}})
kind('output',class extends HTMLElement{get value(){return this.textContent}set value(v){this.textContent=v}})
kind('details',class extends HTMLElement{get open(){return this._a.has('open')}set open(v){this.toggleAttribute('open',!!v)}})
kind('dialog',G.HTMLDialogElement=class extends HTMLElement{get open(){return this._a.has('open')}set open(v){this.toggleAttribute('open',!!v)}show(){this.open=true}showModal(){this.open=true;this._set('data-modal','')}close(v){if(!this.open)return;this.returnValue=v??'';this.open=false;this.removeAttribute('data-modal');this.dispatchEvent(new Event('close'))}})
kind('form',class extends HTMLElement{submit(){}requestSubmit(){this.dispatchEvent(new SubmitEvent('submit',{bubbles:true,cancelable:true}))}reset(){}})
kind('a',class extends HTMLElement{get href(){const h=this._a.get('href');return h==null?'':String(new URL(h,location.href))}set href(v){this._set('href',String(v))}})
export class DocumentFragment extends Parent{constructor(){super(11)}cloneNode(d){const f=new DocumentFragment();if(d)for(const c of this.childNodes)insert(f,c.cloneNode(true),null);return f}}
kind('template',class extends HTMLElement{get content(){return this._f||=new DocumentFragment()}set innerHTML(s){this.content.replaceChildren(...parse(s))}get innerHTML(){return this.content.childNodes.map(html).join('')}})
class Document extends Parent{
 constructor(){super(9);this.hidden=false;this.visibilityState='visible';this.readyState='complete';this.pointerLockElement=null;this.fullscreenElement=null;this.fullscreenEnabled=false;this.title='Run the County';this.cookie='';this.referrer=''}
 get nodeName(){return '#document'}
 createElement(t){t=String(t).toLowerCase();return new (kinds[t]||HTMLElement)(t)}
 createElementNS(ns,t){return ns===SVG?new SVGElement(t,true):this.createElement(t)}
 createTextNode(s){return new Text(s)}createDocumentFragment(){return new DocumentFragment()}createComment(){return new Text('')}
 getElementById(id){const L=byId.get(String(id));if(!L)return null;if(L.length===1)return L[0];return L.reduce((a,b)=>a.compareDocumentPosition(b)&2?b:a)}
 get activeElement(){return focused||this.body}
 elementFromPoint(x,y){flush();const id=pageAt(x,y);return id===1?this.documentElement:id===2?this.head:id===3?this.body:live.get(id)||null}
 elementsFromPoint(x,y){const L=[];for(let e=this.elementFromPoint(x,y);e;e=e.parentElement)L.push(e);return L}
 createTreeWalker(root,show=-1){const L=[];(function go(n){for(const c of n.childNodes||[]){if(show&(1<<(c.nodeType-1)))L.push(c);go(c)}})(root);let i=-1;return {root,currentNode:root,nextNode(){return ++i<L.length?this.currentNode=L[i]:null}}}
 exitPointerLock(){}exitFullscreen(){return Promise.resolve()}execCommand(){return false}
}
export class SVGElement extends Element{get className(){return {baseVal:this._a.get('class')||''}}}
// ---- animations that scripts ask for: numbers inside the values move, the rest switches half way -----
const moving=new Set(),NUM=/-?\d*\.?\d+(?:e-?\d+)?/g
const curves={linear:null,ease:[.25,.1,.25,1],'ease-in':[.42,0,1,1],'ease-out':[0,0,.58,1],'ease-in-out':[.42,0,.58,1]}
function easing(s){
 s=String(s||'linear').trim();const st=/^steps\((\d+)/.exec(s);if(st)return x=>Math.floor(x*st[1])/st[1]
 const b=s.startsWith('cubic-bezier')?s.match(NUM).map(Number):curves[s];if(!b)return x=>x
 const at=(a,c,t)=>((1-3*c+3*a)*t+3*c-6*a)*t*t+3*a*t
 return x=>{if(x<=0||x>=1)return x<=0?0:1;let lo=0,hi=1;for(let i=0;i<22;i++){const m=(lo+hi)/2;if(at(b[0],b[2],m)<x)lo=m;else hi=m}return at(b[1],b[3],(lo+hi)/2)}
}
function mix(a,b,x){
 if(a===b)return a;const p=String(a).match(NUM),q=String(b).match(NUM)
 if(!p||!q||p.length!==q.length||String(a).replace(NUM,'#')!==String(b).replace(NUM,'#'))return x<.5?a:b
 let i=0;return String(a).replace(NUM,()=>{const v=+p[i]+(q[i]-p[i])*x;i++;return String(Math.round(v*1e4)/1e4)})
}
class Animation extends EventTarget{
 constructor(e,k,o){
  super();o=typeof o==='number'?{duration:o}:o||{};this.effect={target:e,getTiming:()=>o};this.o={delay:0,duration:0,iterations:1,direction:'normal',fill:'none',...o};this.e=e;this.playState='running';this.playbackRate=1
  let L;if(Array.isArray(k))L=k.map(f=>({...f}));else{const n=Math.max(...Object.values(k).map(v=>Array.isArray(v)?v.length:1));L=Array.from({length:n},()=>({}));for(const p in k){const v=Array.isArray(k[p])?k[p]:[k[p]];v.forEach((x,i)=>L[v.length===1?n-1:i][p]=x)}}
  L.forEach((f,i)=>f.offset??=L.length>1?i/(L.length-1):1);this.props=new Map();this.was=new Map()
  for(const f of L)for(const p in f)if(p!=='offset'&&p!=='easing'&&p!=='composite'){let a=this.props.get(p);if(!a)this.props.set(p,a=[]);a.push({at:f.offset,v:String(f[p]),f:easing(f.easing)})}
  const rest={transform:'none',opacity:'1',scale:'1',filter:'none',translate:'0px'}
  for(const [p,a] of this.props){const now=()=>e.style[p]||e.style.getPropertyValue(dash(p))||rest[p]||css(e,dash(p));if(a[0].at>0)a.unshift({at:0,v:now(),f:x=>x});if(a[a.length-1].at<1)a.push({at:1,v:now(),f:x=>x})}
  this.ease=easing(this.o.easing);this.finished=new Promise(ok=>this.ok=ok);this.finished.catch?.(()=>{});this.t0=null;moving.add(this)
 }
 get currentTime(){return this.t||0}set currentTime(v){this.t=v;this.t0=null;this.from=v}
 put(x){for(const [p,a] of this.props){if(!this.was.has(p))this.was.set(p,this.e.style.getPropertyValue(dash(p)));let i=0;while(i<a.length-2&&x>=a[i+1].at)i++;const A=a[i],B=a[i+1]||A,d=B.at-A.at;this.e.style.setProperty(dash(p),mix(A.v,B.v,A.f(d>0?Math.min(1,Math.max(0,(x-A.at)/d)):1)))}}
 back(){for(const [p,v] of this.was)this.e.style.setProperty(dash(p),v);this.was.clear()}
 step(now){
  if(this.playState!=='running')return
  this.t0??=now-(this.from||0);this.t=now-this.t0;const o=this.o,d=Math.max(0,+o.duration||0),n=o.iterations,t=this.t-o.delay
  if(t<0){if(o.fill==='both'||o.fill==='backwards')this.put(this.way(0,0));return}
  if(!d||t>=d*n){moving.delete(this);this.playState='finished';if(o.fill==='forwards'||o.fill==='both')this.put(this.way(1,Math.ceil(n)-1));else this.back();this.done();return}
  const i=Math.floor(t/d);this.put(this.way(t/d-i,i))
 }
 way(x,i){const D=this.o.direction,r=D==='reverse'||D==='alternate'&&i%2===1||D==='alternate-reverse'&&i%2===0;return this.ease(r?1-x:x)}
 done(){this.ok(this);setTimeout(()=>{const e=new Event('finish');this.onfinish?.(e);this.dispatchEvent(e)})}
 cancel(){moving.delete(this);this.back();this.playState='idle';this.oncancel?.()}
 finish(){if(this.playState==='finished')return;this.from=this.o.delay+this.o.duration*this.o.iterations;this.t0=null;this.playState='running';this.step(0)}
 pause(){this.from=this.t||0;this.t0=null;this.playState='paused'}play(){if(this.playState==='finished')this.from=0,this.t0=null;this.playState='running';moving.add(this)}
 reverse(){const D=this.o.direction;this.o.direction=D==='reverse'?'normal':'reverse';this.play()}commitStyles(){}updatePlaybackRate(){}
}
G.Animation=Animation
export const animate=t=>{for(const a of [...moving])if(a.e._live)a.step(t);else moving.delete(a)}
// ---- reading HTML -----
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',nbsp:'\xa0',apos:"'",times:'×',middot:'·',hellip:'…',mdash:'—',ndash:'–',rarr:'→',larr:'←',pound:'£',copy:'©'}
const text=s=>s.includes('&')?s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(m,k)=>k[0]==='#'?String.fromCodePoint(k[1]==='x'||k[1]==='X'?parseInt(k.slice(2),16):+k.slice(1)):ENT[k]??m):s
const TAG=/<(\/?)([a-zA-Z][^\s\/>]*)((?:\s+|"[^"]*"|'[^']*'|[^>"'])*)>|<!--[\s\S]*?-->|<![^>]*>/g
const ATT=/([^\s=\/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g
const CLOSES={li:['li'],option:['option'],tr:['tr','td','th'],td:['td','th'],th:['td','th'],dt:['dt','dd'],dd:['dt','dd'],p:['p']}
const BLOCK=new Set('address article aside blockquote details div dl fieldset figure footer form h1 h2 h3 h4 h5 h6 header hr main nav ol p pre section table ul'.split(' '))
export function parse(s,svg){
 const root=new DocumentFragment();let at=0,cur=root,m;const put=n=>{n.parentNode=cur;cur.childNodes.push(n);cur._kids=null}
 const say=t=>{if(t)put(new Text(text(t)))}
 TAG.lastIndex=0
 while((m=TAG.exec(s))){
  say(s.slice(at,m.index));at=TAG.lastIndex;if(!m[2])continue
  let t=m[2],inSvg=cur===root?svg:cur._svg&&cur.localName!=='foreignObject';if(!inSvg)t=t.toLowerCase()
  if(m[1]){let n=cur;while(n!==root&&n.localName!==t)n=n.parentNode;if(n!==root)cur=n.parentNode;continue}
  for(const k of CLOSES[t]||(BLOCK.has(t)?['p']:[])){if(cur!==root&&cur.localName===k)cur=cur.parentNode}
  const isSvg=inSvg||t==='svg',e=isSvg?new SVGElement(t,true):new (kinds[t]||HTMLElement)(t)
  const a=m[3];let q;ATT.lastIndex=0;while((q=ATT.exec(a))){const k=isSvg?q[1]:q[1].toLowerCase();if(!e._a.has(k))e._a.set(k,text(q[2]??q[3]??q[4]??''))}
  put(e)
  if(t==='style'||t==='script'||t==='textarea'){const z=s.indexOf('</'+t,at);e.childNodes.push(Object.assign(new Text(s.slice(at,z<0?s.length:z)),{parentNode:e}));at=z<0?s.length:s.indexOf('>',z)+1;TAG.lastIndex=at;continue}
  if(!VOID.has(t)&&!/\/\s*$/.test(a)||!isSvg&&!VOID.has(t))cur=e
 }
 say(s.slice(at));const L=root.childNodes.slice();for(const n of L)n.parentNode=null;return L
}
G.DOMParser=class{parseFromString(s){const d=new DocumentFragment();d.append(...parse(s));d.documentElement=d.firstElementChild;d.body=d;return d}}
// ---- selectors -----
// A selector is a list of chains. A chain is [part,joiner,part,...] and is read from its end.
const memo=new Map()
function compile(s){let c=memo.get(s);if(!c){c=split(s).map(chain);memo.set(s,c)}return c}
function split(s){const L=[];let d=0,at=0,q='';for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c===q)q=''}else if(c==='"'||c==="'")q=c;else if(c==='('||c==='[')d++;else if(c===')'||c===']')d--;else if(c===','&&!d){L.push(s.slice(at,i));at=i+1}}L.push(s.slice(at));return L}
function chain(s){
 s=s.trim();const L=[];let i=0,part=null
 const word=()=>{let r='';while(i<s.length&&/[\w\u0080-\uffff\\-]/.test(s[i])){if(s[i]==='\\')i++;r+=s[i++]}return r}
 const P=()=>part||=({tag:null,id:null,cls:[],att:[],fn:[]})
 while(i<s.length){
  const c=s[i]
  if(c==='#'){i++;P().id=word()}
  else if(c==='.'){i++;P().cls.push(word())}
  else if(c==='*'){i++;P()}
  else if(c==='['){let j=i,q='';for(;j<s.length;j++){if(q){if(s[j]===q)q=''}else if(s[j]==='"'||s[j]==="'")q=s[j];else if(s[j]===']')break}
   const m=/^\s*([\w:-]+)\s*(?:([~|^$*]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\s]+)))?/.exec(s.slice(i+1,j));P().att.push([m[1],m[2],m[3]??m[4]??m[5]??'']);i=j+1}
  else if(c===':'){i++;if(s[i]===':')i++;const n=word();let arg=null;if(s[i]==='('){let d=0,j=i;for(;j<s.length;j++){if(s[j]==='(')d++;else if(s[j]===')'&&!--d)break}arg=s.slice(i+1,j);i=j+1}P().fn.push(pseudo(n,arg))}
  else if(/[\s>+~]/.test(c)){let j=' ';while(i<s.length&&/[\s>+~]/.test(s[i])){if(s[i]!==' '&&!/\s/.test(s[i]))j=s[i];i++}if(part){L.push(part);part=null}else L.push({tag:null,id:null,cls:[],att:[],fn:[(e,r)=>e===r]});if(i<s.length)L.push(j)}
  else{const w=word();if(!w)throw new SyntaxError('selector '+s);P().tag=w.toLowerCase()}
 }
 if(part)L.push(part);return L
}
const nth=(a,e,L)=>{const i=L.indexOf(e)+1;if(a==='odd')return i%2===1;if(a==='even')return i%2===0;const m=/^([+-]?\d*)n\s*([+-]\s*\d+)?$/.exec(a.trim());if(!m)return i===+a;const k=m[1]===''||m[1]==='+'?1:m[1]==='-'?-1:+m[1],b=+(m[2]||'0').replace(/\s/g,'');return k===0?i===b:(i-b)/k>=0&&(i-b)%k===0}
function pseudo(n,a){
 switch(n){
 case 'not':{const C=compile(a);return (e,r)=>!C.some(c=>test(e,c,r))}
 case 'is':case 'where':{const C=compile(a);return (e,r)=>C.some(c=>test(e,c,r))}
 case 'has':{const C=a.trim();return e=>!!e.querySelector(/^[>+~]/.test(C)?':scope '+C:C)}
 case 'scope':return (e,r)=>e===r
 case 'root':return e=>e===document.documentElement
 case 'disabled':return e=>e.disabled
 case 'enabled':return e=>!e.disabled
 case 'checked':return e=>!!(e.checked||e.localName==='option'&&e.selected)
 case 'focus':case 'focus-visible':return e=>e===focused
 case 'focus-within':return e=>e.contains(focused)
 case 'empty':return e=>!e.childNodes.length
 case 'first-child':return e=>e.parentNode?.children[0]===e
 case 'last-child':return e=>e.parentNode?.lastElementChild===e
 case 'only-child':return e=>e.parentNode?.children.length===1
 case 'nth-child':return e=>!!e.parentNode&&nth(a,e,e.parentNode.children)
 case 'nth-last-child':return e=>!!e.parentNode&&nth(a,e,[...e.parentNode.children].reverse())
 case 'first-of-type':return e=>e.parentNode?.children.find(x=>x.localName===e.localName)===e
 case 'last-of-type':return e=>e.parentNode?.children.findLast(x=>x.localName===e.localName)===e
 case 'nth-of-type':return e=>!!e.parentNode&&nth(a,e,e.parentNode.children.filter(x=>x.localName===e.localName))
 }
 return ()=>false
}
function one(e,p,r){
 const A=e._a
 if(p.tag&&p.tag!==e.localName)return false
 if(p.id!==null&&A.get('id')!==p.id)return false
 if(p.cls.length){const t=A.get('class');if(!t)return false;const s=e.classList.set;for(const c of p.cls)if(!s.has(c))return false}
 for(const [k,op,v] of p.att){if(!e.hasAttribute(k))return false;if(!op)continue;const w=e.getAttribute(k);if(!(op==='='?w===v:op==='^='?v&&w.startsWith(v):op==='$='?v&&w.endsWith(v):op==='*='?v&&w.includes(v):op==='~='?w.split(/\s+/).includes(v):w===v||w.startsWith(v+'-')))return false}
 for(const f of p.fn)if(!f(e,r))return false
 return true
}
function test(e,c,r,i=c.length-1){
 if(!one(e,c[i],r))return false
 if(!i)return true
 const j=c[i-1];i-=2
 if(j===' '){for(let n=e.parentNode;n&&n.nodeType===1;n=n.parentNode)if(test(n,c,r,i))return true;return false}
 if(j==='>'){const n=e.parentNode;return !!n&&n.nodeType===1&&test(n,c,r,i)}
 const L=e.parentNode?.children;if(!L)return false;let k=L.indexOf(e)
 if(j==='+')return k>0&&test(L[k-1],c,r,i)
 while(--k>=0)if(test(L[k],c,r,i))return true
 return false
}
function find(root,s,first){
 const C=compile(s),R=[]
 if(C.length===1&&root._live){ // start from an id where there is one
  const c=C[0],end=c[c.length-1]
  if(end.id!==null){for(const e of byId.get(end.id)||[])if(e!==root&&root.contains(e)&&test(e,c,root)){if(first)return e;R.push(e)}return first?null:R}
  if(first)for(let i=c.length-3;i>=0;i-=2)if(c[i].id!==null&&c[i+1]!=='+'&&c[i+1]!=='~'){const L=byId.get(c[i].id);if(!L)return null;if(L.length===1&&root.contains(L[0]))return walk(L[0],C,root,true,R);break}
 }
 const r=walk(root,C,root,first,R);return first?r:R
}
function walk(n,C,root,first,R){
 for(const e of n.childNodes){if(e.nodeType!==1)continue;for(const c of C)if(test(e,c,root)){if(first)return e;R.push(e);break}if(e.childNodes.length){const r=walk(e,C,root,first,R);if(r)return r}}
 return null
}
export const document=new Document()
const make=(t,id)=>{const e=document.createElement(t);e._live=true;e._id=id;live.set(id,e);return e}
const de=make('html',1);de.parentNode=document;document.childNodes.push(de);document._live=true;document.documentElement=de
for(const [k,id] of [['head',2],['body',3]]){const e=make(k,id);e.parentNode=de;de.childNodes.push(e);document[k]=e}
document.defaultView=G;document.scrollingElement=de
G.getComputedStyle=e=>new Proxy({},{get:(_,k)=>k==='getPropertyValue'?p=>css(e,p):typeof k==='string'?css(e,dash(k)):undefined})
const css=(e,p)=>{if(!e._live)return '';flush();return pageStyle(e._id,p)}
