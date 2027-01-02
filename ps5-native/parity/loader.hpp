// One thread reads and unpacks map tiles. The main thread alone touches the GPU and the tile list.
#include <pthread.h>
static pthread_mutex_t loadLock=PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t loadWake=PTHREAD_COND_INITIALIZER;
static Index loadWant{};static Built*loadDone=nullptr;
static bool loadBusy=false,loadThread=false;
static int streamed=0,stalled=0; // tiles brought in by the thread and in place, for the log and the tests
static void* loadLoop(void*){
 pthread_mutex_lock(&loadLock);
 for(;;){
  while(!loadWant.off)pthread_cond_wait(&loadWake,&loadLock);
  Index k=loadWant;loadWant={};
  pthread_mutex_unlock(&loadLock);
  Built*b=decode(k);
  pthread_mutex_lock(&loadLock);
  loadDone=b;
 }
}
static void loaderStart(){
 pthread_attr_t a;pthread_attr_init(&a);pthread_attr_setstacksize(&a,1024*1024);
 pthread_t th;loadThread=pthread_create(&th,&a,loadLoop,nullptr)==0;
 if(loadThread)pthread_detach(th);
 pthread_attr_destroy(&a);printf("Tile loader %s\n",loadThread?"ready":"unavailable, loading in place");
}
static bool within(const Index&k,int x,int z,int r){return abs(k.x-x)<=r&&abs(k.z-z)<=r;}
static Tile* freeTile(int x,int z){
 for(auto&t:tiles)if(!t.key.off)return &t;
 // Nothing free: give up the tile furthest from the player, and only one outside the ring.
 Tile*far=nullptr;int best=1;
 for(auto&t:tiles){int d=abs(t.key.x-x)>abs(t.key.z-z)?abs(t.key.x-x):abs(t.key.z-z);if(d>best){best=d;far=&t;}}
 if(far)unload(*far);
 return far;
}
static void place12(Built*b,int x,int z){
 Tile*t=within(b->tile.key,x,z,1)&&!lookup(b->tile.key.x,b->tile.key.z)?freeTile(x,z):nullptr;
 if(t)install(*t,b);else{delete[]b->base;delete[]b->extra;delete b;}
}
// Bring the map up to date around p. With wait, everything is in place on return (a new game or a jump).
static void stream(Point p,bool wait=false){
 int x=cell(p.x),z=cell(p.z);
 if(loadThread){
  pthread_mutex_lock(&loadLock);
  Built*b=loadDone;loadDone=nullptr;
  pthread_mutex_unlock(&loadLock);
  if(b){loadBusy=false;streamed++;place12(b,x,z);if(!wait&&lookup(x,z))return;} // at most one upload in a frame
 }
 const Index*next=nullptr;float best=1e9f;
 for(int j=z-1;j<=z+1;j++)for(int i=x-1;i<=x+1;i++){
  if(lookup(i,j))continue;
  const Index*k=findTile(i,j);if(!k)continue;
  bool here=i==x&&j==z;
  if(wait||here||!loadThread){
   Tile*t=freeTile(x,z);check(t,"tile slots");
   rtc_flush(gpu);install(*t,decode(*k));if(!wait)stalled++;continue;
  }
  float d=hypotf(i*256+128-p.x,j*256+128-p.z);
  if(d<best){best=d;next=k;}
 }
 if(next&&!loadBusy){
  pthread_mutex_lock(&loadLock);loadWant=*next;loadBusy=true;
  pthread_cond_signal(&loadWake);pthread_mutex_unlock(&loadLock);
 }
}
