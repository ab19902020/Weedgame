#ifndef HOST
extern "C" struct tm* localtime_r(const time_t *stamp,struct tm *out){
 auto p=localtime(stamp);if(!p)return nullptr;*out=*p;return out;
}
#endif
struct Actor{Point p;float angle,spin;int type;};
struct Enemy{Point p;float angle;int hp;};
struct Flight{Point p;float y,angle,pitch,bank;bool visible,hit;};
static Actor traffic[24],people[40];
static int nc,np;
static Flight jet;
static float target,delay,boost,rush,range87;
static Point noise;
static char feed[112];static float ttl;
static JSContext *cx;
static JSValue update;
static void message(const char *s){snprintf(feed,sizeof feed,"%s",s);ttl=4;}
static JSValue bridge(JSContext*c,JSValueConst,int argc,JSValueConst*argv,int op){
 float v[8]={};
 if(op==0){const char*s=JS_ToCString(c,argv[0]);if(s){message(s);JS_FreeCString(c,s);}return JS_UNDEFINED;}
 for(int i=0;i<argc&&i<8;i++){double d=0;JS_ToFloat64(c,&d,argv[i]);v[i]=float(d);}
 Point p={v[0],v[1]};int k=int(v[0]);
 if(op==1)return JS_NewFloat64(c,ground(p));
 if(op==2)return JS_NewBool(c,clearAt(p,4));
 if(op==3&&k>=0&&k<nc)traffic[k].spin=4;
 if(op==4&&k>=0&&k<nc){
  Actor &a=traffic[k];float d[]={a.p.x,ground(a.p),a.p.z,a.angle-1.5707963f,a.spin>0?0.f:8.f};
  return JS_NewFloat64(c,d[int(v[1])%5]);
 }
 if(op==5)jet={{v[0],v[2]},v[1],v[3],v[4],v[5],true,v[6]!=0};
 if(op==6){target=v[0];delay=v[1];boost=v[2];rush=v[3];noise={v[4],v[5]};range87=v[6];}
 return JS_UNDEFINED;
}
static void result(JSValue a){
 if(JS_IsException(a)){
  auto e=JS_GetException(cx);const char*s=JS_ToCString(cx,e);fprintf(stderr,"dev87 %s\n",s?s:"error");check(false,"incident controller");
 }
 JS_FreeValue(cx,a);
}
static void initJS(){
 JSRuntime *rt=JS_NewRuntime();check(rt,"QuickJS");JS_SetMemoryLimit(rt,16*1024*1024);cx=JS_NewContext(rt);check(cx,"JS context");
 const char* fn[]={"notice","height","free","spin","traffic","jet","difficulty"};
 JSValue root=JS_GetGlobalObject(cx);
 for(int i=0;i<7;i++)JS_SetPropertyStr(cx,root,fn[i],JS_NewCFunctionMagic(cx,bridge,fn[i],1,JS_CFUNC_generic_magic,i));
 unsigned n;take(&n,4);check(n<64000,"controller size");char*src=new char[n+1];take(src,n);src[n]=0;
 result(JS_Eval(cx,src,n,"incidents87.js",JS_EVAL_TYPE_GLOBAL));delete[]src;
 update=JS_GetPropertyStr(cx,root,"update");JS_FreeValue(cx,root);
}
static float random01(){static uint32_t state=34129;state=state*1664525u+1013904223u;return (state>>8)/16777216.f;}
static float engineRate;static int shotSerial;
static const char *modes[]={"Free roam","Time trial","Open-world outbreak"};
static const char *garage[]={"Compact","Coupe","Hatch","Minivan","Offroad","Pickup","Saloon","Sport","SUV","Estate"};
#include "combat.hpp"
struct Game{
 Combat gun;
 float pitch=0;
 float eyeHeight()const{return crouch&&!driving?1.12f:1.59f;}
 bool sight()const{return mode==2&&!driving&&!attack&&!done&&(camera==2||gun.aim>.1f);}

 Point player,vehicle;
 float yaw,heading,speed,phase,step,hp,spawn,fire,clock,camHeight;
 int prevMode,prevRace,prevZone,prevModel;bool prevNight;int mode,zone,race,model,lap,next,kills,row,camera;
 bool crouch=false;int attack=0;float elapsed=0;bool struck=false;
 bool menu,driving,done,night,title=true,help=false;int choice=0,selected=0,zoom=2,waypoint=-1;bool mapOpen=false;
 unsigned last;
 Enemy enemies[36];
 void start(){
  gun.reset();pitch=0;rig.reset();crouch=false;attack=0;elapsed=0;
  Race &r=races[race];District &d=zones[zone];
  player=mode==1?r.line[0]:d.p;
  Point q=mode==1?r.line[1]:d.q;
  if(mode!=1&&zone==0){player={-7276.6343f,-2393.721f};q={-7270,-2393.16f};}
  yaw=heading=bearing(player,q);stream(player);check(lookup(cell(player.x),cell(player.z)),"spawn tile");
  driving=mode==1;vehicle=driving?player:offset(player,yaw,3);
  mapOpen=false;waypoint=-1;clock=speed=step=spawn=fire=0;hp=100;next=1;lap=1;kills=0;done=menu=false;
  for(auto &e:enemies)e={};
  for(auto &c:traffic)c={};
  jet={};ttl=0;nc=np=0;
  if(mode==2)result(JS_Eval(cx,"begin()",7,"start",JS_EVAL_TYPE_GLOBAL));
 }
 void population(float dt){
  nc=np=0;
  for(auto&t:tiles)if(t.key.off)for(int i=0;i<t.n;i++){
   Lane &l=t.lanes[i];float a;
   Point p=along(l,phase*.96f+i*1.7f,a);
   if(nc<24&&distance(player,p)<170&&distance(vehicle,p)>5){
    auto &c=traffic[nc++];c.spin=fmaxf(0,c.spin-dt);
    if(c.spin<=0){c.p=offset(p,a-1.57f,1.3f);c.angle=a;c.type=(i+abs(t.key.z))%10;}
    else c.angle+=dt*c.spin;
   }
   if(mode==2||np>=40)continue;
   p=along(l,phase*.18f+i*2.1f,a);p=offset(p,a+1.57f,4);
   if(distance(player,p)<100&&clearAt(p,0))people[np++]={p,a,0,(i+abs(t.key.x))%12};
  }
 }
 void outbreak(float dt,unsigned b){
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
  if(title){
   if(help){if(press&(8|0x2000|0x4000))help=false;return;}
   if(press&16)choice=(choice+2)%3;
   if(press&64)choice=(choice+1)%3;
   if(press&0x4000){
    if(choice==2)help=true;
    else {title=false;if(choice==1){menu=true;prevMode=mode;prevZone=zone;prevRace=race;prevModel=model;prevNight=night;}}
   }
   return;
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
  if(mode==2&&!menu&&!done&&!driving&&!attack&&gun.radial(buttons,press,look,vertical))return;
  if(!menu&&!done&&(press&(0x100000|16))){mapOpen=true;selected=waypoint>=0?waypoint:nearest(player);engineRate=0;return;}
  if(press&8){if(menu){mode=prevMode;race=prevRace;zone=prevZone;model=prevModel;night=prevNight;}else{prevMode=mode;prevRace=race;prevZone=zone;prevModel=model;prevNight=night;}menu=!menu;engineRate=0;return;}
  if(menu){
   if(press&16)row=(row+4)%5;
   if(press&64)row=(row+1)%5;
   int dir=(press&32?1:0)-(press&128?1:0);
   if(row==0)mode=(mode+3+dir)%3;
   if(row==1){
    if(mode==1)race=(race+numRaces+dir)%numRaces;
    else zone=(zone+numZones+dir*(buttons&0x400?10:1))%numZones;
   }
   if(row==2)model=(model+10+dir)%10;
   if(row==3&&dir)night=!night;
   if(press&0x4000)start();
   return;
  }
  if(done){if(press&0x4000)start();else if(hp<=0)rig.animate(7,dt,1,0);return;}
  if(press&4)camera=(camera+1)%3;
  if(!attack&&(press&0x1000)&&mode!=1){
   if(driving&&fabsf(speed)<4){
    for(float a:{1.57f,-1.57f,3.14f}){
     Point out=offset(vehicle,heading+a,2.6f);if(clearAt(out,1)){player=out;driving=false;speed=0;break;}
    }
   }else if(!driving&&distance(player,vehicle)<4.2f){driving=true;player=vehicle;yaw=heading;}
  }
  bool melee=press&(0x2000|0x8000);
  gun.controls(dt,buttons,press,mode==2&&!driving&&!attack&&!melee);
  float sensitivity=1.f+(gun.spec().sensitivity-1)*gun.aim;
  pitch=fminf(1.04f,fmaxf(-1.04f,pitch+vertical*dt*2.6f*sensitivity));
  if(driving){
   crouch=false;attack=0;
   speed+=(gas*(speed*gas<0?22:12)-speed*(gas==0?.6f:.26f))*dt;
   speed=fmaxf(-12,speed);
   if(buttons&0x8000)speed*=expf(-dt*4);
   heading+=side*dt*1.9f*tanhf(speed*.32f)/(1+fabsf(speed)*.023f);yaw=heading+look*1.62f;
   int n=1+int(fabsf(speed)*dt/.35f);
   for(int j=0;j<n;j++){
    Point to=offset(vehicle,heading,speed*dt/n);
    if(clearAt(to,1)&&clearAt(offset(to,heading,1),1)&&clearAt(offset(to,heading,-1),1))vehicle=to;
    else{speed=0;break;}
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
   if(clearAt(to,1)&&distance(to,vehicle)>1.35f){step+=distance(to,player)*4;player=to;}
   float moved=distance(old,player);bool walking=moved>.0005f;
   int clip=attack?attack:crouch?(walking?4:3):walking?(running?2:1):0;
   float rate=attack?2.2f:walking?fmaxf(.3f,moved/(dt*(crouch?1.12f:running?6.f:1.85f))):1;
   rig.animate(clip,dt,rate,walking?atan2f(side,forward):0);
   if(attack){
    elapsed+=dt*rate;
    if(!struck&&elapsed>=(attack==5?.46f:.86f)){
     struck=true;
     if(mode==2){
      Enemy*target=nullptr;float limit=attack==6?2.2f:1.65f;
      for(auto&e:enemies)if(e.hp>0&&distance(player,e.p)<limit&&cosf(bearing(player,e.p)-yaw)>.55f){
       bool clear=true;float a=bearing(player,e.p),len=distance(player,e.p);
       for(float r=.2f;r<len;r+=.2f)if(!clearAt(offset(player,a,r),0))clear=false;
       if(clear){limit=len;target=&e;}
      }
      if(target){target->hp-=attack==6?68:34;if(target->hp<=0){target->hp=0;kills++;}}
     }
    }
    if(elapsed>=(rig.clips[attack].frames-1)/30.f)attack=0;
   }
  }
  if(waypoint>=0&&distance(player,zones[waypoint].p)<14)waypoint=-1;phase+=dt;clock+=dt;ttl-=dt;stream(player);population(dt);
  engineRate=driving?.65f+fabsf(speed)*.028f:0;
  if(mode==1){
   auto&r=races[race];
   while(next<r.n&&distance(player,r.line[next])<12)next++;
   if(next==r.n){if(lap>=r.laps){done=true;engineRate=0;}else{lap++;next=0;}}
  }
  if(mode==2)outbreak(dt,buttons);
 }
};
