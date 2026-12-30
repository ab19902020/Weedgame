// Local civilian decisions run on the existing 5 Hz fear update. Poses use the shared 21-bone solver.
const Survival81=(()=>{
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const avoid=[0,.47,-.47,.94,-.94,1.45,-1.45,2.1,-2.1];
 function escape(O,p,z,Z){
   const G=O.G,tiles=G.tiles,peds=G.peds;
   let x=0,w=0,close=0;
   for(const q of Z){
     if(q.dead||q.down88||q.rise59>O.time||Math.abs(q.y-p.y)>2.6)continue;
     const dx=p.x-q.x,dz=p.z-q.z,d2=dx*dx+dz*dz;
     if(d2>121)continue;
     x+=dx/(.65+d2);w+=dz/(.65+d2);if(d2<17)close++;
   }
   const raw=Math.abs(x)+Math.abs(w)>.025?Math.atan2(w,x):Math.atan2(p.z-z.z,p.x-z.x);
   let score=-Infinity,best=raw;
   const old=p.exit81??raw;
   for(const da of avoid){
     const a=raw+da,c=Math.cos(a),s=Math.sin(a);
     const nx=p.x+c*1.25,nz=p.z+s*1.25;
     if(!peds.bodyOK(nx,nz)||tiles.insideBuilding(nx,nz))continue;
     const tx=p.x+3*c,tz=p.z+3*s;
     const ahead=peds.bodyOK(tx,tz)&&!tiles.insideBuilding(tx,tz);
     const value=2.35*Math.cos(da)+.82*Math.cos(a-old)+(ahead?1.25:0)-(peds.isRoad(nx,nz)?.67:0);
     if(value>score){score=value;best=a}
     if(da===0&&ahead&&value>4.32)break;
   }
   p.exit81=best;p.trapped81=score<.75;p.pack81=close;
   return best+Math.PI;
 }
 function strike(O,p,z,Z){
   const d=Math.hypot(p.x-z.x,p.z-z.z);
   if(d>1.9||z.z88||z.boss35||z.crawling||z.stun>0||p.wound||p.look?.old||p.fallT>0||p.story||
     O.net63||O.time<(p.guard81||0)||O.time<(z.guard81||0)||Math.abs(p.y-z.y)>1.35)return false;
   const nerve=hash58(p.id+'guard')%100;
   if(!p.trapped81&&(p.pack81>2||nerve>44))return false;
   if(!O.G.tiles.bodyClear((p.x+z.x)/2,(p.z+z.z)/2,.2))return false;
   p.guard81=O.time+3.2+nerve*.018;z.guard81=O.time+1.1;
   p.counter81={target:z,at:O.time,hit:false};
   p.reactPose="brace";p.reactHeading=Math.atan2(z.z-p.z,z.x-p.x);
   p.reactT=.49;p.brace=.45;p.thenFlee=true;
   return true;
 }
 function tick(O,L){
   for(const p of L){
     const c=p.counter81;if(!c)continue;
     const q=c.target,t=O.time-c.at;
     if(t<0||p.dead||p.turn59||p.infected||p.impact||p.carried||p.arm66||p.pn88?.hold){p.counter81=null;continue}
     if(!c.hit&&t>=.22&&t<.55){
       c.hit=true;
       if(!q.dead&&!q.gone&&!q.down88&&Math.hypot(q.x-p.x,q.z-p.z)<2.06&&Math.abs(q.y-p.y)<1.4&&
          O.G.tiles.bodyClear((p.x+q.x)/2,(p.z+q.z)/2,.2)){
         O.hit(q,Math.atan2(q.z-p.z,q.x-p.x),12,{by:"police",how:"punch",zone:"torso",push:2.35},"body");
         O.G.audio?.play?.("punch",q.x,q.y+1.2,q.z,.48);
       }
     }
     if(t>.42){p.counter81=null;p.reactPose='flee';p.reactHeading=(p.exit81??p.heading)+Math.PI;p.reactT=4.4;p.brace=0;p.thenFlee=false}
   }
 }
 function hero(A,p,k,z,d,dt,Z,out){
   const O=A.O;
   if(out||!z||z.dead||d>11||p.wound||p.bites59||k.n>=3||z.boss35||z.z88||Math.abs(z.y-p.y)>1.6)return A.run(p,z);
   if((k.watch81=(k.watch81||0)-dt)<=0){
     k.watch81=.24;escape(O,p,z,Z);
     if(p.pack81>2)return A.run(p,z);
   }
   if(!O.G.tiles.bodyClear((p.x+z.x)/2,(p.z+z.z)/2,.22))return A.run(p,z);
   const a=Math.atan2(z.z-p.z,z.x-p.x);
   A.L.face(p,z);p.heading+=wrap(a-p.heading)*(-Math.expm1(-dt*13));
   k.h=(k.h??.09)-dt;
   if(k.attack81){
     const q=k.attack81;q.t+=dt;
     if(!q.hit&&q.t>=q.contact){
       q.hit=true;
       if(z===q.foe&&d<1.85&&Math.abs(wrap(a-p.heading))<.85){
         O.hit(z,a,q.kick?21:15,{by:"police",how:"punch",zone:"torso",push:q.kick?2.1:1.35},"body");
         O.G.audio?.play?.("punch",z.x,z.y+1,z.z,.55);
       }
     }
     if(q.t>q.contact+.24){k.attack81=null;k.n++;k.h=.24}
     return;
   }
   if(d>1.44){p.fight58=false;A.L.walk(p,z.x,z.z,Math.min(3.6,1.15+(d-1.4)*1.35),dt,1.22);return}
   p.fight58=true;p.speedNow=p.gaitSpeed=0;
   if(k.h<=0&&Math.abs(wrap(a-p.heading))<.6){
     const kick=k.n===1&&!z.swipe;
     p.atk=kick?'kick_straight':k.n?'bx_cross':'bx_jab';p.atkId=(p.atkId||0)+1;
     k.attack81={foe:z,kick,t:0,contact:kick?.4:.21};
   }
 }
 function hit(g,p,angle,zone,kind,damage){
   if(!p||p.dead||p.carried||p.flight65||p.rag61||!Number.isFinite(angle)||!(damage>0))return;
   const local=angle-(p.heading||0),side=Math.sin(local),back=Math.cos(local);
   p.recoil81={time:g.time,kind,zone:String(zone||'torso').toLowerCase(),side,back,
     amount:Math.min(1.22,.54+damage/64),hand:(side<0?-1:1)};
 }
 function pose(g,e,Q,H){
   const r=e.recoil81,c=e.counter81;
   if(e.rag61||e.flight65||e.split64||e.carried||e.fall>.72)return;
   if(c&&!e.dead){
     const t=g.outbreak.time-c.at;
     if(t>=0&&t<.5){
       const push=Math.sin(Math.PI*Math.min(1,t/.44))**2;
       turn58(Q,UP58,ax58(1,0,0,.14*push));
       turn58(Q,LA58,ax58(1,0,0,-.92*push));turn58(Q,RA58,ax58(1,0,0,-1.04*push));
       turn58(Q,LF58,ax58(1,0,0,-.32*push));turn58(Q,RF58,ax58(1,0,0,-.26*push));
     }
   }
   if(!r)return;
   const bite=r.kind==='bite',leg=/leg|knee|thigh|foot/.test(r.zone),arm=/arm|hand|shoulder/.test(r.zone),head=r.zone==='head';
   const age=g.time-r.time,life=bite?.83:leg?.72:.51;
   if(age<0||age>=life){e.recoil81=null;return}
   const f=age/life;
   const w=Math.min(1,f/.13)*(1-f)**2*r.amount*Math.max(0,1-(e.fall||0)*1.4);
   const spring=w*Math.cos(f*5.6),side=r.side,hand=r.hand;
   turn58(Q,CH58,ax58(0,1,0,(side*.39+hand*(arm?.29:.1))*spring));
   turn58(Q,UP58,ax58(1,0,0,(bite?.37:r.back*.33)*spring));
   turn58(Q,HD58,ax58(1,0,0,(head?.62:.19)*spring));
   turn58(Q,HD58,ax58(0,0,1,-side*w*(bite?.46:.24)));
   if(leg&&!e.crawling){
     H[1]-=.094*w;turn58(Q,hand<0?LL58:RL58,ax58(1,0,0,-.32*w));
     turn58(Q,hand<0?LS58:RS58,ax58(1,0,0,.57*w));
   }
   if(!e.arm66){
     turn58(Q,hand<0?LA58:RA58,ax58(0,0,1,hand*w*(arm?.64:.21)));
     if(bite){
       turn58(Q,LA58,ax58(1,0,0,-.85*w));turn58(Q,RA58,ax58(1,0,0,-1.04*w));
       turn58(Q,hand<0?RF58:LF58,ax58(1,0,0,-.72*w));
     }
   }
 }
 return {escape,strike,tick,hero,hit,pose};
})();

