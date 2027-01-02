/* Runs one script: run <file> [compiled]. print() writes a line. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "quickjs.h"
void JS_UseCompiled(JSRuntime *rt);extern int aot_used;extern void JS_DumpHot(JSRuntime *rt) __attribute__((weak));
static JSValue print(JSContext *c, JSValueConst t, int n, JSValueConst *v) { for (int i = 0; i < n; i++) { const char *s = JS_ToCString(c, v[i]); printf("%s%s", i ? " " : "", s ? s : "?"); JS_FreeCString(c, s); } putchar('\n'); return JS_UNDEFINED; }
int main(int n, char **a)
{
    FILE *f = fopen(a[1], "rb"); fseek(f, 0, 2); long z = ftell(f); rewind(f); char *s = malloc(z + 1); fread(s, 1, z, f); s[z] = 0; fclose(f);
    JSRuntime *rt = JS_NewRuntime(); JS_SetMaxStackSize(rt, 2 << 20); if (n > 2) JS_UseCompiled(rt); JSContext *c = JS_NewContext(rt);
    JSValue g = JS_GetGlobalObject(c); JS_SetPropertyStr(c, g, "print", JS_NewCFunction(c, print, "print", 1)); JS_FreeValue(c, g);
    JSValue r = JS_Eval(c, s, z, a[1], strstr(a[1], ".mjs") ? JS_EVAL_TYPE_MODULE : JS_EVAL_TYPE_GLOBAL); int bad = 0;
    if (JS_IsException(r)) { JSValue e = JS_GetException(c); print(c, e, 1, &e); JSValue k = JS_GetPropertyStr(c, e, "stack"); print(c, k, 1, &k); JS_FreeValue(c, k); JS_FreeValue(c, e); bad = 1; } JS_FreeValue(c, r);
    JSContext *c1; while (JS_ExecutePendingJob(rt, &c1) > 0);
    JS_RunGC(rt); if (JS_DumpHot) JS_DumpHot(rt);
    fflush(stdout); JS_FreeContext(c); JS_FreeRuntime(rt); free(s); fprintf(stderr, "compiled functions used: %d\n", aot_used); return bad;
}
