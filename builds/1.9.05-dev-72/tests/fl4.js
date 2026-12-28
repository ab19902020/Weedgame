// fl4: a real take-off, pictures through the game's own camera at window.FT heights (feet)
window.RES=null;TR.F=[];TR.cam=null;const F=GC.flight,L=[],T0=performance.now();let first=1;GC.world.s.t=(window.HR||16)*3600;
for(const ft of window.FT){let n=0;while(F.active&&F.agl<ft/3.281&&n<2600&&performance.now()-T0<60000){Q.fly(.1,Q.up(9));GC.brothers.me.hp=100;MY(1/30,false);if(++n%4===0)await PF.wait(12)}for(let i=0;i<8;i++){Q.fly(.1,Q.up(6));MY(1/30,false);await PF.wait(12)}
 for(let i=0;i<300&&GC.cityFar.L.some(q=>q.a?.it&&q.d8<2500);i++){for(const q of GC.cityFar.L)if(q.a?.it&&q.d8<2500)q.a.step(40);await PF.wait(3)}for(let i=0;i<8;i++){Q.fly(.02,Q.up(6));MY(1/30,false)}
 if(first){first=0;await TR.pic('zz0',1)}await TR.pic('ft'+ft,1);const p=F.st.p;L.push([ft,F.agl|0,p.x|0,p.z|0,GC.tiles.airFade.toFixed(2),__ev('Z').airK.value.toFixed(2),GC.cityFar.L.map(q=>q.a?(q.a.ready?1:0):'-').join('')].join())}
L.push((performance.now()-T0|0)+' ms');window.RES=JSON.stringify(L);return window.RES;
