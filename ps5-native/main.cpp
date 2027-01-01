// Reading test. Coordinates in metres relative to tile -29_-10.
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

static void check(bool ok,const char *why){
 if(!ok){fprintf(stderr,"RTC failed: %s\n",why);exit(1);}
}
struct Point {float x,z;};
struct Vertex {float x,y,z; uint8_t color[4];};
struct Mesh {GLuint vao; int n;};
static Point route[32];
static uint32_t count;
static float heights[9][65*65];
static Mesh city[9][7],cal,car,marker;
static unsigned char walls[1536][1536];
static int fd;
static void take(void *data,size_t n){
 char *p=(char*)data;
 while(n){ssize_t r=read(fd,p,n);check(r>0,"map truncated");p+=r;n-=r;}
}
static float ground(Point p){
 float x=fminf(767.99f,fmaxf(0,p.x+256)),z=fminf(767.99f,fmaxf(0,p.z+256));
 int i=int(x/256),j=int(z/256);
 x=x*.25f-i*64; z=z*.25f-j*64;
 float *a=&heights[i+j*3][int(x)+65*int(z)];
 x-=int(x);z-=int(z);
 return (a[0]*(1-x)+a[1]*x)*(1-z)+(a[65]*(1-x)+a[66]*x)*z;
}
static void wall(Vertex a,Vertex b){
 float dx=b.x-a.x,dz=b.z-a.z;
 int n=1+int(hypotf(dx,dz)*4);
 for(int i=0;i<=n;i++){
   int x=int((256+a.x+dx*i/n)*2),z=int((256+a.z+dz*i/n)*2);
   if(x>=0&&z>=0&&x<1536&&z<1536)walls[z][x]=1;
 }
}
static bool clearAt(Point p,int r){
 int x=int((256+p.x)*2),z=int((256+p.z)*2);
 if(x<=r||x>=1535-r||z<=r||z>=1535-r)return false;
 for(int j=-r;j<=r;j++)for(int i=-r;i<=r;i++)if(walls[z+j][x+i])return false;
 return true;
}
static Mesh upload(Vertex *v,int n){
 Mesh m={0,n};if(!n)return m;
 GLuint b;glGenVertexArrays(1,&m.vao);glBindVertexArray(m.vao);
 glGenBuffers(1,&b);glBindBuffer(GL_ARRAY_BUFFER,b);
 glBufferData(GL_ARRAY_BUFFER,n*sizeof(Vertex),v,GL_STATIC_DRAW);
 glVertexAttribPointer(0,3,GL_FLOAT,GL_FALSE,sizeof(Vertex),nullptr);
 glVertexAttribPointer(1,4,GL_UNSIGNED_BYTE,GL_TRUE,sizeof(Vertex),(void*)12);
 glEnableVertexAttribArray(0);glEnableVertexAttribArray(1);
 check(glGetError()==0,"mesh upload");return m;
}
static Mesh load(bool building=false){
 uint32_t n;take(&n,4);check(n<1500000&&n%3==0,"mesh length");
 if(!n)return {};
 Vertex *v=(Vertex*)malloc(n*sizeof(Vertex));check(v,"vertex allocation");take(v,n*sizeof(Vertex));
 for(unsigned i=0;i<n;i++){
   check(fabsf(v[i].x)<2048&&fabsf(v[i].z)<2048&&fabsf(v[i].y)<1024,"vertex bounds");
 }
 if(building)for(unsigned i=0;i<n;i+=3){
   auto a=v[i],b=v[i+1],c=v[i+2];
   float low=fminf(a.y,fminf(b.y,c.y)),high=fmaxf(a.y,fmaxf(b.y,c.y));
   float base=ground({a.x,a.z});
   if(high-low>1&&low<base+2&&high>base+.4f){wall(a,b);wall(b,c);wall(c,a);}
 }
 Mesh m=upload(v,n);free(v);return m;
}
static float distance(Point a,Point b){return hypotf(a.x-b.x,a.z-b.z);}
static Point offset(Point p,float angle,float d){return {p.x+sinf(angle)*d,p.z-cosf(angle)*d};}
struct Game {
 Point player,vehicle,npc;float yaw,heading,speed,phase,step;bool driving,done;
 unsigned last;
 void reset(){
  *this={};player=route[0];yaw=heading=atan2f(route[1].x-player.x,player.z-route[1].z);
  vehicle=offset(player,yaw,3);npc=route[2];
 }
 void tick(float dt,float forward,float side,float look,float gas,unsigned buttons){
  unsigned press=buttons&~last;last=buttons;
  if(press&8){reset();last=buttons;return;}
  if(press&0x1000){
   if(driving){
    Point out=offset(vehicle,heading+1.5708f,1.6f);
    if(clearAt(out,1)){player=out;driving=false;speed=0;}
   }else if(distance(player,vehicle)<4.2f){driving=true;player=vehicle;yaw=heading;}
  }
  if(driving){
   speed+=(gas*9-speed*(gas==0?2.f:.4f))*dt;
   heading+=side*dt*1.75f*tanhf(speed*.35f);yaw=heading+look*1.4f;
   Point to=offset(vehicle,heading,speed*dt);
   if(clearAt(to,2)&&clearAt(offset(to,heading,1),2)&&clearAt(offset(to,heading,-1),2))vehicle=to;
   else speed=0;
   player=vehicle;
   if(distance(player,route[count-1])<4)done=true;
  }else{
   yaw+=look*dt*2.7f;
   float d=dt*((buttons&0x4000)?6:2.6f)/fmaxf(1,hypotf(forward,side));
   Point to=offset(offset(player,yaw,forward*d),yaw+1.5708f,side*d);
   if(clearAt(to,1)&&distance(to,vehicle)>1.35f){step+=distance(to,player)*4;player=to;}
  }
  phase+=dt;
  float t=(.5f+.5f*sinf(phase*.06f))*(count-1);
  unsigned i=fminf(count-2,floorf(t));t-=i;
  npc=offset({route[i].x*(1-t)+route[i+1].x*t,route[i].z*(1-t)+route[i+1].z*t},atan2f(route[1].x-route[0].x,route[0].z-route[1].z)-1.5708f,3.8f);
 }
};
static GLuint shader(GLenum type,const char* src){
 GLuint s=glCreateShader(type);glShaderSource(s,1,&src,nullptr);glCompileShader(s);
 int ok;glGetShaderiv(s,GL_COMPILE_STATUS,&ok);
 if(!ok){char log[1024];glGetShaderInfoLog(s,sizeof log,nullptr,log);check(false,log);}return s;
}
static int eye,model,kind,walk,actors;
static void program(){
 GLuint p=glCreateProgram();
 glAttachShader(p,shader(GL_VERTEX_SHADER,R"(#version 330 core
layout(location=0)in vec3 pos;layout(location=1)in vec4 color;
uniform vec4 eye,model;uniform float walk;uniform int kind;
out vec3 world,rgb;out float dist;
void main(){
 vec3 v=pos;
 if(kind==7&&v.y<.88)v.z+=sign(v.x)*(.88-v.y)*walk*.34;
 float a=model.w;
 v.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*v.xz;
 world=v+model.xyz;rgb=color.rgb;
 vec3 d=world-eye.xyz;float c=cos(eye.w),s=sin(eye.w);
 float x=d.x*c+d.z*s,z=d.x*s-d.z*c;
 float y=.976*d.y+.218*z;dist=.976*z-.218*d.y;
 gl_Position=vec4(x*.99,y*1.76,dist*1.0015-.48,dist);
})"));
 glAttachShader(p,shader(GL_FRAGMENT_SHADER,R"(#version 330 core
in vec3 world,rgb;in float dist;out vec4 frag;uniform int kind;uniform vec4 actors;
void main(){
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 vec3 c=rgb;
 if(kind==3&&abs(n.y)<.25){
   vec2 uv=fract(vec2((abs(n.x)>.7?world.z:world.x)/3.1,world.y/3.35));
   if(uv.x>.19&&uv.x<.79&&uv.y>.2&&uv.y<.75)
     c=abs(uv.x-.49)<.025?vec3(.72):mix(vec3(.12,.19,.24),vec3(.48,.6,.66),uv.y);
 }
 if(kind==0||kind==2){
   vec2 q=world.xz-actors.xy;
   float shadow=1.-smoothstep(.58,1.86,length(q));
   float feet=1.-smoothstep(.1,.55,length(world.xz-actors.zw));
   c*=1.-.55*max(feet,shadow);
   c+=.022*(fract(sin(dot(floor(world.xz*20.),vec2(51.2,8.6)))*3214.)-.5);
 }
 if(kind==3&&abs(n.y)<.25){
   float line=fract(world.y/3.35);
   c*=.83+.17*smoothstep(0.,.11,line);
 }
 c*=.72+.37*max(0.,dot(n,normalize(vec3(.45,.85,-.32))));
 if(kind==9)c=vec3(1.,.68,.08);
 if(kind==10)c=vec3(.1,1.,.35);
 frag=vec4(mix(c,vec3(.71,.81,.89),smoothstep(24.,280.,dist)),1.);
})"));
 glLinkProgram(p);int ok;glGetProgramiv(p,GL_LINK_STATUS,&ok);check(ok,"shader link");glUseProgram(p);
 actors=glGetUniformLocation(p,"actors");
 eye=glGetUniformLocation(p,"eye");model=glGetUniformLocation(p,"model");
 kind=glGetUniformLocation(p,"kind");walk=glGetUniformLocation(p,"walk");
}
static void draw(Mesh m,int type,Point p={},float y=0,float a=0,float stride=0){
 if(!m.n)return;
 glUniform1i(kind,type);glUniform1f(walk,stride);glUniform4f(model,p.x,y,p.z,a);
 glBindVertexArray(m.vao);glDrawArrays(GL_TRIANGLES,0,m.n);
}
static void frame(Game &g){
 glClearColor(.63,.77,.89,1);glClear(GL_COLOR_BUFFER_BIT|GL_DEPTH_BUFFER_BIT);
 Point cam=g.player;
 for(float i=.25f;i<(g.driving?7.f:4.7f);i+=.25f){
  Point t=offset(g.player,g.yaw,-i);if(!clearAt(t,0))break;cam=t;
 }
 glUniform4f(actors,g.vehicle.x,g.vehicle.z,g.player.x,g.player.z);
 glUniform4f(eye,cam.x,ground(g.player)+(g.driving?2.7f:2.05f),cam.z,g.yaw);
 for(int i=0;i<9;i++){
  Point ctr={float(i%3*256-128),float(i/3*256-128)};
  if(distance(ctr,cam)>440)continue;
  for(int j=0;j<7;j++){
   if(j==3){glEnable(GL_POLYGON_OFFSET_FILL);glPolygonOffset(1,3);}
   draw(city[i][j],j);
   if(j==3)glDisable(GL_POLYGON_OFFSET_FILL);
  }
 }
 draw(car,8,g.vehicle,ground(g.vehicle)+.08f,g.heading);
 if(!g.driving)draw(cal,7,g.player,ground(g.player)+.035f,g.yaw+3.14159f,sinf(g.step));
 draw(cal,7,g.npc,ground(g.npc)+.08f,1.68f,sinf(g.phase*6));
 Point p=route[count-1];
 draw(marker,g.done?10:9,p,ground(p)+2+.25f*sinf(g.phase*3),g.phase);
 check(glGetError()==GL_NO_ERROR,"drawing");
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
int main(){
#ifdef HOST
 const int surface=EGL_PBUFFER_BIT;
 fd=open("reading.bin",O_RDONLY);
#else
 const int surface=EGL_WINDOW_BIT;
 fd=open("/app0/assets/reading.bin",O_RDONLY);
#endif
 check(fd>=0,"map open");
 uint32_t magic;take(&magic,4);take(&count,4);
 check(magic==0x32435452&&count>=4&&count<=32,"header");take(route,count*sizeof(Point));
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
 for(int i=0;i<9;i++){
  take(heights[i],sizeof heights[i]);for(int j=0;j<7;j++)city[i][j]=load(j==3);
 }
 cal=load();car=load();close(fd);
 Vertex v[]={{-1,2,0,{}},{1,2,0,{}},{0,0,0,{}},{0,2,-1,{}},{0,2,1,{}},{0,0,0,{}}};
 marker=upload(v,6);
 Game g{};g.reset();puts("RTC loaded");
#ifdef HOST
 for(int t=0;t<2;t++){
  frame(g);unsigned char *b=new unsigned char[1920*1080*3];glReadPixels(0,0,1920,1080,GL_RGB,GL_UNSIGNED_BYTE,b);
  FILE *f=fopen(t?"drive.ppm":"walk.ppm","wb");check(f,"screenshot");fprintf(f,"P6\n1920 1080\n255\n");
  for(int y=1079;y>=0;y--)fwrite(b+y*5760,1,5760,f);
  fclose(f);delete[] b;
  if(!t){g.tick(.016,0,0,0,0,0x1000);check(g.driving,"enter");}
 }
 for(int t=0;t<600&&!g.done;t++)g.tick(1.f/60,0,0,0,1,0);
 printf("end %.2f %.2f\n",g.player.x,g.player.z);check(g.done,"finish");
 g.tick(.016,0,0,0,0,0x1000);check(!g.driving,"exit");
 g.tick(.016,0,0,0,0,8);check(!g.done&&distance(g.player,route[0])<.01,"reset");
 check(!clearAt({-257,0},1)&&!clearAt({513,1},2),"map bounds");
 Point start=g.player;
 for(int i=0;i<15;i++)g.tick(1.f/60,1,0,0,0,0);
 check(distance(g.player,start)>.5f,"walking");
 puts("RTC passed");
#else
 sceUserServiceInitialize(nullptr);scePadInit();int pad=-1,user;
 double prev=now();
 for(unsigned i=0;;i++){
  if(pad<0&&i%60==0&&sceUserServiceGetInitialUser(&user)==0)pad=scePadOpen(user,0,0,nullptr);
  Pad s{};double t=now();float dt=fminf(.05f,t-prev);prev=t;
  if(pad>=0&&scePadReadState(pad,&s)>=0&&s.connected&&!(s.buttons&0x80000000u))
   g.tick(dt,-axis(s.ly),axis(s.lx),axis(s.rx),(s.r2-s.l2)/255.f,s.buttons);
  else {g.speed=0;if(pad>=0&&i%120==119){scePadClose(pad);pad=-1;}}
  glBindFramebuffer(GL_FRAMEBUFFER,fbo);frame(g);glBindFramebuffer(GL_DRAW_FRAMEBUFFER,0);
  glBlitFramebuffer(0,0,1920,1080,0,0,1920,1080,GL_COLOR_BUFFER_BIT,GL_NEAREST);
  check(eglSwapBuffers(d,surf),"present");
  if(i==0)printf("RTC first frame pad %d\n",pad);
 }
#endif
}
