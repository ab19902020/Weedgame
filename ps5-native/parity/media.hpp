// Immutable dev-87 audio bank. Only the mixer thread advances playback.
#include <atomic>
struct Song9 {char title[64];int clip;float gain;};
struct Station9 {char name[32];unsigned colour;int count;Song9 songs[16];};
struct Recording9 {int bytes;unsigned char *data;};
struct Decoder9 {
 int index=0,predict=0,nibble=0;
 int next(const Recording9& clip){
  static const int steps[]={7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767};
  static const int shift[]={-1,-1,-1,-1,2,4,6,8};
  int code=(clip.data[nibble/2]>>(nibble%2?0:4))&15;
  nibble++;
  int step=steps[index],d=(step>>3)+(code&4?step:0)+(code&2?step>>1:0)+(code&1?step>>2:0);
  index+=shift[code&7];if(index<0)index=0;if(index>88)index=88;
  predict+=code&8?-d:d;
  if(predict<-32768)predict=-32768;
  if(predict>32767)predict=32767;
  return predict;
 }
};
struct Media9 {
 Station9 stations[6];Recording9 clips[100];int voices[9][6],count;
 std::atomic<int> station{-1},volume{7},skip{0},speak{-1},playing[6]{},elapsed[6]{};
 std::atomic<bool> car{false},muted{false};
 Decoder9 cursor[6],speech;
 int voice=-1,rotation[9]{},previous=-1,active=-1;
 float gain=0,last=0;
 void init(){
  int magic;take(&magic,4);take(&count,4);check(magic==0x39435452&&count==90,"media bank");
  for(auto&s:stations){
   take(s.name,32);take(&s.colour,4);take(&s.count,4);
   check(s.count>0&&s.count<=16,"playlist");
   take(s.songs,sizeof(Song9)*s.count);
   for(int i=0;i<s.count;i++)check(unsigned(s.songs[i].clip)<unsigned(count),"track");
  }
  take(voices,sizeof voices);
  for(auto &row:voices)for(int id:row)check(unsigned(id)<unsigned(count),"voice");
  for(int i=0;i<count;i++){
   auto& c=clips[i];take(&c.bytes,4);check(c.bytes>0&&c.bytes<32000000,"recording length");
   c.data=new unsigned char[c.bytes];take(c.data,c.bytes);
  }
 }
 void say(int group){
  voice=voices[group][rotation[group]++%6];speech={};
 }
 void begin(){
  active=muted.load()?-1:station.load();
  int request=speak.exchange(-1);
  if(request>=0)say(request);
  if(active!=previous){
   if(voice>=0&&voice>=voices[7][0])voice=-1;
   previous=active;
  }
  int change=skip.exchange(0);
  if(active<0)return;
  auto&s=stations[active];
  if(change){
   playing[active]=(playing[active]+s.count+change)%s.count;
   cursor[active]={};
  }
  elapsed[active]=cursor[active].nibble/24000;
 }
 float sample(int i){
  if(i&1)return last;
  float v=0;
  if(voice>=0){
   auto &c=clips[voice];v=speech.next(c)*.72f;
   if(speech.nibble>=2*c.bytes)voice=-1;
  }
  if(active>=0){
   auto &s=stations[active];auto &d=cursor[active];
   auto &song=s.songs[playing[active].load()];auto &c=clips[song.clip];
   float target=volume.load()*(car.load()?.061f:.031f)*(voice>=0?.24f:1.f);
   gain+=(target-gain)*.002f;
   v+=d.next(c)*gain*song.gain;
   if(d.nibble==2*c.bytes){
    d={};playing[active]=(playing[active]+1)%s.count;
    if(active<4&&voice<0&&volume.load())say(active==0?7:8);
   }
  }
  last=v;return v;
 }
} media;
