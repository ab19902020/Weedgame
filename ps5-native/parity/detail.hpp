static unsigned char widths[96],atlas[768*288];
static int detailFD,detailCount;
static Index details[6500];
static Index *findDetail(Index key){
 for(int i=0;i<detailCount;i++)if(details[i].x==key.x&&details[i].z==key.z)return details+i;
 return nullptr;
}
static void scenery(Tile&t,Index&k){
 check(k.len>0&&k.len<16000000&&lseek(detailFD,k.off,SEEK_SET)==k.off,"scenery index");
 int keep=fd;fd=detailFD;
 auto src=new unsigned char[k.len];take(src,k.len);fd=keep;
 unsigned long size=16000000;auto raw=new unsigned char[size];
 check(uncompress(raw,&size,src,k.len)==0&&size>=12,"scenery inflate");delete[]src;
 float base;int n,s;memcpy(&base,raw,4);memcpy(&n,raw+4,4);memcpy(&s,raw+8,4);
 check(n>=0&&n<1900000&&n%3==0&&s>=0&&s<2000&&size==12+8*n+76*s,"scenery length");
 Vertex*v=new Vertex[n+s*288];
 const int brick[]={0x99614d,0xc8a383,0xad715b,0xa8553c,0xe0d8ca,0xc39b71,0xcac6bc,0x926154};
 const int road[]={0x34383e,0x878681,0x979891,0x5d6163,0x888681,0x75443f,0x929488};
 for(int i=0;i<n;i++){
  auto p=raw+12+i*8;int16_t q[3];memcpy(q,p,6);
  int a=p[6],b=p[7],c=0x858581;float bias=0;
  if(b>=8)c=brick[b&7];
  if(b==1){c=road[a/4%7];bias=.018f;}
  if(b==2)c=a==0?0x414348:a>=60?0x494d4e:0xa09c93;
  if(b==3){c=a==4?0xeec247:0xeeeae1;bias=.065f;}
  if(b==4)c=(a%12==0?0x3e602a:a%12==4?0x63853e:0x526e35);
  v[i]={128+q[0]*.01f,base+q[1]*.01f+bias,128+q[2]*.01f,{uint8_t(c>>16),uint8_t(c>>8),uint8_t(c),uint8_t(b>=8?128+a:b)}};
 }
 int count=n;
 for(int i=0;i<s;i++){
  auto p=raw+12+n*8+76*i;float d[7];memcpy(d,p,28);char *name=(char*)p+28;
  float x=d[0],z=d[1],dx=d[2]-x,dz=d[3]-z,l=hypotf(dx,dz);
  if(l<1||d[6]<.2)continue;
  float len=0;for(int j=0;j<47&&name[j];j++)len+=widths[name[j]-32];
  if(len<=0)continue;
  float scale=fminf(d[6]*.91f/36,l*.9f/len),start=(l-len*scale)*.5f;
  for(int a:{0,1,2,1,3,2}){
   float pct=.02f+.96f*(a%2);
   unsigned col=i%3==0?0x174438:i%3==1?0x1b2739:0x822b22;
   v[count++]={x+dx*pct+dz*.32f/l,base+d[4]+d[5]+(.5f-a/2)*d[6]*1.35f,z+dz*pct-dx*.32f/l,{uint8_t(col>>16),uint8_t(col>>8),uint8_t(col),32}};
  }
  for(int j=0;j<47&&name[j];j++){
   int ch=name[j]-32;
   for(int a:{0,1,2,1,3,2}){
    int u=a%2,w=a/2;
    float pct=1-(start+u*48*scale)/l;
    v[count++]={x+dx*pct+dz*.36f/l,base+d[4]+d[5]+(.5f-w)*48*scale,z+dz*pct-dx*.36f/l,{uint8_t(ch%16+u),uint8_t(ch/16+w),255,64}};
   }
   start+=widths[ch]*scale;
  }
 }
 delete[]raw;
 if(count)t.extra={rtc_add(gpu,v,count,atlas,768,288,false)};
 delete[]v;
}
