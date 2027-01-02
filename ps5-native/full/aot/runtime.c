/* Slow paths of compiled functions. Values passed in are borrowed unless they are stored. */
static int aot_ready;
static uint64_t aot_mix(uint64_t h, uint64_t v) { for (int i = 0; i < 8; i++) { h ^= (uint8_t)(v >> (8 * i)); h *= 1099511628211ull; } return h; }
/* Atoms made while running have different numbers each time, so they do not count */
uint64_t aot_hash(JSFunctionBytecode *b)
{
    uint64_t h = 14695981039346656037ull; int pos = 0, i;
    h = aot_mix(h, b->arg_count | (uint64_t)b->var_count << 16 | (uint64_t)b->stack_size << 32 | (uint64_t)b->var_ref_count << 48); h = aot_mix(h, b->js_mode | b->func_kind << 8 | (uint64_t)b->byte_code_len << 32);
    for (i = 0; i < b->arg_count + b->var_count; i++) h = aot_mix(h, b->vardefs[i].is_captured ? 1 + b->vardefs[i].var_ref_idx : 0);
    for (i = 0; i < b->cpool_count; i++) { int t = JS_VALUE_GET_NORM_TAG(b->cpool[i]); uint64_t v = 0; if (t == JS_TAG_FLOAT64) { double d = JS_VALUE_GET_FLOAT64(b->cpool[i]); memcpy(&v, &d, 8); } else if (t == JS_TAG_INT) v = JS_VALUE_GET_INT(b->cpool[i]); h = aot_mix(h, t); h = aot_mix(h, v); }
    while (pos < b->byte_code_len) {
        int op = b->byte_code_buf[pos], len = short_opcode_info(op).size, f = short_opcode_info(op).fmt, k = pos;
        h = aot_mix(h, op);
        if (f == OP_FMT_atom || f == OP_FMT_atom_u8 || f == OP_FMT_atom_u16 || f == OP_FMT_atom_label_u8 || f == OP_FMT_atom_label_u16) { uint32_t a = get_u32(b->byte_code_buf + pos + 1); h = aot_mix(h, a < JS_ATOM_END || __JS_AtomIsTaggedInt(a) ? a : 0xffffffffffull); k += 4; }
        for (k++; k < pos + len; k++) h = (h ^ b->byte_code_buf[k]) * 1099511628211ull;
        pos += len;
    }
    return h;
}
/* Only the runtime that asks for it: caches are not shared between threads */
typedef struct AotShared { AotEntry e; JSAtom atom; } AotShared;
#define AOT_SHARED 8192
void JS_UseCompiled(JSRuntime *rt) { if ((rt->aot_shared = js_mallocz_rt(rt, sizeof(AotShared) * AOT_SHARED))) rt->use_aot = 1; }
int aot_used;
static void aot_resolve(JSContext *ctx, JSFunctionBytecode *b)
{
    b->aot_tried = 1;
    if (!ctx->rt->use_aot || b->func_kind != JS_FUNC_NORMAL || !aot_item_count) return;
    uint64_t h = aot_hash(b); int lo = 0, hi = aot_item_count - 1;
    while (lo < hi) { int m = (lo + hi) / 2; if (aot_items[m].hash < h) lo = m + 1; else hi = m; }
    if (aot_items[lo].hash != h) return;
    if (aot_items[lo].caches && !(b->aot_ic = js_mallocz_rt(ctx->rt, sizeof(AotCache) * aot_items[lo].caches))) return;
    b->aot_ic_count = aot_items[lo].caches; b->aot = aot_items[lo].fn; aot_used++;
}
static void aot_drop(JSRuntime *rt, AotEntry *e) { if (e->kind == 3 && e->holder) js_free_shape(rt, (JSShape *)e->holder); e->holder = NULL; e->uid = 0; e->kind = 0; }
static void aot_drop_all(JSRuntime *rt, JSFunctionBytecode *b) { for (int i = 0; i < b->aot_ic_count; i++) { for (int k = 0; k < 4; k++) aot_drop(rt, &b->aot_ic[i].e[k]); } }
/* The caches hold shapes, which hold prototypes: let go before the runtime looks for leaks */
static void aot_release(JSRuntime *rt)
{
    struct list_head *el; rt->use_aot = 0; js_free_rt(rt, rt->aot_shared); rt->aot_shared = NULL;
    for (;;) { int n = 0; list_for_each(el, &rt->gc_obj_list) { JSGCObjectHeader *h = list_entry(el, JSGCObjectHeader, link); if (js_rc(h)->gc_obj_type == JS_GC_OBJ_TYPE_FUNCTION_BYTECODE) { JSFunctionBytecode *b = (void *)h; if (b->aot_ic_count) { int c = b->aot_ic_count; AotCache *ic = b->aot_ic; b->aot_ic_count = 0; b->aot_ic = NULL; b->aot = NULL; for (int i = 0; i < c; i++) { for (int k = 0; k < 4; k++) aot_drop(rt, &ic[i].e[k]); } js_free_rt(rt, ic); n = 1; break; } } } if (!n) break; }
}
#define AT(pc) (ctx->rt->current_stack_frame->cur_pc = (pc))
static AotEntry *aot_slot(JSContext *ctx, AotCache *ic) { AotEntry *e = &ic->e[ic->turn++ & 3]; aot_drop(ctx->rt, e); return e; }
static no_inline JSValue aot_get_any(JSContext *ctx, JSValueConst o, JSAtom atom, const uint8_t *pc)
{
    AT(pc + 4); JS_DupValue(ctx, o); JSValue v = JS_GetPropertyInternal(ctx, o, atom, o, 0); JS_FreeValue(ctx, o); return v;
}
/* kind 4: an accessor on a prototype, 5: an accessor of its own */
static JSValue aot_fetch(JSContext *ctx, JSValueConst o, JSObject *p, AotEntry *e, const uint8_t *pc)
{
    JSObject *g;
    switch (e->kind) {
    case 0: return JS_DupValue(ctx, p->prop[e->idx].u.value);
    case 1: return JS_DupValue(ctx, e->holder->prop[e->idx].u.value);
    case 2: return JS_UNDEFINED;
    case 4: g = e->holder->prop[e->idx].u.getset->getter; break;
    default: g = p->prop[e->idx].u.getset->getter; break;
    }
    if (!g) return JS_UNDEFINED;
    JSValue f = JS_DupValue(ctx, JS_MKPTR(JS_TAG_OBJECT, g)), v; JS_DupValue(ctx, o); AT(pc + 4);
    v = JS_CallInternal(ctx, f, o, JS_UNDEFINED, 0, NULL, JS_CALL_FLAG_COPY_ARGV); JS_FreeValue(ctx, f); JS_FreeValue(ctx, o); return v;
}
#define PLAIN_NAMES(p) (!(p)->is_exotic || ((p)->fast_array && ((p)->class_id == JS_CLASS_ARRAY || (p)->class_id == JS_CLASS_ARGUMENTS || ((p)->class_id >= JS_CLASS_UINT8C_ARRAY && (p)->class_id <= JS_CLASS_FLOAT64_ARRAY && JS_AtomIsNumericIndex(ctx, atom) == 0))))
JSValue aot_get_miss(JSContext *ctx, JSValueConst o, AotCache *ic, const uint8_t *pc)
{
    JSAtom atom = get_u32(pc); JSObject *p0, *p; JSProperty *pr; JSShapeProperty *prs; AotEntry n; int t = JS_VALUE_GET_NORM_TAG(o);
    if (t == JS_TAG_OBJECT) {
        p0 = JS_VALUE_GET_OBJ(o); uint64_t uid = p0->shape->uid;
        for (int i = 0; i < 4; i++) { AotEntry *e = &ic->e[i]; if (e->uid == uid && (e->kind == 0 || e->epoch == ctx->rt->proto_epoch)) return aot_fetch(ctx, o, p0, e, pc); }
    } else if (__JS_AtomIsTaggedInt(atom) || atom == JS_ATOM_length) return aot_get_any(ctx, o, atom, pc);
    else if (t == JS_TAG_STRING || t == JS_TAG_STRING_ROPE) p0 = JS_VALUE_GET_OBJ(ctx->class_proto[JS_CLASS_STRING]);
    else if (t == JS_TAG_INT || t == JS_TAG_FLOAT64) p0 = JS_VALUE_GET_OBJ(ctx->class_proto[JS_CLASS_NUMBER]);
    else return aot_get_any(ctx, o, atom, pc);
    AotShared *q = &ctx->rt->aot_shared[((p0->shape->uid * 0x9E3779B97F4A7C15ull >> 40) ^ atom) & (AOT_SHARED - 1)];
    if (!(q->atom == atom && q->e.uid == p0->shape->uid && q->e.epoch == ctx->rt->proto_epoch)) {
        for (p = p0;;) {
            prs = find_own_property(&pr, p, atom);
            if (prs) {
                int k = prs->flags & JS_PROP_TMASK; if (k != JS_PROP_NORMAL && k != JS_PROP_GETSET) return aot_get_any(ctx, o, atom, pc);
                n.kind = k == JS_PROP_NORMAL ? p != p0 : p != p0 ? 4 : 5; n.holder = p; n.idx = pr - p->prop; break;
            }
            if (t == JS_TAG_OBJECT || p != p0) if (!PLAIN_NAMES(p)) return aot_get_any(ctx, o, atom, pc);
            if (!p->shape->proto) { n.kind = 2; n.holder = NULL; n.idx = 0; break; }
            p = p->shape->proto;
        }
        n.uid = p0->shape->uid; n.epoch = ctx->rt->proto_epoch; q->e = n; q->atom = atom;
    }
    /* a place that sees very many kinds of object stays with the shared table */
    n = q->e; if (t == JS_TAG_OBJECT && ic->turn < 32) { AotEntry *e = aot_slot(ctx, ic); *e = n; if (n.kind != 1 && n.kind != 4) e->holder = NULL; }
    return aot_fetch(ctx, o, p0, &n, pc);
}
int aot_put_miss(JSContext *ctx, JSValueConst o, JSValue v, AotCache *ic, const uint8_t *pc)
{
    JSAtom atom = get_u32(pc); JSShape *was = NULL; JSObject *p = NULL;
    if (JS_VALUE_GET_TAG(o) == JS_TAG_OBJECT) {
        JSProperty *pr; p = JS_VALUE_GET_OBJ(o);
        for (int i = 2; i < 4; i++) { AotEntry *e = &ic->e[i]; if (e->uid == p->shape->uid && e->kind == 0) { set_value(ctx, &p->prop[e->idx].u.value, v); return 0; } } JSShapeProperty *prs = find_own_property(&pr, p, atom);
        if (prs && (prs->flags & (JS_PROP_TMASK | JS_PROP_WRITABLE | JS_PROP_LENGTH)) == JS_PROP_WRITABLE) {
            AotEntry *e = aot_slot(ctx, ic); e->kind = 0; e->uid = p->shape->uid; e->idx = pr - p->prop;
            set_value(ctx, &pr->u.value, v); return 0;
        }
        if (!prs && !p->is_exotic && !p->is_proto && p->extensible && p->shape->is_hashed) was = p->shape;
    }
    AT(pc + 4); JS_DupValue(ctx, o);
    uint64_t uid = was ? was->uid : 0, epoch = ctx->rt->proto_epoch; int count = was ? was->prop_count : 0;
    int ret = JS_SetPropertyInternal(ctx, o, atom, v, o, JS_PROP_THROW_STRICT);
    /* a plain new property at the end: the next object of this shape can go straight there */
    if (ret >= 0 && was && p->shape->is_hashed && p->shape->prop_count == count + 1 && epoch == ctx->rt->proto_epoch && uid) {
        JSShapeProperty *last = &get_shape_prop(p->shape)[count];
        if (last->atom == atom && last->flags == JS_PROP_C_W_E && p->shape->uid != uid) { AotEntry *e = aot_slot(ctx, ic); e->kind = 3; e->uid = uid; e->epoch = epoch; e->holder = (JSObject *)js_dup_shape(p->shape); e->idx = count; }
    }
    JS_FreeValue(ctx, o);
    return ret < 0 ? -1 : 0;
}
JSValue aot_len_slow(JSContext *ctx, JSValueConst o, const uint8_t *pc) { AT(pc); JS_DupValue(ctx, o); JSValue v = JS_GetPropertyInternal(ctx, o, JS_ATOM_length, o, 0); JS_FreeValue(ctx, o); return v; }
JSValue aot_el_slow(JSContext *ctx, JSValueConst o, JSValueConst i, const uint8_t *pc) { AT(pc); JS_DupValue(ctx, o); JSValue v = JS_GetPropertyValue(ctx, o, JS_DupValue(ctx, i)); JS_FreeValue(ctx, o); return v; }
int aot_put_el_slow(JSContext *ctx, JSValueConst o, JSValueConst i, JSValue v, const uint8_t *pc) { AT(pc); JS_DupValue(ctx, o); int r = JS_SetPropertyValue(ctx, o, JS_DupValue(ctx, i), v, JS_PROP_THROW_STRICT); JS_FreeValue(ctx, o); return r < 0 ? -1 : 0; }
JSValue aot_bin_slow(JSContext *ctx, int op, JSValueConst a, JSValueConst b, const uint8_t *pc)
{
    JSValue s[2] = { JS_DupValue(ctx, a), JS_DupValue(ctx, b) }; int r; AT(pc);
    switch (op) {
    case OP_add: if (JS_IsString(a) && JS_IsString(b)) return JS_ConcatString(ctx, s[0], s[1]); r = js_add_slow(ctx, s + 2); break;
    case OP_sub: case OP_mul: case OP_div: case OP_mod: case OP_pow: r = js_binary_arith_slow(ctx, s + 2, op); break;
    case OP_shr: r = js_shr_slow(ctx, s + 2); break;
    default: r = js_binary_logic_slow(ctx, s + 2, op); break;
    }
    return r ? JS_EXCEPTION : s[0];
}
JSValue aot_un_slow(JSContext *ctx, int op, JSValueConst a, const uint8_t *pc) { JSValue s[1] = { JS_DupValue(ctx, a) }; AT(pc); return (op == OP_not ? js_not_slow(ctx, s + 1) : js_unary_arith_slow(ctx, s + 1, op)) ? JS_EXCEPTION : s[0]; }
double aot_num_slow(JSContext *ctx, JSValueConst a, const uint8_t *pc, int *err) { double d = 0; AT(pc); JS_DupValue(ctx, a); if (JS_ToFloat64(ctx, &d, a)) *err = 1; JS_FreeValue(ctx, a); return d; }
int32_t aot_i32_far(double d) { int32_t r; JS_ToInt32Free(NULL, &r, __JS_NewFloat64(NULL, d)); return r; }
int aot_cmp_slow(JSContext *ctx, int op, JSValueConst a, JSValueConst b, const uint8_t *pc)
{
    JSValue s[2] = { JS_DupValue(ctx, a), JS_DupValue(ctx, b) }; AT(pc);
    if (op == OP_eq ? js_eq_slow(ctx, s + 2, 0) : js_relational_slow(ctx, s + 2, op)) return -1;
    return JS_VALUE_GET_INT(s[0]);
}
int aot_seq_slow(JSContext *ctx, JSValueConst a, JSValueConst b)
{
    if (JS_VALUE_GET_TAG(a) == JS_TAG_STRING && JS_VALUE_GET_TAG(b) == JS_TAG_STRING) return js_string_eq(ctx, JS_VALUE_GET_STRING(a), JS_VALUE_GET_STRING(b));
    return js_strict_eq2(ctx, a, b, JS_EQ_STRICT);
}
int aot_bool_slow(JSContext *ctx, JSValueConst a) { return JS_ToBoolFree(ctx, JS_DupValue(ctx, a)) != 0; }
int aot_typeof_is(JSContext *ctx, JSValueConst a, int fn) { return js_operator_typeof(ctx, a) == (fn ? JS_ATOM_function : JS_ATOM_undefined); }
/* a += b. Text grows in place when nothing else holds it. */
int aot_grow_slow(JSContext *ctx, JSValue *a, JSValueConst b, const uint8_t *pc)
{
    if (JS_VALUE_GET_TAG(*a) == JS_TAG_STRING && JS_VALUE_GET_TAG(b) == JS_TAG_STRING && JS_ConcatStringInPlace(ctx, JS_VALUE_GET_STRING(*a), b)) return 0;
    JSValue r = aot_bin_slow(ctx, OP_add, *a, b, pc);
    if (JS_IsException(r)) return -1;
    set_value(ctx, a, r); return 0;
}
int aot_post_slow(JSContext *ctx, JSValueConst a, int d, JSValue *was, JSValue *now, const uint8_t *pc)
{
    JSValue s[2] = { JS_DupValue(ctx, a), JS_UNDEFINED }; AT(pc);
    if (js_post_inc_slow(ctx, s + 1, d > 0 ? OP_post_inc : OP_post_dec)) { JS_FreeValue(ctx, s[0]); return -1; }
    *was = s[0]; *now = s[1]; return 0;
}
int aot_poll(JSContext *ctx) { return __js_poll_interrupts(ctx); }
int aot_for_of(JSContext *ctx, JSValue *it, JSValueConst next, JSValue *v, const uint8_t *pc)
{
    JSValue s[5] = { *it, next, JS_UNDEFINED }; AT(pc);
    int r = js_for_of_next(ctx, s + 3, -3); *it = s[0];
    if (r) return -1;
    *v = s[3]; return JS_VALUE_GET_BOOL(s[4]);
}
JSValue aot_call_other(JSContext *ctx, JSValueConst f, JSValueConst self, int argc, JSValue *argv)
{
    if (JS_VALUE_GET_TAG(f) == JS_TAG_OBJECT) {
        JSObject *p = JS_VALUE_GET_OBJ(f);
        if (p->class_id == JS_CLASS_C_FUNCTION && argc > 0) {
            double x, y; int k = p->u.cfunc.cproto;
            if (k == JS_CFUNC_f_f && aot_num(argv[0], &x)) return JS_NewFloat64(ctx, p->u.cfunc.c_function.f_f(x));
            if (argc > 1 && aot_num(argv[0], &x) && aot_num(argv[1], &y)) {
                if (k == JS_CFUNC_f_f_f) return JS_NewFloat64(ctx, p->u.cfunc.c_function.f_f_f(x, y));
                if (argc == 2 && k == JS_CFUNC_generic_magic && p->u.cfunc.c_function.generic_magic == js_math_min_max && x != y && x == x && y == y) return JS_DupValue(ctx, (x > y) == (p->u.cfunc.magic != 0) ? argv[0] : argv[1]);
            }
        }
    }
    return JS_CallInternal(ctx, f, self, JS_UNDEFINED, argc, argv, JS_CALL_FLAG_COPY_ARGV);
}
JSValue aot_new(JSContext *ctx, JSValueConst f, JSValueConst target, int argc, JSValue *argv) { return JS_CallConstructorInternal(ctx, f, target, argc, argv, JS_CALL_FLAG_COPY_ARGV); }
JSValue aot_tdz(JSContext *ctx, JSFunctionBytecode *b, int idx, int ref, const uint8_t *pc) { AT(pc); return JS_ThrowReferenceErrorUninitialized2(ctx, b, idx, ref); }
void aot_this_twice(JSContext *ctx) { JS_ThrowReferenceError(ctx, "'this' can be initialized only once"); }
JSValue aot_overflow(JSContext *ctx) { return JS_ThrowStackOverflow(ctx); }
void aot_trace(JSContext *ctx) { JSRuntime *rt = ctx->rt; if (is_backtrace_needed(ctx, rt->current_exception)) build_backtrace(ctx, rt->current_exception, NULL, 0, 0, 0); }
int aot_close_iter(JSContext *ctx, JSValueConst it, int thrown) { return JS_IteratorClose(ctx, it, thrown); }
void aot_close_refs(JSRuntime *rt, JSFunctionBytecode *b, JSStackFrame *sf) { close_var_refs(rt, b, sf); }
JSValue aot_pc_string(JSContext *ctx, const uint8_t *pc) { return JS_AtomToValue(ctx, get_u32(pc)); }
#ifdef AOT_COUNT
/* Writes every function that ran, with all the compiler needs */
void JS_DumpHot(JSRuntime *rt)
{
    struct list_head *el; FILE *f = fopen("hot.txt", "a"); char name[128]; int i; uint64_t least = getenv("AOT_MIN") ? atoll(getenv("AOT_MIN")) : 2000;
    list_for_each(el, &rt->gc_obj_list) {
        JSGCObjectHeader *h = list_entry(el, JSGCObjectHeader, link); if (js_rc(h)->gc_obj_type != JS_GC_OBJ_TYPE_FUNCTION_BYTECODE) continue;
        JSFunctionBytecode *b = (void *)h; if (b->ops < least || b->func_kind != JS_FUNC_NORMAL) continue;
        fprintf(f, "%016llx %llu %d %d %d %d %d %d", (unsigned long long)aot_hash(b), (unsigned long long)b->ops, b->arg_count, b->var_count, b->stack_size, b->var_ref_count, b->js_mode, b->cpool_count);
        fputc(' ', f); for (i = 0; i < b->arg_count + b->var_count; i++) fputc(b->vardefs[i].is_captured ? '1' : '0', f); if (!i) fputc('-', f);
        fputc(' ', f); int any = 0; for (i = 0; i < b->cpool_count; i++) { double d; if (aot_num(b->cpool[i], &d)) { fprintf(f, "%s%d:%d:%.17g", any++ ? "," : "", i, JS_VALUE_GET_TAG(b->cpool[i]) == JS_TAG_INT, d); } } if (!any) fputc('-', f);
        fputc(' ', f); for (i = 0; i < b->byte_code_len; i++) fprintf(f, "%02x", b->byte_code_buf[i]);
        fprintf(f, " %s\n", JS_AtomGetStrRT(rt, name, sizeof name, b->func_name));
    }
    fclose(f);
}
#endif
