// a fight on the landing: do they come, by which ways, do they hurt, can he die and go again
AR.F=TR.F=[];const f=GC.fight28,p=f.p,D=f.S.D,log=[];
if(!f.room50){const u=f.sp72[0];Z8.pose(u.x-.9,-490,u.z,Math.atan2(-.9,0),-.2);Z8.o.use=true;for(let i=0;i<14&&f.sp72.includes(u);i++)await Z8.wait(6);Z8.o.use=false;await Z8.wait(50)}
const way={};const s0=f.send.bind(f);f.send=(k,o)=>{const q=s0(k,o);way[q?q.st+(q.y>p.y+3?'^':q.y<p.y-3?'v':''):'none']=(way[q?q.st+(q.y>p.y+3?'^':q.y<p.y-3?'v':''):'none']||0)+1;return q};
f.go(4,true);await Z8.wait(40);Z8.land(27,15.5,0,0,0,.02);await Z8.wait(60);f.rush(16,10,.7,{at:.1});p.max=1e6;p.hp=1e6;let hit=0;const h0=f.hurt.bind(f);f.hurt=(n,...a)=>{hit+=n;h0(n,...a)};
for(let i=0;i<5;i++){await Z8.wait(75);if(i>0){// look at the nearest
 const q=[...f.live].filter(q=>q.st!=='wait').sort((a,b)=>a.pd-b.pd)[0];if(q){p.yaw=Math.atan2(-(q.x-p.x),-(q.z-p.z));p.pitch=Math.max(-.5,Math.min(.5,Math.atan2(q.y+1-p.y-1.6,Math.hypot(q.x-p.x,q.z-p.z))))}await Z8.pic('fight '+i,2);log.push(f.live.map(q=>q.kind.slice(0,3)+' '+q.st+' '+q.pd?.toFixed(0)+(q.sees?'*':'')).join(', '))}}
log.push(way,'hurt '+hit.toFixed(0),'fps',f.S.scene.children.length);p.max=100;p.hp=100;
return JSON.stringify({log,e:ERRS.slice(0,4)})
