const g=GC,m=g.brothers.me;AR.F=[];g.world.setHour(22);await TR.hour(22);
const M=async(name,model,x,z)=>{const R=g.roads||g.traffic.roads;await TR.go(x,z,6000);const n=g.traffic.nearestLane?.(x,z)||g.tiles.nearestRoad?.(x,z);return n};
const L=[];for(const c of g.traffic.list)if(c.kind!=='parked'&&!c.parked&&Math.hypot(c.x-m.x,c.z-m.z)<300)L.push(c);
L.sort((a,b)=>Math.hypot(a.x-m.x,a.z-m.z)-Math.hypot(b.x-m.x,b.z-m.z));
let k=0;for(const c of L){if(k>=2)break;const h=c.heading,C=Math.cos(h),S=Math.sin(h),X=c.x-C*9,Z=c.z-S*9;if(g.tiles.insideBuilding(X,Z))continue;await VW([X,c.y+3.2,Z],[c.x+C*14,c.y+.5,c.z+S*14],{fov:62});AR.F.push(['behind '+c.model+' '+Math.round(c.sp||0),await GRAB()]);await VW([c.x+C*16-S*3,c.y+1.6,c.z+S*16+C*3],[c.x,c.y+.7,c.z],{fov:55});AR.F.push(['front '+c.model,await GRAB()]);k++}
return {n:L.length}
