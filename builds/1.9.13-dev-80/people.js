// Applied to the common 21-bone pose before the foot solver, and to nearby social clips.
const People80=(()=>{
 const limit=(a,b)=>Math.max(-b,Math.min(b,a));
 function gait(Q,p,e,s,dt,phase,moving,run){
   if(e.arm66||e.weaponOut||e.fight58||e.fight||e.dead||e.rag61||e.strain68!=null||e.life58||e.vehicle||e.ridingId||s.prop)return;
   const seed=s.h&255,t=s.clock80=(s.clock80??seed*.19)+dt;
   const v=Math.min(1,Math.max(0,s.v||0)/1.42);
   const amount=s.weight80=(s.weight80||0)+((moving?v:0)-(s.weight80||0))*(-Math.expm1(-dt*7));
   const twist=phase*amount*(.041+.026*(seed%7)/6)*(run?1.22:1);
   const turn=limit(s.yr||0,2)*amount;
   const ease=(1-amount)*Math.sin(t*(.88+(seed%8)*.047));
   const breath=Math.sin(t*(1.37+.063*(seed%9)));
   p[0]+=.012*ease;p[1]+=.0035*breath*(1-amount);
   turn58(Q,UP58,ax58(0,1,0,-twist-.034*turn));
   turn58(Q,CH58,ax58(0,0,1,.015*ease-.022*turn));
   turn58(Q,HD58,ax58(0,1,0,twist*.8-.052*turn+.038*ease));
   turn58(Q,HD58,ax58(1,0,0,.009*breath));
   const arm=.043*amount*Math.abs(phase)+.012*breath;
   turn58(Q,LF58,ax58(1,0,0,-arm*(.85+(seed%5)*.06)));
   turn58(Q,RF58,ax58(1,0,0,-arm));
 }
 function social(Q,e,s,dt){
   const group=e.life58;
   if(!group?.speaker80||!group.at||e.dead||e.fight58||e.act58||e===group.p[2]&&!group.cAt)return;
   const who=group.speaker80===e,t=group.t-group.beat80;
   const a=s.speak80=(s.speak80||0)+((who?1:0)-(s.speak80||0))*(-Math.expm1(-dt*6));
   const phase=(s.h%17)*.31,beat=Math.sin(t*5.2+phase);
   const nod=who?0:Math.max(0,1-Math.abs(t-.94-(s.h%5)*.08)*3.8);
   turn58(Q,HD58,ax58(1,0,0,nod*.105+.028*beat*a));
   turn58(Q,CH58,ax58(0,1,0,.062*Math.sin(group.t*1.58+phase)*a));
   turn58(Q,s.h&1?LF58:RF58,ax58(1,0,0,-a*(.11+.085*beat)));
 }
 function chat(L,s,dt){
   const [a,b,c]=s.p;
   if(!s.speaker80){s.speaker80=a;s.beat80=s.t}
   if((s.say-=dt)<0){
     const next=c&&s.cAt&&s.speaker80!==c&&Math.random()<.35?c:s.speaker80===a?b:a;
     s.speaker80=next;s.beat80=s.t;s.say=L.r(2.6,5.1);
     L.say(next,'chat');
   }
   if(!s.talk||s.waved)return;
   for(const p of s.p){
     if(p===c&&!s.cAt)continue;
     const other=p===s.speaker80?p===a?b:a:s.speaker80;
     L.face(p,other.x,other.z);
     p.idle58=p===s.speaker80?(p===b?'talk_b':'talk_a'):'idle_look';
   }
 }
 function pace(t,target,dt){
   const desired=target*(t.yield80>t.t?.59:1);
   const v=t.pace80??Math.min(target,t.speedNow||.24);
   return t.pace80=v+(desired-v)*(-Math.expm1(-dt*(desired>v?4.7:7.3)));
 }
 function step(t,x,z,dt,v){
   const dist=Math.min(Math.hypot(t.x-x,t.z-z),dt*(v+.48));
   const speed=dist/Math.max(.001,dt);
   t.speedNow=speed;
   const stride=t.stride80??=(.95+((hash58(t.id)>>>0)%101)*.001)*Math.max(.84,Math.min(1.2,t.look?.h||1));
   t.phase=(t.phase+dist*3.6/stride)%(Math.PI*2);
 }
 return {gait,social,chat,pace,step};
})();
