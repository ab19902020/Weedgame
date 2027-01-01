#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <fcntl.h>
#include <unistd.h>
#include "quickjs.h"
#include "scene.hpp"
extern "C" int uncompress(unsigned char*,unsigned long*,const unsigned char*,unsigned long);
#ifdef HOST
#define BASE ""
#else
#define BASE "/app0/assets/"
extern "C" struct tm* localtime_r(const time_t* stamp,struct tm*out){
 auto tmp=localtime(stamp);if(!tmp)return nullptr;*out=*tmp;return out;
}
#endif
static JSContext*c;
static JSRuntime*rt;
static double clockms(){timespec t{};clock_gettime(CLOCK_MONOTONIC,&t);return double(t.tv_sec)*1000+t.tv_nsec*1e-6;}
static void report(JSValue v){
 const char*s=JS_ToCString(c,v);fprintf(stderr,"game: %s\n",s?s:"error");JS_FreeCString(c,s);
 if(JS_IsObject(v)){JSValue st=JS_GetPropertyStr(c,v,"stack");s=JS_ToCString(c,st);if(s){fprintf(stderr,"%s\n",s);JS_FreeCString(c,s);}JS_FreeValue(c,st);}
}
static void fail(){JSValue e=JS_GetException(c);report(e);JS_FreeValue(c,e);exit(2);}
static void finish(JSValue v){if(JS_IsException(v))fail();JS_FreeValue(c,v);}
static char* load(const char*p,size_t*n){
 if(!p||!*p||p[0]=='/'||strstr(p,"..")||strchr(p,'\\')||strlen(p)>500)return nullptr;
 char path[600];snprintf(path,sizeof path,BASE "%s",p);
 int fd=open(path,O_RDONLY);if(fd<0)return nullptr;
 off_t end=lseek(fd,0,SEEK_END);if(end<0||end>128*1024*1024||lseek(fd,0,SEEK_SET)!=0){close(fd);return nullptr;}
 char*data=(char*)malloc(end+1);if(!data){close(fd);return nullptr;}
 size_t pos=0;while(pos<(size_t)end){auto r=read(fd,data+pos,end-pos);if(r<=0){free(data);close(fd);return nullptr;}pos+=r;}
 data[pos]=0;*n=pos;close(fd);return data;
}
static void release(JSRuntime*,void*,void*p){free(p);}
static JSValue bridge(JSContext*ctx,JSValueConst,int argc,JSValueConst*a,int op){
 if(op==0)return JS_NewFloat64(ctx,clockms());
 if(!argc)return JS_UNDEFINED;
 if(op==5){size_t n=0;auto b=JS_GetArrayBuffer(ctx,&n,a[0]);if(!b)return JS_EXCEPTION;return JS_NewStringLen(ctx,(char*)b,n);}
 if(op==4){
  size_t n;auto b=JS_GetArrayBuffer(ctx,&n,a[0]);if(!b)return JS_EXCEPTION;
  unsigned long cap=n*3+65536;
  for(;cap<=128*1024*1024;cap*=2){
   auto p=(uint8_t*)malloc(cap);if(!p)return JS_ThrowOutOfMemory(ctx);
   unsigned long sz=cap;int e=uncompress(p,&sz,b,n);
   if(!e)return JS_NewArrayBuffer(ctx,p,sz,release,nullptr,false);
   free(p);if(e!=-5)break;
  }
  return JS_ThrowInternalError(ctx,"inflate");
 }
 const char*s=JS_ToCString(ctx,a[0]);if(!s)return JS_EXCEPTION;
 if(op==1){puts(s);JS_FreeCString(ctx,s);return JS_UNDEFINED;}
 size_t n;char*b=load(s,&n);JS_FreeCString(ctx,s);if(!b)return JS_NULL;
 if(op==2)return JS_NewArrayBuffer(ctx,(uint8_t*)b,n,release,nullptr,false);
 JSValue r=JS_NewStringLen(ctx,b,n);free(b);return r;
}
static void jobs(){
 JSContext*j;int r;while((r=JS_ExecutePendingJob(rt,&j))>0){}
 if(r<0)fail();
}
static JSValue eval(const char*s){return JS_Eval(c,s,strlen(s),"host",JS_EVAL_TYPE_GLOBAL);}
static JSValue script(const char*f,bool module=false){
 size_t n;char*b=load(f,&n);if(!b){fprintf(stderr,"missing %s\n",f);exit(2);}
 JSValue v=JS_Eval(c,b,n,f,module?JS_EVAL_TYPE_MODULE:JS_EVAL_TYPE_GLOBAL);
 free(b);if(JS_IsException(v))fail();return v;
}
int main(){
 setvbuf(stdout,nullptr,_IONBF,0);
 rt=JS_NewRuntime();JS_SetMaxStackSize(rt,1024*1024);JS_SetMemoryLimit(rt,1700ull*1024*1024);
 c=JS_NewContext(rt);auto g=JS_GetGlobalObject(c);
 const char*names[]={"clock","print","readFile","readText","inflate","decodeUTF8"};
 for(int i=0;i<6;i++)JS_SetPropertyStr(c,g,names[i],JS_NewCFunctionMagic(c,bridge,names[i],1,JS_CFUNC_generic_magic,i));
 initGPU();JS_SetPropertyStr(c,g,"meshNative",JS_NewCFunction(c,meshNative,"meshNative",3));JS_SetPropertyStr(c,g,"presentNative",JS_NewCFunction(c,presentNative,"presentNative",1));
 JS_FreeValue(c,g);
 finish(eval("globalThis.window=globalThis;globalThis.self=globalThis;"));
 finish(script("poly.cjs"));finish(script("host.cjs"));finish(script("crowd.js"));finish(script("scene.js"));puts("DOM ready");finish(eval("sessionStorage.setItem('go63','1')"));
 auto game=script("_app.mjs",true);jobs();
 for(int i=0;i<45;i++){
  int status=JS_PromiseState(c,game);
  if(status==JS_PROMISE_REJECTED){report(JS_PromiseResult(c,game));return 2;}
  if(i%10==0){finish(eval("console.log('FRAME',globalThis.GC?.frame,globalThis.GC?.tiles.loaded,document.body.textContent.slice(0,80))"));}
  finish(eval("tickTimers();frame(clock())"));jobs();
 }
 finish(eval("if(!globalThis.GC?.hud?.menu||!GC.frame)throw Error('Game did not start')"));
 JS_FreeValue(c,game);JS_FreeContext(c);JS_FreeRuntime(rt);return shots==2?0:4;
}
