// again, then a friend goes down and is helped up, watching the bar
const g=GC,O=g.outbreak,N=g.net63,Y=N.play;const R=[];
if(O.over&&!Y.cur){Y.pick('swarm')}else{const id0=Y.cur?.id;document.querySelector('#lastLightEnd .swAgain')?.click()}
for(let i=0;i<80&&!(Y.cur&&Y.cur.go);i++)await W8(100);
R.push(['msg',N.ui.msg,'cur',!!Y.cur,'go',!!Y.cur?.go].join(' '));if(!Y.cur)return R;
await W8(6000);R.push(JSON.stringify({g:Y.cur?.g,over:O.over,wave:O.bus27?.wave,kills:O.kills,hp:g.brothers.me.hp,panel:!!document.querySelector('#lastLightEnd'),dn:!!O.net63?.dn,score:O.bus27?.score,left:g.peds.list.filter(u=>u.infected&&!u.dead).length}));
return R.join('\n')
