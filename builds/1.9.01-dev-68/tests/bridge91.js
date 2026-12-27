// CT = [[city,x,z],...]: round each place the bridge ends, piers and bridge sides that carry the most art; two photos per place
const g=GC,m=g.brothers.me;TR.F=[];TR.S=1;const out=[];
for(const[n,cx,cz,N]of CT){await TR.go(cx,cz,2600);for(let k=0;k<12;k++){MY(1/30,false);await PF.wait(30)}const T=g.tiles,C=[];const S=g.art58;
 for(const t of T.tiles.values()){if(t.lod!==0||!t.data)continue;const D=t.data,its=S.items(t),add=(x,z,nx,nz,L,k)=>{let s=0;for(const i of its)if(Math.hypot(i.x-x,i.z-z)<L&&i.nx*nx+i.nz*nz>.9)s+=i.w*i.h;s>(window.MINA??3)&&C.push([s,x,z,nx,nz,L,k])};
  for(let i=0;i+6<D.abuts.length;i+=7)add(D.abuts[i]+D.ox,D.abuts[i+1]+D.oz,D.abuts[i+2],D.abuts[i+3],D.abuts[i+4]+1,'end');
  for(let i=0;i+7<D.piers.length;i+=8)for(const s of[1,-1]){const b=D.piers[i+5]>1.1;add(D.piers[i]+D.ox,D.piers[i+1]+D.oz,(b?D.piers[i+2]:-D.piers[i+3])*s,(b?D.piers[i+3]:D.piers[i+2])*s,D.piers[i+5]+1.5,'pier')}
  for(let i=0;i+7<D.sides90.length;i+=8)add((D.sides90[i]+D.sides90[i+2])/2+D.ox,(D.sides90[i+1]+D.sides90[i+3])/2+D.oz,D.sides90[i+4],D.sides90[i+5],5,'side');
  if(KA)for(let i=0;i+9<D.art76.length;i+=10){const a=D.art76;add((a[i]+a[i+2])/2,(a[i+1]+a[i+3])/2,a[i+4],a[i+5],Math.hypot(a[i+2]-a[i],a[i+3]-a[i+1])/2,'wall')}}
 C.sort((a,b)=>b[0]-a[0]);const seen=[];for(const kind of N){const c=C.find(c=>c[6]===kind&&!seen.some(s=>Math.hypot(s[1]-c[1],s[2]-c[2])<40)&&!T.insideBuilding(c[1]+c[3]*8,c[2]+c[4]*8));if(!c)continue;seen.push(c);const[,x,z,nx,nz,L]=c,d=kind==='pier'?6:Math.min(15,6+L),ux=nz,uz=-nx,ex=x+nx*d-ux*d*.45,ez=z+nz*d-uz*d*.45,y=T.terrain(ex,ez)??0,y1=T.terrain(x+nx,z+nz)??y,e=[ex,Math.max(y,y1-1)+1.7,ez],a=[x,y1+(kind==='side'?4.5:kind==='wall'?3:1.8),z];
  m.x=ex+nx*3;m.z=ez+nz*3;m.y=y;TR.cam=()=>({e,a,fov:66});for(let k=0;k<40;k++){MY(1/30,false);await PF.wait(35)}await TR.pic(n+' '+kind,3);out.push([n,kind,Math.round(c[0]),x|0,z|0])}}
AR.F=TR.F;TR.cam=null;return out
