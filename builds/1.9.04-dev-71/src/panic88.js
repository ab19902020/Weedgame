// ---- the dead are in the street and everybody has seen it: the whole street loses its head, each in their own way. Most run and
// scream, some run in circles, some are rooted to the spot, pray, film it, dance, help themselves in the shops, fight each other or
// have a go at the dead with their fists; and a few keep their wits: into the nearest door, into a car and away. Drivers floor it,
// lose it on the bend, or leave the car where it stands and run ----
class Panic88{
 constructor(O){this.O=O;this.G=O.G;this.on=false;this.t=0;this.k=0;this.P=new Set;this.scr=.5;this.cry=1;this.hk=1;this.ct=.4;this.crash=5;this.tr=0;this.c=[];this.safe=0;this.away=0;this.sf=0;this.T0=O.time;this.at=null}
 get L(){return this.G.life86}
 r(a,b){return a+Math.random()*(b-a)}pick(a){return a[Math.random()*a.length|0]}
 d(p,q=this.G.brothers.me){return Math.hypot(p.x-q.x,p.z-q.z)}
 snd(n,p,v=1,rate=1){this.G.horde58?.snd?.play(n,p.x,(p.y||0)+1.5,p.z,v,rate,{ref:6})}
 // a new outbreak: nobody keeps an old role, abandoned and racing cars are ordinary cars again
 clear(){for(const d of this.G.wildlife?.sim?.list||[])if(d.z88)d.gone=true;this.O.dogs88n=0;this.O.dg88=0;for(const p of this.P){p.life58=p.idle58=null;p.fight58=p.film88=false;if(p.mode==="scene")p.mode="walk"}this.P.clear();for(const p of this.G.peds.list)if(p.pn88)p.pn88=null;for(const c of this.G.traffic.list){if(c.mad88){c.mad88=0;this.L?.free?.(c)}if(c.for88)c.for88=null;if(c.left88||c.lost88){c.left88=c.lost88=0;c.persistent=false}}}
 ok(p){return !(p.infected||p.dead||p.gone||p.carried||p.officer||p.mode==="inCar"||p.mode==="board"||p.impact||p.awaitingMedic||p.turn59||p.driverOf||p.arm66||p.get66||p.story||p.net63||p.inside!=null||p.fallT>0)}
 // the street stays full: the ones who got far away and out of sight come round another corner, still running
 pull(L,calm){const g=this.G,me=g.brothers.me,v=me.vehicle?g.traffic.byId.get(me.vehicle):null;if(v&&Math.abs(v.sp||0)>9||me.inside)return;const Q=g.peds,N=g.net,vis=(x,y,z)=>Q.info?.visible?.(x,(y||0)+1,z,2);let n=0;const F=[];for(const p of L){if(p.infected||p.dead||p.gone)continue;const d=this.d(p);if(d<46)n++;else if(d>60&&!p.pn88?.hold&&!p.pn88?.lead&&this.ok(p)&&p.id&&(!calm||p.mode==="walk")&&!vis(p.x,p.y,p.z))F.push(p)}const goal=g.quality==="low"?14:g.quality==="medium"?20:26;let k=Math.min(goal-n,3);
  for(let i=0;i<14&&k>0&&F.length;i++){const a=Math.random()*6.283,R=this.r(20,44),q=N.nearest(me.x+Math.cos(a)*R,me.z+Math.sin(a)*R,12,e=>N.walkable(e));if(!q)continue;const p=F[F.length-1],sd=Math.random()<.5?1:-1,[X,Z]=Q.pos({...p,h:q.e*2,s:q.s,sideSign:sd}),y=g.tiles.ground(X,Z,me.y),D=Math.hypot(X-me.x,Z-me.z);if(y==null||Math.abs(y-me.y)>7||D<17||D>48||!Q.bodyOK(X,Z)||vis(X,y,Z))continue;F.pop();k--;if(!calm){if(!p.pn88)this.nature(p);p.pn88.r=Math.random()<.2?"wild":"run";p.pn88.nat??="run";p.pn88.t0=this.t-this.r(0,12)}const T=g.wildlife?.sim,o=T?.dogs?.get(p.id);Object.assign(p,{sideSign:sd,x:X,z:Z,y,h:q.e*2,s:q.s,lastStepX:X,lastStepZ:Z,goal:null,corner:null,nextH:null,alpha:1,heading:Math.atan2(me.z-Z,me.x-X)});if(o){o.x=X+.7;o.z=Z+.7;o.y=y}const w=PPL58.st.get(p);if(w){w.yaw=null;w.v=0}
   if(!calm)this.run(p,{x:X*2-me.x+this.r(-20,20),z:Z*2-me.z+this.r(-20,20)},this.r(7,11))}}
 // out of whatever they were doing
 loose(p){if(["boarding","park","queue","toPlatform","scene","talk","shelter","greeting","cross","waitCross"].includes(p.mode)){p.mode="walk";p.partner=null;if(p.park?.seat)p.park.seat.ref.taken=Math.max(0,(p.park.seat.ref.taken||1)-1);p.park=null}p.phoneT=0;p.film88=false;p.life58=p.idle58=p.act58=null;p.fight58=p.angry58=false;p.brace=0;p.thenFlee=false}
 hold(p,clip,q){this.loose(p);p.life58=this;p.mode="scene";p.sceneT=1e6;p.scenePose="idle";p.idle58=clip;p.reactT=0;p.speedNow=p.gaitSpeed=0;if(q){p.sceneX=q.x;p.sceneZ=q.z}p.pn88.hold=true;this.P.add(p)}
 run(p,q,T=0){const k=p.pn88;this.loose(p);this.P.delete(p);if(k){k.hold=false;if(!/run|wild/.test(k.r))k.r="run"}p.reactPose="flee";p.reactT=(T||this.r(6,10));p.fleeSp=p.look?.old?this.r(1.7,2.3):this.G.wildlife?.sim?.dogs?.get(p.id)?this.r(2.4,3.1):this.r(3.1,4.9);const x=q||this.at||p;p.reactHeading=Math.atan2(x.z-p.z,x.x-p.x)+this.r(-.6,.6);p.panicked=p.t;p.fear59=this.O.time}
 begin(z){this.on=true;this.at={x:z.x,z:z.z};if(this.O.open59){this.O.popFeed("PANIC IN THE STREETS");this.G.haptics?.rumble?.(.3,.2,220)}}
 // who they turn out to be
 nature(p){const n=p.pn88?.n88||0,h=hash58(p.id+"pn"+(n||""))%1000/10,old=!!p.look?.old;p.pn88={by:this,t:0,T:this.r(5,12),z:null,d:99,n:0,n88:n,t0:this.t,rt:this.r(9,26)};
  return old?(h<54?"door":h<74?"freeze":h<90?"pray":"run"):h<27?"run":h<40?"wild":h<48?"freeze":h<53?"pray":h<59?"film":h<61.5?"preach":h<66?"mad":h<71?"scrap":h<76?"loot":h<83?"hero":h<92?"door":"car"}
 near(p,Z,R=60){let b=null,m=R;for(const z of Z){if(z.dead||z.rise59>this.O.time)continue;const d=Math.hypot(z.x-p.x,z.z-p.z);if(d<m){m=d;b=z}}return[b,m]}
 lose(p,Z,o){const [z,d]=this.near(p,Z),r=this.nature(p),k=p.pn88;k.nat=o?"run":r;k.z=z;k.d=d;k.r=r;p.fear59=this.O.time;p.phoneT=0;const src=z||this.at;
  if(r==="freeze")this.hold(p,"afraid",src);else if(r==="pray"){this.hold(p,"kneel",src);k.T=this.r(9,22)}else if(r==="film"){this.hold(p,"idle_look",src);p.film88=true;k.T=this.r(9,18)}
  else if(r==="preach"){this.hold(p,"hands_up",this.G.brothers.me);k.T=this.r(18,40)}else if(r==="mad"){this.hold(p,this.pick(["laugh2","dance2","jacks","laugh","dance"]),src);k.T=this.r(12,30)}
  else if(r==="scrap"){let b=null,m=7;for(const q of this.G.peds.list){if(q===p||q.pn88?.hold||!this.ok(q)||q.look?.old||Math.abs(q.y-p.y)>1)continue;const e=this.d(p,q);if(e<m){m=e;b=q}}if(!b)return this.run(p,src);b.pn88={by:this,t:0,T:99,z,d,n:0,r:"scrap",q:p};k.q=b;k.lead=true;k.T=this.r(6,11);this.hold(p,null,b);this.hold(b,null,p)}
  else if(r==="hero"&&z&&d<26){this.hold(p,null,z);k.T=this.r(12,22)}
  else if(r==="door"||r==="loot"){const D=this.door(p,Z,r==="loot");if(!D)return this.run(p,src);k.D=D;this.hold(p,null,D);k.T=26;if(r==="door"&&!p.look?.old&&hash58(p.id+"ld")%100<45&&!this.led?.some(q=>q.pn88?.D&&Math.hypot(q.pn88.D.x-D.x,q.pn88.D.z-D.z)<9&&q.pn88.hold&&!q.gone)){k.lead=1;(this.led=(this.led||[]).filter(q=>q.pn88?.hold&&!q.gone&&!q.dead)).push(p)}}
  else if(r==="car"){const c=this.ride(p,Z);if(!c)return this.run(p,src);k.c=c;c.for88=p;this.hold(p,null,c);k.T=24}
  else{this.run(p,src);if(r==="wild"){p.fleeSp=this.r(3.8,5.3);k.w=0}}}
 // a door to get behind, away from the dead; a shop for those who think of that now
 shops(x,z,R){const t=this.G.tiles.tileAt(x,z)?.data,s=t?.signs?.data,O=[];if(s)for(let i=0;i+6<s.length;i+=7){const X=t.ox+(s[i]+s[i+2])/2,W=t.oz+(s[i+1]+s[i+3])/2;if(Math.hypot(X-x,W-z)<R&&s[i+6]>.2)O.push({x:X,z:W,shop:true})}return O}
 door(p,Z,shop){let b=null,m=shop?38:46;const S=this.shops(p.x,p.z,m);for(const D of shop?S:S.concat(this.G.peds.doorsNear(p.x,p.z,m))){const e=this.d(p,D);if(e>=m)continue;const z=this.near(D,Z,9)[0];if(z&&this.d(z,D)<Math.min(8,e*.8))continue;m=e;b=D}return b}
 // a car with nobody in it, close by
 ride(p,Z){let b=null,m=30;for(const c of this.G.traffic.list){if(c.dead||c.player||c.owner||c.bought||c.parkedBy||c.for88||c.hidden||c.burnt||c.burning||c.crashed||c.law||c.driven||!c.def||c.def.wheels===2||c.def.prop||c._air||c.onSide||c.life86||c.lost88||c.cars88||!(c.left88||c.parked||c.kind==="parked"||c.kind==="traffic"&&(c.wait||0)>.8&&!c.mad88)||(c.v||0)>.3)continue;const e=this.d(p,c);if(e<m&&Math.abs(c.y-p.y)<2&&!(this.near(c,Z,5)[0])){m=e;b=c}}return b}
 // --- what each of them does, every frame ---
 step(p,dt,Z){const k=p.pn88,L=this.L,G8=this.G;if(!k||k.by!==this||!this.ok(p)||p.life58!==this){this.P.delete(p);p.film88=false;if(p.life58===this){p.life58=null;p.idle58=null;p.fight58=false}if(k){k.hold=false;if(k.c?.for88===p)k.c.for88=null;if(k.q&&k.q.pn88?.hold&&k.q.pn88.q===p)this.run(k.q,p)}return}
  // the game took this one away through a door and put somebody new in the street
  if(p.mode==="fromDoor"||p.mode==="toDoor"){this.P.delete(p);if(k.c?.for88===p)k.c.for88=null;p.life58=p.idle58=null;p.fight58=p.film88=false;p.pn88=null;return}
  // other frights do not break it off: only the dead themselves, a fall or a bite do
  if(p.mode!=="scene"||p.reactT>0){p.mode="scene";p.sceneT=1e6;p.reactT=0;p.thenFlee=false;p.brace=0;p.phoneT=0;p.scenePose="idle"}
  k.t+=dt;if((k.nt=(k.nt||0)-dt)<0){k.nt=.25;[k.z,k.d]=this.near(p,Z,40)}const z=k.z,d=k.d,out=k.t>k.T;p.fear59=this.O.time;
  if(k.r==="freeze"){if(z)L.face(p,z);if(out||d<4.5)this.run(p,z)}
  else if(k.r==="pray"){if(out||d<2.6&&k.go!==0&&(k.go=Math.random()<.55?1:0))this.run(p,z)}
  else if(k.r==="film"){if(z)L.face(p,z);if(z&&d<11&&d>6.5){L.walk(p,p.x+(p.x-z.x),p.z+(p.z-z.z),.8,dt,.1);p.heading=Math.atan2(z.z-p.z,z.x-p.x)}if(out||d<6)this.run(p,z)}
  else if(k.r==="rest"){if(d<9||out)this.run(p,z)}
  else if(k.r==="preach"){if((k.a=(k.a||0)-dt)<0){k.a=this.r(2.5,5);p.idle58=this.pick(["hands_up","row_a","hands_up","row_b"])}if(d<3.4||out)this.run(p,z)}
  else if(k.r==="mad"){if(d<2.2&&Math.random()<dt*2||out)this.run(p,z)}
  else if(k.r==="scrap"){const q=k.q;if(!q||q.pn88?.q!==p){this.run(p,z);return}if(k.lead){const e=this.d(p,q);if(!k.in){L.face(p,q);L.face(q,p);if(e>1.05){L.walk(p,q.x,q.z,2.6,dt,1);if(k.t>5)k.t=99}else{k.in=1;k.t=0;p.fight58=q.fight58=true}}else{L.face(p,q);L.face(q,p);if((k.h=(k.h??.4)-dt)<0){k.h=this.r(.75,1.3);const[a,b]=Math.random()<.5?[p,q]:[q,p];a.atk=this.pick(["bx_cross","bx_jab","bx_rupper","kick_straight","bx_lhook"]);a.atkId=(a.atkId||0)+1;b.hit58={clip:this.pick(["react_face","react_hit","react_gut"])};G8.audio?.play?.("punch",b.x,(b.y||0)+1.4,b.z,.5)}}
    if(k.t>k.T||d<5){p.fight58=q.fight58=false;const lost=Math.random()<.5?p:q;this.run(p,z||q);this.run(q,z||p);if(Math.random()<.5)G8.peds.hurt(lost,lost.heading,"down",3,{by:"dead",how:"tripped"})}}}
  // fists against the dead
  else if(k.r==="hero"){let q=k.foe;if(!q||q.dead||q.gone){q=k.foe=z;if(!q||d>22||out){p.fight58=false;return this.run(p,z)}}const e=this.d(p,q);if(e>1.2){p.fight58=false;L.walk(p,q.x,q.z,3.3,dt,1.1)}else{p.speedNow=p.gaitSpeed=0;p.fight58=true;L.face(p,q);p.heading=Math.atan2(q.z-p.z,q.x-p.x);if((k.h=(k.h??.15)-dt)<0){k.h=this.r(.8,1.2);const kick=Math.random()<.4;p.atk=kick?"kick_straight":this.pick(["bx_cross","bx_rupper","bx_lhook"]);p.atkId=(p.atkId||0)+1;k.b=.28;k.n++}}
   if(k.b>0&&(k.b-=dt)<=0&&e<1.7){this.O.hit(q,p.heading,this.r(9,17),{by:"police",how:"punch",zone:Math.random()<.3?"head":"torso",push:1.5},"body");this.G.audio?.play?.("punch",q.x,q.y+1.2,q.z,.6)}if(out&&e>3)this.run(p,z)}
  // the ones with their wits about them
  else if(k.r==="door"){const D=k.D;if(k.lead===2){L.face(p,this.G.brothers.me);if(z)L.face(p,z);if((k.a=(k.a||0)-dt)<0){k.a=this.r(1.6,3);p.idle58=this.pick(["wave2","point_way","wave","point_way"])}if(k.t>k.T||d<6){k.lead=0;k.t=0;k.T=8;p.idle58=null}return}if(k.lead===1&&this.d(p,D)<2.1){k.lead=2;k.t=0;k.T=this.r(7,13);p.speedNow=p.gaitSpeed=0;this.say(p);return}if(L.walk(p,D.x,D.z,p.look?.old?2.2:3.9,dt,1.25)||k.t>k.T){if(this.d(p,D)<2.2){p.gone=true;this.P.delete(p);this.safe++;G8.audio?.play?.("doorClose",D.x,(p.y||0)+1,D.z,.8)}else this.run(p,z)}else if(d<2.2)this.run(p,z)}
  else if(k.r==="loot"){const D=k.D,e=this.d(p,D);if(!k.s){if(L.walk(p,D.x,D.z,3.7,dt,1.5)||k.t>k.T){if(e>2.4)return this.run(p,z);k.s=1;k.t=0;p.act58={clip:"kick_straight",rate:1,still:true};L.face(p,D)}}
   else if(k.s===1&&k.t>.55){k.s=2;this.snd("crack",p,.8,1.3);G8.audio?.shot?.("glass",D.x,D.z,.8,(p.y||0)+1);G8.breakables?.debris?.burst?.("glass",26,D.x,(p.y||0)+1.1,D.z,(p.x-D.x)*.8,1.2,(p.z-D.z)*.8,1.4)}
   else if(k.s===2&&k.t>1.4){k.s=3;p.act58=null;p.idle58="idle_look"}else if(k.s===3&&k.t>4){const s=PPL58?.st?.get(p);if(s){s.carry="bags"}this.run(p,z||D,14);p.fleeSp=3}if(k.s&&d<3)this.run(p,z)}
  else if(k.r==="car"){const c=k.c;if(!c||c.dead||c.player||c.burning||c.hidden||(c.v||0)>1.8||k.t>k.T){if(c&&c.for88===p)c.for88=null;return this.run(p,z)}const q=L.kerb(c,.35,.5);if(!k.s){if(L.walk(p,q[0],q[1],4.1,dt,.6)){k.s=1;k.t=0;L.play("Car_Door_Open",c,.5)}else if(d<1.9){c.for88=null;this.run(p,z)}}else if(k.t>.8){p.gone=true;this.P.delete(p);L.play("Car_Door_Close",c,.6);c.for88=null;this.away++;if(c.kind==="traffic"&&!c.left88&&!c.parked)this.floor(c);else this.drive(c)}}
 }
 // a car that stood there drives off, and not slowly
 drive(c){const g=this.G,N=g.net,L=this.L,T=g.traffic,M=N.nearest(c.x,c.z,30,e=>L.drv(e)&&N.len[e]>8);if(!M)return;const F=T.frameAt(M.e*2,M.s,[0,0,0,0,0]),u=N.flags[M.e]&1||Math.cos(c.heading)*F[3]+Math.sin(c.heading)*F[4]>=0?0:1,h=M.e*2+u,s=u?N.len[M.e]-M.s:M.s,o={x:c.x,y:c.y,z:c.z,h:c.heading},a=T.spawnAt(h,s,{kind:"traffic",model:c.model,paint:c.paint,v:0});if(!a)return;T.remove(c);a.x=o.x;a.y=o.y;a.z=o.z;a.heading=o.h;a._offLane=true;a._fade=1;a.lights=true;g.audio?.engineStart?.(a);this.floor(a)}
 floor(c){const T=this.G.traffic;this.L.rush(c,this.r(17,25));c.fixedRoute=false;c.life86=null;c.persistent=false;c.skip88=T.clock+25;c.mad88=this.O.time;c.latT=this.r(-.5,.5)}
 // out of the car and away; it stays there with its lights blinking
 leaveCar(c,z){const L=this.L,n=Math.random()<.4?2:1;for(let i=0;i<n;i++){const p=L.out(c,i?-.8:.35,{});p.alpha=1;p.pn88={by:this,t:0,T:9,z,d:20,n:0,r:"run"};this.run(p,z||c);if(i)p.x+=.1}c.v=0;c.occupied=false;c.driverOut=true;c.hazard=true;c.left88=this.O.time;c.life86=null;c.hold86=1;this.G.traffic.retire(c);this.left=(this.left||0)+1}
 // foot down, and it gets away from them
 spin(c){const g=this.G,D=g.carDyn;if(!D?.makeLoose)return;const v=Math.max(10,c.v)*1.15,s=Math.random()<.5?1:-1,k=D.makeLoose(c),f=c.heading;k.vx=Math.cos(f)*v-Math.sin(f)*s*this.r(2.4,4.6);k.vz=Math.sin(f)*v+Math.cos(f)*s*this.r(2.4,4.6);k.w=s*this.r(1,2.3);c.brake=true;c.lost88=this.O.time;c.persistent=true;g.audio?.shot?.("skid",c.x,c.z,.8,(c.y||0)+.4);this.c.push({c,t:0,v})}
 cars(dt,Z){const g=this.G,T=g.traffic,me=g.brothers.me,O=this.O;
  for(const j of this.c){j.t+=dt;const c=j.c;if(c.dead||c.player){j.x=1;continue}const v=Math.hypot(c.ph?.vx||0,c.ph?.vz||0);if(!j.hit&&(v<j.v-5||v<.4&&j.t>.3)){j.hit=1;c.hazard=true;c.alarmT=14;g.combat?.alarms?.add(c)}j.v=v;if(j.t>1.6&&(v<.4||j.t>7)&&!j.out){j.out=j.t;c.persistent=false;if(!c.hidden)this.leaveCar(c,this.near(c,Z,60)[0])}if(j.out)j.x=1}this.c=this.c.filter(j=>!j.x);
  if((this.ct-=dt)>0)return;this.ct=.35;this.crash-=.35;const D=[];let mad=0,left=0;for(const c of T.list){if(c.left88&&!c.dead)left++;if(c.kind!=="traffic"||c.dead||c.player||c.owner||c.parked||c.hidden||c.burning||c.crashed||c.driven||c.hold86||c.life86||c.left88||c.lost88||!c.def||c.def.wheels===2||c.cars88)continue;const d=this.d(c);if(d>95)continue;if(c.mad88){mad++;if(O.time-c.mad88>25){c.mad88=0;this.L.free(c)}}D.push([c,d])}
  for(const[c,d]of D){const[z,zd]=this.near(c,Z,28);
   if((c.v||0)<.6&&!c.mad88&&(c.wait||0)>(z?1.2:5)&&(z&&zd<20||(c.wait||0)>9)&&left<(g.quality==="low"?5:9)&&Math.random()<.16){this.leaveCar(c,z);left++;continue}
   if(!c.mad88&&mad<6&&(z||d<60)&&Math.random()<.1){mad++;this.floor(c);if(Math.random()<.7)g.audio?.play?.("Car_Horn",c.x,(c.y||0)+1,c.z,.45);continue}
   if(this.crash<0&&(c.v||0)>(c.mad88?4.5:5.5)&&d>11&&d<62&&(c.def.mass||1500)<3500&&(d>24||this.L.seen(c.x,c.y,c.z,3))){this.crash=this.r(8,15);this.spin(c)}}
  if((this.hk-=.35)<0&&D.length){this.hk=this.r(.5,2);const[c]=D[Math.random()*D.length|0];g.audio?.play?.("Car_Horn",c.x,(c.y||0)+1,c.z,.4)}}
 update(dt,L,Z){const O=this.O,g=this.G,me=g.brothers.me;if(!this.on){const z=Z.find(z=>!z.dead&&!(z.rise59>O.time)&&this.d(z)<90);if(!z){if(O.open59&&(this.pl=(this.pl??0)-dt)<0){this.pl=.8;this.pull(L,true)}return}this.begin(z)}
  if(!this.L?.man||!PPL58)return;this.L.me=me;this.t+=dt;for(const p of this.P)this.step(p,dt,Z);this.cars(dt,Z);
  if((this.k-=dt)>0)return;this.k=.2;const R=12+this.t*7.5,N=[];
  for(const p of L){if(!this.ok(p))continue;const k=p.pn88;if(k&&k.by===this){if(k.hold)continue;const flee=p.reactPose==="flee"&&p.reactT>0;
     if(k.r==="wild"&&flee&&(k.w-=.2)<0){k.w=this.r(.7,1.9);p.reactHeading+=this.r(-2.4,2.4)}
     if(k.nat==="hero"||k.nat==="car"){const[z,d]=this.near(p,Z,14);if(k.nat==="hero"?z&&d<10:!this.t9||this.t9<this.t){if(k.nat==="car")this.t9=this.t+.4;const b=k.nat==="hero"||this.ride(p,Z);if(b){k.nat="run";const o=p.pn88;this.lose(p,Z,o)}}if(p.pn88.hold)continue}
     if(this.led?.length&&Math.random()<.3){const q=this.led.find(q=>q.pn88?.lead===2&&!q.gone&&this.d(q,p)<13);if(q){k.r="door";k.D=q.pn88.D;k.t=0;k.T=12;k.lead=0;this.hold(p,null,k.D);continue}}
     if(!flee||p.reactT<.7){const[z,d]=this.near(p,Z,45);if(z||this.d(p)<70&&O.time-(p.fear59||0)<40){const t0=p.fear59,m=this.G.brothers.me;this.run(p,z||(this.d(p)>38&&Math.random()<.8?{x:p.x*2-m.x+this.r(-16,16),z:p.z*2-m.z+this.r(-16,16)}:{x:p.x+this.r(-9,9),z:p.z+this.r(-9,9)}));if(!z)p.fear59=t0}}
     if(this.d(p)<48)N.push(p);continue}
   // it goes down the street like a wave, and nobody has to have seen one of them
   if(p.life58&&p.life58!==this&&p.life58.k)continue;const e=Math.hypot(p.x-this.at.x,p.z-this.at.z);let go=e<R&&Math.random()<.4;if(!go&&this.t>2)go=!!this.near(p,Z,26)[0]&&Math.random()<.5;if(go)this.lose(p,Z)}
  if((this.br=(this.br??2)-.2)<0){this.br=.6;let n=0;for(const p of L){const k=p.pn88;if(!k||k.by!==this||k.hold||k.lead||!this.ok(p)||this.t-(k.t0||0)<(k.rt||12)||this.d(p)>75)continue;const[z,d]=this.near(p,Z,30);if(z&&d<13)continue;k.t0=this.t;k.rt=this.r(9,24);k.n88=(k.n88||0)+1;if(Math.random()<.45){k.r="rest";k.z=z;k.d=d;k.t=0;k.T=this.r(3.5,8);this.hold(p,this.pick(["kneel","idle_call","idle_look","afraid","hurt","idle_call"]),z||this.at)}else this.lose(p,Z);if(++n>2)break}}
  if(O.open59&&(this.pl=(this.pl??0)-.2)<0){this.pl=.7;this.pull(L)}
  // straight into each other
  if((this.tr-=.2)<0)for(let i=0;i<N.length&&this.tr<0;i++)for(let j=i+1;j<N.length;j++){const a=N[i],b=N[j];if(Math.abs(a.x-b.x)<.62&&Math.abs(a.z-b.z)<.62&&(a.pn88.r==="wild"||b.pn88.r==="wild"||Math.random()<.2)&&(a.speedNow||0)>2){const p=Math.random()<.5?a:b,q=p===a?b:a;this.tr=this.r(1.2,3.4);g.peds.hurt(p,Math.atan2(p.z-q.z,p.x-q.x),"down",1,{by:"dead",how:"tripped"});q.hit58={clip:"react_hit"};if(this.d(p)<16)g.barks?.say(p,"bump",{force:true});break}}
  // what you hear: screams all round, and the ones near you in words
  if((this.scr-=.2)<0){const S=L.filter(p=>p.pn88?.by===this&&!p.dead&&!p.gone&&!/loot|scrap|hero|film/.test(p.pn88.r)&&this.d(p)<58);this.scr=S.length?this.r(.5,2.4)*Math.max(.5,1.6-S.length*.05):1;if(S.length){this.yell(this.pick(S))}}
  if((this.cry-=.2)<0){this.cry=this.r(1.5,3.4);const S=L.filter(p=>p.pn88?.by===this&&!p.dead&&!p.gone&&this.d(p)<24);if(S.length){const p=this.pick(S);this.say(p)}}
  const n=this.safe+this.away;if(n>=this.sf+10&&O.open59){this.sf=n;O.popFeed(n+" PEOPLE HAVE GOT AWAY")}}
 say(p){const r=p.pn88.r,c={film:"pn_film",preach:"pn_preach",mad:"pn_mad",door:"pn_wits",car:"pn_wits",hero:"pn_hero",loot:"pn_loot"}[r];if(!c||!this.G.barks?.say(p,c,{force:true}))this.G.barks?.say(p,p.pn88.z&&p.pn88.d<16&&Math.random()<.6?"zed":Math.random()<.65?"pn_run":"flee",{force:true})}
 yell(p){const d=this.d(p),v=p.vo58;if(d<44)this.G.barks?.say(p,"pn_scream",{force:true,gain:Math.min(2.2,.75+d*.045)});p.vo58=v}
}
function panic88At(O,L,Z,dt){let q=O.pn88;if(!q||q.O!==O||O.time<q.last-.01){q?.clear();q=O.pn88=new Panic88(O)}q.last=O.time;try{q.update(dt,L,Z)}catch(e){if(!O.epn88){O.epn88=1;console.error("panic",e)}}}
