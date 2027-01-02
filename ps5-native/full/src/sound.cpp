// Web Audio for the original game: the node graph, its parameters and the music player, mixed on one thread at 48 kHz.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <fcntl.h>
#include <unistd.h>
#include <sys/stat.h>
#include <pthread.h>
#include <atomic>
#include <algorithm>
#include <complex>
#include <memory>
#include <string>
#include <unordered_map>
#include <vector>
#include "host.hpp"
#include "sound.h"
#include "opus.h"
#define MINIMP3_IMPLEMENTATION
#include "minimp3.h"
#include "ui.h"
static const int Q=128;static const double RATE=48000;
typedef std::complex<float> cf;
static void fft(cf*a,int n,bool inv){for(int i=1,j=0;i<n;i++){int b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j)std::swap(a[i],a[j]);}
 static thread_local std::vector<cf> w;static thread_local int wn;if(wn!=n){wn=n;w.resize(n/2);for(int i=0;i<n/2;i++)w[i]=std::polar(1.f,float(-2*M_PI*i/n));}
 for(int l=2;l<=n;l<<=1){int h=l/2,s=n/l;for(int i=0;i<n;i+=l)for(int k=0;k<h;k++){auto t=w[k*s];float ti=inv?-t.imag():t.imag();auto x=a[i+k+h];cf v(x.real()*t.real()-x.imag()*ti,x.real()*ti+x.imag()*t.real()),u=a[i+k];a[i+k]=u+v;a[i+k+h]=u-v;}}}

// ---- files -------------------------------------------------------------
struct Packet{uint32_t at,n;};
struct Clip{std::vector<uint8_t> own;const uint8_t*d=nullptr;size_t n=0;int kind=0,ch=1,rate=48000,skip=0;int64_t frames=0;std::vector<Packet> packs;std::vector<uint8_t> joined;int64_t lead(int i)const{return kind==1?i:i;}};
static int opusLen(const uint8_t*p,int n){int s=opus_packet_get_samples_per_frame(p,48000),k=opus_packet_get_nb_frames(p,n);return k>0?s*k:0;}
// Finds the packets of a file without decoding them
static bool openClip(Clip&c,const uint8_t*d,size_t n){c.d=d;c.n=n;if(n<44)return false;
 // The older effects are Vorbis. They are short, so they are unpacked at once
 if(!memcmp(d,"OggS",4)&&!memcmp(d+28,"\1vorbis",7)){uint32_t k=0,ch=0,hz=0;auto o=ui_vorbis(d,n,&k,&ch,&hz);if(o&&k&&ch>0&&ch<=2){c.ch=ch;c.rate=hz;c.joined.assign((uint8_t*)o,(uint8_t*)(o+(size_t)k*ch));c.d=c.joined.data();c.n=c.joined.size();c.packs.push_back({0,(uint32_t)c.n});c.frames=k;c.kind=3;}if(o)ui_vorbis_free(o,(size_t)k*ch);return c.kind==3;}
 if(!memcmp(d,"OggS",4)){c.kind=1;size_t p=0;std::vector<uint8_t> part;int head=0;int64_t last=0;
  while(p+27<=n&&!memcmp(d+p,"OggS",4)){int s=d[p+26];if(p+27+s>n)break;int64_t g;memcpy(&g,d+p+6,8);size_t q=p+27+s;for(int i=0;i<s;i++){int l=d[p+27+i];if(q+l>n)break;part.insert(part.end(),d+q,d+q+l);q+=l;if(l==255)continue;
    if(head==0){if(part.size()<19||memcmp(&part[0],"OpusHead",8))return false;c.ch=part[9];c.skip=part[10]|part[11]<<8;if(c.ch<1||c.ch>2)return false;}else if(head>1&&!part.empty()){c.packs.push_back({(uint32_t)c.joined.size(),(uint32_t)part.size()});c.joined.insert(c.joined.end(),part.begin(),part.end());}
    head++;part.clear();}if(g>0)last=g;p=q;}
  int64_t total=0;for(auto&k:c.packs)total+=opusLen(&c.joined[k.at],k.n);c.frames=std::max<int64_t>(0,std::min(total,last>0?last:total)-c.skip);return !c.packs.empty();}
 if(!memcmp(d,"RIFF",4)){c.kind=3;size_t p=12;while(p+8<=n){uint32_t l;memcpy(&l,d+p+4,4);if(!memcmp(d+p,"fmt ",4)&&p+24<=n){if((d[p+8]|d[p+9]<<8)!=1||d[p+22]!=16)return false;c.ch=d[p+10];memcpy(&c.rate,d+p+12,4);}if(!memcmp(d+p,"data",4)){l=std::min<size_t>(l,n-p-8);c.packs.push_back({(uint32_t)p+8,l});if(c.ch<1||c.ch>2)return false;c.frames=l/2/c.ch;return true;}p+=8+l+(l&1);}return false;}
 c.kind=2;size_t p=0;if(!memcmp(d,"ID3",3))p=10+(d[6]<<21|d[7]<<14|d[8]<<7|d[9]);mp3dec_t m;mp3dec_init(&m);mp3dec_frame_info_t f;bool first=true;
 while(p<n){int k=mp3dec_decode_frame(&m,d+p,(int)std::min<size_t>(n-p,1<<20),nullptr,&f);if(!f.frame_bytes)break;if(k){if(first){c.ch=f.channels;c.rate=f.hz;first=false;}c.packs.push_back({(uint32_t)(p+f.frame_offset),(uint32_t)(f.frame_bytes-f.frame_offset)});c.frames+=k;}p+=f.frame_bytes;}
 return !c.packs.empty()&&c.ch<=2;}
struct Reader{Clip*c;OpusDecoder*o=nullptr;mp3dec_t m;size_t at=0;int drop=0;float pcm[5760*2];int have=0,used=0;
 Reader(Clip*c):c(c){int e;if(c->kind==1)o=opus_decoder_create(48000,c->ch,&e);mp3dec_init(&m);drop=c->skip;}~Reader(){if(o)opus_decoder_destroy(o);}
 bool more(){while(at<c->packs.size()){auto k=c->packs[at];used=0;
   if(c->kind==3){int f=(int)std::min<size_t>(1024,k.n/2/c->ch-wav);if(f<=0){at++;wav=0;continue;}for(int i=0;i<f*c->ch;i++){int16_t v;memcpy(&v,c->d+k.at+(wav*c->ch+i)*2,2);pcm[i]=v/32768.f;}wav+=f;have=f;}
   else if(c->kind==1){at++;have=opus_decode_float(o,&c->joined[k.at],k.n,pcm,5760,0);if(have<0)have=0;}
   else{at++;int16_t t[MINIMP3_MAX_SAMPLES_PER_FRAME];mp3dec_frame_info_t f;have=mp3dec_decode_frame(&m,c->d+k.at,k.n,t,&f);if(f.channels!=c->ch)have=0;for(int i=0;i<have*c->ch;i++)pcm[i]=t[i]/32768.f;}
   int s=std::min(have,drop);used=s;drop-=s;if(used<have)return true;}return false;}
 size_t wav=0;
 void seek(int64_t f){have=used=0;if(c->kind==3){at=0;wav=std::min<int64_t>(f,c->frames);return;}int64_t t=f+c->skip,p=0;size_t i=0;int warm=c->kind==1?4:2;
  auto len=[&](size_t i){return c->kind==1?opusLen(&c->joined[c->packs[i].at],c->packs[i].n):int(c->frames/c->packs.size());};
  for(;i<c->packs.size();i++){int l=len(i);if(p+l>t)break;p+=l;}for(;warm&&i;warm--)p-=len(--i);at=i;drop=int(t-p);if(o)opus_decoder_ctl(o,OPUS_RESET_STATE);mp3dec_init(&m);}
};
float*soundDecode(const uint8_t*d,size_t n,int*ch,int*frames,int*rate){Clip c;if(!openClip(c,d,n)||c.frames<=0||c.frames>48000*1800)return nullptr;auto r=std::make_unique<Reader>(&c);
 // Buffers come out at the mixer's own rate
 auto src=std::vector<float>(c.frames*c.ch);int64_t k=0;while(k<c.frames&&r->more())for(;r->used<r->have&&k<c.frames;r->used++,k++)for(int j=0;j<c.ch;j++)src[k+j*c.frames]=r->pcm[r->used*c.ch+j];
 int64_t out=c.rate==48000?c.frames:int64_t(c.frames*48000./c.rate);auto p=(float*)malloc(std::max<size_t>(4,out*c.ch*4));if(!p)return nullptr;double step=c.rate/48000.;
 for(int j=0;j<c.ch;j++){auto s=&src[j*c.frames];if(step==1)memcpy(p+j*out,s,out*4);else for(int64_t i=0;i<out;i++){double x=i*step;int64_t a=(int64_t)x;float t=float(x-a);a=std::min(a,c.frames-1);p[j*out+i]=s[a]+(s[std::min(a+1,c.frames-1)]-s[a])*t;}}
 *ch=c.ch;*frames=(int)out;*rate=48000;return p;}

// ---- graph -------------------------------------------------------------
struct Sample{std::atomic<int> refs{1};int ch,n,rate;float*d;~Sample(){free(d);}};
static void drop(Sample*s){if(s&&--s->refs==0)delete s;}
enum{DEST,GAIN,BUFFER,OSC,BIQUAD,PANNER,STEREO,CONV,COMP,SHAPER,DELAY,ANALYSER,MEDIA,CONSTANT,LISTENER};
struct Event{int kind;float v;double t;float tc;};// 0 set, 1 linear, 2 exponential, 3 target
struct Node;
struct Param{float base=0,now=0,prev=0;std::vector<Event> ev;std::vector<Node*> in;double at=-1;
 float eval(double t){if(ev.empty())return base;
  size_t i=0;while(i<ev.size()&&ev[i].t<=t)i++;
  // What an earlier event left behind becomes the value to start from
  while(i>=2){start=value(0,ev[1].t);startT=ev[1].t;ev.erase(ev.begin());i--;}
  if(i==0){if(ev[0].kind==1||ev[0].kind==2)return ramp(base,startT,ev[0],t);return base;}
  if(i<ev.size()&&(ev[i].kind==1||ev[i].kind==2)){float v0=value(0,ev[0].t);if(ev[0].kind==3)v0=value(0,t);return ramp(v0,ev[0].t,ev[i],t);}
  float v=value(0,t);if(ev.size()==1&&(ev[0].kind!=3||fabsf(v-ev[0].v)<1e-7f)){base=ev[0].v;startT=ev[0].t;ev.clear();return base;}return v;}
 float start=0;double startT=0;bool begun=false;
 float ramp(float a,double ta,const Event&e,double t){if(t>=e.t||e.t<=ta)return e.v;if(t<=ta)return a;float k=float((t-ta)/(e.t-ta));return e.kind==1?a+(e.v-a)*k:a*e.v>0?a*powf(e.v/a,k):a;}
 float value(size_t i,double t){auto&e=ev[i];if(e.kind==3)return e.v+(start-e.v)*expf(-float(t-e.t)/std::max(1e-4f,e.tc));return e.v;}
 void add(Event e,double now){if(ev.empty()){start=base;startT=now;}ev.insert(std::upper_bound(ev.begin(),ev.end(),e,[](const Event&a,const Event&b){return a.t<b.t;}),e);}
 void cancel(double t){while(!ev.empty()&&ev.back().t>=t)ev.pop_back();}
};
struct Ctx{int64_t frames=0;bool on=false;Node*dest=nullptr,*ear=nullptr,*pad=nullptr;};
// What goes to the speaker of the first controller, mono, as a ring that the mixer fills and the speaker's own thread empties
static float padRing[8192];static std::atomic<unsigned> padIn{0},padOut{0};
struct Conv{static const int B=512;int parts=0,ch=1,at=0,fill=0;std::vector<cf> ir[2],hist[2];float in[2][B*2]={},out[2][B]={};
 Conv(Sample*s,bool norm){ch=s->ch;parts=(s->n+B-1)/B;float g=1;if(norm){double p=0;for(int i=0;i<s->n*s->ch;i++)p+=s->d[i]*(double)s->d[i];p=sqrt(p/(s->n*(double)s->ch));g=float(1/std::max(p,0.000125)*0.00125*(44100./s->rate));}
  for(int c=0;c<2;c++){ir[c].resize(parts*B*2);hist[c].assign(parts*B*2,0);auto d=s->d+(c<ch?c:0)*s->n;for(int p=0;p<parts;p++){auto x=&ir[c][p*B*2];for(int i=0;i<B&&p*B+i<s->n;i++)x[i]=d[p*B+i]*g;fft(x,B*2,false);}}}
 void block(){for(int c=0;c<2;c++){auto h=&hist[c][at*B*2];for(int i=0;i<B*2;i++)h[i]=in[c][i];fft(h,B*2,false);std::vector<cf> y(B*2);
   for(int p=0;p<parts;p++){auto a=&ir[c][p*B*2],b=&hist[c][((at-p+parts)%parts)*B*2];for(int i=0;i<=B;i++){float ar=a[i].real(),ai=a[i].imag(),br=b[i].real(),bi=b[i].imag();y[i]+=cf(ar*br-ai*bi,ar*bi+ai*br);}}
   for(int i=1;i<B;i++)y[B*2-i]=std::conj(y[i]);fft(y.data(),B*2,true);for(int i=0;i<B;i++)out[c][i]=y[B+i].real()/(B*2);memcpy(in[c],in[c]+B,B*4);}at=(at+1)%parts;}
};
struct Node{int id,type,mode=0;Ctx*x;bool js=true,live=false,ended=false,loop=false,silent=true;int ch=1;int64_t stamp=-1;std::vector<Param> p;std::vector<Node*> in,out;std::vector<std::pair<Node*,int>> mod;float o[2][Q]={};
 double when=0,end=1e300,pos=0,loopA=0,loopB=0,left=1e300;Sample*s=nullptr;double phase=0;float z[2][4]={};std::vector<float> line[2];size_t head=0;std::unique_ptr<Conv> conv;int quiet=0;
 float num[8]={};float env=0;std::vector<float> curve;std::vector<cf> wave;std::vector<float> smooth;
 std::unique_ptr<Clip> clip;std::unique_ptr<Reader> rd;double speed=1,mt=0;bool play=false;float vol=1,hold[2][2]={};
 ~Node(){drop(s);}
};
static pthread_mutex_t lock=PTHREAD_MUTEX_INITIALIZER;struct Hold{Hold(){pthread_mutex_lock(&lock);}~Hold(){pthread_mutex_unlock(&lock);}};
static std::unordered_map<int,Node*> nodes;static std::vector<Ctx*> ctxs;static std::vector<int> over;static std::vector<Node*> playing;static int ids;static double spent,most;
static void tidy(Node*n);
static void unlinkOut(Node*a,Node*b){auto i=std::find(a->out.begin(),a->out.end(),b);if(i!=a->out.end())a->out.erase(i);auto j=std::find(b->in.begin(),b->in.end(),a);if(j!=b->in.end())b->in.erase(j);}
static bool fed(Node*n){if(!n->in.empty())return true;for(auto&q:n->p)if(!q.in.empty())return true;return false;}
// A node goes when the script has let go of it, it is not playing and nothing plays into it
static void tidy(Node*n){if(n->js||n->live||n->type==DEST||n->type==LISTENER||fed(n))return;nodes.erase(n->id);auto o=n->out;auto m=n->mod;for(auto b:o)unlinkOut(n,b);for(auto&k:m){auto&v=k.first->p[k.second].in;v.erase(std::find(v.begin(),v.end(),n));}for(auto b:o)if(nodes.count(b->id)&&b!=n)tidy(b);for(auto&k:m)if(k.first!=n)tidy(k.first);delete n;}
static void pull(Node*n,int64_t stamp);
static void quietly(Node*n){memset(n->o,0,sizeof n->o);n->silent=true;}
// The parameter over this block: from a to b
static void run(Node*n,int k,float&a,float&b,int64_t st){auto&q=n->p[k];double t=n->x->frames/RATE;if(!q.begun){q.begun=true;q.now=q.eval(t);}a=q.now;b=q.eval(t+Q/RATE);q.now=b;if(!q.in.empty()){float s0=0,s1=0;for(auto m:q.in){pull(m,st);s0+=m->o[0][0];s1+=m->o[0][Q-1];}a+=s0;b+=s1;}}
static void gather(Node*n,int64_t st,float d[2][Q],int&ch,bool&silent){memset(d,0,sizeof(float)*2*Q);ch=1;silent=true;for(size_t i=0;i<n->in.size();i++){auto m=n->in[i];pull(m,st);if(m->silent)continue;silent=false;if(m->ch==2)ch=2;for(int c=0;c<2;c++)for(int j=0;j<Q;j++)d[c][j]+=m->o[c][j];}}
static void finishNode(Node*n){if(n->live){n->live=false;n->ended=true;over.push_back(n->id);}}
static void biquad(Node*n,float f,float det,float q,float g,float c[5]){double w=2*M_PI*std::clamp(f*exp2(det/1200.),1.,RATE/2-10)/RATE,cw=cos(w),sw=sin(w),b0=1,b1=0,b2=0,a0=1,a1=0,a2=0,A=pow(10,g/40.);int m=n->mode;
 double lin=m==0||m==1?pow(10,q/20.):std::max(1e-4f,q),al=sw/(2*lin),as=sw/2*M_SQRT2,r=2*sqrt(A)*as;
 if(m==0){b1=1-cw;b0=b2=b1/2;a0=1+al;a1=-2*cw;a2=1-al;}else if(m==1){b1=-(1+cw);b0=b2=-b1/2;a0=1+al;a1=-2*cw;a2=1-al;}else if(m==2){b0=al;b1=0;b2=-al;a0=1+al;a1=-2*cw;a2=1-al;}
 else if(m==3){b0=A*(A+1-(A-1)*cw+r);b1=2*A*(A-1-(A+1)*cw);b2=A*(A+1-(A-1)*cw-r);a0=A+1+(A-1)*cw+r;a1=-2*(A-1+(A+1)*cw);a2=A+1+(A-1)*cw-r;}
 else if(m==4){b0=A*(A+1+(A-1)*cw+r);b1=-2*A*(A-1+(A+1)*cw);b2=A*(A+1+(A-1)*cw-r);a0=A+1-(A-1)*cw+r;a1=2*(A-1-(A+1)*cw);a2=A+1-(A-1)*cw-r;}
 else if(m==5){b0=1+al*A;b1=a1=-2*cw;b2=1-al*A;a0=1+al/A;a2=1-al/A;}else if(m==6){b0=b2=1;b1=a1=-2*cw;a0=1+al;a2=1-al;}else{b0=1-al;b1=a1=-2*cw;b2=a0=1+al;a2=1-al;}
 c[0]=b0/a0;c[1]=b1/a0;c[2]=b2/a0;c[3]=a1/a0;c[4]=a2/a0;}
static void panner(Node*n,float&l,float&r,int64_t st){auto e=n->x->ear;float v[9],u[6],a,b;for(int i=0;i<9;i++)run(e,i,a,v[i],st),v[i]=e->p[i].now;for(int i=0;i<6;i++)run(n,i,a,u[i],st);(void)b;
 float d[3]={u[0]-v[0],u[1]-v[1],u[2]-v[2]},dist=sqrtf(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);float ref=n->num[0],mx=n->num[1],roll=n->num[2],g;
 if(n->mode==0){float k=std::clamp(dist,std::min(ref,mx),std::max(ref,mx));g=mx>ref?1-std::clamp(roll,0.f,1.f)*(k-ref)/(mx-ref):1;}else if(n->mode==1)g=ref>0?ref/(ref+roll*(std::max(dist,ref)-ref)):0;else g=ref>0?powf(std::max(dist,ref)/ref,-roll):0;
 float ol=sqrtf(u[3]*u[3]+u[4]*u[4]+u[5]*u[5]);if(ol>0&&dist>0&&(n->num[3]<360||n->num[4]<360)){float an=acosf(std::clamp(-(u[3]*d[0]+u[4]*d[1]+u[5]*d[2])/(ol*dist),-1.f,1.f))*114.59156f,i=n->num[3],o=n->num[4];g*=an<=i?1:an>=o?n->num[5]:1+(n->num[5]-1)*(an-i)/(o-i);}
 // Right = forward x up, then the angle on that plane
 float rx=v[4]*v[8]-v[5]*v[7],ry=v[5]*v[6]-v[3]*v[8],rz=v[3]*v[7]-v[4]*v[6],rl=sqrtf(rx*rx+ry*ry+rz*rz);float side=dist>1e-4f&&rl>0?(d[0]*rx+d[1]*ry+d[2]*rz)/(rl*dist):0;
 float az=(asinf(std::clamp(side,-1.f,1.f))/float(M_PI)+.5f)*float(M_PI)/2;l=cosf(az)*g;r=sinf(az)*g;}
static void play(Node*n){double step=n->speed*n->clip->rate/RATE;for(int i=0;i<Q;i++){n->mt+=step;while(n->mt>=1){n->mt-=1;if(n->rd->used>=n->rd->have&&!n->rd->more()){if(n->loop){n->rd->seek(0);n->pos=0;if(!n->rd->more()){n->play=false;return;}}else{n->play=false;n->ended=true;over.push_back(n->id);return;}}
   int c=n->clip->ch,u=n->rd->used++;for(int k=0;k<2;k++)n->hold[k][0]=n->hold[k][1],n->hold[k][1]=n->rd->pcm[u*c+(c==2?k:0)];n->pos++;}
  for(int k=0;k<2;k++)n->o[k][i]=(n->hold[k][0]+(n->hold[k][1]-n->hold[k][0])*float(n->mt))*n->vol;}}
static void pull(Node*n,int64_t st){if(n->stamp==st)return;n->stamp=st;float d[2][Q];bool si;int ch;float a,b;
 const double t0=double(n->x->frames);
 switch(n->type){
 case BUFFER:{if(!n->live||!n->s||n->when*RATE>=t0+Q){if(n->live&&!n->s&&n->when*RATE<t0)finishNode(n);quietly(n);for(int i=0;i<2;i++)run(n,i,a,b,st);return;}float ra,rb,da,db;run(n,0,ra,rb,st);run(n,1,da,db,st);auto s=n->s;double step=s->rate/RATE*rb*exp2(db/1200.);int j=std::max(0,(int)ceil(n->when*RATE-t0));memset(n->o,0,sizeof n->o);n->silent=false;n->ch=s->ch;
  double la=n->loopA*s->rate,lb=n->loopB>n->loopA?std::min<double>(n->loopB*s->rate,s->n):s->n;if(n->loopB<=n->loopA)la=0;
  for(;j<Q;j++){if((t0+j)/RATE>=n->end||n->left<=0){finishNode(n);break;}if(n->loop){if(n->pos>=lb&&lb>la)n->pos=la+fmod(n->pos-la,lb-la);}else if(n->pos>=s->n||n->pos<0){finishNode(n);break;}
   int i=(int)n->pos;float f=float(n->pos-i);int k=i+1;if(k>=s->n||(n->loop&&k>=lb))k=n->loop?(int)la:i;for(int c=0;c<2;c++){auto q=s->d+(c<s->ch?c:0)*(size_t)s->n;n->o[c][j]=q[i]+(q[k]-q[i])*f;}n->pos+=step;n->left-=fabs(step);}return;}
 case OSC:{float fa,fb,da,db;run(n,0,fa,fb,st);run(n,1,da,db,st);if(!n->live||n->when*RATE>=t0+Q){quietly(n);return;}memset(n->o,0,sizeof n->o);n->silent=false;n->ch=1;double wa=fa*exp2(da/1200.)/RATE,wb=fb*exp2(db/1200.)/RATE;
  // Saw and square are rounded at the jump (PolyBLEP), so high notes stay clean
  auto blep=[](double t,double w){if(w<=0)return 0.;if(t<w){t/=w;return t+t-t*t-1;}if(t>1-w){t=(t-1)/w;return t*t+t+t+1;}return 0.;};
  for(int j=std::max(0,(int)ceil(n->when*RATE-t0));j<Q;j++){if((t0+j)/RATE>=n->end){finishNode(n);break;}double w=wa+(wb-wa)*j/Q,t=n->phase,v,aw=fabs(w);switch(n->mode){case 0:v=sin(2*M_PI*t);break;case 1:v=(t<.5?1:-1)+blep(t,aw)-blep(fmod(t+.5,1),aw);break;case 2:{double u=fmod(t+.5,1);v=2*u-1-blep(u,aw);break;}case 3:v=t<.25?4*t:t<.75?2-4*t:4*t-4;break;default:{v=0;for(size_t k=1;k<n->wave.size()&&k*aw<.5;k++)v+=n->wave[k].real()*cos(2*M_PI*k*t)+n->wave[k].imag()*sin(2*M_PI*k*t);}}
   n->o[0][j]=n->o[1][j]=(float)v;n->phase+=w;n->phase-=floor(n->phase);}return;}
 case CONSTANT:{run(n,0,a,b,st);if(!n->live||n->when*RATE>=t0+Q){quietly(n);return;}if(t0/RATE>=n->end){finishNode(n);quietly(n);return;}n->silent=false;for(int j=0;j<Q;j++)n->o[0][j]=n->o[1][j]=a+(b-a)*j/Q;return;}
 case MEDIA:memset(n->o,0,sizeof n->o);n->silent=!n->play;n->ch=2;if(n->play&&n->rd)::play(n);return;
 case LISTENER:return;
 case DELAY:{run(n,0,a,b,st);if(n->line[0].empty()){size_t z=size_t(n->num[0]*RATE)+Q*2;for(auto&l:n->line)l.assign(z,0);}size_t z=n->line[0].size();int dl=std::clamp(int(b*RATE),Q,(int)z-Q-1);for(int c=0;c<2;c++)for(int j=0;j<Q;j++)n->o[c][j]=n->line[c][(n->head+j+z-dl)%z];n->ch=2;gather(n,st,d,ch,si);n->quiet=si?n->quiet+1:0;n->silent=n->quiet*Q>(int)z;for(int c=0;c<2;c++)for(int j=0;j<Q;j++)n->line[c][(n->head+j)%z]=d[c][j];n->head=(n->head+Q)%z;return;}
 }
 gather(n,st,d,ch,si);n->ch=ch;n->quiet=si?std::min(n->quiet+1,1<<20):0;
 switch(n->type){
 case DEST:memcpy(n->o,d,sizeof d);n->silent=si;return;
 case GAIN:run(n,0,a,b,st);if(si||(a==0&&b==0)){quietly(n);return;}n->silent=false;for(int c=0;c<2;c++)for(int j=0;j<Q;j++)n->o[c][j]=d[c][j]*(a+(b-a)*(j*(1.f/Q)));return;
 case BIQUAD:{float f,q,g,e;run(n,0,a,f,st);run(n,1,a,e,st);run(n,2,a,q,st);run(n,3,a,g,st);if(n->quiet>40){quietly(n);return;}n->silent=false;float k[5];biquad(n,f,e,q,g,k);for(int c=0;c<2;c++){float x1=n->z[c][0],x2=n->z[c][1],y1=n->z[c][2],y2=n->z[c][3];for(int j=0;j<Q;j++){float x=d[c][j],y=k[0]*x+k[1]*x1+k[2]*x2-k[3]*y1-k[4]*y2;x2=x1;x1=x;y2=y1;y1=fabsf(y)<1e-15f?0:y;n->o[c][j]=y;}if(!(fabsf(y1)<1e6f))x1=x2=y1=y2=0;n->z[c][0]=x1;n->z[c][1]=x2;n->z[c][2]=y1;n->z[c][3]=y2;}return;}
 case PANNER:{float l,r;panner(n,l,r,st);if(si){quietly(n);n->z[0][0]=l;n->z[0][1]=r;return;}n->silent=false;n->ch=2;float l0=n->z[0][0],r0=n->z[0][1];if(!n->z[0][2])l0=l,r0=r,n->z[0][2]=1;for(int j=0;j<Q;j++){float m=ch==1?d[0][j]:(d[0][j]+d[1][j])*.5f,k=j*(1.f/Q);n->o[0][j]=m*(l0+(l-l0)*k);n->o[1][j]=m*(r0+(r-r0)*k);}n->z[0][0]=l;n->z[0][1]=r;return;}
 case STEREO:{run(n,0,a,b,st);if(si){quietly(n);return;}n->silent=false;float v=std::clamp(b,-1.f,1.f);n->ch=2;if(ch==1){float x=(v+1)*float(M_PI)/4,l=cosf(x),r=sinf(x);for(int j=0;j<Q;j++)n->o[0][j]=d[0][j]*l,n->o[1][j]=d[0][j]*r;}else{float x=(v<=0?v+1:v)*float(M_PI)/2,l=cosf(x),r=sinf(x);for(int j=0;j<Q;j++){float L=d[0][j],R=d[1][j];if(v<=0)n->o[0][j]=L+R*l,n->o[1][j]=R*r;else n->o[0][j]=L*l,n->o[1][j]=R+L*r;}}return;}
 case CONV:{if(!n->conv||n->quiet*Q>(n->conv->parts+2)*Conv::B){quietly(n);return;}auto&k=*n->conv;n->silent=false;n->ch=2;for(int c=0;c<2;c++){memcpy(n->o[c],k.out[c]+k.fill,sizeof n->o[c]);memcpy(k.in[c]+Conv::B+k.fill,d[c],sizeof d[c]);}k.fill+=Q;if(k.fill==Conv::B){k.fill=0;k.block();}return;}
 case COMP:{float th,kn,ra,at,re;run(n,0,a,th,st);run(n,1,a,kn,st);run(n,2,a,ra,st);run(n,3,a,at,st);run(n,4,a,re,st);if(n->quiet>400){quietly(n);n->env=0;return;}n->silent=false;if(n->line[0].empty())for(auto&l:n->line)l.assign(288,0);// heard 6 ms late, as in the browser, so that it can act before a peak arrives
  auto curve=[&](float x){float y=x;if(x>th+kn)y=th+kn/2+(x-th-kn)/ra;else if(x>th&&kn>0){float u=(x-th)/kn;y=x+(1/ra-1)*u*u*kn/2;}return y;};float full=-curve(0)*.6f,ga=expf(-1/(std::max(at,.0005f)*48000)),gr=expf(-1/(std::max(re,.01f)*48000)),mk=powf(10,full/20);
  for(int j=0;j<Q;j++){float pk=std::max(fabsf(d[0][j]),fabsf(d[1][j])),x=pk>1e-5f?20*log10f(pk):-100,red=curve(x)-x;n->env=red<n->env?red+(n->env-red)*ga:red+(n->env-red)*gr;float g=powf(10,n->env/20)*mk;for(int q=0;q<2;q++){auto&w=n->line[q][n->head];n->o[q][j]=w*g;w=d[q][j];}n->head=(n->head+1)%288;}n->num[7]=n->env;return;}
 case SHAPER:if(si){quietly(n);return;}n->silent=false;for(int c=0;c<2;c++)for(int j=0;j<Q;j++){if(n->curve.empty()){n->o[c][j]=d[c][j];continue;}float u=std::clamp((d[c][j]+1)/2,0.f,1.f)*(n->curve.size()-1);size_t i=(size_t)u;float f=u-i;n->o[c][j]=n->curve[i]+(n->curve[std::min(i+1,n->curve.size()-1)]-n->curve[i])*f;}return;
 case ANALYSER:{memcpy(n->o,d,sizeof d);n->silent=si;if(n->line[0].empty())n->line[0].assign(32768,0);for(int j=0;j<Q;j++)n->line[0][(n->head+j)&32767]=ch==1?d[0][j]:(d[0][j]+d[1][j])/2;n->head+=Q;return;}
 }}
static void mix(int16_t*out,int frames){for(int f=0;f<frames;f+=Q){float s[2][Q]={},q[Q]={};{Hold h;static int64_t stamp;stamp++;for(auto x:ctxs){if(!x->on)continue;pull(x->dest,stamp);if(!x->dest->silent)for(int c=0;c<2;c++)for(int j=0;j<Q;j++)s[c][j]+=x->dest->o[c][j];
    pull(x->pad,stamp);if(!x->pad->silent)for(int j=0;j<Q;j++)q[j]+=(x->pad->o[0][j]+x->pad->o[1][j])*.5f;
    for(size_t i=0;i<playing.size();i++)if(playing[i]->x==x)pull(playing[i],stamp);x->frames+=Q;}
   for(size_t i=0;i<playing.size();)if(!playing[i]->live){auto n=playing[i];playing.erase(playing.begin()+i);tidy(n);}else i++;}
  for(int j=0;j<Q;j++)for(int c=0;c<2;c++)out[(f+j)*2+c]=(int16_t)lrintf(std::clamp(s[c][j],-1.f,1.f)*32767);
  unsigned w=padIn;if(w-padOut<=4096){for(int j=0;j<Q;j++)padRing[(w+j)&8191]=q[j];padIn=w+Q;}}}
static void speaker(int16_t*out,int n){unsigned r=padOut,w=padIn;if(w-r>3072)r=w-1024;bool have=w-r>=(unsigned)n;for(int j=0;j<n;j++)out[j]=have?(int16_t)lrintf(std::clamp(padRing[(r+j)&8191],-1.f,1.f)*32767):0;padOut=have?r+n:r;}

// ---- output ------------------------------------------------------------
#ifdef HOST
// On Linux the mix goes to sound.wav at the speed it would be heard, and the controller's speaker to speaker.wav
static void*outputPad(void*){auto f=fopen("speaker.wav","wb");uint32_t h[11]={0x46464952,0x7fffffff,0x45564157,0x20746d66,16,0x10001,48000,96000,0x100002,0x61746164,0x7fffff00};if(f)fwrite(h,4,11,f);int16_t b[256];double t=clockms();for(int64_t k=1;;k++){speaker(b,256);if(f)fwrite(b,1,sizeof b,f);double w=t+k*256/48.-clockms();if(w>0)usleep(useconds_t(w*1000));}}
static void*output(void*){auto f=fopen("sound.wav","wb");uint32_t h[11]={0x46464952,0x7fffffff,0x45564157,0x20746d66,16,0x20001,48000,192000,0x100004,0x61746164,0x7fffff00};if(f)fwrite(h,4,11,f);int16_t b[1024];double t=clockms();int64_t n=0;for(;;){double a=clockms();mix(b,512);double e=clockms()-a;spent+=e;most=std::max(most,e);if(f)fwrite(b,1,sizeof b,f);n++;double w=t+n*512/48.-clockms();if(w>0)usleep(useconds_t(w*1000));}}
#else
extern "C"{int sceAudioOutInit();int sceAudioOutOpen(int,int,int,unsigned,unsigned,unsigned);int sceAudioOutOutput(int,const void*);int sceAudioOutClose(int);}
extern "C" int sceUserServiceGetInitialUser(int*);
// The speaker in the controller is a port of its own, and silent while headphones are in it
static void*outputPad(void*){int port=-1;for(int k=0;k<60&&port<=0;k++){sleep(1);int user;if(sceUserServiceGetInitialUser(&user)<0)continue;port=sceAudioOutOpen(user,4,0,256,48000,0);if(k%20==0||port>0)printf("controller speaker %x\n",port);}if(port<=0)return nullptr;alignas(64) static int16_t b[2][256];for(int i=0;;i^=1){speaker(b[i],256);if(sceAudioOutOutput(port,b[i])<0)usleep(5000);}}
static void*output(void*){sceAudioOutInit();int port=sceAudioOutOpen(255,0,0,512,48000,1);if(port<0){printf("Audio unavailable %d\n",port);return nullptr;}alignas(64) static int16_t b[2][1024];for(int i=0;;i^=1){double a=clockms();mix(b[i],512);double e=clockms()-a;spent+=e;most=std::max(most,e);if(sceAudioOutOutput(port,b[i])<0)usleep(10000);}}
#endif
void soundStart(){pthread_attr_t k;pthread_attr_init(&k);pthread_attr_setstacksize(&k,1<<20);pthread_t t;if(!pthread_create(&t,&k,output,nullptr))pthread_detach(t);if(!pthread_create(&t,&k,outputPad,nullptr))pthread_detach(t);}

// ---- script side -------------------------------------------------------
static JSClassID nodeClass,sampleClass;
static void nodeGone(JSRuntime*,JSValue v){int id=(int)(intptr_t)JS_GetOpaque(v,nodeClass);Hold h;auto i=nodes.find(id);if(i!=nodes.end()){i->second->js=false;if(i->second->type==MEDIA){i->second->play=false;}tidy(i->second);}}
static void sampleGone(JSRuntime*,JSValue v){drop((Sample*)JS_GetOpaque(v,sampleClass));}
static void sampleFree(JSRuntime*,void*o,void*){drop((Sample*)o);}
static Node*node(JSValueConst v){auto i=nodes.find((int)(intptr_t)JS_GetOpaque(v,nodeClass));return i==nodes.end()?nullptr:i->second;}
static double D(JSContext*c,JSValueConst v){double d=0;JS_ToFloat64(c,&d,v);return d==d?d:0;}
#define N(name) static JSValue name(JSContext*c,JSValueConst,int argc,JSValueConst*a)
#define NODE(n) auto n=node(a[0]);if(!n)return JS_UNDEFINED
static JSValue wrapNode(JSContext*c,Node*n){auto o=JS_NewObjectClass(c,nodeClass);JS_SetOpaque(o,(void*)(intptr_t)n->id);return o;}
static Node*make(Ctx*x,int type){static const std::vector<float> first[]={{},{1},{1,0},{440,0},{350,0,1,0},{0,0,0,1,0,0},{0},{},{-24,30,12,.003f,.25f},{},{0},{},{},{1},{0,0,0,0,0,-1,0,1,0}};auto n=new Node;n->id=++ids;n->type=type;n->x=x;for(float v:first[type]){Param p;p.base=p.now=v;n->p.push_back(p);}if(type==PANNER){n->mode=1;n->num[0]=1;n->num[1]=10000;n->num[2]=1;n->num[3]=n->num[4]=360;}if(type==ANALYSER){n->num[0]=2048;n->num[1]=-100;n->num[2]=-30;n->num[3]=.8f;}nodes[n->id]=n;return n;}
// auContext() gives [destination, listener]; the rest name a node first
N(auContext){Hold h;auto x=new Ctx;x->dest=make(x,DEST);x->ear=make(x,LISTENER);x->pad=make(x,DEST);ctxs.push_back(x);auto r=JS_NewArray(c);JS_SetPropertyUint32(c,r,0,wrapNode(c,x->dest));JS_SetPropertyUint32(c,r,1,wrapNode(c,x->ear));JS_SetPropertyUint32(c,r,2,wrapNode(c,x->pad));return r;}
N(auRun){Hold h;NODE(n);n->x->on=JS_ToBool(c,a[1]);return JS_UNDEFINED;}
N(auTime){Hold h;NODE(n);return JS_NewFloat64(c,n->x->frames/RATE);}
N(auNode){Hold h;NODE(n);int t=(int)D(c,a[1]);if(t<=DEST||t>=LISTENER)return JS_ThrowRangeError(c,"node");return wrapNode(c,make(n->x,t));}
N(auLink){Hold h;NODE(n);auto m=node(a[1]);if(!m)return JS_UNDEFINED;int k=argc>2&&!JS_IsUndefined(a[2])?(int)D(c,a[2]):-1;if(k>=0){if(k<(int)m->p.size()){auto&v=m->p[k].in;if(std::find(v.begin(),v.end(),n)==v.end())v.push_back(n),n->mod.push_back({m,k});}}else if(std::find(m->in.begin(),m->in.end(),n)==m->in.end())m->in.push_back(n),n->out.push_back(m);return JS_UNDEFINED;}
N(auUnlink){Hold h;NODE(n);auto m=argc>1?node(a[1]):nullptr;int k=argc>2&&!JS_IsUndefined(a[2])?(int)D(c,a[2]):-1;std::vector<Node*> t;if(k<0)for(auto b:std::vector<Node*>(n->out))if(!m||m==b)unlinkOut(n,b),t.push_back(b);for(size_t i=0;i<n->mod.size();){auto q=n->mod[i];if(m&&!(q.first==m&&q.second==k)){i++;continue;}auto&v=q.first->p[q.second].in;v.erase(std::find(v.begin(),v.end(),n));n->mod.erase(n->mod.begin()+i);t.push_back(q.first);}std::sort(t.begin(),t.end());t.erase(std::unique(t.begin(),t.end()),t.end());std::vector<int> g;for(auto b:t)g.push_back(b->id);for(int b:g)if(nodes.count(b))tidy(nodes[b]);return JS_UNDEFINED;}
// auParam(node,k,kind,value,time,constant): kinds as in Event, 4 sets it now, 5 cancels from a time, 6 reads it, 7 cancels and holds
N(auParam){Hold h;NODE(n);int k=(int)D(c,a[1]),op=(int)D(c,a[2]);if(k<0||k>=(int)n->p.size())return JS_UNDEFINED;auto&q=n->p[k];double now=n->x->frames/RATE;if(op==6)return JS_NewFloat64(c,q.now);float v=(float)D(c,a[3]);double t=std::max(now,argc>4?D(c,a[4]):0);if(op==4){if(q.ev.empty())q.base=q.now=v;else{q.add({0,v,now,0},now);q.now=v;}}else if(op==5)q.cancel(t);else if(op==7){float e=q.eval(t);q.cancel(t);q.add({0,e,t,0},now);}else if(op>=0&&op<=3)q.add({op,v,t,argc>5?(float)D(c,a[5]):0},now);return JS_UNDEFINED;}
N(auStart){Hold h;NODE(n);if(n->live||n->ended)return JS_UNDEFINED;n->live=true;n->when=std::max(D(c,a[1]),n->x->frames/RATE);if(n->s){n->pos=std::max(0.,D(c,a[2]))*n->s->rate;if(!JS_IsUndefined(a[3]))n->left=D(c,a[3])*n->s->rate;}playing.push_back(n);return JS_UNDEFINED;}
N(auStop){Hold h;NODE(n);n->end=D(c,a[1]);return JS_UNDEFINED;}
// auSet(node,k,value): -1 is the mode, -2 loop, -3 and -4 its ends
N(auSet){Hold h;NODE(n);int k=(int)D(c,a[1]);double v=D(c,a[2]);if(k==-1)n->mode=(int)v;else if(k==-2)n->loop=v!=0;else if(k==-3)n->loopA=v;else if(k==-4)n->loopB=v;else if(k>=0&&k<8)n->num[k]=(float)v;return JS_UNDEFINED;}
N(auGet){Hold h;NODE(n);return JS_NewFloat64(c,n->num[(int)D(c,a[1])&7]);}
N(auBuffer){auto s=(Sample*)JS_GetOpaque(a[1],sampleClass);if(s)s->refs++;Conv*k=nullptr;{Hold h;auto n=node(a[0]);if(n&&n->type==CONV&&s){pthread_mutex_unlock(&lock);k=new Conv(s,JS_ToBool(c,a[2]));pthread_mutex_lock(&lock);}n=node(a[0]);if(n){if(n->type==CONV)n->conv.reset(k);else{drop(n->s);n->s=s;s=nullptr;}}}drop(s);return JS_UNDEFINED;}
N(auCurve){Hold h;NODE(n);uint8_t*p;size_t l;if(!bytesOf(c,a[1],p,l)){n->curve.clear();return JS_UNDEFINED;}if(n->type==OSC){uint8_t*q;size_t m;if(!bytesOf(c,a[2],q,m))return JS_UNDEFINED;n->mode=4;n->wave.resize(std::min(l,m)/4);float mx=0;for(size_t i=0;i<n->wave.size();i++)n->wave[i]=cf(((float*)p)[i],((float*)q)[i]);n->wave[0]=0;for(int i=0;i<512;i++){float v=0;for(size_t k=1;k<n->wave.size();k++)v+=n->wave[k].real()*cosf(2*float(M_PI)*k*i/512)+n->wave[k].imag()*sinf(2*float(M_PI)*k*i/512);mx=std::max(mx,fabsf(v));}if(mx>0)for(auto&v:n->wave)v/=mx;}else n->curve.assign((float*)p,(float*)p+l/4);return JS_UNDEFINED;}
JSValue soundBuffer(JSContext*c,float*d,int ch,int n,int rate){auto s=new Sample;s->ch=ch;s->n=n;s->rate=rate;s->d=d;auto r=JS_NewArray(c);auto o=JS_NewObjectClass(c,sampleClass);JS_SetOpaque(o,s);JS_SetPropertyUint32(c,r,0,o);for(int i=0;i<ch;i++){s->refs++;JS_SetPropertyUint32(c,r,i+1,JS_NewArrayBuffer(c,(uint8_t*)(d+(size_t)i*n),(size_t)n*4,sampleFree,s,false));}return r;}
N(auSample){int ch=(int)D(c,a[0]),n=(int)D(c,a[1]),r=(int)D(c,a[2]);if(ch<1||ch>2||n<1||n>48000*1800)return JS_ThrowRangeError(c,"AudioBuffer");auto d=(float*)calloc((size_t)ch*n,4);return d?soundBuffer(c,d,ch,n,r):JS_ThrowOutOfMemory(c);}
N(auEnded){std::vector<int> o;{Hold h;o.swap(over);}if(o.empty())return JS_NULL;auto r=JS_NewArray(c);for(size_t i=0;i<o.size();i++)JS_SetPropertyUint32(c,r,i,JS_NewInt32(c,o[i]));return r;}
N(auId){return JS_NewInt32(c,(int)(intptr_t)JS_GetOpaque(a[0],nodeClass));}
// auWave(analyser,bytes,0 frequency or 1 wave)
N(auWave){Hold h;NODE(n);uint8_t*p;size_t l;if(!bytesOf(c,a[1],p,l))return JS_UNDEFINED;int z=(int)n->num[0];if(n->line[0].empty()){memset(p,D(c,a[2])?128:0,l);return JS_UNDEFINED;}std::vector<cf> x(z);for(int i=0;i<z;i++)x[i]=n->line[0][(n->head-z+i)&32767];if(D(c,a[2])){for(size_t i=0;i<l&&i<(size_t)z;i++)p[i]=(uint8_t)std::clamp(128*(1+x[i].real()),0.f,255.f);return JS_UNDEFINED;}for(int i=0;i<z;i++)x[i]*=float(.42-.5*cos(2*M_PI*i/z)+.08*cos(4*M_PI*i/z));fft(x.data(),z,false);n->smooth.resize(z/2);for(int i=0;i<z/2;i++){n->smooth[i]=n->smooth[i]*n->num[3]+std::abs(x[i])/z*(1-n->num[3]);if((size_t)i<l)p[i]=(uint8_t)std::clamp(255/(n->num[2]-n->num[1])*(20*log10f(n->smooth[i]+1e-12f)-n->num[1]),0.f,255.f);}return JS_UNDEFINED;}
// The music player: auLoad(node,bytes) gives its length in seconds, auMedia(node,op,value) works it
N(auLoad){uint8_t*p;size_t l;if(!bytesOf(c,a[1],p,l))return JS_NULL;auto k=std::make_unique<Clip>();k->own.assign(p,p+l);if(!openClip(*k,k->own.data(),l))return JS_NULL;double s=k->frames/(double)k->rate;Hold h;NODE(n);n->play=false;n->pos=n->mt=0;n->ended=false;n->rd.reset();n->clip=std::move(k);n->rd=std::make_unique<Reader>(n->clip.get());return JS_NewFloat64(c,s);}
N(auMedia){Hold h;NODE(n);int op=(int)D(c,a[1]);double v=argc>2?D(c,a[2]):0;if(!n->rd)return JS_UNDEFINED;if(op==0)return JS_NewFloat64(c,n->pos/n->clip->rate);if(op==1)n->play=v!=0;else if(op==2){n->pos=std::clamp(v*n->clip->rate,0.,(double)n->clip->frames);n->rd->seek((int64_t)n->pos);}else if(op==3)n->vol=(float)v;else if(op==4)n->speed=std::clamp(v,0.,8.);else if(op==5)n->loop=v!=0;return JS_UNDEFINED;}
N(auSpent){static double t=clockms(),s;double now=clockms(),r=(spent-s)/(now-t)*100;s=spent;t=now;auto o=JS_NewArray(c);Hold h;JS_SetPropertyUint32(c,o,0,JS_NewFloat64(c,r));JS_SetPropertyUint32(c,o,1,JS_NewFloat64(c,most));JS_SetPropertyUint32(c,o,2,JS_NewInt32(c,nodes.size()));JS_SetPropertyUint32(c,o,3,JS_NewInt32(c,playing.size()));most=0;return o;}
void soundInstall(JSContext*c,JSValue g){auto r=JS_GetRuntime(c);JS_NewClassID(&nodeClass);JS_NewClassID(&sampleClass);JSClassDef n={"SoundNode",nodeGone},s={"SoundData",sampleGone};JS_NewClass(r,nodeClass,&n);JS_NewClass(r,sampleClass,&s);
#define P(f) JS_SetPropertyStr(c,g,#f,JS_NewCFunction(c,f,#f,6));
 P(auContext)P(auRun)P(auTime)P(auNode)P(auLink)P(auUnlink)P(auParam)P(auStart)P(auStop)P(auSet)P(auGet)P(auBuffer)P(auCurve)P(auSample)P(auEnded)P(auId)P(auWave)P(auLoad)P(auMedia)P(auSpent)
}
// Silence, and nothing left of the last page's graph
void soundReset(){Hold h;for(auto&k:nodes)delete k.second;nodes.clear();for(auto x:ctxs)delete x;ctxs.clear();playing.clear();over.clear();}
