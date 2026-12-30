// Dev 86. Use existing street rigs, texture atlas, pathfinder and arrest state machine.
const Street86=(()=>{
 const patrol=new WeakSet();
 function clearFear(p){
   p.reactT=0;p.thenFlee=false;p.fled=false;p.fleeSp=0;p.reactPose=null;p.phoneT=0;p.callAfter=false;
 }
 function assault(g,p){
   const w=g.wanted,m=g.brothers?.me;
   if(!p.officer||p.dead||p.gone||p.carried||p.awaitingMedic||g.outbreak?.active||!w||!m||p.mode==='inCar')return;
   if(!w.level)w.setLevel(2,'Assault on an officer');
   if(!w.level)return;
   w.spotted(m);
   if(!w.foot.includes(p)){
     if(p.beat)patrol.add(p);
     w.foot.push(p);
   }
   clearFear(p);
   p.mode='chase';p.goal=null;p.corner=null;p.leader=null;
   const law=p.law??={car:null,next:g.time+.75,taserAt:g.time+1.7,shouted:false};
   law.contact={x:m.x,y:m.y,z:m.z};law.path=law.goal=law.route=null;
 }
 function recover(g,p){
   if(!p.officer||p.dead||p.carried||p.awaitingMedic||g.outbreak?.active)return;
   clearFear(p);
   if(g.wanted?.level&&g.wanted.foot.includes(p))p.mode='chase';
 }
 function release(w,p){
   if(!patrol.has(p)||p.dead||p.gone)return false;
   patrol.delete(p);w.G.footChase?.reset(p);
   p.law=null;p.mode='walk';p.running=false;p.speedNow=0;clearFear(p);
   if(!p.impact)w.G.peds.reattach(p);
   return true;
 }
 // Preserve the grounded pose and damage when another blow arrives during a KO.
 function down(g,p,amount,meta){
   const r=p.react,i=p.impact;
   if(!i||!r||r.type!=='down'||p.dead||p.rag61||p.flight65||meta.lethal||meta.by!=='player'||meta.how==='car'||meta.how==='explosion'||r.t>r.lie)return false;
   const conscious=(p.hp??100)>0;
   p.hp=Math.max(0,(p.hp??100)-amount);
   r.lie=Math.max(r.lie,r.t+(p.hp<=0?4:1.2));
   i.duration=i.elapsed+(r.lie-r.t)+1.3;p.fallT=i.duration-i.elapsed;
   if(conscious&&!p.hp&&!p.officer)g.events?.emit("casualty",{p,label:"Assault · one unconscious"});
   return true;
 }
 const palettes=[
  [0x283648,0x363736,0xe3ded1],[0x35483b,0x202733,0x4e3528],
  [0x803f42,0x28364c,0x201f22],[0x45454d,0x24232a,0xc6bbb0],
  [0xb6a68e,0x3d434a,0x3a2b23],[0x345768,0x363334,0xdcdad5],
  [0x26272b,0x51627c,0xebe7df],[0x765645,0x1f2736,0x302827],
  [0x6b637b,0x2b2930,0xe8dfd1],[0xccc6b8,0x425571,0x343432],
  [0x934f37,0x383632,0x251e1a],[0x293038,0x70695d,0x302d2a]];
 function dress(s,n,set,no,suit){
   if(no>=7)return;
   const R=s.R,combo=palettes[Math.floor(R(118)*palettes.length)];
   const jacket=[0x273145,0x38383c,0x454244,0x1e2633][Math.floor(R(119)*4)];
   if(no!==1&&no!==2)set(1,suit?jacket:combo[0],.86);
   if(no!==2)set(2,suit?jacket:combo[1],.87);
   set(3,suit?0x29221e:combo[2],.88);
 }
 function wardrobe(pool,f,night,R){
   if(night>.48||R(122)<.16)return pool;
   const day=pool.filter(n=>!n.includes('+')&&!['35','36','37','38','lace','sophia','34'].includes(n));
   return day.length?day:pool;
 }
 function gait(s,e){
   if(s.drunk||s.old||e.role58||e.jog58||e.officer||e.hiVis)return;
   const walks=s.f?['walk_f2','walk_norm','walk_f','walk','walk_quick']:['walk_casual','walk_norm','walk','walk_quick','walk_pockets'];
   s.walk=walks[Math.floor(s.R(120)*walks.length)];
   if(s.heavy&&s.R(121)<.42)s.walk='walk_heavy';
 }
 // Signed shape code for the shared head shader. The middle value is the original shape.
 function morph(h,own){
   if(own)return 62;
   return (Math.imul((h^(h>>>16)),0x45d9f3b)>>>0)%125;
 }
 function stride(Q,e,s,phase,amount,run){
   if(s.old||s.drunk||s.walk==='walk_pockets'||e.phoneT>0||e.act58||!amount)return;
   const a=phase*amount*(run?.053:.036),lean=Math.max(-1,Math.min(1,s.yr||0))*amount;
   turn58(Q,CH58,ax58(0,1,0,-a));
   turn58(Q,UP58,ax58(0,0,1,-lean*.032));
   turn58(Q,LA58,ax58(1,0,0,a));turn58(Q,RA58,ax58(1,0,0,-a));
   turn58(Q,HD58,ax58(0,1,0,a*.7));
 }
 // Seated collapse, roll back to a settled pose, sit and stand on the same axis.
 function collapse(C,s,e){
   const r=e.react;
   if(r?.type!=="down"||r.dead||e.dead||e.flight65||e.rag61||e.rise61||e.lostLimbs||e.impact?.car64)return;
   const t=r.t,lie=r.lie??2.4,up=Math.max(0,t-lie);
   if(t<.06||up>1.1)return;
   const Q=C.Q,P=C.P,clips=C.clip;
   const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
   function blend(name,frame,k){
     if(k<=0)return;
     const c=clips[name];
     C.frame(c,frame/c.fps,C.Q2,C.P2);
     mixq61(Q,C.Q2,k);
     for(let j=0;j<3;j++)P[j]+=(C.P2[j]-P[j])*k;
   }
   const load=ease((t-.06)/.18),settle=ease((t-.59)/.46);
   if(settle<1)blend("falling_down",6+29*Math.min(1,(t-.06)/.64),load);
   blend("knock_down",76,settle);
   if(up>0)blend("stand_up3",Math.min(55,Math.max(0,up-.19)*63),ease(up/.38));
   s.prop=null;
 }
 function ground(X){
   let min=Infinity;
   for(let k=0;k<21;k++){
     const radius=k===4?.125:k===0||k===2?.13:k===15||k===19?.085:.037;
     min=Math.min(min,X[k*3+1]-radius);
   }
   const offset=Math.max(-.11,Math.min(.16,-min));
   if(Number.isFinite(offset))for(let i=1;i<63;i+=3)X[i]+=offset;
 }
 return {collapse,ground,assault,recover,release,down,dress,wardrobe,gait,morph,stride};
})();
// Same 4x5 creator atlas, one per-instance shape code and no extra textures.
// Keep neck and eye anchors fixed. Vary cheeks, chin length and nose projection.
