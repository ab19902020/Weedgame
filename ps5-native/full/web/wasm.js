// The WebAssembly object over the modules that were compiled in. A module is known by the length of its code.
const G=globalThis,sizes={8475:'mesh',40919:'thin',6:'rapier'}
const which=b=>sizes[b?.byteLength]
class Module{constructor(b){this._w=which(b);if(!this._w)throw new G.WebAssembly.CompileError('unknown module')}}
class Memory{constructor(i){this._i=i}get buffer(){return wasmMemory(this._i)}}
class Instance{constructor(m,im={}){const all=Object.assign({},...Object.values(im)),[i,x]=wasmMake(m._w,wasmAsks(m._w).map(n=>all[n]||(()=>{throw new Error('wasm import '+n)})));x.memory=new Memory(i);this.exports=x}}
G.WebAssembly={Module,Instance,Memory,CompileError:class extends Error{},RuntimeError:class extends Error{},LinkError:class extends Error{},validate:b=>!!which(b),
 compile:async b=>new Module(b),instantiate:async(b,im)=>{if(b instanceof Module)return new Instance(b,im);const module=new Module(b);return {module,instance:new Instance(module,im)}}}
