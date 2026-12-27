const g=GC,R=g.royale,m=g.brothers.me;g.wanted.clear?.();if(R.active)R.end();g.wanted.level=0;const r=await R.start('solo','Soho',{preload:0});await W66.wait(1500);let i=0;
// straight to the ground: skip the flight
const t0=performance.now();while(R.active&&R.state!=='live'&&R.state!=='play'&&performance.now()-t0<20000&&i++<3000){MY(1/20,false);if(i%30==0)await W66.wait(0);if(g.parachute?.state==null&&R.state!=='drop'&&R.state!=='plane')break}
const st=R.state;const near=()=>R.bots.filter(b=>b.body&&b.alive);
const o=await S66(60,near,null,t=>{m.hp=100;if(R.me)R.me.hp=100;if(Math.round(t*30)%240==0){const b=R.bots.filter(b=>b.alive&&!b.air).sort((a,b)=>Math.hypot(a.x-m.x,a.z-m.z)-Math.hypot(b.x-m.x,b.z-m.z))[0];if(b&&Math.hypot(b.x-m.x,b.z-m.z)>35){m.x=b.x+18;m.z=b.z+6;m.y=g.tiles.ground(m.x,m.z,200)??m.y}}});
o.ev.unshift('start '+r+' state '+st+' -> '+R.state+' alive '+R.bots.filter(b=>b.alive).length+' bodies '+near().length);return JSON.stringify(o)
