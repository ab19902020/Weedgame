// Calls that Rust and QuickJS make and the console's libraries do not have
#include <time.h>
#include <string.h>
int clock_nanosleep(clockid_t id,int flags,const struct timespec*want,struct timespec*left){
 struct timespec t=*want;
 if(flags&1){struct timespec n;clock_gettime(id,&n);t.tv_sec-=n.tv_sec;t.tv_nsec-=n.tv_nsec;if(t.tv_nsec<0){t.tv_nsec+=1000000000;t.tv_sec--;}if(t.tv_sec<0)return 0;}
 return nanosleep(&t,left);
}
struct tm*localtime_r(const time_t*t,struct tm*out){struct tm*r=localtime(t);if(!r)return 0;memcpy(out,r,sizeof*out);return out;}
// The title's threads last as long as it does, so what they keep for themselves is not taken down
int __cxa_thread_atexit_impl(void(*end)(void*),void*what,void*module){(void)end;(void)what;(void)module;return 0;}
