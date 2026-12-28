// which part of the air city costs what: minimum of several frames each
window.RES=null;TR.cam=null;const S=GC.flight.st,out=[];const[X0,Y0,Z0,D0]=window.JP,h=D0*Math.PI/180;const set=()=>{S.p.set(X0,Y0,Z0);S.q.setFromAxisAngle(new S.p.constructor(0,1,0),-h)};window.NOR=0;window.NOSUB=0;const R=GC.renderer,A=GC.cityFar.L.map(q=>q.a).filter(a=>a?.ready);
for(let i=0;i<6;i++){set();MY(1/30,false)}const keep=GC.cityFar.update;GC.cityFar.update=()=>{};
const run=async(n,f)=>{f(true);const T=[];for(let i=0;i<5;i++){set();const t=performance.now();MY(1/600,true);await R.backend?.device?.queue?.onSubmittedWorkDone?.();T.push(performance.now()-t);await PF.wait(3)}f(false);out.push([n,Math.min(...T)|0,T.sort((a,b)=>a-b)[2]|0])};
const hide=t=>on=>{for(const a of A)for(const m of a.group.children)if((m.name||'ground')===t){if(on){m.v0=m.visible;m.visible=false}else m.visible=m.v0}};
await run('all',()=>{});await run('no ground',hide('ground'));await run('no houses',hide('airCity:h'));await run('no blocks',hide('airCity:b'));await run('no trees',hide('airCity:t'));
await run('old',on=>{for(const q of GC.cityFar.L)if(q.a?.ready){q.a.group.visible=!on;q.g.visible=on}});await run('none',on=>{for(const q of GC.cityFar.L)if(q.a?.ready)q.a.group.visible=!on});await run('all',()=>{});
delete GC.cityFar.update;window.RES=JSON.stringify(out);return window.RES;
