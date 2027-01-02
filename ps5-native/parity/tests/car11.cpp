// Run the actual QuickJS bridge and native tile collision on a flat test road.
#ifndef HOST
#error Build with -DHOST
#endif
#define main hostRun
#include "../main.cpp"
#undef main
int main(){
 static Game g;
 auto&t=tiles[0];t.key.off=1;
 memset(t.map,12,sizeof t.map);
 auto rt=JS_NewRuntime();cx=JS_NewContext(rt);
 auto root=JS_GetGlobalObject(cx);
 JS_SetPropertyStr(cx,root,"height",JS_NewCFunctionMagic(cx,bridge,"height",2,JS_CFUNC_generic_magic,1));
 JS_SetPropertyStr(cx,root,"lane11",JS_NewCFunction(cx,lane11,"lane11",0));
 JS_SetPropertyStr(cx,root,"move11",JS_NewCFunction(cx,move11,"move11",8));
 JS_SetPropertyStr(cx,root,"road10",JS_NewCFunction(cx,road10,"road10",5));
 result(JS_Eval(cx,drivingSource,sizeof drivingSource-1,"drive10.js",JS_EVAL_TYPE_GLOBAL));
 stepCar=JS_GetPropertyStr(cx,root,"drive10");
 auto reset=[&](){g.vehicle={128,225};g.heading=0;g.resetCar=true;g.drive(0,0,0,0,false);check(g.speed==0,"stationary");};
 for(int m=0;m<10;m++){
  g.model=m;reset();
  for(int i=0;i<360;i++)g.drive(1.f/60,1,0,0,false);
  printf("Model %d 6s mph %d gear %d rpm %d\n",m,int(roundf(g.speed*2.23694f)),g.gear,int(roundf(g.revs)));
  check(g.gear>=2&&g.speed>14,"gear and speed");
  for(int i=0;i<480;i++)g.drive(1.f/60,-1,0,0,false);
  check(g.gear==-1&&g.speed<0,"reverse");
  reset();
  for(int i=0;i<120;i++)g.drive(1.f/60,1,1,0,true);
  check(fabsf(g.heading)>1&&g.slip>.5,"donut");
 }
 g.model=0;reset();
 memset(t.map+400*512,255,512);
 for(int i=0;i<240;i++)g.drive(1.f/60,1,0,0,false);
 check(g.vehicle.z>200&&g.vehicle.z<203&&g.speed<.2,"wall stop");
 puts("Passed QuickJS native bridge, zero dt, gear, reverse, handbrake and wall stop");
 memset(t.map,12,sizeof t.map);
 g.model=7;reset();
 nc=1;laneKey[0]=59;
 traffic[0]=lanePose[0]={{128,140},3.14159265f,0,3};
 for(int i=0;i<360;i++)g.drive(1.f/60,1,0,0,false);
 printf("damage %.4f other id %d dents %.3f %.3f player %.3f traffic %.3f\n",g.damage,wreck[0].id,wreck[0].dents[0],wreck[0].dents[1],g.vehicle.z,traffic[0].p.z);
 check(g.damage>0&&wreck[0].id==59&&wreck[0].dents[0]>0,"dent transfer");
 check(distance(traffic[0].p,lanePose[0].p)>1,"crash displacement");
 nc=0;
 for(int z=0;z<65;z++)for(int x=0;x<65;x++)t.y[z*65+x]=fminf(4,fmaxf(0,(172-z*4)*.2f));
 reset();int air=0;float peak=0;
 for(int i=0;i<390;i++){
  g.drive(1.f/60,1,0,0,false);
  if(g.airborne)air++;
  peak=fmaxf(peak,g.carY);
 }
 printf("air %d peak %f final height %f z %f\n",air,peak,g.carY,g.vehicle.z);
 check(air>4&&!g.airborne&&peak>4.1f,"takeoff and landing");
 printf("Passed native traffic collision and ramp with %d airborne frames and %.2f m peak height\n",air,peak);
 JS_FreeValue(cx,stepCar);JS_FreeValue(cx,root);JS_FreeContext(cx);JS_FreeRuntime(rt);
}
