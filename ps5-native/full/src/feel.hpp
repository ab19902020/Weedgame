// What a DualSense adds: vibration as a sound of its own (engine, road, steps, shots), triggers that push back, a speaker and a light.
// The console takes vibration as a stereo sound, left and right motor, through an audio port of type 10 once the pad is in mode 1; the speaker is port type 4.
// Older pads and a refused port keep the two plain motors, driven by the same numbers.
#pragma once
#include <math.h>
#include <pthread.h>
#include <stdint.h>
#include <algorithm>
#include <string.h>
#include <vector>
namespace feel{
struct Hit{float side,force,hz,ms,at;};
struct Pad{
 float engine=0,hz=40,road=0,skid=0,level=1;      // asked for, kept up by the script every frame
 float e=0,h=40,r=0,s=0,strong=0,weak=0;          // where the smoothing has got to
 float toStrong=0,toWeak=0;double rumbleEnd=0,fresh=0;
 float ph=0,p1=0,p2=0,n1=0,n2=0;uint32_t seed=7;std::vector<Hit> hits;
 struct Trigger{int mode=0;uint8_t v[4]={};bool operator!=(const Trigger&o)const{return mode!=o.mode||memcmp(v,o.v,4);}}want[2],set[2];
 uint8_t light[3]={0,0,255};bool lightNew=false;
};
static Pad pad[4];static pthread_mutex_t m=PTHREAD_MUTEX_INITIALIZER;
struct Hold{Hold(){pthread_mutex_lock(&m);}~Hold(){pthread_mutex_unlock(&m);}};
static void rumble(int i,double strong,double weak,double ms,double now){if(i<0||i>3)return;Hold h;auto&p=pad[i];p.toStrong=(float)std::clamp(strong,0.,1.);p.toWeak=(float)std::clamp(weak,0.,1.);p.rumbleEnd=ms>0?now+ms:now;}
// Called with the lock held, every few milliseconds of sound
static void render(Pad&p,int16_t*out,int n,double now){
 const float R=48000,T=6.2831853f;bool alive=now-p.fresh<400;if(now>p.rumbleEnd)p.toStrong=p.toWeak=0;
 float te=alive?p.engine:0,tr=alive?p.road:0,ts=alive?p.skid:0;
 for(int j=0;j<n;j++){
  const float k=.0011f;p.e+=(te-p.e)*k;p.r+=(tr-p.r)*k;p.s+=(ts-p.s)*k*2;p.h+=(p.hz-p.h)*k;p.strong+=(p.toStrong-p.strong)*.004f;p.weak+=(p.toWeak-p.weak)*.006f;
  p.seed=p.seed*1664525u+1013904223u;float w=(int32_t)p.seed/2147483648.f;p.n1+=(w-p.n1)*.011f;p.n2+=(w-p.n2)*.045f;
  p.ph+=p.h/R;if(p.ph>=1)p.ph-=1;p.p1+=58/R;if(p.p1>=1)p.p1-=1;p.p2+=172/R;if(p.p2>=1)p.p2-=1;
  float a=p.ph*T,eng=p.e*(sinf(a)+.45f*sinf(2*a)+.2f*sinf(3*a)),both=eng+p.r*p.n1*9+p.s*p.n2*6*(.6f+.4f*sinf(p.p1*T)),
   l=both+p.strong*.9f*(sinf(p.p1*T)+.25f*sinf(2*p.p1*T)),r=both*.9f+p.weak*.75f*sinf(p.p2*T)+p.strong*.35f*sinf(p.p1*T);
  l+=p.weak*.3f*sinf(p.p2*T);
  for(auto&h:p.hits){float t=h.at/R,g=h.force*expf(-t*3200/h.ms)*std::min(1.f,h.at/48),v=g*sinf(T*h.hz*t*(1-.25f*std::min(1.f,t*12)));l+=v*(1-std::max(0.f,h.side));r+=v*(1+std::min(0.f,h.side));h.at+=1;}
  out[2*j]=(int16_t)(tanhf(l*p.level)*30000);out[2*j+1]=(int16_t)(tanhf(r*p.level)*30000);}
 for(size_t i=0;i<p.hits.size();)if(p.hits[i].at/48>p.hits[i].ms*3)p.hits.erase(p.hits.begin()+i);else i++;}
// The same numbers for two plain motors
static void motors(Pad&p,double now,uint8_t&large,uint8_t&small){bool alive=now-p.fresh<400;float a=now<p.rumbleEnd?p.toStrong:0,b=now<p.rumbleEnd?p.toWeak:0;if(alive){a=std::max(a,p.skid*.3f);b=std::max(b,std::max(p.engine*.5f,p.road*.5f));}
 for(auto&h:p.hits){if(h.hz<90)a=std::max(a,h.force);else b=std::max(b,h.force);h.at+=4*48;}for(size_t i=0;i<p.hits.size();)if(p.hits[i].at/48>p.hits[i].ms)p.hits.erase(p.hits.begin()+i);else i++;
 large=(uint8_t)(std::min(1.f,a*p.level)*255);small=(uint8_t)(std::min(1.f,b*p.level)*255);}
#define F(name) static JSValue name(JSContext*c,JSValueConst,int n,JSValueConst*a)
static double num(JSContext*c,int n,JSValueConst*a,int k,double d=0){if(k>=n)return d;double v=d;JS_ToFloat64(c,&v,a[k]);return v==v?v:d;}
#define PAD int i=(int)num(c,n,a,0);if(i<0||i>3)return JS_UNDEFINED;Hold h;auto&p=pad[i];
// padFeel(pad,engine,its Hz,road,skid,level) every frame; without it everything here stops by itself
F(padFeel){PAD p.engine=(float)num(c,n,a,1);p.hz=(float)std::clamp(num(c,n,a,2,40),20.,300.);p.road=(float)num(c,n,a,3);p.skid=(float)num(c,n,a,4);p.level=(float)num(c,n,a,5,1);p.fresh=clockms();return JS_UNDEFINED;}
// padHit(pad,side -1 to 1,force,Hz,milliseconds): one knock
F(padHit){PAD if(p.hits.size()<12)p.hits.push_back({(float)std::clamp(num(c,n,a,1),-1.,1.),(float)std::clamp(num(c,n,a,2),0.,1.5),(float)std::clamp(num(c,n,a,3,80),20.,400.),(float)std::clamp(num(c,n,a,4,60),5.,800.),0});return JS_UNDEFINED;}
// padTrigger(pad,0 left or 1 right,mode,three or four numbers): modes and ranges of the console's own trigger effects
F(padTrigger){PAD Pad::Trigger t;t.mode=std::clamp((int)num(c,n,a,2),0,6);for(int k=0;k<4;k++)t.v[k]=(uint8_t)std::clamp(num(c,n,a,3+k),0.,255.);p.want[num(c,n,a,1)!=0]=t;p.fresh=clockms();return JS_UNDEFINED;}
F(padLight){PAD uint8_t v[3];for(int k=0;k<3;k++)v[k]=(uint8_t)num(c,n,a,1+k);if(memcmp(v,p.light,3)){memcpy(p.light,v,3);p.lightNew=true;}return JS_UNDEFINED;}
#undef PAD
#undef F
static void install(JSContext*c,JSValue g){JS_SetPropertyStr(c,g,"padFeel",JS_NewCFunction(c,padFeel,"padFeel",6));JS_SetPropertyStr(c,g,"padHit",JS_NewCFunction(c,padHit,"padHit",5));JS_SetPropertyStr(c,g,"padTrigger",JS_NewCFunction(c,padTrigger,"padTrigger",7));JS_SetPropertyStr(c,g,"padLight",JS_NewCFunction(c,padLight,"padLight",4));}
static void quiet(){Hold h;for(auto&p:pad){p.hits.clear();p.engine=p.road=p.skid=p.toStrong=p.toWeak=0;p.fresh=0;}}
// What the triggers should do now: nothing once the game has stopped asking
static bool trigger(Pad&p,int k,double now,Pad::Trigger&t){t=now-p.fresh<400?p.want[k]:Pad::Trigger{};if(!(t!=p.set[k]))return false;p.set[k]=t;return true;}
}
