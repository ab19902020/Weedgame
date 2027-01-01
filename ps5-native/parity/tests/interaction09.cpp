// Build alongside the host integration test. Reuse all native gameplay bindings.
#ifndef HOST
#error This test needs the host assets
#endif
#define main hostRun
#include "../main.cpp"
#undef main
int main(){
 asset("media.bin");media.init();close(fd);
 for(int i=0;i<media.count;i++){
  const auto& clip=media.clips[i];Decoder9 decoder;int peak=0;
  while(decoder.nibble<2*clip.bytes){
   int a=abs(decoder.next(clip));if(a>peak)peak=a;
  }
  check(peak>=100,"silent recording");
 }
 puts("Decoded all 90 recordings to EOF");
 media.station=0;media.begin();
 for(int i=0;i<24000;i++)media.sample(i);
 int pos=media.cursor[0].nibble;
 media.station=4;media.begin();media.sample(0);
 media.station=0;media.begin();media.sample(0);
 check(media.cursor[0].nibble==pos+1,"resume");
 auto &station=media.stations[0];
 media.cursor[0].nibble=2*media.clips[station.songs[0].clip].bytes-1;
 media.sample(0);
 check(media.playing[0]==1&&media.voice==media.voices[7][0],"DJ transition");
 media.muted=true;media.begin();media.sample(0);
 check(media.cursor[0].nibble==0&&media.voice==-1,"mute");
 puts("Passed station resume, automatic next track, DJ and mute");
 static Game g;
 auto&t=tiles[0];t.key.off=1;g.player={20,20};g.vehicle={40,40};
 Point p={21,20};g.walk9(t,0,p,0,.016f);
 check(np==1&&media.speak==4&&people[0].spin==0,"greeting");
 g.attack=5;g.voiceDelay=0;np=0;
 g.walk9(t,0,p,0,.05f);
 check(np==1&&media.speak==5&&distance(people[0].p,g.player)>1.1f,"panic");
 Point moved=people[0].p;np=0;
 g.walk9(t,0,{60,70},0,.05f);
 check(distance(moved,people[0].p)<.23f,"no teleport");
 puts("Passed pedestrian greeting, panic, retreat and bounded displacement");
}
