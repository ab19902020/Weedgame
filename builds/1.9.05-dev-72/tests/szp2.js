AR.F=TR.F=[];const f=GC.fight28;f.p.max=9999;f.p.hp=9999;await Z8.wait(40);await Z8.pic('start',5);const s=f.sp72[0],p=f.p;const D=f.S.D;
f.S.pw=1;await Z8.pic('room lit',2);f.S.pw=.06;
// use the board
Z8.pose(s.x-1.1,-490,s.z,Math.atan2(-1.1,0));Z8.o.use=true;await Z8.wait(60);Z8.o.use=false;await Z8.wait(110);await Z8.pic('power on',2);
Z8.land(47,15,0,0,.5,.05);await Z8.wait(40);await Z8.pic('landing 47',3);
Z8.land(46,15,0,0,2.2,.05);await Z8.wait(60);await Z8.pic('gate 46',3);
{const g=f.at(46,9.4,-1.2);Z8.pose(g[0],g[1],g[2],Math.atan2(-(f.at(46,9.4,1.4)[0]-g[0]),-(f.at(46,9.4,1.4)[2]-g[2])),-.2);await Z8.wait(10);await Z8.pic('gate box',3)}
{f.room(46,0,()=>{});for(let i=0;i<3000&&!D.lv(46).doors[0].room;i++)D.work(20);const g=D.out(0,0,2);Z8.pose(g.x,-450,g.z,Math.atan2(-1,0),-.05);await Z8.wait(60);await Z8.pic('guard room',3)}
return JSON.stringify({ob:document.querySelector('#works58 .ob').textContent,live:f.live.length,l:f.S.D.level,p:[p.x,p.y,p.z],e:ERRS.slice(0,3),task:f.task?.k,rooms:D.rooms.length,jobs:D.jobs.length})
