// Makes a copy of QuickJS that can run functions compiled ahead of time: node engine.cjs <pristine source> <output folder>
// Every change is a checked replacement, so another QuickJS release stops here instead of misbehaving.
const fs=require('fs'),path=require('path'),[,,from,to]=process.argv
fs.mkdirSync(to,{recursive:true});for(const f of fs.readdirSync(from))if(/\.[ch]$|^VERSION$/.test(f))fs.copyFileSync(path.join(from,f),path.join(to,f))
for(const d of ['temporal','intl','compat'])if(fs.existsSync(path.join(from,d)))fs.cpSync(path.join(from,d),path.join(to,d),{recursive:true})
let s=fs.readFileSync(path.join(from,'quickjs.c'),'utf8')
const swap=(a,b,times=1)=>{const n=s.split(a).length-1;if(n!==times)throw Error(`engine patch: ${n} of ${times}: ${a.slice(0,70)}`);s=s.split(a).join(b)}
const interp=s.slice(s.indexOf('static JSValue JS_CallInternal(JSContext *caller_ctx'),s.indexOf('JSValue JS_Call(JSContext *ctx, JSValueConst func_obj, JSValueConst this_obj,\n'))

// Shapes get a number that changes with their contents; prototypes share an epoch. Both let compiled code trust what it saw before.
swap('    JSShape *shape_hash_next; /* in JSRuntime.shape_hash[h] list */','    uint64_t uid;\n    JSShape *shape_hash_next; /* in JSRuntime.shape_hash[h] list */')
swap('    JSShape **shape_hash;\n','    JSShape **shape_hash;\n    uint64_t shape_uid, proto_epoch; int use_aot; struct AotShared *aot_shared;\n')
swap('    uint8_t is_HTMLDDA : 1; /* specific annex B IsHtmlDDA behavior */','    uint8_t is_HTMLDDA : 1; /* specific annex B IsHtmlDDA behavior */\n    uint8_t is_proto : 1; /* some shape has this object as its prototype */')
swap('    p->is_HTMLDDA = 0;\n','    p->is_HTMLDDA = 0;\n    p->is_proto = 0;\n')
swap('    sh->proto = proto;\n    memset(sh->hash_table','    sh->proto = proto;\n    sh->uid = ++rt->shape_uid;\n    if (proto)\n        proto->is_proto = 1;\n    memset(sh->hash_table')
swap('    memcpy(&sh->header + 1, &sh1->header + 1,\n           size - sizeof(JSGCObjectHeader));','    memcpy(&sh->header + 1, &sh1->header + 1,\n           size - sizeof(JSGCObjectHeader));\n    sh->uid = ++ctx->rt->shape_uid;')
swap('    sh->prop_count = j;\n\n    p->shape = sh;','    sh->prop_count = j;\n    sh->uid = ++ctx->rt->shape_uid;\n    if (p->is_proto)\n        ctx->rt->proto_epoch++;\n\n    p->shape = sh;')
swap('    sh->hash_table[h] = sh->prop_count;\n    return 0;','    sh->hash_table[h] = sh->prop_count;\n    sh->uid = ++rt->shape_uid;\n    if (p && p->is_proto)\n        rt->proto_epoch++;\n    return 0;')
swap('            p->shape = js_dup_shape(new_sh);\n            js_free_shape(ctx->rt, sh);','            p->shape = js_dup_shape(new_sh);\n            if (p->is_proto)\n                ctx->rt->proto_epoch++;\n            js_free_shape(ctx->rt, sh);')
swap('            js_shape_hash_unlink(ctx->rt, sh);\n            sh->is_hashed = FALSE;\n        }\n    }\n    return 0;','            js_shape_hash_unlink(ctx->rt, sh);\n            sh->is_hashed = FALSE;\n        }\n    }\n    sh->uid = ++ctx->rt->shape_uid;\n    if (p->is_proto)\n        ctx->rt->proto_epoch++;\n    return 0;')
swap('    sh->proto = proto;\n    p->is_std_array_prototype = FALSE; ','    sh->proto = proto;\n    if (proto)\n        proto->is_proto = 1;\n    p->is_std_array_prototype = FALSE; ')

// The function keeps a pointer to its compiled form, looked up by a hash of its bytecode the first time it runs
swap('    int cpool_count;\n    int closure_var_count;\n','    int cpool_count;\n    int closure_var_count;\n    int aot_tried;\n    AotFunc *aot;\n    struct AotCache *aot_ic;\n    int aot_ic_count;\n#ifdef AOT_COUNT\n    uint64_t ops;\n#endif\n')
swap('typedef struct JSFunctionBytecode {','typedef JSValue AotFunc(JSContext *ctx, JSValueConst func_obj, JSValueConst this_obj, JSValueConst new_target, int argc, JSValue *argv);\ntypedef struct JSFunctionBytecode {')
swap('    b = p->u.func.function_bytecode;\n\n    if (unlikely(argc < b->arg_count || (flags','    b = p->u.func.function_bytecode;\n    if (unlikely(!b->aot_tried))\n        aot_resolve(caller_ctx, b);\n    if (b->aot)\n        return b->aot(caller_ctx, func_obj, this_obj, new_target, argc, argv);\n\n    if (unlikely(argc < b->arg_count || (flags')
swap('/* argv[] is modified if (flags & JS_CALL_FLAG_COPY_ARGV) = 0. */\nstatic JSValue JS_CallInternal(JSContext *caller_ctx','static void aot_resolve(JSContext *ctx, JSFunctionBytecode *b);\n/* argv[] is modified if (flags & JS_CALL_FLAG_COPY_ARGV) = 0. */\nstatic JSValue JS_CallInternal(JSContext *caller_ctx')
swap('    if (b->byte_code_buf)\n        free_bytecode_atoms(rt,','    if (b->aot_ic) aot_drop_all(rt, b);\n    js_free_rt(rt, b->aot_ic);\n    if (b->byte_code_buf)\n        free_bytecode_atoms(rt,')
swap('#define SWITCH(pc)      goto *dispatch_table[opcode = *pc++];','#ifdef AOT_COUNT\n#define SWITCH(pc)      { b->ops++; goto *dispatch_table[opcode = *pc++]; }\n#else\n#define SWITCH(pc)      goto *dispatch_table[opcode = *pc++];\n#endif')

// Given back in time
swap('static int JS_InitAtoms(JSRuntime *rt);\n','static int JS_InitAtoms(JSRuntime *rt);\nstatic void aot_drop_all(JSRuntime *rt, JSFunctionBytecode *b);\nstatic void aot_release(JSRuntime *rt);\n')
swap('    JS_FreeValueRT(rt, rt->current_exception);\n','    aot_release(rt);\n    JS_FreeValueRT(rt, rt->current_exception);\n')

// Less common instructions: the interpreter's own code for them, callable from compiled functions
const ops=`push_atom_value push_empty_string private_symbol push_this object special_object rest fclosure fclosure8 array_from apply check_ctor_return check_ctor init_ctor check_brand add_brand throw_error regexp get_super get_var_undef get_var put_var put_var_init get_private_field put_private_field define_private_field define_field set_name set_name_computed set_proto set_home_object define_method define_method_computed define_class define_class_computed define_array_el append copy_data_properties get_super_value put_super_value close_loc for_in_start for_in_next for_of_start for_of_next iterator_get_value_done iterator_check_object iterator_next iterator_call typeof delete in instanceof private_in to_object to_propkey get_array_el3`.split(/\s+/)
const marks=[...interp.matchAll(/^        CASE\(OP_(\w+)\):/gm)],body=new Map
for(let i=0;i<marks.length;i++){const a=marks[i].index+marks[i][0].length,z=i+1<marks.length?marks[i+1].index:interp.length;body.set(marks[i][1],{text:interp.slice(a,z),next:marks[i+1]?.[1]})}
const need=new Set(ops),cases=[]
for(const [name,b] of body)if(need.has(name)){
 need.delete(name);let t=b.text.replace(/^#define .*[^\\]$/gm,"").split(/^#define /m)[0].trim().replace(/(#if SHORT_OPCODES|#if 0|#endif)\s*$/g,'').trim()
 if(t&&!/BREAK;\s*$/.test(t.replace(/\/\*[^]*?\*\/\s*$/,'').trim())&&!/goto exception;$/.test(t))throw Error('engine patch: body of '+name)
 if(!t&&!ops.includes(b.next))throw Error('engine patch: '+name+' falls into '+b.next)
 cases.push(`    case OP_${name}:\n${t?'            '+t.replace(/\bBREAK;/g,'goto done;')+'\n            goto done;':''}`)}
if(need.size)throw Error('engine patch: no body for '+[...need])
s+=`
/* ---- compiled functions ---- */
#include "aot.h"
static int aot_loc_idx(const uint8_t *pc) { return get_u16(pc); }
int aot_op(JSContext *ctx, AotFrame *f, int opcode, const uint8_t *pc, JSValue **psp)
{
    JSRuntime *rt = ctx->rt; JSContext *caller_ctx = ctx; JSFunctionBytecode *b = f->b; JSVarRef **var_refs = b ? JS_VALUE_GET_OBJ(f->func_obj)->u.func.var_refs : NULL;
    JSStackFrame *sf = rt->current_stack_frame; JSObject *p = JS_VALUE_GET_OBJ(f->func_obj); JSValue *sp = *psp, *var_buf = sf->var_buf, ret_val, *call_argv;
    JSValueConst func_obj = f->func_obj, this_obj = f->this_obj, new_target = f->new_target; int argc = f->argc, i, call_argc; JSValue *argv = f->argv;
    sf->cur_pc = pc;
    switch (opcode) {
${cases.join('\n').replace(/^\s*#undef.*$/gm,'')}
    default: abort();
    }
 done:
    *psp = sp;
    return 0;
 exception:
    *psp = sp;
    return -1;
}
`+fs.readFileSync(path.join(__dirname,'runtime.c'),'utf8')
fs.writeFileSync(path.join(to,'quickjs.c'),s)
fs.copyFileSync(path.join(__dirname,'aot.h'),path.join(to,'aot.h'))
// What compiled functions need to know of the engine's own structures
const cut=s.indexOf('static int JS_InitAtoms(JSRuntime *rt);');if(cut<0)throw Error('engine patch: header')
fs.writeFileSync(path.join(to,'quickjs-internal.h'),s.slice(0,cut)+'\n#include "aot.h"\n')
// The compiler's table of instructions
const list=[];for(const m of fs.readFileSync(path.join(from,'quickjs-opcode.h'),'utf8').matchAll(/^(DEF|def)\(\s*(\w+),\s*(\d+),\s*(\d+),\s*(\d+),\s*(\w+)\)/gm))if(m[1]==='DEF')list.push([m[2],+m[3],+m[4],+m[5],m[6]])
fs.writeFileSync(path.join(to,'opcodes.json'),JSON.stringify(list))
