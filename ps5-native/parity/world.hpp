extern "C" int uncompress(unsigned char*,unsigned long*,const unsigned char*,unsigned long);
struct District{char name[48];Point p,q;};
struct Race{char name[48];int n,laps,prize,circuit;Point line[5000];};
struct Index{int x,z,off,len;};
struct Lane{int n;Point p[16];float y[16];};
struct Tile{
 Index key;Mesh mesh,extra;float y[4225];Lane lanes[16];int n;
 unsigned char map[512*512];
};
// pread keeps the two map files usable from the loading thread and the main thread.
static void takeAt(int file,void*data,size_t n,long long at){
 char*p=(char*)data;
 while(n){ssize_t r=pread(file,p,n,at);check(r>0,"map truncated");p+=r;n-=r;at+=r;}
}
#include "detail.hpp"
static int countyFD;
static Tile tiles[9];
static Index indexMap[7000];
static District zones[256];
static Race races[32];
static int numTiles,numZones,numRaces;
static Mesh cal,cars[10],citizens[12],zed[3],plane,marker;
static Mesh load(){
 unsigned n;take(&n,4);check(n<=200000&&n%3==0,"model");
 Vertex *v=new Vertex[n];take(v,n*16);auto m=upload(v,n);delete[] v;return m;
}
static const Index* findTile(int x,int z){
 // indexMap is sorted once after loading.
 int a=0,b=numTiles-1;
 while(a<=b){
  int m=(a+b)/2;const Index&k=indexMap[m];
  if(k.x==x&&k.z==z)return &k;
  if(k.x<x||(k.x==x&&k.z<z))a=m+1;else b=m-1;
 }
 return nullptr;
}
static int order12(const void*a,const void*b){
 auto p=(const Index*)a,q=(const Index*)b;return p->x!=q->x?(p->x<q->x?-1:1):p->z!=q->z?(p->z<q->z?-1:1):0;
}
static int cell(float x){return int(floorf(x/256));}
static Tile* lookup(int x,int z){
 for(auto &t:tiles)if(t.key.off&&t.key.x==x&&t.key.z==z)return &t;
 return nullptr;
}
static float terrain(Tile &t,float x,float z){
 x=fminf(63.999f,fmaxf(0,x/4));z=fminf(63.999f,fmaxf(0,z/4));
 float *a=t.y+int(x)+65*int(z);x-=int(x);z-=int(z);
 if(x+z<=1)return a[0]+(a[1]-a[0])*x+(a[65]-a[0])*z;
 return a[66]+(a[65]-a[66])*(1-x)+(a[1]-a[66])*(1-z);
}
#include "surface.hpp"
static bool clearAt(Point p,int r){
 int i=cell(p.x),j=cell(p.z);Tile*t=lookup(i,j);
 if(!t)return false;
 int x=int((p.x-i*256)*2),z=int((p.z-j*256)*2);
 for(int y=z-r;y<=z+r;y++)for(int u=x-r;u<=x+r;u++){
  if(y<0||u<0||y>=512||u>=512)continue;
  int c=t->map[y*512+u];if((c==8&&!onDeck(p,.5f))||(c==255&&!onDeck(p,3)))return false;
 }
 return true;
}
static void unload(Tile&t){
 if(!t.key.off)return;
 rtc_free(t.extra.resource);t.extra={};rtc_free(t.mesh.resource);t.mesh={};t.key={};
}
// A tile ready for upload. Built away from the frame, so crossing a boundary does not stop the game.
struct Built{Tile tile;Vertex*base,*extra;int nbase,nextra;};
static Built* decode(Index key){
 static const int packed=1024*1024,plain=2*1024*1024,most=250000;
 auto out=new Built();Tile&t=out->tile;t.mesh={};t.extra={};
 auto compressed=new unsigned char[packed],buf=new unsigned char[plain];
 check(key.len>0&&key.len<packed,"tile index");
 takeAt(countyFD,compressed,key.len,key.off);unsigned long len=plain;
 check(uncompress(buf,&len,compressed,key.len)==0,"tile inflate");
 delete[]compressed;
 size_t at=0;
 auto get=[&](void*p,size_t n){check(at+n<=len,"tile length");memcpy(p,buf+at,n);at+=n;};
 t.key=key;
 float base;get(&base,4);
 for(float &h:t.y){uint16_t v;get(&v,2);h=base+.01f*v;}
 get(t.map,sizeof t.map);
 get(&t.n,4);check(t.n>=0&&t.n<=16,"lanes");
 for(int i=0;i<t.n;i++){Lane &l=t.lanes[i];get(&l.n,4);check(l.n>=3&&l.n<=16,"lane");get(l.p,l.n*8);for(int j=0;j<l.n;j++)l.y[j]=pointY(t,l.p[j]);}
 auto vertices=new Vertex[most];int n=0;
 auto vert=[&](float x,float y,float z,int c){
  check(n<most,"tile geometry");vertices[n++]={x,y,z,{uint8_t(c>>16),uint8_t(c>>8),uint8_t(c),255}};
 };
 for(int z=0;z<64;z++)for(int x=0;x<64;x++){
  auto grid=[&](int i,int j){vert(i*4,t.y[i+65*j],j*4,0);};
  grid(x,z);grid(x,z+1);grid(x+1,z);grid(x+1,z);grid(x,z+1);grid(x+1,z+1);
 }
 int trees;get(&trees,4);check(trees>=0&&trees<=610,"tree count");
 for(int i=0;i<trees;i++){
  float x,z,h;get(&x,4);get(&z,4);get(&h,4);float y=terrain(t,x,z);
  bool lamp=h==0;if(lamp)h=6;
  for(int k=0;k<4;k++){
   float a=k*1.5707963f,b=a+1.5707963f,r=lamp?.08f:.2f;
   float dx=cosf(a),dz=sinf(a),ex=cosf(b),ez=sinf(b);
   int c=lamp?0x44474a:0x604634;
   vert(x+dx*r,y,z+dz*r,c);vert(x+ex*r,y,z+ez*r,c);vert(x,y+h,z,c);
   r=lamp?.23f:h*.35f;c=lamp?0xffdc93:(i%2?0x486333:0x386142);
   float mid=y+h*(lamp?.97f:.59f);
   for(float m:{1.05f,lamp?.91f:.31f}){
    vert(x+dx*r,mid,z+dz*r,c);vert(x+ex*r,mid,z+ez*r,c);vert(x,y+h*m,z,c);
   }
  }
 }
 auto detail=findDetail(key);check(detail,"missing detailed tile");int original=n;
 int faces;get(&faces,4);check(faces>=0&&faces<71000,"buildings");
 int colors[]={0xd6b897,0xa25541,0xcb8768,0xd8d2bc,0x645e5c};
 for(int i=0;i<faces;i++){
  int16_t f[10];get(f,20);check(f[9]>=20&&f[9]<=24,"material");
  for(int k=0;k<9;k+=3)vert(.02f*f[k],.02f*f[k+1],.02f*f[k+2],colors[f[9]-20]);
  if(f[9]==24||f[1]!=f[4])continue;
  float x=f[0]*.04f,z=f[2]*.04f,dx=f[3]*.04f-x,dz=f[5]*.04f-z;
  int steps=int(hypotf(dx,dz))+1;
  for(int j=0;j<=steps;j++){
   int u=int(x+dx*j/steps),v=int(z+dz*j/steps);
   if(u>=0&&u<512&&v>=0&&v<512&&t.map[v*512+u]!=12)t.map[v*512+u]=255;
  }
 }
 check(at==len,"tile remainder");
 delete[]buf;
 out->base=vertices;out->nbase=original;out->nextra=0;out->extra=scenery(*detail,out->nextra);
 return out;
}
static void install(Tile&t,Built*b){
 t=b->tile;
 t.mesh=upload(b->base,b->nbase,t.map);
 if(b->nextra)t.extra={rtc_add(gpu,b->extra,b->nextra,atlas,768,288,false)};
 delete[]b->base;delete[]b->extra;delete b;
}
#include "loader.hpp"
static int nearest(Point p){
 int k=0;for(int i=1;i<numZones;i++)if(distance(zones[i].p,p)<distance(zones[k].p,p))k=i;return k;
}
static float bearing(Point p,Point q){return atan2f(q.x-p.x,p.z-q.z);}
static Point along(Lane &l,float t,float &a){
 t=fmodf(t,l.n*2-2);bool back=t>l.n-1;if(back)t=l.n*2-2-t;
 int j=int(fminf(t,l.n-2));Point p=l.p[j],q=l.p[j+1];a=bearing(p,q)+(back?3.14159f:0);
 return {p.x+(q.x-p.x)*(t-j),p.z+(q.z-p.z)*(t-j)};
}
