// SP = [[name, face, how],...]: how 0 along the wall, 1 straight at it, 2 low over the track
const g=GC,m=g.brothers.me;TR.F=[];TR.S=1;const out=[];
for(const[n,f,how]of SP){const x=(f[0]+f[2])/2,z=(f[1]+f[3])/2,nx=f[4],nz=f[5],ux=nz,uz=-nx;await TR.go(x+nx*6,z+nz*6,2200);const T=g.tiles,dn=how===1?9:how===2?2.2:6.5,du=how===1?0:-8,ex=x+nx*dn+ux*du,ez=z+nz*dn+uz*du,y=Math.max(T.terrain(ex,ez)??0,f[6]-1),e=[ex,y+(how===2?1.15:1.7),ez],a=how===1?[x,f[6]+1.4,z]:how===2?[x+nx*3+ux*8,y+.2,z+nz*3+uz*8]:[x+ux*3,f[6]+1.2,z+uz*3];
 m.x=ex+nx*4;m.z=ez+nz*4;m.y=y;TR.cam=()=>({e,a,fov:66});for(let k=0;k<44;k++){MY(1/30,false);await PF.wait(35)}await TR.pic(n,3);out.push([n,e.map(v=>+v.toFixed(1))])}
AR.F=TR.F;TR.cam=null;return out
