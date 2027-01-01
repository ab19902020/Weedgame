// Cal's dev-87 rig. Matrices are row-major affine transforms, 54 joints.
extern "C" bool rtc_pose(void*,void*,const void*,unsigned);
struct Rig{
 struct Vec{float x,y,z;};
 struct Clip{unsigned frames;float* keys;};
 static constexpr int K=54*12;
 Clip clips[8];unsigned nv,ni;Vec *rest,*points;uint16_t *bones;float*weights;
 uint32_t *uv,*indices;Vertex*vertices;
 float blended[K],from[K],fade=1,time=0,turn=0;
 int pose=-1;
 void init(){
  unsigned magic,clipsN;take(&magic,4);take(&nv,4);take(&ni,4);take(&clipsN,4);
  check(magic==0x36474952&&nv==22444&&ni==96000&&clipsN==8,"Cal rig");
  auto tex=new unsigned char[4194304];take(tex,4194304);
  rest=new Vec[nv];points=new Vec[nv];bones=new uint16_t[nv*4];weights=new float[nv*4];
  uv=new uint32_t[nv];indices=new uint32_t[ni];vertices=new Vertex[ni]{};
  take(rest,nv*12);take(bones,nv*8);take(weights,nv*16);take(uv,nv*4);take(indices,ni*4);
  for(unsigned i=0;i<4*nv;i++)check(bones[i]<54,"joint range");
  for(unsigned i=0;i<ni;i++)check(indices[i]<nv,"Cal index");
  for(auto&c:clips){take(&c.frames,4);check(c.frames>1&&c.frames<300,"Cal clip");c.keys=new float[c.frames*K];take(c.keys,c.frames*K*4);}
  rtc_free(cal.resource);cal={rtc_add(gpu,vertices,ni,tex,1024,1024,false)};delete[]tex;
 }
 void reset(){pose=-1;time=turn=0;}
 void animate(int id,float dt,float rate,float angle){
  if(pose!=id){
   if(pose>=0)memcpy(from,blended,sizeof from);
   fade=pose<0?1:0;pose=id;time=0;
  }
  auto&clip=clips[id];float end=clip.frames-1;
  time+=dt*30*rate;time=id>=5?fminf(time,end):fmodf(time,end);
  int i=int(time),j=i+1<int(clip.frames)?i+1:i;float t=time-i;
  fade=fminf(1,fade+dt*8);float a=fade*fade*(3-2*fade);
  for(int k=0;k<K;k++){
   float v=clip.keys[i*K+k]*(1-t)+clip.keys[j*K+k]*t;
   blended[k]=fade>=1?v:from[k]*(1-a)+a*v;
  }
  float diff=angle-turn;turn+=atan2f(sinf(diff),cosf(diff))*fminf(1,dt*15);
 }
 void upload(){
  if(pose<0)animate(0,0,1,0);
  for(unsigned i=0;i<nv;i++){
   Vec p=rest[i],r={};
   for(int j=0;j<4;j++){
    float w=weights[4*i+j];if(w<=0)continue;
    float*m=blended+12*bones[4*i+j];
    r.x+=w*(m[0]*p.x+m[1]*p.y+m[2]*p.z+m[3]);
    r.y+=w*(m[4]*p.x+m[5]*p.y+m[6]*p.z+m[7]);
    r.z+=w*(m[8]*p.x+m[9]*p.y+m[10]*p.z+m[11]);
   }
   points[i]=r;
  }
  for(unsigned i=0;i<ni;i++){
   auto k=indices[i];memcpy(vertices+i,points+k,12);memcpy(vertices[i].color,uv+k,4);
  }
  check(rtc_pose(gpu,cal.resource,vertices,ni),"Cal pose upload");
 }
};
static Rig rig;
