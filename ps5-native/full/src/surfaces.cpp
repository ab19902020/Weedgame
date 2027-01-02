// The materials of the world at console size. The game ships each as a picture of 512 by 512. Here every one becomes 2048 by 2048 for its colour (BC7, with its smaller sizes)
// and 1024 by 1024 for its relief (normal in r and g, roughness in b, height in a), made while the title starts.
// The three bricks are laid anew, course by course, on the grid the game's own wall shader counts bricks by: 75 mm a course, 225 mm a brick. The colours are those of the game's pictures.
// The others keep their picture; fine grain of the same picture is added at the sizes the picture cannot hold.
#include <cmath>
#include <pthread.h>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <vector>
#include <algorithm>
namespace{
constexpr int A=2048,N=1024,P=512;
typedef float f;
inline uint32_t hash(int x,int y,int s){uint32_t h=(uint32_t)x*374761393u^(uint32_t)y*668265263u^(uint32_t)s*2246822519u;h=(h^h>>13)*1274126177u;h=(h^h>>15)*2654435769u;return h^h>>16;}
inline f rnd(int x,int y,int s){return hash(x,y,s)*(1.f/4294967296.f);}
inline f sm(f t){return t*t*(3-2*t);}
inline f step(f a,f b,f x){f t=(x-a)/(b-a);t=t<0?0:t>1?1:t;return sm(t);}
inline f mix(f a,f b,f t){return a+(b-a)*t;}
// noise that repeats after p cells
inline f noise(f x,f y,int p,int s){int i=(int)std::floor(x),j=(int)std::floor(y);f u=sm(x-i),v=sm(y-j);auto m=[p](int k){k%=p;return k<0?k+p:k;};int a=m(i),b=m(i+1),c=m(j),d=m(j+1);return mix(mix(rnd(a,c,s),rnd(b,c,s),u),mix(rnd(a,d,s),rnd(b,d,s),u),v);}
inline f fbm(f u,f v,int p,int oct,int s,f keep=.5f){f a=1,t=0,n=0;for(int k=0;k<oct;k++){t+=a*noise(u*p,v*p,p,s+k);n+=a;a*=keep;p*=2;}return t/n;}
inline uint8_t byte(f v){return v<=0?0:v>=255?255:(uint8_t)(v+.5f);}
// bicubic reading of a picture that repeats
struct Pic{const uint8_t*d;int w,h;
 f at(int x,int y,int k)const{x%=w;y%=h;if(x<0)x+=w;if(y<0)y+=h;return d[(y*w+x)*4+k];}
 void get(f u,f v,f*o)const{f x=u*w-.5f,y=v*h-.5f;int i=(int)std::floor(x),j=(int)std::floor(y);f a=x-i,b=y-j;auto wt=[](f t,f*c){f q=t*t,r=q*t;c[0]=.5f*(-r+2*q-t);c[1]=.5f*(3*r-5*q+2);c[2]=.5f*(-3*r+4*q+t);c[3]=.5f*(r-q);};f p[4],q[4];wt(a,p);wt(b,q);
  for(int k=0;k<3;k++){f s=0;for(int n=0;n<4;n++){f r=0;for(int m=0;m<4;m++)r+=p[m]*at(i+m-1,j+n-1,k);s+=q[n]*r;}o[k]=s;}}};
// what is left of a picture when its soft part is taken away
std::vector<f> grain(const Pic&p,int r){int w=p.w,h=p.h;std::vector<f> t(w*h*3),o(w*h*3);f n=1.f/(2*r+1);
 for(int k=0;k<3;k++){for(int y=0;y<h;y++){f s=0;for(int i=-r;i<=r;i++)s+=p.at(i,y,k);for(int x=0;x<w;x++){t[(y*w+x)*3+k]=s*n;s+=p.at(x+r+1,y,k)-p.at(x-r,y,k);}}
  for(int x=0;x<w;x++){f s=0;auto T=[&](int y){y%=h;if(y<0)y+=h;return t[(y*w+x)*3+k];};for(int i=-r;i<=r;i++)s+=T(i);for(int y=0;y<h;y++){o[(y*w+x)*3+k]=p.at(x,y,k)-s*n;s+=T(y+r+1)-T(y-r);}}}
 return o;}
// BC7, mode 6: two colours of 7 bits and one shared lowest bit each, sixteen steps between them
struct Bits{uint8_t*o;int n=0;void put(uint32_t v,int c){while(c--){o[n>>3]|=(v&1)<<(n&7);v>>=1;n++;}}};
void block(const uint8_t*px,uint8_t*out){
 f m[4]={},c[4][4]={};for(int i=0;i<16;i++)for(int k=0;k<4;k++)m[k]+=px[i*4+k]/16.f;
 for(int i=0;i<16;i++)for(int a=0;a<3;a++)for(int b=a;b<3;b++)c[a][b]+=(px[i*4+a]-m[a])*(px[i*4+b]-m[b]);
 c[1][0]=c[0][1];c[2][0]=c[0][2];c[2][1]=c[1][2];
 f v[3]={c[0][0]+1,c[1][1]+1,c[2][2]+1};for(int q=0;q<4;q++){f w[3];for(int a=0;a<3;a++)w[a]=c[a][0]*v[0]+c[a][1]*v[1]+c[a][2]*v[2];f l=std::sqrt(w[0]*w[0]+w[1]*w[1]+w[2]*w[2]);if(l<1e-6f)break;for(int a=0;a<3;a++)v[a]=w[a]/l;}
 f l=std::sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]);for(f&x:v)x/=l;f lo=1e9,hi=-1e9;for(int i=0;i<16;i++){f d=0;for(int k=0;k<3;k++)d+=(px[i*4+k]-m[k])*v[k];lo=std::min(lo,d);hi=std::max(hi,d);}
 {f e=(hi-lo)*.02f;lo+=e;hi-=e;}int e[2][4],pb[2]={1,1};for(int s=0;s<2;s++){f t=s?hi:lo;f q[4];for(int k=0;k<3;k++)q[k]=m[k]+v[k]*t;q[3]=255;
  for(int k=0;k<4;k++){int z=(int)std::lround((q[k]-1)/2);e[s][k]=z<0?0:z>127?127:z;}}
 static const int W[16]={0,4,9,13,17,21,26,30,34,38,43,47,51,55,60,64};f a[3],b[3],d[3],dd=0;for(int k=0;k<3;k++){a[k]=e[0][k]*2+1;b[k]=e[1][k]*2+1;d[k]=b[k]-a[k];dd+=d[k]*d[k];}
 int ix[16];for(int i=0;i<16;i++){f t=0;if(dd>0){for(int k=0;k<3;k++)t+=(px[i*4+k]-a[k])*d[k];t/=dd;}int q=(int)std::lround(t*15);ix[i]=q<0?0:q>15?15:q;}(void)W;
 if(ix[0]>7){for(int k=0;k<4;k++)std::swap(e[0][k],e[1][k]);for(int&q:ix)q=15-q;}
 memset(out,0,16);Bits w{out};w.put(64,7);for(int k=0;k<4;k++){w.put(e[0][k],7);w.put(e[1][k],7);}w.put(pb[0],1);w.put(pb[1],1);w.put(ix[0],3);for(int i=1;i<16;i++)w.put(ix[i],4);}
// the rows of a picture, shared among four threads
template<class T>void rows(int n,T work){struct Part{T*w;int from,to;};Part p[4];pthread_t t[4];bool on[4]={};auto go=[](void*q)->void*{auto p=(Part*)q;for(int y=p->from;y<p->to;y++)(*p->w)(y);return nullptr;};
 for(int i=0;i<4;i++){p[i]={&work,n*i/4,n*(i+1)/4};on[i]=i<3&&!pthread_create(&t[i],nullptr,go,&p[i]);if(!on[i])go(&p[i]);}for(int i=0;i<4;i++)if(on[i])pthread_join(t[i],nullptr);}
struct Brick{f face[4][3],mortar[3],rough,gap,wear,burnt,dark;};
// colours 0..255 as in the pictures; gap in metres
const Brick BRICKS[3]={
 {{{122,80,68},{108,68,60},{132,90,74},{94,62,58}},{150,143,132},.82f,.0105f,.35f,.10f,.5f},
 {{{116,70,54},{130,78,58},{92,56,48},{72,55,52}},{112,100,84},.84f,.010f,.7f,.24f,.6f},
 {{{176,140,104},{190,152,112},{158,116,86},{144,122,98}},{186,174,148},.86f,.011f,.55f,.13f,.5f}};
constexpr f TILE=1.8f;constexpr int ROWS=24,COLS=8;
struct Point{f c[3],h,r;};
Point brick(const Brick&B,int s,f u,f v){f x=u*TILE,y=v*TILE;
 // edges are not ruled lines: the clay was cut by wire and the mortar struck by hand
 f wob=(fbm(u,v,64,3,s+5)-.5f)*.0042f,wo2=(fbm(u,v,64,3,s+9)-.5f)*.0042f;int r=(int)std::floor(y/.075f);f off=(r&1)*.1125f;int row=((r%ROWS)+ROWS)%ROWS,q=(int)std::floor((x+off)/.225f),col=((q%COLS)+COLS)%COLS;
 f bx=x+off-(q+.5f)*.225f,by=y-(r+.5f)*.075f;f id=rnd(col,row,s),i2=rnd(col,row,s+1),i3=rnd(col,row,s+2),i4=rnd(col,row,s+3);
 by+=bx*(i3-.5f)*.012f;f hx=.1125f-B.gap*.5f-(i2-.5f)*.0026f,hy=.0375f-B.gap*.5f-(i4-.5f)*.0018f,R=.0045f+.004f*i3;
 f dx=std::fabs(bx+wob)-hx+R,dy=std::fabs(by+wo2)-hy+R,out=std::sqrt(std::max(dx,0.f)*std::max(dx,0.f)+std::max(dy,0.f)*std::max(dy,0.f))+std::min(std::max(dx,dy),0.f)-R;
 // chips at the arrises
 f chip=fbm(u,v,96,3,s+13);out+=step(.66f,.8f,chip)*.006f*B.wear;
 f in=step(.0008f,-.0014f,out),round=step(.0f,-.0075f,out);
 f big=fbm(u,v,24,4,s+20),mid=fbm(u,v,128,3,s+24),fine=fbm(u,v,512,2,s+28,.7f);
 Point p;f w=id*3.999f;int a=(int)w;const f*c0=B.face[a],*c1=B.face[(a+1)&3];f t=i2*.55f,lum=.86f+.3f*i4;
 // one end or the middle of a brick that lay close to the fire
 f fire=i3<B.burnt?step(.25f,.6f,big+.25f*(i4-.3f)):0,creas=std::fabs(noise(u*192+big*5,v*24*8+mid*2,192,s+31)-.5f);
 f lime=step(.63f,.78f,fbm(u+.37f,v+.11f,32,4,s+40))*.34f*B.wear;
 for(int k=0;k<3;k++){f z=mix(c0[k],c1[k],t)*lum;z*=1+(big-.5f)*.34f+(mid-.5f)*.36f+(fine-.5f)*.34f;z*=1-.16f*step(.05f,0,creas);z=mix(z,z*.36f+14,fire*B.dark*1.3f);z=mix(z,B.mortar[k]*1.04f,lime);
  // dirt sits in the corner between brick and mortar
  z*=.8f+.2f*round;f j=B.mortar[k]*(.80f+.24f*fbm(u,v,256,3,s+50,.65f)+.14f*(fbm(u,v,16,2,s+54)-.5f)*2);j*=.72f+.28f*step(0.f,.0045f,out);p.c[k]=mix(j,z,in);}
 f pit=step(.74f,.88f,fbm(u+.2f,v+.7f,256,2,s+60));for(f&z:p.c)z*=1-.2f*pit*in;
 f face=.9f+(i4-.5f)*.09f+(big-.5f)*.07f+(mid-.5f)*.05f+(fine-.5f)*.05f-pit*.15f-(1-round)*.16f-.05f*step(.05f,0,creas),joint=.30f+.11f*(fbm(u,v,256,3,s+50,.65f)-.5f)*2+.06f*(fbm(u,v,16,2,s+54)-.5f);
 p.h=mix(joint,face,in);p.r=mix(.95f,B.rough+(big-.5f)*.12f-fire*.25f,in);return p;}
}
// Gives one piece of memory: the colour (all sizes, one after another), then the relief (N by N by 4). a and n are the game's own pictures, P by P by 4. free() it.
size_t surfaceSize(){size_t t=(size_t)N*N*4;for(int w=A;w;w/=2){size_t b=(w+3)/4;t+=b*b*16;}return t;}
uint8_t*surfaceMake(int layer,const uint8_t*ap,int aw,int ah,const uint8_t*np,int nw,int nh){
 auto out=(uint8_t*)calloc(1,surfaceSize());std::vector<uint8_t> c((size_t)A*A*4,255);if(!out)return nullptr;uint8_t*relief=out+surfaceSize()-(size_t)N*N*4;
 if(layer>=5&&layer<=7){const auto&B=BRICKS[layer-5];int s=layer*101;std::vector<f> H((size_t)A*A),R((size_t)N*N),rough((size_t)A*A);
  rows(A,[&](int y){for(int x=0;x<A;x++){auto p=brick(B,s,(x+.5f)/A,(y+.5f)/A);for(int k=0;k<3;k++)c[((size_t)y*A+x)*4+k]=byte(p.c[k]);H[(size_t)y*A+x]=p.h;rough[(size_t)y*A+x]=p.r;}});
  for(int y=0;y<A;y++)for(int x=0;x<A;x++)R[(size_t)(y/2)*N+x/2]+=rough[(size_t)y*A+x]*.25f;
  f k=.011f/(2*TILE/A);// 11 mm from the deepest joint to the face
  for(int y=0;y<N;y++)for(int x=0;x<N;x++){f gx=0,gy=0,h=0;for(int j=0;j<2;j++)for(int i=0;i<2;i++){int X=x*2+i,Y=y*2+j;auto at=[&](int a,int b){return H[(size_t)(b&(A-1))*A+(a&(A-1))];};gx+=at(X+1,Y)-at(X-1,Y);gy+=at(X,Y+1)-at(X,Y-1);h+=at(X,Y);}
   gx*=-k*.25f;gy*=-k*.25f;f l=1/std::sqrt(1+gx*gx+gy*gy);auto o=relief+((size_t)y*N+x)*4;o[0]=byte(127.5f+127.5f*gx*l);o[1]=byte(127.5f+127.5f*gy*l);o[2]=byte(R[(size_t)y*N+x]*255);o[3]=byte(h*.25f*255);}
 }else{Pic a{ap,aw,ah},n{np,nw,nh};auto ga=grain(a,5),gn=grain(n,5);
  // how much grain each kind takes: a lot for what is made of little stones, little for smooth sheets
  static const f G[20]={.75f,.5f,.5f,.5f,.7f,0,0,0,.55f,.8f,.5f,.45f,.6f,.25f,.8f,.6f,.7f,.45f,.5f,.7f};const f g=G[layer];
  auto more=[](const std::vector<f>&q,int w,int h,f u,f v,int k){f x=u*w,y=v*h;int i=(int)std::floor(x),j=(int)std::floor(y);f s=x-i,t=y-j;auto at=[&](int a,int b){return q[((size_t)((b%h+h)%h)*w+(a%w+w)%w)*3+k];};return mix(mix(at(i,j),at(i+1,j),s),mix(at(i,j+1),at(i+1,j+1),s),t);};
  for(int y=0;y<A;y++)for(int x=0;x<A;x++){f u=(x+.5f)/A,v=(y+.5f)/A,o[3];a.get(u,v,o);for(int k=0;k<3;k++)c[((size_t)y*A+x)*4+k]=byte(o[k]+g*(more(ga,aw,ah,u*4+.13f,v*4+.41f,k)*.8f+more(ga,aw,ah,u*2+.61f,v*2+.27f,k)*.35f));}
  for(int y=0;y<N;y++)for(int x=0;x<N;x++){f u=(x+.5f)/N,v=(y+.5f)/N,o[3];n.get(u,v,o);auto q=relief+((size_t)y*N+x)*4;for(int k=0;k<3;k++)q[k]=byte(o[k]+g*(k<2?.9f:.5f)*more(gn,nw,nh,u*2+.61f,v*2+.27f,k));q[3]=255;}
 }
 uint8_t*o=out;int w=A;std::vector<f> lin(256);for(int i=0;i<256;i++)lin[i]=std::pow(i/255.f,2.2f);
 for(;;){int b=(w+3)/4;for(int y=0;y<b;y++)for(int x=0;x<b;x++){uint8_t px[64];for(int j=0;j<4;j++)for(int i=0;i<4;i++)memcpy(px+(j*4+i)*4,&c[((size_t)std::min(y*4+j,w-1)*w+std::min(x*4+i,w-1))*4],4);block(px,o);o+=16;}
  if(w==1)break;
  int h=w/2;for(int y=0;y<h;y++)for(int x=0;x<h;x++)for(int k=0;k<4;k++){if(k==3){c[((size_t)y*h+x)*4+3]=255;continue;}f s=0;for(int j=0;j<2;j++)for(int i=0;i<2;i++)s+=lin[c[((size_t)(y*2+j)*w+x*2+i)*4+k]];c[((size_t)y*h+x)*4+k]=byte(std::pow(s*.25f,1/2.2f)*255);}w=h;}
 return out;}
#ifdef SURFACE_TEST
#include <cstdio>
// surfaces <layer> <a.rgba> <n.rgba> <out>: the made colour and relief, for a look at them
int main(int,char**v){auto rd=[](const char*p){auto f=fopen(p,"rb");auto b=(uint8_t*)malloc(P*P*4);if(fread(b,1,P*P*4,f)){}fclose(f);return b;};auto a=rd(v[2]),n=rd(v[3]);auto o=surfaceMake(atoi(v[1]),a,P,P,n,P,P);auto q=fopen(v[4],"wb");fwrite(o,1,surfaceSize(),q);fclose(q);}
#endif
