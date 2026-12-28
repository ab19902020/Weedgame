// helpers for the 3D games: start one, run it without drawing, draw one picture and hold it
await p.evaluate(()=>{boot({nofilm:1})});await p.evaluate(()=>{Book0(false)});await wait(300);await p.evaluate(()=>S.boot9&&(S.boot9.a=99));await wait(300);
await p.evaluate(()=>{window.HOLD=()=>{const g=S.game;if(g&&!g.F0){g.F0=g.frame;g.frame=()=>{}}};window.RUN=(n,dt=1/60)=>{const g=S.game,d=g.draw,h=g.hud;g.draw=()=>{};g.hud=()=>{};const s=g.sound;for(let i=0;i<n;i++)g.F0.call(g,dt);g.draw=d;g.hud=h;delete g.draw;delete g.hud};window.ONE=()=>{S.game.F0.call(S.game,1/60);S.game.G.g.finish();}});
const launch=async id=>{await p.evaluate(id=>{S.pages.at(-1).press(document.querySelector('.gm72[data-i='+id+']'))},id);for(let i=0;i<60;i++){await wait(300);if(await p.evaluate(()=>!!(S.game&&(S.game.T||S.game.ready))))break}await p.evaluate(()=>HOLD())};
const pic=async n=>{await p.evaluate(()=>ONE());await wait(150);await shot(n)};
