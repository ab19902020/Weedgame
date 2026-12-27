// what the living street costs the processor: time spent inside its own update calls, per step, over SEC seconds
const g=GC;g.renderer.setAnimationLoop(null);await TR.go(AT[0],AT[1],6000);await TR.hour(HR);let q=0,w=0;while(q<4&&w++<40){for(let k=0;k<6;k++)MY(1/20,false);await PF.wait(120);q=g.tiles.pending.size?0:q+1}
const acc={},wrap=(o,n,k)=>{if(!o?.[n])return;const f=o[n].bind(o);o[n]=(...a)=>{const t=performance.now(),r=f(...a);acc[k]=(acc[k]||0)+performance.now()-t;return r};return()=>delete o[n]};
const un=[wrap(g.life86,'update','life86'),wrap(g.street58,'update','street58'),wrap(g.peds,'update','peds'),wrap(g.traffic,'update','traffic'),wrap(g.police,'update','police'),wrap(g.wildlife,'update','wildlife')];
const N=SEC*30,t0=performance.now();let mx=0;for(let i=0;i<N;i++){const a=performance.now();MY(1/30,false);mx=Math.max(mx,performance.now()-a);if(i%300===299)await PF.wait(0)}const all=performance.now()-t0;for(const u of un)u?.();
const o={step:(all/N).toFixed(2)+' ms',worst:mx.toFixed(0)+' ms',events:g.life86.J.length+'/'+g.street58.S.length};for(const k in acc)o[k]=(acc[k]/N).toFixed(3)+' ms';return JSON.stringify(o)
