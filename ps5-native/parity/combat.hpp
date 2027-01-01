// Swarm loadout for native Outbreak. Source dimensions in metres and time in seconds.
struct Weapon {
 const char*name;
 int capacity,rpm,damage,pellets;
 float reload,range,spread,fov,sensitivity,kick,head;
 bool automatic;
};
#include "stats.hpp"
static constexpr int weaponCount=sizeof(arsenal)/sizeof(Weapon);
static Mesh weapons[weaponCount];
static int reloadSerial,shotKind,reloadKind;
static bool lineOfSight(Point from,float height,Point to,float end){
 float length=distance(from,to);
 int n=1+int(length*5);
 for(int i=1;i<n;i++){
  float t=float(i)/n;
  Point p={from.x+(to.x-from.x)*t,from.z+(to.z-from.z)*t};
  int x=cell(p.x),z=cell(p.z);
  auto tile=lookup(x,z);
  if(!tile||tile->map[int((p.z-z*256)*2)*512+int((p.x-x*256)*2)]==255)return false;
  if(ground(p)>height+(end-height)*t)return false;
 }
 return true;
}
struct Combat {
 int available=weaponCount;int selected=0;bool wheel=false;
 int index=0,mag[weaponCount]={},reserve[weaponCount]={};
 float wait=0,loading=0,aim=0,kick=0,marker=0;
 bool headshot=false,trigger=false;
 unsigned seed=87;
 const Weapon& spec()const{return arsenal[index];}
 void reset(){
  *this=Combat{};
  for(int i=0;i<weaponCount;i++){mag[i]=arsenal[i].capacity;reserve[i]=3*mag[i];}
 }
 float random(){
  seed=1664525u*seed+1013904223u;
  return (seed>>8)*(1.f/16777216.f);
 }
 void reload(){
  if(loading>0||!reserve[index]||mag[index]==spec().capacity)return;
  loading=spec().reload;reloadKind=index;reloadSerial++;
 }
 void selectWeapon(int next){
  if(index==next)return;
  index=next;loading=0;wait=.20f;
 }
 bool radial(unsigned b,unsigned press,float x,float y){
  if(!wheel){
   if(!(press&0x100))return false;
   selected=index;wheel=true;
  }
  if(press&(8|0x2000)){wheel=false;return true;}
  if(!(b&0x100)){wheel=false;selectWeapon(selected);return true;}
  if(x*x+y*y>.18f){
   int sector=int(roundf(atan2f(x,-y)*weaponCount/6.2831853f));
   int slot=(sector+weaponCount)%weaponCount;if(slot<available)selected=slot;
  }else{
   int step=((press&32)!=0)-((press&128)!=0);
   selected=(selected+available+step)%available;
  }
  return true;
 }
 void controls(float dt,unsigned b,unsigned press,bool enabled){
  marker=fmaxf(0,marker-dt);kick*=expf(-dt*12);
  wait=fmaxf(-dt,wait-dt);
  aim+=((enabled&&(b&0x400)?1.f:0.f)-aim)*(1-expf(-dt*18));
  trigger=false;
  if(!enabled){loading=0;return;}
  int dir=((press&32)!=0)-((press&128)!=0);
  if(dir){selectWeapon((index+available+dir)%available);return;}
  if(loading>0){
   loading=fmaxf(0,loading-dt);
   if(!loading){
    int n=spec().capacity-mag[index];if(n>reserve[index])n=reserve[index];
    mag[index]+=n;reserve[index]-=n;
   }
   return;
  }
  if((press&64)||!mag[index]){reload();return;}
  if(wait>0||!((spec().automatic?b:press)&0x800))return;
  wait=(spec().automatic&&!(press&0x800)?wait:0)+60.f/spec().rpm;
  trigger=true;mag[index]--;shotKind=index;shotSerial++;
 }
 void shoot(Point player,float height,float yaw,float pitch,Enemy* enemies,int& kills,bool original=false){
  if(!trigger)return;
  const Weapon&w=spec();
  for(int pellet=0;pellet<w.pellets;pellet++){
   float radius=sqrtf(random())*w.spread*(1-.5f*aim),angle=random()*6.283185f;
   float a=yaw+cosf(angle)*radius,slope=tanf(pitch-kick+sinf(angle)*radius);
   float nearest=w.range;Enemy* victim=nullptr;bool head=false;
   for(int i=0;i<36;i++){
    Enemy&e=enemies[i];if(e.hp<=0)continue;
    float dx=e.p.x-player.x,dz=e.p.z-player.z;
    float d=dx*sinf(a)-dz*cosf(a);
    if(d<=0||d>=nearest)continue;
    float side=fabsf(dx*cosf(a)+dz*sinf(a));
    if(side>.36f)continue;
    float y=height-d*slope,rel=y-ground(e.p);
    if(rel<0||rel>1.86f||(rel>1.48f&&side>.19f))continue;
    if(!lineOfSight(player,height,e.p,y))continue;
    nearest=d;victim=&e;head=rel>1.48f;
   }
   if(victim){
    if(original)strike8(int(victim-enemies),yaw,w.damage,head,false);
    else victim->hp-=int(w.damage*(head?w.head:1.f)+.5f);
    if(victim->hp<=0){victim->hp=0;kills++;}
    marker=.15f;headshot=head;
   }
  }
  kick=fminf(.065f,kick+w.kick);
 }
};
