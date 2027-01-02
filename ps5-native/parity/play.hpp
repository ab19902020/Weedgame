#ifndef HOST
extern "C" struct tm* localtime_r(const time_t *stamp,struct tm *out){
 auto p=localtime(stamp);if(!p)return nullptr;*out=*p;return out;
}
#endif
struct Actor{Point p;float angle,spin;int type;float y=0;};
struct Enemy{Point p;float angle;int hp;int type=0,role=0;float phase=0;int skin=0,clip=0;float animTime=0;};
struct Drop8{Point p;int kind;};
struct SwarmState{
 int wave,down,goal,score,combo,best,heads,bosses,kills,weapon,weather;
 float hp,armour,gap,power,hour;
 int count,items,explosions,frag,fill[7];
 Enemy enemies[36];Drop8 loot[7];
} sw;
static JSValue tickSwarm,hitSwarm;
static int capacity(int);

struct Flight{Point p;float y,angle,pitch,bank;bool visible,hit;};
static Actor traffic[24],people[40];
static int nc,np;
#include "traffic.hpp"
static Flight jet;
static float target,delay,boost,rush,range87;
static Point noise;
static char feed[112];static float ttl;
static JSContext *cx;
#include "drive10.hpp"
static JSValue update,stepCar;
static JSValue road10(JSContext*c,JSValueConst,int argc,JSValueConst*argv){
 if(argc!=5)return JS_FALSE;
 double data[5];
 for(int i=0;i<5;i++)if(JS_ToFloat64(c,&data[i],argv[i])<0||!isfinite(data[i]))return JS_FALSE;
 Point p={float(data[0]),float(data[1])};
 float h=float(data[2])+1.57079633f,l=data[3]*.42f,w=data[4]*.39f;
 for(float fore:{-l,0.f,l}){
  Point mid=offset(p,h,fore);
  for(float side:{-w,0.f,w})if(!clearAt(offset(mid,h+1.57079633f,side),0))return JS_FALSE;
 }
 return JS_TRUE;
}
static void message(const char *s){snprintf(feed,sizeof feed,"%s",s);ttl=4;}
static JSValue bridge(JSContext*c,JSValueConst,int argc,JSValueConst*argv,int op){
 float v[8]={};
 if(op==0){const char*s=JS_ToCString(c,argv[0]);if(s){message(s);JS_FreeCString(c,s);}return JS_UNDEFINED;}
 for(int i=0;i<argc&&i<8;i++){double d=0;JS_ToFloat64(c,&d,argv[i]);v[i]=float(d);}
 Point p={v[0],v[1]};int k=int(v[0]);
 if(op==1)return JS_NewFloat64(c,argc>2&&isfinite(v[2])?ground(p,v[2]):ground(p));
 if(op==2)return JS_NewBool(c,clearAt(p,4));
 if(op==3&&k>=0&&k<nc)traffic[k].spin=4;
 if(op==4&&k>=0&&k<nc){
  Actor &a=traffic[k];float d[]={a.p.x,ground(a.p,a.y),a.p.z,a.angle-1.5707963f,a.spin>0?0.f:8.f};
  return JS_NewFloat64(c,d[int(v[1])%5]);
 }
 if(op==5)jet={{v[0],v[2]},v[1],v[3],v[4],v[5],true,v[6]!=0};
 if(op==6){target=v[0];delay=v[1];boost=v[2];rush=v[3];noise={v[4],v[5]};range87=v[6];}
 if(op==7)return JS_NewBool(c,clearAt(p,v[2]>.36f?1:0));
 if(op==8)return JS_NewInt32(c,capacity(k));
 if(op==9)sw.explosions++;
 if(op==10){
  sw.wave=k;sw.down=v[1];sw.goal=v[2];sw.score=v[3];sw.combo=v[4];sw.best=v[5];sw.heads=v[6];sw.bosses=v[7];
 }
 if(op==11){
  sw.hp=v[0];sw.armour=v[1];sw.kills=v[2];sw.gap=v[3];sw.power=v[4];sw.weapon=v[5];sw.hour=v[6];sw.weather=v[7];
 }
 if(op==15&&k>=0&&k<36){
  sw.enemies[k].skin=int(v[1]);sw.enemies[k].clip=int(v[2]);sw.enemies[k].animTime=v[3];
 }
 if(op==12&&k>=0&&k<36){
  sw.enemies[k]={{v[1],v[2]},v[3],int(ceilf(v[4])),int(v[5]),int(v[6]),v[7],sw.enemies[k].skin,sw.enemies[k].clip,sw.enemies[k].animTime};sw.count=k+1;
 }
 if(op==13&&sw.items<7)sw.loot[sw.items++]={p,int(v[2])};
 if(op==14&&k>=0&&k<7)sw.fill[k]=int(v[1]);
 if(op==14&&k==7)sw.frag=3;
 return JS_UNDEFINED;
}
static void result(JSValue a){
 if(JS_IsException(a)){
  auto e=JS_GetException(cx);const char*s=JS_ToCString(cx,e);fprintf(stderr,"dev87 %s\n",s?s:"error");check(false,"incident controller");
 }
 JS_FreeValue(cx,a);
}
#include "race.hpp"
static void initJS(){
 JSRuntime *rt=JS_NewRuntime();check(rt,"QuickJS");JS_SetMemoryLimit(rt,64*1024*1024);cx=JS_NewContext(rt);check(cx,"JS context");
 const char* fn[]={"notice","height","free","spin","traffic","jet","difficulty","clear8","capacity8","boom8","state8","vitals8","foe8","loot8","refill8","pose8"};
 JSValue root=JS_GetGlobalObject(cx);
 JS_SetPropertyStr(cx,root,"loaded12",JS_NewCFunction(cx,loaded12,"loaded12",2));
 JS_SetPropertyStr(cx,root,"land12",JS_NewCFunction(cx,land12,"land12",2));
 JS_SetPropertyStr(cx,root,"lane11",JS_NewCFunction(cx,lane11,"lane11",0));
 JS_SetPropertyStr(cx,root,"move11",JS_NewCFunction(cx,move11,"move11",8));
 JS_SetPropertyStr(cx,root,"road10",JS_NewCFunction(cx,road10,"road10",5));
 result(JS_Eval(cx,drivingSource,sizeof drivingSource-1,"drive10.js",JS_EVAL_TYPE_GLOBAL));
 stepCar=JS_GetPropertyStr(cx,root,"drive10");raceBind(root);
 for(int i=0;i<16;i++)JS_SetPropertyStr(cx,root,fn[i],JS_NewCFunctionMagic(cx,bridge,fn[i],1,JS_CFUNC_generic_magic,i));
 unsigned n;take(&n,4);check(n<64000,"controller size");char*src=new char[n+1];take(src,n);src[n]=0;
 result(JS_Eval(cx,src,n,"incidents87.js",JS_EVAL_TYPE_GLOBAL));delete[]src;
 tickSwarm=JS_GetPropertyStr(cx,root,"tick8");hitSwarm=JS_GetPropertyStr(cx,root,"hit8");
 update=JS_GetPropertyStr(cx,root,"update");JS_FreeValue(cx,root);
}
static float random01(){static uint32_t state=34129;state=state*1664525u+1013904223u;return (state>>8)/16777216.f;}
static float engineRate;static int shotSerial,beeps;
static const char *modes[]={"Free roam","Race","Open-world outbreak","Endless Swarm"};
static const char *garage[]={"Compact","Coupe","Hatch","Minivan","Offroad","Pickup","Saloon","Sport","SUV","Estate"};
static void invoke8(JSValue fn,std::initializer_list<float> vals){
 JSValue args[12];int n=0;
 for(auto x:vals)args[n++]=JS_NewFloat64(cx,x);
 result(JS_Call(cx,fn,JS_UNDEFINED,n,args));
 for(int i=0;i<n;i++)JS_FreeValue(cx,args[i]);
}
static void strike8(int slot,float yaw,float dmg,bool head,bool melee){
 invoke8(hitSwarm,{float(slot),yaw,dmg,float(head),float(melee)});
}
#include "combat.hpp"
static int capacity(int i){return i>=0&&i<weaponCount?arsenal[i].capacity:3;}
struct Game{
 float carY=0,nose=0,bank=0,chaseDist=7.55f,chaseTilt=.235f,chaseY=0,damage=0;
 float dents[4]{};bool airborne=false;
 bool resetCar=true;
 float revs=900,limitRPM=6500,slip=0,grip=1,steering=0;
 int gear=1;
 void drive(float dt,float gas,float side,float look,bool handbrake){
  int cover=coverAt(vehicle);
  standing(vehicle,carY);float grade=(ground(offset(vehicle,heading,1.5f),carY)-ground(offset(vehicle,heading,-1.5f),carY))/3;
  const float inputs[]={float(model),vehicle.x,vehicle.z,heading,dt,gas,side,float(handbrake),float(cover),grade,float(mode==1),float(resetCar)};
  JSValue args[12];
  for(int i=0;i<12;i++)args[i]=JS_NewFloat64(cx,inputs[i]);
  JSValue output=JS_Call(cx,stepCar,JS_UNDEFINED,12,args);
  for(auto a:args)JS_FreeValue(cx,a);
  if(JS_IsException(output)){result(output);return;}
  float values[23];
  for(int i=0;i<23;i++){
   JSValue value=JS_GetPropertyUint32(cx,output,i);double number;
   check(JS_ToFloat64(cx,&number,value)==0&&isfinite(number),"drive output");
   JS_FreeValue(cx,value);values[i]=float(number);
  }
  JS_FreeValue(cx,output);
  resetCar=false;vehicle={values[0],values[1]};heading=remainderf(values[2],6.28318531f);
  speed=values[3];gear=int(values[4]);revs=values[5];limitRPM=values[6];slip=values[7];
  if(values[8]>6){message("Impact");speak9(1,4);}
  carY=values[11];standing(vehicle,carY);nose=values[12];bank=values[13];airborne=values[14]>0;
  chaseDist=values[15];chaseTilt=values[16];chaseY=values[17];damage=values[18];memcpy(dents,values+19,sizeof dents);
  steering=values[9];grip=values[10];yaw=heading+look*1.62f;
 }
 bool phone=false;
 int app=0,channel=0;
 float voiceDelay=0;
 void speak9(int group,float delay){
  if(voiceDelay<=0){media.speak=group;voiceDelay=delay;}
 }
 void phoneInput(unsigned press){
  if(press&(0x2000|8|0x100000)){phone=false;return;}
  if(press&0x100)app=(app+2)%3;
  if(press&0x200)app=(app+1)%3;
  int dir=(press&32?1:0)-(press&128?1:0);
  int step=(press&64?1:0)-(press&16?1:0);
  if(app==0){
   channel=(channel+7+step)%7;
   if(press&0x4000)media.station=channel==6?-1:channel;
   if(dir&&media.station>=0)media.skip=dir;
   if(press&0x8000)media.station=-1;
  }else if(app==1){
   selected=(selected+numZones+step+dir*10)%numZones;
   if(press&0x4000){phone=false;mapOpen=true;}
   if(press&0x8000)waypoint=-1;
  }else{
   int v=media.volume+dir;
   media.volume=v<0?0:v>10?10:v;
   if(press&0x4000)media.muted=!media.muted;
   if(dir||(press&0x4000)){save.volume=media.volume;save.muted=media.muted;saveDirty=true;}
  }
 }
 struct Walker9{int x,z,lane;Point p;float angle,panic,idle;bool active;};
 Walker9 locals[40]{};
 void walk9(Tile&t,int i,Point p,float a,float dt){
  Walker9 *w=nullptr,*slot=nullptr;
  for(auto&v:locals){
   if(!v.active){slot=&v;continue;}
   if(v.x==t.key.x&&v.z==t.key.z&&v.lane==i){w=&v;break;}
  }
  if(!w){
   if(!slot||distance(player,p)>100||!clearAt(p,0))return;
   w=slot;*w={t.key.x,t.key.z,i,p,a,0,0,true};
  }
  float d=distance(player,w->p);
  if(d>115){w->active=false;return;}
  if((attack&&d<7)||(driving&&fabsf(speed)>5&&d<8)){
   if(w->panic<=0)speak9(5,3);
   w->panic=3;
  }
  w->panic=fmaxf(0,w->panic-dt);
  float speed9=1.55f;
  if(w->panic>0){a=bearing(player,w->p);speed9=4.3f;}
  else if(!driving&&d<2.8f){
   a=bearing(w->p,player);speed9=0;
   if(w->idle<=0)speak9(4,7);
   w->idle=4;
  }else{
   w->idle=fmaxf(0,w->idle-dt);
   if(d<9&&!driving&&voiceDelay<=0)speak9(6,14);
   if(distance(w->p,p)>1)a=bearing(w->p,p);
   if(distance(w->p,p)<.25f)speed9=0;
  }
  for(float turn:{0.f,.85f,-.85f,1.65f,-1.65f}){
   Point q=offset(w->p,a+turn,speed9*dt);
   if(!clearAt(q,0)||distance(q,vehicle)<1.4f)continue;
   bool blocked=false;
   for(int j=0;j<nc;j++)if(distance(q,traffic[j].p)<1.6f)blocked=true;
   for(int j=0;j<np;j++)if(distance(q,people[j].p)<.58f)blocked=true;
   if(!blocked){w->p=q;w->angle=a+turn;break;}
  }
  people[np++]={w->p,w->angle,speed9,(i+abs(t.key.x))%12,laneY(t.lanes[i],w->p)};
 }
 Combat gun;int counted=0;
 Point grenade{};float fuse=0,flash=0;int frags=0;
 void swarmStep(float dt){
  bool explode=fuse>0&&fuse<=dt;
  fuse=fmaxf(0,fuse-dt);flash=fmaxf(0,flash-dt);
  if(explode){sw.explosions++;flash=.3f;}
  sw.items=sw.count=0;
  invoke8(tickSwarm,{dt,player.x,ground(player),player.z,hp,float(gun.index),1.f/fmaxf(dt,.001f),float(explode),grenade.x,grenade.z});
  hp=sw.hp;kills=sw.kills;
  for(int i=0;i<36;i++)enemies[i]=i<sw.count?sw.enemies[i]:Enemy{};
  gun.available=sw.wave<weaponCount?sw.wave:weaponCount;
  if(gun.index!=sw.weapon)gun.selectWeapon(sw.weapon);
  for(int i=0;i<weaponCount;i++)if(sw.fill[i]){
   gun.mag[i]=sw.fill[i];if(gun.index==i)gun.loading=0;sw.fill[i]=0;
  }
  if(sw.frag){frags=sw.frag;sw.frag=0;}
  if(hp<=0){
   done=true;engineRate=0;
   if(sw.wave>save.swarmWave||(sw.wave==save.swarmWave&&sw.score>save.swarmScore)){save.swarmWave=sw.wave;save.swarmScore=sw.score;saveDirty=true;}
   saveWrite();
  }
 }
 float pitch=0;
 float eyeHeight()const{return crouch&&!driving?1.12f:1.59f;}
 bool sight()const{return mode>=2&&!driving&&!attack&&!done&&(camera==2||gun.aim>.1f);}

 Point player,vehicle;
 float yaw,heading,speed,phase,step,hp,spawn,clock;
 int prevMode,prevRace,prevZone,prevModel;bool prevNight;int mode,zone,race,model,lap,next,kills,row,camera;
 bool crouch=false;int attack=0;float elapsed=0;bool struck=false;
 bool solo=false,prevSolo=false;int earned=0;bool newBest=false;
 bool menu,driving,done,night,title=true,help=false;int choice=0,selected=0,zoom=2,waypoint=-1;bool mapOpen=false;
 unsigned last;
 Enemy enemies[36];
 void start(){
  resetCar=true;gear=1;revs=900;limitRPM=6500;grip=1;slip=steering=0;
  phone=false;voiceDelay=2;media.car=mode==1;
  for(auto &v:locals)v={};
  sw={};frags=0;fuse=flash=0;
  gun.reset();pitch=0;rig.reset();crouch=false;attack=0;elapsed=0;
  Race &r=races[race];District &d=zones[zone];
  player=mode==1?r.line[0]:d.p;
  Point q=mode==1?r.line[1]:d.q;
  if(mode!=1&&zone==0){player={-7276.6343f,-2393.721f};q={-7270,-2393.16f};}
  yaw=heading=bearing(player,q);stream(player,true);check(lookup(cell(player.x),cell(player.z)),"spawn tile");
  driving=mode==1;vehicle=driving?player:offset(player,yaw,3);
  standing(player,groundTop(player));carY=ground(vehicle);chaseY=carY+1;chaseDist=7.55f;chaseTilt=.235f;
  memset(dents,0,sizeof dents);nose=bank=damage=0;airborne=false;
  for(auto &w:wreck)w={};
  raceStop();
  if(mode==1){
   float g[4];check(numbers(callRace(gridRace,{double(race),double(solo)}),g,4)==4,"race grid");
   player=vehicle={g[0],g[1]};yaw=heading=g[2];stream(player,true);standing(vehicle,g[3]);carY=ground(vehicle);chaseY=carY+1;
   drive(1/60.f,0,0,0,false);raceStart(race,model,solo);raceTick(0,false);
  }
  memset(laneKey,0,sizeof laneKey);
  earned=0;newBest=false;mapOpen=false;waypoint=-1;clock=speed=step=spawn=0;hp=100;next=1;lap=1;kills=0;done=menu=false;
  for(auto &e:enemies)e={};
  for(auto &c:traffic)c={};
  jet={};ttl=0;nc=np=0;
  if(mode==3){result(JS_Eval(cx,"start8()",8,"swarm",JS_EVAL_TYPE_GLOBAL));swarmStep(0);}
  if(mode==2)result(JS_Eval(cx,"begin()",7,"start",JS_EVAL_TYPE_GLOBAL));
 }
 void population(float dt){
  int prior[24];int priorCount=nc;memcpy(prior,laneKey,sizeof prior);
  Wreck11 old[24];memcpy(old,wreck,sizeof old);memset(wreck,0,sizeof wreck);
  nc=np=0;
  if(mode==1)return; // dev-87 clears the roads for its race venues
  for(auto &w:locals)if(w.active&&(!lookup(w.x,w.z)||distance(w.p,player)>115))w.active=false;
  for(auto&t:tiles)if(t.key.off)for(int i=0;i<t.n;i++){
   Lane &l=t.lanes[i];float a;
   Point p=along(l,phase*.96f+i*1.7f,a);
   if(nc<24&&distance(player,p)<170){
    // File offsets can exceed signed 32 bits after scaling. Use tile coordinates instead.
    int id=1+i+16*((t.key.x+1024)*2048+t.key.z+1024);
    Actor candidate={offset(p,a-1.57f,1.3f),a,0,(i+abs(t.key.z))%10,laneY(l,p)};
    bool existing=false;
    for(int j=0;j<24;j++)if(old[j].id==id){
     wreck[nc]=old[j];existing=true;break;
    }
    auto &car=traffic[nc];
    if(!existing&&distance(candidate.p,vehicle)<5){
     bool tracked=false;
     for(int j=0;j<priorCount;j++)if(prior[j]==id)tracked=true;
     if(!driving||!tracked)continue;
    }
    if(laneKey[nc]==id&&car.spin>0){
     car.spin=fmaxf(0,car.spin-dt);car.angle+=dt*car.spin;
     candidate=car;
    }
    laneKey[nc]=id;lanePose[nc]=candidate;
    car=existing?wreck[nc].pose:candidate;
    nc++;
   }
   if(mode>=2||np>=40)continue;
   p=along(l,phase*.18f+i*2.1f,a);p=offset(p,a+1.57f,4);
   walk9(t,i,p,a,dt);
  }
 }
 void outbreak(float dt){
  jet.visible=false;
  float data[]={dt,player.x,ground(player),player.z,yaw-1.5708f,hp,float(nc)};
  JSValue args[7];for(int i=0;i<7;i++)args[i]=JS_NewFloat64(cx,data[i]);
  result(JS_Call(cx,update,JS_UNDEFINED,7,args));for(auto v:args)JS_FreeValue(cx,v);
  int living=0;for(auto&e:enemies)living+=e.hp>0;
  if((spawn-=dt)<=0&&living<target)for(auto&e:enemies)if(e.hp<=0){
   Point p=offset(player,random01()*6.28f,14+random01()*14);
   if(clearAt(p,1)){e={p,0,68};spawn=delay;break;}
  }
  gun.shoot(player,ground(player)+eyeHeight(),yaw,pitch,enemies,kills);
  for(auto&e:enemies)if(e.hp>0){
   float d=distance(e.p,player);
   if(d>110){e.hp=0;continue;}
   if(driving&&d<2.3f&&fabsf(speed)>4){e.hp=0;kills++;continue;}
   Point dest=range87&&d>7&&distance(noise,e.p)<range87?noise:player;
   e.angle=bearing(e.p,dest);
   if(d<1.45f)hp=fmaxf(0,hp-dt*(driving?3:11));
   else for(float turn:{0.f,1.f,-1.f}){
    Point p=offset(e.p,e.angle+turn,dt*(rush?4.1f:1.45f+boost*10));
    if(clearAt(p,0)){e.p=p;break;}
   }
  }
  if(hp<=0){done=true;engineRate=0;}
 }
 void tick(float dt,float forward,float side,float look,float gas,unsigned buttons,float vertical=0){
  unsigned press=buttons&~last;last=buttons;
  if(saveDirty&&(mode!=1||done||menu||phone))saveWrite(); // never mid race
  if(title){
   if(help){if(press&(8|0x2000|0x4000))help=false;return;}
   if(press&16)choice=(choice+2)%3;
   if(press&64)choice=(choice+1)%3;
   if(press&0x4000){
    if(choice==2)help=true;
    else {title=false;if(choice==1){menu=true;prevMode=mode;prevZone=zone;prevRace=race;prevModel=model;prevNight=night;prevSolo=solo;}}
   }
   return;
  }
  if(phone){phoneInput(press);return;}
  if(!mapOpen&&!menu&&!done&&!gun.wheel&&(press&16)){
   phone=true;engineRate=0;channel=media.station<0?0:media.station.load();
   selected=waypoint>=0?waypoint:nearest(player);return;
  }
  if(mapOpen){
   if(press&(8|0x2000|0x100000)){mapOpen=false;return;}
   int d=(press&64?1:0)-(press&16?1:0)+(press&32?10:0)-(press&128?10:0);
   selected=(selected+numZones+d)%numZones;
   if((press&0x100)&&zoom>0)zoom--;
   if((press&0x200)&&zoom<4)zoom++;
   if(press&0x8000){waypoint=-1;mapOpen=false;}
   if(press&0x4000){waypoint=selected;mapOpen=false;}
   return;
  }
  if(mode>=2&&!menu&&!done&&!driving&&!attack&&gun.radial(buttons,press,look,vertical))return;
  if(!menu&&!done&&(press&0x100000)){mapOpen=true;selected=waypoint>=0?waypoint:nearest(player);engineRate=0;return;}
  if(press&8){if(menu){mode=prevMode;race=prevRace;zone=prevZone;model=prevModel;night=prevNight;solo=prevSolo;}else{prevSolo=solo;prevMode=mode;prevRace=race;prevZone=zone;prevModel=model;prevNight=night;}menu=!menu;engineRate=0;return;}
  if(menu){
   if(press&16)row=(row+5)%6;
   if(press&64)row=(row+1)%6;
   int dir=(press&32?1:0)-(press&128?1:0);
   if(row==0)mode=(mode+4+dir)%4;
   if(row==1){
    if(mode==1)race=(race+numRaces+dir)%numRaces;
    else zone=(zone+numZones+dir*(buttons&0x400?10:1))%numZones;
   }
   if(row==2&&mode!=3)model=(model+10+dir)%10;
   if(row==3&&mode!=3&&dir)night=!night;
   if(row==4&&mode==1&&dir)solo=!solo;
   if(press&0x4000){save.model=model;saveDirty=true;start();}
   return;
  }
  if(done){if(press&0x4000)start();else if(hp<=0)rig.animate(7,dt,1,0);return;}
  float before=hp;int heads=sw.heads;bool wasDriving=driving;voiceDelay-=dt;
  if(press&4){camera=(camera+1)%3;save.camera=camera;saveDirty=true;}
  if(!attack&&(press&0x1000)&&mode!=1&&mode!=3){
   if(driving&&!airborne&&fabsf(speed)<4){
    for(float a:{1.57f,-1.57f,3.14f}){
     Point out=offset(vehicle,heading+a,2.6f);if(clearAt(out,1)){player=out;standing(out,ground(out,carY+.3f));resetCar=true;driving=false;speed=0;break;}
    }
   }else if(!driving&&distance(player,vehicle)<4.2f&&fabsf(refY-carY)<2.5f){driving=true;player=vehicle;yaw=heading;standing(vehicle,carY);}
  }
  media.car=driving;
  if(!wasDriving&&driving){voiceDelay=0;speak9(0,4);}
  bool melee=press&(0x2000|0x8000);
  gun.controls(dt,buttons,press,mode>=2&&!driving&&!attack&&!melee);
  float sensitivity=1.f+(gun.spec().sensitivity-1)*gun.aim;
  pitch=fminf(1.04f,fmaxf(-1.04f,pitch+vertical*dt*2.6f*sensitivity));
  if(driving){
   crouch=false;attack=0;
   bool held=mode==1&&rc.state==0;
   drive(dt,held?0:gas,side,look,held||(buttons&0x8000));
   if(mode==1){
    if((press&64)&&rc.state==1){
     float g[4];if(numbers(callRace(resetRace,{}),g,4)==4){vehicle={g[0],g[1]};carY=g[3];yaw=heading=g[2];speed=0;drive(.001f,0,0,0,false);message("Back on the road");}
    }
    raceTick(dt,press&0x2000);
   }
   player=vehicle;
  }else{
   yaw+=look*dt*2.75f*sensitivity;
   if((press&2)&&!attack)crouch=!crouch;
   if(!attack&&(press&(0x2000|0x8000))){
    attack=(press&0x8000)?6:5;elapsed=0;struck=false;crouch=false;
   }
   bool running=gun.aim<.1f&&!crouch&&(buttons&0x4000);
   float d=dt*(attack?0.f:crouch?1.12f:running?6.f:1.85f)/fmaxf(1,hypotf(forward,side));
   auto old=player;
   Point to=offset(offset(player,yaw,forward*d),yaw+1.5708f,side*d);
   if(clearAt(to,1)&&(mode==3||distance(to,vehicle)>1.35f)){step+=distance(to,player)*4;player=to;standing(to,ground(to,refY));}
   float moved=distance(old,player);bool walking=moved>.0005f;
   int clip=attack?attack:crouch?(walking?4:3):walking?(running?2:1):0;
   float rate=attack?2.2f:walking?fmaxf(.3f,moved/(dt*(crouch?1.12f:running?6.f:1.85f))):1;
   rig.animate(clip,dt,rate,walking?atan2f(side,forward):0);
   if(attack){
    elapsed+=dt*rate;
    if(!struck&&elapsed>=(attack==5?.46f:.86f)){
     struck=true;
     if(mode>=2){
      Enemy*target=nullptr;float limit=attack==6?2.2f:1.65f;
      for(auto&e:enemies)if(e.hp>0&&distance(player,e.p)<limit&&cosf(bearing(player,e.p)-yaw)>.55f){
       bool clear=true;float a=bearing(player,e.p),len=distance(player,e.p);
       for(float r=.2f;r<len;r+=.2f)if(!clearAt(offset(player,a,r),0))clear=false;
       if(clear){limit=len;target=&e;}
      }
      if(target&&mode==3)strike8(int(target-enemies),yaw,attack==6?68:34,false,true);
      else if(target){target->hp-=attack==6?68:34;if(target->hp<=0){target->hp=0;kills++;}}
     }
    }
    if(elapsed>=(rig.clips[attack].frames-1)/30.f)attack=0;
   }
  }
  if(waypoint>=0&&distance(player,zones[waypoint].p)<14)waypoint=-1;phase+=dt;clock+=dt;ttl-=dt;stream(player);population(dt);
  engineRate=driving?.55f+1.48f*fminf(1,revs/fmaxf(1,limitRPM)):0;
  if(mode==1){
   int shown=rc.state==0?int(ceilf(-rc.t)):0;
   if(rc.state==0&&shown<=3&&shown!=counted){counted=shown;beeps++;}
   if(rc.state==1&&counted){counted=0;beeps+=16;message("Go");}
   lap=rc.lap+1<rc.laps?rc.lap+1:rc.laps;
   if(rc.state==2&&!done){
    done=true;engineRate=0;auto&r=save.race[race];earned=rc.prize;save.cash+=earned;r.runs++;
    float&best=solo?r.solo:r.best;newBest=best<=0||rc.t<best;if(newBest)best=rc.t;
    if(!solo&&rc.place==1)r.wins++;
    saveDirty=true;
   }
  }
  if(mode==2)outbreak(dt);
  if(mode==3){
   if((press&0x200)&&frags&&fuse<=0&&!attack){
    grenade=player;
    for(float i=.25f;i<=14;i+=.25f){
     Point q=offset(player,yaw,i);if(!clearAt(q,0))break;grenade=q;
    }
    fuse=1.4f;frags--;
   }
   gun.shoot(player,ground(player)+eyeHeight(),yaw,pitch,enemies,kills,true);
   swarmStep(dt);
  }
  if(sw.heads>heads)speak9(3,4);
  else if(hp<before)speak9(1,4);
  else if(melee&&!driving&&attack)speak9(2,6);
 }
};
