#include <atomic>
static std::atomic<int> rpm{0},shots{0},blast{0};
struct Sample{int16_t *data;int length;};
static Sample clips[10];
static std::atomic<int> reloads{0},tones{0};
static void publishSound(){
 shots.store((shotSerial<<3)|shotKind);
 reloads.store((reloadSerial<<3)|reloadKind);tones.store(beeps);
}
static void mix(int16_t*buf){
 media.begin();
 static int prev=0,last=0,ambient=0,gun=-1,boom=-1;static float cursor=0;
 static int previousReload=0,reload=-1,shotClip=2,reloadClip=6;
 const int shotMap[]={2,4,2,5,5,4,5},reloadMap[]={6,7,6,8,9,7,6};
 int r=reloads.load();
 if(previousReload!=r){previousReload=r;reload=0;reloadClip=reloadMap[r&7];}
 int s=shots.load(),b=blast.load();
 if(prev!=s){gun=0;shotClip=shotMap[s&7];}if(b!=last)boom=0;prev=s;last=b;
 float rate=rpm.load()*.001f;
 static int tone=0,left=0;static float pitch12=0,turn=0; // start lights: three short tones and a longer, higher one
 int beep=tones.load();if(beep!=tone){bool go=beep-tone>=16;tone=beep;left=go?26000:7000;pitch12=go?.1152f:.0720f;}
 for(int i=0;i<512;i++){
  float sample=clips[0].data[ambient++]*.36f;if(ambient>=clips[0].length)ambient=0;
  if(rate>0){sample+=clips[1].data[int(cursor)]*.42f;cursor+=rate;if(cursor>=clips[1].length)cursor=0;}
  if(gun>=0&&gun<clips[shotClip].length)sample+=clips[shotClip].data[gun++]*.58f;
  if(reload>=0&&reload<clips[reloadClip].length)sample+=clips[reloadClip].data[reload++]*.45f;
  if(boom>=0&&boom<clips[3].length)sample+=clips[3].data[boom++]*.62f;
  sample+=media.sample(i);
  if(left>0){left--;turn+=pitch12;if(turn>6.2831853f)turn-=6.2831853f;sample+=sinf(turn)*fminf(1,left/1500.f)*5200;}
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
