// Run the County native • dev-87 world coordinates, metres.
#define GL_GLEXT_PROTOTYPES 1
#include <GL/glcorearb.h>
#include <EGL/egl.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <time.h>
#include <fcntl.h>
#include <unistd.h>
#include <string.h>
#include "quickjs.h"

static void check(bool ok,const char *why){
 if(!ok){fprintf(stderr,"RTC failed: %s\n",why);exit(1);}
}
struct Point {float x,z;};
struct Vertex {float x,y,z; uint8_t color[4];};
struct Mesh {void *resource;};
static int fd;
static void take(void *data,size_t n){
 char *p=(char*)data;
 while(n){ssize_t r=read(fd,p,n);check(r>0,"map truncated");p+=r;n-=r;}
}
extern "C" {
void* rtc_start(const void* (*get)(const char*));
void* rtc_add(void*,const void*,unsigned,const void*,unsigned,unsigned,bool);
void rtc_flush(void*);
void rtc_free(void*);
unsigned rtc_render(void*,const void*,size_t,const void*,const void*,const void*,unsigned,bool);
}
static const void *loader(const char *s){return (const void*)eglGetProcAddress(s);}
static void *gpu,*font,*home;
static GLuint fbo;
static Mesh upload(Vertex *v,int n,const unsigned char*map=nullptr){
 static const unsigned char white=255;
 return {rtc_add(gpu,v,n,map?map:&white,map?512:1,map?512:1,false)};
}
static float distance(Point a,Point b){return hypotf(a.x-b.x,a.z-b.z);}
static Point offset(Point p,float angle,float d){return {p.x+sinf(angle)*d,p.z-cosf(angle)*d};}
#include <initializer_list>
#include "world.hpp"
#include "rig.hpp"
#include "media.hpp"
#include "play.hpp"
struct Command{void *resource;float data[16];};
static_assert(sizeof(Command)==72);
static Command commands[512];static size_t ncalls;
static float eye[4],actors[4],dark,tilt;
static void draw(Mesh m,int type,Point p={},float y=0,float a=0,float stride=0){
 if(!m.resource)return;
 check(ncalls<512,"draw count");
 commands[ncalls++]={m.resource,{eye[0],eye[1],eye[2],eye[3],p.x,y,p.z,a,actors[0],actors[1],actors[2],actors[3],float(type),stride,dark,tilt}};
}
static void damage11(const float *d){
 auto pack=[](float a,float b){return roundf(a*1023)*1024+roundf(b*1023);};
 commands[ncalls-1].data[8]=pack(d[0],d[1]);
 commands[ncalls-1].data[9]=pack(d[2],d[3]);
}
#include "infected.hpp"
#include "atlas.hpp"
#include "hud.hpp"
static void frame(Game&g){
 ncalls=0;
 auto &gun=g.gun;
 bool sight=g.sight();
 float zoom=sight?gun.aim*(1.f/tanf(gun.spec().fov*.008726646f)/1.76f-1):0;
 bool night=g.mode==3?sw.hour>=20||sw.hour<6:g.night;
 dark=(night?-1.f:1.f)*(1+zoom);
 tilt=g.pitch-gun.kick;
 if(g.camera!=2&&!sight)tilt+=g.driving?g.chaseTilt:.18f;
 float focusY=g.driving?(g.camera==2?g.carY+1.25f:g.chaseY):ground(g.player)+g.eyeHeight();
 Point cam=g.player;float d=g.camera==2||sight?0:(g.driving?g.chaseDist:4.8f)+(g.camera==1?4:0);
 for(float i=.25f;i<d;i+=.25f){
  Point t=offset(g.player,g.yaw,-i*cosf(tilt));if(!clearAt(t,0)||ground(t)>focusY+i*sinf(tilt)-.2f)break;cam=t;
 }
 actors[0]=g.vehicle.x;actors[1]=g.vehicle.z;actors[2]=g.player.x;actors[3]=g.player.z;
 eye[0]=cam.x;eye[1]=focusY+distance(cam,g.player)*tanf(tilt);eye[2]=cam.z;eye[3]=g.yaw;
 draw(marker,16,{},0,0,g.phase);
 if(sight){
  float drop=gun.loading>0?sinf(3.141593f*gun.loading/gun.spec().reload):0;
  draw(weapons[gun.index],15,{.14f*(1-gun.aim),.51f-gun.kick},-.125f+.080f*gun.aim-.32f*drop,0,gun.kick);
 }
 for(auto &t:tiles)if(t.key.off){
  Point o={float(t.key.x*256),float(t.key.z*256)};
  draw(t.mesh,0,o);draw(t.extra,12,o);
 }
 for(int i=0;i<(g.mode==1?rc.rivals:0);i++){
  Rival&r=rc.car[i];if(distance(r.p,g.player)>420||!lookup(cell(r.p.x),cell(r.p.z)))continue;
  float a=roundf(fmaxf(-1,fminf(1,r.nose))*1024+1024)*2048+roundf(fmaxf(-.99f,fminf(.99f,r.bank))*1024+1024);
  draw(cars[r.type],8,r.p,r.y+.035f,r.angle,a);damage11(r.dents);
 }
 if(g.mode!=3&&(!g.driving||g.camera!=2)){
  float angles=roundf(fmaxf(-1,fminf(1,g.nose))*1024+1024)*2048+roundf(fmaxf(-.99f,fminf(.99f,g.bank))*1024+1024);
  draw(cars[g.model],8,g.vehicle,g.carY+.035f,g.heading,angles);damage11(g.dents);
 }
 if(!g.driving&&!sight&&g.camera!=2&&!g.title&&!g.mapOpen){rig.upload();draw(cal,14,g.player,ground(g.player)+.025f,g.yaw+rig.turn+3.14159f);}
 for(int i=0;i<nc;i++){auto&a=traffic[i];draw(cars[a.type],8,a.p,ground(a.p,a.y)+.05f,a.angle,2098176.f);damage11(wreck[i].dents);}
 for(int i=0;i<np;i++){auto&a=people[i];draw(citizens[a.type],7,a.p,ground(a.p,a.y)+.05f,a.angle+3.14159f,a.spin>0?sinf(g.phase*(a.spin>2?11:6)+i):0);}
 if(g.mode>=2&&!g.menu)infected.render(g);
 if(g.mode==3){
  for(int i=0;i<sw.items;i++){
   auto &d=sw.loot[i];draw(marker,d.kind?10:9,d.p,ground(d.p)+.35f,g.phase*2);
  }
  if(g.fuse>0)draw(marker,9,g.grenade,ground(g.grenade)+.25f,g.phase*6);
 }
 if(g.mode==2){
  if(jet.visible)draw(plane,11,jet.p,jet.y,-jet.angle,jet.pitch);
 }
 if(g.mode==1&&!g.done){
  Point q=rc.target;float a=bearing(g.player,q)+1.5708f;
  if(lookup(cell(q.x),cell(q.z)))for(float side:{-4.5f,0.f,4.5f})draw(marker,side==0?9:10,offset(q,a,side),ground(q)+1,g.phase*2);
 }
 hud(g);
 GLuint image=rtc_render(gpu,commands,ncalls,font,g.title?home:g.mapOpen?chart:nullptr,batch,used,night);
 check(image!=0,"wgpu texture");
 glBindFramebuffer(GL_READ_FRAMEBUFFER,fbo);
 glFramebufferTexture2D(GL_READ_FRAMEBUFFER,GL_COLOR_ATTACHMENT0,GL_TEXTURE_2D,image,0);
 check(glCheckFramebufferStatus(GL_READ_FRAMEBUFFER)==GL_FRAMEBUFFER_COMPLETE,"wgpu display");
 glBindFramebuffer(GL_DRAW_FRAMEBUFFER,0);glDisable(GL_SCISSOR_TEST);
 glBlitFramebuffer(0,0,1920,1080,0,1080,1920,0,GL_COLOR_BUFFER_BIT,GL_NEAREST);
 glBindFramebuffer(GL_FRAMEBUFFER,0);
 check(glGetError()==GL_NO_ERROR,"present");
}
#ifndef HOST
struct alignas(8) Pad {uint32_t buttons;uint8_t lx,ly,rx,ry,l2,r2,pad[66];int connected;char reserved[40];};
static_assert(sizeof(Pad)==120);
extern "C" {
 int sceUserServiceInitialize(void*);int sceUserServiceGetInitialUser(int*);
 int scePadClose(int);int scePadInit();int scePadOpen(int,int,int,const void*);int scePadReadState(int,Pad*);
}
static float axis(int v){return abs(v-128)<20?0:(v-128)/128.f;}
static double now(){timespec t{};clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec*1e-9;}
#endif

static void asset(const char*name){
 char path[160];
#ifdef HOST
 snprintf(path,sizeof path,"%s",name);
#else
 snprintf(path,sizeof path,"/app0/assets/%s",name);
#endif
 fd=open(path,O_RDONLY);check(fd>=0,name);
}
#include "audio.hpp"
static EGLDisplay d;static EGLSurface surf;
static void boot(Game&g){
#ifdef HOST
 const int surface=EGL_PBUFFER_BIT;
#else
 const int surface=EGL_WINDOW_BIT;
#endif
 d=eglGetDisplay(EGL_DEFAULT_DISPLAY);
 EGLConfig cfg=nullptr;EGLint num=0;
 EGLint attrs[]={EGL_SURFACE_TYPE,surface,EGL_RENDERABLE_TYPE,EGL_OPENGL_BIT,EGL_RED_SIZE,8,EGL_GREEN_SIZE,8,EGL_BLUE_SIZE,8,EGL_NONE};
 EGLint ctx[]={EGL_CONTEXT_MAJOR_VERSION,4,EGL_CONTEXT_MINOR_VERSION,3,EGL_CONTEXT_OPENGL_PROFILE_MASK,EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT,EGL_NONE};
 check(eglInitialize(d,nullptr,nullptr)&&eglBindAPI(EGL_OPENGL_API)&&eglChooseConfig(d,attrs,&cfg,1,&num)&&num,"EGL");
#ifdef HOST
 EGLint size[]={EGL_WIDTH,1920,EGL_HEIGHT,1080,EGL_NONE};
 surf=eglCreatePbufferSurface(d,cfg,size);
#else
 surf=eglCreateWindowSurface(d,cfg,(EGLNativeWindowType)0,nullptr);
#endif
 auto context=eglCreateContext(d,cfg,EGL_NO_CONTEXT,ctx);
 check(eglMakeCurrent(d,surf,surf,context),"context");
 glGenFramebuffers(1,&fbo);
 gpu=rtc_start(loader);check(gpu,"WebGPU unavailable");
 puts("native wgpu ready");
 asset("media.bin");media.init();close(fd);
 audioInit();
 asset("font.bin");uiInit();close(fd);
 asset("roads.bin");atlasInit();close(fd);
 asset("home.bin");auto rgba=new unsigned char[1536*864*4];take(rgba,1536*864*4);close(fd);
 home=rtc_add(gpu,nullptr,0,rgba,1536,864,true);delete[]rgba;
 asset("detail.bin");detailFD=fd;take(&detailCount,4);check(detailCount==6035,"detail index");take(details,detailCount*sizeof(Index));
 asset("models.bin");cal=load();for(auto&m:cars)m=load();for(auto&m:citizens)m=load();for(auto&m:zed)m=load();plane=load();initJS();close(fd);
 asset("guns.bin");for(auto &m:weapons)m=load();close(fd);
 asset("infected.bin");infected.loadData();close(fd);
 asset("rig.bin");rig.init();close(fd);
 asset("races.bin");raceInit();close(fd);
 asset("decks.bin");deckInit();close(fd);
 asset("county.bin");countyFD=fd;unsigned magic;take(&magic,4);check(magic==0x33435452,"RTC3");
 take(&numRaces,4);check(numRaces==22,"races");
 for(int i=0;i<numRaces;i++){auto&r=races[i];take(&r,64);check(r.n>2&&r.n<=5000,"race length");take(r.line,8*r.n);}
 take(&numZones,4);check(numZones==206,"places");take(zones,numZones*sizeof(District));
 take(&numTiles,4);check(numTiles==6035,"tiles");take(indexMap,numTiles*sizeof(Index));qsort(indexMap,numTiles,sizeof(Index),order12);loaderStart();
 puts(saveRead()?"Progress loaded":"New progress");
 Vertex v[]={{-1,2,0,{}},{1,2,0,{}},{0,0,0,{}},{0,2,-1,{}},{0,2,1,{}},{0,0,0,{}}};
 marker=upload(v,6);
 g.model=save.model>=0&&save.model<10?save.model:0;g.camera=save.camera%3;media.volume=save.volume<0||save.volume>10?7:save.volume;media.muted=save.muted!=0;g.start();puts("County loaded");
}
int main(){
#ifdef HOST
 unlink(savePath);
#endif
 static Game g;boot(g);
#ifdef HOST
 auto capture=[&](const char*file){
  frame(g);auto*b=new unsigned char[1920*1080*3];glReadPixels(0,0,1920,1080,GL_RGB,GL_UNSIGNED_BYTE,b);
  FILE *f=fopen(file,"wb");check(f,"screenshot");fprintf(f,"P6\n1920 1080\n255\n");
  for(int y=1079;y>=0;y--)fwrite(b+y*5760,1,5760,f);fclose(f);delete[] b;
 };
 auto push=[&](unsigned b){g.tick(.016f,0,0,0,0,0);g.tick(.016f,0,0,0,0,b);};
 capture("title4.ppm");push(64);push(64);push(0x4000);check(g.help,"controls");capture("help4.ppm");push(0x2000);push(64);push(0x4000);check(!g.title,"start");push(0);capture("standing6.ppm");
 push(16);check(g.phone,"open phone");push(0x4000);
 int16_t buffer[1024];
 for(int k=0;k<6;k++){
  if(k){push(64);push(0x4000);}
  check(media.station==k,"station selection");
  int peak=0;
  for(int b=0;b<155;b++){
   mix(buffer);for(int i=0;i<512;i++)peak=abs(int(media.sample(i)))>peak?abs(int(media.last)):peak;
  }
  check(peak>100&&media.elapsed[k]>0,"decoded music");
  if(k==1)capture("phone9.ppm");
 }
 push(32);mix(buffer);check(media.playing[5]==1,"skip");
 push(128);mix(buffer);check(media.playing[5]==0,"previous");
 push(0x200);push(0x4000);check(g.mapOpen&&!g.phone,"phone map");push(0x2000);
 push(16);push(0x200);push(128);push(0x4000);check(media.volume==6&&media.muted,"sound settings");
 push(0x4000);push(0x200);push(0x8000);push(0x2000);check(!g.phone&&media.station<0,"radio off");
 for(int i=0;i<9;i++){media.speak=i;mix(buffer);check(media.voice==media.voices[i][0]&&media.speech.nibble==256,"speech");}
 puts("Passed phone, six playlists, decoded audio, station controls, map, mute and nine voice groups");
 push(2);for(int i=0;i<20;i++)push(0);check(g.crouch&&rig.pose==3,"crouch");capture("crouch6.ppm");
 push(2);push(0x8000);for(int i=0;i<23;i++)g.tick(.016f,0,0,0,0,0);
 check(rig.pose==6,"kick");capture("kick6.ppm");
 for(int i=0;i<60;i++)g.tick(.016f,0,0,0,0,0);
 push(0x2000);check(rig.pose==5,"punch");
 g.start();for(int i=0;i<20;i++)g.tick(.016f,1,0,0,0,0);
 check(rig.pose==1,"walk");capture("walk6.ppm");
 g.start();for(int i=0;i<15;i++)g.tick(.016f,1,0,0,0,0x4000);
 check(rig.pose==2,"sprint");capture("sprint6.ppm");
 g.start();push(0x1000);check(g.driving,"enter");
 for(int i=0;i<120;i++)g.tick(.016f,0,0,0,1,0);
 check(distance(g.player,{-7276.63f,-2393.72f})>10,"drive");capture("drive11.ppm");push(0x100000);check(g.mapOpen,"map");push(64);push(0x200);capture("map4.ppm");push(0x4000);check(!g.mapOpen&&g.waypoint>=0,"pin");capture("pin4.ppm");push(0x100000);push(0x8000);check(g.waypoint==-1,"clear pin");
 push(8);push(32);capture("menu.ppm");push(0x4000);check(g.driving&&g.mode==1,"trial");capture("race.ppm");
 for(int k=0;k<numRaces;k++){
  g.race=k;g.start();auto&r=races[k];check(rc.rivals==5&&rc.place==6&&rc.state==0,"race grid");
  for(int i=0;i<r.n;i++){g.player=r.line[i];stream(g.player);check(clearAt(g.player,1),"blocked route");}
 }
 g.mode=0;
 for(int i=0;i<numZones;i++){
  g.zone=i;g.start();check(clearAt(g.player,0),"district spawn");
 }
 g.zone=0;
 g.mode=2;g.start();g.spawn=100;g.enemies[0]={offset(g.player,g.yaw,1.2f),0,68};
 push(0x2000);for(int i=0;i<55;i++)g.tick(.016f,0,0,0,0,0);
 check(g.enemies[0].hp==34&&g.kills==0,"punch lands once");
 push(0x8000);for(int i=0;i<28;i++)g.tick(.016f,0,0,0,0,0);
 check(g.enemies[0].hp==0&&g.kills==1,"kick defeats infected");
 g.enemies[0]={offset(g.player,g.yaw+3.14159f,1.05f),0,68};g.hp=.01f;push(0);
 check(g.done,"outbreak death");for(int i=0;i<200;i++)g.tick(.016f,0,0,0,0,0);
 check(rig.pose==7&&rig.time==rig.clips[7].frames-1,"death holds final frame");
 push(0x4000);check(!g.done&&g.hp==100&&!g.attack&&!g.crouch,"clean restart");
 puts("Passed melee timing, death and restart");
 g.start();g.spawn=100;
 auto &gun=g.gun;
 auto hold=[&](unsigned b,int count){for(int i=0;i<count;i++)g.tick(.016f,0,0,0,0,b);};
 g.enemies[0]={offset(g.player,g.yaw,2.f),0,68};
 hold(0x400,10);check(g.sight()&&gun.aim>.9f,"aim");
 capture("aim7.ppm");hold(0xc00,20);
 check(gun.mag[0]==14&&g.kills==1,"semi-auto single headshot");
 push(64);check(gun.loading>0,"manual reload");
 hold(0,90);check(gun.mag[0]==15&&gun.reserve[0]==44,"reserve transfer");
 push(32);push(32);hold(0,16);check(gun.index==2,"switch");
 hold(0x800,32);check(gun.mag[2]==24,"automatic cadence");
 push(64);push(128);check(gun.index==1&&!gun.loading&&gun.mag[2]==24,"cancel reload");
 hold(0,20);g.camera=2;capture("pump7.ppm");
 for(int i=0;i<weaponCount;i++){
  check(gun.index==(i+1)%weaponCount,"cycle weapon");push(32);
 }
 gun.mag[1]=0;gun.reserve[1]=1;hold(0,186);
 check(gun.mag[1]==1&&gun.reserve[1]==0,"last shell");
 gun.mag[1]=0;hold(0x800,30);check(!gun.loading&&!gun.mag[1],"no free ammo");
 g.tick(.05f,0,0,0,0,0,-1);check(g.pitch<-.1f,"look up");
 auto obstacle=offset(g.player,g.yaw,1.0f);
 auto tile=lookup(cell(obstacle.x),cell(obstacle.z));check(tile,"test tile");
 auto &wall=tile->map[int((obstacle.z-cell(obstacle.z)*256)*2)*512+int((obstacle.x-cell(obstacle.x)*256)*2)];
 auto before=wall;wall=255;
 auto end=offset(g.player,g.yaw,2.f);float height=ground(g.player)+1.5f;
 check(!lineOfSight(g.player,height,end,height),"blocked shot");wall=before;
 check(lineOfSight(g.player,height,end,height),"open shot");
 g.camera=0;g.start();check(!gun.loading&&gun.mag[0]==15&&!g.pitch,"reset combat");
 float stopped=g.clock;
 g.tick(.016f,1,0,1,0,0x100);
 check(g.gun.wheel&&g.gun.selected==2&&g.clock==stopped,"wheel pause and point");
 capture("wheel7.ppm");check(used<29995,"wheel capacity");
 hold(0,1);check(!gun.wheel&&gun.index==2,"wheel equip");
 hold(0x100,1);hold(0x120,1);hold(0x2100,1);
 check(!gun.wheel&&gun.index==2,"wheel cancel");
 g.start();
 puts("Passed aim, firing, reload, weapon switching, wheel, cover and reset");
 bool seen=false;
 for(int i=0;i<3100;i++){
  g.hp=100;g.tick(.05f,0,0,0,0,i%4==0?0x800:0);
  if(jet.visible&&!seen&&jet.y<ground(g.player)+35){seen=true;capture("flight.ppm");}
 }
 check(seen,"plane incident");capture("outbreak.ppm");
 push(8);g.row=0;push(32);push(0x4000);
 check(g.mode==3&&sw.wave==1&&sw.goal==15&&sw.armour==50&&g.gun.available==1,"swarm start");
 hold(0,340);check(sw.count>0,"original spawn");capture("swarm8.ppm");
 check(infected.used>0,"animated swarm");
 for(int i=0;i<36;i++)if(g.enemies[i].hp){
  g.yaw=bearing(g.player,g.enemies[i].p);g.camera=2;capture("infected8.ppm");g.camera=0;break;
 }
 int initial=sw.count;strike8(0,g.yaw,500,true,false);hold(0,1);
 check(sw.heads==1&&sw.score>=150&&sw.down==1,"swarm score");
 for(int wave=1;wave<=3;wave++){
  for(int i=0;i<1800&&sw.gap<=0;i++){
   if(sw.count)strike8(0,g.yaw,5000,false,false);
   g.tick(.05f,0,0,0,0,0);
  }
  check(sw.gap>0&&sw.bosses==wave/3,"boss and completion");
  for(int i=0;i<150&&sw.wave==wave;i++)g.tick(.05f,0,0,0,0,0);
  check(sw.wave==wave+1&&gun.available==wave+1,"wave transition");
  if(sw.items&&!sw.loot[0].kind){
   g.player=sw.loot[0].p;stream(g.player);hold(0,1);check(gun.index==wave,"supply crate");
  }
 }
 g.start();check(sw.wave==1&&sw.score==0&&gun.index==0&&sw.count==0,"fresh swarm");
 printf("Passed original Swarm35 with %d initial infected, scoring, waves, boss and reset\n",initial);
 g.mode=0;g.night=true;
 for(int k:{59,77,110,95,5,8,0}){g.zone=k;g.start();push(0);frame(g);}
 capture("night.ppm");puts("Passed world, gameplay, QuickJS and renderer");
#else
 sceUserServiceInitialize(nullptr);scePadInit();int pad=-1,user;
 double prev=now();
 for(unsigned i=0;;i++){
  if(pad<0&&i%60==0&&sceUserServiceGetInitialUser(&user)==0)pad=scePadOpen(user,0,0,nullptr);
  Pad s{};double t=now();float dt=fminf(.05f,t-prev);prev=t;
  if(pad>=0&&scePadReadState(pad,&s)>=0&&s.connected&&!(s.buttons&0x80000000u))
   g.tick(dt,-axis(s.ly),axis(s.lx),axis(s.rx),(s.r2-s.l2)/255.f,s.buttons,axis(s.ry));
  else {g.resetCar=true;g.speed=engineRate=0;if(pad>=0&&i%120==119){scePadClose(pad);pad=-1;}}
  static bool hit=false;if(jet.hit&&!hit)blast++;hit=jet.hit;if(sw.explosions){blast++;sw.explosions=0;}publishSound();rpm=int(engineRate*1000);
  frame(g);
  
  check(eglSwapBuffers(d,surf),"present");
  if(i==0)printf("RTC first frame pad %d\n",pad);
 }
#endif
}
