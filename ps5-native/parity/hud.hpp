struct UI {float x,y,u,v;unsigned color;};
static UI batch[30000];static int used;

static void uiInit(){
 take(widths,sizeof widths);take(atlas,sizeof atlas);
 font=rtc_add(gpu,nullptr,0,atlas,768,288,true);
}
static void box(float x,float y,float w,float h,unsigned c,int a=245,int ch=-1){
 if(used+6>30000)return;
 unsigned color=__builtin_bswap32(c*256u+a);
 for(int i:{0,1,2,1,3,2}){
  int dx=i%2,dy=i/2;
  batch[used++]={x+w*dx,y+h*dy,ch<0?-1.f:(ch%16+dx)/16.f,(ch/16+dy)/6.f,color};
 }
}
static void text(float x,float y,float size,const char*s,unsigned color=0xffffff){
 for(;*s;s++){int i=(unsigned char)*s-32;if(i<0||i>=96)continue;
  box(x,y,size*1.333f,size*1.333f,color,255,i);x+=size*widths[i]/36;
 }
}
static void centered(float x,float y,float size,const char*label,unsigned color){
 float w=0;
 for(auto s=label;*s;s++)w+=widths[*s-32]*size/36;
 text(x-w*.5f,y,size,label,color);
}
static void wheelUI(const Combat &gun){
 const unsigned bone=0xffe6bc,orange=0xffaa60;
 box(0,0,1920,1080,0x0d0806,168);
 for(int i=0;i<weaponCount;i++){
  bool on=i==gun.selected;
  float angle=i*6.2831853f/weaponCount;
  for(int j=-23;j<=23;j++){
   float a=angle+j*.017f;
   for(int r=204;r<=262;r+=6)
    box(956+r*sinf(a),536-r*cosf(a),8,8,on?orange:0x292625,255);
  }
  float x=960+368*sinf(angle),y=540-350*cosf(angle);
  centered(x,y-30,23,arsenal[i].name,on?orange:bone);
  char ammo[32];snprintf(ammo,sizeof ammo,"%02d  /  %03d",gun.mag[i],gun.reserve[i]);
  if(i>=gun.available)snprintf(ammo,sizeof ammo,"WAVE %d",i+1);
  centered(x,y+4,19,ammo,i>=gun.available?0x897570:on?0xffffff:0xbaa89a);
 }
 const Weapon &w=arsenal[gun.selected];
 centered(960,443,18,"OUTBREAK    /    LOADOUT",orange);
 centered(960,483,32,w.name,bone);
 char stats[48];snprintf(stats,sizeof stats,"%d RPM    /    %d m",w.rpm,int(w.range));
 centered(960,546,23,stats,bone);
 centered(960,596,19,w.automatic?"AUTOMATIC":"SINGLE SHOT",orange);
 centered(960,975,24,"Right stick   Select      Release L1   Equip      Circle   Cancel",bone);
}
#include "phone.hpp"
static void hud(Game&g){
 used=0;
 unsigned green=0xc2ff54,ink=0x0d1717;char line[128];
 if(g.phone){phoneUI(g);return;}
 if(g.gun.wheel){wheelUI(g.gun);return;}
 if(g.mapOpen){
  paintChart(g);
  for(int a:{0,1,2,1,3,2})batch[used++]={float(a%2*1920),float(a/2*1080),float(a%2+2),float(a/2),0xffffffff};
  Point p=zones[g.selected].p;float sc=.06f*(1<<g.zoom);
  auto pin=[&](Point q,unsigned c,int r){
   float x=960+(q.x-p.x)*sc,y=540+(q.z-p.z)*sc;
   if(x>530&&x<1890&&y>42&&y<940){box(x-r-2,y-r-2,2*r+4,2*r+4,ink);box(x-r,y-r,2*r,2*r,c);}
  };
  for(int i=0;i<numZones;i++)pin(zones[i].p,0xd1d9d4,4);
  pin(g.player,0x42c6ff,10);pin(p,green,8);
  box(44,48,482,870,ink,247);box(44,48,482,6,green);
  text(83,91,22,"RUN THE COUNTY",green);text(80,139,52,"Districts");
  snprintf(line,sizeof line,"%d / %d    |    %.2f km away",g.selected+1,numZones,distance(p,g.player)/1000);text(84,225,23,line,0xbec9c3);
  for(int i=-4;i<=4;i++){
   int y=294+(i+4)*65,j=(g.selected+i+numZones)%numZones;
   if(!i)box(69,y,430,56,green);
   text(88,y+12,fminf(24,630.f/strlen(zones[j].name)),zones[j].name,i?0xffffff:ink);
  }
  box(44,958,1832,74,ink);text(80,981,23,"D-pad   Select     Left / Right   Skip 10     L1 / R1   Zoom     Cross   Set waypoint     Square   Clear     Circle   Back");
  box(1525,52,350,66,ink);text(1551,71,23,"Blue   You     Green   Target",green);
  return;
 }
 if(g.title){
  for(int a:{0,1,2,1,3,2})batch[used++]={float(a%2*1920),float(a/2*1080),float(a%2+2),float(a/2),0xffffffff};
  const char* names[]={"FREE ROAM","PLAY OPTIONS","CONTROLS"};
  for(int i=0;i<3;i++){
   bool on=i==g.choice;int y=509+i*130,x=on?94:106;
   int begin=used;
   box(x,y,612,108,on?0xe9ffd6:0x8dff2c,255);box(x+6,y+6,600,96,on?0x8dff2c:0x0c100d,on?255:234);
   for(int k=begin;k<used;k++)batch[k].x+=12-(batch[k].y-y)*.222f;
   text(x+64,y+25,43,names[i],on?0x0b120b:0xffffff);
  }
  if(g.help){
   box(750,100,1070,875,ink,247);text(820,158,52,"Controls",green);
   const char* keys[]={"Left stick","Right stick","Cross","Triangle","R2 / L2","Square","R3","Options","D-pad","Circle"};
   const char* values[]={"Walk or steer  |  L3 crouch","Look up, down and around","Sprint / select / restart","Enter or leave vehicle","Drive / brake  |  Outbreak fire / aim","Brake / kick on foot","Change camera","Open play menu or cancel changes","L1 wheel / Left, right gun / Down reload","Back / punch on foot"};
   for(int i=0;i<10;i++){text(825,258+65*i,26,keys[i],green);text(1090,258+65*i,26,values[i]);}
  }
  return;
 }
 if(g.menu){
  box(0,0,1920,1080,0x081216,140);box(92,96,930,884,ink);box(92,96,9,884,green);
  text(151,151,24,"RUN THE COUNTY     /     PS5   /   WGPU 11",green);
  text(147,202,60,"Play");
  const char* label[]={"Mode",g.mode==1?"Route":"Travel to","Vehicle","Time","Start"};
  const char* item[]={modes[g.mode],g.mode==1?races[g.race].name:zones[g.zone].name,g.mode==3?"On foot":garage[g.model],g.mode==3?"Wave cycle":g.night?"Night":"Day","Cross to play"};
  for(int i=0;i<5;i++){
   int y=324+i*92;bool active=i==g.row;
   box(143,y,825,80,active?green:0x213030);
   text(168,y+24,25,label[i],active?ink:0xc4cfc8);text(377,y+22,strlen(item[i])>30?21:27,item[i],active?ink:0xffffff);
  }
  text(149,818,23,"D-pad   Select and change      Cross   Start      Options   Back");
  text(149,869,22,"Hold L2 to skip 10 districts at a time.",green);
 }else{
  if(g.mode>=2)green=0xffb774;
  box(58,55,510,98,ink,224);box(58,55,6,98,green);
  text(84,68,20,modes[g.mode],green);text(84,98,27,zones[nearest(g.player)].name);
  box(1380,57,479,71,ink,225);
  snprintf(line,sizeof line,"%02d:%02d     %s",int(g.clock)/60,int(g.clock)%60,"Up  Phone    Pad  Map");text(1404,78,24,line);
  if(g.driving){
   box(1464,836,390,180,ink,235);
   text(1490,854,21,garage[g.model],green);
   snprintf(line,sizeof line,"%d RPM",int(g.revs));text(1696,854,19,line);
   snprintf(line,sizeof line,"%03d",int(fabsf(g.speed)*2.23694f));
   text(1487,880,62,line);text(1630,916,23,"MPH",0xc5d4d2);
   box(1755,892,68,61,green);
   if(g.gear<0)snprintf(line,sizeof line,"R");else snprintf(line,sizeof line,"%d",g.gear);
   centered(1789,901,36,line,ink);
   for(int i=0;i<28;i++)box(1491+i*12,969,9,10,g.revs*28>i*g.limitRPM?(i>=24?0xff784e:green):0x425258);
   text(1491,983,16,g.airborne?"AIRBORNE":g.slip>.45f?"TYRE SLIP":g.grip<.8f?"LOW GRIP":"AUTOMATIC",g.slip>.45f?0xffab76:0xc5d4d2);
   if(g.damage>.01f){
    snprintf(line,sizeof line,"DENT  %d%%",int(100*g.damage));text(1720,983,16,line,0xffaa75);
   }
  }else if(g.mode!=3&&distance(g.vehicle,g.player)<4.2f){box(346,947,353,54,ink,223);text(365,961,22,"Triangle     Enter vehicle",green);}
  box(59,767,253,253,ink,226);
  for(int y=-30;y<=30;y++)for(int x=-30;x<=30;x++){
   float u=g.player.x+x*3,v=g.player.z+y*3;auto*t=lookup(cell(u),cell(v));if(!t)continue;
   int c=t->map[int((v-cell(v)*256)*2)*512+int((u-cell(u)*256)*2)];
   if(c==12||c==8||c==255)box(184+x*4,892+y*4,4,4,c==12?0xadbfbb:c==8?0x5096ad:0x455050);
  }
  auto dot=[&](Point p,unsigned c){
   float x=(p.x-g.player.x)*1.333f,y=(p.z-g.player.z)*1.333f;
   if(fabsf(x)<120&&fabsf(y)<120)box(182+x,890+y,7,7,c);
  };
  if(!g.driving&&g.mode!=3)dot(g.vehicle,0x4ad7ff);
  if(g.mode==1&&!g.done){
   Race&r=races[g.race];for(int i=g.next;i<r.n&&i<g.next+50;i++)dot(r.line[i],0xffbf3b);
   snprintf(line,sizeof line,"Lap %d / %d     %d%%",g.lap,r.laps,int(100.f*g.next/r.n));
   box(784,55,352,64,ink);text(818,69,28,line,green);
  }
  if(g.mode>=2){
   for(auto&e:g.enemies)if(e.hp)dot(e.p,0xff674f);
   snprintf(line,sizeof line,"Health %d      Kills %d",int(g.hp),g.kills);
   box(58,164,354,65,ink);text(82,181,24,line,0xffbd85);
   if(g.mode==3){
    const char* weather[]={"Mist","Drizzle","Overcast","Storm","Clearing"};
    box(58,230,354,94,ink,225);
    snprintf(line,sizeof line,"Armour %d    x%d streak",int(sw.armour),sw.combo);
    text(82,241,21,line,0x9ad4eb);
    snprintf(line,sizeof line,"%02d:%02d    %s",int(sw.hour),int(sw.hour*60)%60,weather[sw.weather]);
    text(82,279,20,line);
    box(687,50,546,96,0x160e0c,225);
    snprintf(line,sizeof line,"WAVE %02d      %d / %d      %d PTS",sw.wave,sw.down,sw.goal,sw.score);
    if(sw.gap>0)snprintf(line,sizeof line,"WAVE CLEAR    /    Next wave in %.1f",sw.gap);
    centered(960,73,27,line,green);
    box(711,124,498,5,0x52362d);box(711,124,498*fminf(1,float(sw.down)/sw.goal),5,green);
    for(int i=0;i<sw.items;i++){
     auto &d=sw.loot[i];dot(d.p,d.kind?0x4dffac:0xffbb31);
     if(!d.kind){
      snprintf(line,sizeof line,"Supply crate   %.0f m",distance(g.player,d.p));
      box(58,340,354,54,ink);text(81,352,21,line,green);
     }
    }
    for(auto&e:g.enemies)if(e.hp&&e.role==1){
     dot(e.p,0xe72f21);
     snprintf(line,sizeof line,"JUGGERNAUT    %d HP",e.hp);
     box(733,252,454,56,0x681e16);centered(960,266,23,line,0xffdec9);
    }
    if(sw.power>0){snprintf(line,sizeof line,"2x DAMAGE   %.1f s",sw.power);centered(960,840,27,line,green);}
    if(g.frags){snprintf(line,sizeof line,"R1   Frag   %d",g.frags);box(1590,782,268,58,ink);text(1610,796,22,line);}
    if(g.flash>0)box(0,0,1920,1080,0xffbd74,int(g.flash*280));
   }
   if(!g.driving&&!g.done){
    auto& gun=g.gun;const Weapon&w=gun.spec();
    int m=gun.mag[gun.index],r=gun.reserve[gun.index];
    unsigned accent=m?0xffb774:0xff604b;
    box(1420,854,438,162,0x120f10,220);box(1420,854,5,162,accent);
    text(1449,870,24,w.name);
    text(1449,911,18,gun.loading?"RELOADING":!m&&!r?"EMPTY":w.automatic?"AUTO":"SEMI",accent);
    snprintf(line,sizeof line,"%02d / %03d",m,r);text(1670,905,31,line);
    float fraction=gun.loading?1-gun.loading/w.reload:float(m)/w.capacity;
    box(1449,953,378,4,0x493b35);box(1449,953,378*fraction,4,accent);
    text(1449,973,17,"L1   Weapon wheel      Down   Reload",0xe1d3c8);
    if(!g.attack){
     int gap=5+int(120*w.spread*(1-gun.aim*.6f)+gun.kick*300);
     unsigned c=gun.marker>0?(gun.headshot?0xff5039:0xffb774):0xffffff;
     for(int sign:{-1,1}){
      box(959+sign*(gap+5)-4,539,10,2,c);box(959,539+sign*(gap+5)-4,2,10,c);
      if(gun.marker>0)for(int t:{-1,1})for(int l=4;l<=9;l++)box(959+sign*l,539+t*l,3,3,c);
     }
     box(959,539,3,3,c);
    }
   }
   if(ttl>0){box(612,174,700,65,ink);text(637,193,22,feed,green);}
  }
  if(g.waypoint>=0){
   Point p=zones[g.waypoint].p;float d=distance(p,g.player);
   float s=fminf(1.33f,111/fmaxf(1,d));
   box(178+(p.x-g.player.x)*s,886+(p.z-g.player.z)*s,14,14,0xf698fe);
   snprintf(line,sizeof line,"%s    %.2f km",zones[g.waypoint].name,d/1000);
   box(59,686,600,60,ink);text(82,701,22,line,0xf698fe);
  }
  text(66,770,16,"N");box(180,888,12,12,green);
  for(int i=5;i<=15;i+=2)dot(offset(g.player,g.yaw,i),green);
  if(g.done){
   box(495,370,930,288,ink);text(548,414,52,g.mode==1?"Finish":g.mode==3?"Swarm over":"Outbreak over",green);
   if(g.mode==3){
    snprintf(line,sizeof line,"Wave %d    %d pts    %d headshots    Best x%d    %d bosses",sw.wave,sw.score,sw.heads,sw.best,sw.bosses);
    text(550,490,23,line);
   }
   snprintf(line,sizeof line,"%02d:%02d   /   Cross to restart     Options for menu",int(g.clock)/60,int(g.clock)%60);
   text(550,540,30,line);
  }
 }
}
