// What the game keeps between visits: localStorage and IndexedDB as files of the title's own data folder
const G=globalThis
G.DOMException||=class extends Error{constructor(m='',n='Error'){super(m);this.name=n;this.code=0}}
const later=f=>setTimeout(f,0)
function disk(name){
 const m=new Map(Object.entries(JSON.parse(readSave(name)||'{}')));let due=false
 const put=()=>{due=false;writeSave(name,JSON.stringify(Object.fromEntries(m)))}
 const soon=()=>{if(!due){due=true;setTimeout(()=>due&&put(),1500)}}
 return {now(){if(due)put()},s:{getItem:k=>m.get(String(k))??null,setItem(k,v){v=String(v);if(m.get(String(k))!==v){m.set(String(k),v);soon()}},removeItem(k){if(m.delete(String(k)))soon()},clear(){m.clear();soon()},key:i=>[...m.keys()][i]??null,get length(){return m.size}}}
}
const local=!G.framed&&disk('local.json')
// Keeps through a restart of the title, which asks for it with location.reload
const session=!G.framed&&disk('session.json')
if(!G.framed&&!G.restarted)session.s.clear()
const keys=s=>new Proxy(s,{get:(o,k)=>k in o?o[k]:typeof k==='string'?o.getItem(k)??undefined:undefined,ownKeys:o=>Array.from({length:o.length},(_,i)=>o.key(i)),getOwnPropertyDescriptor:(o,k)=>({value:o.getItem(k),enumerable:true,configurable:true})})
// A page inside the page shares what the page around it keeps
const up=G.framed?.up;G.localStorage=up?up.localStorage:keys(local.s);G.sessionStorage=up?up.sessionStorage:keys(session.s)
G.saveNow=()=>{if(up)return up.saveNow();local.now();session.now();for(const f of dirty.values())f();dirty.clear()}
// ---- IndexedDB, as much of it as the game uses -----
const open=new Map(),dirty=new Map()
const request=(f,t)=>{const r={result:undefined,error:null,onsuccess:null,onerror:null};later(()=>{try{r.result=f();r.onsuccess?.({target:r})}catch(e){r.error=e;r.onerror?.({target:r,preventDefault(){}})}t?.done()});t&&t.wait++;return r}
const order=(a,b)=>{const x=JSON.parse(a),y=JSON.parse(b);return x<y?-1:x>y?1:0}
// Files (Blob) inside a record are kept as their bytes
const plain=v=>v&&typeof v==='object'&&(Array.isArray(v)||Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null)
const walk=(v,f)=>{const r=f(v);if(r!==undefined)return r;if(!plain(v))return v;if(Array.isArray(v))return v.map(x=>walk(x,f));const o={};for(const k in v)o[k]=walk(v[k],f);return o}
const freeze=v=>walk(v,x=>x&&x.bytes&&x.arrayBuffer?{$blob:x.type||'',bytes:x.bytes}:undefined),thaw=v=>walk(v,x=>x&&x.$blob!==undefined?new Blob([x.bytes],{type:x.$blob}):undefined)
class Store{
 constructor(d,n,t){this.d=d;this.s=d.stores[n];this.keyPath=this.s.keyPath;this.name=n;this.t=t}
 _keys(){return Object.keys(this.s.rows).sort(order)}
 put(v,k){v=structuredClone(freeze(v));return request(()=>{k??=this.keyPath?v[this.keyPath]:undefined;if(k==null){k=this.s.next=(this.s.next||0)+1;if(this.keyPath)v[this.keyPath]=k}this.s.rows[JSON.stringify(k)]=v;this.d.touch();return k},this.t)}
 add(v,k){return this.put(v,k)}
 get(k){return request(()=>{const v=this.s.rows[JSON.stringify(k)];return v===undefined?undefined:thaw(structuredClone(v))},this.t)}
 getAll(){return request(()=>this._keys().map(k=>thaw(structuredClone(this.s.rows[k]))),this.t)}
 getAllKeys(){return request(()=>this._keys().map(k=>JSON.parse(k)),this.t)}
 count(){return request(()=>this._keys().length,this.t)}
 delete(k){return request(()=>{delete this.s.rows[JSON.stringify(k)];this.d.touch()},this.t)}
 clear(){return request(()=>{this.s.rows={};this.d.touch()},this.t)}
 createIndex(){}
}
G.structuredClone=v=>v===null||typeof v!=='object'?v:unpack(pack(v))
G.indexedDB={
 open(name,version=1){
  const r={result:null,error:null};later(()=>{try{
   let d=open.get(name);const file='db-'+name.replace(/[^\w-]/g,'_')+'.bin'
   if(!d){const b=readSave(file,true);d=b?unpack(b):{version:0,stores:{}};open.set(name,d);Object.defineProperty(d,'touch',{value:()=>{if(!dirty.has(name)){dirty.set(name,()=>writeSave(file,pack({version:d.version,stores:d.stores})));setTimeout(()=>{dirty.get(name)?.();dirty.delete(name)},500)}}})}
   const db={name,version,close(){},objectStoreNames:{contains:n=>n in d.stores,get length(){return Object.keys(d.stores).length}},createObjectStore(n,o){d.stores[n]={keyPath:o?.keyPath||null,rows:{}};d.touch();return new Store(d,n)},deleteObjectStore(n){delete d.stores[n]},
    transaction(){const t={wait:0,error:null,objectStore:n=>new Store(d,n,t),done(){if(!--t.wait)later(()=>{if(!t.wait)t.oncomplete?.({target:t})})},abort(){},commit(){}};later(()=>{if(!t.wait)t.oncomplete?.({target:t})});return t}}
   r.result=db;if(d.version<version){const was=d.version;d.version=version;r.onupgradeneeded?.({target:r,oldVersion:was,newVersion:version})}
   r.onsuccess?.({target:r})
  }catch(e){r.error=e;r.onerror?.({target:r})}});return r
 },
 deleteDatabase(name){return request(()=>{open.delete(name);writeSave('db-'+name.replace(/[^\w-]/g,'_')+'.bin','')})}
}
if(up)G.indexedDB=up.indexedDB
