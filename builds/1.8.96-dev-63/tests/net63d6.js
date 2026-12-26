const g=GC,R=g.royale,N=g.net63,c=N.play.cur,m=g.brothers.me,o={s:[]};R.zone.phase=Math.min(R.zone.phase,1);
if(R.me.alive){m.hp=1;g.wanted.hurt(200,m.x+3,m.z,'Test')}await W8(500);o.dead=[R.me.alive,m.hp,R.teams[0].alive,R.state];const t0=performance.now();
while(performance.now()-t0<34000){await W8(3000);o.s.push([((performance.now()-t0)/1000)|0,R.me.alive,m.hp|0,R.state,g.parachute.state||'-',m.x|0,m.y|0,m.z|0,document.getElementById('net63bar')?.textContent||document.querySelector('.bar63,#net63hud .bar')?.textContent,g.wanted.hold?.kind||0].join(' '));if(R.me.alive&&R.state==='drop'&&g.parachute.state)break}
o.team=R.teams[0].alive;o.owned=[...R.me.owned];return o
