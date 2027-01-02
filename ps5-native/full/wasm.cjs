// Takes the WebAssembly modules out of the game (physics, mesh decoding, and the character maker's mesh simplifier): node wasm.cjs <game/www> <folder>
const fs=require('fs'),[,,www,out]=process.argv
const app=fs.readFileSync(www+'/app.js','utf8'),rap=fs.readFileSync(www+'/rapier.js','utf8')
fs.mkdirSync(out,{recursive:true})
// Physics: one long base64 string
const b=Buffer.from(rap.match(/AGFzbQ[A-Za-z0-9+/=]{1000,}/)[0],'base64');fs.writeFileSync(out+'/rapier.wasm',b)
// Mesh decoding: meshoptimizer's own text form. The plain version, without SIMD.
const all=[...app.matchAll(/"(b9H79T[^"]{500,})"/g)].map(m=>m[1]);if(!all.length)throw Error('mesh decoder not found')
const s=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115])
const plain=g=>{const x=new Uint8Array(g.length);for(let b=0;b<g.length;++b){const y=g.charCodeAt(b);x[b]=y>96?y-97:y>64?y-39:y+4}let w=0;for(let b=0;b<g.length;++b)x[w++]=x[b]<60?s[x[b]]:(x[b]-60)*64+x[++b];return Buffer.from(x.buffer.slice(0,w))}
all.map(plain).forEach((m,i)=>{console.log(i,m.length,WebAssembly.validate(m));fs.writeFileSync(out+'/mesh'+i+'.wasm',m)})
fs.writeFileSync(out+'/thin.wasm',plain(fs.readFileSync(www+'/maker/vendor/meshopt_simplifier.js','utf8').match(/'(b9H79T[^']{500,})'/)[1]))
// All become C with wasm2c (wabt 1.0.34), and every export and import gets its line in a table for src/wasm.cpp
const run=(c,...a)=>require('child_process').execFileSync(c,a,{cwd:out,stdio:'inherit'})
fs.renameSync(out+'/mesh0.wasm',out+'/mesh.wasm');fs.rmSync(out+'/mesh1.wasm')
let gate='// Made by wasm.cjs\n'
for(const m of ['rapier','mesh','thin']){
 run('wasm2c',m+'.wasm','-n',m,'--num-outputs',m==='rapier'?'24':'1','-o',m+'.c')
 const h=fs.readFileSync(out+`/${m}.h`,'utf8'),ex=[],im=[]
 for(const [,name,ret,fn,args] of h.matchAll(/\/\* export: '([^']+)' \*\/\n(\w+\*?) (\w+)\(([^)]*)\);/g))if(ret!=='wasm_rt_memory_t*'&&!ret.endsWith('*'))ex.push([name,fn])
 for(const [,mod,name,ret,fn,args] of h.matchAll(/\/\* import: '([^']+)' '([^']+)' \*\/\n(\w+) (\w+)\(([^)]*)\);/g))im.push([name,ret,fn,args.split(',').slice(1).map(s=>s.trim())])
 gate+=`#include "${m}.h"\n`
 const S=h.match(/^struct (w2c_0x2E\w+);/m)?.[1]
 if(S)gate+=`struct ${S}{Instance*i;};\n`
 im.forEach(([name,ret,fn,a],k)=>{gate+=`extern "C" ${ret} ${fn}(struct ${S}*w${a.map((t,i)=>`,${t} a${i}`).join('')}){${ret==='void'?'':'return '}ask<${ret}>(w->i,${k}${a.map((t,i)=>',a'+i).join('')});}\n`})
 gate+=`static const char*const ${m}_ask[]={${im.map(x=>JSON.stringify(x[0])).join(',')||'nullptr'}};\n`
 gate+=`static const Export ${m}_has[]={${ex.map(([n,f])=>`{${JSON.stringify(n)},gate<${f}>}`).join(',\n')}};\n`
 gate+=`static void ${m}_make(Instance*i){auto w=(w2c_${m}*)calloc(1,sizeof(w2c_${m}));i->w=w;i->memory=&w->w2c_memory;${S?`auto s=new ${S}{i};wasm2c_${m}_instantiate(w,s);`:`wasm2c_${m}_instantiate(w);`}}\n`
gate+=`static void ${m}_end(Instance*i){wasm2c_${m}_free((w2c_${m}*)i->w);free(i->w);}\n`
 console.log(m,ex.length,'exports',im.length,'imports')
}
fs.writeFileSync(out+'/gate.inc',gate)
for(const f of ['wasm-rt-impl.c','wasm-rt-impl.h'])fs.copyFileSync('/usr/share/wabt/wasm2c/'+f,out+'/'+f)
fs.writeFileSync(out+'/wasm-rt.h',fs.readFileSync('/usr/include/wasm-rt.h','utf8').replace('wasm_rt_funcref_null_value;','wasm_rt_funcref_null_value={};'))
