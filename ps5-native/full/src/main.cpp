// Runs the original dev-87 game: QuickJS for the code, GL for WebGL, native services for the rest of the browser.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <fcntl.h>
#include <unistd.h>
#include <sys/stat.h>
#include <pthread.h>
#include <deque>
#include <vector>
#include <string>
#include <algorithm>
#include <functional>
#include <atomic>
#include "host.hpp"
#include "ui.h"
#include "pad.hpp"
#include "sound.h"
#define GL_GLEXT_PROTOTYPES 1
#include <GL/glcorearb.h>
#include <EGL/egl.h>
#include "glqueue.hpp"
// zlib, as much as is needed of it: the streams of a browser come as zlib or as gzip
struct ZStream{const unsigned char*in;unsigned inLeft;unsigned long inAll;unsigned char*out;unsigned outLeft;unsigned long outAll;const char*msg;void*state,*alloc,*free,*opaque;int kind;unsigned long adler,reserved;};
extern "C" int inflateInit2_(ZStream*,int bits,const char*version,int size);extern "C" int inflate(ZStream*,int);extern "C" int inflateEnd(ZStream*);
static uint8_t*unzip(const uint8_t*b,size_t n,size_t&k){size_t cap=n*4+65536;auto p=(uint8_t*)malloc(cap);ZStream z{};z.in=b;z.inLeft=n;if(!p||inflateInit2_(&z,47,"1.2.11",sizeof z)){free(p);return nullptr;}k=0;int e=0;
 while(!e){z.out=p+k;z.outLeft=cap-k;e=inflate(&z,0);k=cap-z.outLeft;if(e||z.outLeft)break;if(cap>512u<<20){e=-4;break;}cap*=2;auto q=(uint8_t*)realloc(p,cap);if(!q){e=-4;break;}p=q;}inflateEnd(&z);if(e!=1){free(p);return nullptr;}return p;}
#ifdef HOST
static const char*BASE="",*SAVE="save/";
#else
static const char*BASE="/app0/assets/",*SAVE="/download0/";
#endif
const char*hostBase(){return BASE;}
static JSRuntime*rt;static JSContext*c;
double clockms(){timespec t{};clock_gettime(CLOCK_MONOTONIC,&t);return double(t.tv_sec)*1000+t.tv_nsec*1e-6;}
static void report(JSValue v){auto s=JS_ToCString(c,v);printf("game: %s\n",s?s:"error");JS_FreeCString(c,s);if(JS_IsObject(v)){auto st=JS_GetPropertyStr(c,v,"stack");s=JS_ToCString(c,st);if(s)puts(s);JS_FreeCString(c,s);JS_FreeValue(c,st);}}
static bool finish(JSValue v){bool ok=!JS_IsException(v);if(!ok){auto e=JS_GetException(c);report(e);JS_FreeValue(c,e);}JS_FreeValue(c,v);return ok;}

// Files and pictures are read on three threads. Results come back between frames.
static bool safe(const char*p){return p&&*p&&p[0]!='/'&&!strstr(p,"..")&&!strchr(p,'\\')&&strlen(p)<500;}
static uint8_t*load(const char*p,size_t*n){if(!safe(p))return nullptr;std::string path=std::string(BASE)+p;int fd=open(path.c_str(),O_RDONLY);if(fd<0)return nullptr;struct stat s;if(fstat(fd,&s)||!S_ISREG(s.st_mode)||s.st_size>256<<20){close(fd);return nullptr;}
 auto d=(uint8_t*)malloc(s.st_size+1);size_t k=0;while(d&&k<(size_t)s.st_size){auto r=read(fd,d+k,s.st_size-k);if(r<=0){free(d);d=nullptr;break;}k+=r;}close(fd);if(d)d[k]=0,*n=k;return d;}
size_t surfaceSize();uint8_t*surfaceMake(int,const uint8_t*,int,int,const uint8_t*,int,int);
struct Job{int surface=-1;std::string path;uint8_t*in=nullptr;size_t n=0;bool image=false,sound=false;int ch=0,frames=0,rate=0;JSValue done;JSContext*x=nullptr;uint8_t*out=nullptr;size_t size=0;uint32_t w=0,h=0;};
static std::deque<Job*> todo,ready;static pthread_mutex_t lock=PTHREAD_MUTEX_INITIALIZER;static pthread_cond_t wake=PTHREAD_COND_INITIALIZER;static int pending;
static void*worker(void*){for(;;){pthread_mutex_lock(&lock);while(todo.empty())pthread_cond_wait(&wake,&lock);auto j=todo.front();todo.pop_front();pthread_mutex_unlock(&lock);
 if(j->surface>=0){uint32_t w[2]={},h[2]={};uint8_t*p[2]={};for(int i=0;i<2;i++){size_t n;if(auto b=load((j->path+(i?"_n.jpg":"_a.jpg")).c_str(),&n)){p[i]=ui_image(b,n,&w[i],&h[i]);free(b);}}if(p[0]&&p[1])j->out=surfaceMake(j->surface,p[0],w[0],h[0],p[1],w[1],h[1]),j->size=surfaceSize();for(int i=0;i<2;i++)if(p[i])ui_free(p[i],(size_t)w[i]*h[i]*4);}
 else if(!j->path.empty())j->in=load(j->path.c_str(),&j->n);
 if(j->surface>=0);else if(j->sound){j->out=(uint8_t*)soundDecode(j->in,j->n,&j->ch,&j->frames,&j->rate);if(!j->out)printf("sound not read: %zu bytes, starts %.16s\n",j->n,(char*)j->in);free(j->in);j->in=nullptr;}
 else if(j->image){if(j->in)j->out=ui_image(j->in,j->n,&j->w,&j->h),j->size=(size_t)j->w*j->h*4;free(j->in);j->in=nullptr;}else j->out=j->in,j->size=j->n;
 pthread_mutex_lock(&lock);ready.push_back(j);pthread_mutex_unlock(&lock);}return nullptr;}
static void freeBytes(JSRuntime*,void*,void*p){free(p);}
static void freeImage(JSRuntime*,void*n,void*p){ui_free((uint8_t*)p,(size_t)(uintptr_t)n);}
static void deliver(){for(;;){pthread_mutex_lock(&lock);Job*j=nullptr;if(!ready.empty()){j=ready.front();ready.pop_front();}pthread_mutex_unlock(&lock);if(!j)return;pending--;auto c=j->x;
 if(j->sound){JSValue a[2]={j->out?soundBuffer(c,(float*)j->out,j->ch,j->frames,j->rate):JS_NULL,JS_NewInt32(c,j->rate)};finish(JS_Call(c,j->done,JS_UNDEFINED,2,a));JS_FreeValue(c,a[0]);JS_FreeValue(c,j->done);JS_FreeContext(c);delete j;continue;}
 JSValue a[3]={j->out?JS_NewArrayBuffer(c,j->out,j->size,j->image?freeImage:freeBytes,(void*)(uintptr_t)j->size,false):JS_NULL,JS_NewInt32(c,j->w),JS_NewInt32(c,j->h)};
 finish(JS_Call(c,j->done,JS_UNDEFINED,3,a));JS_FreeValue(c,a[0]);JS_FreeValue(c,j->done);JS_FreeContext(c);delete j;}}
// readAsync(path,done)   decodeAsync(path or bytes,done)
static JSValue async(JSContext*c,JSValueConst,int,JSValueConst*a,int image){auto j=new Job;int layer=-1;if(image==3)JS_ToInt32(c,&layer,a[1]),j->surface=layer;j->image=image==1;j->sound=image==2;uint8_t*p;size_t n;if(JS_IsString(a[0])){auto s=JS_ToCString(c,a[0]);j->path=s;JS_FreeCString(c,s);}else if(bytesOf(c,a[0],p,n)){j->in=(uint8_t*)malloc(n+1);memcpy(j->in,p,n);j->n=n;}else{delete j;return JS_ThrowTypeError(c,"bytes");}
 j->x=JS_DupContext(c);j->done=JS_DupValue(c,a[image==3?2:1]);pending++;pthread_mutex_lock(&lock);todo.push_back(j);pthread_mutex_unlock(&lock);pthread_cond_signal(&wake);return JS_UNDEFINED;}

// Saved files are written whole beside the old one and then take its place, on a thread of their own
struct Write{std::string name;std::string data;};static std::deque<Write> writes;static pthread_mutex_t saveLock=PTHREAD_MUTEX_INITIALIZER;static pthread_cond_t saveWake=PTHREAD_COND_INITIALIZER,saveDone=PTHREAD_COND_INITIALIZER;static bool saving;
static void*saver(void*){for(;;){pthread_mutex_lock(&saveLock);while(writes.empty())pthread_cond_wait(&saveWake,&saveLock);auto w=std::move(writes.front());writes.pop_front();saving=true;pthread_mutex_unlock(&saveLock);
 auto to=std::string(SAVE)+w.name,tmp=to+".tmp";int fd=open(tmp.c_str(),O_WRONLY|O_CREAT|O_TRUNC,0600);bool ok=fd>=0;for(size_t k=0;ok&&k<w.data.size();){auto n=write(fd,w.data.data()+k,w.data.size()-k);if(n<=0)ok=false;else k+=n;}if(fd>=0){ok=fsync(fd)==0&&ok;close(fd);}if(!ok||rename(tmp.c_str(),to.c_str()))printf("could not save %s\n",w.name.c_str());
 pthread_mutex_lock(&saveLock);saving=false;pthread_cond_broadcast(&saveDone);pthread_mutex_unlock(&saveLock);}return nullptr;}
static void saved(){pthread_mutex_lock(&saveLock);while(saving||!writes.empty())pthread_cond_wait(&saveDone,&saveLock);pthread_mutex_unlock(&saveLock);}
static JSValue writeSave(JSContext*c,JSValueConst,int,JSValueConst*a){Write w;auto s=JS_ToCString(c,a[0]);w.name=s?s:"";JS_FreeCString(c,s);if(!safe(w.name.c_str())||strchr(w.name.c_str(),'/'))return JS_ThrowTypeError(c,"name");uint8_t*p;size_t n;if(JS_IsString(a[1])){auto q=JS_ToCStringLen(c,&n,a[1]);w.data.assign(q,n);JS_FreeCString(c,q);}else if(bytesOf(c,a[1],p,n))w.data.assign((char*)p,n);else return JS_ThrowTypeError(c,"data");
 pthread_mutex_lock(&saveLock);for(auto i=writes.begin();i!=writes.end();)i=i->name==w.name?writes.erase(i):i+1;writes.push_back(std::move(w));pthread_mutex_unlock(&saveLock);pthread_cond_signal(&saveWake);return JS_UNDEFINED;}
static JSValue readSave(JSContext*c,JSValueConst,int n,JSValueConst*a);
// Starts the title again from the beginning
static std::string again;static bool leaving;static std::atomic<int> working;
static JSValue restart(JSContext*c,JSValueConst,int n,JSValueConst*a){auto s=JS_ToCString(c,a[0]);again=s?s:"";JS_FreeCString(c,s);leaving=true;return JS_UNDEFINED;}
static void freeImage(JSRuntime*,void*n,void*p);
enum{CLOCK,PRINT,READ,TEXT,INFLATE,UTF8,STATS,PICTURE,PNG};
static JSValue basic(JSContext*ctx,JSValueConst,int argc,JSValueConst*a,int op){
 if(op==CLOCK)return JS_NewFloat64(ctx,clockms());
 if(op==STATS){auto r=JS_NewArray(ctx);int64_t v[]={glStats.draws,glStats.tris,glStats.upload,glStats.buffers,glStats.textures};for(int i=0;i<5;i++)JS_SetPropertyUint32(ctx,r,i,JS_NewInt64(ctx,v[i]));glStats={};return r;}
 if(!argc)return JS_UNDEFINED;uint8_t*b;size_t n;
 if(op==UTF8){if(!bytesOf(ctx,a[0],b,n))return JS_ThrowTypeError(ctx,"bytes");return JS_NewStringLen(ctx,(char*)b,n);}
 if(op==INFLATE){if(!bytesOf(ctx,a[0],b,n))return JS_ThrowTypeError(ctx,"bytes");size_t k;if(auto p=unzip(b,n,k))return JS_NewArrayBuffer(ctx,p,k,freeBytes,nullptr,false);return JS_ThrowInternalError(ctx,"inflate");}
 if(op==PICTURE){if(!bytesOf(ctx,a[0],b,n))return JS_NULL;uint32_t w,h;auto p=ui_image(b,n,&w,&h);if(!p)return JS_NULL;auto r=JS_NewArray(ctx);size_t k=(size_t)w*h*4;JS_SetPropertyUint32(ctx,r,0,JS_NewArrayBuffer(ctx,p,k,freeImage,(void*)(uintptr_t)k,false));JS_SetPropertyUint32(ctx,r,1,JS_NewInt32(ctx,w));JS_SetPropertyUint32(ctx,r,2,JS_NewInt32(ctx,h));return r;}
 if(op==PNG){int w=0,h=0;if(argc<3||!bytesOf(ctx,a[0],b,n))return JS_ThrowTypeError(ctx,"bytes");JS_ToInt32(ctx,&w,a[1]);JS_ToInt32(ctx,&h,a[2]);if(w<1||h<1||(size_t)w*h*4>n)return JS_ThrowRangeError(ctx,"pixels");size_t k;auto p=ui_png(b,w,h,&k);return p?JS_NewArrayBuffer(ctx,p,k,freeImage,(void*)(uintptr_t)k,false):JS_ThrowInternalError(ctx,"png");}
 auto s=JS_ToCString(ctx,a[0]);if(!s)return JS_EXCEPTION;
 if(op==PRINT){puts(s);JS_FreeCString(ctx,s);return JS_UNDEFINED;}
 auto d=load(s,&n);JS_FreeCString(ctx,s);if(!d)return JS_NULL;if(op==READ)return JS_NewArrayBuffer(ctx,d,n,freeBytes,nullptr,false);auto r=JS_NewStringLen(ctx,(char*)d,n);free(d);return r;
}
#ifdef HOST
// CPROF=<seconds> samples the main thread's own place every millisecond from then on, for cprof.py. With CPROFW=1 the worker threads' instead
#include <signal.h>
#include <sys/syscall.h>
#include <ucontext.h>
static uintptr_t spots[400000];static volatile int spotCount;static volatile double spotFrom;
static void spot(int,siginfo_t*,void*u){timespec n;clock_gettime(CLOCK_MONOTONIC,&n);if(n.tv_sec<spotFrom||spotCount>=400000)return;spots[spotCount]=((ucontext_t*)u)->uc_mcontext.gregs[REG_RIP];spotCount=spotCount+1;}
static void spotStart(bool worker){if(!getenv("CPROF")||worker!=!!getenv("CPROFW"))return;timespec n;clock_gettime(CLOCK_MONOTONIC,&n);spotFrom=n.tv_sec+atof(getenv("CPROF"));struct sigaction a{};a.sa_sigaction=spot;a.sa_flags=SA_SIGINFO|SA_RESTART;sigaction(SIGPROF,&a,nullptr);
 sigevent e{};e.sigev_notify=SIGEV_THREAD_ID;e.sigev_signo=SIGPROF;e._sigev_un._tid=syscall(SYS_gettid);timer_t t;timer_create(CLOCK_THREAD_CPUTIME_ID,&e,&t);itimerspec w{{0,1000000},{0,1000000}};timer_settime(t,0,&w,nullptr);}
extern "C" char __executable_start;
static void spotEnd(){if(!getenv("CPROF"))return;int n=spotCount;spotFrom=1e18;auto f=fopen("cprof.txt","w");for(int i=0;i<n;i++)fprintf(f,"%lx\n",(unsigned long)(spots[i]-(uintptr_t)&__executable_start));fclose(f);}
// PROF=1 samples the script every 4 ms and writes the stacks to prof.txt
#include <map>
static std::map<std::string,int> stacks;static double sampled;static bool inside;
static int sample(JSRuntime*,void*){if(inside)return 0;double t=clockms();static double from=t+1000*atof(getenv("PROF"));if(t<from)return 0;if(t-sampled<4)return 0;int k=std::min(500.,(t-sampled)/4);inside=true;auto v=JS_Eval(c,"new Error().stack",17,"p",0);auto s=JS_ToCString(c,v);if(s)stacks[s]+=sampled?k:1;JS_FreeCString(c,s);JS_FreeValue(c,v);inside=false;sampled=clockms();return 0;}
static void profile(){if(!getenv("PROF"))return;auto f=fopen("prof.txt","w");for(auto&[s,n]:stacks)fprintf(f,"%d\n%s\x01",n,s.c_str());fclose(f);}
#endif
// A Worker is a thread with its own script engine. Messages are copied.
struct Message{uint8_t*p;size_t n;};
// Modules are files under www/. Their code sees itself at the address it would have on the web
static const char WEB[]="https://county.local/";
static char*moduleName(JSContext*c,const char*base,const char*name,void*){std::string n=name,r;auto q=n.find('?');if(q!=std::string::npos)n.resize(q);
 if(!n.compare(0,sizeof WEB-1,WEB))r="www/"+n.substr(sizeof WEB-1);else if(n[0]=='/')r="www"+n;else if(n[0]!='.')r=n;else{r=base;auto k=r.rfind('/');r.resize(k==std::string::npos?0:k);
  for(size_t i=0;i<n.size();){auto e=n.find('/',i);auto part=n.substr(i,e==std::string::npos?e:e-i);i=e==std::string::npos?n.size():e+1;if(part==".")continue;if(part==".."){auto u=r.rfind('/');r.resize(u==std::string::npos?0:u);continue;}if(!r.empty())r+='/';r+=part;}}
 return js_strdup(c,r.c_str());}
static JSValue moduleRead(JSContext*c,const char*f){size_t n;auto b=load(f,&n);if(!b)return JS_ThrowReferenceError(c,"could not load module '%s'",f);
 // The character maker offers a photo from a phone here, which a console cannot take
 if(!strcmp(f,"www/maker/maker.js")){static const char photo[]=", or use a photo of yourself";auto end=(char*)b+n,at=std::search((char*)b,end,photo,photo+sizeof photo-1);if(at!=end)memset(at,' ',sizeof photo-1);}
 auto v=JS_Eval(c,(char*)b,n,f,JS_EVAL_TYPE_MODULE|JS_EVAL_FLAG_COMPILE_ONLY);free(b);if(JS_IsException(v))return v;
 if(!strncmp(f,"www/",4)){auto t=JS_GetImportMeta(c,(JSModuleDef*)JS_VALUE_GET_PTR(v));JS_SetPropertyStr(c,t,"url",JS_NewString(c,(std::string(WEB)+(f+4)).c_str()));JS_FreeValue(c,t);}return v;}
static JSModuleDef*module(JSContext*c,const char*f,void*){auto v=moduleRead(c,f);if(JS_IsException(v))return nullptr;auto m=(JSModuleDef*)JS_VALUE_GET_PTR(v);JS_FreeValue(c,v);return m;}
static JSValue runModule(JSContext*c,JSValueConst,int,JSValueConst*a){auto f=JS_ToCString(c,a[0]);if(!f)return JS_EXCEPTION;auto v=moduleRead(c,f);JS_FreeCString(c,f);if(JS_IsException(v)||JS_ResolveModule(c,v)<0)return JS_EXCEPTION;return JS_EvalFunction(c,v);}

struct Thread{int id;bool isModule=false;std::string file,code;std::deque<Message> in,out;pthread_mutex_t m=PTHREAD_MUTEX_INITIALIZER;pthread_cond_t cv=PTHREAD_COND_INITIALIZER;bool stop=false;};
static std::vector<Thread*> threads;
static JSValue pack(JSContext*x,JSValueConst v,Message&m){size_t n;auto p=JS_WriteObject(x,&n,v,JS_WRITE_OBJ_REFERENCE);if(!p)return JS_EXCEPTION;m.p=(uint8_t*)malloc(n);memcpy(m.p,p,n);m.n=n;js_free(x,p);return JS_UNDEFINED;}
static void say(JSContext*x){auto e=JS_GetException(x);auto s=JS_ToCString(x,e);auto st=JS_GetPropertyStr(x,e,"stack");auto q=JS_ToCString(x,st);printf("worker: %s\n%s\n",s?s:"",q?q:"");JS_FreeCString(x,s);JS_FreeCString(x,q);JS_FreeValue(x,st);JS_FreeValue(x,e);}
static JSValue reply(JSContext*x,JSValueConst,int,JSValueConst*a){auto t=(Thread*)JS_GetContextOpaque(x);Message m;auto r=pack(x,a[0],m);if(JS_IsException(r))return r;pthread_mutex_lock(&t->m);t->out.push_back(m);pthread_mutex_unlock(&t->m);return r;}
static void basics(JSContext*x,JSValue g){const char*names[]={"clock","print","readFile","readText","inflate","decodeUTF8","glStats","decodePicture","encodePNG"};for(int i=0;i<9;i++)JS_SetPropertyStr(x,g,names[i],JS_NewCFunctionMagic(x,basic,names[i],1,JS_CFUNC_generic_magic,i));}
// Functions compiled ahead of time (aot/), if this build has them
#ifdef HOST
extern "C" void JS_DumpHot(JSRuntime*)__attribute__((weak));
#include <mutex>
#endif
extern "C" void JS_UseCompiled(JSRuntime*)__attribute__((weak));extern "C" int aot_used __attribute__((weak));
static void useCompiled(JSRuntime*r){
#ifdef HOST
 if(getenv("INTERPRET"))return;
#endif
 if(JS_UseCompiled)JS_UseCompiled(r);}
static void*workerMain(void*q){
#ifdef HOST
 spotStart(true);
#endif
 working++;auto t=(Thread*)q;auto r=JS_NewRuntime();useCompiled(r);JS_SetMaxStackSize(r,1024*1024);JS_SetMemoryLimit(r,700ull<<20);JS_SetGCThreshold(r,64<<20);auto x=JS_NewContext(r);JS_SetContextOpaque(x,t);
 auto g=JS_GetGlobalObject(x);basics(x,g);uiInstall(x,g);wasmInstall(x,g);JS_SetPropertyStr(x,g,"postMessage",JS_NewCFunction(x,reply,"postMessage",1));
 auto run=[&](const char*b,size_t n,const char*f){auto v=JS_Eval(x,b,n,f,JS_EVAL_TYPE_GLOBAL);if(JS_IsException(v))say(x);JS_FreeValue(x,v);};
 auto jobs=[&]{JSContext*j;int k;while((k=JS_ExecutePendingJob(r,&j))!=0)if(k<0)say(j);};
 const char*pre="globalThis.self=globalThis.window=globalThis;globalThis.location={origin:'https://county.local',href:'https://county.local/";auto preset=std::string(pre)+(t->file.empty()?"worker.js":t->file.substr(4))+"'}";run(preset.c_str(),preset.size(),"host");JS_SetModuleLoaderFunc(r,moduleName,module,nullptr);size_t n;if(auto b=load("worker-web.js",&n)){run((char*)b,n,"worker-web.js");free(b);}
 if(t->file.empty())run(t->code.c_str(),t->code.size(),"blob");else if(t->isModule){auto f=JS_NewString(x,t->file.c_str());auto v=runModule(x,JS_UNDEFINED,1,&f);if(JS_IsException(v))say(x);JS_FreeValue(x,v);JS_FreeValue(x,f);}
 else if(auto b=load(t->file=="www/worker.js"?"worker.mjs":t->file.c_str(),&n)){ // the builder of the world is the changed one of houses.cjs
 run((char*)b,n,t->file.c_str());free(b);}else printf("worker: missing %s\n",t->file.c_str());
 jobs();
 for(;;){pthread_mutex_lock(&t->m);while(t->in.empty()&&!t->stop){timespec w;clock_gettime(CLOCK_REALTIME,&w);w.tv_nsec+=20000000;if(w.tv_nsec>=1000000000)w.tv_sec++,w.tv_nsec-=1000000000;if(pthread_cond_timedwait(&t->cv,&t->m,&w))break;}bool stop=t->stop;Message m{};if(!t->in.empty())m=t->in.front(),t->in.pop_front();pthread_mutex_unlock(&t->m);if(stop)break;
  if(m.p){auto v=JS_ReadObject(x,m.p,m.n,JS_READ_OBJ_REFERENCE);free(m.p);if(JS_IsException(v))say(x);else{auto f=JS_GetPropertyStr(x,g,"onmessage");auto e=JS_NewObject(x);JS_SetPropertyStr(x,e,"data",v);auto z=JS_IsFunction(x,f)?JS_Call(x,f,g,1,&e):JS_UNDEFINED;if(JS_IsException(z))say(x);JS_FreeValue(x,z);JS_FreeValue(x,e);JS_FreeValue(x,f);}}
  run("tickTimers()",12,"host");jobs();}
#ifdef HOST
 if(JS_DumpHot&&getenv("HOT")){static std::mutex one;std::lock_guard l(one);JS_DumpHot(r);}
#endif
 JS_FreeValue(x,g);wasmRelease(x);JS_FreeContext(x);JS_FreeRuntime(r);wasmEnd();for(auto&m:t->in)free(m.p);for(auto&m:t->out)free(m.p);delete t;working--;return nullptr;}
static JSValue workerStart(JSContext*c,JSValueConst,int,JSValueConst*a){static int ids;auto t=new Thread;t->id=++ids;auto s=JS_ToCString(c,a[0]);t->file=s;JS_FreeCString(c,s);s=JS_ToCString(c,a[1]);t->code=s;JS_FreeCString(c,s);t->isModule=JS_ToBool(c,a[2]);threads.push_back(t);pthread_attr_t k;pthread_attr_init(&k);pthread_attr_setstacksize(&k,4<<20);pthread_t h;int e=pthread_create(&h,&k,workerMain,t);if(e)printf("worker thread %d\n",e);else pthread_detach(h);return JS_NewInt32(c,t->id);}
static Thread*thread(JSContext*c,JSValueConst v){int id=0;JS_ToInt32(c,&id,v);for(auto t:threads)if(t->id==id)return t;return nullptr;}
static JSValue workerPost(JSContext*c,JSValueConst,int,JSValueConst*a){auto t=thread(c,a[0]);if(!t)return JS_UNDEFINED;Message m;auto r=pack(c,a[1],m);if(JS_IsException(r))return r;pthread_mutex_lock(&t->m);t->in.push_back(m);pthread_mutex_unlock(&t->m);pthread_cond_signal(&t->cv);return r;}
static JSValue workerStop(JSContext*c,JSValueConst,int,JSValueConst*a){auto t=thread(c,a[0]);if(!t)return JS_UNDEFINED;threads.erase(std::find(threads.begin(),threads.end(),t));pthread_mutex_lock(&t->m);t->stop=true;pthread_mutex_unlock(&t->m);pthread_cond_signal(&t->cv);return JS_UNDEFINED;}
// At most one worker message a frame each, so a burst of finished tiles cannot stop the picture
static void hear(){auto all=threads;for(auto t:all){pthread_mutex_lock(&t->m);Message m{};if(!t->out.empty())m=t->out.front(),t->out.pop_front();pthread_mutex_unlock(&t->m);if(!m.p)continue;
 auto v=JS_ReadObject(c,m.p,m.n,JS_READ_OBJ_REFERENCE);free(m.p);if(!finish(JS_DupValue(c,v)))continue;auto g=JS_GetGlobalObject(c),f=JS_GetPropertyStr(c,g,"workerMessage");JSValue a[2]={JS_NewInt32(c,t->id),v};finish(JS_Call(c,f,g,2,a));JS_FreeValue(c,v);JS_FreeValue(c,f);JS_FreeValue(c,g);}}
static JSValue readSave(JSContext*c,JSValueConst,int n,JSValueConst*a){auto s=JS_ToCString(c,a[0]);std::string f=s&&safe(s)?std::string(SAVE)+s:"";JS_FreeCString(c,s);int fd=f.empty()?-1:open(f.c_str(),O_RDONLY);struct stat st;if(fd<0)return JS_NULL;if(fstat(fd,&st)||st.st_size>64<<20){close(fd);return JS_NULL;}
 auto d=(uint8_t*)malloc(st.st_size+1);auto k=read(fd,d,st.st_size);close(fd);if(k<=0){free(d);return JS_NULL;}if(n>1&&JS_ToBool(c,a[1]))return JS_NewArrayBuffer(c,d,k,freeBytes,nullptr,false);auto r=JS_NewStringLen(c,(char*)d,k);free(d);return r;}
static JSValue packJS(JSContext*c,JSValueConst,int,JSValueConst*a){Message m;auto r=pack(c,a[0],m);return JS_IsException(r)?r:JS_NewArrayBuffer(c,m.p,m.n,freeBytes,nullptr,false);}
static JSValue unpackJS(JSContext*c,JSValueConst,int,JSValueConst*a){uint8_t*p;size_t n;if(!bytesOf(c,a[0],p,n))return JS_ThrowTypeError(c,"bytes");return JS_ReadObject(c,p,n,JS_READ_OBJ_REFERENCE);}
static JSValue padRumble(JSContext*c,JSValueConst,int,JSValueConst*a){double v[4];for(int i=0;i<4;i++)JS_ToFloat64(c,v+i,a[i]);rumble(v[0],v[1],v[2],v[3]);return JS_UNDEFINED;}
static int outW=1920,outH=1080; // the picture for the television
static JSValue eval(const char*s){return JS_Eval(c,s,strlen(s),"host",JS_EVAL_TYPE_GLOBAL);}
static JSValue script(const char*f,bool module=false){size_t n;auto b=load(f,&n);if(!b){printf("missing %s\n",f);exit(2);}auto v=JS_Eval(c,(char*)b,n,f,module?JS_EVAL_TYPE_MODULE:JS_EVAL_TYPE_GLOBAL);free(b);return v;}
// Scripts of a page that is not the game itself
static JSValue runScript(JSContext*c,JSValueConst,int,JSValueConst*a){size_t n;auto s=JS_ToCStringLen(c,&n,a[0]);auto f=JS_ToCString(c,a[1]);auto v=s&&f?JS_Eval(c,s,n,f,JS_EVAL_TYPE_GLOBAL):JS_EXCEPTION;JS_FreeCString(c,s);JS_FreeCString(c,f);if(JS_IsException(v))return v;JS_FreeValue(c,v);return JS_UNDEFINED;}
static void files(JSContext*c,JSValue g);
// frameOpen(page, element, {...}): a realm of its own for a page inside the page. Gives its global object
static JSValue frameOpen(JSContext*up,JSValueConst,int,JSValueConst*a){int k=0,el=0;JS_ToInt32(up,&k,a[0]);JS_ToInt32(up,&el,a[1]);size_t n;auto b=load("web.js",&n);if(!b)return JS_ThrowReferenceError(up,"web.js");
 auto x=JS_NewContext(rt);JS_SetContextOpaque(x,(void*)((uintptr_t)el<<16|k));auto g=JS_GetGlobalObject(x);basics(x,g);files(x,g);uiInstall(x,g);soundInstall(x,g);JS_SetPropertyStr(x,g,"window",JS_DupValue(x,g));JS_SetPropertyStr(x,g,"self",JS_DupValue(x,g));JS_SetPropertyStr(x,g,"framed",JS_DupValue(x,a[2]));JS_SetPropertyStr(x,g,"outScale",JS_NewFloat64(x,outH/1080.));
 auto v=JS_Eval(x,(char*)b,n,"web.js",JS_EVAL_TYPE_GLOBAL);free(b);if(JS_IsException(v)){JS_FreeValue(x,g);JS_FreeContext(x);return v;}JS_FreeValue(x,v);JS_FreeContext(x);return g;}
static void jobs(){JSContext*j;int r;while((r=JS_ExecutePendingJob(rt,&j))!=0)if(r<0){auto e=JS_GetException(j);report(e);JS_FreeValue(j,e);}}
#ifdef HOST
static void glSays(GLenum src,GLenum type,GLuint id,GLenum sev,GLsizei n,const GLchar*m,const void*){static std::map<GLuint,int> seen;if(type==GL_DEBUG_TYPE_PERFORMANCE||type==GL_DEBUG_TYPE_OTHER||seen[id]++>2)return;printf("GL says %x: %.*s\n",type,(int)n,m);}
#endif
#if __has_include(<ps5_opengl_display_modes.h>)
#include <ps5_opengl_display_modes.h>
#endif
static EGLDisplay eglD;static EGLSurface eglS;
static void startGL(){
#ifdef HOST
 if(getenv("OUT_H")){outH=atoi(getenv("OUT_H"));outW=outH*16/9;}
 const int kind=EGL_PBUFFER_BIT;const EGLint debug=getenv("GLDEBUG")?EGL_TRUE:EGL_FALSE;EGLDisplay d=eglGetDisplay(EGL_DEFAULT_DISPLAY);
#else
 const int kind=EGL_WINDOW_BIT;const EGLint debug=EGL_FALSE;EGLDisplay d=eglGetDisplay(EGL_DEFAULT_DISPLAY);
 // 4K at 120 Hz where the television takes it, unless a file called 1080p or 1440p, or 60hz, lies in the assets folder
#ifdef PS5_OPENGL_DYNAMIC_DISPLAY
 {const char*names[]={"2160p","1440p","1080p"};const int sizes[][2]={{3840,2160},{2560,1440},{1920,1080}};int k=0;for(int j=1;j<3;j++)if(!access((std::string(BASE)+names[j]).c_str(),F_OK))k=j;
  for(;k<3;k++)if(eglSetDisplayModePS5(d,sizes[k][0],sizes[k][1])){bool fast=access((std::string(BASE)+"60hz").c_str(),F_OK)!=0&&eglSetDisplayRefreshPS5(d,120);if(!fast)eglSetDisplayRefreshPS5(d,60);outW=sizes[k][0];outH=sizes[k][1];break;}printf("display %dx%d\n",outW,outH);}
#endif
#endif
 EGLint n;EGLConfig cfg;EGLint a[]={EGL_SURFACE_TYPE,kind,EGL_RENDERABLE_TYPE,EGL_OPENGL_BIT,EGL_RED_SIZE,8,EGL_GREEN_SIZE,8,EGL_BLUE_SIZE,8,EGL_NONE},x[]={EGL_CONTEXT_MAJOR_VERSION,4,EGL_CONTEXT_MINOR_VERSION,5,EGL_CONTEXT_OPENGL_PROFILE_MASK,EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT,EGL_CONTEXT_OPENGL_DEBUG,debug,EGL_NONE};
 if(!eglInitialize(d,0,0)||!eglBindAPI(EGL_OPENGL_API)||!eglChooseConfig(d,a,&cfg,1,&n)||!n){printf("EGL %x\n",eglGetError());exit(5);}
#ifdef HOST
 EGLint size[]={EGL_WIDTH,16,EGL_HEIGHT,16,EGL_NONE};auto s=eglCreatePbufferSurface(d,cfg,size);
#else
 auto s=eglCreateWindowSurface(d,cfg,(EGLNativeWindowType)0,nullptr);
#endif
 auto k=eglCreateContext(d,cfg,0,x);if(!eglMakeCurrent(d,s,s,k)){printf("GL context %x\n",eglGetError());exit(5);}eglD=d;eglS=s;
#ifdef HOST
 glEnable(GL_DEBUG_OUTPUT);glEnable(GL_DEBUG_OUTPUT_SYNCHRONOUS);glDebugMessageCallback(glSays,nullptr);
#endif
 printf("GL %s, %s\n",glGetString(GL_RENDERER),glGetString(GL_VERSION));
}
#ifdef HOST
static GLuint tv,tvTex;static void television(){if(!tv){glGenFramebuffers(1,&tv);GLint r,t;glGetIntegerv(GL_READ_FRAMEBUFFER_BINDING,&r);glGetIntegerv(GL_TEXTURE_BINDING_2D,&t);glGenTextures(1,&tvTex);glBindTexture(GL_TEXTURE_2D,tvTex);glTexStorage2D(GL_TEXTURE_2D,1,GL_RGBA8,outW,outH);glBindFramebuffer(GL_READ_FRAMEBUFFER,tv);glFramebufferTexture2D(GL_READ_FRAMEBUFFER,GL_COLOR_ATTACHMENT0,GL_TEXTURE_2D,tvTex,0);glBindFramebuffer(GL_READ_FRAMEBUFFER,r);glBindTexture(GL_TEXTURE_2D,t);}glPresent(tv,outW,outH);}
static std::string snapName; // snap(name) in a test script keeps the next picture
static void shot(const char*f){int w=outW,h=outH;auto fb=tv;glBindFramebuffer(GL_READ_FRAMEBUFFER,fb);std::vector<uint8_t> p(w*h*3);glPixelStorei(GL_PACK_ALIGNMENT,1);glReadBuffer(GL_COLOR_ATTACHMENT0);glReadPixels(0,0,w,h,GL_RGB,GL_UNSIGNED_BYTE,p.data());glPixelStorei(GL_PACK_ALIGNMENT,4);auto o=fopen(f,"wb");fprintf(o,"P6\n%d %d\n255\n",w,h);for(int y=h-1;y>=0;y--)fwrite(&p[y*w*3],1,w*3,o);fclose(o);printf("picture %s\n",f);}
#else
static void swap(){if(!eglSwapBuffers(eglD,eglS)){printf("present %x\n",eglGetError());exit(6);}}
static void television(){glPresent(0,outW,outH);swap();}
#endif
// A picture of our own when the next one of the game's is not there in time for the television
static double shownAt,everyMs=1000/60.;
#ifdef HOST
static int after=-1;
#endif
static void idle(){if(clockms()-shownAt<everyMs-1.5)return;double at=glBetween();if(at<=.05)return;
#ifdef HOST
 static const char*test=getenv("BETWEEN");static int n,left;static bool told; // BETWEEN=first on Linux: from that one on, six of them are kept with the game's pictures before and after
 if(test&&at>.75&&betweenCount>0&&n>=atoi(test)&&left<6&&!told){char f[40];snprintf(f,40,"b%da.ppm",left);shot(f);glPresentBetween(tv,outW,outH,at);snprintf(f,40,"b%db.ppm",left);shot(f);printf("between at %.2f of %s\n",at,f);after=left++;told=true;}
 else glPresentBetween(tv,outW,outH,at);n++;if(after<0)told=false;
#else
 glPresentBetween(0,outW,outH,at);swap();
#endif
 shownAt=clockms();}
// When the page is left: every thread puts down what it does for this script engine, then the engine goes as a whole
static void endPage(JSValue game){
 soundReset();feel::quiet();for(auto t:threads){pthread_mutex_lock(&t->m);t->stop=true;pthread_mutex_unlock(&t->m);pthread_cond_signal(&t->cv);}threads.clear();while(working)usleep(2000);
 while(pending){Job*j=nullptr;pthread_mutex_lock(&lock);if(!ready.empty()){j=ready.front();ready.pop_front();}pthread_mutex_unlock(&lock);if(!j){usleep(1000);continue;}pending--;if(j->out){if(j->image)ui_free(j->out,j->size);else free(j->out);}JS_FreeValue(c,j->done);JS_FreeContext(j->x);delete j;}
 saved();JS_FreeValue(c,game);wasmRelease(c);hotEnd(c);JS_FreeContext(c);JS_FreeRuntime(rt);wasmEnd();glq::ask(glReset);c=nullptr;rt=nullptr;}
static void files(JSContext*c,JSValue g){
 JS_SetPropertyStr(c,g,"readAsync",JS_NewCFunctionMagic(c,async,"readAsync",2,JS_CFUNC_generic_magic,0));JS_SetPropertyStr(c,g,"surfaceAsync",JS_NewCFunctionMagic(c,async,"surfaceAsync",3,JS_CFUNC_generic_magic,3));JS_SetPropertyStr(c,g,"decodeAsync",JS_NewCFunctionMagic(c,async,"decodeAsync",2,JS_CFUNC_generic_magic,1));JS_SetPropertyStr(c,g,"decodeSound",JS_NewCFunctionMagic(c,async,"decodeSound",2,JS_CFUNC_generic_magic,2));
 JS_SetPropertyStr(c,g,"readSave",JS_NewCFunction(c,readSave,"readSave",2));JS_SetPropertyStr(c,g,"writeSave",JS_NewCFunction(c,writeSave,"writeSave",2));JS_SetPropertyStr(c,g,"pack",JS_NewCFunction(c,packJS,"pack",1));JS_SetPropertyStr(c,g,"unpack",JS_NewCFunction(c,unpackJS,"unpack",1));JS_SetPropertyStr(c,g,"restart",JS_NewCFunction(c,restart,"restart",1));feel::install(c,g);JS_SetPropertyStr(c,g,"padRumble",JS_NewCFunction(c,padRumble,"padRumble",4));
 JS_SetPropertyStr(c,g,"runScript",JS_NewCFunction(c,runScript,"runScript",2));JS_SetPropertyStr(c,g,"runModule",JS_NewCFunction(c,runModule,"runModule",1));}
static int play(int argc,char**argv){
 setvbuf(stdout,nullptr,_IONBF,0);glq::start();glq::ask(startGL);
#ifdef HOST
 if(getenv("BETWEEN"))
#endif
 glq::idle=idle;
 soundStart();for(int i=0;i<4;i++){pthread_t t;pthread_create(&t,nullptr,i?worker:saver,nullptr);pthread_detach(t);}
 std::string query=argc>1?argv[1]:"";bool restarted=false;const double t0=clockms();double next=5000;int shots=0;std::vector<double> ft;
 for(;;restarted=true){double born=clockms();leaving=false;
 rt=JS_NewRuntime();useCompiled(rt);JS_SetMaxStackSize(rt,2048*1024);JS_SetMemoryLimit(rt,2500ull<<20);JS_SetGCThreshold(rt,256<<20);c=JS_NewContext(rt);

#ifdef HOST
 if(getenv("PROF"))JS_SetInterruptHandler(rt,sample,nullptr);if(!restarted)spotStart(false);
#endif
 auto g=JS_GetGlobalObject(c);basics(c,g);
 JS_SetPropertyStr(c,g,"workerStart",JS_NewCFunction(c,workerStart,"workerStart",3));JS_SetPropertyStr(c,g,"workerPost",JS_NewCFunction(c,workerPost,"workerPost",2));JS_SetPropertyStr(c,g,"workerStop",JS_NewCFunction(c,workerStop,"workerStop",1));
 files(c,g);JS_SetPropertyStr(c,g,"frameOpen",JS_NewCFunction(c,frameOpen,"frameOpen",3));
 glInstall(c,g);uiInstall(c,g);soundInstall(c,g);wasmInstall(c,g);hotInstall(c,g);JS_SetModuleLoaderFunc(rt,moduleName,module,nullptr);JS_FreeValue(c,g);
 finish(eval("globalThis.window=globalThis;globalThis.self=globalThis;"));
 page_scale(std::min(outH/1080.f,4/3.f));finish(eval(("globalThis.outScale="+std::to_string(outH/1080.)+";globalThis.queryString='"+query+"';globalThis.restarted="+(restarted?"true":"false")).c_str()));
 if(!finish(script("web.js")))return 2;
#ifdef HOST
 if(getenv("TEST")){finish(script(getenv("TEST")));for(double t=clockms();clockms()-t<1000*atof(argv[2]);usleep(5000)){jobs();deliver();finish(eval("tickTimers();frame(clock())"));}_exit(0);}
#endif
#ifdef HOST
 {auto g=JS_GetGlobalObject(c);JS_SetPropertyStr(c,g,"snap",JS_NewCFunction(c,[](JSContext*c,JSValueConst,int,JSValueConst*a){auto s=JS_ToCString(c,a[0]);snapName=s?s:"";JS_FreeCString(c,s);return JS_UNDEFINED;},"snap",1));JS_SetPropertyStr(c,g,"noDraw",JS_NewCFunction(c,[](JSContext*c,JSValueConst,int,JSValueConst*a){extern bool skip;skip=JS_ToBool(c,a[0]);return JS_UNDEFINED;},"noDraw",1));JS_FreeValue(c,g);}
 if(getenv("DRIVE")&&!restarted)finish(script(getenv("DRIVE"))); // a script that plays: it sets step(time), called before every frame
#endif
 auto game=query.compare(0,5,"page=")?script("app.mjs",true):eval("startPage()");printf("script ready %.1f s\n",(clockms()-born)/1000);jobs();
 
#ifdef HOST
 int seconds=argc>2?atoi(argv[2]):50;
#else
 const int seconds=2000000;
#endif
 double slow=0;int late=0;
 for(int i=0;clockms()-t0<seconds*1000.;i++){
  if(JS_PromiseState(c,game)==JS_PROMISE_REJECTED){report(JS_PromiseResult(c,game));return 2;}
  double a=clockms();pads(c,clockms()-t0);if(leaving)break;deliver();hear();finish(eval("tickTimers()"));jobs();double b=clockms();finish(eval("frame(clock())"));jobs();page_frame(0,clockms());glq::put([]{television();
#ifdef HOST
   if(after>=0){char f[40];snprintf(f,40,"b%dc.ppm",after);shot(f);after=-1;}
#endif
   shownAt=clockms();glq::presented();});glq::pace();double d=clockms();if(ft.size()<100000)ft.push_back(d-b);
#ifdef HOST
  if(!snapName.empty()){glq::ask([&]{shot(snapName.c_str());});snapName.clear();}
#endif
  slow=std::max(slow,d-a);late+=d-a>50;
  if(clockms()-t0>next){next+=5000;printf("%4.0fs frame %d timers %.0f ms, frame %.0f ms, %d files waiting\n",(clockms()-t0)/1000,i,b-a,d-b,pending);printf("   longest frame %.0f ms, %d over 50 ms\n",slow,late);slow=late=0;printf("   %ld pictures between\n",betweenCount);betweenCount=0;
#ifdef PS5_OPENGL_DYNAMIC_DISPLAY
  {int w,h,hz=60;if(eglGetDisplayModePS5(eglD,&w,&h,&hz)&&hz>0){static int was;if(hz!=was)printf("television %dx%d at %d Hz\n",w,h,was=hz);everyMs=1000./hz;}}
#endif
  printf("   script waited for graphics %ld times, %.0f ms\n",glq::waits,glq::waited);glq::waits=0;glq::waited=0;finish(eval("status?.()"));
#ifdef HOST
 char f[40];snprintf(f,40,"shot%d.ppm",shots++%4);glq::ask([&]{shot(f);});
#endif
 }
 }
 if(leaving){printf("starting again with %s\n",again.c_str());endPage(game);query=again;
#ifdef HOST
  tv=0;
#endif
  continue;}
 size_t k=std::min<size_t>(ft.size(),100);std::sort(ft.end()-k,ft.end());printf("last %zu frames median %.1f ms\n",k,*(ft.end()-k/2-1));

#ifdef HOST
 profile();spotEnd();if(JS_DumpHot)JS_DumpHot(rt);
 if(getenv("HOT")){for(auto t:threads){t->stop=true;pthread_cond_signal(&t->cv);}for(int k=0;working&&k<5000;k++)usleep(2000);}
#endif
 JSMemoryUsage mu;JS_ComputeMemoryUsage(rt,&mu);printf("heap %.0f MB\n",mu.malloc_size/1e6);fflush(stdout);
 _exit(0);}
}
#ifdef HOST
int main(int argc,char**argv){return play(argc,argv);}
#else
// The title's first thread has a small stack and the script needs more
static int gc;static char**gv;
static void*game(void*){int e=play(gc,gv);printf("stopped %d\n",e);return nullptr;}
int main(int argc,char**argv){gc=argc;gv=argv;pthread_attr_t k;pthread_attr_init(&k);pthread_attr_setstacksize(&k,16<<20);pthread_t t;int e=pthread_create(&t,&k,game,nullptr);if(e){printf("main thread %d\n",e);return e;}pthread_join(t,nullptr);for(;;)sleep(1);}
#endif
