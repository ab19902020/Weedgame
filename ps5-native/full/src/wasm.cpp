// WebAssembly without a compiler at run time: the game's modules were turned into C when this was built.
#include <setjmp.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <iterator>
#include <type_traits>
#include <utility>
#include <vector>
#include "host.hpp"
#include "wasm-rt.h"
struct Instance{void*w;wasm_rt_memory_t*memory;JSContext*c;JSValue imports,buffer;uint8_t*data;uint64_t size;size_t kind;};
static JSClassID instanceClass;
static thread_local jmp_buf*way;static thread_local bool thrown;
// A trap leaves the compiled code for the nearest call into it
extern "C" void wasmTrap(wasm_rt_trap_t k){thrown=false;if(!way){printf("wasm trap %s\n",wasm_rt_strerror(k));abort();}longjmp(*way,1+(int)k);}
typedef JSValue Gate(JSContext*,Instance*,int,JSValueConst*);struct Export{const char*name;Gate*go;};
template<class T>static T take(JSContext*c,int n,JSValueConst*a,int i){if(i>=n)return T(0);if constexpr(std::is_floating_point_v<T>){double d=0;JS_ToFloat64(c,&d,a[i]);return (T)d;}else if constexpr(sizeof(T)==8){int64_t v=0;JS_ToBigInt64(c,&v,a[i]);return (T)v;}else{if(JS_IsBool(a[i]))return JS_ToBool(c,a[i]);int32_t v=0;JS_ToInt32(c,&v,a[i]);return (T)v;}}
template<class T>static JSValue give(JSContext*c,T v){if constexpr(std::is_floating_point_v<T>)return JS_NewFloat64(c,v);else if constexpr(sizeof(T)==8)return JS_NewBigInt64(c,(int64_t)v);else return JS_NewInt32(c,(int32_t)v);}
template<class F>struct Shape;template<class R,class W,class...A>struct Shape<R(W*,A...)>{
 template<R(*f)(W*,A...),size_t...I>static JSValue call(JSContext*c,Instance*n,int argc,JSValueConst*a,std::index_sequence<I...>){(void)argc;(void)a;if constexpr(std::is_void_v<R>){f((W*)n->w,take<A>(c,argc,a,I)...);return JS_UNDEFINED;}else return give<R>(c,f((W*)n->w,take<A>(c,argc,a,I)...));}
 static constexpr size_t count=sizeof...(A);};
template<auto*f>static JSValue gate(JSContext*c,Instance*n,int argc,JSValueConst*a){typedef Shape<std::remove_pointer_t<decltype(f)>> S;return S::template call<f>(c,n,argc,a,std::make_index_sequence<S::count>());}
// An import: k is its place in the table. What the script throws is carried over the compiled code.
template<class R,class...A>static R ask(Instance*n,int k,A...a){auto c=n->c;JSValue v[sizeof...(A)+1]={give<A>(c,a)...,JS_UNDEFINED};auto f=JS_GetPropertyUint32(c,n->imports,k);auto keep=way;auto r=JS_Call(c,f,JS_UNDEFINED,sizeof...(A),v);way=keep;JS_FreeValue(c,f);for(size_t i=0;i<sizeof...(A);i++)JS_FreeValue(c,v[i]);if(JS_IsException(r)){thrown=true;longjmp(*way,100);}if constexpr(std::is_void_v<R>){JS_FreeValue(c,r);return;}else{R x=take<R>(c,1,&r,0);JS_FreeValue(c,r);return x;}}
#include "gate.inc"
struct Module{const char*name;const Export*has;size_t n;const char*const*ask;size_t asks;void(*make)(Instance*);void(*end)(Instance*);};
static const Module modules[]={{"rapier",rapier_has,std::size(rapier_has),rapier_ask,std::size(rapier_ask),rapier_make,rapier_end},{"mesh",mesh_has,std::size(mesh_has),mesh_ask,0,mesh_make,mesh_end},{"thin",thin_has,std::size(thin_has),thin_ask,0,thin_make,thin_end}};
static thread_local std::vector<Instance*> made;
template<class F>static JSValue guarded(JSContext*c,F f){jmp_buf here;auto keep=way;way=&here;int k=setjmp(here);if(k==0){auto r=f();way=keep;return r;}way=keep;if(k==100&&thrown){thrown=false;return JS_EXCEPTION;}return JS_ThrowInternalError(c,"wasm: %s",wasm_rt_strerror((wasm_rt_trap_t)(k-1)));}
static JSValue callExport(JSContext*c,JSValueConst,int argc,JSValueConst*a,int k,JSValue*d){auto n=(Instance*)JS_GetOpaque(d[0],instanceClass);auto&m=modules[k>>12];return guarded(c,[&]{return m.has[k&4095].go(c,n,argc,a);});}
// wasmMake(name,[imports in the order wasmAsks gave]) -> [instance,{exports}]
static JSValue wasmMake(JSContext*c,JSValueConst,int,JSValueConst*a){auto s=JS_ToCString(c,a[0]);size_t k=0;while(k<std::size(modules)&&strcmp(modules[k].name,s))k++;JS_FreeCString(c,s);if(k==std::size(modules))return JS_ThrowTypeError(c,"wasm module");
 auto n=new Instance{};n->c=c;n->imports=JS_DupValue(c,a[1]);n->buffer=JS_UNDEFINED;auto r=guarded(c,[&]{modules[k].make(n);return JS_UNDEFINED;});if(JS_IsException(r))return r;made.push_back(n);n->kind=k;
 auto i=JS_NewObjectClass(c,instanceClass);JS_SetOpaque(i,n);auto x=JS_NewObject(c);for(size_t j=0;j<modules[k].n;j++)JS_SetPropertyStr(c,x,modules[k].has[j].name,JS_NewCFunctionData(c,callExport,0,(int)(k<<12|j),1,&i));
 auto o=JS_NewArray(c);JS_SetPropertyUint32(c,o,0,i);JS_SetPropertyUint32(c,o,1,x);return o;}
static JSValue wasmAsks(JSContext*c,JSValueConst,int,JSValueConst*a){auto s=JS_ToCString(c,a[0]);auto o=JS_NewArray(c);for(auto&m:modules)if(!strcmp(m.name,s))for(size_t i=0;i<m.asks;i++)JS_SetPropertyUint32(c,o,i,JS_NewString(c,m.ask[i]));JS_FreeCString(c,s);return o;}
// The memory as an ArrayBuffer. After it has grown the old one is empty, as in a browser.
static JSValue wasmMemory(JSContext*c,JSValueConst,int,JSValueConst*a){auto n=(Instance*)JS_GetOpaque(a[0],instanceClass);if(!n)return JS_ThrowTypeError(c,"wasm");if(JS_IsUndefined(n->buffer)||n->data!=n->memory->data||n->size!=n->memory->size){if(!JS_IsUndefined(n->buffer)){JS_DetachArrayBuffer(c,n->buffer);JS_FreeValue(c,n->buffer);}n->data=n->memory->data;n->size=n->memory->size;n->buffer=JS_NewArrayBuffer(c,n->data,n->size,[](JSRuntime*,void*,void*){},nullptr,false);}return JS_DupValue(c,n->buffer);}
void wasmInstall(JSContext*c,JSValue g){JS_NewClassID(&instanceClass);JSClassDef d={"WasmInstance"};JS_NewClass(JS_GetRuntime(c),instanceClass,&d);static bool up=(wasm_rt_init(),true);(void)up;JS_SetPropertyStr(c,g,"wasmMake",JS_NewCFunction(c,wasmMake,"wasmMake",2));JS_SetPropertyStr(c,g,"wasmAsks",JS_NewCFunction(c,wasmAsks,"wasmAsks",1));JS_SetPropertyStr(c,g,"wasmMemory",JS_NewCFunction(c,wasmMemory,"wasmMemory",1));}
// Before a script engine ends: gives back what its modules hold, in two steps around the engine's end
void wasmRelease(JSContext*c){for(auto n:made){JS_FreeValue(c,n->imports);JS_FreeValue(c,n->buffer);n->imports=n->buffer=JS_UNDEFINED;}}
void wasmEnd(){for(auto n:made){modules[n->kind].end(n);delete n;}made.clear();}
