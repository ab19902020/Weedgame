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
struct Mesh {GLuint vao; int n;GLuint buffer;};
static int fd;
static void take(void *data,size_t n){
 char *p=(char*)data;
 while(n){ssize_t r=read(fd,p,n);check(r>0,"map truncated");p+=r;n-=r;}
}
static Mesh upload(Vertex *v,int n){
 Mesh m={0,n,0};if(!n)return m;
 GLuint b;glGenVertexArrays(1,&m.vao);glBindVertexArray(m.vao);
 glGenBuffers(1,&b);glBindBuffer(GL_ARRAY_BUFFER,b);
 glBufferData(GL_ARRAY_BUFFER,n*sizeof(Vertex),v,GL_STATIC_DRAW);
 glVertexAttribPointer(0,3,GL_FLOAT,GL_FALSE,sizeof(Vertex),nullptr);
 glVertexAttribPointer(1,4,GL_UNSIGNED_BYTE,GL_TRUE,sizeof(Vertex),(void*)12);
 glEnableVertexAttribArray(0);glEnableVertexAttribArray(1);
 check(glGetError()==0,"mesh upload");m.buffer=b;return m;
}
static float distance(Point a,Point b){return hypotf(a.x-b.x,a.z-b.z);}
static Point offset(Point p,float angle,float d){return {p.x+sinf(angle)*d,p.z-cosf(angle)*d};}
#include <initializer_list>
#include "world.hpp"
#include "play.hpp"
static GLuint shader(GLenum type,const char* src){
 GLuint s=glCreateShader(type);glShaderSource(s,1,&src,nullptr);glCompileShader(s);
 int ok;glGetShaderiv(s,GL_COMPILE_STATUS,&ok);
 if(!ok){char log[1024];glGetShaderInfoLog(s,sizeof log,nullptr,log);check(false,log);}return s;
}
static int eye,model,kind,walk,actors;
static GLuint scene;static int dark;
static void program(){
 GLuint p=scene=glCreateProgram();
 glAttachShader(p,shader(GL_VERTEX_SHADER,R"(#version 330 core
layout(location=0)in vec3 pos;layout(location=1)in vec4 color;
uniform vec4 eye,model;uniform float walk;uniform int kind;
out vec3 world,rgb;out float dist;
void main(){
 vec3 v=pos;
 if(kind==7&&abs(v.x)>.31){float arm=abs(v.x)-.31;v.x-=sign(v.x)*arm*.75;v.y-=arm*.8;}
 if(kind==7&&v.y<.88)v.z+=sign(v.x)*(.88-v.y)*walk*.34;
 float a=model.w; if(kind==11){v.xy=mat2(cos(walk),sin(walk),-sin(walk),cos(walk))*v.xy;}
 v.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*v.xz;
 world=v+model.xyz;rgb=color.rgb;
 vec3 d=world-eye.xyz;float c=cos(eye.w),s=sin(eye.w);
 float x=d.x*c+d.z*s,z=d.x*s-d.z*c;
 float y=.976*d.y+.218*z;dist=.976*z-.218*d.y;
 gl_Position=vec4(x*.99,y*1.76,dist*1.0015-.48,dist);
})"));
 glAttachShader(p,shader(GL_FRAGMENT_SHADER,R"(#version 330 core
in vec3 world,rgb;in float dist;out vec4 frag;uniform int kind;uniform vec4 actors;uniform sampler2D atlas;uniform int dark;
void main(){
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 vec3 c=rgb;
 if(kind==0&&rgb.r>rgb.g*1.01&&abs(n.y)<.25){
   vec2 uv=fract(vec2((abs(n.x)>.7?world.z:world.x)/3.1,world.y/3.35));
   if(uv.x>.19&&uv.x<.79&&uv.y>.2&&uv.y<.75)
     c=abs(uv.x-.49)<.025?vec3(.72):mix(vec3(.12,.19,.24),vec3(.48,.6,.66),uv.y);
 }
 if(kind==0&&rgb.r<.001){
   int key=int(texture(atlas,fract(world.xz/256.)).r*255.+.5);
   c=key==12?vec3(.28,.30,.32):key==8?vec3(.21,.46,.58):key>=9?vec3(.57,.55,.52):
    key==3?vec3(.57,.55,.51):mix(vec3(.31,.43,.21),vec3(.54,.6,.36),float(key)/8.);
   if(key==12){
    vec2 uv=fract(world.xz/256.);
    if(texture(atlas,uv+vec2(.002,0)).r<.046||texture(atlas,uv+vec2(0,.002)).r<.046)c+=.09;
   }
   vec2 q=world.xz-actors.xy;
   float shadow=1.-smoothstep(.58,1.86,length(q));
   float feet=1.-smoothstep(.1,.55,length(world.xz-actors.zw));
   c*=1.-.55*max(feet,shadow);
   c+=.022*(fract(sin(dot(floor(world.xz*20.),vec2(51.2,8.6)))*3214.)-.5);
 }
 if(kind==0&&rgb.r>rgb.g*1.01&&abs(n.y)<.25){
   float line=fract(world.y/3.35);
   c*=.83+.17*smoothstep(0.,.11,line);
 }
 c*=.72+.37*max(0.,dot(n,normalize(vec3(.45,.85,-.32))));
 if(kind==9)c=vec3(1.,.68,.08);
 if(kind==10)c=vec3(.1,1.,.35);
 if(dark==1&&kind!=9&&kind!=10){
    float l=length(world.xz-actors.zw);
    if(kind==0&&rgb.r>rgb.g&&abs(n.y)<.25&&c.b>c.r)c=vec3(.97,.7,.38);
    else c*=vec3(.19,.24,.37)+.64*(1.-smoothstep(4.,22.,l));
 }
 frag=vec4(mix(c,dark==1?vec3(.045,.068,.125):vec3(.71,.81,.89),smoothstep(50.,290.,dist)),1.);
})"));
 glLinkProgram(p);int ok;glGetProgramiv(p,GL_LINK_STATUS,&ok);check(ok,"shader link");glUseProgram(p);
 dark=glGetUniformLocation(p,"dark");actors=glGetUniformLocation(p,"actors");
 eye=glGetUniformLocation(p,"eye");model=glGetUniformLocation(p,"model");
 kind=glGetUniformLocation(p,"kind");walk=glGetUniformLocation(p,"walk");
}
static void draw(Mesh m,int type,Point p={},float y=0,float a=0,float stride=0){
 if(!m.n)return;
 glUniform1i(kind,type);glUniform1f(walk,stride);glUniform4f(model,p.x,y,p.z,a);
 glBindVertexArray(m.vao);glDrawArrays(GL_TRIANGLES,0,m.n);
}
#include "hud.hpp"
static void frame(Game&g){
 glUseProgram(scene);glEnable(GL_DEPTH_TEST);
 if(g.night)glClearColor(.045,.068,.125,1);else glClearColor(.63,.77,.89,1);
 glClear(GL_COLOR_BUFFER_BIT|GL_DEPTH_BUFFER_BIT);glUniform1i(dark,g.night);
 Point cam=g.player;float d=g.camera==2?0:(g.driving?7:4.8f)+(g.camera==1?4:0);
 for(float i=.25f;i<d;i+=.25f){
  Point t=offset(g.player,g.yaw,-i);if(!clearAt(t,0))break;cam=t;
 }
 glUniform4f(actors,g.vehicle.x,g.vehicle.z,g.player.x,g.player.z);
 glUniform4f(eye,cam.x,ground(g.player)+(g.camera==2?1.65f:(g.driving?2.9f:2.05f)+g.camera*1.5f),cam.z,g.yaw);
 for(auto &t:tiles)if(t.key.off){
  Point o={float(t.key.x*256),float(t.key.z*256)};
  glBindTexture(GL_TEXTURE_2D,t.tex);draw(t.mesh,0,o);
 }
 if(!g.driving||g.camera!=2)draw(cars[g.model],8,g.vehicle,ground(g.vehicle)+.035f,g.heading);
 if(!g.driving&&g.camera!=2)draw(cal,7,g.player,ground(g.player)+.035f,g.yaw+3.14159f,sinf(g.step));
 for(int i=0;i<nc;i++){auto&a=traffic[i];draw(cars[a.type],8,a.p,ground(a.p)+.05f,a.angle);}
 for(int i=0;i<np;i++){auto&a=people[i];draw(citizens[a.type],7,a.p,ground(a.p)+.05f,a.angle+3.14159f,sinf(g.phase*6+i));}
 if(g.mode==2){
  for(int i=0;i<36;i++){auto&e=g.enemies[i];if(e.hp>0)draw(zed[i%3],7,e.p,ground(e.p)+.05f,e.angle+3.14159f,sinf(g.phase*7+i));}
  if(jet.visible)draw(plane,11,jet.p,jet.y,-jet.angle,jet.pitch);
 }
 if(g.mode==1&&!g.done){
  auto &r=races[g.race];
  for(int i=g.next;i<r.n&&i<g.next+24;i+=5)draw(marker,i==g.next?9:10,r.line[i],ground(r.line[i])+1,g.phase*2);
 }
 hud(g);check(glGetError()==0,"render");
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
int main(){
#ifdef HOST
 const int surface=EGL_PBUFFER_BIT;
#else
 const int surface=EGL_WINDOW_BIT;
#endif
 EGLDisplay d=eglGetDisplay(EGL_DEFAULT_DISPLAY);
 EGLConfig cfg=nullptr;EGLint num=0;
 EGLint attrs[]={EGL_SURFACE_TYPE,surface,EGL_RENDERABLE_TYPE,EGL_OPENGL_BIT,EGL_RED_SIZE,8,EGL_GREEN_SIZE,8,EGL_BLUE_SIZE,8,EGL_NONE};
 EGLint ctx[]={EGL_CONTEXT_MAJOR_VERSION,3,EGL_CONTEXT_MINOR_VERSION,3,EGL_CONTEXT_OPENGL_PROFILE_MASK,EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT,EGL_NONE};
 check(eglInitialize(d,nullptr,nullptr)&&eglBindAPI(EGL_OPENGL_API)&&eglChooseConfig(d,attrs,&cfg,1,&num)&&num,"EGL");
#ifdef HOST
 EGLint size[]={EGL_WIDTH,1920,EGL_HEIGHT,1080,EGL_NONE};
 auto surf=eglCreatePbufferSurface(d,cfg,size);
#else
 auto surf=eglCreateWindowSurface(d,cfg,(EGLNativeWindowType)0,nullptr);
#endif
 auto context=eglCreateContext(d,cfg,EGL_NO_CONTEXT,ctx);
 check(eglMakeCurrent(d,surf,surf,context),"context");
 GLuint fbo,rb[2];glGenFramebuffers(1,&fbo);glBindFramebuffer(GL_FRAMEBUFFER,fbo);glGenRenderbuffers(2,rb);
 for(int i=0;i<2;i++){
  glBindRenderbuffer(GL_RENDERBUFFER,rb[i]);
  glRenderbufferStorage(GL_RENDERBUFFER,i?GL_DEPTH_COMPONENT24:GL_RGBA8,1920,1080);
  glFramebufferRenderbuffer(GL_FRAMEBUFFER,i?GL_DEPTH_ATTACHMENT:GL_COLOR_ATTACHMENT0,GL_RENDERBUFFER,rb[i]);
 }
 check(glCheckFramebufferStatus(GL_FRAMEBUFFER)==GL_FRAMEBUFFER_COMPLETE,"depth buffer");
 glViewport(0,0,1920,1080);glEnable(GL_DEPTH_TEST);program();

 audioInit();
 asset("font.bin");uiInit();close(fd);
 asset("models.bin");cal=load();for(auto&m:cars)m=load();for(auto&m:citizens)m=load();for(auto&m:zed)m=load();plane=load();initJS();close(fd);
 asset("county.bin");unsigned magic;take(&magic,4);check(magic==0x33435452,"RTC3");
 take(&numRaces,4);check(numRaces==22,"races");
 for(int i=0;i<numRaces;i++){auto&r=races[i];take(&r,64);check(r.n>2&&r.n<=5000,"race length");take(r.line,8*r.n);}
 take(&numZones,4);check(numZones==206,"places");take(zones,numZones*sizeof(District));
 take(&numTiles,4);check(numTiles==6035,"tiles");take(indexMap,numTiles*sizeof(Index));
 Vertex v[]={{-1,2,0,{}},{1,2,0,{}},{0,0,0,{}},{0,2,-1,{}},{0,2,1,{}},{0,0,0,{}}};
 marker=upload(v,6);

 static Game g;g.start();puts("County loaded");
#ifdef HOST
 auto capture=[&](const char*file){
  frame(g);auto*b=new unsigned char[1920*1080*3];glReadPixels(0,0,1920,1080,GL_RGB,GL_UNSIGNED_BYTE,b);
  FILE *f=fopen(file,"wb");check(f,"screenshot");fprintf(f,"P6\n1920 1080\n255\n");
  for(int y=1079;y>=0;y--)fwrite(b+y*5760,1,5760,f);fclose(f);delete[] b;
 };
 auto push=[&](unsigned b){g.tick(.016f,0,0,0,0,0);g.tick(.016f,0,0,0,0,b);};
 push(0);capture("walk2.ppm");push(0x1000);check(g.driving,"enter");
 for(int i=0;i<120;i++)g.tick(.016f,0,0,0,1,0);
 check(distance(g.player,{-7276.63f,-2393.72f})>10,"drive");capture("drive2.ppm");
 push(8);push(32);capture("menu.ppm");push(0x4000);check(g.driving&&g.mode==1,"trial");capture("race.ppm");
 for(int k=0;k<numRaces;k++){
  g.race=k;g.start();auto&r=races[k];
  for(int lap=0;lap<r.laps;lap++)for(int i=0;i<r.n;i++){
   g.player=g.vehicle=r.line[i];stream(g.player);
   check(clearAt(g.player,1),"blocked route");push(0);
  }
  check(g.done,"finish");
 }
 g.mode=0;
 for(int i=0;i<numZones;i++){
  g.zone=i;g.start();check(clearAt(g.player,0),"district spawn");
 }
 g.zone=0;
 g.mode=2;g.start();bool seen=false;
 for(int i=0;i<3100;i++){
  g.hp=100;g.tick(.05f,0,0,0,0,i%4==0?0x800:0);
  if(jet.visible&&!seen&&jet.y<ground(g.player)+35){seen=true;capture("flight.ppm");}
 }
 check(seen,"plane incident");capture("outbreak.ppm");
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
   g.tick(dt,-axis(s.ly),axis(s.lx),axis(s.rx),(s.r2-s.l2)/255.f,s.buttons);
  else {g.speed=engineRate=0;if(pad>=0&&i%120==119){scePadClose(pad);pad=-1;}}
  static bool hit=false;if(jet.hit&&!hit)blast++;hit=jet.hit;shots=shotSerial;rpm=int(engineRate*1000);
  glBindFramebuffer(GL_FRAMEBUFFER,fbo);frame(g);glBindFramebuffer(GL_DRAW_FRAMEBUFFER,0);
  glBlitFramebuffer(0,0,1920,1080,0,0,1920,1080,GL_COLOR_BUFFER_BIT,GL_NEAREST);
  check(eglSwapBuffers(d,surf),"present");
  if(i==0)printf("RTC first frame pad %d\n",pad);
 }
#endif
}
