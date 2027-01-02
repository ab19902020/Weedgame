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
 JS_FreeValue(cx,stepCar);JS_FreeValue(cx,root);JS_FreeContext(cx);JS_FreeRuntime(rt);
}
