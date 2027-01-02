// Terrain plus the road decks over and under it, with dev-87's rule for which one you are standing on.
struct Deck{float ax,ay,az,bx,by,bz,half;};
struct DeckCell{int x,z,first,count;};
static Deck*decks;static DeckCell*deckCells;static unsigned*deckItems;static unsigned numDecks,numDeckCells;
// Height of the player's feet or wheels. Anything near the player is judged from there.
static float refY=0;static Point refAt{};
static void deckInit(){
 unsigned magic,n;take(&magic,4);check(magic==0x44435452,"RTCD");
 take(&numDecks,4);check(numDecks>0&&numDecks<400000,"decks");decks=new Deck[numDecks];take(decks,numDecks*sizeof(Deck));
 take(&numDeckCells,4);check(numDeckCells>0&&numDeckCells<400000,"deck cells");deckCells=new DeckCell[numDeckCells];take(deckCells,numDeckCells*sizeof(DeckCell));
 take(&n,4);check(n>0&&n<4000000,"deck items");deckItems=new unsigned[n];take(deckItems,n*4);
 for(unsigned i=0;i<numDeckCells;i++)check(deckCells[i].first>=0&&deckCells[i].count>0&&unsigned(deckCells[i].first+deckCells[i].count)<=n,"deck cell");
 for(unsigned i=0;i<n;i++)check(deckItems[i]<numDecks,"deck item");
}
static const DeckCell* deckCell(Point p){
 int x=int(floorf(p.x/32)),z=int(floorf(p.z/32)),a=0,b=int(numDeckCells)-1;
 while(a<=b){
  int m=(a+b)/2;const DeckCell&k=deckCells[m];
  if(k.x==x&&k.z==z)return &k;
  if(k.x<x||(k.x==x&&k.z<z))a=m+1;else b=m-1;
 }
 return nullptr;
}
static int decksAt(Point p,float*out,int most){
 const DeckCell*k=deckCell(p);int n=0;if(!k)return 0;
 for(int i=0;i<k->count&&n<most;i++){
  const Deck&d=decks[deckItems[k->first+i]];
  float x=d.bx-d.ax,z=d.bz-d.az,l=x*x+z*z,t=((p.x-d.ax)*x+(p.z-d.az)*z)/(l>0?l:1);
  if(t<-.05f||t>1.05f)continue;
  t=fminf(1,fmaxf(0,t));
  if(hypotf(d.ax+x*t-p.x,d.az+z*t-p.z)<=d.half+.6f)out[n++]=d.ay+(d.by-d.ay)*t;
 }
 return n;
}
static bool earth(Point p,float&y){
 int i=cell(p.x),j=cell(p.z);Tile*t=lookup(i,j);if(!t)return false;
 y=terrain(*t,p.x-i*256,p.z-j*256);return true;
}
// LD in dev-87: the nearest deck within reach, the highest of those that overlap, then deck against terrain.
static float settle(bool land,float t,const float*d,int n,float e,float lap){
 float i=0,best=1e9f;bool any=false;
 for(int k=0;k<n;k++)if(d[k]<=e+1.8f&&fabsf(d[k]-e)<best){best=fabsf(d[k]-e);i=d[k];any=true;}
 if(any){
  float a=i;
  for(int k=0;k<n;k++)if(d[k]>a&&d[k]<=i+lap&&d[k]<=e+1.6f)a=d[k];
  i=a;best=fabsf(i-e);
 }
 if(!land)return any?i:0;
 if(!any)return t;
 if(fabsf(t-i)<=1.05f)return fmaxf(t,i);
 if(i>t+1.2f&&best<=2.2f)return i;
 return fabsf(t-e)+.25f<best?t:i;
}
static float ground(Point p,float e){
 float t=0,d[32];bool land=earth(p,t);return settle(land,t,d,decksAt(p,d,32),e,.9f);
}
static float ground(Point p){
 if(distance(p,refAt)<60)return ground(p,refY);
 float t=0,d[32];bool land=earth(p,t);int n=decksAt(p,d,32),m=0;
 if(!land)return n?d[0]:0;
 for(int i=0;i<n;i++)if(fabsf(d[i]-t)<=1.5f)d[m++]=d[i];
 return settle(true,t,d,m,t,.9f);
}
// The road a place or a venue means is the one on top.
static float groundTop(Point p){
 float t=0,d[32];if(!earth(p,t))t=-1e9f;
 for(int n=decksAt(p,d,32),i=0;i<n;i++)t=fmaxf(t,d[i]);
 return t>-1e8f?t:0;
}
static void standing(Point p,float y){refAt=p;refY=y;}
// The map under a deck is the river, the roof or the other road. It neither blocks nor slows what is on top.
static bool onDeck(Point p,float above){
 float t=0,d[32];if(!earth(p,t))return false;
 for(int n=decksAt(p,d,32),i=0;i<n;i++)if(d[i]>t+above&&(above<1||distance(p,refAt)>60||fabsf(d[i]-refY)<2.2f))return true;
 return false;
}
// Road height along a traffic lane, whose corners are road points and so match the ends of decks exactly.
static float pointY(const Tile&t,Point p){
 if(const DeckCell*k=deckCell(p))for(int i=0;i<k->count;i++){
  const Deck&d=decks[deckItems[k->first+i]];
  if(fabsf(d.ax-p.x)<.01f&&fabsf(d.az-p.z)<.01f)return d.ay;
  if(fabsf(d.bx-p.x)<.01f&&fabsf(d.bz-p.z)<.01f)return d.by;
 }
 return terrain(const_cast<Tile&>(t),p.x-t.key.x*256,p.z-t.key.z*256);
}
static float laneY(const Lane&l,Point p){
 float best=1e9f,y=0;
 for(int i=0;i+1<l.n;i++){
  Point a=l.p[i],b=l.p[i+1];float x=b.x-a.x,z=b.z-a.z,q=x*x+z*z,t=q>0?fminf(1,fmaxf(0,((p.x-a.x)*x+(p.z-a.z)*z)/q)):0;
  float d=hypotf(a.x+x*t-p.x,a.z+z*t-p.z);if(d<best){best=d;y=l.y[i]+(l.y[i+1]-l.y[i])*t;}
 }
 return y;
}
