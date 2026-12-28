await launch('race');await pic('rc_title');
await p.evaluate(()=>S.game.pick('race'));await wait(400);await pic('rc_pick');
await p.evaluate(()=>{S.game.go();RUN(140)});await pic('rc_grid');
await p.evaluate(()=>{const g=S.game;g.input=c=>{c.sk=.98;c.ln=1;c.wob=0;c.dfn=1;return c.mind(1/60)};RUN(900)});await pic('rc_run');
console.log('#',await p.evaluate(()=>{const g=S.game;return JSON.stringify([S.bad,g.C.map(c=>[c.pl,c.pos,c.dist|0,c.v|0,+c.rel.d.toFixed(1),c.lap])])}));
