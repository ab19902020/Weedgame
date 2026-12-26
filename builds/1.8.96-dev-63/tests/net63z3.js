// guest: how the host's zombies look here
const g=GC,O=g.outbreak,m=g.brothers.me,K=O.net63,b=O.bus27;const R=[];O.immune=0;const T0=performance.now();const tr=new Map;let max=0,back=0,n=0,hp0=m.hp;
while(performance.now()-T0<12000){await W8(50);const t=g.time;for(const u of g.peds.list)if(u.infected&&!u.dead){const q=tr.get(u.id);if(q&&t>q.t){const v=Math.hypot(u.x-q.x,u.z-q.z)/(t-q.t);n++;max=Math.max(max,v);if(v>7)back++}tr.set(u.id,{x:u.x,z:u.z,t})}}
R.push(JSON.stringify({steps:n,vmax:+max.toFixed(1),jumps:back,wave:b.wave,wk:b.waveKills,target:b.waveTarget,hp:m.hp,hp0,arm:O.armour,alive:g.peds.list.filter(u=>u.infected&&!u.dead).length,known:K.zs.size,score:b.score,over:O.over,hud:document.querySelector('#lastLightHud')?.innerText.replace(/\n+/g,' | ')}));
return R.join('\n')
