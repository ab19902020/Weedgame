// Fuse multiple projections in source pixels. Downweight a landmark when either
// its detector uncertainty or distance from the median is high.
export function consensus82(views,width){
 const q=views[0].p.slice(),sd=views[0].s.slice(),scale=Math.max(.35,width/448);
 const median=a=>a.sort((a,b)=>a-b)[a.length>>1];
 for(let i=0;i<sd.length;i++){
  const j=i*2,ok=views.filter(v=>Number.isFinite(v.p[j]+v.p[j+1]+v.s[i])&&v.s[i]>=0);
  if(!ok.length){sd[i]=width;q[j]=q[j+1]=0;continue}
  const x=median(ok.map(v=>v.p[j])),y=median(ok.map(v=>v.p[j+1]));
  const limit=Math.max(2.5*scale,median(ok.map(v=>v.s[i]))*2);
  let sum=0,X=0,Y=0,V=0;
  for(const v of ok){
   const d=(v.p[j]-x)**2+(v.p[j+1]-y)**2;
   const w=1/((1+d/(limit*limit))**2*(scale*scale+v.s[i]**2));
   X+=w*v.p[j];Y+=w*v.p[j+1];sum+=w;V+=w*(v.s[i]**2+d/3);
  }
  q[j]=X/sum;q[j+1]=Y/sum;
  sd[i]=Math.max(scale*.3,Math.sqrt(V/sum))*Math.sqrt(views.length/ok.length);
 }
 return {q,sd}
}
