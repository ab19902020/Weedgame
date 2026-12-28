await p.evaluate(()=>{boot({nofilm:1})});await p.evaluate(()=>{Book0(false)});await wait(500);await p.evaluate(()=>S.boot9&&(S.boot9.a=99));await wait(400);
await p.evaluate(()=>{const t=performance.now();S.open?.('race');window.T9=performance.now()-t});await wait(300);
if(!await p.evaluate(()=>!!S.game)){await p.keyboard.press('ArrowRight');await wait(200);await p.keyboard.press('Enter')}
await wait(5000);console.log('#',await p.evaluate(()=>JSON.stringify({bad:S.bad,mode:S.game?.mode,N:S.game?.T?.N,len:S.game?.T?.len,T9})));await shot('rc_title');
