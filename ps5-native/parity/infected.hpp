// One dynamic draw for the infected. Four closest use the original close meshes.
struct Infected8 {
 static constexpr int limit=36*7000+4*57000;
 struct Vec{float x,y,z;};
 struct Body{unsigned n,count;Vec *rest;uint32_t *uv;uint8_t *bones,*weights;uint16_t *idx;} body[11][2];
 struct Clip{unsigned n;float *keys;} clips[12];
 Vertex *vertices;
 Vec *points;
 Mesh batch;
 unsigned used;
 void loadData(){
  unsigned magic;take(&magic,4);check(magic==0x3844455a,"infected format");
  for(auto&c:clips){
   take(&c.n,4);check(c.n>1&&c.n<400,"infected clip");
   c.keys=new float[c.n*276];take(c.keys,c.n*276*4);
  }
  for(auto&lod:body)for(auto&m:lod){
   take(&m.n,4);take(&m.count,4);
   check(m.n<22000&&m.count<57000&&m.count%3==0,"infected mesh");
   m.rest=new Vec[m.n];m.uv=new uint32_t[m.n];m.bones=new uint8_t[m.n*4];m.weights=new uint8_t[m.n*4];m.idx=new uint16_t[m.count];
   take(m.rest,m.n*12);take(m.uv,m.n*4);take(m.bones,m.n*4);take(m.weights,m.n*4);take(m.idx,m.count*2);
   for(unsigned k=0;k<m.n*4;k++)check(m.bones[k]<23,"infected joint");
   for(unsigned k=0;k<m.count;k++)check(m.idx[k]<m.n,"infected index");
  }
  auto pixels=new unsigned char[2048*1536*4];take(pixels,2048*1536*4);
  vertices=new Vertex[limit]{};points=new Vec[22000];
  batch={rtc_add(gpu,vertices,limit,pixels,2048,1536,false)};delete[] pixels;
 }
 void append(const Enemy&e,int kind,int anim,float seconds,float scale,bool close){
  const auto &m=body[kind][close?0:1];auto&clip=clips[anim];
  check(used+m.count<=limit,"infected batch");
  float frame=seconds*30;
  if((anim>=4&&anim<=8)||anim==11)frame=fminf(frame,clip.n-1.001f);
  else frame=fmodf(frame,float(clip.n-1));
  int k=int(frame);float f=frame-k,M[276];auto p=clip.keys+k*276;
  for(int j=0;j<276;j++)M[j]=p[j]+(p[j+276]-p[j])*f;
  float a=e.angle+3.14159265f,c=cosf(a)*scale,s=sinf(a)*scale,base=ground(e.p);
  for(unsigned i=0;i<m.n;i++){
   Vec q=m.rest[i],v={};
   for(int j=0;j<4;j++){
    int ix=i*4+j;float w=m.weights[ix]/255.f;if(!w)continue;
    auto t=M+m.bones[ix]*12;
    v.x+=w*(t[0]*q.x+t[1]*q.y+t[2]*q.z+t[3]);
    v.y+=w*(t[4]*q.x+t[5]*q.y+t[6]*q.z+t[7]);
    v.z+=w*(t[8]*q.x+t[9]*q.y+t[10]*q.z+t[11]);
   }
   points[i]={e.p.x+v.x*c-v.z*s,base+v.y*scale,e.p.z+v.x*s+v.z*c};
  }
  for(unsigned j=0;j<m.count;j++){
   auto i=m.idx[j];auto &v=vertices[used++];memcpy(&v,points+i,12);memcpy(v.color,m.uv+i,4);
  }
 }
 void render(Game &g){
  used=0;
  for(int i=0;i<36;i++){
   auto&e=g.enemies[i];if(!e.hp)continue;
   float d=distance(e.p,g.player);int closer=0;
   for(int j=0;j<36;j++)if(g.enemies[j].hp){
    float other=distance(g.enemies[j].p,g.player);
    if(other<d||(other==d&&j<i))closer++;
   }
   int kind=g.mode==3?e.skin:(i%10<5?i%10:i%10+1),anim=g.mode==3?e.clip:d<1.45f?4:rush?2:1;
   float time=g.mode==3?e.animTime:fmodf(g.phase+i*.38f,d<1.45f?.8f:10.f);
   check(kind>=0&&kind<11&&anim>=0&&anim<12&&time>=0&&isfinite(time),"infected pose");
   append(e,kind,anim,time,kind==5?1.28f:kind==3?1.09f:1.f,d<18&&closer<4);
  }
  if(used){
   check(rtc_pose(gpu,batch.resource,vertices,used),"infected upload");
   draw(batch,14);
  }
 }
};
static Infected8 infected;
