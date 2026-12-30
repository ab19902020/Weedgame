// Perception is local, unsaved and separate from the authoritative route and pose.
const Citizens85=(()=>{
 const minds=new WeakMap(),brakes=new WeakMap(),clocks=new WeakMap();
 const clip=(x,a,b)=>Math.min(b,Math.max(a,x));
 const free=p=>!p.dead&&!p.gone&&p.mode!=="inCar"&&!p.inCar&&!p.hidden&&!p.net63&&!p.carried&&!p.vehicle&&!p.ridingId&&!p.awaitingMedic&&!p.rag61&&!p.impact;
 const calm=p=>free(p)&&!p.fight58&&!p.fight&&!p.fighting69&&!p.act58&&!p.life58&&!p.angry58&&!(p.reactT>0)&&!p.weaponOut&&!p.arm66;
 const same=(p,q)=>Math.abs((p.y||0)-(q.y||0))<1.55;
 function mind(p){
   let m=minds.get(p);
   if(!m){
     let seed=17;
     for(const c of String(p.id??''))seed=(seed*31+c.charCodeAt(0))>>>0;
     m={seed,scale:1,near:[],until:0,nod:0};minds.set(p,m);
   }
   return m;
 }
 function scan(world,p,m,q,player){
   if(q===p||!same(p,q))return;
   const dx=q.x-p.x,dz=q.z-p.z,d=dx*dx+dz*dz;
   if(d>20||d<.001)return;
   const c=Math.cos(p.heading),s=Math.sin(p.heading),front=c*dx+s*dz,side=c*dz-s*dx;
   if(front<.05&&d>6)return;
   if(world.tiles?.rayBlocked?.(p.x,(p.y||0)+1,p.z,q.x,(q.y||0)+1,q.z))return;
   if(d<6&&!player)m.near.push(q);
   if(front<.05||!m.walk)return;
   const angle=(q.heading||0)-p.heading,other=q.speedNow||0;
   const closing=Math.max(.7,p.speedNow||p.speed||1.3)-other*Math.cos(angle);
   const eta=front/Math.max(.1,closing);
   if(closing>.1&&eta<1.65&&Math.abs(side+other*Math.sin(angle)*eta)<.92&&q!==p.leader&&p!==q.leader){
     const yieldFirst=player||!other||Math.cos(angle)>.76||String(p.id)>String(q.id);
     m.scale=Math.min(m.scale,yieldFirst?clip(.29+eta*.4,.37,1):.93);
     if(!player&&p.h!=null&&q.h!=null&&(p.h>>1)===(q.h>>1)&&q.mode==='walk')world.peds?.giveWay?.(p,q);
   }
   if(d>=m.best||Math.abs(side)>3)return;
   m.best=d;m.yaw=-clip(Math.atan2(side,front),-1,1);
   if(!player&&d>2.25&&d<12&&Math.cos(angle)<-.55&&q.mode==='walk'&&calm(q)&&!q.officer&&Math.abs(side)>.35){
     const b=mind(q);
     if((m.seed+b.seed)%4===0&&p.t>=m.until&&q.t>=b.until){
       m.nod=p.t+.72;b.nod=q.t+1.03;m.until=p.t+16;b.until=q.t+16;
     }
   }
 }
 function traffic(world,v,bins){
   if(v.player||v.net63||v.hidden||v.burnt||v.parked||v.dead||v.siren||v.run86||v.law||v.held||v.destroyed||!Number.isFinite(v.heading))return;
   const c=Math.cos(v.heading),s=Math.sin(v.heading),speed=Math.max(0,v.v||0),nose=(v.len||v.def?.L||4)*.5;
   const range=Math.min(31,nose+4+speed*1.8),width=(v.def?.W||1.9)*.5+.39;
   let gap=Infinity;
   for(let i=Math.floor((v.x+Math.min(0,c*range)-5)/8);i<=Math.floor((v.x+Math.max(0,c*range)+5)/8);i++)
   for(let j=Math.floor((v.z+Math.min(0,s*range)-5)/8);j<=Math.floor((v.z+Math.max(0,s*range)+5)/8);j++){
     const group=bins.get(i*65536+j);if(!group)continue;
     for(const p of group){
       if(!same(p,v))continue;
       const dx=p.x-v.x,dz=p.z-v.z,x=c*dx+s*dz,z=c*dz-s*dx;
       if(x<.3||x>range||Math.abs(z)>4.9)continue;
       const eta=clip((x-nose)/Math.max(speed,2),0,1.65);
       const lateral=(p.speedNow||0)*Math.sin((p.heading||0)-v.heading);
       if(Math.abs(z)>width&&(p.mode!=='cross'||Math.abs(z+lateral*eta)>width))continue;
       if(world.tiles?.rayBlocked?.(v.x,(v.y||0)+1,v.z,p.x,(p.y||0)+1,p.z))continue;
       gap=Math.min(gap,Math.max(.02,x-nose-.65));
       if(speed>4&&eta<1.1){
         const m=mind(p),angle=Math.atan2(-dz,-dx)-p.heading;
         m.danger=clip(-Math.atan2(Math.sin(angle),Math.cos(angle)),-1,1);m.alarm=p.t+.42;
       }
     }
   }
   if(gap<Infinity)brakes.set(v,{gap,ttl:.31});else brakes.delete(v);
 }
 function tick(sys,dt,focus){
   const left=(clocks.get(sys)||0)-dt;
   clocks.set(sys,left>0?left:.16);
   if(left>0)return;
   const G=sys.G,bins=new Map(),people=[],player=G.brothers?.me;
   for(const p of sys.list){
     if(!free(p)||(p.x-focus.x)**2+(p.z-focus.z)**2>96**2){minds.delete(p);continue}
     const k=Math.floor(p.x/8)*65536+Math.floor(p.z/8);
     if(!bins.has(k))bins.set(k,[]);
     bins.get(k).push(p);people.push(p);
     const m=mind(p);m.scale=1;m.yaw=0;m.best=17;m.near.length=0;
     m.walk=calm(p)&&p.mode==='walk'&&!p.officer&&!p.corner&&!p.leader&&!(p.phoneT>0);
   }
   for(const p of people){
     const m=mind(p),a=Math.floor(p.x/8),b=Math.floor(p.z/8);
     for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
       const group=bins.get(i*65536+j);
       if(group)for(const q of group)scan(G,p,m,q,false);
     }
     if(player&&free(player)&&!G.brothers.vehicleOf?.(player))scan(G,p,m,player,true);
   }
   for(const v of G.traffic?.list||[])if((v.x-focus.x)**2+(v.z-focus.z)**2<110**2)traffic(G,v,bins);
 }
 function stop(v,dt){
   const b=brakes.get(v);
   if(!b)return Infinity;
   if(v.player||v.net63||v.siren||v.run86||v.law||(b.ttl-=dt)<=0){brakes.delete(v);return Infinity}
   b.gap=Math.max(.02,b.gap-(v.v||0)*dt);return b.gap;
 }
 function crowd(p,x,z){
   let cost=0;
   for(const q of minds.get(p)?.near||[])if(free(q))cost+=Math.max(0,1.55-(q.x-x)**2-(q.z-z)**2);
   return Math.min(2,cost);
 }
 function flank(police,p,x,z){
   const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
   if(d<3||d>18)return [x,z];
   let side=0;
   for(const q of police.officers||[]){
     if(q===p||!q.law||!free(q)||!same(q,p))continue;
     const u=q.x-p.x,v=q.z-p.z;
     if(u*u+v*v>12)continue;
     const cross=dx*v-dz*u;
     side+=Math.abs(cross)<.02?(String(p.id)<String(q.id)?1:-1):Math.sign(cross);
   }
   if(!side)return [x,z];
   const w=Math.sign(side)*Math.min(2.8,(d-3)*.55)/d;
   const a=x+dz*w,b=z-dx*w;
   return police.los(p.x,p.y+1,p.z,a,p.y+1,b)?[a,b]:[x,z];
 }
 function pace(p,v){
   const m=minds.get(p);
   return m?.walk&&calm(p)&&!(p.hurryUntil>p.t)?v*m.scale*(.95+(m.seed%11)*.01):v;
 }
 function look(p){
   const m=minds.get(p);
   if(!m||!calm(p))return 0;
   if(m.alarm>p.t)return m.danger;
   return m.walk&&((p.t+m.seed%6)%5.5<2.2||m.nod>p.t)?m.yaw:0;
 }
 function notice(p,s,time){return !minds.has(p)||((time+(s.h&15))%6)<1.65}
 function pose(Q,p,s,dt,now){
   if(p.dead||p.rag61||p.drive58||s.prop||p.fight58||p.fight||p.impact||p.arm66||p.weaponOut)return;
   const seed=s.h&31;
   if(p.strain68!=null){
     if(p.down88||p.rise59>now||p.attackT>0)return;
     const lean=Math.sin(now*(2.2+seed*.035)+seed)*.065;
     turn58(Q,CH58,ax58(0,0,1,lean));turn58(Q,HD58,ax58(0,0,1,-lean*.65));return;
   }
   const group=p.life58;
   if(group?.at&&group.speaker80&&group.p&&(!group.p[2]||group.p[2]!==p||group.cAt)&&!p.act58){
     const age=group.t-group.beat80,listen=group.speaker80!==p;
     const cue=clip((age-.12)*2.5,0,1);
     const response=listen?Math.sin(Math.PI*clip((age-1.1-seed*.018)/1.15,0,1))**2:0;
     const emphasis=listen?0:cue*(.5+.5*Math.sin(age*4.6+seed))**2;
     const ease=-Math.expm1(-dt*6);
     s.talk85=(s.talk85||0)+(emphasis-(s.talk85||0))*ease;
     turn58(Q,CH58,ax58(1,0,0,.064*response+.045*s.talk85));
     turn58(Q,HD58,ax58(0,0,1,((seed&1)?1:-1)*.077*response));
     turn58(Q,seed&1?RF58:LF58,ax58(1,0,0,-.29*s.talk85));
     return;
   }
   const m=minds.get(p);
   if(!m||!calm(p))return;
   const nod=m.nod-p.t,beat=nod>0&&nod<.72?Math.sin(nod*Math.PI/.72)**2:0;
   const danger=m.alarm>p.t?1:0;
   const idle=1-clip((p.speedNow||0)/.8,0,1);
   const weight=Math.sin(now*(.71+.017*seed)+seed)*idle;
   const fade=-Math.expm1(-dt*8);
   s.brace85=(s.brace85||0)+(danger-(s.brace85||0))*fade;
   turn58(Q,HD58,ax58(1,0,0,.18*beat-.09*s.brace85));
   turn58(Q,CH58,ax58(0,1,0,.18*(s.head||0)));
   turn58(Q,UP58,ax58(0,0,1,.028*weight));
   if(s.brace85>.01){
     turn58(Q,CH58,ax58(1,0,0,-.14*s.brace85));
     turn58(Q,LF58,ax58(1,0,0,-.45*s.brace85));turn58(Q,RF58,ax58(1,0,0,-.52*s.brace85));
   }
 }
 return {tick,pace,look,notice,pose,stop,flank,crowd};
})();
