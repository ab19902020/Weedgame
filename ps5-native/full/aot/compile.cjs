// Turns the game's busiest functions from QuickJS bytecode into C: node compile.cjs <functions file> <opcodes.json> <output folder> [files]
// Anything it does not know stays with the interpreter. The result must behave exactly like the interpreter; tests/aot checks that.
const fs=require('fs'),path=require('path'),zlib=require('zlib'),[,,from,table,out,parts='8']=process.argv
const OPS=JSON.parse(fs.readFileSync(table)),raw=fs.readFileSync(from),lines=(raw[0]===31?zlib.gunzipSync(raw):raw).toString().trim().split('\n')
class Unsupported extends Error{}
const PERM={nip:[2,[1]],nip1:[3,[1,2]],dup:[1,[0,0]],dup1:[2,[0,0,1]],dup2:[2,[0,1,0,1]],dup3:[3,[0,1,2,0,1,2]],insert2:[2,[1,0,1]],insert3:[3,[2,0,1,2]],insert4:[4,[3,0,1,2,3]],perm3:[3,[1,0,2]],perm4:[4,[2,0,1,3]],perm5:[5,[3,0,1,2,4]],swap:[2,[1,0]],swap2:[4,[2,3,0,1]],rot3l:[3,[1,2,0]],rot3r:[3,[2,0,1]],rot4l:[4,[1,2,3,0]],rot5l:[5,[1,2,3,4,0]]}
const GENERIC=new Set(`push_empty_string private_symbol object special_object rest fclosure fclosure8 check_ctor_return check_ctor init_ctor check_brand add_brand throw_error regexp get_super put_var put_var_init get_private_field put_private_field define_private_field define_field set_name set_name_computed set_proto set_home_object define_method define_method_computed define_class define_class_computed define_array_el append get_super_value put_super_value close_loc for_in_start for_in_next iterator_check_object typeof delete in instanceof private_in to_object to_propkey get_array_el3 apply`.split(/\s+/))
// Nothing these do can change a variable held elsewhere
const PURE=new Set(`get_loc get_arg get_var_ref push undefined null push_true push_false push_const push_atom_value nop drop is_undefined is_null is_undefined_or_null lnot strict_eq strict_neq push_this typeof_is_undefined typeof_is_function goto if_true if_false`.split(/\s+/).concat(Object.keys(PERM)))

function decode(f){
 const b=f.code,ins=new Map;let p=0
 const u16=q=>b.readUInt16LE(q),i32=q=>b.readInt32LE(q)
 while(p<b.length){
  const [name,size,pop,push,fmt]=OPS[b[p]],q=p+1,o={p,op:name,raw:name,size,pop,push,fmt,next:p+size}
  let m
  if(fmt==='none_int'){o.op='push';o.v=name==='push_minus1'?-1:+name.slice(5)}
  else if(name==='push_i32'){o.op='push';o.v=i32(q)}else if(name==='push_i16'){o.op='push';o.v=b.readInt16LE(q)}else if(name==='push_i8'){o.op='push';o.v=b.readInt8(q)}
  else if(name==='push_const8'){o.op='push_const';o.v=b[q]}else if(name==='push_const')o.v=i32(q)
  else if(m=name.match(/^(get|put|set)_(loc|arg|var_ref)([0-3])$/)){o.op=m[1]+'_'+m[2];o.i=+m[3]}
  else if(fmt==='loc8'){o.op=name.replace(/^(get|put|set)_loc8$/,'$1_loc');o.i=b[q]}
  else if(fmt==='loc'||fmt==='arg'||fmt==='var_ref')o.i=u16(q)
  else if(fmt==='label'){o.to=q+i32(q)}else if(fmt==='label8'){o.op=name.slice(0,-1);o.to=q+b.readInt8(q)}else if(fmt==='label16'){o.op='goto';o.to=q+b.readInt16LE(q)}
  else if(m=name.match(/^call(\d)$/)){o.op='call';o.n=+m[1]}else if(fmt==='npop')o.n=u16(q)
  if(fmt.startsWith('atom'))o.atom=b.readUInt32LE(q)
  if(fmt==='u8')o.v=b[q]
  ins.set(p,o);p=o.next
 }
 return ins
}
const ENDS=new Set(['goto','if_true','if_false','return','return_undef','throw','throw_error','tail_call','tail_call_method','gosub','ret','catch','for_of_start'])

function compile(f){
 const ins=decode(f),at=p=>ins.get(p)??(()=>{throw new Unsupported('jump')})()
 // 1. blocks
 const lead=new Set([0]);for(const o of ins.values()){if(o.to!==undefined)lead.add(o.to);if(ENDS.has(o.op))lead.add(o.next)}
 // 2. what the stack and the variables look like where each block starts
 const nl=f.vars,na=f.args,cap=i=>f.captured[na+i],acap=i=>f.captured[i]
 const start=new Map,work=[],subs=[...ins.values()].filter(o=>o.op==='gosub'),checked=new Set,rets=[]
 const meet=(a,b)=>a===b?a:'M'
 const reach=(p,stack,vars)=>{const s=start.get(p);if(!s){start.set(p,{stack:[...stack],vars:[...vars]});work.push(p);return}
  if(s.stack.join()!==stack.join())throw new Unsupported('stack '+p+' '+s.stack+' / '+stack)
  let ch=false;s.vars=s.vars.map((v,i)=>{const n=meet(v,vars[i]);if(n!==v)ch=true;return n});if(ch)work.push(p)}
 const shape=(o,st)=>{ // how one instruction changes the stack: 'v' a value, a number a catch entry
  const pop=n=>{const r=[];while(n-->0){if(!st.length)throw new Unsupported('empty');r.unshift(st.pop())}return r},push=n=>{while(n-->0)st.push('v')}
  if(PERM[o.op]){const [n,m]=PERM[o.op],x=pop(n);for(const i of m)st.push(x[i]);return}
  switch(o.op){
   case 'catch':st.push(o.to);return
   case 'for_of_start':pop(1);st.push('v','v',0);return
   case 'for_of_next':if(st[st.length-1-o.v]!==0)throw new Unsupported('for of');push(2);return
   case 'iterator_close':{const x=pop(3);if(x[0]!=='v'||x[1]!=='v')throw new Unsupported('close');return}
   case 'nip_catch':{pop(1);while(st.length&&st[st.length-1]==='v')st.pop();if(!st.length)throw new Unsupported('nip');st.pop();push(1);return}
   case 'call':case 'tail_call':pop(o.n+1);if(o.op==='call')push(1);return
   case 'call_method':case 'tail_call_method':case 'call_constructor':pop(o.n+2);if(o.op!=='tail_call_method')push(1);return
   case 'array_from':pop(o.n);push(1);return
   case 'drop':pop(1);return
   case 'push':case 'copy_data_properties':if(o.op==='push')push(1);return}
  const x=pop(o.pop);if(x.some(v=>v!=='v'))throw new Unsupported(o.op+' of catch');push(o.push)}
 reach(0,[],Array(nl).fill('I'))
 while(work.length){let p=work.pop();const s=start.get(p),st=[...s.stack],vars=[...s.vars]
  for(;;){const o=at(p);const c=st.findLast(x=>x!=='v'&&x!==0)
   const guard=()=>{if(c!==undefined){const k=st.lastIndexOf(c);reach(c,[...st.slice(0,k),'v'],vars)}}
   guard()
   if(o.op==='set_loc_uninitialized')vars[o.i]='U'
   else if(/^(get|put|set)_loc_check/.test(o.op)){if(vars[o.i]!==(o.op==='put_loc_check_init'?'U':'I'))checked.add(o.i);vars[o.i]='I'}
   else if(o.op==='put_loc'||o.op==='set_loc')vars[o.i]='I'
   else if((o.op==='get_loc'||/_loc$/.test(o.op)&&o.op!=='close_loc')&&vars[o.i]!=='I')checked.add(o.i)
   guard()
   const before=[...st];shape(o,st)
   if(o.op==='goto'){reach(o.to,st,vars);break}
   if(o.op==='if_true'||o.op==='if_false'){reach(o.to,st,vars);reach(o.next,st,vars);break}
   if(o.op==='catch'||o.op==='for_of_start'){if(o.op==='catch')reach(o.to,[...st.slice(0,-1),'v'],vars);reach(o.next,st,vars);break}
   if(o.op==='gosub'){reach(o.to,[...before,'v'],vars);o.back=before;for(const r of rets)if(r.stack.join()===before.join())reach(o.next,before,r.vars);break}
   if(o.op==='ret'){rets.push({stack:st,vars});for(const g of subs)if(g.back?.join()===st.join())reach(g.next,st,vars);break}
   if(ENDS.has(o.op))break
   p=o.next;if(lead.has(p)){reach(p,st,vars);break}
  }}
 // 3. code
 let temps=0,caches=0;const C=[],decl=[],exits=new Map;let usesOp=false,usesRefs=false,maxArgs=0,maxSt=0
 const E=s=>C.push('  '+(f.cold?s.replace(/\baot_(?=(get|put|len|el|el_dbl|put_el|add|sub|mul|div|mod|lt|lte|gt|gte|eq|seq|bool|call|logic|shr|pow|inc|dec|neg|plus|not|post|grow)\()/g,'cold_').replace(/\bFREE\(([^;]*)\);/g,'cold_free(ctx, $1);'):s)),T=()=>{const t='t'+temps++;decl.push('JSValue '+t);return t},TD=()=>{const t='d'+temps++;decl.push('double '+t);return t},TI=()=>{const t='i'+temps++;decl.push('int '+t);return t}
 const wl=new Set,wa=new Set;for(const [p] of start)for(let q=p;;){const o=at(q);if(/^(put|set)_arg$/.test(o.op))wa.add(o.i);if(ENDS.has(o.op)||lead.has(o.next))break;q=o.next}
 const anyCap=f.captured.some(Boolean),anyArgCap=f.captured.slice(0,na).some(Boolean)
 if([...ins.values()].some(o=>o.op==='special_object'&&o.v===1))throw new Unsupported('mapped arguments')
 const order=[...start.keys()].sort((a,b)=>a-b)
 for(const p0 of order){const s0=start.get(p0),vars=[...s0.vars],known=new Map
  C.push(` L${p0}:;`)
  let st=s0.stack.map((c,i)=>c==='v'?{k:'V',e:'s'+i,own:true}:{k:'c',c})
  const box=x=>x.k==='D'?`BOX(${x.e})`:x.k==='I'?`NUM(${x.e})`:x.k==='B'?`BOO(${x.e})`:x.e
  const aliasOf=x=>st.find(y=>!y.own&&y.e===x.e&&y.k==='V'&&y.loc===undefined&&!y.fix)
  const release=x=>{if(x.k==='V'&&x.own){const a=aliasOf(x);if(a)a.own=true;else E(`FREE(${x.e});`)}}
  const give=x=>{if(x.k!=='V')return box(x);if(x.own){const a=aliasOf(x);if(!a)return x.e;a.own=true}return `DUP(${x.e})`}
  const own=y=>{const t=T();E(`${t} = DUP(${y.e});`);y.e=t;y.own=true;delete y.loc;delete y.mem;delete y.fix}
  const settle=test=>{for(const y of st)if(y.k==='V'&&!y.own&&test(y)){ // other aliases of the same value may share the new one
    own(y)}}
  const pop=n=>n?st.splice(st.length-n,n):[]
  const V=(e,own=true)=>{const t=T();E(`${t} = ${e};`);const x={k:'V',e:t,own};st.push(x);return x}
  const P=o=>`bc + ${o.p+1}`
  const fail=()=>{ // leave with the exception: what is still on the stack goes, down to the handler
   const key=st.map(x=>x.k==='c'?'c'+x.c:x.own?x.e:'-').join()
   let l=exits.get(key);if(!l){l={name:'X'+exits.size,code:[]};exits.set(key,l);const c=l.code;let j=st.length-1,un=false
    c.push('aot_trace(ctx);')
    for(;j>=0;j--){const x=st[j]
     if(x.k==='V'){if(x.own)c.push(`FREE(${x.e});`);continue}
     if(x.k!=='c')continue
     if(!un){un=true;const all=[];for(let q=j-1;q>=0;q--)if(st[q].k!=='c')all.push(`FREE(s${q});`);c.push(`if (NEVER(rt->current_exception_is_uncatchable)) { ${all.join(' ')} goto fail; }`)}
     if(x.c===0){c.push(`FREE(s${j-1}); aot_close_iter(ctx, s${j-2}, 1); FREE(s${j-2});`);j-=2;continue}
     c.push(`s${j} = rt->current_exception; rt->current_exception = JS_UNINITIALIZED; goto L${x.c};`);break}
    if(j<0)c.push('goto fail;')}
   return l.name}
  const check=e=>E(`if (NEVER(${e})) goto ${fail()};`)
  const exc=x=>{ // the newest entry may be an exception, which owns nothing
   st.pop();check(`JS_IsException(${x.e})`);st.push(x)}
  const flush=()=>{const todo=[];st.forEach((x,i)=>{if(x.k==='c'||x.k==='V'&&x.own&&x.e==='s'+i)return;todo.push(i)})
   const got=todo.map(i=>{const x=st[i];if(x.k==='V'&&!x.own){const t=T();E(`${t} = DUP(${x.e});`);return t}return null})
   const moved=todo.map((i,n)=>{if(got[n])return got[n];const x=st[i];if(x.k==='V'&&/^s\d/.test(x.e)){const t=T();E(`${t} = ${x.e};`);return t}return box(x)})
   todo.forEach((i,n)=>{E(`s${i} = ${moved[n]};`);st[i]={k:'V',e:'s'+i,own:true}})}
  const toNum=(x,o,rest)=>{if(x.k!=='V')return x.k==='D'?x.e:`(double)${x.e}`
   const d=TD(),er=TI();E(`${er} = 0; if (NEVER(!aot_num(${x.e}, &${d}))) ${d} = aot_num_slow(ctx, ${x.e}, ${P(o)}, &${er});`);return {d,er}}
  const generic=(o,n,push)=>{usesOp=true;maxSt=Math.max(maxSt,n+push+1)
   const x=pop(n);x.forEach((y,i)=>E(`st[${i}] = ${give(y)};`))
   E(`sp = st + ${n};`);E(`if (NEVER(aot_op(ctx, &fr, OP_${o.raw}, ${P(o)}, &sp))) { while (sp > st) FREE(*--sp); goto ${fail()}; }`)
   for(let i=0;i<push;i++)V(`st[${i}]`)}
  const jump=(to,from)=>{if(to<=from)check('--ctx->interrupt_counter <= 0 && aot_poll(ctx)');E(`goto L${to};`)}
  const truth=x=>x.k==='B'?x.e:x.k==='I'?`(${x.e} != 0)`:x.k==='D'?`(${x.e} == ${x.e} && ${x.e} != 0)`:`aot_bool(ctx, ${x.e})`
  const setLoc=(i,x,keep)=>{ // x has been taken off the stack
   const c=cap(i),v=c?`vb[${i}]`:`l${i}`;if(c)usesRefs=true;wl.add(i)
   if(!c)settle(y=>y.loc==='l'+i)
   const t=T(),g=x.k==='V'?give(x):box(x);E(`${t} = ${v}; ${v} = ${g}; FREE(${t});`);vars[i]='I'
   if(!c){if(x.k!=='V'){known.set(i,x);if(keep)st.push(x)}else{known.delete(i);if(keep)st.push({k:'V',e:v,own:false,loc:'l'+i})}}
   else if(keep)V(`DUP(${v})`)}
  let p=p0,done=false
  while(!done){const o=at(p),n=o.op
   if(!PURE.has(n)){ // values borrowed from shared variables must be held before anything can change them
    const used=n==='call'?o.n+1:n==='call_method'?o.n+2:n==='call_constructor'?0:n==='copy_data_properties'||n==='for_of_next'||n==='get_field2'||n==='get_array_el2'?0:/^tail/.test(n)?0:OPS[f.code[o.p]][2]
    const keepBelow=st.length-(/^(call|array_from)/.test(n)?0:used)
    st.forEach((y,i)=>{if(y.k==='V'&&y.mem&&!y.own&&i<keepBelow)own(y)})
   }
   if(PERM[n]){const [k,m]=PERM[n],x=pop(k),seen=new Set,res=[]
    for(const i of m){if(seen.has(i)&&x[i].k==='V'){const q={...x[i],own:false};res.push(q)}else{seen.add(i);res.push(x[i])}}
    st.push(...res);for(let i=0;i<k;i++)if(!seen.has(i))release(x[i])}
   else if(GENERIC.has(n)){if(n==='close_loc')usesRefs=true;if(n.startsWith('fclosure')&&anyCap)usesRefs=true
    if(n==='to_propkey'&&st.at(-1).k!=='V'&&st.at(-1).k!=='D');else
    generic(o,o.pop,o.push)
    if(n==='throw_error'){done=true}}
   else switch(n){
    case 'nop':break
    case 'push':st.push({k:'I',e:`(${o.v})`});break
    case 'undefined':st.push({k:'V',e:'JS_UNDEFINED',own:false,fix:true});break
    case 'null':st.push({k:'V',e:'JS_NULL',own:false,fix:true});break
    case 'push_true':st.push({k:'B',e:'1'});break
    case 'push_false':st.push({k:'B',e:'0'});break
    case 'push_const':{const c=f.numbers.get(o.v);if(c){const z=Object.is(c.v,-0)?'-0.0':String(c.v);if(!Number.isFinite(c.v))st.push({k:'V',e:`b->cpool[${o.v}]`,own:false,fix:true});else st.push(c.int?{k:'I',e:`(${z})`}:{k:'D',e:`(${/[.e]/.test(z)?z:z+'.0'})`})}
     else st.push({k:'V',e:`b->cpool[${o.v}]`,own:false,fix:true});break}
    case 'push_atom_value':if(o.atom>>>31){V(`aot_pc_string(ctx, ${P(o)})`);exc(st.at(-1))}else V(`JS_MKPTR(JS_TAG_STRING, rt->atom_array[get_u32(${P(o)})])`,false).fix=true;break
    case 'push_this':if(f.mode&1)st.push({k:'V',e:'this_obj',own:false,fix:true});else generic(o,0,1);break
    case 'drop':{const [x]=pop(1);release(x);break}
    case 'get_loc':case 'get_loc_check':case 'get_loc_checkthis':
     if(n!=='get_loc'&&vars[o.i]!=='I'){const v=cap(o.i)?`vb[${o.i}]`:`l${o.i}`;E(`if (NEVER(TAG(${v}) == JS_TAG_UNINITIALIZED)) { aot_tdz(ctx, b, ${o.i}, 0, ${P(o)}); goto ${fail()}; }`);vars[o.i]='I'}
     if(cap(o.i))V(`vb[${o.i}]`,false).mem=true;else if(known.has(o.i))st.push({...known.get(o.i)});else st.push({k:'V',e:'l'+o.i,own:false,loc:'l'+o.i});break
    case 'put_loc_check':case 'set_loc_check':if(vars[o.i]!=='I'){const v=cap(o.i)?`vb[${o.i}]`:`l${o.i}`;E(`if (NEVER(TAG(${v}) == JS_TAG_UNINITIALIZED)) { aot_tdz(ctx, b, ${o.i}, 0, ${P(o)}); goto ${fail()}; }`)}
    case 'put_loc':case 'set_loc':{const keep=n.startsWith('set'),[x]=pop(1);setLoc(o.i,x,keep);break}
    case 'put_loc_check_init':{const [x]=pop(1),v=cap(o.i)?`vb[${o.i}]`:`l${o.i}`;if(vars[o.i]!=='U')E(`if (NEVER(TAG(${v}) != JS_TAG_UNINITIALIZED)) { ${x.own?`FREE(${x.e}); `:''}aot_this_twice(ctx); goto ${fail()}; }`);setLoc(o.i,x,false);break}
    case 'push_bigint_i32':st.push({k:'V',e:`__JS_NewShortBigInt(ctx, ${f.code.readInt32LE(o.p+1)})`,own:false,fix:true});break
    case 'set_loc_uninitialized':{const c=cap(o.i);if(c||checked.has(o.i)){const v=c?`vb[${o.i}]`:`l${o.i}`;wl.add(o.i);if(!c)settle(y=>y.loc==='l'+o.i);const t=T();E(`${t} = ${v}; ${v} = JS_UNINITIALIZED; FREE(${t});`)}vars[o.i]='U';known.delete(o.i);break}
    case 'get_arg':if(acap(o.i)||anyArgCap)V(`ab[${o.i}]`,false).mem=true;else st.push({k:'V',e:'a'+o.i,own:false,loc:wa.has(o.i)?'a'+o.i:undefined,fix:!wa.has(o.i)});break
    case 'put_arg':case 'set_arg':{const keep=n==='set_arg',[x]=pop(1),v=anyArgCap?`ab[${o.i}]`:`a${o.i}`;if(!anyArgCap)settle(y=>y.loc==='a'+o.i);const t=T();E(`${t} = ${v}; ${v} = ${give(x)}; FREE(${t});`);if(keep)V(`DUP(${v})`);break}
    case 'get_var_ref':V(`*vr[${o.i}]->pvalue`,false).mem=true;break
    case 'get_var_ref_check':{const x=V(`*vr[${o.i}]->pvalue`,false);x.mem=true;st.pop();E(`if (NEVER(TAG(${x.e}) == JS_TAG_UNINITIALIZED)) { aot_tdz(ctx, b, ${o.i}, 1, ${P(o)}); goto ${fail()}; }`);st.push(x);break}
    case 'put_var_ref_check':case 'put_var_ref_check_init':E(`if (NEVER(TAG(*vr[${o.i}]->pvalue) ${n.endsWith('init')?'!=':'=='} JS_TAG_UNINITIALIZED)) { aot_tdz(ctx, b, ${o.i}, 1, ${P(o)}); goto ${fail()}; }`)
    case 'put_var_ref':case 'set_var_ref':{const [x]=pop(1),t=T();E(`${t} = *vr[${o.i}]->pvalue; *vr[${o.i}]->pvalue = ${give(x)}; FREE(${t});`);if(n==='set_var_ref')V(`DUP(*vr[${o.i}]->pvalue)`);break}
    case 'get_var':case 'get_var_undef':{usesOp=true;maxSt=Math.max(maxSt,2);const t=T();E(`${t} = *vr[${f.code.readUInt16LE(o.p+1)}]->pvalue;`)
     E(`if (NEVER(TAG(${t}) == JS_TAG_UNINITIALIZED)) { sp = st; if (aot_op(ctx, &fr, OP_${n}, ${P(o)}, &sp)) goto ${fail()}; ${t} = st[0]; } else ${t} = DUP(${t});`);st.push({k:'V',e:t,own:true});break}
    case 'get_field':case 'get_field2':{const [x]=pop(1),ic=`ic + ${caches++}`,t=T();E(`${t} = aot_get(ctx, ${box(x)}, ${ic}, ${P(o)});`);if(n==='get_field2')st.push(x);else release(x);const r={k:'V',e:t,own:true};st.push(r);exc(r);break}
    case 'get_length':{const [x]=pop(1),t=T();E(`${t} = aot_len(ctx, ${box(x)}, ${P(o)});`);release(x);const r={k:'V',e:t,own:true};st.push(r);exc(r);break}
    case 'put_field':{const [x,v]=pop(2),ic=`ic + ${caches++}`,r=TI();E(`${r} = aot_put(ctx, ${box(x)}, ${give(v)}, ${ic}, ${P(o)});`);release(x);check(r+' < 0');break}
    case 'get_array_el':case 'get_array_el2':{const [x,i]=pop(2),t=T();E(`${t} = ${i.k==='I'?`aot_el(ctx, ${box(x)}, NUM(${i.e}), ${P(o)})`:i.k==='D'?`aot_el_dbl(ctx, ${box(x)}, ${i.e}, ${P(o)})`:`aot_el(ctx, ${box(x)}, ${box(i)}, ${P(o)})`};`);if(n==='get_array_el2')st.push(x);release(i);if(n==='get_array_el')release(x);const r={k:'V',e:t,own:true};st.push(r);exc(r);break}
    case 'put_array_el':{const [x,i,v]=pop(3),r=TI();E(`${r} = aot_put_el(ctx, ${box(x)}, ${box(i)}, ${give(v)}, ${P(o)});`);release(i);release(x);check(r+' < 0');break}
    case 'call':case 'call_method':case 'tail_call':case 'tail_call_method':case 'call_constructor':{
     const k=o.n,meth=n.includes('method')||n==='call_constructor',x=pop(k+(meth?2:1)),args=x.slice(x.length-k);maxArgs=Math.max(maxArgs,k)
     args.forEach((a,i)=>E(`av[${i}] = ${box(a)};`));const t=T(),argv=k?'av':'NULL'
     E(`sf.cur_pc = bc + ${o.next};`)
     if(n==='call_constructor')E(`${t} = aot_new(ctx, ${box(x[0])}, ${box(x[1])}, ${k}, ${argv});`)
     else if(meth)E(`${t} = aot_call(ctx, ${box(x[1])}, ${box(x[0])}, ${k}, ${argv});`)
     else E(`${t} = aot_call(ctx, ${box(x[0])}, JS_UNDEFINED, ${k}, ${argv});`)
     for(const y of x.reverse())release(y)
     const r={k:'V',e:t,own:true}
     st.push(r);exc(r)
     if(n.startsWith('tail')){st.pop();for(const y of st)if(y.k==='V'&&y.own)E(`FREE(${y.e});`);E(`ret = ${t}; goto done;`);done=true}
     break}
    case 'array_from':usesOp=true;generic(o,o.n,1);break
    case 'return':{const [x]=pop(1);if(x.k==='V'&&!x.own&&/^l\d+$/.test(x.e)){E(`ret = ${x.e}; ${x.e} = JS_UNDEFINED;`);settle(()=>false)}else{const a=st;st=[];E(`ret = ${give(x)};`);st=a}
     for(const y of st)if(y.k==='V'&&y.own)E(`FREE(${y.e});`);E('goto done;');done=true;break}
    case 'return_undef':for(const y of st)if(y.k==='V'&&y.own)E(`FREE(${y.e});`);E('ret = JS_UNDEFINED; goto done;');done=true;break
    case 'throw':{const [x]=pop(1);E(`sf.cur_pc = bc + ${o.next}; JS_Throw(ctx, ${give(x)}); goto ${fail()};`);done=true;break}
    case 'add':case 'sub':case 'mul':case 'div':case 'mod':{
     const [x,y]=pop(2)
     if(n==='add'?(x.k!=='V'&&y.k!=='V'&&(x.k==='D'||y.k==='D')):(x.k==='D'||y.k==='D'||n==='div'&&x.k!=='V'&&y.k!=='V')){
      const a=toNum(x,o);if(a.er){release(x);check(a.er)} // only one of the two can be unknown here
      const b=toNum(y,o);if(b.er){release(y);check(b.er)}
      const d=TD(),l=a.d??a,r=b.d??b;E(`${d} = ${n==='mod'?`fmod(${l}, ${r})`:`${l} ${{add:'+',sub:'-',mul:'*',div:'/'}[n]} ${r}`};`);st.push({k:'D',e:d});break}
     const t=T();E(`${t} = aot_${n}(ctx, ${box(x)}, ${box(y)}, ${P(o)});`);release(x);release(y);const r={k:'V',e:t,own:true};st.push(r);exc(r);break}
    case 'pow':case 'shr':{const [x,y]=pop(2),t=T();E(`${t} = aot_${n}(ctx, ${box(x)}, ${box(y)}, ${P(o)});`);release(x);release(y);const r={k:'V',e:t,own:true};st.push(r);exc(r);break}
    case 'and':case 'or':case 'xor':case 'shl':case 'sar':{const [x,y]=pop(2),t=T();E(`${t} = aot_logic(ctx, OP_${n}, ${box(x)}, ${box(y)}, ${P(o)});`);release(x);release(y);const r={k:'V',e:t,own:true};st.push(r);exc(r);break}
    case 'neg':case 'not':case 'inc':case 'dec':case 'plus':{const [x]=pop(1)
     if(x.k==='D'&&n!=='not'){const d=TD();E(`${d} = ${n==='neg'?'-'+x.e:n==='plus'?x.e:x.e+(n==='inc'?' + 1':' - 1')};`);st.push({k:'D',e:d});break}
     const t=T();E(`${t} = aot_${n}(ctx, ${box(x)}, ${P(o)});`);release(x);const r={k:'V',e:t,own:true};st.push(r);exc(r);break}
    case 'post_inc':case 'post_dec':{const [x]=pop(1),a=T(),b2=T(),r=TI();E(`${r} = aot_post(ctx, ${box(x)}, ${n==='post_inc'?1:-1}, &${a}, &${b2}, ${P(o)});`);release(x);check(r+' < 0');st.push({k:'V',e:a,own:true},{k:'V',e:b2,own:true});break}
    case 'inc_loc':case 'dec_loc':{const c=cap(o.i),v=c?`vb[${o.i}]`:`l${o.i}`;wl.add(o.i);if(!c)settle(y=>y.loc==='l'+o.i);known.delete(o.i);const t=T(),q=T();E(`${t} = aot_${n.slice(0,3)}(ctx, ${v}, ${P(o)});`);check(`JS_IsException(${t})`);E(`${q} = ${v}; ${v} = ${t}; FREE(${q});`);break}
    case 'add_loc':{const [x]=pop(1),c=cap(o.i),v=c?`vb[${o.i}]`:`l${o.i}`;wl.add(o.i);if(!c)settle(y=>y.loc==='l'+o.i);known.delete(o.i);const r=TI();E(`${r} = aot_grow(ctx, &${v}, ${box(x)}, ${P(o)});`);release(x);check(r+' < 0');break}
    case 'lt':case 'lte':case 'gt':case 'gte':case 'eq':case 'neq':{const [x,y]=pop(2),r=TI(),f0=n==='neq'?'eq':n
     if(x.k!=='V'&&y.k!=='V')E(`${r} = ${x.k==='D'?x.e:'(double)'+x.e} ${{lt:'<',lte:'<=',gt:'>',gte:'>=',eq:'==',neq:'!='}[n]} ${y.k==='D'?y.e:'(double)'+y.e};`)
     else{E(`${r} = aot_${f0}(ctx, ${box(x)}, ${box(y)}, ${P(o)});`);release(x);release(y);check(r+' < 0')}
     st.push({k:'B',e:n==='neq'&&(x.k==='V'||y.k==='V')?`(!${r})`:r});break}
    case 'strict_eq':case 'strict_neq':{const [x,y]=pop(2),r=TI();E(`${r} = aot_seq(ctx, ${box(x)}, ${box(y)});`);release(x);release(y);st.push({k:'B',e:n==='strict_eq'?r:`(!${r})`});break}
    case 'lnot':{const [x]=pop(1),r=TI();E(`${r} = !${truth(x)};`);release(x);st.push({k:'B',e:r});break}
    case 'is_undefined':case 'is_null':case 'is_undefined_or_null':{const [x]=pop(1),r=TI(),e=box(x);E(`${r} = ${x.k!=='V'?0:n==='is_undefined'?`TAG(${e}) == JS_TAG_UNDEFINED`:n==='is_null'?`TAG(${e}) == JS_TAG_NULL`:`TAG(${e}) == JS_TAG_UNDEFINED || TAG(${e}) == JS_TAG_NULL`};`);release(x);st.push({k:'B',e:r});break}
    case 'typeof_is_undefined':case 'typeof_is_function':{const [x]=pop(1),r=TI();E(`${r} = aot_typeof_is(ctx, ${box(x)}, ${n.endsWith('function')?1:0});`);release(x);st.push({k:'B',e:r});break}
    case 'goto':flush();jump(o.to,o.p);done=true;break
    case 'if_true':case 'if_false':{const [x]=pop(1),r=TI();E(`${r} = ${truth(x)};`);release(x);flush();const c=n==='if_true'?r:'!'+r
     if(o.to<=o.p){E(`if (${c}) {`);jump(o.to,o.p);E('}')}else E(`if (${c}) goto L${o.to};`);E(`goto L${o.next};`);done=true;break}
    case 'catch':flush();E(`goto L${o.next};`);done=true;break
    case 'gosub':flush();E(`s${st.length} = NUM(${o.next}); goto L${o.to};`);done=true;break
    case 'ret':{const [x]=pop(1),r=TI();E(`${r} = INT(${x.e});`);flush();E(`switch (${r}) {`);for(const g of subs)if(g.back&&g.back.join()===st.map(y=>y.k==='c'?y.c:'v').join()&&start.has(g.next))E(`case ${g.next}: goto L${g.next};`);E('} abort();');done=true;break}
    case 'nip_catch':{const [x]=pop(1);while(st.at(-1).k!=='c')release(st.pop());st.pop();st.push(x);break}
    case 'for_of_start':{generic({...o},1,2);st.push({k:'c',c:0});flush();E(`goto L${o.next};`);done=true;break}
    case 'for_of_next':{const j=st.length-1-o.v;if(st[j].c!==0)throw new Unsupported(n);const a=T(),b2=TI();E(`${b2} = aot_for_of(ctx, &s${j-2}, s${j-1}, &${a}, ${P(o)} + 1);`);check(b2+' < 0');st.push({k:'V',e:a,own:true},{k:'B',e:b2});break}
    case 'iterator_close':{const [it,nx,c]=pop(3);if(c.k!=='c')release(c);release(nx);const r=TI();E(`sf.cur_pc = bc + ${o.next}; ${r} = TAG(${it.e}) != JS_TAG_UNDEFINED && aot_close_iter(ctx, ${it.e}, 0);`);release(it);check(r);break}
    case 'copy_data_properties':{const m=o.v,k=Math.max(m&3,m>>2&7,m>>5&7)+1;usesOp=true;maxSt=Math.max(maxSt,k+1);st.slice(-k).forEach((y,i)=>E(`st[${i}] = ${y.k==='c'?'JS_UNDEFINED':box(y)};`));E(`sp = st + ${k};`);E(`if (NEVER(aot_op(ctx, &fr, OP_${n}, ${P(o)}, &sp))) goto ${fail()};`);break}
    default:throw new Unsupported(n)}
   if(done)break
   p=o.next;if(lead.has(p)){flush();E(`goto L${p};`);break}
  }}
 const H=[],name='aot_'+f.hash,maxStack=Math.max(f.stack,1)
 H.push(`/* ${f.name.replace(/[^\w$. ]/g,'')} */`,`JSValue ${name}(JSContext *ctx, JSValueConst func_obj, JSValueConst this_obj, JSValueConst new_target, int argc, JSValue *argv)\n{`)
 H.push('  JSRuntime *rt = ctx->rt; JSObject *fo = OBJ(func_obj); JSFunctionBytecode *b = fo->u.func.function_bytecode; const uint8_t *bc = b->byte_code_buf; JSVarRef **vr = fo->u.func.var_refs; AotCache *ic = b->aot_ic; JSStackFrame sf; JSValue ret;')
 H.push('  if (NEVER(--ctx->interrupt_counter <= 0) && aot_poll(ctx)) return JS_EXCEPTION;\n  if (NEVER((uintptr_t)__builtin_frame_address(0) < rt->stack_limit)) return aot_overflow(ctx);')
 const need=anyCap||usesRefs
 if(nl&&need)H.push(`  JSValue vb[${nl}]; for (int i = 0; i < ${nl}; i++) vb[i] = JS_UNDEFINED;`)
 if(f.refs)H.push(`  JSVarRef *refs[${f.refs}]; for (int i = 0; i < ${f.refs}; i++) refs[i] = NULL; sf.var_refs = refs;`);else H.push('  sf.var_refs = NULL;')
 if(anyArgCap)H.push(`  JSValue ab[${na}]; for (int i = 0; i < ${na}; i++) ab[i] = i < argc ? DUP(argv[i]) : JS_UNDEFINED;`)
 else for(let i=0;i<na;i++)H.push(wa.has(i)?`  JSValue a${i} = argc > ${i} ? DUP(argv[${i}]) : JS_UNDEFINED;`:`  const JSValue a${i} = argc > ${i} ? argv[${i}] : JS_UNDEFINED;`)
 for(let i=0;i<nl;i++)if(!cap(i))H.push(`  JSValue l${i} = JS_UNDEFINED;`)
 H.push('  JSValue '+Array.from({length:maxStack+2},(_,i)=>'s'+i).join(', ')+';')
 if(maxArgs)H.push(`  JSValue av[${maxArgs}];`);if(maxSt)H.push(`  JSValue st[${maxSt+1}], *sp;`)
 for(let i=0;i<decl.length;i+=12)H.push('  '+decl.slice(i,i+12).join('; ')+';')
 H.push(`  sf.js_mode = b->js_mode; sf.arg_count = argc > ${na} ? argc : ${na}; sf.cur_func = (JSValue)func_obj; sf.arg_buf = ${anyArgCap?'ab':'argv'}; sf.var_buf = ${nl&&need?'vb':'NULL'}; sf.cur_pc = bc; sf.cur_sp = NULL; sf.prev_frame = rt->current_stack_frame; rt->current_stack_frame = &sf; ctx = b->realm;`)
 if(usesOp)H.push('  AotFrame fr = { b, func_obj, this_obj, new_target, argc, argv };')
 const X=[];for(const l of exits.values())X.push(` ${l.name}: ${l.code.join(' ').replace(/\bFREE\((\w+)\)/g,'cold_free(ctx, $1)')}`)
 const Z=[' fail: ret = JS_EXCEPTION;',' done:'];if(f.refs)Z.push('  aot_close_refs(rt, b, &sf);')
 for(let i=0;i<nl;i++)if(!cap(i)&&wl.has(i))Z.push(`  FREE(l${i});`);if(nl&&need)for(let i=0;i<nl;i++)if(cap(i))Z.push(`  FREE(vb[${i}]);`)
 if(anyArgCap)Z.push(`  for (int i = 0; i < ${na}; i++) FREE(ab[i]);`);else for(const i of wa)Z.push(`  FREE(a${i});`)
 Z.push('  rt->current_stack_frame = sf.prev_frame;\n  return ret;\n}')
 return {name,caches,text:[...H,'  goto L0;',...C,...X,...Z].join('\n')}
}
const fns=[],why=new Map,seen=new Set;let skipped=0,total=0
// The tightest loops, which do most of the work, get everything inline; for the rest small code is faster code
const heat=l=>{const f=l.split(' ',11);return [+f[1],2*f[1]/f[10].length]},work=lines.map(heat).sort((a,b)=>b[1]-a[1]),sum=work.reduce((a,b)=>a+b[0],0);let acc=0,warm=0;for(const w of work){if(acc>sum*.85)break;acc+=w[0];warm=w[1]}
for(const line of lines){const [hash,ops,args,vars,stack,refs,mode,pool,captured,numbers,code,...name]=line.split(' ')
 total+=+ops;if(seen.has(hash)){const f=fns.find(x=>x.hash===hash);if(f)f.ops+=+ops;continue}seen.add(hash)
 const f={hash,cold:2*ops/code.length<warm,ops:+ops,args:+args,vars:+vars,stack:+stack,refs:+refs,mode:+mode,captured:captured==='-'?[]:[...captured].map(c=>c==='1'),numbers:new Map(numbers==='-'?[]:numbers.split(',').map(s=>{const [i,int,...v]=s.split(':');return [+i,{int:int==='1',v:v[0]==='inf'?Infinity:v[0]==='-inf'?-Infinity:+v[0]}]})),code:Buffer.from(code,'hex'),name:name.join(' ')}
 try{Object.assign(f,{c:compile(f)});fns.push(f)}catch(e){if(!(e instanceof Unsupported))throw Object.assign(e,{message:e.message+' in '+f.name});skipped+=+ops;why.set(e.message.split(process.env.WHY??' ')[0],(why.get(e.message.split(process.env.WHY??' ')[0])??0)+ +ops)}}
fs.mkdirSync(out,{recursive:true});for(const f of fs.readdirSync(out))if(/^aot-\d+s?\.c$|^aot-table\.c$/.test(f))fs.unlinkSync(path.join(out,f))
const files=Array.from({length:+parts},()=>({n:0,t:[]})),third=Math.ceil(+parts/3);for(const f of [...fns].sort((a,b)=>b.c.text.length-a.c.text.length)){const q=(f.cold?files.slice(third):files.slice(0,third)).reduce((a,b)=>b.n<a.n?b:a);q.n+=f.c.text.length;q.t.push(f.c.text)}
files.forEach((q,i)=>fs.writeFileSync(path.join(out,`aot-${i}${i<third?'':'s'}.c`),'/* Made by compile.cjs */\n#include "quickjs-internal.h"\n'+q.t.join('\n\n')+'\n'))
fns.sort((a,b)=>a.hash<b.hash?-1:1)
fs.writeFileSync(path.join(out,'aot-table.c'),'/* Made by compile.cjs */\n#include "quickjs-internal.h"\n'+fns.map(f=>`AotFunc ${f.c.name};`).join('\n')+`\nconst AotItem aot_items[] = {\n${fns.map(f=>` { 0x${f.hash}ull, ${f.c.name}, ${f.c.caches} },`).join('\n')}\n { ~0ull, 0, 0 } };\nconst int aot_item_count = ${fns.length};\n`)
if(process.env.WHY)console.log([...why.keys()]);fs.copyFileSync(path.join(__dirname,'cold.c'),path.join(out,'aot-cold.c'))
console.log(`${fns.length} functions compiled, ${fns.filter(f=>!f.cold).length} of them inline; ${(100*fns.reduce((a,f)=>a+f.ops,0)/total).toFixed(1)}% of the instructions measured`,why.size?'left to the interpreter: '+[...why].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([k,v])=>k+' '+(100*v/total).toFixed(2)+'%').join(', '):'')
