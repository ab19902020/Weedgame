// railway views: finds spots on the lines near city centres; stands 7 m beside the track looking along it
const g=GC,m=g.brothers.me;TR.F=[];TR.S=1;const out=[];
for(const[n,p,q,side]of RL){await TR.go(p[0],p[1],2500);const T=g.tiles,dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l,ex=p[0]-uz*(side||5),ez=p[1]+ux*(side||5),y=T.terrain(ex,ez)??0,e=[ex,y+1.75,ez],ax=p[0]+ux*30+uz*2,az=p[1]+uz*30-ux*2,a=[ax,(T.terrain(ax,az)??y)+1.2,az];
 m.x=ex-ux*3;m.z=ez-uz*3;m.y=y;TR.cam=()=>({e,a,fov:66});for(let k=0;k<6;k++){MY(1/30,false);await PF.wait(30)}await TR.pic(n,3);out.push([n,e.map(v=>+v.toFixed(1))])}
AR.F=TR.F;TR.cam=null;return out
