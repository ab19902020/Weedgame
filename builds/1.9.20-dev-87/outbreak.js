// Open-world outbreak only. Incidents live on the run, use simulation time and borrow the fleet mesh.
class Incidents87 {
 constructor(bus,random=Math.random){
   this.bus=bus;this.r=bus.r;this.g=bus.g;this.random=random;
   this.clock=0;this.next=this.roll(17,31);this.planeAt=this.roll(70,125);
   this.count=this.planes=this.boost=this.level=this.quiet=this.lastMark=0;
   this.last='';this.noise=this.plane=this.chain=null;this.bag=[];
 }
 roll(a,b){return a+(b-a)*this.random()}
 dist(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
 target(cap,wave){
   const base=Math.min(cap-4,4+wave*2.6);
   return this.quiet>0?Math.min(base,cap*.63):Math.min(cap,base+this.level);
 }
 delay(wave){return Math.max(1.1,4.2-wave*.4)*(this.quiet>0?1.75:1-.084*this.level)}
 clear(){
   this.plane?.mesh?.removeFromParent();
   this.plane=this.chain=this.noise=null;this.boost=this.level=this.quiet=0;
 }
 hud(sub,p){
   if(this.plane&&!this.plane.hit)sub.unshift('MAYDAY '+compass28(p,this.plane.end));
   else if(this.noise)sub.unshift(this.noise.name+' '+compass28(p,this.noise));
   else if(this.level)sub.unshift(['','SURGE','OVERRUN','LAST STAND','AFTER 40'][this.level]);
 }
 hear(z,distance){
   const n=this.noise;
   if(!n||distance<5||z.boss35||z.type===2||z.prey59||z.swipe>.1||z.dead)return null;
   if(Math.abs(z.y-n.y)>6||this.dist(z,n)>n.range)return null;
   // Leave a portion of the horde on the player's trail.
   return (String(z.id).charCodeAt(String(z.id).length-1)%3===0)?null:n;
 }
 sound(pos,name,duration,range){
   this.noise={x:pos.x,y:pos.y||0,z:pos.z,name,until:this.clock+duration,range};
 }
 carOK(c,p){
   return c.kind==='traffic'&&c.def&&c.def.wheels!==2&&!c.player&&!c.net63&&!c.owner&&!c.bought&&!c.parkedBy&&!c.driven&&
     !c.law&&!c.hidden&&!c.dead&&!c.burning&&!c.burnt&&!c.crashed&&!c.hold86&&!c.life86&&!c.persistent&&!c.lost88&&
     !c.left88&&!c.for88&&!c.cars88&&!c.driverOut&&c.id!==p.vehicle&&Math.abs((c.y||0)-p.y)<5;
 }
 car(p,moving){
   let best=null,score=-Infinity;
   for(const c of this.g.traffic?.list||[]){
     if(!this.carOK(c,p)||moving&&(c.parked||c.v<5||!Number.isFinite(c.v)||c.def.mass>3600))continue;
     const d=this.dist(c,p);if(d<23||d>82)continue;
     const v=(this.g.camInfo?.visible?.(c.x,(c.y||0)+1,c.z,3)?18:0)-Math.abs(d-42)+this.roll(0,9);
     if(v>score){score=v;best=c}
   }
   return best;
 }
 skid(c,p){
   const q=this.r.pn88;
   if(!q?.on||!q.L?.man||!this.g.carDyn?.makeLoose||!this.carOK(c,p)||this.dist(c,p)<21||c.parked||!(c.v>=4)||q.c.length>=3)return false;
   q.spin(c);q.crash=11;
   this.g.audio?.play?.('Car_Horn',c.x,c.y+1,c.z,.75);
   this.sound(c,'SKID',7,44);
   return true;
 }
 traffic(p){
   const c=this.car(p,true);
   if(!c||!this.skid(c,p))return false;
   // Only a car in the same approach corridor can get caught in the pile-up.
   for(const b of this.g.traffic.list){
     if(b===c||!this.carOK(b,p)||b.parked||!(b.v>5)||b.def.mass>3600||Math.abs(b.y-c.y)>1.8)continue;
     const x=c.x-b.x,z=c.z-b.z,d=Math.hypot(x,z);
     if(d<6||d>24||(x*Math.cos(b.heading)+z*Math.sin(b.heading))/d<.86)continue;
     this.chain={b,c,at:this.clock+Math.min(1,d/b.v*.42)};break;
   }
   this.r.popFeed(this.chain?'PILE-UP · WATCH THE ROAD':'DRIVER LOST CONTROL');
   return true;
 }
 alarm(p){
   const c=this.car(p,false);if(!c)return false;
   c.alarmT=13;this.g.combat?.alarms?.add(c);
   this.g.audio?.play?.('Car_Horn',c.x,(c.y||0)+1,c.z,.75);
   this.sound(c,'ALARM',12,63);this.r.popFeed('CAR ALARM · INFECTED DIVERTING');return true;
 }
 ground(p,x,z){
   const t=this.g.tiles,y=t.ground(x,z,p.y+3);
   if(!Number.isFinite(y)||Math.abs(y-p.y)>28||t.insideBuilding?.(x,z,y+1)||!t.bodyClear(x,z,2.5,y))return null;
   return {x,y,z};
 }
 air(p){
   const g=this.g,frame=g.fleet58?.fr?.get('sleazy');
   if(!frame?.g?.far||!frame.m||g.flight?.active||p.inside)return false;
   // Fly across the current view. Do not move the camera or take control of a live flight.
   const cam=g.camera?.matrixWorld?.elements;
   const yaw=cam&&Math.hypot(cam[8],cam[10])>.2?Math.atan2(-cam[10],-cam[8]):p.heading||0;
   let end=null;
   for(let i=0;i<18&&!end;i++){
     const a=yaw+this.roll(-.48,.48),d=this.roll(68,119);
     end=this.ground(p,p.x+d*Math.cos(a),p.z+d*Math.sin(a));
   }
   if(!end)return false;
   const h=yaw+this.roll(.52,.91)*(this.random()<.5?-1:1),speed=this.roll(43,54);
   const mesh=new at(frame.g.far,frame.m);
   mesh.rotation.order='YXZ';mesh.frustumCulled=false;mesh.visible=false;g.scene.add(mesh);
   this.plane={mesh,end,h,speed,age:0,dur:this.roll(6.2,8.1),bank:this.random()<.5?-1:1,emit:0};
   this.planes++;this.bus.fiT=Math.max(this.bus.fiT||0,20);
   g.hud.banner('MAYDAY  /  Airliner losing altitude · '+compass28(p,end),'pursuit',4);
   return true;
 }
 impact(a,p){
   const g=this.g,b=a.mesh.position;
   a.hit=true;a.end={x:b.x,y:b.y,z:b.z};a.rest=this.clock+this.roll(22,32);
   g.fireFx?.explosion?.(b.x,b.y+1,b.z,2.2,'fuel');g.audio?.explosion?.(b.x,b.y+1,b.z,1.7);
   g.breakables?.debris?.spark?.(20,b.x,b.y+1,b.z,0,5,0);
   if(this.dist(b,p)<145)g.haptics?.rumble?.(.7,.46,290);
   this.sound(b,'WRECK',17,96);this.r.popFeed('AIRCRAFT DOWN · THE DEAD HEARD IT');
   for(const z of this.r.zs59||[])if(!z.dead&&!z.boss35&&Math.abs(z.y-b.y)<6&&this.dist(b,z)<13)z.stun=Math.max(z.stun||0,2.2);
 }
 flight(dt,p){
   const a=this.plane,g=this.g,m=a.mesh,b=m.position;
   if(g.flight?.active||p.inside||this.dist(p,a.end)>490||this.clock>=a.rest){
     m.removeFromParent();this.plane=null;return;
   }
   if(!a.hit){
     a.age+=dt;
     const u=Math.min(1,a.age/a.dur),left=a.dur*(1-u),d=a.speed*left;
     const x=a.end.x-d*Math.cos(a.h),z=a.end.z-d*Math.sin(a.h);
     const ground=g.tiles.ground(x,z,a.end.y+4);
     const y=a.end.y+120*(1-u*u)+22*(1-u);
     const contact=u>=1||Number.isFinite(ground)&&ground>=y||g.tiles.insideBuilding?.(x,z,y);
     b.set(x,contact&&Number.isFinite(ground)&&ground>y?ground:y,z);
     m.visible=true;
     m.rotation.set(a.bank*(.09+.48*u+.11*Math.sin(a.age*2.2)),-a.h,-Math.atan2(240*u+22,a.speed*a.dur));
     if(contact)this.impact(a,p);
   }else{
     m.rotation.x+=(-.31*a.bank-m.rotation.x)*Math.min(1,dt*3);
     m.rotation.z+=(-.12-m.rotation.z)*Math.min(1,dt*3);
     b.y=a.end.y-1.6*Math.min(1,(a.age+=dt)-a.dur>0?Math.max(0,a.age-a.dur):0);
     if(a.rest-this.clock<3)b.y-=8*(1-(a.rest-this.clock)/3);
   }
   if((a.emit-=dt)>0)return;
   a.emit=g.quality==='low'?.14:.075;
   const x=b.x+Math.sin(a.h)*6*a.bank,z=b.z-Math.cos(a.h)*6*a.bank;
   g.fireFx?.puff?.(x,b.y+2,z,1,4,0,a.hit?6:3,.12,.13,.84,0,2.4);
   g.fireFx?.flame?.(0,x,b.y+1,z,0,3,0,a.hit?4:2,.24,.18,1,0,.7);
 }
 event(p){
   if(!this.bag.length)this.bag=this.count?['skid','alarm','supply','rush','skid','patrol']:['skid'];
   for(let j=0;j<6&&this.bag.length;j++){
     let i=Math.floor(this.random()*this.bag.length);
     if(this.bag[i]===this.last&&this.bag.length>1)i=(i+1)%this.bag.length;
     const kind=this.bag.splice(i,1)[0];
     if(kind===this.last)continue;
     if(kind==='skid'&&!this.traffic(p))continue;
     if(kind==='alarm'&&!this.alarm(p))continue;
     if(kind==='supply'){
       if(this.bus.crate||this.bus.crT<24)continue;
       this.bus.spawnCrate(p,null);if(!this.bus.crate)continue;
       this.bus.crT=Math.max(80,this.bus.crT);
     }
     if(kind==='patrol'){
       if(this.g.peds.list.filter(q=>q.officer&&!q.dead&&this.dist(q,p)<80).length>=3||!team59(this.r))continue;
       this.bus.copT=55;this.r.popFeed('SURVIVING PATROL · TWO OFFICERS NEARBY');
     }
     if(kind==='rush'){
       if(this.quiet>0||this.r.ring59>=5||this.clock<80)continue;
       this.r.rush28=this.r.time+16+this.level*3;
       this.r.sfx('scream');this.r.popFeed('RUNNERS · KEEP MOVING');
     }
     this.last=kind;this.count++;return true;
   }
   return false;
 }
 tick(dt){
   const g=this.g,p=g.brothers.me,r=this.r;
   if(r.net63?.on?.()||r.over||!r.active||!r.open59||!(dt>0))return;
   this.clock+=dt;
   const time=this.clock;
   this.level=Math.min(4,Math.floor(time/600));
   if(this.level>this.lastMark){
     this.lastMark=this.level;
     r.popFeed(['','10 MINUTES · THEY ARE SPREADING','20 MINUTES · STREETS OVERRUN','30 MINUTES · LAST STAND','40 MINUTES · STILL ALIVE'][this.level]);
   }
   if(this.noise?.until<=time)this.noise=null;
   if(this.plane)this.flight(dt,p);
   if(this.chain&&time>=this.chain.at){
     const {b,c}=this.chain;this.chain=null;
     if(g.traffic.list.includes(b)&&this.dist(b,c)<24&&this.dist(b,p)<92)this.skid(b,p);
   }
   this.quiet=Math.max(0,this.quiet-dt);
   if((p.hp<28||r.ring59>=6)&&time>=(this.relief||0)){
     this.quiet=15;this.relief=time+65;
   }
   this.boost=this.quiet?0:.027*this.level;
   if(!this.bus.began||p.inside||p.swimming||g.flight?.active||g._needGround)return;
   if(time>this.planeAt-28&&!this.warm){this.warm=true;g.fleet58?.fr?.get('sleazy')}
   if(!this.plane&&time>=this.planeAt){
     if(this.air(p)){
       this.planeAt=time+this.roll(490,830);this.next=time+this.roll(38,60);this.last='plane';this.count++;
     }else this.planeAt=time+8;
   }
   if(time<this.next||this.plane&&!this.plane.hit||this.planeAt-time<16)return;
   this.next=time+(this.event(p)?this.roll(42,78)-5*this.level:this.roll(7,14));
 }
}
