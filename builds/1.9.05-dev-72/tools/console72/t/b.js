await p.evaluate(()=>{boot({nofilm:1})});await p.evaluate(()=>{Book0(false)});await wait(600);await p.evaluate(()=>S.boot9&&(S.boot9.a=99));await wait(600);await shot('tv_home');
await p.keyboard.press('Enter');await wait(1900);await shot('tv_title');
await p.keyboard.press('Enter');await wait(500);await shot('tv_setup');
await p.keyboard.press('Enter');await wait(1500);await shot('tv_count');await wait(3000);await shot('tv_play');
console.log('#',await p.evaluate(()=>JSON.stringify({err:S.bad,pl:S.game.s.players.map(q=>[q.name,q.alive,q.x|0,q.y|0]),w:S.W,h:S.H})));
await wait(5000);await shot('tv_play2');
