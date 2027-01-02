#include "glqueue.hpp"
#include "host.hpp"
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <vector>
#include <time.h>
#ifdef HOST
#include <execinfo.h>
#include <map>
#include <dlfcn.h>
// WAITS=1 on Linux prints which calls waited, as addresses for addr2line
static std::map<void*,int> who;
static void noteWait(){static const bool on=getenv("WAITS");if(!on)return;void*b[4];Dl_info d;int n=backtrace(b,4);for(int j=1;j<n;j++)if(dladdr(b[j],&d))who[(void*)((char*)b[j]-(char*)d.dli_fbase)]++;static int k;if(++k%200==0){printf("waits");for(auto&w:who)if(w.second>3)printf(" %p:%d",w.first,w.second);puts("");who.clear();}}
#endif
namespace glq{
// The command under way, for a debugger
#ifdef HOST
Head*volatile current;
#define NOTE(h) current=h;
#else
#define NOTE(h)
#endif
long waits;double waited;void(*idle)()=nullptr;
static_assert(sizeof(Head)<=16);
struct Batch{char*p;size_t cap,used;};
static const size_t NORMAL=256<<10,EARLY=12<<10,MOST=192<<20;
static pthread_mutex_t m=PTHREAD_MUTEX_INITIALIZER;static pthread_cond_t work=PTHREAD_COND_INITIALIZER,done=PTHREAD_COND_INITIALIZER;
static std::vector<Batch> queue,spare;static size_t queued;static uint64_t given,taken;static int ahead;
static Batch now;
static Batch fresh(size_t need){
 if(need<=NORMAL){pthread_mutex_lock(&m);if(!spare.empty()){auto b=spare.back();spare.pop_back();pthread_mutex_unlock(&m);b.used=0;return b;}pthread_mutex_unlock(&m);need=NORMAL;}
 void*p=nullptr;if(posix_memalign(&p,64,need)||!p){printf("no memory for %zu bytes of graphics commands\n",need);abort();}return {(char*)p,need,0};}
void submit(){if(!now.used)return;
 pthread_mutex_lock(&m);while(queued>MOST)pthread_cond_wait(&done,&m);queue.push_back(now);queued+=now.cap;given++;pthread_mutex_unlock(&m);pthread_cond_signal(&work);now={};}
void*room(size_t n){if(now.p&&now.used+n>now.cap){if(now.used)submit();else{free(now.p);now={};}}if(!now.p)now=fresh(n);return now.p+now.used;}
void wrote(size_t n){now.used+=n;if(now.used>EARLY)submit();}
static void nothing(void*){}
// The bytes and the command that uses them have to be in one batch, so room for both is made first
void*data(const void*p,size_t n){size_t k=(n+16+15)&~(size_t)15;auto h=(char*)room(k+1024);((Head*)h)->run=nothing;((Head*)h)->size=k;now.used+=k;if(p)memcpy(h+16,p,n);return h+16;}
void finish(){
#ifdef HOST
 noteWait();
#endif
 submit();double t=clockms();pthread_mutex_lock(&m);uint64_t want=given;while(taken<want)pthread_cond_wait(&done,&m);pthread_mutex_unlock(&m);waits++;waited+=clockms()-t;}
void presented(){pthread_mutex_lock(&m);ahead--;pthread_mutex_unlock(&m);pthread_cond_broadcast(&done);}
void pace(){submit();pthread_mutex_lock(&m);ahead++;while(ahead>1)pthread_cond_wait(&done,&m);pthread_mutex_unlock(&m);}
static void*loop(void*){
 for(;;){pthread_mutex_lock(&m);while(queue.empty()){if(!idle){pthread_cond_wait(&work,&m);continue;}timespec t;clock_gettime(CLOCK_REALTIME,&t);t.tv_nsec+=1500000;if(t.tv_nsec>=1000000000)t.tv_sec++,t.tv_nsec-=1000000000;if(pthread_cond_timedwait(&work,&m,&t)){pthread_mutex_unlock(&m);idle();pthread_mutex_lock(&m);}}static std::vector<Batch> mine;mine.swap(queue);pthread_mutex_unlock(&m);
  for(auto&b:mine){if(idle)idle();for(size_t at=0;at<b.used;){auto h=(Head*)(b.p+at);size_t k=h->size;NOTE(h)h->run(b.p+at+16);at+=k;}
   pthread_mutex_lock(&m);taken++;queued-=b.cap;bool keep=b.cap==NORMAL&&spare.size()<64;if(keep)spare.push_back(b);pthread_mutex_unlock(&m);pthread_cond_broadcast(&done);if(!keep)free(b.p);}
  mine.clear();}
 return nullptr;}
void start(){static bool on=false;if(on)return;on=true;pthread_attr_t a;pthread_attr_init(&a);pthread_attr_setstacksize(&a,32<<20);pthread_t t;int e=pthread_create(&t,&a,loop,nullptr);if(e){printf("graphics thread %d\n",e);exit(5);}pthread_detach(t);}
}
