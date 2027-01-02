/* Shared versions of the operations in aot.h */
#include "quickjs-internal.h"
JSValue aot_el_far(JSContext *ctx, JSValueConst o, uint32_t i, const uint8_t *pc)
{
    if (TAG(o) == JS_TAG_OBJECT) {
        JSObject *p = OBJ(o);
        if (p->class_id >= JS_CLASS_UINT8C_ARRAY && p->class_id <= JS_CLASS_FLOAT64_ARRAY && i < p->u.array.count) switch (p->class_id) {
            case JS_CLASS_FLOAT64_ARRAY: return BOX(p->u.array.u.double_ptr[i]);
            case JS_CLASS_UINT8_ARRAY: case JS_CLASS_UINT8C_ARRAY: return NUM(p->u.array.u.uint8_ptr[i]);
            case JS_CLASS_UINT16_ARRAY: return NUM(p->u.array.u.uint16_ptr[i]);
            case JS_CLASS_INT32_ARRAY: return NUM(p->u.array.u.int32_ptr[i]);
        }
    }
    return aot_el_slow(ctx, o, NUM(i), pc);
}
JSValue cold_get(JSContext *ctx, JSValueConst o, AotCache *ic, const uint8_t *pc) { return aot_get(ctx, o, ic, pc); }
int cold_put(JSContext *ctx, JSValueConst o, JSValue v, AotCache *ic, const uint8_t *pc) { return aot_put(ctx, o, v, ic, pc); }
JSValue cold_len(JSContext *ctx, JSValueConst o, const uint8_t *pc) { return aot_len(ctx, o, pc); }
JSValue cold_el_int(JSContext *ctx, JSValueConst o, uint32_t i, const uint8_t *pc) { return aot_el_int(ctx, o, i, pc); }
JSValue cold_el_dbl(JSContext *ctx, JSValueConst o, double d, const uint8_t *pc) { return aot_el_dbl(ctx, o, d, pc); }
JSValue cold_el(JSContext *ctx, JSValueConst o, JSValueConst i, const uint8_t *pc) { return aot_el(ctx, o, i, pc); }
int cold_put_el(JSContext *ctx, JSValueConst o, JSValueConst k, JSValue v, const uint8_t *pc) { return aot_put_el(ctx, o, k, v, pc); }
JSValue cold_div(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { return aot_div(ctx, a, b, pc); }
JSValue cold_mod(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { return aot_mod(ctx, a, b, pc); }
int cold_eq(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { return aot_eq(ctx, a, b, pc); }
int cold_seq(JSContext *ctx, JSValueConst a, JSValueConst b) { return aot_seq(ctx, a, b); }
int cold_bool(JSContext *ctx, JSValueConst a) { return aot_bool(ctx, a); }
JSValue cold_logic(JSContext *ctx, int op, JSValueConst a, JSValueConst b, const uint8_t *pc) { return aot_logic(ctx, op, a, b, pc); }
JSValue cold_shr(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { return aot_shr(ctx, a, b, pc); }
JSValue cold_pow(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { return aot_pow(ctx, a, b, pc); }
JSValue cold_inc(JSContext *ctx, JSValueConst a, const uint8_t *pc) { return aot_inc(ctx, a, pc); }
JSValue cold_dec(JSContext *ctx, JSValueConst a, const uint8_t *pc) { return aot_dec(ctx, a, pc); }
JSValue cold_neg(JSContext *ctx, JSValueConst a, const uint8_t *pc) { return aot_neg(ctx, a, pc); }
JSValue cold_plus(JSContext *ctx, JSValueConst a, const uint8_t *pc) { return aot_plus(ctx, a, pc); }
JSValue cold_not(JSContext *ctx, JSValueConst a, const uint8_t *pc) { return aot_not(ctx, a, pc); }
int cold_post(JSContext *ctx, JSValueConst a, int d, JSValue *was, JSValue *now, const uint8_t *pc) { return aot_post(ctx, a, d, was, now, pc); }
int cold_grow(JSContext *ctx, JSValue *v, JSValueConst b, const uint8_t *pc) { return aot_grow(ctx, v, b, pc); }
JSValue cold_call(JSContext *ctx, JSValueConst f, JSValueConst self, int argc, JSValue *argv) { return aot_call(ctx, f, self, argc, argv); }
JSValue cold_add(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { return aot_add(ctx, a, b, pc); }
JSValue cold_sub(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { return aot_sub(ctx, a, b, pc); }
JSValue cold_mul(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { return aot_mul(ctx, a, b, pc); }
int cold_lt(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { return aot_lt(ctx, a, b, pc); }
int cold_lte(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { return aot_lte(ctx, a, b, pc); }
int cold_gt(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { return aot_gt(ctx, a, b, pc); }
int cold_gte(JSContext *ctx, JSValueConst a, JSValueConst b, const uint8_t *pc) { return aot_gte(ctx, a, b, pc); }
void cold_free(JSContext *ctx, JSValue v) { FREE(v); }
