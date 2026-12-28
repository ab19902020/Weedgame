await launch('race');const AUTO=`g.input=c=>{c.sk=.98;c.ln=1;c.wob=0;c.dfn=1;return c.mind(1/60)}`;
await p.evaluate(()=>{const g=S.game;g.o.road=1;g.o.car=1;g.o.mode='race';g.go();g.input=c=>{c.sk=.98;c.ln=1;c.wob=0;c.dfn=1;return c.mind(1/60)};RUN(1000);g.cams[0].first=1});await pic('rc_n1');
await p.evaluate(()=>{const g=S.game;const m=g.G.meshes;console.log('# tris',JSON.stringify(m.map(q=>[q.n/3|0,q.c,q.sh?1:0]).filter(q=>q[0]*q[1]>4000)),'sum',m.reduce((a,q)=>a+q.n/3*q.c,0)|0,'draws',m.filter(q=>q.c).length)});
await p.evaluate(()=>{const g=S.game;g.o.road=0;g.o.car=2;g.o.col=6;g.o.mode='two';g.p2={car:4,col:1};g.go();g.input=c=>{c.sk=c.pl?1.02:.96;c.ln=1;c.wob=0;c.dfn=1;return c.mind(1/60)};RUN(1200);g.cams.forEach(k=>k.first=1)});await pic('rc_two');
await p.evaluate(()=>{const g=S.game;g.o.road=3;g.o.car=4;g.o.mode='race';g.go();g.input=c=>{c.sk=1.05;c.ln=1;c.wob=0;c.dfn=1;return c.mind(1/60)};RUN(700);g.cams[0].first=1});await pic('rc_s1');
await p.evaluate(()=>{const g=S.game;RUN(9000);});await wait(500);await pic('rc_res');
console.log('#',await p.evaluate(()=>{const g=S.game;return JSON.stringify([S.bad,g.mode,g.tab,g.b,g.C.map(c=>[c.name,c.pos,+c.fin.toFixed(1),+c.best.toFixed(1),c.lap])])}));
