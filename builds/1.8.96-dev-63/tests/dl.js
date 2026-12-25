const T=GC.tiles,ins=(x,z)=>!!T.insideBuilding(x,z);
window.DLP=async(i,shot=1)=>{const g=GC,m=g.brothers.me,d=g.arms63.list[i];await SP63.go(d.x+Math.cos(d.h)*2,d.z+Math.sin(d.h)*2);
const open=(a,R)=>{let k=.8;for(;k<R;k+=.25)if(ins(d.x+Math.cos(a)*k,d.z+Math.sin(a)*k)||ins(d.x+Math.cos(a+.06)*k,d.z+Math.sin(a+.06)*k)||ins(d.x+Math.cos(a-.06)*k,d.z+Math.sin(a-.06)*k))break;return k};
let st=0;const px=d.x+Math.cos(d.h)*2,pz=d.z+Math.sin(d.h)*2;m.x=px;m.z=pz;m.y=g.tiles.ground(px,pz)??m.y;for(let k=0;k<25;k++)MY(1/30,k===24);await PF.wait(700);for(let k=0;k<3;k++)MY(1/30,k===2);const pr=g.arms63.promptFor(m)?.text,mv=+Math.hypot(m.x-px,m.z-pz).toFixed(2);
// can one walk there from the nearest road? walk in a straight line outwards for the clear directions
let best=[-1,0];const free=[];for(let q=-14;q<=14;q++){const a=d.h+q*.1,k=open(a,14);free.push(k);const v=Math.min(k,6.4)-Math.abs(Math.abs(q)-5)*.12+(Math.sign(q)===-d.side?.3:0);if(v>best[0])best=[v,a,k]}
const near=g.traffic.list.filter(v=>Math.hypot(v.x-d.x,v.z-d.z)<3).length,fur=[];g.breakables?.gather(d.x+Math.cos(d.h)*1.4,d.z+Math.sin(d.h)*1.4,d.y,1.3,fur);
if(shot){m.x=d.x+Math.cos(d.h)*2.2;m.z=d.z+Math.sin(d.h)*2.2;const R=Math.min(best[2]-.5,5.6),a=best[1],sx=-Math.sin(d.h)*d.side,sz=Math.cos(d.h)*d.side;await VW([d.x+Math.cos(a)*R,d.y+1.8,d.z+Math.sin(a)*R],[d.x+sx*.5,d.y+1,d.z+sz*.5],{fov:58})}
return[d.name,'fig',!!d.a,'crate',d.root?.children.length,pr||'NO PROMPT','moved',mv,'open m',Math.max(...free).toFixed(1),'clear dirs',free.filter(k=>k>=13).length,'cars',near,'things',fur.length].join(' ')};return 1
