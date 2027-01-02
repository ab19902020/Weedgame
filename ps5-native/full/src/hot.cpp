// The two parts of the game's shader building that cost the most in an interpreter, with the same results as the script
#include "host.hpp"
#include <vector>
#include <cstdint>
static std::vector<char> hidden;static JSAtom isNode,has,add;static JSValue objectProto=JS_UNDEFINED;
// Names that start with an underscore are left out. Each answer is kept, with the name held so its number stays its own.
static bool under(JSContext*c,JSAtom a){if(a>=hidden.size())hidden.resize(a+1024);if(!hidden[a]){auto s=JS_AtomToCString(c,a);hidden[JS_DupAtom(c,a)]=s&&*s=='_'?2:1;JS_FreeCString(c,s);}return hidden[a]==2;}
static bool node(JSContext*c,JSValueConst v){if(!JS_IsObject(v))return false;auto f=JS_GetProperty(c,v,isNode);bool r=JS_IsBool(f)&&JS_ToBool(c,f);JS_FreeValue(c,f);return r;}
static bool size(JSContext*c,JSValueConst v,int64_t*n){auto l=JS_GetPropertyStr(c,v,"length");bool ok=!JS_IsException(l)&&!JS_ToInt64(c,n,l);JS_FreeValue(c,l);return ok;}
// children(node, seen): every other node that this one holds, by property
static JSValue children(JSContext*c,JSValueConst,int,JSValueConst*a){
 auto out=JS_NewArray(c);uint32_t count=0;JS_FreeValue(c,JS_Invoke(c,a[1],add,1,a));
 auto give=[&](JSAtom p,JSValue index,JSValue child){auto o=JS_NewObject(c);JS_DefinePropertyValueStr(c,o,"property",JS_AtomToString(c,p),JS_PROP_C_W_E);if(!JS_IsUndefined(index))JS_DefinePropertyValueStr(c,o,"index",index,JS_PROP_C_W_E);JS_DefinePropertyValueStr(c,o,"childNode",child,JS_PROP_C_W_E);JS_DefinePropertyValueUint32(c,out,count++,o,JS_PROP_C_W_E);};
 JSPropertyEnum*names;uint32_t n;if(JS_GetOwnPropertyNames(c,&names,&n,a[0],JS_GPN_STRING_MASK)){JS_FreeValue(c,out);return JS_EXCEPTION;}
 bool bad=false;
 for(uint32_t k=0;k<n&&!bad;k++){JSAtom p=names[k].atom;if(under(c,p))continue;auto v=JS_GetProperty(c,a[0],p);if(JS_IsException(v)){bad=true;break;}if(!JS_IsObject(v)){JS_FreeValue(c,v);continue;}
  auto seen=[&]{JSValueConst q=v;auto r=JS_Invoke(c,a[1],has,1,&q);bool b=JS_ToBool(c,r)>0;JS_FreeValue(c,r);return b;};
  if(JS_IsArray(c,v)>0){int64_t len=0;size(c,v,&len);if(!seen())for(int64_t i=0;i<len;i++){auto e=JS_GetPropertyUint32(c,v,i);if(node(c,e))give(p,JS_NewInt64(c,i),e);else JS_FreeValue(c,e);}}
  else if(node(c,v)){if(!seen())give(p,JS_UNDEFINED,JS_DupValue(c,v));}
  else{auto proto=JS_GetPrototype(c,v);bool plain=JS_IsObject(proto)&&JS_VALUE_GET_PTR(proto)==JS_VALUE_GET_PTR(objectProto);JS_FreeValue(c,proto);
   if(plain&&!seen()){JSPropertyEnum*in;uint32_t m;if(!JS_GetOwnPropertyNames(c,&in,&m,v,JS_GPN_STRING_MASK|JS_GPN_ENUM_ONLY)){for(uint32_t i=0;i<m;i++){if(under(c,in[i].atom))continue;auto e=JS_GetProperty(c,v,in[i].atom);if(node(c,e))give(p,JS_AtomToString(c,in[i].atom),e);else JS_FreeValue(c,e);}JS_FreePropertyEnum(c,in,m);}}}
  JS_FreeValue(c,v);}
 JS_FreePropertyEnum(c,names,n);if(bad){JS_FreeValue(c,out);return JS_EXCEPTION;}return out;}
// hash(text or numbers, seed)
static JSValue hash(JSContext*c,JSValueConst,int n,JSValueConst*a){
 int32_t t=0;if(n>1&&JS_ToInt32(c,&t,a[1]))return JS_EXCEPTION;uint32_t e=3735928559u^t,s=1103547991u^t;auto mix=[&](uint32_t v){e=(e^v)*2654435761u;s=(s^v)*1597334677u;};
 if(JS_IsString(a[0])){size_t len;auto p=(const uint8_t*)JS_ToCStringLen2(c,&len,a[0],true);if(!p)return JS_EXCEPTION;for(size_t i=0;i<len;){uint32_t v=p[i];if(v<0x80)i++;else if(v<0xe0){v=(v&31)<<6|(p[i+1]&63);i+=2;}else{v=(v&15)<<12|(p[i+1]&63)<<6|(p[i+2]&63);i+=3;}mix(v);}JS_FreeCString(c,(const char*)p);}
 else{int64_t len=0;if(!size(c,a[0],&len))return JS_EXCEPTION;for(int64_t i=0;i<len;i++){auto v=JS_GetPropertyUint32(c,a[0],i);int32_t x;if(JS_ToInt32(c,&x,v)){JS_FreeValue(c,v);return JS_EXCEPTION;}JS_FreeValue(c,v);mix(x);}}
 e=(e^e>>16)*2246822507u;e^=(s^s>>13)*3266489909u;s=(s^s>>16)*2246822507u;s^=(e^e>>13)*3266489909u;return JS_NewFloat64(c,4294967296.*(2097151&s)+e);}
void hotInstall(JSContext*c,JSValue g){hidden.clear();isNode=JS_NewAtom(c,"isNode");has=JS_NewAtom(c,"has");add=JS_NewAtom(c,"add");auto o=JS_NewObject(c);objectProto=JS_GetPrototype(c,o);JS_FreeValue(c,o);
 JS_SetPropertyStr(c,g,"hotChildren",JS_NewCFunction(c,children,"hotChildren",2));JS_SetPropertyStr(c,g,"hotHash",JS_NewCFunction(c,hash,"hotHash",2));}
void hotEnd(JSContext*c){for(size_t a=0;a<hidden.size();a++)if(hidden[a])JS_FreeAtom(c,a);hidden.clear();JS_FreeAtom(c,isNode);JS_FreeAtom(c,has);JS_FreeAtom(c,add);JS_FreeValue(c,objectProto);}
