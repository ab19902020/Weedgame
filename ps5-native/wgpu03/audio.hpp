#include <atomic>
static std::atomic<int> rpm{0},shots{0},blast{0};
struct Sample{int16_t *data;int length;};
static Sample clips[4];
static void mix(int16_t*buf){
 static int prev=0,last=0,ambient=0,gun=-1,boom=-1;static float cursor=0;
 int s=shots.load(),b=blast.load();if(prev!=s)gun=0;if(b!=last)boom=0;prev=s;last=b;
 float rate=rpm.load()*.001f;
 for(int i=0;i<512;i++){
  float sample=clips[0].data[ambient++]*.36f;if(ambient>=clips[0].length)ambient=0;
  if(rate>0){sample+=clips[1].data[int(cursor)]*.42f;cursor+=rate;if(cursor>=clips[1].length)cursor=0;}
  if(gun>=0&&gun<clips[2].length)sample+=clips[2].data[gun++]*.58f;
  if(boom>=0&&boom<clips[3].length)sample+=clips[3].data[boom++]*.62f;
  buf[i*2]=buf[i*2+1]=int16_t(fminf(32766,fmaxf(-32766,sample)));
 }
}
#ifndef HOST
#include <pthread.h>
extern "C" {
 int sceAudioOutInit();int sceAudioOutOpen(int,int,int,unsigned,unsigned,unsigned);
 int sceAudioOutOutput(int,const void*);int sceAudioOutClose(int);
}
static void* output(void*){
 sceAudioOutInit();int port=sceAudioOutOpen(255,0,0,512,48000,1);
 if(port<0){printf("Audio unavailable %d\n",port);return nullptr;}
 int16_t b[1024];do{mix(b);}while(sceAudioOutOutput(port,b)>=0);
 sceAudioOutClose(port);return nullptr;
}
#endif
static void audioInit(){
 asset("audio.bin");
 for(auto&s:clips){take(&s.length,4);check(s.length>0&&s.length<=600000,"sound length");s.data=new int16_t[s.length];take(s.data,s.length*2);}
 close(fd);
#ifdef HOST
 int16_t b[1024];int peak=0;shots++;blast++;rpm=1640;
 for(int j=0;j<1200;j++){mix(b);for(auto v:b)if(abs(v)>peak)peak=abs(v);}
 check(peak>100,"mixer");
#else
 pthread_t th;if(pthread_create(&th,nullptr,output,nullptr)==0)pthread_detach(th);
#endif
}
