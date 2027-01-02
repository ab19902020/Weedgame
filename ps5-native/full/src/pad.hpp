// Controllers: the console's own, or a list of moves from pads.txt on Linux
#pragma once
#include <stdio.h>
#include <string.h>
#include <vector>
#include "quickjs.h"
static void padTell(JSContext*c,int i,bool on,unsigned bits,const double*a){auto g=JS_GetGlobalObject(c),f=JS_GetPropertyStr(c,g,"padInput");JSValue v[9]={JS_NewInt32(c,i),JS_NewBool(c,on),JS_NewUint32(c,bits)};for(int k=0;k<6;k++)v[3+k]=JS_NewFloat64(c,a[k]);auto r=JS_Call(c,f,g,9,v);if(JS_IsException(r))JS_FreeValue(c,JS_GetException(c));JS_FreeValue(c,r);JS_FreeValue(c,f);JS_FreeValue(c,g);}
#ifdef HOST
// Each line: seconds, buttons by name joined with + or -, and the four stick values
static void rumble(int,double,double,double){}
static void pads(JSContext*c,double ms){
 struct Move{double t;unsigned bits;double a[6];};static std::vector<Move> moves;static bool read;static size_t at;
 if(!read){read=true;if(auto f=fopen("pads.txt","r")){char line[200];while(fgets(line,200,f)){Move m{};char b[100];if(sscanf(line,"%lf %99s %lf %lf %lf %lf",&m.t,b,m.a,m.a+1,m.a+2,m.a+3)<2)continue;
  static const char*names[]={"x","o","sq","tri","l1","r1","l2","r2","share","options","l3","r3","up","down","left","right","ps","touch"};
  for(char*p=strtok(b,"+");p;p=strtok(nullptr,"+"))for(int k=0;k<18;k++)if(!strcmp(p,names[k])){m.bits|=1u<<k;if(k==6)m.a[4]=1;if(k==7)m.a[5]=1;}moves.push_back(m);}fclose(f);}}
 if(moves.empty())return;while(at+1<moves.size()&&moves[at+1].t*1000<=ms)at++;if(moves[at].t*1000<=ms)padTell(c,0,true,moves[at].bits,moves[at].a);
}
#else
#include <stdint.h>
struct Pad{uint32_t buttons;uint8_t lx,ly,rx,ry,l2,r2,pad0[2];float q[4],av[3],ac[3];uint8_t touch[24];uint8_t connected,pad1[3];uint64_t time;uint8_t rest[64];};
struct Rumble{uint8_t large,small;};
extern "C"{int sceUserServiceInitialize(void*);int sceUserServiceGetInitialUser(int*);int sceUserServiceGetLoginUserIdList(int*);int scePadInit();int scePadOpen(int,int,int,const void*);int scePadClose(int);int scePadReadState(int,Pad*);int scePadSetVibration(int,const Rumble*);int sceSystemServiceLoadExec(const char*,const char**);}
static int padHandle[4]={-1,-1,-1,-1},padUser[4]={-1,-1,-1,-1};static double rumbleEnd[4],padNow;
static void rumble(int i,double strong,double weak,double ms){if(i<0||i>3||padHandle[i]<0)return;Rumble r{(uint8_t)(strong*255),(uint8_t)(weak*255)};scePadSetVibration(padHandle[i],&r);rumbleEnd[i]=ms>0?padNow+ms:0;}
static void pads(JSContext*c,double ms){
 static bool ready;static int n;padNow=ms;if(!ready){ready=true;sceUserServiceInitialize(nullptr);scePadInit();}
 if(n++%60==0){int ids[4]={-1,-1,-1,-1};if(sceUserServiceGetLoginUserIdList(ids)<0)sceUserServiceGetInitialUser(ids);
  for(int k=0;k<4;k++){if(ids[k]<0)continue;bool have=false;for(int j=0;j<4;j++)have|=padUser[j]==ids[k];if(have)continue;for(int j=0;j<4;j++)if(padHandle[j]<0){int h=scePadOpen(ids[k],0,0,nullptr);if(h>=0)padHandle[j]=h,padUser[j]=ids[k];break;}}}
 static const uint32_t map[18]={0x4000,0x2000,0x8000,0x1000,0x400,0x800,0x100,0x200,0,0x8,0x2,0x4,0x10,0x40,0x80,0x20,0,0x100000};
 for(int i=0;i<4;i++){if(padHandle[i]<0)continue;if(rumbleEnd[i]&&ms>rumbleEnd[i])rumble(i,0,0,0);
  Pad s{};double a[6]={};if(scePadReadState(padHandle[i],&s)<0||!s.connected||(s.buttons&0x80000000u)){padTell(c,i,s.connected!=0,0,a);continue;}
  auto ax=[](uint8_t v){return v==128||v==127?0.:(v-127.5)/127.5;};a[0]=ax(s.lx);a[1]=ax(s.ly);a[2]=ax(s.rx);a[3]=ax(s.ry);a[4]=s.l2/255.;a[5]=s.r2/255.;
  unsigned b=0;for(int k=0;k<18;k++)if(map[k]&&(s.buttons&map[k]))b|=1u<<k;
  // There is no Share button for titles: the left half of the touch pad stands in for it
  if((b>>17&1)&&s.touch[0]>0&&(*(uint16_t*)(s.touch+8)&0xfff)<640)b=(b&~(1u<<17))|1u<<8;
  padTell(c,i,true,b,a);}
}
#endif
