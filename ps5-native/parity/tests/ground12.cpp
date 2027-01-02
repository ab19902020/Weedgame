// Drives every race line in quarter metre steps and compares the native ground with the road height the venue records.
// Build as the host test, with this file in place of main.cpp, and run beside the assets.
#define main skipped_main
#include "../main.cpp"
#undef main
int main(){
 static Game g;boot(g);
 asset("races.bin");long long n=lseek(fd,0,SEEK_END);lseek(fd,0,SEEK_SET);auto raw=new char[n];take(raw,n);close(fd);
 unsigned head;memcpy(&head,raw+4,4);auto p=(float*)(raw+8+head);
 int off=0,all=0;float worst=0,jolt=0;
 for(int k=0;k<numRaces;k++){
  int m=races[k].n;float*X=p,*Y=p+m,*Z=p+2*m,y=Y[0];p+=8*m;
  for(int i=0;i<m;i++){
   Point q{X[i],Z[i]};stream(q,true);
   if(i){
    Point o{X[i-1],Z[i-1]};int steps=int(distance(o,q)*4)+1;
    for(int a=1;a<=steps;a++){float t=float(a)/steps,v=ground({o.x+(q.x-o.x)*t,o.z+(q.z-o.z)*t},y);jolt=fmaxf(jolt,fabsf(v-y));y=v;}
   }
   float d=fabsf(y-Y[i]);all++;if(d>.6f)off++;worst=fmaxf(worst,d);
  }
 }
 printf("Road height: %d of %d points over 0.6 m out, worst %.2f m, largest step %.2f m\n",off,all,worst,jolt);
 check(off<=30&&worst<1.5f&&jolt<1.5f,"road height");
 // The IDR crosses the Kennet on a deck, with the river beneath it.
 Point deck{-6845.25f,-2482.16f};stream(deck,true);float t=0;check(earth(deck,t),"bridge tile");
 check(ground(deck,43)>t+2&&fabsf(ground(deck,t)-t)<1,"over and under a bridge");
 puts("Passed road height on all 22 venues, and the same spot over and under a bridge");
}
