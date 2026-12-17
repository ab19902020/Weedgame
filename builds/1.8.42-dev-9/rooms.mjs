// Reachable floor cells for one crate search. Rasterise collision segments once.
// The 31 cm margin covers the indoor player circle. No diagonal corner cutting.
export function floorAccess(P){
 const step=.25, W=Math.ceil(P.W/step), D=Math.ceil(P.D/step), N=W*D;
 if(!N||N>32000||!P.levels?.length)return null;
 const layers=Math.min(P.levels.length,Math.max(1,Math.floor(32000/N)));
 const flags=new Uint8Array(N*layers), queue=new Int32Array(flags.length);
 const at=(x,y,l)=>l*N+Math.floor(y/step)*W+Math.floor(x/step);
 const pos=i=>(i+.5)*step;
 for(let l=0;l<layers;l++){
  const lv=P.levels[l];
  for(const [a,b,c,d] of lv.cols){
   const dx=c-a,dy=d-b,div=dx*dx+dy*dy||1;
   for(let j=Math.max(0,Math.floor((Math.min(b,d)-.32)/step));j<D&&pos(j)<Math.max(b,d)+.32;j++)
   for(let i=Math.max(0,Math.floor((Math.min(a,c)-.32)/step));i<W&&pos(i)<Math.max(a,c)+.32;i++){
    const x=pos(i)-a,y=pos(j)-b,t=Math.max(0,Math.min(1,(x*dx+y*dy)/div));
    if((x-t*dx)**2+(y-t*dy)**2<.31**2)flags[l*N+j*W+i]=1;
   }
  }
 }
 const links=new Map();
 for(const st of P.stairs||[]){
  if(st.lv+1>=layers)continue;
  const vertical=st.dir==='y',cx=(st.x0+st.x1)/2,cy=(st.y0+st.y1)/2;
  const end=(sign,l)=>at(cx+(vertical?0:sign*(st.x1-st.x0+.65)*.5),cy+(vertical?sign*(st.y1-st.y0+.65)*.5:0),l);
  const a=end(-st.up,st.lv),b=end(st.up,st.lv+1);
  if(Math.floor(a/N)===st.lv&&Math.floor(b/N)===st.lv+1)links.set(a,b);
 }
 let head=0,tail=0;
 function visit(i){
  if(flags[i]!==0)return;
  const x=pos(i%W),y=pos(Math.floor((i%N)/W));
  if(x<.31||y<.31||x>P.W-.31||y>P.D-.31)return;
  flags[i]=2;queue[tail++]=i;
 }
 visit(at(P.exit?.x??P.W/2,P.exit?.y??.75,0));
 if(!tail)return null;
 while(head<tail){
  const i=queue[head++];
  visit(i-1);visit(i+1);visit(i-W);visit(i+W);
  if(links.has(i))visit(links.get(i));
 }
 return {has:(x,y,l)=>flags[at(x,y,l)]===2, fallback(){
   for(let j=Math.min(tail-1,200);j>=0;j--){
    const i=queue[j]; if(i>=N)continue;
    const x=pos(i%W),y=pos(Math.floor(i/W));
    const [a,b]=P.collide(x,y,.5,0);
    if(Math.hypot(x-a,y-b)<.01)return [x,y];
   }
   return null;
 }};
}

// Only allow stepping onto low beds. Walls, high furniture and rails still collide.
export function bedAt(P,x,y,h,margin=0){
 const lv=P.levelAt(h);
 for(const i of P.items){
   if(i.lv!==lv||!['bed1','bed2','mattress'].includes(i.type))continue;
   const dx=x-i.x,dy=y-i.y,c=Math.cos(i.rot||0),s=Math.sin(i.rot||0);
   if(Math.abs(dx*c+dy*s)<i.w/2+margin&&Math.abs(dy*c-dx*s)<i.d/2+margin)
     return i.type==='mattress'?Math.min(.45,i.h||.22):.54;
 }
 return 0;
}

