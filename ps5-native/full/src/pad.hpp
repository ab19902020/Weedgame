// Controllers: the console's own, or a list of moves from pads.txt on Linux
#pragma once
#include <stdio.h>
#include <string.h>
#include <vector>
#include "quickjs.h"
#include "host.hpp"
#include "feel.hpp"
static void padTell(JSContext*c,int i,bool on,unsigned bits,const double*a){auto g=JS_GetGlobalObject(c),f=JS_GetPropertyStr(c,g,"padInput");JSValue v[9]={JS_NewInt32(c,i),JS_NewBool(c,on),JS_NewUint32(c,bits)};for(int k=0;k<6;k++)v[3+k]=JS_NewFloat64(c,a[k]);auto r=JS_Call(c,f,g,9,v);if(JS_IsException(r))JS_FreeValue(c,JS_GetException(c));JS_FreeValue(c,r);JS_FreeValue(c,f);JS_FreeValue(c,g);}
#ifdef HOST
// Each line: seconds, buttons by name joined with + or -, and the four stick values
static void rumble(int i,double strong,double weak,double ms){feel::rumble(i,strong,weak,ms,clockms());}
// On Linux the motors of the first pad go to haptics.wav, and PADLOG=1 prints the triggers and the light
static void*feelThread(void*){auto f=fopen("haptics.wav","wb");uint32_t h[11]={0x46464952,0x7fffffff,0x45564157,0x20746d66,16,0x20001,48000,192000,0x100004,0x61746164,0x7fffff00};if(f)fwrite(h,4,11,f);const bool log=getenv("PADLOG");int16_t b[512];double t=clockms();
 for(int64_t k=0;;k++){{feel::Hold l;auto&p=feel::pad[0];double now=clockms();feel::render(p,b,256,now);for(int s=0;s<2;s++){feel::Pad::Trigger q;if(feel::trigger(p,s,now,q)&&log)printf("trigger %s mode %d  %d %d %d %d\n",s?"R2":"L2",q.mode,q.v[0],q.v[1],q.v[2],q.v[3]);}if(p.lightNew){p.lightNew=false;if(log)printf("light %d %d %d\n",p.light[0],p.light[1],p.light[2]);}}
  if(f)fwrite(b,1,sizeof b,f);double w=t+(k+1)*256/48.-clockms();if(w>0)usleep((useconds_t)(w*1000));}}
static void feelStart(){static bool on;if(on)return;on=true;pthread_t t;if(!pthread_create(&t,nullptr,feelThread,nullptr))pthread_detach(t);}
static void pads(JSContext*c,double ms){feelStart();
 struct Move{double t;unsigned bits;double a[6];};static std::vector<Move> moves;static bool read;static size_t at;
 if(!read){read=true;if(auto f=fopen("pads.txt","r")){char line[200];while(fgets(line,200,f)){Move m{};char b[100];if(sscanf(line,"%lf %99s %lf %lf %lf %lf",&m.t,b,m.a,m.a+1,m.a+2,m.a+3)<2)continue;
  static const char*names[]={"x","o","sq","tri","l1","r1","l2","r2","share","options","l3","r3","up","down","left","right","ps","touch"};
  for(char*p=strtok(b,"+");p;p=strtok(nullptr,"+"))for(int k=0;k<18;k++)if(!strcmp(p,names[k])){m.bits|=1u<<k;if(k==6)m.a[4]=1;if(k==7)m.a[5]=1;}moves.push_back(m);}fclose(f);}}
 if(moves.empty())return;while(at+1<moves.size()&&moves[at+1].t*1000<=ms)at++;if(moves[at].t*1000<=ms)padTell(c,0,true,moves[at].bits,moves[at].a);
}
#else
#include <stdint.h>
#include <unistd.h>
#include <pthread.h>
#include <algorithm>
struct Pad{uint32_t buttons;uint8_t lx,ly,rx,ry,l2,r2,pad0[2];float q[4],av[3],ac[3];uint8_t touch[24];uint8_t connected,pad1[3];uint64_t time;uint8_t rest[64];};
struct Rumble{uint8_t large,small;};
extern "C"{int sceUserServiceInitialize(void*);int sceUserServiceGetInitialUser(int*);int sceUserServiceGetLoginUserIdList(int*);int scePadInit();int scePadOpen(int,int,int,const void*);int scePadClose(int);int scePadReadState(int,Pad*);int scePadSetVibration(int,const Rumble*);int scePadSetVibrationMode(int,int);struct LightBar{uint8_t r,g,b,a;};int scePadSetLightBar(int,const LightBar*);
 struct TriggerCommand{uint32_t mode;uint8_t pad[4];uint8_t data[48];};struct TriggerEffect{uint8_t mask,pad[7];TriggerCommand command[2];};int scePadSetTriggerEffect(int,const TriggerEffect*);int sceAudioOutInit();int sceAudioOutOpen(int,int,int,unsigned,unsigned,unsigned);int sceAudioOutOutput(int,const void*);int sceAudioOutClose(int);
 int sceSystemServiceLoadExec(const char*,const char**);}
static int padHandle[4]={-1,-1,-1,-1},padUser[4]={-1,-1,-1,-1};static double padNow;static_assert(sizeof(TriggerEffect)==120);
static void rumble(int i,double strong,double weak,double ms){feel::rumble(i,strong,weak,ms,clockms());}
// One thread for each pad: vibration as sound if the console allows it, else the motors, and the triggers and the light when they change
static void*feelThread(void*q){const int i=(int)(intptr_t)q;int of=-1,port=-1;Rumble was{};alignas(64) static int16_t sound[4][2][512];int turn=0;
 for(;;){int h=__atomic_load_n(&padHandle[i],__ATOMIC_ACQUIRE);if(h<0){usleep(100000);continue;}
  if(h!=of){of=h;if(port>0)sceAudioOutClose(port);int r=scePadSetVibrationMode(h,1);port=r<0?-1:sceAudioOutOpen(padUser[i],10,0,256,48000,1);if(port<=0)scePadSetVibrationMode(h,2);printf("pad %d vibration mode %x port %x\n",i,r,port);feel::Hold l;feel::pad[i].set[0].mode=feel::pad[i].set[1].mode=-1;feel::pad[i].lightNew=true;}
  double now=clockms();TriggerEffect e{};LightBar light{};bool lit=false;Rumble m{};auto*b=sound[i][turn^=1];
  {feel::Hold l;auto&p=feel::pad[i];for(int k=0;k<2;k++){feel::Pad::Trigger t;if(feel::trigger(p,k,now,t)){e.mask|=1<<k;e.command[k].mode=t.mode;memcpy(e.command[k].data,t.v,4);}}if(p.lightNew){p.lightNew=false;lit=true;light={p.light[0],p.light[1],p.light[2],255};}if(port>0)feel::render(p,b,256,now);else feel::motors(p,now,m.large,m.small);}
  if(e.mask){int r=scePadSetTriggerEffect(h,&e);static bool told;if(r<0&&!told){told=true;printf("trigger effect %x\n",r);}}
  if(lit)scePadSetLightBar(h,&light);
  if(port>0){if(sceAudioOutOutput(port,b)<0)usleep(5000);}else{if(m.large!=was.large||m.small!=was.small)scePadSetVibration(h,&m),was=m;usleep(4000);}}
 return nullptr;}
// A thread looks at the pads every 4 ms, so that a tap shorter than a frame still counts: any = pressed at some time since the last frame, gap = let go at some time
struct Seen{Pad now;uint32_t any,gap;unsigned last;int result;bool fresh;};
static Seen seen[4];static pthread_mutex_t padLock=PTHREAD_MUTEX_INITIALIZER;
static uint32_t padButtons(const Pad&s){auto b=s.buttons;
 // There is no Share button for titles: the left half of the touch pad stands in for it, under a number the pad does not use
 if((b&0x100000)&&s.touch[0]>0&&(*(const uint16_t*)(s.touch+8)&0xfff)<640)b=(b&~0x100000u)|0x40000000u;return b;}
static void*padWatch(void*){for(;;usleep(4000))for(int i=0;i<4;i++){int h=__atomic_load_n(&padHandle[i],__ATOMIC_ACQUIRE);if(h<0)continue;Pad s{};int r=scePadReadState(h,&s);auto b=padButtons(s);
 pthread_mutex_lock(&padLock);auto&q=seen[i];if(!q.fresh)q.any=q.gap=0;q.fresh=true;q.now=s;q.result=r;q.any|=b;q.gap|=~b;pthread_mutex_unlock(&padLock);}return nullptr;}
static void pads(JSContext*c,double ms){
 static bool ready;static int n;padNow=ms;if(!ready){ready=true;sceUserServiceInitialize(nullptr);scePadInit();pthread_t t;if(!pthread_create(&t,nullptr,padWatch,nullptr))pthread_detach(t);for(int i=0;i<4;i++)if(!pthread_create(&t,nullptr,feelThread,(void*)(intptr_t)i))pthread_detach(t);}
 if(n++%60==0){int ids[4]={-1,-1,-1,-1};if(sceUserServiceGetLoginUserIdList(ids)<0)sceUserServiceGetInitialUser(ids);
  for(int k=0;k<4;k++){if(ids[k]<0)continue;bool have=false;for(int j=0;j<4;j++)have|=padUser[j]==ids[k];if(have)continue;for(int j=0;j<4;j++)if(padHandle[j]<0){int h=scePadOpen(ids[k],0,0,nullptr);if(h>=0){padUser[j]=ids[k];__atomic_store_n(&padHandle[j],h,__ATOMIC_RELEASE);}break;}}}
 static const uint32_t map[18]={0x4000,0x2000,0x8000,0x1000,0x400,0x800,0x100,0x200,0x40000000,0x8,0x2,0x4,0x10,0x40,0x80,0x20,0,0x100000};
 for(int i=0;i<4;i++){if(padHandle[i]<0)continue;
  Pad s;uint32_t any,gap;int r;pthread_mutex_lock(&padLock);auto&q=seen[i];bool had=q.fresh;q.fresh=false;s=q.now;any=q.any;gap=q.gap;r=q.result;pthread_mutex_unlock(&padLock);if(!had)any=padButtons(s),gap=~any;
  double a[6]={};if(r<0||!s.connected||(s.buttons&0x80000000u)){padTell(c,i,s.connected!=0,0,a);continue;}
  auto ax=[](uint8_t v){return v==128||v==127?0.:(v-127.5)/127.5;};a[0]=ax(s.lx);a[1]=ax(s.ly);a[2]=ax(s.rx);a[3]=ax(s.ry);a[4]=s.l2/255.;a[5]=s.r2/255.;
  // A button held last time that was let go in between is up for this frame, even if it is down again; one that was up counts as pressed if it was down at all
  unsigned b=0;for(int k=0;k<18;k++)if(map[k]&&(any&map[k])&&!((q.last>>k&1)&&(gap&map[k])))b|=1u<<k;q.last=b;
  if(b>>6&1)a[4]=std::max(a[4],.5);if(b>>7&1)a[5]=std::max(a[5],.5);
  padTell(c,i,true,b,a);}
}
#endif
