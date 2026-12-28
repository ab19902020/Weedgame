const R={};PX.make();await PX.wait(300);const c=GC.brothers.cam,T=()=>document.getElementById("toast")?.textContent;
R.hello=T();R.kind=__ev('pad89').kind;R.active=!!GC.padActive;R.foot=[c.foot];
for(let i=0;i<4;i++){await PX.press(8,80);await PX.wait(120);R.foot.push(c.foot);R["t"+i]=T()}
await PX.press(14);await PX.wait(150);R.mapLeft=!document.getElementById("map").hidden;await PX.press(1);await PX.wait(150);R.mapClosed=document.getElementById("map").hidden;
await PX.press(13);await PX.wait(150);R.mapDown=!document.getElementById("map").hidden;await PX.press(1);await PX.wait(150);
await PX.press(9,900);await PX.wait(150);R.mapHold=!document.getElementById("map").hidden;R.menuShut=GC.hud.menu.el.hidden;await PX.press(1);await PX.wait(150);
await PX.press(9,80);await PX.wait(150);R.pause=!GC.hud.menu.el.hidden;await PX.press(9,80);await PX.wait(200);R.unpause=GC.hud.menu.el.hidden;
await PX.press(8,700);await PX.wait(250);R.list=[...document.querySelectorAll("#list89 .grid89 button")].map(b=>b.textContent);R.foc=document.activeElement?.textContent;R.camSame=c.foot;
await PX.press(1);await PX.wait(150);R.listShut=!document.getElementById("list89");R.err=globalThis.__errs?.length;return R;
