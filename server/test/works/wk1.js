const b=GC.fight28,K=b.net63;window.LOG=[];window.INP={mx:0,mz:0,lx:0,ly:0,tap:{}};const rd=b.in.read.bind(b.in);b.in.read=dt=>{const o=rd(dt);Object.assign(o,INP);o.tap={...o.tap,...INP.tap};INP.tap={};return o};
b.p.x=1.9;b.p.z=2.8;b.p.yaw=Math.PI/2;await W8(300);const near=b.near?.u?.label;INP.use=true;await W8(2200);INP.use=false;
return JSON.stringify({near,lit:[...b.lit],al:b.al,live:b.live.map(q=>[q.kind,q.st,q.n63]),wave:b.wave&&[b.wave.left.length,b.wave.max],ob:b.el.ob.textContent})
