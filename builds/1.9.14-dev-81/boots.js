// Contact is evaluated by the gameplay tick, independently of camera or renderer culling.
const Boots81=(()=>{
 function low(p){return !!(p.crawling||p.fall>.48||p.react?.type==="down"||p.floor81>0)}
 function valid(g,b,p,reach){
   const dist=Math.hypot(p.x-b.x,p.z-b.z);
   if(p===b||p.dead||p.gone||p.carried||p.mode==="inCar"||p.vehicle||p.driverOf||p.peer63||dist>reach||Math.abs(p.y-b.y)>1.15)return false;
   if(g.outbreak?.active&&!p.infected)return false;
   if(dist>.38&&((p.x-b.x)*Math.cos(b.heading)+(p.z-b.z)*Math.sin(b.heading))/dist<.34)return false;
   for(const f of [.25,.5,.75]){
     if(g.tiles.bodyClear?.(b.x+f*(p.x-b.x),b.z+f*(p.z-b.z),.14)===false)return false;
   }
   return true;
 }
 function find(C,b){
   let best=null,cost=Infinity;
   for(const p of C.meleePool(b)){
     const d=Math.hypot(p.x-b.x,p.z-b.z);
     if(d>2.35||!valid(C.G,b,p,low(p)?1.45:2.35))continue;
     const v=d-(low(p)?.28:0)-(p.swipe>0?.52:0);
     if(v<cost){cost=v;best=p}
   }
   return best;
 }
 function available(g){
   const b=g.brothers.me;
   return !(b.vehicle||b.swimming||b.hp<=0||b.carried||g.boards?.riding||g.boat?.driving||g.flight?.active||g.fight28||
    g.parachute?.state||g.brothers.scopeActive||g.stadium?.active||g.garden?.active||g.fishing?.active||
    g.drone?.active||g.phone?.open||g.hud?.wheelOpen||g.wanted?.holding?.()||g.outbreak?.bus27?.panel);
 }
 function start(C,i,target){
   const g=C.G,b=g.brothers.b[i],actor=g.brothers.actor[i],s=C.s[i];
   if(!available(g)||s.slash||s.evadeT>0||actor.jumpTime>.05||s.move&&s.move.t<s.move.dur*.72)return false;
   const stamp=target&&low(target);
   if(target){b.heading=Math.atan2(target.z-b.z,target.x-b.x);actor.heading=b.heading}
   s.queued=s.queuedHit=s.hold59=false;s.left59=s.aimT=s.aim=0;s.guard=1.8;
   if(stamp){
     s.move={name:'stamp81',hand:null,reach:0,swing:0,reaction:'down',dmg:target.infected?65:28,t:0,dur:.73,at:.31,landed:false,target,kick:true,stamp:true,r:.78,push:.2};
     actor.act=null;
   }else{
     C.clipMove(i,'frontKick',target,{heavy:true,lunge:3.2,dmg:34});
     s.move.r=1.34;s.move.push=2.45;
   }
   s.move.boot81=true;g.audio?.play?.('swing',b.x,b.y+.85,b.z,.24);
   return true;
 }
 function play(C,i,fire,blocked){
   const g=C.G,s=C.s[i],b=g.brothers.b[i],w=C.weapon(i);
   const tap=g.input.consume('boot81');
   const show=!blocked&&!g.padActive&&available(g);
   const btn=g.hud?.el?.('bKick81');
   if(btn&&btn.hidden===show)btn.hidden=!show;
   if(blocked||!available(g)){if(s.move?.boot81)s.move=null;return false}
   const empty=w&&!w.melee&&(s.mag[w.key]??w.mag)<=0;
   if(tap||fire&&(empty||!w)){
     const target=find(C,b);
     if(tap||target&&(empty||low(target)))start(C,i,target);
   }
   const m=s.move;
   if(!m?.boot81)return false;
   if(!m.landed&&m.t>=m.at){
     m.landed=true;
     const q=m.target;
     if(!q||!valid(g,b,q,m.stamp?1.52:2.4)||m.stamp&&!low(q))return true;
     const dir=Math.atan2(q.z-b.z,q.x-b.x);
     const zone=m.stamp&&q.infected?'head':'torso';
     g.peds.hurt(q,dir,'down',m.dmg,{by:'player',how:m.stamp?'stomp':'kick',zone,push:m.push,s:1.25});
     if(!m.stamp&&q.infected&&!q.dead&&!q.boss35&&!q.crawling&&!g.outbreak?.net63){
       q.floor81=1.75;q.swipe=0;q.stun=Math.max(q.stun||0,.58);
     }
     if(!q.infected&&!q.dead){if(q.officer)g.events?.emit?.('copShot',{p:q});else g.brawl?.provoke?.(q)}
     g.audio?.play?.('kick',q.x,q.y+(m.stamp?.19:.95),q.z,.78);g.haptics?.hit?.(true);
     s.shake=(s.shake||0)+(m.stamp?.46:.31);
     if(g.fightFx?.hit)g.fightFx.hit(new G(q.x,q.y+(m.stamp?.18:.94),q.z),new G(Math.cos(dir),m.stamp?-.9:.12,Math.sin(dir)).normalize(),.9);
   }
   return true;
 }
 function down(g,z,dt){
   z.floor81=Math.max(0,z.floor81-dt);const left=z.floor81;
   z.fall=Math.max(0,Math.min(1,(1.75-left)/.24,left/.41));
   z.cd=Math.max(z.cd||0,.42);z.swipe=z.gaitSpeed=z.speedNow=z.speed=0;z.t+=dt;
   stagger64(z,dt,g);if(!left)z.stun=0;
 }
 function body(g,rig,a){
   const m=g.combat?.s[0]?.move;
   if(!m?.stamp||a.id!=='brother'+g.brothers.active||!rig.body)return false;
   const at=m.t/m.at,load=Math.min(1,at/.68),lift=Math.sin(Math.PI*.5*load)*Math.max(0,Math.min(1,(1-at)/.32));
   const plant=Math.max(0,1-Math.abs(m.t-m.at)/.23);
   const bone=n=>rig.body.getObjectByName(n);
   bone('RightUpLeg')?.rotateX(-1.06*lift-.35*plant);bone('RightLeg')?.rotateX(1.23*lift+.17*plant);
   bone('RightFoot')?.rotateX(-.19*lift+.15*plant);bone('LeftLeg')?.rotateX(.13*plant);
   bone('Spine02')?.rotateX(.28*plant+.12*lift);bone('Neck')?.rotateX(.18*(plant+lift));
   bone('L_Upperarm')?.rotateZ(.41*lift);bone('R_Upperarm')?.rotateZ(-.38*lift);
   rig.root.position.y-=.066*plant;rig.root.updateMatrixWorld(true);return true;
 }
 return {play,body,down,start,find,valid,available};
})();
const Pad81={
 dialog(g,l){
  const d=document.querySelector('dialog#roadCup80[open],dialog#countyTour80[open]');
  if(!d){
   const w=g.waterRace79;
   if(w?.state==="finished"&&w.hud&&w.hud.querySelector('[data-wr="again"]')?.getClientRects().length){
    if(l(sh)||l(ih))w.hud.querySelector(l(sh)?'[data-wr="again"]':'[data-wr="done"]')?.click();
    return true;
   }
   return false
  }
  const a=[...d.querySelectorAll('button,select,summary')].filter(b=>!b.disabled&&b.getClientRects().length);
  if(l(ih)){d.close();return true}
  if(!a.length)return true;
  let i=Math.max(0,a.indexOf(document.activeElement));
  i=(i+a.length+(l(m1)?-1:l(A1)?1:0))%a.length;
  let b=a[i];
  if(document.activeElement!==b){b.focus();b.scrollIntoView({block:'nearest'})}
  if(b.tagName==='SELECT'&&(l(yd)||l(nh))){
   b.selectedIndex=(b.selectedIndex+(l(yd)?-1:1)+b.length)%b.length;
   b.dispatchEvent(new Event('change',{bubbles:true}))
  }else if(l(sh))b.click();
  return true
 },
 ride(g,a,l,h,r){
  const s=g.input;
  if(!g.boards?.riding&&!g.boat?.driving)return false;
  s.padY=h(1);
  if(l(Lu))s.pressed.add('use');
  if(l(RM)||l($k))g.hud.toggleMap(true);
  if(l(Gu))g.brothers.cam.yaw=g.brothers.me.heading+Math.PI;
  if(g.boards?.riding){
   s.padRun=!!r[sh];s.padCoil81=!!r[ih];
   for(const [key,act] of [[CM,'jump'],[ih,'crouch'],[jk,'hit'],[Zb,'pickup']])if(l(key))s.pressed.add(act);
  }else{
   const power=a.buttons[Yk].value-a.buttons[jk].value;
   if(Math.abs(power)>.05)s.padY=power;
   if(l(sh))g.waterRace79?.triggerBoost();
  }
  return true
 }
};

