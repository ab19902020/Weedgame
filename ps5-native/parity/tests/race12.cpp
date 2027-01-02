// Runs whole races through the native game: streamed map, collision, QuickJS, loader and HUD.
// Usage: rtc-race12 [race...]   Build as the host test, with this file in place of main.cpp.
#define main skipped_main
#include "../main.cpp"
#undef main
#include <chrono>
static double ms(){return std::chrono::duration<double,std::milli>(std::chrono::steady_clock::now().time_since_epoch()).count();}
int main(int argc,char**argv){
 setvbuf(stdout,nullptr,_IONBF,0);unlink(savePath);
 static Game g;boot(g);
 auto capture=[&](const char*file){
  frame(g);auto*b=new unsigned char[1920*1080*3];glReadPixels(0,0,1920,1080,GL_RGB,GL_UNSIGNED_BYTE,b);
  FILE *f=fopen(file,"wb");check(f,"screenshot");fprintf(f,"P6\n1920 1080\n255\n");
  for(int y=1079;y>=0;y--)fwrite(b+y*5760,1,5760,f);fclose(f);delete[] b;
 };
 g.title=false;g.mode=1;g.model=7;
 for(int a=1;a<argc;a++){
  bool solo=argv[a][0]=='s';g.race=atoi(argv[a]+solo);g.solo=solo;
  int cash=save.cash,before=streamed,sync=stalled,resets=0;
  g.start();check(rc.rivals==(solo?0:5)&&rc.state==0,"grid");if(a==1)capture("grid12.ppm");
  Point held=g.vehicle;double total=0,worst=0;int n=0,slow=0;float lastProgress=0,stuck=0;bool shot=false,drift=false;
  for(;n<60*900&&!g.done;n++){
   float c[3]={};numbers(callRace(autoRace,{double(rc.progress>.97f)}),c,3);
   unsigned b=c[2]>0?0x8000:0;
   if(rc.nitro>.9f&&fabsf(c[1])<.1f&&g.speed>20&&n%2)b|=0x2000;
   if(rc.progress>lastProgress+.0005f){lastProgress=rc.progress;stuck=0;}else if(rc.state==1)stuck+=1/60.f;
   if(stuck>10){b|=64;stuck=0;resets++;}
   double t=ms();g.tick(1/60.f,0,c[1],0,c[0],b);t=ms()-t;
   if(rc.state==0)check(distance(held,g.vehicle)<.5f,"held until the lights");
   total+=t;if(t>worst)worst=t;if(t>16)slow++;
   check(lookup(cell(g.player.x),cell(g.player.z)),"map under the car");
   if(a==1&&!shot&&rc.state==1&&rc.t>6){shot=true;capture("race12.ppm");}
   if(a==1&&!drift&&rc.progress>.5f){drift=true;capture("race12-mid.ppm");}
   // The real loop is paced by the display. Give the loading thread the same share of time.
   if(loadBusy)usleep(4000);
  }
  printf("Race %d %s%s: time %.1f place %d/%d prize %d cash %d, resets %d, tick mean %.2f ms worst %.1f ms, %d over 16 ms, tiles in background %d in place %d\n",
   g.race,races[g.race].name,solo?" (solo)":"",rc.t,rc.place,rc.count,rc.prize,save.cash,resets,total/n,worst,slow,streamed-before,stalled-sync);
  check(g.done&&rc.state==2,"race finished");check(save.cash==cash+rc.prize,"prize paid once");
  if(a==1)capture("finish12.ppm");
  g.tick(1/60.f,0,0,0,0,0);check(!saveDirty,"progress written");
 }
 Save12 kept=save;save=Save12{};check(saveRead()&&save.cash==kept.cash&&!memcmp(save.race,kept.race,sizeof kept.race),"progress reloaded");
 int f=open(savePath,O_RDWR);check(f>=0&&pwrite(f,"x",1,40)==1,"damage save");close(f);
 check(!saveRead()&&access(saveTemp,F_OK)==0,"damaged save is refused and kept");
 unlink(saveTemp);
 puts("Passed native races, prize money, background streaming and saved progress");
}
