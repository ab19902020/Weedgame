// net63t4.js: every kind of race with friends: starts, grid, clock; window.KINDS holds the list
const Y=GC.net63.play,N=GC.net63,out=[];const t0=performance.now();
for(const k of window.KINDS){const a=performance.now();Y.pick(k);let c;for(let i=0;i<220&&!((c=Y.cur)?.go);i++)await W8(100);const S=GC.racing.race;await W8(c?.go?Math.max(0,c.go-N.L.now()+1500):0);out.push(k+' · '+(c?.set?'grid ':'NO GRID ')+(S?S.racers.map(r=>r.name+(r.net63?'*':'')+(r.v?.model?'/'+r.v.model:'')).join(',')+' '+S.state+' t '+S.t.toFixed(1):'NO RACE')+' · '+((performance.now()-a)/1000).toFixed(0)+' s');Y.quit();await W8(1200);if(performance.now()-t0>38000){out.push('…next');break}}
return out.join('\n')
