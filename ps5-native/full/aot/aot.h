/* Shared by the engine and the functions compiled by compile.cjs */
#ifndef AOT_H
#define AOT_H
typedef struct { uint64_t uid, epoch; JSObject *holder; uint32_t idx, kind; } AotEntry; /* kind 0: own, 1: from a prototype, 2: absent, 3: added by this store */
typedef struct AotCache { AotEntry e[4]; uint32_t turn; } AotCache; /* the first two are looked at inline */
typedef struct { JSFunctionBytecode *b; JSValueConst func_obj, this_obj, new_target; int argc; JSValue *argv; } AotFrame;
typedef struct { uint64_t hash; AotFunc *fn; int caches; } AotItem;
int aot_op(JSContext *ctx, AotFrame *f, int opcode, const uint8_t *pc, JSValue **psp);
JSValue aot_get_miss(JSContext *ctx, JSValueConst o, AotCache *ic, const uint8_t *pc);
JSValue aot_len_slow(JSContext *ctx, JSValueConst o, const uint8_t *pc);
int aot_put_miss(JSContext *ctx, JSValueConst o, JSValue v, AotCache *ic, const uint8_t *pc);
JSValue aot_el_slow(JSContext *ctx, JSValueConst o, JSValueConst i, const uint8_t *pc);
int aot_put_el_slow(JSContext *ctx, JSValueConst o, JSValueConst i, JSValue v, const uint8_t *pc);
JSValue aot_bin_slow(JSContext *ctx, int op, JSValueConst a, JSValueConst b, const uint8_t *pc);
JSValue aot_un_slow(JSContext *ctx, int op, JSValueConst a, const uint8_t *pc);
double aot_num_slow(JSContext *ctx, JSValueConst a, const uint8_t *pc, int *err);
int aot_cmp_slow(JSContext *ctx, int op, JSValueConst a, JSValueConst b, const uint8_t *pc); /* -1: exception */
int aot_seq_slow(JSContext *ctx, JSValueConst a, JSValueConst b);
int aot_bool_slow(JSContext *ctx, JSValueConst a);
int aot_typeof_is(JSContext *ctx, JSValueConst a, int fn);
int aot_grow_slow(JSContext *ctx, JSValue *a, JSValueConst b, const uint8_t *pc);
JSValue aot_call_other(JSContext *ctx, JSValueConst f, JSValueConst self, int argc, JSValue *argv);
JSValue aot_new(JSContext *ctx, JSValueConst f, JSValueConst target, int argc, JSValue *argv);
JSValue aot_tdz(JSContext *ctx, JSFunctionBytecode *b, int idx, int ref, const uint8_t *pc);
void aot_this_twice(JSContext *ctx);
JSValue aot_overflow(JSContext *ctx);
void aot_trace(JSContext *ctx);
int aot_close_iter(JSContext *ctx, JSValueConst it, int thrown);
void aot_close_refs(JSRuntime *rt, JSFunctionBytecode *b, JSStackFrame *sf);
JSValue aot_pc_string(JSContext *ctx, const uint8_t *pc);
extern const AotItem aot_items[]; extern const int aot_item_count;

#define AI static inline __attribute__((always_inline))
#define NEVER(x) __builtin_expect(!!(x), 0)
#define TAG JS_VALUE_GET_TAG
#define INT JS_VALUE_GET_INT
#define DBL JS_VALUE_GET_FLOAT64
#define OBJ(v) ((JSObject *)JS_VALUE_GET_PTR(v))
#define DUP(v) JS_DupValue(ctx, v)
#define FREE(v) JS_FreeValue(ctx, v)
#define BOX(d) __JS_NewFloat64(ctx, d)
#define NUM(i) JS_MKVAL(JS_TAG_INT, i)
#define BOO(i) JS_MKVAL(JS_TAG_BOOL, i)
#define ISD(v) JS_TAG_IS_FLOAT64(TAG(v))
AI JSShapeProperty *aot_props(JSShape *sh) { return (JSShapeProperty *)(sh->hash_table + sh->prop_hash_mask + 1); }
AI JSValue aot_get(JSContext *ctx, JSValueConst o, AotCache *ic, const uint8_t *pc)
{
    if (TAG(o) == JS_TAG_OBJECT) {
        JSObject *p = OBJ(o); uint64_t uid = p->shape->uid; AotEntry *e = &ic->e[0];
        if (NEVER(e->uid != uid)) { e = &ic->e[1]; if (e->uid != uid) goto miss; }
        if (e->kind == 0) return DUP(p->prop[e->idx].u.value);
        if (e->epoch == ctx->rt->proto_epoch && (!p->is_exotic || p->fast_array)) {
            if (e->kind == 1) return DUP(e->holder->prop[e->idx].u.value);
            if (e->kind == 2) return JS_UNDEFINED;
        }
    }
 miss:
    return aot_get_miss(ctx, o, ic, pc);
}
AI int aot_put(JSContext *ctx, JSValueConst o, JSValue v, AotCache *ic, const uint8_t *pc)
{
    if (TAG(o) == JS_TAG_OBJECT) {
        JSObject *p = OBJ(o); uint64_t uid = p->shape->uid; AotEntry *e = &ic->e[0];
        if (NEVER(e->uid != uid)) { e = &ic->e[1]; if (e->uid != uid) goto miss; }
        if (e->kind == 0) { JSValue *q = &p->prop[e->idx].u.value, old = *q; *q = v; FREE(old); return 0; }
        if (e->kind == 3 && e->epoch == ctx->rt->proto_epoch && p->extensible && !p->is_exotic && !p->is_proto) {
            JSShape *was = p->shape, *now = (JSShape *)e->holder;
            if (now->prop_size == was->prop_size && __js_rc(was)->ref_count > 1) { __js_rc(was)->ref_count--; __js_rc(now)->ref_count++; p->shape = now; p->prop[e->idx].u.value = v; return 0; }
        }
    }
 miss:
    return aot_put_miss(ctx, o, v, ic, pc);
}
AI JSValue aot_len(JSContext *ctx, JSValueConst o, const uint8_t *pc)
{
    int t = TAG(o);
    if (t == JS_TAG_OBJECT) {
        JSObject *p = OBJ(o);
        if (p->class_id == JS_CLASS_ARRAY) return p->prop[0].u.value; /* always a number */
        if (p->class_id >= JS_CLASS_UINT8C_ARRAY && p->class_id <= JS_CLASS_FLOAT64_ARRAY && p->shape->prop_count == 0 && !NEVER(p->u.array.count >> 31)) return NUM(p->u.array.count);
    } else if (t == JS_TAG_STRING) return NUM(((JSString *)JS_VALUE_GET_PTR(o))->len);
    return aot_len_slow(ctx, o, pc);
}
JSValue aot_el_far(JSContext *ctx, JSValueConst o, uint32_t i, const uint8_t *pc);
AI JSValue aot_el_int(JSContext *ctx, JSValueConst o, uint32_t i, const uint8_t *pc)
{
    if (TAG(o) == JS_TAG_OBJECT) {
        JSObject *p = OBJ(o);
        if (p->class_id == JS_CLASS_ARRAY) { if (i < p->u.array.count) return DUP(p->u.array.u.values[i]); }
        else if (p->class_id == JS_CLASS_FLOAT32_ARRAY && i < p->u.array.count) return BOX(p->u.array.u.float_ptr[i]);
    }
    return aot_el_far(ctx, o, i, pc);
}
AI JSValue aot_el_dbl(JSContext *ctx, JSValueConst o, double d, const uint8_t *pc)
{
    int32_t i = d >= 0 && d < 2147483647. ? (int32_t)d : -1;
    return i >= 0 && i == d ? aot_el_int(ctx, o, i, pc) : aot_el_slow(ctx, o, BOX(d), pc);
}
AI JSValue aot_el(JSContext *ctx, JSValueConst o, JSValueConst i, const uint8_t *pc)
{
    if (TAG(i) == JS_TAG_INT) return aot_el_int(ctx, o, INT(i), pc);
    if (ISD(i)) return aot_el_dbl(ctx, o, DBL(i), pc);
    return aot_el_slow(ctx, o, i, pc);
}
AI int aot_put_el(JSContext *ctx, JSValueConst o, JSValueConst k, JSValue v, const uint8_t *pc)
{
    if (ISD(k)) { double d = DBL(k); if (d >= 0 && d < 2147483647. && (int32_t)d == d) k = NUM((int32_t)d); }
    if (TAG(k) == JS_TAG_INT && TAG(o) == JS_TAG_OBJECT) {
        JSObject *p = OBJ(o); uint32_t i = INT(k);
        if (i < p->u.array.count) {
            if (p->class_id == JS_CLASS_ARRAY) { JSValue old = p->u.array.u.values[i]; p->u.array.u.values[i] = v; FREE(old); return 0; }
            if (p->class_id == JS_CLASS_FLOAT32_ARRAY) { if (ISD(v)) { p->u.array.u.float_ptr[i] = DBL(v); return 0; } if (TAG(v) == JS_TAG_INT) { p->u.array.u.float_ptr[i] = INT(v); return 0; } }
            if (p->class_id == JS_CLASS_FLOAT64_ARRAY) { if (ISD(v)) { p->u.array.u.double_ptr[i] = DBL(v); return 0; } if (TAG(v) == JS_TAG_INT) { p->u.array.u.double_ptr[i] = INT(v); return 0; } }
        }
    }
    return aot_put_el_slow(ctx, o, k, v, pc);
}
AI int aot_num(JSValueConst v, double *d) { if (ISD(v)) { *d = DBL(v); return 1; } if (TAG(v) == JS_TAG_INT) { *d = INT(v); return 1; } return 0; }
#define ARITH(name, OPC, INTS, EXPR) AI JSValue name(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { \
    double x, y; if (JS_VALUE_IS_BOTH_INT(a, b)) { INTS } \
    if (aot_num(a, &x) && aot_num(b, &y)) return BOX(EXPR); \
    return aot_bin_slow(ctx, OPC, a, b, pc); }
ARITH(aot_add, OP_add, int32_t r; if (!__builtin_add_overflow(INT(a), INT(b), &r)) return NUM(r);, x + y)
ARITH(aot_sub, OP_sub, int32_t r; if (!__builtin_sub_overflow(INT(a), INT(b), &r)) return NUM(r);, x - y)
ARITH(aot_mul, OP_mul, int32_t r; if (!__builtin_mul_overflow(INT(a), INT(b), &r) && (r || (INT(a) | INT(b)) >= 0)) return NUM(r);, x * y)
AI JSValue aot_div(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { double x, y; if (aot_num(a, &x) && aot_num(b, &y)) return BOX(x / y); return aot_bin_slow(ctx, OP_div, a, b, pc); }
AI JSValue aot_mod(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { double x, y; if (JS_VALUE_IS_BOTH_INT(a, b) && INT(a) >= 0 && INT(b) > 0) return NUM(INT(a) % INT(b)); if (aot_num(a, &x) && aot_num(b, &y)) return BOX(fmod(x, y)); return aot_bin_slow(ctx, OP_mod, a, b, pc); }
int32_t aot_i32_far(double d);
/* ToInt32 of a number */
AI int32_t aot_i32(double d) { return fabs(d) < 9e18 ? (int32_t)(int64_t)d : aot_i32_far(d); }
#define CMP(name, OPC, OPR) AI int name(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { \
    double x, y; if (JS_VALUE_IS_BOTH_INT(a, b)) return INT(a) OPR INT(b); \
    if (aot_num(a, &x) && aot_num(b, &y)) return x OPR y; \
    return aot_cmp_slow(ctx, OPC, a, b, pc); }
CMP(aot_lt, OP_lt, <) CMP(aot_lte, OP_lte, <=) CMP(aot_gt, OP_gt, >) CMP(aot_gte, OP_gte, >=)
AI int aot_eq(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc)
{
    double x, y; int t = TAG(a), u = TAG(b);
    if (JS_VALUE_IS_BOTH_INT(a, b)) return INT(a) == INT(b);
    if (t == JS_TAG_OBJECT && u == JS_TAG_OBJECT) return OBJ(a) == OBJ(b);
    if ((t == JS_TAG_NULL || t == JS_TAG_UNDEFINED) && (u == JS_TAG_NULL || u == JS_TAG_UNDEFINED)) return 1;
    if (t == JS_TAG_OBJECT && (u == JS_TAG_NULL || u == JS_TAG_UNDEFINED)) return OBJ(a)->is_HTMLDDA;
    if (aot_num(a, &x) && aot_num(b, &y)) return x == y;
    return aot_cmp_slow(ctx, OP_eq, a, b, pc);
}
AI int aot_seq(JSContext *ctx, JSValueConst a, JSValueConst b)
{
    double x, y; int t = TAG(a), u = TAG(b);
    if (JS_VALUE_IS_BOTH_INT(a, b)) return INT(a) == INT(b);
    if (t == JS_TAG_OBJECT) return u == JS_TAG_OBJECT && OBJ(a) == OBJ(b);
    if (t == JS_TAG_BOOL) return u == JS_TAG_BOOL && INT(a) == INT(b);
    if (t == JS_TAG_NULL || t == JS_TAG_UNDEFINED) return t == u;
    if (aot_num(a, &x)) return aot_num(b, &y) && x == y;
    return aot_seq_slow(ctx, a, b);
}
AI int aot_bool(JSContext *ctx, JSValueConst a)
{
    int t = TAG(a);
    if ((uint32_t)t <= JS_TAG_UNDEFINED) return INT(a) != 0;
    if (t == JS_TAG_OBJECT) return !OBJ(a)->is_HTMLDDA;
    if (ISD(a)) { double d = DBL(a); return d == d && d != 0; }
    return aot_bool_slow(ctx, a);
}
int aot_poll(JSContext *ctx);
int aot_for_of(JSContext *ctx, JSValue *it, JSValueConst next, JSValue *v, const uint8_t *pc); /* 1: finished, -1: exception */
AI JSValue aot_logic(JSContext *ctx, int op, JSValueConst a, JSValueConst b, const uint8_t *pc)
{
    int32_t i, j;
    if (TAG(a) == JS_TAG_INT) i = INT(a); else if (ISD(a)) i = aot_i32(DBL(a)); else goto slow;
    if (TAG(b) == JS_TAG_INT) j = INT(b); else if (ISD(b)) j = aot_i32(DBL(b)); else goto slow;
    switch (op) { case OP_and: return NUM(i & j); case OP_or: return NUM(i | j); case OP_xor: return NUM(i ^ j); case OP_shl: return NUM((int32_t)((uint32_t)i << (j & 31))); case OP_sar: return NUM(i >> (j & 31)); }
 slow:
    return aot_bin_slow(ctx, op, a, b, pc);
}
AI JSValue aot_shr(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc)
{
    uint32_t i; int32_t j;
    if (TAG(a) == JS_TAG_INT) i = INT(a); else if (ISD(a)) i = aot_i32(DBL(a)); else goto slow;
    if (TAG(b) == JS_TAG_INT) j = INT(b); else if (ISD(b)) j = aot_i32(DBL(b)); else goto slow;
    i >>= j & 31; return i >> 31 ? BOX((double)i) : NUM(i);
 slow:
    return aot_bin_slow(ctx, OP_shr, a, b, pc);
}
AI JSValue aot_pow(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { double x; if (TAG(b) == JS_TAG_INT && INT(b) == 2 && aot_num(a, &x)) return BOX(x * x); return aot_bin_slow(ctx, OP_pow, a, b, pc); }
AI JSValue aot_inc(JSContext *ctx, JSValueConst a, const uint8_t *pc) { if (TAG(a) == JS_TAG_INT && INT(a) != INT32_MAX) return NUM(INT(a) + 1); if (ISD(a)) return BOX(DBL(a) + 1); return aot_un_slow(ctx, OP_inc, a, pc); }
AI JSValue aot_dec(JSContext *ctx, JSValueConst a, const uint8_t *pc) { if (TAG(a) == JS_TAG_INT && INT(a) != INT32_MIN) return NUM(INT(a) - 1); if (ISD(a)) return BOX(DBL(a) - 1); return aot_un_slow(ctx, OP_dec, a, pc); }
AI JSValue aot_neg(JSContext *ctx, JSValueConst a, const uint8_t *pc) { if (TAG(a) == JS_TAG_INT && INT(a) != 0 && INT(a) != INT32_MIN) return NUM(-INT(a)); if (ISD(a)) return BOX(-DBL(a)); return aot_un_slow(ctx, OP_neg, a, pc); }
AI JSValue aot_plus(JSContext *ctx, JSValueConst a, const uint8_t *pc) { int t = TAG(a); if (t == JS_TAG_INT || ISD(a)) return a; if (t == JS_TAG_BOOL || t == JS_TAG_NULL) return NUM(INT(a)); return aot_un_slow(ctx, OP_plus, a, pc); }
AI JSValue aot_not(JSContext *ctx, JSValueConst a, const uint8_t *pc) { if (TAG(a) == JS_TAG_INT) return NUM(~INT(a)); if (ISD(a)) return NUM(~aot_i32(DBL(a))); return aot_un_slow(ctx, OP_not, a, pc); }
int aot_post_slow(JSContext *ctx, JSValueConst a, int d, JSValue *was, JSValue *now, const uint8_t *pc);
AI int aot_post(JSContext *ctx, JSValueConst a, int d, JSValue *was, JSValue *now, const uint8_t *pc)
{
    if (TAG(a) == JS_TAG_INT && INT(a) != (d > 0 ? INT32_MAX : INT32_MIN)) { *was = a; *now = NUM(INT(a) + d); return 0; }
    if (ISD(a)) { *was = a; *now = BOX(DBL(a) + d); return 0; }
    return aot_post_slow(ctx, a, d, was, now, pc);
}
AI int aot_grow(JSContext *ctx, JSValue *v, JSValueConst b, const uint8_t *pc)
{
    double x, y; int32_t r;
    if (JS_VALUE_IS_BOTH_INT(*v, b) && !__builtin_add_overflow(INT(*v), INT(b), &r)) { *v = NUM(r); return 0; }
    if (aot_num(*v, &x) && aot_num(b, &y)) { *v = BOX(x + y); return 0; }
    return aot_grow_slow(ctx, v, b, pc);
}
AI JSValue aot_call(JSContext *ctx, JSValueConst f, JSValueConst self, int argc, JSValue *argv)
{
    if (TAG(f) == JS_TAG_OBJECT) { JSObject *p = OBJ(f); if (p->class_id == JS_CLASS_BYTECODE_FUNCTION) { AotFunc *g = p->u.func.function_bytecode->aot; if (g) return g(ctx, f, self, JS_UNDEFINED, argc, argv); } }
    return aot_call_other(ctx, f, self, argc, argv);
}
/* The same operations as shared functions, for code that runs less often */
JSValue cold_get(JSContext *ctx, JSValueConst o, AotCache *ic, const uint8_t *pc);
int cold_put(JSContext *ctx, JSValueConst o, JSValue v, AotCache *ic, const uint8_t *pc);
JSValue cold_len(JSContext *ctx, JSValueConst o, const uint8_t *pc);
JSValue cold_el_int(JSContext *ctx, JSValueConst o, uint32_t i, const uint8_t *pc);
JSValue cold_el_dbl(JSContext *ctx, JSValueConst o, double d, const uint8_t *pc);
JSValue cold_el(JSContext *ctx, JSValueConst o, JSValueConst i, const uint8_t *pc);
int cold_put_el(JSContext *ctx, JSValueConst o, JSValueConst k, JSValue v, const uint8_t *pc);
JSValue cold_div(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc);
JSValue cold_mod(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc);
int cold_eq(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc);
int cold_seq(JSContext *ctx, JSValueConst a, JSValueConst b);
int cold_bool(JSContext *ctx, JSValueConst a);
JSValue cold_logic(JSContext *ctx, int op, JSValueConst a, JSValueConst b, const uint8_t *pc);
JSValue cold_shr(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc);
JSValue cold_pow(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc);
JSValue cold_inc(JSContext *ctx, JSValueConst a, const uint8_t *pc);
JSValue cold_dec(JSContext *ctx, JSValueConst a, const uint8_t *pc);
JSValue cold_neg(JSContext *ctx, JSValueConst a, const uint8_t *pc);
JSValue cold_plus(JSContext *ctx, JSValueConst a, const uint8_t *pc);
JSValue cold_not(JSContext *ctx, JSValueConst a, const uint8_t *pc);
int cold_post(JSContext *ctx, JSValueConst a, int d, JSValue *was, JSValue *now, const uint8_t *pc);
int cold_grow(JSContext *ctx, JSValue *v, JSValueConst b, const uint8_t *pc);
JSValue cold_call(JSContext *ctx, JSValueConst f, JSValueConst self, int argc, JSValue *argv);
JSValue cold_add(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc);
JSValue cold_sub(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc);
JSValue cold_mul(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc);
int cold_lt(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc);
int cold_lte(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc);
int cold_gt(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc);
int cold_gte(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc);
void cold_free(JSContext *ctx, JSValue v);
#endif
