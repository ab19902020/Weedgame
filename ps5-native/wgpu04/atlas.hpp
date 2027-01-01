struct Segment{float x,z,u,v,weight;};
static Segment *roads;
static int segments;
static void *chart;
static void atlasInit(){
 take(&segments,4);check(segments>0&&segments<=1000000,"road segments");
 roads=new Segment[segments];take(roads,sizeof(Segment)*segments);
}
static void paintChart(Game&g){
 static int last=-1,zoom=-1;
 if(last==g.selected&&zoom==g.zoom)return;
 last=g.selected;zoom=g.zoom;
 auto rgba=new unsigned[1536*864];
 for(int y=0;y<864;y++)for(int x=0;x<1536;x++)rgba[y*1536+x]=x%96==0||y%96==0?0xff292c1e:0xff1c2015;
 float sc=.048f*(1<<zoom);
 Point p=zones[last].p;
 for(int i=0;i<segments;i++){
  auto &a=roads[i];float x=768+(a.x-p.x)*sc,y=432+(a.z-p.z)*sc;
  float dx=(a.u-a.x)*sc,dy=(a.v-a.z)*sc;
  if(fabsf(x-768)>772+fabsf(dx)||fabsf(y-432)>436+fabsf(dy))continue;
  int steps=int(fmaxf(fabsf(dx),fabsf(dy)))+1;
  int r=a.weight>=3?2:a.weight==2?1:0;
  unsigned c=r==2?0xffaccfc6:r==1?0xff8b9682:0xff505c4e;
  for(int k=0;k<=steps;k++){
   int u=int(x+dx*k/steps),v=int(y+dy*k/steps);
   if(u<r||u>=1536-r||v<r||v>=864-r)continue;
   for(int dy=-r;dy<=r;dy++)for(int dx=-r;dx<=r;dx++){
    auto &pix=rgba[(v+dy)*1536+u+dx];if(c>pix)pix=c;
   }
  }
 }
 rtc_free(chart);chart=rtc_add(gpu,nullptr,0,rgba,1536,864,true);delete[]rgba;
}
