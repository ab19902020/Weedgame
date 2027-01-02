// 2D canvases, fonts and the page for the script
#include <stdlib.h>
#include <string.h>
#include <string>
#include <mutex>
#include "host.hpp"
#include "ui.h"
static JSClassID canvasClass,rampClass;
static void dropCanvas(JSRuntime*,JSValue v){if(auto p=(Canvas*)JS_GetOpaque(v,canvasClass))cv_free(p);}
static void dropRamp(JSRuntime*,JSValue v){if(auto p=(Ramp*)JS_GetOpaque(v,rampClass))cv_ramp_free(p);}
static const JSClassDef canvasDef{"NativeCanvas",dropCanvas},rampDef{"NativeRamp",dropRamp};
struct Str{JSContext*c;size_t n=0;const char*p;Str(JSContext*c,JSValueConst v):c(c),p(JS_ToCStringLen(c,&n,v)){}~Str(){if(p)JS_FreeCString(c,p);}};
static double num(JSContext*c,JSValueConst v){if(JS_VALUE_GET_TAG(v)==JS_TAG_INT)return JS_VALUE_GET_INT(v);double d=0;JS_ToFloat64(c,&d,v);return d;}
static void freeBytes(JSRuntime*,void*,void*p){free(p);}
// A script realm for a page inside the page carries the number of that page and of the element it is drawn into
static uint32_t into(JSContext*c){return (uint32_t)((uintptr_t)JS_GetContextOpaque(c)>>16);}
enum{NEW,OP,STYLE,TEXT,MEASURE,IMAGE,READ,WRITE,RAMP,STOP,INK,FONT,START,OPS,SIZE,SHOW,BOX,AT,CSS,SPENT,FRAME,STOP_PAGE,COUNT};
static JSValue call(JSContext*c,JSValueConst,int n,JSValueConst*a,int op){
 auto cv=[&](int i){return (Canvas*)JS_GetOpaque2(c,a[i],canvasClass);};double v[16]={};auto nums=[&](int from,int k){for(int i=0;i<k&&from+i<n;i++)v[i]=num(c,a[from+i]);};
 auto page=[&]{return (uint32_t)((uintptr_t)JS_GetContextOpaque(c)&0xffff);};
 switch(op){
 case NEW:{nums(0,2);auto r=JS_NewObjectClass(c,canvasClass);JS_SetOpaque(r,cv_new(v[0]>0?v[0]:1,v[1]>0?v[1]:1));return r;}
 case OP:{auto p=cv(0);if(!p)return JS_EXCEPTION;nums(2,16);cv_op(p,(uint32_t)num(c,a[1]),v,n-2);return JS_UNDEFINED;}
 case STYLE:{auto p=cv(0);if(!p)return JS_EXCEPTION;Str s(c,a[2]);return s.p?JS_NewBool(c,cv_style(p,(uint32_t)num(c,a[1]),s.p,s.n)):JS_EXCEPTION;}
 case TEXT:{auto p=cv(0);if(!p)return JS_EXCEPTION;Str s(c,a[2]);if(!s.p)return JS_EXCEPTION;nums(3,3);cv_text(p,JS_ToBool(c,a[1]),s.p,s.n,v[0],v[1],n>5?v[2]:0);return JS_UNDEFINED;}
 case MEASURE:{auto p=cv(0);if(!p)return JS_EXCEPTION;Str s(c,a[1]);if(!s.p)return JS_EXCEPTION;float m[7];cv_measure(p,s.p,s.n,&m);auto r=JS_NewArray(c);for(int i=0;i<7;i++)JS_SetPropertyUint32(c,r,i,JS_NewFloat64(c,m[i]));return r;}
 case IMAGE:{auto p=cv(0),q=cv(1);if(!p||!q)return JS_EXCEPTION;nums(2,8);cv_image(p,q,(const double(*)[8])v);return JS_UNDEFINED;}
 case READ:{auto p=cv(0);if(!p)return JS_EXCEPTION;nums(1,4);size_t w=v[2],h=v[3];if(w*h>1u<<28)return JS_ThrowRangeError(c,"size");auto d=(uint8_t*)malloc(w*h*4+1);cv_read(p,v[0],v[1],w,h,d);return JS_NewArrayBuffer(c,d,w*h*4,freeBytes,nullptr,false);}
 case WRITE:{auto p=cv(0);uint8_t*d;size_t k;if(!p||!bytesOf(c,a[1],d,k))return JS_EXCEPTION;nums(2,8);if(v[0]*v[1]*4>k)return JS_ThrowRangeError(c,"pixels");int x0=v[4]>0?v[4]:0,y0=v[5]>0?v[5]:0,part[4]={x0,y0,(int)(v[6]<v[0]-x0?v[6]:v[0]-x0),(int)(v[7]<v[1]-y0?v[7]:v[1]-y0)};if(part[2]>0&&part[3]>0)cv_write(p,d,v[0],v[1],v[2],v[3],&part);return JS_UNDEFINED;}
 case RAMP:{nums(1,6);auto r=JS_NewObjectClass(c,rampClass);JS_SetOpaque(r,cv_ramp((uint32_t)num(c,a[0]),(const double(*)[6])v));return r;}
 case STOP:{auto r=(Ramp*)JS_GetOpaque2(c,a[0],rampClass);if(!r)return JS_EXCEPTION;Str s(c,a[2]);if(s.p)cv_stop(r,num(c,a[1]),s.p,s.n);return JS_UNDEFINED;}
 case INK:{auto p=cv(0);auto r=(Ramp*)JS_GetOpaque2(c,a[2],rampClass);if(!p||!r)return JS_EXCEPTION;cv_ink(p,JS_ToBool(c,a[1]),r);return JS_UNDEFINED;}
 case FONT:{Str s(c,a[0]);uint8_t*d;size_t k;if(!bytesOf(c,a[3],d,k))return JS_ThrowTypeError(c,"font");ui_font(s.p,s.n,num(c,a[1]),JS_ToBool(c,a[2]),d,k);return JS_UNDEFINED;}
 case START:{Str s(c,a[0]),u(c,a[3]);nums(1,2);std::string f=std::string(hostBase())+"www";page_start(page(),into(c),s.p,s.n,f.c_str(),f.size(),u.p,u.n,v[0],v[1]);return JS_UNDEFINED;}
 case OPS:{Str s(c,a[0]);if(s.p)page_ops(page(),s.p,s.n);return JS_UNDEFINED;}
 case SIZE:nums(0,2);page_size(page(),v[0],v[1]);return JS_UNDEFINED;
 case SHOW:{auto p=cv(1);if(!p)return JS_EXCEPTION;page_canvas(page(),num(c,a[0]),p);return JS_UNDEFINED;}
 case BOX:{double b[14];page_box(page(),num(c,a[0]),&b);auto r=JS_NewArray(c);for(int i=0;i<14;i++)JS_SetPropertyUint32(c,r,i,JS_NewFloat64(c,b[i]));return r;}
 case AT:nums(0,2);return JS_NewUint32(c,page_at(page(),v[0],v[1]));
 case CSS:{Str s(c,a[1]);char b[2048];size_t k=page_style(page(),num(c,a[0]),s.p,s.n,b,sizeof b);return JS_NewStringLen(c,b,k);}
 case FRAME:page_frame(page(),clockms());return JS_UNDEFINED;
 case STOP_PAGE:page_stop(page());return JS_UNDEFINED;
 case SPENT:{auto r=JS_NewArray(c);for(int i=0;i<2;i++)JS_SetPropertyUint32(c,r,i,JS_NewUint32(c,page_spent(i)));return r;}
 }
 return JS_UNDEFINED;
}
void uiInstall(JSContext*c,JSValue g){
 static std::once_flag once;std::call_once(once,[]{JS_NewClassID(&canvasClass);JS_NewClassID(&rampClass);});
 auto r=JS_GetRuntime(c);JS_NewClass(r,canvasClass,&canvasDef);JS_NewClass(r,rampClass,&rampDef);
 static const char*names[COUNT]={"cvNew","cvOp","cvStyle","cvText","cvMeasure","cvImage","cvRead","cvWrite","cvRamp","cvStop","cvInk","uiFont","pageStart","pageOps","pageSize","pageShow","pageBox","pageAt","pageStyle","pageSpent","pageFrame","pageStop"};
 for(int i=0;i<COUNT;i++)JS_SetPropertyStr(c,g,names[i],JS_NewCFunctionMagic(c,call,names[i],0,JS_CFUNC_generic_magic,i));
}
