// WL = {city:[faces]}, NW = how many per city: stands in front of walls beside the railway where a lot is painted
const g=GC,m=g.brothers.me,rate=__ev('rate90');TR.F=[];TR.S=1;const out=[];
for(const c in WL){const L=WL[c].map(f=>[f,rate((f[0]+f[2])/2,(f[1]+f[3])/2)]).sort((a,b)=>b[1]-a[1]).map(a=>a[0]);const seen=[];
 for(const kind of KD){const f=L.find(f=>(kind?f[8]===kind:true)&&!seen.some(s=>Math.hypot(s[0]-f[0],s[1]-f[1])<300));if(!f)continue;seen.push(f);const x=(f[0]+f[2])/2,z=(f[1]+f[3])/2,nx=f[4],nz=f[5],ux=nz,uz=-nx;await TR.go(x+nx*6,z+nz*6,2500);const T=g.tiles,ex=x+nx*6.5-ux*7,ez=z+nz*6.5-uz*7,y=Math.max(T.terrain(ex,ez)??0,f[6]-1),e=[ex,y+1.7,ez],a=[x+ux*3,f[6]+1.2,z+uz*3];
 m.x=ex+nx*4;m.z=ez+nz*4;m.y=y;TR.cam=()=>({e,a,fov:68});const S=g.streetArt58||g.art58;for(let k=0;k<50;k++){MY(1/30,false);await PF.wait(35)}await TR.pic(c+' '+f[8],3);out.push([c,f[8],e.map(v=>+v.toFixed(1))])}}
AR.F=TR.F;TR.cam=null;return out
