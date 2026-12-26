// follows the match: samples every so often
const R=GC.royale,N=GC.net63,c=N.play.cur,m=GC.brothers.me,o={s:[]};const t0=performance.now();const D=R.d58;
while(performance.now()-t0<(window.LEN||40)*1000&&N.play.cur===c){if(R.state==="plane"&&R.t>(window.JMP??10))D.jump();await W8(window.STEP||4000);o.s.push([R.state,+R.t.toFixed(1),+((N.L.now()-c.go)/1000-11).toFixed(1),R.zone.phase,R.bots.filter(b=>b.alive).length,R.bots.filter(b=>b.air&&!b.n63).length,R.bots.filter(b=>b.body).length,m.y|0,m.hp|0,R.me.kills].join(' '))}
o.f=R.bots.filter(b=>b.n63||b.ally).map(b=>[b.name,b.x|0,b.y|0,b.z|0,b.alive,b.up63,b.own63,!!b.pass58].join(':'));o.me=[m.x|0,m.y|0,m.z|0];return o
