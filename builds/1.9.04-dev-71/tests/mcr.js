const o=[];AR.F=TR.F=[];TR.S=1;TR.scale(1);await TR.hour(14);await TR.go(-2186,-15895,6000);const G=GC,T=G.tiles;
for(const [n,dx,dz,h,l] of [["n",0,0,40,60],["e",120,40,40,60],["s",-120,60,40,60],["w",40,-140,40,60]]){const x=-2186+dx,z=-15895+dz,y=T.terrain(x,z)??20;TR.cam=()=>({e:[x+l,y+h,z+l],a:[x,y,z],fov:60});for(let i=0;i<8;i++){TR.frame(1/30);await PF.wait(60)}await TR.pic(n,2)}
TR.cam=null;return"ok"
