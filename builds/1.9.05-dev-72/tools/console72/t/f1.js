await launch('foot');await p.evaluate(()=>RUN(200));await pic('ft_title');
await p.evaluate(()=>S.game.setup('match'));await wait(400);await pic('ft_setup');
await p.evaluate(()=>{S.game.go();RUN(260)});await pic('ft_play');
await p.evaluate(()=>{RUN(500)});await pic('ft_play2');
console.log('#',await p.evaluate(()=>{const g=S.game;return JSON.stringify([S.bad,g.st,g.score,g.shots,g.ball.own?.name,g.men.map(m=>[m.x.toFixed(1),m.z.toFixed(1)])])}));
