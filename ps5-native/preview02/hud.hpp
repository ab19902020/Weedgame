struct UI {float x,y,u,v;unsigned color;};
static UI batch[30000];static int used;
static unsigned char widths[96];static GLuint panel,va,vb,font;
static void uiInit(){
 panel=glCreateProgram();
 glAttachShader(panel,shader(GL_VERTEX_SHADER,R"(#version 330 core
 layout(location=0)in vec4 pt;layout(location=1)in vec4 col;out vec2 uv;out vec4 tint;
 void main(){uv=pt.zw;tint=col;gl_Position=vec4(pt.x/960.-1.,1.-pt.y/540.,0,1);}
 )"));
 glAttachShader(panel,shader(GL_FRAGMENT_SHADER,R"(#version 330 core
 in vec2 uv;in vec4 tint;uniform sampler2D tex;out vec4 pixel;
 void main(){pixel=tint;if(uv.x>=0.)pixel.a*=texture(tex,uv).r;}
 )"));
 glLinkProgram(panel);int ok;glGetProgramiv(panel,GL_LINK_STATUS,&ok);check(ok,"HUD program");
 glGenVertexArrays(1,&va);glBindVertexArray(va);glGenBuffers(1,&vb);glBindBuffer(GL_ARRAY_BUFFER,vb);
 glVertexAttribPointer(0,4,GL_FLOAT,GL_FALSE,20,nullptr);glVertexAttribPointer(1,4,GL_UNSIGNED_BYTE,GL_TRUE,20,(void*)16);
 glEnableVertexAttribArray(0);glEnableVertexAttribArray(1);
 static unsigned char atlas[768*288];take(widths,sizeof widths);take(atlas,sizeof atlas);
 glGenTextures(1,&font);glBindTexture(GL_TEXTURE_2D,font);
 glTexImage2D(GL_TEXTURE_2D,0,GL_R8,768,288,0,GL_RED,GL_UNSIGNED_BYTE,atlas);
 glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MIN_FILTER,GL_LINEAR);glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MAG_FILTER,GL_LINEAR);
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
static void hud(Game&g){
 glUseProgram(panel);glDisable(GL_DEPTH_TEST);glEnable(GL_BLEND);glBlendFunc(GL_SRC_ALPHA,GL_ONE_MINUS_SRC_ALPHA);
 glBindTexture(GL_TEXTURE_2D,font);glBindVertexArray(va);glBindBuffer(GL_ARRAY_BUFFER,vb);used=0;
 unsigned green=0xc2ff54,ink=0x0d1717;char line[128];
 if(g.menu){
  box(0,0,1920,1080,0x081216,140);box(92,96,930,884,ink);box(92,96,9,884,green);
  text(151,151,24,"RUN THE COUNTY     /     PS5     02",green);
  text(147,202,60,"Play");
  const char* label[]={"Mode",g.mode==1?"Route":"Travel to","Vehicle","Time","Start"};
  const char* item[]={modes[g.mode],g.mode==1?races[g.race].name:zones[g.zone].name,garage[g.model],g.night?"Night":"Day","Cross to play"};
  for(int i=0;i<5;i++){
   int y=324+i*92;bool active=i==g.row;
   box(143,y,825,80,active?green:0x213030);
   text(168,y+24,25,label[i],active?ink:0xc4cfc8);text(377,y+22,strlen(item[i])>30?21:27,item[i],active?ink:0xffffff);
  }
  text(149,818,23,"D-pad   Select and change      Cross   Start      Options   Back");
  text(149,869,22,"Hold L2 to skip 10 districts at a time.",green);
 }else{
  box(58,55,510,98,ink,224);box(58,55,6,98,green);
  text(84,68,20,modes[g.mode],green);text(84,98,27,zones[nearest(g.player)].name);
  box(1455,57,404,71,ink,225);
  snprintf(line,sizeof line,"%02d:%02d     %s",int(g.clock)/60,int(g.clock)%60,"Options   Menu");text(1482,78,25,line);
  if(g.driving){
   snprintf(line,sizeof line,"%03d  MPH",int(fabsf(g.speed)*2.23694f));
   box(1568,907,287,109,ink,222);text(1590,920,44,line);text(1592,977,19,garage[g.model],green);
  }else if(distance(g.vehicle,g.player)<4.2f){box(763,898,394,66,ink,223);text(792,916,25,"Triangle     Enter vehicle",green);}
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
  if(!g.driving)dot(g.vehicle,0x4ad7ff);
  if(g.mode==1&&!g.done){
   Race&r=races[g.race];for(int i=g.next;i<r.n&&i<g.next+50;i++)dot(r.line[i],0xffbf3b);
   snprintf(line,sizeof line,"Lap %d / %d     %d%%",g.lap,r.laps,int(100.f*g.next/r.n));
   box(784,55,352,64,ink);text(818,69,28,line,green);
  }
  if(g.mode==2){
   for(auto&e:g.enemies)if(e.hp)dot(e.p,0xff674f);
   snprintf(line,sizeof line,"Health %d      Kills %d",int(g.hp),g.kills);
   box(58,164,354,65,ink);text(82,181,24,line,0xffbd85);
   if(!g.driving){box(947,526,26,3,0xffffff);box(959,514,3,26,0xffffff);}
   if(ttl>0){box(612,174,700,65,ink);text(637,193,22,feed,green);}
  }
  text(66,770,16,"N");box(180,888,12,12,green);
  for(int i=5;i<=15;i+=2)dot(offset(g.player,g.yaw,i),green);
  if(g.done){
   box(495,370,930,288,ink);text(548,414,52,g.mode==1?"Finish":"Outbreak over",green);
   snprintf(line,sizeof line,"%02d:%02d   /   Cross to restart     Options for menu",int(g.clock)/60,int(g.clock)%60);
   text(550,540,30,line);
  }
 }
 glBufferData(GL_ARRAY_BUFFER,used*sizeof(UI),batch,GL_STREAM_DRAW);glDrawArrays(GL_TRIANGLES,0,used);glDisable(GL_BLEND);
}
