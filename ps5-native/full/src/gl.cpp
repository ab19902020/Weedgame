// WebGL 2 for QuickJS on a desktop GL core context. The game's own renderer and shaders run on this unchanged.
#include "host.hpp"
#include "ui.h"
#include "glqueue.hpp"
#include <atomic>
#include <memory>
#include <stdio.h>
#define GL_GLEXT_PROTOTYPES 1
#include <GL/glcorearb.h>
#include <vector>
#include <string>
#include <algorithm>
#include <cmath>
#include <cstring>
#include <cstdlib>
#define F(name) static JSValue f_##name(JSContext*c,JSValueConst self,int n,JSValueConst*a)
static JSClassID objClass;
static GLuint screenFbo,screenTex,screenDepth,emptyVao;
static GLuint presentTo;static int screenW=1920,screenH=1080;static int shownW,shownH; // as the script and as the graphics thread see them
static std::atomic<float> place[4]={0,0,1,1}; // where on the television the canvas lies
using glq::gl;using glq::put;using glq::ask;using glq::data;
static bool flipY,premul;
static int align=4,rowLength,skipRows,skipPixels;
GLStats glStats;

static inline int I(JSContext*c,int n,JSValueConst*a,int k){int32_t v=0;if(k<n){if(JS_VALUE_GET_TAG(a[k])==JS_TAG_INT)return JS_VALUE_GET_INT(a[k]);double d=0;JS_ToFloat64(c,&d,a[k]);v=(int32_t)(int64_t)d;}return v;}
static inline float D(JSContext*c,int n,JSValueConst*a,int k){double d=0;if(k<n)JS_ToFloat64(c,&d,a[k]);return (float)d;}
static inline GLuint O(int n,JSValueConst*a,int k){return k<n?(GLuint)(uintptr_t)JS_GetOpaque(a[k],objClass):0;}
#define i(k) I(c,n,a,k)
#define d(k) D(c,n,a,k)
#define o(k) O(n,a,k)
#define U return JS_UNDEFINED
static JSValue make(JSContext*c,GLuint id){auto v=JS_NewObjectClass(c,objClass);JS_SetOpaque(v,(void*)(uintptr_t)id);return v;}
// Any view or buffer. Returns false for null.
bool bytesOf(JSContext*c,JSValueConst v,uint8_t*&p,size_t&len,int*elem){
 p=nullptr;len=0;if(elem)*elem=1;
 if(!JS_IsObject(v))return false;
 size_t off=0,l=0,be=1;JSValue b=JS_GetTypedArrayBuffer(c,v,&off,&l,&be);
 if(!JS_IsException(b)){size_t total;uint8_t*q=JS_GetArrayBuffer(c,&total,b);JS_FreeValue(c,b);if(!q)return false;p=q+off;len=l;if(elem)*elem=(int)be;return true;}
 JS_FreeValue(c,JS_GetException(c));
 size_t total;uint8_t*q=JS_GetArrayBuffer(c,&total,v);
 if(q){p=q;len=total;return true;}
 JS_FreeValue(c,JS_GetException(c));
 // DataView
 JSValue buf=JS_GetPropertyStr(c,v,"buffer");q=JS_IsObject(buf)?JS_GetArrayBuffer(c,&total,buf):nullptr;JS_FreeValue(c,buf);
 if(!q)return false;
 int64_t bo=0,bl=0;JSValue t=JS_GetPropertyStr(c,v,"byteOffset");JS_ToInt64(c,&bo,t);JS_FreeValue(c,t);t=JS_GetPropertyStr(c,v,"byteLength");JS_ToInt64(c,&bl,t);JS_FreeValue(c,t);
 p=q+bo;len=bl;return true;
}
static std::string str(JSContext*c,JSValueConst v){size_t l;auto s=JS_ToCStringLen(c,&l,v);std::string r(s?s:"",s?l:0);JS_FreeCString(c,s);return r;}

// Simple state calls
#define CALL(name,...) F(name){gl(gl##name __VA_OPT__(,) __VA_ARGS__);U;}
CALL(ActiveTexture,i(0)) CALL(BlendEquation,i(0)) CALL(BlendEquationSeparate,i(0),i(1)) CALL(BlendFunc,i(0),i(1)) CALL(BlendFuncSeparate,i(0),i(1),i(2),i(3))
CALL(BlendColor,d(0),d(1),d(2),d(3)) CALL(Clear,i(0)) CALL(ClearColor,d(0),d(1),d(2),d(3)) CALL(ClearDepthf,d(0)) CALL(ClearStencil,i(0)) CALL(ClearBufferfi,i(0),i(1),d(2),i(3))
CALL(ColorMask,i(0),i(1),i(2),i(3)) CALL(CullFace,i(0)) CALL(DepthFunc,i(0)) CALL(DepthMask,i(0)) CALL(DepthRangef,d(0),d(1)) CALL(FrontFace,i(0)) CALL(PolygonOffset,d(0),d(1))
CALL(Scissor,i(0),i(1),i(2),i(3)) CALL(Viewport,i(0),i(1),i(2),i(3)) CALL(StencilFunc,i(0),i(1),i(2)) CALL(StencilMask,i(0)) CALL(StencilOp,i(0),i(1),i(2)) CALL(SampleCoverage,d(0),i(1))
CALL(StencilFuncSeparate,i(0),i(1),i(2),i(3)) CALL(StencilOpSeparate,i(0),i(1),i(2),i(3)) CALL(StencilMaskSeparate,i(0),i(1))
CALL(GenerateMipmap,i(0)) CALL(TexParameteri,i(0),i(1),i(2)) 
// Slanted surfaces as sharp as the console can
F(TexParameterf){int k=i(1);float v=d(2);if(k==0x84FE&&v>1)v=16;gl(glTexParameterf,i(0),k,v);U;} CALL(TexStorage2D,i(0),i(1),i(2),i(3),i(4)) CALL(TexStorage3D,i(0),i(1),i(2),i(3),i(4),i(5))

// Which index buffer each vertex array has. A browser refuses to draw indices without one; a driver would read them from address 0.
static std::vector<GLuint> indexOf(1);static GLuint vaoNow;
// Three.js uploads indices while another object's array may still be bound and then binds none, which leaves that object without its own. It gets them back.
static GLuint indexBefore;
F(BindBuffer){GLuint b=o(1);if(i(0)==GL_ELEMENT_ARRAY_BUFFER){if(b)indexBefore=indexOf[vaoNow];else if(vaoNow)b=indexBefore;indexOf[vaoNow]=b;}gl(glBindBuffer,i(0),b);U;}
static bool indexed(JSContext*c){if(indexOf[vaoNow])return true;
 static int told;if(told++<5){JS_ThrowTypeError(c,"draw");JSValue e=JS_GetException(c),s=JS_GetPropertyStr(c,e,"stack");auto t=JS_ToCString(c,s);printf("draw without an index buffer, left out\n%s",t?t:"");JS_FreeCString(c,t);JS_FreeValue(c,s);JS_FreeValue(c,e);}return false;}
CALL(BindBufferBase,i(0),i(1),o(2)) CALL(BindBufferRange,i(0),i(1),o(2),i(3),i(4)) CALL(BindTexture,i(0),o(1)) CALL(BindRenderbuffer,i(0),o(1)) CALL(BindTransformFeedback,i(0),o(1))
CALL(BeginTransformFeedback,i(0)) CALL(EndTransformFeedback) CALL(EndQuery,i(0)) CALL(UseProgram,o(0))
CALL(AttachShader,o(0),o(1)) CALL(DetachShader,o(0),o(1)) CALL(CompileShader,o(0))  CALL(ValidateProgram,o(0))
CALL(RenderbufferStorage,i(0),i(1),i(2),i(3)) CALL(RenderbufferStorageMultisample,i(0),i(1),i(2),i(3),i(4)) CALL(FramebufferRenderbuffer,i(0),i(1),i(2),o(3)) CALL(FramebufferTexture2D,i(0),i(1),i(2),o(3),i(4)) CALL(FramebufferTextureLayer,i(0),i(1),o(2),i(3),i(4))
CALL(BlitFramebuffer,i(0),i(1),i(2),i(3),i(4),i(5),i(6),i(7),i(8),i(9)) CALL(CopyTexSubImage2D,i(0),i(1),i(2),i(3),i(4),i(5),i(6),i(7)) CALL(CopyTexSubImage3D,i(0),i(1),i(2),i(3),i(4),i(5),i(6),i(7),i(8)) CALL(CopyBufferSubData,i(0),i(1),i(2),i(3),i(4))
CALL(EnableVertexAttribArray,i(0)) CALL(DisableVertexAttribArray,i(0)) CALL(VertexAttribDivisor,i(0),i(1)) CALL(VertexAttribPointer,i(0),i(1),i(2),i(3),i(4),(void*)(uintptr_t)(uint32_t)i(5)) CALL(VertexAttribIPointer,i(0),i(1),i(2),i(3),(void*)(uintptr_t)(uint32_t)i(4)) CALL(VertexAttrib4f,i(0),d(1),d(2),d(3),d(4))
CALL(UniformBlockBinding,o(0),i(1),i(2)) CALL(Flush) CALL(Finish)
F(BindVertexArray){auto v=o(0);vaoNow=v;indexBefore=0;if(v>=indexOf.size())indexOf.resize(v+1024);gl(glBindVertexArray,v?v:emptyVao);U;}
F(Enable){int k=i(0);if(k!=GL_DITHER)gl(glEnable,k);U;} F(Disable){gl(glDisable,i(0));U;}
F(Hint){U;} F(LineWidth){U;}
// Draws. NODRAW=1 on Linux leaves them out, to time everything but the GPU.
#ifdef HOST
bool skip=getenv("NODRAW"); // also set by noDraw(true) in a test script
#else
static const bool skip=false;
#endif
static void count(int mode,int64_t verts,int64_t inst){glStats.draws++;glStats.tris+=verts/(mode==GL_TRIANGLES?3:1)*inst;}
F(DrawArrays){if(!skip)gl(glDrawArrays,i(0),i(1),i(2));count(i(0),i(2),1);U;}
F(DrawArraysInstanced){if(!skip)gl(glDrawArraysInstanced,i(0),i(1),i(2),i(3));count(i(0),i(2),i(3));U;}
F(DrawElements){if(!indexed(c))U;if(!skip)gl(glDrawElements,i(0),i(1),i(2),(void*)(uintptr_t)(uint32_t)i(3));count(i(0),i(1),1);U;}
F(DrawElementsInstanced){if(!indexed(c))U;if(!skip)gl(glDrawElementsInstanced,i(0),i(1),i(2),(void*)(uintptr_t)(uint32_t)i(3),i(4));count(i(0),i(1),i(4));U;}
// multiDrawElementsWEBGL(mode,counts,countsOffset,type,offsets,offsetsOffset,drawcount)
F(MultiDrawElements){if(!indexed(c))U;uint8_t*p,*q;size_t l,m;if(!bytesOf(c,a[1],p,l)||!bytesOf(c,a[4],q,m))return JS_ThrowTypeError(c,"multiDraw");
 int k=i(6);auto cnt=(GLsizei*)p+i(2);auto off=(int32_t*)q+i(5);if(k<0||(cnt+k)>(GLsizei*)(p+l)||(off+k)>(int32_t*)(q+m))return JS_ThrowRangeError(c,"multiDraw");
 auto v=(const void**)data(nullptr,k*12);auto held=(GLsizei*)(v+k);int64_t t=0;for(int j=0;j<k;j++){v[j]=(void*)(uintptr_t)(uint32_t)off[j];t+=held[j]=cnt[j];}
 if(!skip)gl(glMultiDrawElements,i(0),held,i(3),v,k);count(i(0),t,1);U;}
F(MultiDrawArrays){uint8_t*p,*q;size_t l,m;if(!bytesOf(c,a[1],p,l)||!bytesOf(c,a[3],q,m))return JS_ThrowTypeError(c,"multiDraw");int k=i(5);if(k<0||(size_t)(i(2)+k)*4>l||(size_t)(i(4)+k)*4>m)return JS_ThrowRangeError(c,"multiDraw");auto v=(GLint*)data(nullptr,k*8);memcpy(v,(GLint*)p+i(2),k*4);memcpy(v+k,(GLsizei*)q+i(4),k*4);if(!skip)gl(glMultiDrawArrays,i(0),v,v+k,k);count(i(0),0,1);U;}
// Objects
// Names are made in stock, so that making an object does not wait for the graphics thread
static std::vector<std::vector<GLuint>*> stocks; // all of them, to empty when the page is left
static GLuint fromStock(std::vector<GLuint>&stock,void(*gen)(GLsizei,GLuint*)){if(stock.empty()){if(std::find(stocks.begin(),stocks.end(),&stock)==stocks.end())stocks.push_back(&stock);stock.resize(512);ask([&]{gen(512,stock.data());});}auto v=stock.back();stock.pop_back();return v;}
#define GEN(name) F(Create##name){static std::vector<GLuint> stock;return make(c,fromStock(stock,glGen##name##s));} F(Delete##name){GLuint v=o(0);if(v){gone##name(v);put([v]{glDelete##name##s(1,&v);});JS_SetOpaque(a[0],nullptr);}U;}
static void goneBuffer(GLuint v){if(indexBefore==v)indexBefore=0;if(indexOf[vaoNow]==v)indexOf[vaoNow]=0;} static void goneVertexArray(GLuint v){if(v<indexOf.size())indexOf[v]=0;if(vaoNow==v)vaoNow=0;}
static void goneTexture(GLuint){} static void goneRenderbuffer(GLuint){} static void goneFramebuffer(GLuint){} static void goneTransformFeedback(GLuint){}
GEN(Buffer) GEN(Texture) GEN(Renderbuffer) GEN(Framebuffer) GEN(VertexArray) GEN(TransformFeedback)
F(CreateQuery){static std::vector<GLuint> stock;return make(c,fromStock(stock,glGenQueries));} F(DeleteQuery){GLuint v=o(0);if(v){put([v]{glDeleteQueries(1,&v);});JS_SetOpaque(a[0],nullptr);}U;}
F(CreateProgram){return make(c,ask([]{return glCreateProgram();}));} F(CreateShader){int k=i(0);return make(c,ask([k]{return glCreateShader(k);}));}
F(DeleteProgram){if(o(0)){gl(glDeleteProgram,o(0));JS_SetOpaque(a[0],nullptr);}U;} F(DeleteShader){if(o(0)){gl(glDeleteShader,o(0));JS_SetOpaque(a[0],nullptr);}U;}
static GLuint readFb,drawFb; // what the script has bound
F(BindFramebuffer){GLuint v=o(1);int t=i(0);if(!v)v=screenFbo;if(t!=GL_DRAW_FRAMEBUFFER)readFb=v;if(t!=GL_READ_FRAMEBUFFER)drawFb=v;gl(glBindFramebuffer,t,v);U;}
F(CheckFramebufferStatus){int t=i(0);return JS_NewUint32(c,ask([t]{return glCheckFramebufferStatus(t);}));}
static std::vector<GLenum> list(JSContext*c,JSValueConst v){std::vector<GLenum> r;JSValue l=JS_GetPropertyStr(c,v,"length");int k=0;JS_ToInt32(c,&k,l);JS_FreeValue(c,l);for(int j=0;j<k;j++){auto e=JS_GetPropertyUint32(c,v,j);int x=0;JS_ToInt32(c,&x,e);JS_FreeValue(c,e);r.push_back(x);}return r;}
static bool onScreen(GLenum t){return (t==GL_READ_FRAMEBUFFER?readFb:drawFb)==screenFbo;}
F(DrawBuffers){auto v=list(c,a[0]);for(auto&e:v)if(e==GL_BACK)e=GL_COLOR_ATTACHMENT0;put([v]{glDrawBuffers(v.size(),v.data());});U;}
F(ReadBuffer){int k=i(0);gl(glReadBuffer,k==GL_BACK?GL_COLOR_ATTACHMENT0:k);U;}
F(InvalidateFramebuffer){if(onScreen(i(0)))U;auto v=list(c,a[1]);int t=i(0);put([t,v]{glInvalidateFramebuffer(t,v.size(),v.data());});U;}
template<class T> static std::vector<T> numbers(JSContext*c,JSValueConst v){std::vector<T> r;uint8_t*p;size_t l;int e;
 if(bytesOf(c,v,p,l,&e)&&e==sizeof(T)){r.assign((T*)p,(T*)(p+l/sizeof(T)*sizeof(T)));return r;}
 JSValue q=JS_GetPropertyStr(c,v,"length");int k=0;JS_ToInt32(c,&k,q);JS_FreeValue(c,q);for(int j=0;j<k;j++){auto x=JS_GetPropertyUint32(c,v,j);double y=0;JS_ToFloat64(c,&y,x);JS_FreeValue(c,x);r.push_back((T)y);}return r;}
F(ClearBufferfv){auto v=numbers<float>(c,a[2]);v.resize(4);gl(glClearBufferfv,i(0),i(1),(float*)data(v.data(),16));U;}
F(ClearBufferiv){auto v=numbers<int>(c,a[2]);v.resize(4);gl(glClearBufferiv,i(0),i(1),(int*)data(v.data(),16));U;}
F(ClearBufferuiv){auto v=numbers<unsigned>(c,a[2]);v.resize(4);gl(glClearBufferuiv,i(0),i(1),(unsigned*)data(v.data(),16));U;}
// Buffers
F(BufferData){glStats.buffers++;uint8_t*p;size_t l;int e;if(bytesOf(c,a[1],p,l,&e)){size_t off=(size_t)i(3)*e,len=n>4&&i(4)?(size_t)i(4)*e:l-std::min(off,l);if(off+len>l)return JS_ThrowRangeError(c,"bufferData");gl(glBufferData,i(0),len,data(p+off,len),i(2));glStats.upload+=len;}
 else{double s=0;JS_ToFloat64(c,&s,a[1]);gl(glBufferData,i(0),(GLsizeiptr)s,nullptr,i(2));}U;}
F(BufferSubData){uint8_t*p;size_t l;int e;if(!bytesOf(c,a[2],p,l,&e))return JS_ThrowTypeError(c,"bufferSubData");size_t off=(size_t)i(3)*e,len=n>4&&i(4)?(size_t)i(4)*e:l-std::min(off,l);if(off+len>l)return JS_ThrowRangeError(c,"bufferSubData");double at=0;JS_ToFloat64(c,&at,a[1]);gl(glBufferSubData,i(0),(GLintptr)at,len,data(p+off,len));glStats.upload+=len;U;}
F(GetBufferSubData){uint8_t*p;size_t l;int e;if(!bytesOf(c,a[2],p,l,&e))return JS_ThrowTypeError(c,"getBufferSubData");size_t off=(size_t)i(3)*e,len=n>4&&i(4)?(size_t)i(4)*e:l-std::min(off,l);if(off+len>l)return JS_ThrowRangeError(c,"getBufferSubData");int t=i(0),at=i(1);ask([=]{glGetBufferSubData(t,at,len,p+off);});U;}
// Textures
F(PixelStorei){int k=i(0),v=i(1);if(k==0x9240){flipY=v;U;}if(k==0x9241){premul=v;U;}if(k==0x9243)U;
 if(k==GL_UNPACK_ALIGNMENT)align=v;if(k==GL_UNPACK_ROW_LENGTH)rowLength=v;if(k==GL_UNPACK_SKIP_ROWS)skipRows=v;if(k==GL_UNPACK_SKIP_PIXELS)skipPixels=v;gl(glPixelStorei,k,v);U;}
static int bpp(GLenum f,GLenum t){
 if(t==GL_UNSIGNED_SHORT_5_6_5||t==GL_UNSIGNED_SHORT_4_4_4_4||t==GL_UNSIGNED_SHORT_5_5_5_1)return 2;
 if(t==GL_UNSIGNED_INT_2_10_10_10_REV||t==GL_UNSIGNED_INT_10F_11F_11F_REV||t==GL_UNSIGNED_INT_5_9_9_9_REV||t==GL_UNSIGNED_INT_24_8)return 4;
 int k=f==GL_RGBA||f==GL_RGBA_INTEGER?4:f==GL_RGB||f==GL_RGB_INTEGER?3:f==GL_RG||f==GL_RG_INTEGER?2:1;
 return k*(t==GL_FLOAT||t==GL_UNSIGNED_INT||t==GL_INT?4:t==GL_HALF_FLOAT||t==GL_UNSIGNED_SHORT||t==GL_SHORT?2:1);}
// Pixels for an upload of w*h*depth. Applies the two WebGL unpack flags that GL does not have.
struct Pixels{const uint8_t*p=nullptr;std::vector<uint8_t> tmp;size_t size=0;bool tight=false,bad=false;
 Pixels(JSContext*c,JSValueConst v,int off,bool dom,int w,int h,int depth,GLenum f,GLenum t){
  uint8_t*q;size_t l;int e;if(!bytesOf(c,v,q,l,&e))return;if(off)q+=(size_t)off*e,l-=std::min(l,(size_t)off*e);
  int b=bpp(f,t);size_t row=(size_t)(rowLength&&!dom?rowLength:w)*b;if(!dom)row=(row+align-1)/align*align;
  size_t need=w&&h?row*((size_t)h*depth-1+(dom?0:skipRows))+(size_t)(w+(dom?0:skipPixels))*b:0;if(need>l){bad=true;return;}
  p=q;size=need;tight=dom;if(!flipY&&!(premul&&dom))return;
  tmp.resize((size_t)w*b*h*depth);for(int z=0;z<depth;z++)for(int y=0;y<h;y++)memcpy(&tmp[((size_t)z*h+y)*w*b],q+(dom?0:skipRows*row+skipPixels*b)+((size_t)z*h+(flipY?h-1-y:y))*row,(size_t)w*b);
  if(premul&&dom)for(size_t k=0;k<tmp.size();k+=4)for(int j=0;j<3;j++)tmp[k+j]=(tmp[k+j]*tmp[k+3]+127)/255;
  p=tmp.data();size=tmp.size();tight=true;
 }
 // Hands the upload over with a copy of its pixels
 template<class L> void send(L l){auto q=p?data(p,size):nullptr;if(!tight){put([l,q]{l(q);});return;}
  put([l,q,al=align,rl=rowLength,sr=skipRows,sp=skipPixels]{const GLenum k[]={GL_UNPACK_ALIGNMENT,GL_UNPACK_ROW_LENGTH,GL_UNPACK_SKIP_ROWS,GL_UNPACK_SKIP_PIXELS};const int v[]={al,rl,sr,sp};for(int j=0;j<4;j++)glPixelStorei(k[j],!j);l(q);for(int j=0;j<4;j++)glPixelStorei(k[j],v[j]);});}
};
#define PIX(v,off,dom,w,h,dep,f,t) Pixels x(c,v,off,dom,w,h,dep,f,t);if(x.bad)return JS_ThrowRangeError(c,"texture data too small");if(x.p)glStats.upload+=(size_t)(w)*(h)*(dep)*bpp(f,t),glStats.textures++;
// The last argument says whether the pixels came from an image or canvas and are tight RGBA8.
F(TexImage2D){int w=i(3),h=i(4);bool dom=n>9&&JS_ToBool(c,a[9]);PIX(a[8],0,dom,w,h,1,i(6),i(7));{const int g[]={i(0),i(1),i(2),w,h,0,i(6),i(7)};x.send([=](const void*q){glTexImage2D(g[0],g[1],g[2],g[3],g[4],g[5],g[6],g[7],q);});}U;}
F(TexImage3D){int w=i(3),h=i(4),z=i(5);bool dom=n>10&&JS_ToBool(c,a[10]);PIX(a[9],0,dom,w,h,z,i(7),i(8));{const int g[]={i(0),i(1),i(2),w,h,z,0,i(7),i(8)};x.send([=](const void*q){glTexImage3D(g[0],g[1],g[2],g[3],g[4],g[5],g[6],g[7],g[8],q);});}U;}
F(TexSubImage2D){int w=i(4),h=i(5);bool dom=n>9&&JS_ToBool(c,a[9]);PIX(a[8],0,dom,w,h,1,i(6),i(7));if(!x.p)return JS_ThrowTypeError(c,"texSubImage2D");{const int g[]={i(0),i(1),i(2),i(3),w,h,i(6),i(7)};x.send([=](const void*q){glTexSubImage2D(g[0],g[1],g[2],g[3],g[4],g[5],g[6],g[7],q);});}U;}
F(TexSubImage3D){int w=i(5),h=i(6),z=i(7);bool dom=n>11&&JS_ToBool(c,a[11]);PIX(a[10],0,dom,w,h,z,i(8),i(9));if(!x.p)return JS_ThrowTypeError(c,"texSubImage3D");{const int g[]={i(0),i(1),i(2),i(3),i(4),w,h,z,i(8),i(9)};x.send([=](const void*q){glTexSubImage3D(g[0],g[1],g[2],g[3],g[4],g[5],g[6],g[7],g[8],g[9],q);});}U;}
F(CompressedTexSubImage2D){uint8_t*p;size_t l;if(!bytesOf(c,a[7],p,l))return JS_ThrowTypeError(c,"compressedTexSubImage2D");gl(glCompressedTexSubImage2D,i(0),i(1),i(2),i(3),i(4),i(5),i(6),l,data(p,l));U;}
F(CompressedTexSubImage3D){uint8_t*p;size_t l;if(!bytesOf(c,a[9],p,l))return JS_ThrowTypeError(c,"compressedTexSubImage3D");gl(glCompressedTexSubImage3D,i(0),i(1),i(2),i(3),i(4),i(5),i(6),i(7),i(8),l,data(p,l));U;}
// readPixels(x,y,w,h,format,type,view or buffer offset)
F(ReadPixels){if(n>6&&JS_IsNumber(a[6])){gl(glReadPixels,i(0),i(1),i(2),i(3),i(4),i(5),(void*)(uintptr_t)(uint32_t)i(6));U;}uint8_t*p;size_t l;if(!bytesOf(c,a[6],p,l)||l<(size_t)i(2)*i(3)*bpp(i(4),i(5)))return JS_ThrowRangeError(c,"readPixels");const int g[]={i(0),i(1),i(2),i(3),i(4),i(5)};ask([&]{glReadPixels(g[0],g[1],g[2],g[3],g[4],g[5],p);});U;}
// Shaders
F(ShaderSource){std::string s=str(c,a[1]);
 auto swap=[&](const char*x,const char*y){for(size_t p;(p=s.find(x))!=s.npos;)s.replace(p,strlen(x),y);};
 // gl_DrawID is core in GLSL 4.60. ES 3.00 needs the desktop version line for it.
 if(s.find("GL_ANGLE_multi_draw")!=s.npos){auto k=s.find("#extension GL_ANGLE_multi_draw"),e=s.find('\n',k);s.erase(k,e-k);swap("#version 300 es","#version 460 core");}
 put([s,id=o(0)]{auto p=s.c_str();GLint l=s.size();glShaderSource(id,1,&p,&l);});U;}
// Linking goes on while the script does something else; the renderer asks whether it is ready
static std::atomic<uint8_t> linked[1<<17];
F(LinkProgram){auto id=o(0);linked[id&131071]=0;put([id]{glLinkProgram(id);GLint v;glGetProgramiv(id,GL_LINK_STATUS,&v);linked[id&131071]=1;});glq::submit();U;}
static JSValue log(JSContext*c,GLuint id,bool program){auto s=ask([&]{GLint l=0;program?glGetProgramiv(id,GL_INFO_LOG_LENGTH,&l):glGetShaderiv(id,GL_INFO_LOG_LENGTH,&l);std::string s(l+1,0);GLsizei k=0;program?glGetProgramInfoLog(id,l,&k,s.data()):glGetShaderInfoLog(id,l,&k,s.data());s.resize(k);return s;});return JS_NewStringLen(c,s.data(),s.size());}
F(GetShaderInfoLog){return log(c,o(0),false);} F(GetProgramInfoLog){return log(c,o(0),true);}
F(GetShaderParameter){int k=i(1);auto id=o(0);GLint v=ask([=]{GLint v=0;glGetShaderiv(id,k,&v);return v;});return k==GL_COMPILE_STATUS||k==GL_DELETE_STATUS?JS_NewBool(c,v):JS_NewInt32(c,v);}
F(GetProgramParameter){GLint v=0;int k=i(1);auto id=o(0);if(k==0x91B1)return JS_NewBool(c,linked[id&131071]);v=ask([=]{GLint v=0;glGetProgramiv(id,k,&v);return v;});return k==GL_LINK_STATUS||k==GL_VALIDATE_STATUS||k==GL_DELETE_STATUS?JS_NewBool(c,v):JS_NewInt32(c,v);}
F(GetShaderSource){auto id=o(0);auto s=ask([=]{GLint l=0;glGetShaderiv(id,GL_SHADER_SOURCE_LENGTH,&l);std::string s(l+1,0);GLsizei k=0;glGetShaderSource(id,l,&k,s.data());s.resize(k);return s;});return JS_NewStringLen(c,s.data(),s.size());}
F(GetAttribLocation){auto id=o(0);auto s=str(c,a[1]);return JS_NewInt32(c,ask([&]{return glGetAttribLocation(id,s.c_str());}));}
F(BindAttribLocation){put([id=o(0),k=i(1),s=str(c,a[2])]{glBindAttribLocation(id,k,s.c_str());});U;}
F(GetUniformBlockIndex){auto id=o(0);auto s=str(c,a[1]);return JS_NewUint32(c,ask([&]{return glGetUniformBlockIndex(id,s.c_str());}));}
F(GetActiveUniformBlockParameter){auto id=o(0);int j=i(1),k=i(2);GLint v=ask([=]{GLint v=0;glGetActiveUniformBlockiv(id,j,k,&v);return v;});return JS_NewInt32(c,v);}
F(GetUniformLocation){auto id=o(0);auto s=str(c,a[1]);int v=ask([&]{return glGetUniformLocation(id,s.c_str());});return v<0?JS_NULL:make(c,v+1);}
static JSValue active(JSContext*c,GLuint p,int k,bool attrib){char s[512];GLint size;GLenum type;GLsizei l=0;ask([&]{attrib?glGetActiveAttrib(p,k,512,&l,&size,&type,s):glGetActiveUniform(p,k,512,&l,&size,&type,s);});if(!l)return JS_NULL;auto r=JS_NewObject(c);JS_SetPropertyStr(c,r,"name",JS_NewStringLen(c,s,l));JS_SetPropertyStr(c,r,"size",JS_NewInt32(c,size));JS_SetPropertyStr(c,r,"type",JS_NewUint32(c,type));return r;}
F(GetActiveAttrib){return active(c,o(0),i(1),true);} F(GetActiveUniform){return active(c,o(0),i(1),false);}
F(TransformFeedbackVaryings){JSValue q=JS_GetPropertyStr(c,a[1],"length");int k=0;JS_ToInt32(c,&k,q);JS_FreeValue(c,q);std::vector<std::string> s;for(int j=0;j<k;j++){auto e=JS_GetPropertyUint32(c,a[1],j);s.push_back(str(c,e));JS_FreeValue(c,e);}put([s,id=o(0),mode=i(2)]{std::vector<const char*> p;for(auto&x:s)p.push_back(x.c_str());glTransformFeedbackVaryings(id,p.size(),p.data(),mode);});U;}
#define LOC ((int)o(0)-1)
F(Uniform1i){if(o(0))gl(glUniform1i,LOC,i(1));U;} F(Uniform1ui){if(o(0))gl(glUniform1ui,LOC,i(1));U;} F(Uniform1f){if(o(0))gl(glUniform1f,LOC,d(1));U;} F(Uniform2f){if(o(0))gl(glUniform2f,LOC,d(1),d(2));U;} F(Uniform3f){if(o(0))gl(glUniform3f,LOC,d(1),d(2),d(3));U;} F(Uniform4f){if(o(0))gl(glUniform4f,LOC,d(1),d(2),d(3),d(4));U;}
#define UV(k) F(Uniform##k##fv){if(!o(0))U;uint8_t*p;size_t l;int e;if(bytesOf(c,a[1],p,l,&e)&&e==4)gl(glUniform##k##fv,LOC,l/4/k,(float*)data(p,l));else{auto v=numbers<float>(c,a[1]);gl(glUniform##k##fv,LOC,v.size()/k,(float*)data(v.data(),v.size()*4));}U;}
UV(1) UV(2) UV(3) UV(4)
#define UM(k) F(UniformMatrix##k##fv){if(!o(0))U;uint8_t*p;size_t l;int e;if(bytesOf(c,a[2],p,l,&e)&&e==4)gl(glUniformMatrix##k##fv,LOC,l/4/(k*k),i(1),(float*)data(p,l));else{auto v=numbers<float>(c,a[2]);gl(glUniformMatrix##k##fv,LOC,v.size()/(k*k),i(1),(float*)data(v.data(),v.size()*4));}U;}
UM(2) UM(3) UM(4)
// Queries and syncs
// The answer to a query is fetched by the graphics thread too. It is stored with the use of the query it belongs to, so an old one is never taken for a new one
struct Query{uint32_t use=0;std::atomic<uint64_t> got{0};std::atomic<bool> asked{false};};
static std::vector<std::unique_ptr<Query>> queries;
static Query*query(GLuint id){if(id>=queries.size())queries.resize(id+64);auto&q=queries[id];if(!q)q.reset(new Query);return q.get();}
F(BeginQuery){auto id=o(1);if(id)query(id)->use++;gl(glBeginQuery,i(0),id);U;}
F(GetQueryParameter){int k=i(1);auto id=o(0);if(!id)return JS_NULL;auto q=query(id);uint32_t use=q->use;bool there=q->got>>32==use;
 if(!there&&k==GL_QUERY_RESULT){put([=]{GLuint v=0;glGetQueryObjectuiv(id,GL_QUERY_RESULT,&v);q->got=(uint64_t)use<<32|v;});glq::finish();there=true;}
 if(k==GL_QUERY_RESULT)return JS_NewUint32(c,(uint32_t)q->got);
 if(!there&&!q->asked.exchange(true)){put([=]{GLuint r=0,v=0;glGetQueryObjectuiv(id,GL_QUERY_RESULT_AVAILABLE,&r);if(r){glGetQueryObjectuiv(id,GL_QUERY_RESULT,&v);q->got=(uint64_t)use<<32|v;}q->asked=false;});}
 return JS_NewBool(c,there);}
static JSClassID syncClass;
// The script only ever asks whether a fence has been passed yet; the graphics thread keeps the answer up to date
struct Fence{GLsync s=nullptr;std::atomic<int> passed{0},asked{0};};
F(FenceSync){auto f=new Fence;auto v=JS_NewObjectClass(c,syncClass);JS_SetOpaque(v,f);put([f]{f->s=glFenceSync(GL_SYNC_GPU_COMMANDS_COMPLETE,0);glFlush();});glq::submit();return v;}
static bool passed(Fence*f){if(!f->passed&&!f->asked.exchange(1)){put([f]{auto r=glClientWaitSync(f->s,0,0);if(r==GL_ALREADY_SIGNALED||r==GL_CONDITION_SATISFIED)f->passed=1;f->asked=0;});glq::submit();}return f->passed;}
F(ClientWaitSync){auto f=(Fence*)JS_GetOpaque(a[0],syncClass);return JS_NewUint32(c,!f?GL_WAIT_FAILED:passed(f)?GL_ALREADY_SIGNALED:GL_TIMEOUT_EXPIRED);}
F(DeleteSync){auto f=(Fence*)JS_GetOpaque(a[0],syncClass);if(f){put([f]{glDeleteSync(f->s);delete f;});JS_SetOpaque(a[0],nullptr);}U;}
F(GetSyncParameter){auto f=(Fence*)JS_GetOpaque(a[0],syncClass);int k=i(1);return JS_NewInt32(c,k!=GL_SYNC_STATUS?0:!f||passed(f)?GL_SIGNALED:GL_UNSIGNALED);}
F(GetError){return JS_NewUint32(c,ask([]{return glGetError();}));}
F(GetParameter){int k=i(0);
 if(k==GL_VERSION)return JS_NewString(c,"WebGL 2.0 (county native)");if(k==GL_SHADING_LANGUAGE_VERSION)return JS_NewString(c,"WebGL GLSL ES 3.00");
 if(k==0x9245||k==0x9246||k==GL_VENDOR||k==GL_RENDERER){auto s=ask([k]{return (const char*)glGetString(k==0x9245||k==GL_VENDOR?GL_VENDOR:GL_RENDERER);});return JS_NewString(c,s?s:"");}
 if(k==GL_SCISSOR_BOX||k==GL_VIEWPORT){GLint v[4];ask([&]{glGetIntegerv(k,v);});auto r=JS_NewArray(c);for(int j=0;j<4;j++)JS_SetPropertyUint32(c,r,j,JS_NewInt32(c,v[j]));return r;}
 if(k==0x84FF||k==GL_MAX_TEXTURE_LOD_BIAS){float v=ask([k]{float v=0;glGetFloatv(k,&v);return v;});return JS_NewFloat64(c,v);}
 if(k==0x9240)return JS_NewBool(c,flipY);if(k==0x9241)return JS_NewBool(c,premul);
 if(k==GL_MAX_VERTEX_UNIFORM_VECTORS||k==GL_MAX_FRAGMENT_UNIFORM_VECTORS)return JS_NewInt32(c,1024);
 return JS_NewInt32(c,ask([k]{GLint v=0;glGetIntegerv(k,&v);return v;}));}
F(GetInternalformatParameter){GLint v[16]={};GLint k=0;const int g[]={i(0),i(1)};ask([&]{glGetInternalformativ(g[0],g[1],GL_NUM_SAMPLE_COUNTS,1,&k);k=std::min(k,16);glGetInternalformativ(g[0],g[1],GL_SAMPLES,k,v);});auto r=JS_NewArray(c);for(int j=0;j<k;j++)JS_SetPropertyUint32(c,r,j,JS_NewInt32(c,v[j]));return r;}
// Extensions: per-target blending and clip control
F(Enablei){gl(glEnablei,i(0),i(1));U;} F(Disablei){gl(glDisablei,i(0),i(1));U;} F(BlendEquationi){gl(glBlendEquationi,i(0),i(1));U;} F(BlendFunci){gl(glBlendFunci,i(0),i(1),i(2));U;} F(BlendEquationSeparatei){gl(glBlendEquationSeparatei,i(0),i(1),i(2));U;} F(BlendFuncSeparatei){gl(glBlendFuncSeparatei,i(0),i(1),i(2),i(3),i(4));U;} F(ColorMaski){gl(glColorMaski,i(0),i(1),i(2),i(3),i(4));U;}
F(ClipControl){gl(glClipControl,i(0),i(1));U;}
// Size of the picture the game sees as the page
F(Place){for(int k=0;k<4;k++){double d=0;JS_ToFloat64(c,&d,a[k]);place[k]=d;}U;}
F(Resize){int w=screenW=std::max(1,i(0)),h=screenH=std::max(1,i(1));put([w,h]{shownW=w;shownH=h;glBindTexture(GL_TEXTURE_2D,screenTex);glTexImage2D(GL_TEXTURE_2D,0,GL_RGBA8,w,h,0,GL_RGBA,GL_UNSIGNED_BYTE,nullptr);glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MIN_FILTER,GL_LINEAR);glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MAG_FILTER,GL_LINEAR);glBindTexture(GL_TEXTURE_2D,0);
 glBindRenderbuffer(GL_RENDERBUFFER,screenDepth);glRenderbufferStorage(GL_RENDERBUFFER,GL_DEPTH24_STENCIL8,w,h);glBindRenderbuffer(GL_RENDERBUFFER,0);
 glBindFramebuffer(GL_FRAMEBUFFER,screenFbo);glFramebufferTexture2D(GL_FRAMEBUFFER,GL_COLOR_ATTACHMENT0,GL_TEXTURE_2D,screenTex,0);glFramebufferRenderbuffer(GL_FRAMEBUFFER,GL_DEPTH_STENCIL_ATTACHMENT,GL_RENDERBUFFER,screenDepth);});readFb=drawFb=screenFbo;U;}
// A second owner of the same context for a while: lend(true) puts everything the first one had set aside and gives the state a new context starts with,
// lend(false) puts it all back. Objects are told apart by their names, so they need no care.
struct Aside{struct U2{GLint t[4],s;}u[32];GLint prog,vao,unit,rd,dr,vp[4],sc[4],bs[6],df,cf,ff,ab,ub,org,dep;GLboolean mask[4],dm;float cc[4],cd,rg[2],po[2];bool on[9];};
static Aside aside;static bool lentFlip,lentPre;static int lentA,lentR,lentS,lentP;static GLuint lentVao,lentRd,lentDr,lentIdx;
static const GLenum lentCaps[]={GL_BLEND,GL_DEPTH_TEST,GL_CULL_FACE,GL_SCISSOR_TEST,GL_STENCIL_TEST,GL_RASTERIZER_DISCARD,GL_POLYGON_OFFSET_FILL,GL_SAMPLE_ALPHA_TO_COVERAGE,GL_SAMPLE_COVERAGE},
 lentT[]={GL_TEXTURE_2D,GL_TEXTURE_3D,GL_TEXTURE_2D_ARRAY,GL_TEXTURE_CUBE_MAP},lentQ[]={GL_TEXTURE_BINDING_2D,GL_TEXTURE_BINDING_3D,GL_TEXTURE_BINDING_2D_ARRAY,GL_TEXTURE_BINDING_CUBE_MAP};
F(Lend){static bool lent;bool on=JS_ToBool(c,a[0])>0;if(on==lent)U;lent=on;
 if(on){lentFlip=flipY;lentPre=premul;lentA=align;lentR=rowLength;lentS=skipRows;lentP=skipPixels;lentVao=vaoNow;lentIdx=indexBefore;lentRd=readFb;lentDr=drawFb;flipY=premul=false;align=4;rowLength=skipRows=skipPixels=0;vaoNow=0;indexBefore=0;readFb=drawFb=screenFbo;}
 else{flipY=lentFlip;premul=lentPre;align=lentA;rowLength=lentR;skipRows=lentS;skipPixels=lentP;vaoNow=lentVao;indexBefore=lentIdx;readFb=lentRd;drawFb=lentDr;}
 put([on]{auto&A=aside;
  if(on){glGetIntegerv(GL_CURRENT_PROGRAM,&A.prog);glGetIntegerv(GL_VERTEX_ARRAY_BINDING,&A.vao);glGetIntegerv(GL_ACTIVE_TEXTURE,&A.unit);glGetIntegerv(GL_READ_FRAMEBUFFER_BINDING,&A.rd);glGetIntegerv(GL_DRAW_FRAMEBUFFER_BINDING,&A.dr);glGetIntegerv(GL_VIEWPORT,A.vp);glGetIntegerv(GL_SCISSOR_BOX,A.sc);
   static const GLenum bn[]={GL_BLEND_SRC_RGB,GL_BLEND_DST_RGB,GL_BLEND_SRC_ALPHA,GL_BLEND_DST_ALPHA,GL_BLEND_EQUATION_RGB,GL_BLEND_EQUATION_ALPHA};for(int k=0;k<6;k++)glGetIntegerv(bn[k],A.bs+k);
   glGetIntegerv(GL_DEPTH_FUNC,&A.df);glGetIntegerv(GL_CULL_FACE_MODE,&A.cf);glGetIntegerv(GL_FRONT_FACE,&A.ff);glGetIntegerv(GL_ARRAY_BUFFER_BINDING,&A.ab);glGetIntegerv(GL_UNIFORM_BUFFER_BINDING,&A.ub);glGetIntegerv(GL_CLIP_ORIGIN,&A.org);glGetIntegerv(GL_CLIP_DEPTH_MODE,&A.dep);
   glGetBooleanv(GL_COLOR_WRITEMASK,A.mask);glGetBooleanv(GL_DEPTH_WRITEMASK,&A.dm);glGetFloatv(GL_COLOR_CLEAR_VALUE,A.cc);glGetFloatv(GL_DEPTH_CLEAR_VALUE,&A.cd);glGetFloatv(GL_DEPTH_RANGE,A.rg);glGetFloatv(GL_POLYGON_OFFSET_FACTOR,A.po);glGetFloatv(GL_POLYGON_OFFSET_UNITS,A.po+1);
   for(int k=0;k<9;k++)A.on[k]=glIsEnabled(lentCaps[k]),glDisable(lentCaps[k]);
   for(int k=0;k<32;k++){glActiveTexture(GL_TEXTURE0+k);for(int j=0;j<4;j++)glGetIntegerv(lentQ[j],A.u[k].t+j),glBindTexture(lentT[j],0);glGetIntegerv(GL_SAMPLER_BINDING,&A.u[k].s);glBindSampler(k,0);}
   glActiveTexture(GL_TEXTURE0);glUseProgram(0);glBindVertexArray(emptyVao);glBindFramebuffer(GL_FRAMEBUFFER,screenFbo);glBindBuffer(GL_ARRAY_BUFFER,0);glBlendEquation(GL_FUNC_ADD);glBlendFunc(GL_ONE,GL_ZERO);glDepthFunc(GL_LESS);glCullFace(GL_BACK);glFrontFace(GL_CCW);glClipControl(GL_LOWER_LEFT,GL_NEGATIVE_ONE_TO_ONE);
   glColorMask(1,1,1,1);glDepthMask(1);glClearColor(0,0,0,0);glClearDepth(1);glDepthRange(0,1);glPolygonOffset(0,0);return;}
  for(int k=0;k<32;k++){glActiveTexture(GL_TEXTURE0+k);for(int j=0;j<4;j++)glBindTexture(lentT[j],A.u[k].t[j]);glBindSampler(k,A.u[k].s);}
  for(int k=0;k<9;k++)A.on[k]?glEnable(lentCaps[k]):glDisable(lentCaps[k]);
  glActiveTexture(A.unit);glUseProgram(A.prog);glBindVertexArray(A.vao);glBindFramebuffer(GL_READ_FRAMEBUFFER,A.rd);glBindFramebuffer(GL_DRAW_FRAMEBUFFER,A.dr);glBindBuffer(GL_ARRAY_BUFFER,A.ab);glBindBuffer(GL_UNIFORM_BUFFER,A.ub);glBlendEquationSeparate(A.bs[4],A.bs[5]);glBlendFuncSeparate(A.bs[0],A.bs[1],A.bs[2],A.bs[3]);
  glDepthFunc(A.df);glCullFace(A.cf);glFrontFace(A.ff);glClipControl(A.org,A.dep);glColorMask(A.mask[0],A.mask[1],A.mask[2],A.mask[3]);glDepthMask(A.dm);glClearColor(A.cc[0],A.cc[1],A.cc[2],A.cc[3]);glClearDepth(A.cd);glDepthRange(A.rg[0],A.rg[1]);glPolygonOffset(A.po[0],A.po[1]);
  glViewport(A.vp[0],A.vp[1],A.vp[2],A.vp[3]);glScissor(A.sc[0],A.sc[1],A.sc[2],A.sc[3]);});U;}
#undef i
#undef d
#undef o
#define E(name,js) {#js,f_##name},
static const struct{const char*js;JSCFunction*f;} table[]={
E(ActiveTexture,activeTexture) E(BlendEquation,blendEquation) E(BlendEquationSeparate,blendEquationSeparate) E(BlendFunc,blendFunc) E(BlendFuncSeparate,blendFuncSeparate) E(BlendColor,blendColor) E(Clear,clear) E(ClearColor,clearColor) E(ClearDepthf,clearDepth) E(ClearStencil,clearStencil) E(ClearBufferfi,clearBufferfi) E(ColorMask,colorMask) E(CullFace,cullFace) E(DepthFunc,depthFunc) E(DepthMask,depthMask) E(DepthRangef,depthRange) E(FrontFace,frontFace) E(PolygonOffset,polygonOffset) E(Scissor,scissor) E(Viewport,viewport) E(StencilFunc,stencilFunc) E(StencilMask,stencilMask) E(StencilOp,stencilOp) E(SampleCoverage,sampleCoverage) E(StencilFuncSeparate,stencilFuncSeparate) E(StencilOpSeparate,stencilOpSeparate) E(StencilMaskSeparate,stencilMaskSeparate)
E(GenerateMipmap,generateMipmap) E(TexParameteri,texParameteri) E(TexParameterf,texParameterf) E(TexStorage2D,texStorage2D) E(TexStorage3D,texStorage3D) E(BindBuffer,bindBuffer) E(BindBufferBase,bindBufferBase) E(BindBufferRange,bindBufferRange) E(BindTexture,bindTexture) E(BindRenderbuffer,bindRenderbuffer) E(BindTransformFeedback,bindTransformFeedback) E(BeginTransformFeedback,beginTransformFeedback) E(EndTransformFeedback,endTransformFeedback) E(BeginQuery,beginQuery) E(EndQuery,endQuery) E(UseProgram,useProgram) E(AttachShader,attachShader) E(DetachShader,detachShader) E(CompileShader,compileShader) E(LinkProgram,linkProgram) E(ValidateProgram,validateProgram)
E(RenderbufferStorage,renderbufferStorage) E(RenderbufferStorageMultisample,renderbufferStorageMultisample) E(FramebufferRenderbuffer,framebufferRenderbuffer) E(FramebufferTexture2D,framebufferTexture2D) E(FramebufferTextureLayer,framebufferTextureLayer) E(BlitFramebuffer,blitFramebuffer) E(CopyTexSubImage2D,copyTexSubImage2D) E(CopyTexSubImage3D,copyTexSubImage3D) E(CopyBufferSubData,copyBufferSubData) E(EnableVertexAttribArray,enableVertexAttribArray) E(DisableVertexAttribArray,disableVertexAttribArray) E(VertexAttribDivisor,vertexAttribDivisor) E(VertexAttribPointer,vertexAttribPointer) E(VertexAttribIPointer,vertexAttribIPointer) E(VertexAttrib4f,vertexAttrib4f) E(UniformBlockBinding,uniformBlockBinding) E(Flush,flush) E(Finish,finish) E(BindVertexArray,bindVertexArray) E(Enable,enable) E(Disable,disable) E(Hint,hint) E(LineWidth,lineWidth)
E(DrawArrays,drawArrays) E(DrawArraysInstanced,drawArraysInstanced) E(DrawElements,drawElements) E(DrawElementsInstanced,drawElementsInstanced) E(MultiDrawElements,multiDrawElementsWEBGL) E(MultiDrawArrays,multiDrawArraysWEBGL)
#define G(k) {"create" #k,f_Create##k},{"delete" #k,f_Delete##k},
G(Buffer) G(Texture) G(Renderbuffer) G(Framebuffer) G(VertexArray) G(TransformFeedback) G(Query) G(Program) G(Shader)
E(BindFramebuffer,bindFramebuffer) E(CheckFramebufferStatus,checkFramebufferStatus) E(DrawBuffers,drawBuffers) E(ReadBuffer,readBuffer) E(InvalidateFramebuffer,invalidateFramebuffer) E(ClearBufferfv,clearBufferfv) E(ClearBufferiv,clearBufferiv) E(ClearBufferuiv,clearBufferuiv) E(BufferData,bufferData) E(BufferSubData,bufferSubData) E(GetBufferSubData,getBufferSubData) E(PixelStorei,pixelStorei)
E(TexImage2D,_texImage2D) E(TexImage3D,_texImage3D) E(TexSubImage2D,_texSubImage2D) E(TexSubImage3D,_texSubImage3D) E(CompressedTexSubImage2D,compressedTexSubImage2D) E(CompressedTexSubImage3D,compressedTexSubImage3D) E(ReadPixels,readPixels) E(ShaderSource,shaderSource) E(GetShaderInfoLog,getShaderInfoLog) E(GetProgramInfoLog,getProgramInfoLog) E(GetShaderParameter,getShaderParameter) E(GetProgramParameter,getProgramParameter) E(GetShaderSource,getShaderSource) E(GetAttribLocation,getAttribLocation) E(BindAttribLocation,bindAttribLocation) E(GetUniformBlockIndex,getUniformBlockIndex) E(GetActiveUniformBlockParameter,getActiveUniformBlockParameter) E(GetUniformLocation,getUniformLocation) E(GetActiveAttrib,getActiveAttrib) E(GetActiveUniform,getActiveUniform) E(TransformFeedbackVaryings,transformFeedbackVaryings)
E(Uniform1i,uniform1i) E(Uniform1ui,uniform1ui) E(Uniform1f,uniform1f) E(Uniform2f,uniform2f) E(Uniform3f,uniform3f) E(Uniform4f,uniform4f) E(Uniform1fv,uniform1fv) E(Uniform2fv,uniform2fv) E(Uniform3fv,uniform3fv) E(Uniform4fv,uniform4fv) E(UniformMatrix2fv,uniformMatrix2fv) E(UniformMatrix3fv,uniformMatrix3fv) E(UniformMatrix4fv,uniformMatrix4fv)
E(GetQueryParameter,getQueryParameter) E(FenceSync,fenceSync) E(ClientWaitSync,clientWaitSync) E(DeleteSync,deleteSync) E(GetSyncParameter,getSyncParameter) E(GetError,getError) E(GetParameter,getParameter) E(GetInternalformatParameter,getInternalformatParameter)
E(Enablei,enableiOES) E(Disablei,disableiOES) E(BlendEquationi,blendEquationiOES) E(BlendFunci,blendFunciOES) E(BlendEquationSeparatei,blendEquationSeparateiOES) E(BlendFuncSeparatei,blendFuncSeparateiOES) E(ColorMaski,colorMaskiOES) E(ClipControl,clipControlEXT) E(Resize,_resize) E(Place,_place)
};
static const struct{const char*n;unsigned v;} constants[]={
#include "glconst.inc"
{"UNPACK_FLIP_Y_WEBGL",0x9240},{"UNPACK_PREMULTIPLY_ALPHA_WEBGL",0x9241},{"UNPACK_COLORSPACE_CONVERSION_WEBGL",0x9243},{"BROWSER_DEFAULT_WEBGL",0x9244},{"CONTEXT_LOST_WEBGL",0x9242},{"MAX_VARYING_VECTORS",GL_MAX_VARYING_VECTORS},
};
F(NextPicture);
void glInstall(JSContext*c,JSValue global){
 auto rt=JS_GetRuntime(c);JSClassDef def{};def.class_name="WebGLObject";JS_NewClassID(&objClass);JS_NewClass(rt,objClass,&def);JS_SetClassProto(c,objClass,JS_NewObject(c));
 JSClassDef s{};s.class_name="WebGLSync";JS_NewClassID(&syncClass);JS_NewClass(rt,syncClass,&s);JS_SetClassProto(c,syncClass,JS_NewObject(c));
 auto g=JS_NewObject(c);
 for(auto&e:table)JS_SetPropertyStr(c,g,e.js,JS_NewCFunction(c,e.f,e.js,0));
 for(auto&e:constants)JS_SetPropertyStr(c,g,e.n,JS_NewUint32(c,e.v));
 JS_SetPropertyStr(c,g,"_lend",JS_NewCFunction(c,f_Lend,"_lend",1));JS_SetPropertyStr(c,g,"nextPicture",JS_NewCFunction(c,f_NextPicture,"nextPicture",2));JS_SetPropertyStr(c,global,"nativeGL",g);
 ask([]{glGenVertexArrays(1,&emptyVao);glBindVertexArray(emptyVao);glGenFramebuffers(1,&screenFbo);glGenTextures(1,&screenTex);glGenRenderbuffers(1,&screenDepth);});
 JSValue size[2]={JS_NewInt32(c,screenW),JS_NewInt32(c,screenH)};f_Resize(c,global,2,size);
 // Rules that WebGL has switched on for good
 ask([]{glEnable(GL_PROGRAM_POINT_SIZE);glEnable(GL_PRIMITIVE_RESTART_FIXED_INDEX);glEnable(GL_TEXTURE_CUBE_MAP_SEAMLESS);glEnable(GL_FRAMEBUFFER_SRGB);});
}
// From here on everything runs on the graphics thread.
// The picture for the television: the game's canvas with the page over it. The renderer keeps track of the GL state, so this puts everything back.
static GLuint pageTex,pageProg,pageVao;static int pageW,pageH;
static void pageUpload(const uint8_t*p,uint32_t w,uint32_t h,uint32_t from,uint32_t to){
 GLint was,a,r,sr,sp,pbo;glGetIntegerv(GL_TEXTURE_BINDING_2D,&was);glGetIntegerv(GL_UNPACK_ALIGNMENT,&a);glGetIntegerv(GL_UNPACK_ROW_LENGTH,&r);glGetIntegerv(GL_UNPACK_SKIP_ROWS,&sr);glGetIntegerv(GL_UNPACK_SKIP_PIXELS,&sp);glGetIntegerv(GL_PIXEL_UNPACK_BUFFER_BINDING,&pbo);
 glBindBuffer(GL_PIXEL_UNPACK_BUFFER,0);glPixelStorei(GL_UNPACK_ALIGNMENT,4);glPixelStorei(GL_UNPACK_ROW_LENGTH,0);glPixelStorei(GL_UNPACK_SKIP_ROWS,0);glPixelStorei(GL_UNPACK_SKIP_PIXELS,0);
 if((int)w!=pageW||(int)h!=pageH){glDeleteTextures(1,&pageTex);glGenTextures(1,&pageTex);glBindTexture(GL_TEXTURE_2D,pageTex);glTexStorage2D(GL_TEXTURE_2D,1,GL_RGBA8,w,h);glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MIN_FILTER,GL_LINEAR);glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MAG_FILTER,GL_LINEAR);glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_WRAP_S,GL_CLAMP_TO_EDGE);glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_WRAP_T,GL_CLAMP_TO_EDGE);pageW=w;pageH=h;}
 glBindTexture(GL_TEXTURE_2D,pageTex);glTexSubImage2D(GL_TEXTURE_2D,0,0,from,w,to-from,GL_RGBA,GL_UNSIGNED_BYTE,p+(size_t)from*w*4);
 glBindTexture(GL_TEXTURE_2D,was);glPixelStorei(GL_UNPACK_ALIGNMENT,a);glPixelStorei(GL_UNPACK_ROW_LENGTH,r);glPixelStorei(GL_UNPACK_SKIP_ROWS,sr);glPixelStorei(GL_UNPACK_SKIP_PIXELS,sp);glBindBuffer(GL_PIXEL_UNPACK_BUFFER,pbo);
}
// ---- Pictures between two of the game's -------------------------------
// While the script works on the next picture, the last one is drawn again as it would look a little later: every point is put back in the world by its depth,
// the camera goes on as it went, and the player (or the car) goes with it. The page over it stays still. It is a guess, good for the few milliseconds it stands.
struct Look{bool ok=false,held=false;unsigned depth=0;double p[3]{},me[3]{};float m[9]{},proj[6]{},r=1;};
static Look asked,now_,was_;static double nowAt,step_=33;
#ifdef HOST
static const double longest=getenv("BETWEEN")?5000:120;
#else
static const double longest=120;
#endif
static GLuint midProg,keepProg,keepFbo,keepTex,keepCol,colFbo;static int colW,colH;static const int KW=960,KH=540;
long betweenCount;
F(NextPicture){Look l;uint8_t*b;size_t z;if(n<2||JS_IsNull(a[0])||!bytesOf(c,a[1],b,z)||z<25*8){put([]{asked.ok=false;});U;}
 auto v=(const double*)b;l.depth=O(n,a,0);l.ok=l.depth!=0;for(int k=0;k<9;k++)l.m[k]=(float)v[k];for(int k=0;k<3;k++)l.p[k]=v[9+k],l.me[k]=v[18+k];for(int k=0;k<6;k++)l.proj[k]=(float)v[12+k];l.r=(float)v[21];l.held=v[22]!=0;for(int k=0;k<22;k++)l.ok&=std::isfinite(v[k]);put([l]{asked=l;});U;}
static GLuint program(const char*fs){
 auto sh=[](GLenum t,const char*s){auto q=glCreateShader(t);glShaderSource(q,1,&s,0);glCompileShader(q);GLint ok;glGetShaderiv(q,GL_COMPILE_STATUS,&ok);if(!ok){char b[900];glGetShaderInfoLog(q,900,0,b);puts(b);}return q;};
 auto p=glCreateProgram();glAttachShader(p,sh(GL_VERTEX_SHADER,"#version 410 core\nout vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(v*2.-1.,0,1);}"));glAttachShader(p,sh(GL_FRAGMENT_SHADER,fs));glLinkProgram(p);return p;}
// The depth of the picture just shown, in metres and a quarter of a 4K picture a side: the game draws over its own soon after
static void keepDepth(){
 was_=now_;now_=asked;asked.ok=false;double t=clockms();if(nowAt)step_+=(std::clamp(t-nowAt,4.,longest)-step_)*.3;nowAt=t;
 if(!keepProg){keepProg=program("#version 410 core\nin vec2 v;out float o;uniform sampler2D t;uniform vec2 k;void main(){float d=texture(t,v).r;o=k.x*k.y/(k.y-d*(k.y-k.x));}");glGenTextures(1,&keepTex);glBindTexture(GL_TEXTURE_2D,keepTex);glTexStorage2D(GL_TEXTURE_2D,1,GL_R32F,KW,KH);for(GLenum q:{GL_TEXTURE_MIN_FILTER,GL_TEXTURE_MAG_FILTER})glTexParameteri(GL_TEXTURE_2D,q,GL_NEAREST);for(GLenum q:{GL_TEXTURE_WRAP_S,GL_TEXTURE_WRAP_T})glTexParameteri(GL_TEXTURE_2D,q,GL_CLAMP_TO_EDGE);glGenFramebuffers(1,&keepFbo);glBindFramebuffer(GL_DRAW_FRAMEBUFFER,keepFbo);glFramebufferTexture2D(GL_DRAW_FRAMEBUFFER,GL_COLOR_ATTACHMENT0,GL_TEXTURE_2D,keepTex,0);}
 GLint fb;glGetIntegerv(GL_DRAW_FRAMEBUFFER_BINDING,&fb);glBindFramebuffer(GL_DRAW_FRAMEBUFFER,keepFbo);glViewport(0,0,KW,KH);glUseProgram(keepProg);glBindVertexArray(emptyVao);glBindSampler(0,0);glBindTexture(GL_TEXTURE_2D,now_.depth);glUniform2f(glGetUniformLocation(keepProg,"k"),now_.proj[4],now_.proj[5]);glDrawArrays(GL_TRIANGLES,0,3);
 // and its colours: by the time they are wanted the game may be drawing over them
 if(!keepCol||colW!=shownW||colH!=shownH){if(keepCol)glDeleteTextures(1,&keepCol);if(!colFbo)glGenFramebuffers(1,&colFbo);colW=shownW;colH=shownH;glGenTextures(1,&keepCol);glBindTexture(GL_TEXTURE_2D,keepCol);glTexStorage2D(GL_TEXTURE_2D,1,GL_RGBA8,colW,colH);for(GLenum q:{GL_TEXTURE_MIN_FILTER,GL_TEXTURE_MAG_FILTER})glTexParameteri(GL_TEXTURE_2D,q,GL_LINEAR);for(GLenum q:{GL_TEXTURE_WRAP_S,GL_TEXTURE_WRAP_T})glTexParameteri(GL_TEXTURE_2D,q,GL_CLAMP_TO_EDGE);glBindFramebuffer(GL_DRAW_FRAMEBUFFER,colFbo);glFramebufferTexture2D(GL_DRAW_FRAMEBUFFER,GL_COLOR_ATTACHMENT0,GL_TEXTURE_2D,keepCol,0);}
 glBindFramebuffer(GL_DRAW_FRAMEBUFFER,colFbo);glBlitFramebuffer(0,0,colW,colH,0,0,colW,colH,GL_COLOR_BUFFER_BIT,GL_NEAREST);glBindFramebuffer(GL_DRAW_FRAMEBUFFER,presentTo);}
static void between(double at,int x,int y,int w,int h){
 if(!midProg)midProg=program(R"(#version 410 core
in vec2 v;out vec4 o;uniform sampler2D c,z;uniform mat3 M;uniform vec3 T,me,go,up;uniform vec4 P;uniform vec2 R;
vec2 to(vec2 s){float Z=texture(z,s).r;if(Z<R.y)return s;vec3 p=vec3((s*2.-1.+P.zw)/P.xy,-1.)*Z,d=p-me;
 float k=(1.-smoothstep(R.x*.75,R.x,length(d)))*smoothstep(-.95,-.8,dot(d,up));
 p=M*(p+go*k)+T;if(p.z>-.05)return s;return (P.xy*p.xy/-p.z-P.zw)*.5+.5;}
void main(){vec2 s=v;for(int i=0;i<4;i++)s+=v-to(s);o=vec4(texture(c,clamp(s,0.,1.)).rgb,1);})");
 // Axes of the camera as columns; the turn from the picture before to this one, done again by the part of the time that has gone
 const float*A=was_.m,*B=now_.m;float C[9];
 for(int k=0;k<9;k++)C[k]=B[k]+(B[k]-A[k])*(float)at;auto unit=[](float*q){float l=sqrtf(q[0]*q[0]+q[1]*q[1]+q[2]*q[2]);for(int k=0;k<3;k++)q[k]/=l;};
 auto dot=[](const float*p,const float*q){return p[0]*q[0]+p[1]*q[1]+p[2]*q[2];};unit(C+6);{float d=dot(C,C+6);for(int k=0;k<3;k++)C[k]-=C[6+k]*d;}unit(C);C[3]=C[7]*C[2]-C[8]*C[1];C[4]=C[8]*C[0]-C[6]*C[2];C[5]=C[6]*C[1]-C[7]*C[0];
 float M[9],T[3],me[3],go[3],up[3]={B[1],B[4],B[7]},dp[3],dm[3],mv[3];for(int k=0;k<3;k++){dp[k]=-(float)((now_.p[k]-was_.p[k])*at);dm[k]=(float)((now_.me[k]-was_.me[k])*at);mv[k]=(float)(now_.me[k]-now_.p[k]);}
 for(int q=0;q<3;q++){for(int r=0;r<3;r++)M[q*3+r]=dot(C+r*3,B+q*3);T[q]=dot(C+q*3,dp);me[q]=dot(B+q*3,mv);go[q]=dot(B+q*3,dm);}
 auto U3=[&](const char*n,const float*f){glUniform3fv(glGetUniformLocation(midProg,n),1,f);};
 glViewport(x,y,w,h);glUseProgram(midProg);glBindVertexArray(emptyVao);glUniformMatrix3fv(glGetUniformLocation(midProg,"M"),1,GL_FALSE,M);U3("T",T);U3("me",me);U3("go",go);U3("up",up);glUniform4f(glGetUniformLocation(midProg,"P"),now_.proj[0],now_.proj[1],now_.proj[2],now_.proj[3]);glUniform2f(glGetUniformLocation(midProg,"R"),now_.r,now_.held?1.1f:.0f);
 glUniform1i(glGetUniformLocation(midProg,"z"),1);GLint t1,s1;glActiveTexture(GL_TEXTURE1);glGetIntegerv(GL_TEXTURE_BINDING_2D,&t1);glGetIntegerv(GL_SAMPLER_BINDING,&s1);glBindSampler(1,0);glBindTexture(GL_TEXTURE_2D,keepTex);glActiveTexture(GL_TEXTURE0);glBindSampler(0,0);glBindTexture(GL_TEXTURE_2D,keepCol);glDrawArrays(GL_TRIANGLES,0,3);
 glActiveTexture(GL_TEXTURE1);glBindTexture(GL_TEXTURE_2D,t1);glBindSampler(1,s1);glActiveTexture(GL_TEXTURE0);betweenCount++;}
// How far on between the last picture and the one that is coming, or 0 when there is nothing to guess from: a cut, a menu, a view that stands still, or one that is long overdue
double glBetween(){if(!now_.ok||!was_.ok||!keepTex)return 0;GLint busy=0;glGetIntegerv(GL_TRANSFORM_FEEDBACK_ACTIVE,&busy);for(GLenum q:{GL_SAMPLES_PASSED,GL_ANY_SAMPLES_PASSED,GL_ANY_SAMPLES_PASSED_CONSERVATIVE,GL_TIME_ELAPSED})if(!busy)glGetQueryiv(q,GL_CURRENT_QUERY,&busy);if(busy)return 0; // in the middle of a count
 double d=0,e=0;for(int k=0;k<3;k++){d+=(now_.p[k]-was_.p[k])*(now_.p[k]-was_.p[k]);e+=(now_.me[k]-was_.me[k])*(now_.me[k]-was_.me[k]);}
 float turn=0;for(int k=0;k<9;k++)turn+=now_.m[k]*was_.m[k];if(d>36||e>36||turn<2.7f||memcmp(now_.proj,was_.proj,8)||(d<1e-6&&e<1e-6&&turn>2.999999f))return 0;double at=(clockms()-nowAt)/step_;return at>1.3?0:at;}
static void show(unsigned target,int w,int h,double at);
void glPresent(unsigned target,int w,int h){show(target,w,h,0);}
void glPresentBetween(unsigned target,int w,int h,double at){show(target,w,h,at);}
static void show(unsigned target,int w,int h,double at){presentTo=target;
 page_take(pageUpload);
 if(!pageProg){
  auto sh=[](GLenum t,const char*s){auto q=glCreateShader(t);glShaderSource(q,1,&s,0);glCompileShader(q);GLint ok;glGetShaderiv(q,GL_COMPILE_STATUS,&ok);if(!ok){char b[500];glGetShaderInfoLog(q,500,0,b);puts(b);}return q;};
  pageProg=glCreateProgram();glAttachShader(pageProg,sh(GL_VERTEX_SHADER,"#version 410 core\nout vec2 v;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}"));
  glAttachShader(pageProg,sh(GL_FRAGMENT_SHADER,"#version 410 core\nin vec2 v;out vec4 o;uniform sampler2D t;void main(){o=texture(t,v);}"));glLinkProgram(pageProg);glGenVertexArrays(1,&pageVao);}
 GLint prog,vao,unit,tex,rd,dr,vp[4],sam,bs[6];GLboolean mask[4];float cc[4];glGetFloatv(GL_COLOR_CLEAR_VALUE,cc);
 static const GLenum caps[]={GL_BLEND,GL_DEPTH_TEST,GL_CULL_FACE,GL_SCISSOR_TEST,GL_STENCIL_TEST,GL_FRAMEBUFFER_SRGB,GL_RASTERIZER_DISCARD,GL_POLYGON_OFFSET_FILL,GL_SAMPLE_ALPHA_TO_COVERAGE};bool was[9];
 glGetIntegerv(GL_CURRENT_PROGRAM,&prog);glGetIntegerv(GL_VERTEX_ARRAY_BINDING,&vao);glGetIntegerv(GL_ACTIVE_TEXTURE,&unit);glGetIntegerv(GL_READ_FRAMEBUFFER_BINDING,&rd);glGetIntegerv(GL_DRAW_FRAMEBUFFER_BINDING,&dr);glGetIntegerv(GL_VIEWPORT,vp);glGetBooleanv(GL_COLOR_WRITEMASK,mask);
 static const GLenum bn[]={GL_BLEND_SRC_RGB,GL_BLEND_DST_RGB,GL_BLEND_SRC_ALPHA,GL_BLEND_DST_ALPHA,GL_BLEND_EQUATION_RGB,GL_BLEND_EQUATION_ALPHA};for(int k=0;k<6;k++)glGetIntegerv(bn[k],bs+k);
 glActiveTexture(GL_TEXTURE0);glGetIntegerv(GL_TEXTURE_BINDING_2D,&tex);glGetIntegerv(GL_SAMPLER_BINDING,&sam);for(int k=0;k<9;k++)was[k]=glIsEnabled(caps[k]),glDisable(caps[k]);
 glColorMask(1,1,1,1);glBindFramebuffer(GL_READ_FRAMEBUFFER,screenFbo);glBindFramebuffer(GL_DRAW_FRAMEBUFFER,target);int L=lround(place[0]*w),T=lround(place[1]*h),W=lround(place[2]*w),H=lround(place[3]*h);if(W!=w||H!=h){glClearColor(.063f,.067f,.09f,1);glClear(GL_COLOR_BUFFER_BIT);}if(at>0)between(at,L,h-T-H,W,H);else{glBlitFramebuffer(0,0,shownW,shownH,L,h-T-H,L+W,h-T,GL_COLOR_BUFFER_BIT,shownW==W&&shownH==H?GL_NEAREST:GL_LINEAR);if(asked.ok)keepDepth();else now_.ok=false;}
 if(pageTex){glViewport(0,0,w,h);glUseProgram(pageProg);glBindVertexArray(pageVao);glBindTexture(GL_TEXTURE_2D,pageTex);glBindSampler(0,0);glEnable(GL_BLEND);glBlendEquation(GL_FUNC_ADD);glBlendFunc(GL_ONE,GL_ONE_MINUS_SRC_ALPHA);glDrawArrays(GL_TRIANGLES,0,3);}
 for(int k=0;k<9;k++)was[k]?glEnable(caps[k]):glDisable(caps[k]);
 glBlendEquationSeparate(bs[4],bs[5]);glBlendFuncSeparate(bs[0],bs[1],bs[2],bs[3]);glBindTexture(GL_TEXTURE_2D,tex);glBindSampler(0,sam);glActiveTexture(unit);glUseProgram(prog);glBindVertexArray(vao);glBindFramebuffer(GL_READ_FRAMEBUFFER,rd);glBindFramebuffer(GL_DRAW_FRAMEBUFFER,dr);glViewport(vp[0],vp[1],vp[2],vp[3]);glColorMask(mask[0],mask[1],mask[2],mask[3]);glClearColor(cc[0],cc[1],cc[2],cc[3]);
}
// Leaves the context as it was before the first page: none of the game's objects and the state a new one starts with
void glReset(){vaoNow=0;indexOf.assign(1,0);place[0]=place[1]=0;place[2]=place[3]=1;
 glFinish();glUseProgram(0);glBindVertexArray(0);glBindFramebuffer(GL_FRAMEBUFFER,0);glBindRenderbuffer(GL_RENDERBUFFER,0);glBindTransformFeedback(GL_TRANSFORM_FEEDBACK,0);
 for(GLenum t:{GL_ARRAY_BUFFER,GL_COPY_READ_BUFFER,GL_COPY_WRITE_BUFFER,GL_PIXEL_PACK_BUFFER,GL_PIXEL_UNPACK_BUFFER,GL_UNIFORM_BUFFER,GL_TRANSFORM_FEEDBACK_BUFFER})glBindBuffer(t,0);
 const GLuint top=1<<17;pageTex=pageProg=pageVao=0;midProg=keepProg=keepFbo=keepTex=keepCol=colFbo=0;now_=was_=asked=Look{};pageW=pageH=0;for(auto v:stocks)v->clear();queries.clear();for(auto&v:linked)v=0;
 for(GLuint k=1;k<top;k++){if(glIsTexture(k))glDeleteTextures(1,&k);if(glIsBuffer(k))glDeleteBuffers(1,&k);if(k<1<<15){if(glIsFramebuffer(k))glDeleteFramebuffers(1,&k);if(glIsRenderbuffer(k))glDeleteRenderbuffers(1,&k);if(glIsVertexArray(k))glDeleteVertexArrays(1,&k);if(glIsSampler(k))glDeleteSamplers(1,&k);if(glIsQuery(k))glDeleteQueries(1,&k);if(glIsTransformFeedback(k))glDeleteTransformFeedbacks(1,&k);if(glIsProgram(k))glDeleteProgram(k);else if(glIsShader(k))glDeleteShader(k);}}
 for(int u=0;u<32;u++){glActiveTexture(GL_TEXTURE0+u);for(GLenum t:{GL_TEXTURE_2D,GL_TEXTURE_3D,GL_TEXTURE_2D_ARRAY,GL_TEXTURE_CUBE_MAP})glBindTexture(t,0);glBindSampler(u,0);}glActiveTexture(GL_TEXTURE0);
 for(GLenum k:{GL_BLEND,GL_DEPTH_TEST,GL_CULL_FACE,GL_SCISSOR_TEST,GL_STENCIL_TEST,GL_RASTERIZER_DISCARD,GL_POLYGON_OFFSET_FILL,GL_SAMPLE_ALPHA_TO_COVERAGE,GL_SAMPLE_COVERAGE})glDisable(k);
 glColorMask(1,1,1,1);glDepthMask(1);glDepthFunc(GL_LESS);glDepthRange(0,1);glClearColor(0,0,0,0);glClearDepth(1);glClearStencil(0);glStencilMask(~0u);glStencilFunc(GL_ALWAYS,0,~0u);glStencilOp(GL_KEEP,GL_KEEP,GL_KEEP);glBlendFunc(GL_ONE,GL_ZERO);glBlendEquation(GL_FUNC_ADD);glBlendColor(0,0,0,0);glCullFace(GL_BACK);glFrontFace(GL_CCW);glPolygonOffset(0,0);glPixelStorei(GL_UNPACK_ALIGNMENT,4);glPixelStorei(GL_PACK_ALIGNMENT,4);glPixelStorei(GL_UNPACK_ROW_LENGTH,0);glPixelStorei(GL_UNPACK_SKIP_ROWS,0);glPixelStorei(GL_UNPACK_SKIP_PIXELS,0);glPixelStorei(GL_UNPACK_IMAGE_HEIGHT,0);glPixelStorei(GL_UNPACK_SKIP_IMAGES,0);
 flipY=premul=false;align=4;rowLength=skipRows=skipPixels=0;screenW=1920;screenH=1080;glStats={};while(glGetError()){}
}
