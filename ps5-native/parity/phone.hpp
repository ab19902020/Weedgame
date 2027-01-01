static void phoneUI(const Game&g){
 const unsigned lime=0xc2ff54,paper=0xf7f9f9,muted=0xa0b8b6,ink=0x0b1619;
 int x=1270,y=110,channel=media.station.load();
 char line[128];
 box(x-9,y-9,578,884,0x080e11);box(x,y,560,866,ink,255);
 box(x,y,560,6,lime);text(x+34,y+29,20,"COUNTY    /    MOBILE",lime);
 snprintf(line,sizeof line,"%02d:%02d",int(g.clock)/60,int(g.clock)%60);
 text(x+441,y+26,24,line);
 const char *apps[]={"Radio","Places","Sound"};
 for(int j=0;j<3;j++){
  box(x+28+169*j,y+81,165,64,j==g.app?lime:0x1e3035);
  centered(x+110+169*j,y+97,26,apps[j],j==g.app?ink:paper);
 }
 auto label=[&](int top,const char*str,int size,unsigned c){
  text(x+42,y+top,fminf(size,720.f/fmaxf(1,strlen(str))),str,c);
 };
 if(g.app==0){
  box(x+28,y+171,504,149,0x192e34);
  if(channel>=0){
   auto&s=media.stations[channel];int t=media.elapsed[channel],index=media.playing[channel];
   auto&song=s.songs[index];
   label(184,s.name,22,s.colour);label(219,song.title,29,paper);
   snprintf(line,sizeof line,"%02d:%02d     /     %s",t/60,t%60,media.muted?"Muted":g.driving?"Car speakers":"On foot");
   label(263,line,19,muted);
   box(x+43,y+299,470,4,0x3a5058);
   box(x+43,y+299,fminf(470,470.f*t*12000/media.clips[song.clip].bytes),4,s.colour);
  }else{label(193,"Radio off",36,paper);label(252,"Choose a station below",22,muted);}
  for(int i=0;i<7;i++){
   int at=341+55*i;bool focus=i==g.channel;
   unsigned colour=i==6?muted:media.stations[i].colour;
   if(focus)box(x+28,y+at,504,50,0x31494c);
   box(x+28,y+at,6,50,colour);
   text(x+55,y+at+9,24,i==6?"Radio off":media.stations[i].name,focus?lime:paper);
   if(i==(channel<0?6:channel))text(x+459,y+at+12,18,i==6?"OFF":"ON",colour);
  }
  label(735,"Cross  Tune     Left / Right  Track",21,paper);
 }else if(g.app==1){
  label(180,"Districts",36,lime);
  for(int i=-4;i<=4;i++){
   int j=(g.selected+i+numZones)%numZones,at=251+51*(i+4);
   if(!i)box(x+28,y+at-5,504,47,0x31494c);
   label(at,zones[j].name,24,i?paper:lime);
  }
  label(735,"Cross  Map     Square  Clear route",21,paper);
 }else{
  label(198,"Radio volume",34,paper);
  for(int i=0;i<10;i++)box(x+42+i*47,y+285,42,44,i<media.volume?lime:0x294247);
  label(372,media.muted?"Radio muted":"Radio enabled",25,muted);
  label(735,"Left / Right  Volume     Cross  Mute",21,paper);
 }
 box(x+32,y+785,496,2,0x284047);label(805,"L1 / R1  Apps      Circle  Close",22,muted);
}
