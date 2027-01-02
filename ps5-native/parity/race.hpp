#include <cstddef>
#include <initializer_list>
// Native side of race12.js, and the small save file.
struct Rival{int type,rank;Point p;float y,angle,nose,bank,dents[4],gap;};
struct RaceState{
 int state=0,place=1,count=1,lap=0,laps=1,cp=0,cps=1,prize=0,medal=0,rivals=0;
 float t=-4,nitro=0,progress=0,draft=0;bool boosting=false,wrong=false;
 Point target{};Rival car[5]{};char names[6][24]{};
} rc;
static JSValue loadRace,gridRace,startRace,stopRace,tickRace,resetRace,autoRace;
static JSValue loaded12(JSContext*c,JSValueConst,int n,JSValueConst*a){
 double x=0,z=0;if(n<2||JS_ToFloat64(c,&x,a[0])<0||JS_ToFloat64(c,&z,a[1])<0)return JS_FALSE;
 return JS_NewBool(c,lookup(cell(x),cell(z))!=nullptr);
}
static int coverAt(Point p){
 Tile*t=lookup(cell(p.x),cell(p.z));if(!t)return 12;
 if(onDeck(p,.5f))return 12;
 int u=int((p.x-t->key.x*256)*2),v=int((p.z-t->key.z*256)*2);
 return u>=0&&v>=0&&u<512&&v<512?t->map[512*v+u]:12;
}
static JSValue land12(JSContext*c,JSValueConst,int n,JSValueConst*a){
 double x=0,z=0;if(n<2||JS_ToFloat64(c,&x,a[0])<0||JS_ToFloat64(c,&z,a[1])<0)return JS_NewInt32(c,12);
 return JS_NewInt32(c,coverAt({float(x),float(z)}));
}
static void raceBind(JSValue root){
 loadRace=JS_GetPropertyStr(cx,root,"load12");gridRace=JS_GetPropertyStr(cx,root,"grid12");
 startRace=JS_GetPropertyStr(cx,root,"start12");stopRace=JS_GetPropertyStr(cx,root,"stop12");
 tickRace=JS_GetPropertyStr(cx,root,"tick12");resetRace=JS_GetPropertyStr(cx,root,"reset12");
 autoRace=JS_GetPropertyStr(cx,root,"auto12");
}
static JSValue callRace(JSValue fn,std::initializer_list<double> vals){
 JSValue args[4];int n=0;for(double v:vals)args[n++]=JS_NewFloat64(cx,v);
 JSValue out=JS_Call(cx,fn,JS_UNDEFINED,n,args);
 if(JS_IsException(out))result(out);
 return out;
}
// Reads a JS array of numbers and releases it. Returns how many there were.
static int numbers(JSValue row,float*out,int most){
 if(!JS_IsObject(row)){JS_FreeValue(cx,row);return 0;}
 JSValue l=JS_GetPropertyStr(cx,row,"length");int n=0;JS_ToInt32(cx,&n,l);JS_FreeValue(cx,l);
 check(n<=most,"race output");
 for(int i=0;i<n;i++){
  JSValue v=JS_GetPropertyUint32(cx,row,i);double d=0;
  check(JS_ToFloat64(cx,&d,v)==0&&isfinite(d),"race number");JS_FreeValue(cx,v);out[i]=float(d);
 }
 JS_FreeValue(cx,row);return n;
}
static void raceInit(){
 long long n=lseek(fd,0,SEEK_END);check(n>8&&n<8000000&&lseek(fd,0,SEEK_SET)==0,"races.bin");
 auto raw=new uint8_t[n];take(raw,n);check(!memcmp(raw,"RTCR",4),"race format");
 JSValue buf=JS_NewArrayBufferCopy(cx,raw,n);delete[]raw;
 JSValue count=JS_Call(cx,loadRace,JS_UNDEFINED,1,&buf);JS_FreeValue(cx,buf);
 if(JS_IsException(count))result(count);
 int k=0;JS_ToInt32(cx,&k,count);JS_FreeValue(cx,count);check(k==22,"race venues");
}
static void raceStop(){JS_FreeValue(cx,callRace(stopRace,{}));rc=RaceState{};}
static void raceStart(int k,int model,bool solo){
 rc=RaceState{};
 JSValue s=callRace(startRace,{double(k),double(model),double(solo)});
 const char*p=JS_ToCString(cx,s);int i=0,j=0;
 for(const char*q=p;q&&*q&&i<6;q++){if(*q=='|'){i++;j=0;}else if(j<23){rc.names[i][j++]=*q;rc.names[i][j]=0;}}
 rc.count=i+1;rc.place=rc.count;if(p)JS_FreeCString(cx,p);JS_FreeValue(cx,s);
}
static void raceTick(float dt,bool boost){
 float v[17+5*13];int n=numbers(callRace(tickRace,{dt,double(boost)}),v,17+5*13);
 if(n<17)return;
 rc.state=int(v[0]);rc.t=v[1];rc.place=int(v[2]);rc.count=int(v[3]);rc.lap=int(v[4]);rc.laps=int(v[5]);
 rc.target={v[6],v[7]};rc.cp=int(v[8]);rc.cps=int(v[9]);rc.nitro=v[10];rc.boosting=v[11]>0;rc.wrong=v[12]>0;
 rc.prize=int(v[13]);rc.medal=int(v[14]);rc.progress=v[15];rc.draft=v[16];
 rc.rivals=(n-17)/13;
 for(int i=0;i<rc.rivals;i++){
  const float*q=v+17+13*i;Rival&r=rc.car[i];
  r.type=int(q[0]);r.p={q[1],q[3]};r.y=q[2];r.angle=q[4];r.nose=q[5];r.bank=q[6];memcpy(r.dents,q+7,16);r.rank=int(q[11]);r.gap=q[12];
 }
}
static const char*ordinal(int n){return n==1?"st":n==2?"nd":n==3?"rd":"th";}
static void clockText(char*out,size_t n,float t){
 if(t<0)t=0;int m=int(t/60);snprintf(out,n,"%d:%04.1f",m,t-60*m);
}

// Native progress only. It is not an Android save and is never mixed with one.
struct Save12{
 unsigned magic=0x32315452,size=sizeof(Save12);
 int cash=1500,volume=7,muted=0,station=-1,camera=0,model=0,swarmWave=0,swarmScore=0;
 struct {float best,solo;int wins,runs;} race[22]{};
 unsigned sum=0;
} save;
static bool saveDirty=false;
#ifdef HOST
static const char*savePath="rtc-save12.dat",*saveTemp="rtc-save12.tmp";
#else
static const char*savePath="/download0/rtc-save12.dat",*saveTemp="/download0/rtc-save12.tmp";
#endif
static unsigned saveSum(const Save12&s){
 unsigned h=2166136261u;auto p=(const uint8_t*)&s;
 for(size_t i=0;i<offsetof(Save12,sum);i++)h=(h^p[i])*16777619u;
 return h;
}
static bool saveRead(){
 Save12 s;int f=open(savePath,O_RDONLY);if(f<0)return false;
 bool ok=read(f,&s,sizeof s)==ssize_t(sizeof s);close(f);
 if(!ok||s.magic!=save.magic||s.size!=sizeof s||s.sum!=saveSum(s)){puts("Save file unreadable, keeping it and starting fresh");rename(savePath,saveTemp);return false;}
 save=s;return true;
}
static void saveWrite(){
 if(!saveDirty)return;
 saveDirty=false;save.sum=saveSum(save);
 int f=open(saveTemp,O_WRONLY|O_CREAT|O_TRUNC,0644);
 if(f<0){static bool said=false;if(!said)puts("Progress cannot be saved here");said=true;return;}
 bool ok=write(f,&save,sizeof save)==ssize_t(sizeof save)&&fsync(f)==0;close(f);
 if(!ok||rename(saveTemp,savePath)!=0)puts("Save failed");
}
