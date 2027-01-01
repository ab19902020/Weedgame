#define GL_GLEXT_PROTOTYPES 1
#include <GL/glcorearb.h>
#include <EGL/egl.h>
#include <vector>
#include <algorithm>
#include <cmath>
extern "C" {
 void* rtc_start(const void* (*)(const char*));
 void* rtc_add(void*,const void*,unsigned,const void*,unsigned,unsigned,bool);
 void rtc_free(void*);
 unsigned rtc_render(void*,const void*,size_t,const void*,const void*,const void*,unsigned,bool);
}
struct Vertex{float x,y,z;uint32_t color;};
static std::vector<Vertex> triangles;
static void *gpu;
static GLuint fbo;
static unsigned shots;
static const void *lookupGL(const char *s){return (const void*)eglGetProcAddress(s);}
static void initGPU(){
 auto d=eglGetDisplay(EGL_DEFAULT_DISPLAY);EGLint count;EGLConfig cfg;
 EGLint a[]={EGL_SURFACE_TYPE,EGL_PBUFFER_BIT,EGL_RENDERABLE_TYPE,EGL_OPENGL_BIT,EGL_NONE};
 EGLint size[]={EGL_WIDTH,1920,EGL_HEIGHT,1080,EGL_NONE};
 EGLint ctx[]={EGL_CONTEXT_MAJOR_VERSION,4,EGL_CONTEXT_MINOR_VERSION,3,EGL_CONTEXT_OPENGL_PROFILE_MASK,EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT,EGL_NONE};
 if(!eglInitialize(d,nullptr,nullptr)||!eglBindAPI(EGL_OPENGL_API)||!eglChooseConfig(d,a,&cfg,1,&count)||!count)exit(5);
 auto surf=eglCreatePbufferSurface(d,cfg,size);auto context=eglCreateContext(d,cfg,nullptr,ctx);
 if(!eglMakeCurrent(d,surf,surf,context))exit(5);
 glGenFramebuffers(1,&fbo);gpu=rtc_start(lookupGL);if(!gpu)exit(5);
}
static JSValue meshNative(JSContext*c,JSValueConst,int argc,JSValueConst*a){
 if(argc!=4)return JS_ThrowTypeError(c,"mesh arguments");
 size_t h,l,r;auto M=(double*)JS_GetArrayBuffer(c,&h,a[0]);auto v=JS_GetArrayBuffer(c,&l,a[1]);auto idx=JS_GetArrayBuffer(c,&r,a[2]);
 if(!M||!v||!idx||h!=24*8)return JS_ThrowTypeError(c,"mesh buffers");
 for(int j=16;j<24;j++)if(!std::isfinite(M[j])||M[j]<0||M[j]>4294967295.)return JS_ThrowRangeError(c,"geometry");
 size_t off=M[16],len=M[17],start=M[18],stride=M[19],first=M[20],n=M[21];
 if(off%4||off+len*4>l||stride>4||(stride&&start+(first+n)*stride>r)||n>12000000)return JS_ThrowRangeError(c,"draw range");
 uint32_t* palette=nullptr;
 if(!JS_IsNull(a[3])){
  size_t bytes=0;palette=(uint32_t*)JS_GetArrayBuffer(c,&bytes,a[3]);
  if(!palette||bytes!=len/3*4)return JS_ThrowRangeError(c,"vertex colors");
 }
 if(M[23]<253||M[23]>255)return JS_ThrowRangeError(c,"material");
 auto p=(float*)(v+off);
 uint32_t col=__builtin_bswap32((uint32_t(M[22])<<8)|255);
 for(size_t j=first;j+2<first+n;j+=3){
  Vertex tri[3];
  for(int k=0;k<3;k++){
   uint32_t i=j+k;if(stride){i=0;memcpy(&i,idx+start+(j+k)*stride,stride);}
   if(i>=len/3)return JS_ThrowRangeError(c,"vertex");
   auto q=p+3*i;
   auto axis=[&](int a){return float(q[0]*M[a]+q[1]*M[a+4]+q[2]*M[a+8]+M[a+12]);};
   tri[k]={axis(0),axis(1),axis(2),palette?__builtin_bswap32((palette[i]<<8)|uint32_t(M[23])):col};
  }
  if(tri[0].z>=0&&tri[1].z>=0&&tri[2].z>=0)continue;
  if(triangles.size()>12000000)return JS_ThrowRangeError(c,"scene capacity");
  triangles.insert(triangles.end(),tri,tri+3);
 }
 return JS_UNDEFINED;
}
static JSValue presentNative(JSContext*c,JSValueConst,int argc,JSValueConst*a){
 if(!argc||triangles.empty())return JS_ThrowTypeError(c,"empty scene");
 size_t n;auto p=(double*)JS_GetArrayBuffer(c,&n,a[0]);if(!p||n!=104)return JS_ThrowTypeError(c,"projection");
 static std::vector<unsigned char> texels;
 if(texels.empty()){
  FILE*file=fopen("rig.bin","rb");if(!file)exit(5);
  texels.resize(4194304);if(fseek(file,16,SEEK_SET)||fread(texels.data(),1,texels.size(),file)!=texels.size())exit(5);
  fclose(file);
 }
 auto mesh=rtc_add(gpu,triangles.data(),triangles.size(),texels.data(),1024,1024,false);
 struct Command{void*mesh;float data[16];}cmd={mesh,{}};
 for(int i=0;i<13;i++)cmd.data[i]=p[i];cmd.data[15]=13;
 GLuint tex=rtc_render(gpu,&cmd,1,nullptr,nullptr,nullptr,0,false);
 glBindFramebuffer(GL_READ_FRAMEBUFFER,fbo);
 glFramebufferTexture2D(GL_READ_FRAMEBUFFER,GL_COLOR_ATTACHMENT0,GL_TEXTURE_2D,tex,0);
 if(glCheckFramebufferStatus(GL_READ_FRAMEBUFFER)!=GL_FRAMEBUFFER_COMPLETE)exit(5);
 std::vector<unsigned char> rgb(1920*1080*3);glReadPixels(0,0,1920,1080,GL_RGB,GL_UNSIGNED_BYTE,rgb.data());
 if(glGetError()!=GL_NO_ERROR)exit(5);
 glBindFramebuffer(GL_FRAMEBUFFER,0);rtc_free(mesh);
 char path[64];snprintf(path,sizeof path,"scene%u.ppm",shots++);
 FILE*f=fopen(path,"wb");if(!f)exit(5);fprintf(f,"P6\n1920 1080\n255\n");fwrite(rgb.data(),1,rgb.size(),f);fclose(f);
 printf("Original scene %s, %zu submitted triangles\n",path,triangles.size()/3);triangles.clear();return JS_UNDEFINED;
}
