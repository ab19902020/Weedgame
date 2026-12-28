// the top floor: airlock, stand, doors, ramp, the end
const f=GC.fight28,p=f.p,D=f.S.D,log=[],T0=performance.now(),el=()=>Math.round((performance.now()-T0)/1000);const ob=()=>document.querySelector('#works58 .ob').textContent;AR.F=TR.F=[];p.max=1e6;p.hp=1e6;
const kill=()=>{for(const q of[...f.live])if(q.kind!=='boss')f.kill(q,{x:q.x,y:q.y+1,z:q.z},{x:0,y:0,z:-1},1,'shot','chest',null,0)};
for(let i=0;i<40&&!f.sp72.length;i++)await Z8.wait(10);const u=f.sp72[0];log.push(u?.label);
{const g=D.out(0,0,3);Z8.pose(g.x,0,g.z,Math.atan2(-1,0),0);await Z8.wait(20);await Z8.pic('canteen',3)}
{const g=D.out(0,26,46);Z8.pose(g.x,0,g.z,Math.atan2(-1,0),-.05);await Z8.wait(10);await Z8.pic('airlock',3)}
Z8.pose(u.x-1,0,u.z,Math.atan2(-1,0),-.2);Z8.o.use=true;for(let i=0;i<14&&f.sp72.includes(u);i++)await Z8.wait(6);Z8.o.use=false;log.push(['cycled',!f.sp72.includes(u),ob(),!!f.hold72]);
{const g=D.out(0,26,47);Z8.pose(g.x,0,g.z,Math.atan2(1,0),0);for(let i=0;i<14;i++){await Z8.wait(6);if(i%4===3)kill()}await Z8.wait(60);await Z8.pic('stand',3);log.push(['live',f.live.map(q=>q.kind+':'+q.st+':'+q.pd?.toFixed(1)).join(' ')])}
for(let i=0;i<60&&!f.boss;i++){await Z8.wait(10)}log.push(['boss',!!f.boss,document.querySelector('#works58').innerText.replace(/\n+/g,' | ').slice(0,200)]);if(f.boss){await Z8.wait(25);await Z8.pic('warden',3);const b=f.boss;f.kill(b,{x:b.x,y:b.y+1,z:b.z},{x:0,y:0,z:-1},1,'shot','chest',null,0)}await Z8.wait(20);log.push(['after boss',ob(),f.boss]);
if(f.hold72)f.hold72.k=.995;for(let i=0;i<30&&!f.air72;i++)await Z8.wait(6);kill();await Z8.wait(80);log.push(['air',!!f.air72,f.air72?.a,ob()]);
{const g=D.out(0,26,52);Z8.pose(g.x,0,g.z,Math.atan2(-1,0),0);await Z8.pic('inner door',3)}
// walk in with the real controls
Z8.o.mz=0;const v=f.sp72[0];log.push(v?.label);const walk=async(n)=>{const a=D.locate({x:p.x,y:p.y,z:p.z});for(let i=0;i<n;i++){await Z8.wait(3)}};
const rd=JSON.stringify(Object.keys(f.in.read(0)||{}));log.push(rd);
if(v){Z8.pose(v.x-1,0,v.z,Math.atan2(-1,0),-.1);const lz=()=>{D.locate({x:p.x,y:p.y,z:p.z});return[D.where.k,+D.where.lx?.toFixed(1),+D.where.lz?.toFixed(1),+p.y.toFixed(2)]};log.push(lz());Z8.o.use=true;for(let i=0;i<14&&f.sp72.includes(v);i++)await Z8.wait(6);Z8.o.use=false;await Z8.wait(70);log.push(['opened',f.air72.b,ob()]);{const g=D.out(0,26,61);Z8.pose(g.x,0,g.z,Math.atan2(-1,0),.12);await Z8.pic('way out',3)}
 Z8.WLK=true;log.push(lz())}
window.LZ=()=>{D.locate({x:p.x,y:p.y,z:p.z});return[D.where.k,+D.where.lx?.toFixed(1),+D.where.lz?.toFixed(1),+p.y.toFixed(2)]};
return JSON.stringify({log,el:el(),e:ERRS.slice(0,4)})
