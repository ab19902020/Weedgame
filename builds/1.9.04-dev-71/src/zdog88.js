// ---- whoever is bitten with a dog on the lead: the dog stays by the body, and when the owner gets up again, so does the dog.
// It drops, lies there twitching, and comes back with red eyes, faster than anything on two legs ----
function dogs88(O,own){const L=O.G.wildlife?.sim?.list;if(!L)return[];return L.filter(d=>d.key==="dog"&&!d.dead&&!d.gone&&(own?d.owner===own&&!d.z88:d.z88===O))}
function dogSnd88(O,d,n,v=1,r=1){O.G.horde58?.snd?.play(n,d.x,d.y+.5,d.z,v,r,{ref:5})}
// the owner has turned: now it is the dog's turn
function turnDogs88(O,p){const S=O.G.wildlife?.sim;for(const d of dogs88(O,p)){if(dogs88(O).length>=(O.G.quality==="low"?4:7))return;const[m,c,s]=O.G.wildlife.modelOf(d),k=c.slice();while(k.length<7)k.push(0);k[6]=7;d._m=[m,k,s];S?.dogs.delete(p.id);
  Object.assign(d,{z88:O,owner:null,offLead:true,chase:null,target:null,state:"z88",hp:64,down88:true,roll:0,up88:O.time+2.2+Math.random()*1.6,cd88:1,v88:6.3+Math.random()*1.3,mode:0,speed:0,amp:0,wag:0,drop:0,lift:0,pitch:0,look:0});O.G.wildlife.sim.say(d,"yelp",1);dogSnd88(O,d,"flesh",.9,1.2)}}
// waiting next to its owner, who does not get up
function grief88(S,d,dt){const p=d.owner,O=P.outbreak,x=p.lieX??p.x,z=p.lieZ??p.z,e=Math.hypot(x-d.x,z-d.z);d.offLead=true;d.lift=d.pitch=0;let f=null,m=7;for(const q of O.zs59||[]){if(q.dead)continue;const w=Math.hypot(q.x-d.x,q.z-d.z);if(w<m){m=w;f=q}}
 if((d.g88=(d.g88||1)-dt)<0){d.g88=f?.5+Math.random()*.7:2+Math.random()*3;S.say(d,f?"bark":"yelp",f?1:.45)}
 if(e>1.3){d.mode=0;d.drop=0;d.heading=lf(d.heading,Math.atan2(z-d.z,x-d.x),dt*6);S.dogMove(d,2.6,dt)}else{S.dogMove(d,0,dt);const h=f?Math.atan2(f.z-d.z,f.x-d.x):Math.atan2(z-d.z,x-d.x);d.heading=lf(d.heading,h,dt*5);d.mode=f?0:p.turn59&&p.turn59-O.time<2?0:1;d.wag=f?.6:.1}S.gait(d,dt)}
// can it stand there
function dogOK88(T,d,x,z){if(!T.bodyClear(x,z,.24))return null;const y=T.ground(x,z,d.y+.6);return y==null||Math.abs(y-d.y)>.75||T.waterAt?.(x,z)>y+.35?null:y}
function zdog88(S,d,dt){const O=d.z88,G8=O.G,N=O.time,me=G8.brothers.me,T=G8.tiles,D=Math.hypot(d.x-me.x,d.z-me.z),W=G8.wildlife;d.offLead=true;d.wag=0;
 if(!O.active||P.outbreak!==O){d.gone=true;return}if(D>130||D>62&&!G8.camInfo?.visible?.(d.x,d.y+.5,d.z,1)){d.gone=true;return}
 // run over
 if((d.rc88=(d.rc88||0)-dt)<0){d.rc88=.06;for(const c of G8.traffic.list){const x=d.x-c.x,z=d.z-c.z;if(x*x+z*z>16||c.hidden||Math.abs((c.y||0)-d.y)>1.6)continue;const v=c.player?Math.abs(c.sp??c.v??0):Math.abs(c.v||0);if(v<3.5)continue;const f=Math.cos(c.heading),s=Math.sin(c.heading),a=x*f+z*s,b=z*f-x*s;if(Math.abs(a)>(c.def?.L||4.4)/2+.25||Math.abs(b)>(c.def?.W||1.8)/2+.15)continue;d.car88=c;W.hurt(d,999,new G(d.x,d.y+.3,d.z),f*3+(b>0?-s:s),s*3+(b>0?f:-f),c.player?"car":"traffic");d.vx*=2.2;d.vz*=2.2;d.vy=2.6;d.falling=true;G8.audio?.play?.("thud",d.x,d.y+.4,d.z,.9);return}}
 if(O.over||G8.phone?.open||O.bus27?.panel){d.speed=0;d.amp=0;return}
 // down, twitching, and up
 if(d.down88){d.speed=0;d.amp=0;const t=d.up88-N;if(t>0){d.roll=Math.min(1,(d.roll||0)+dt*3.6);if(d.roll>=1&&Math.sin(N*3.1+d.seed*9)>.2)d.roll=1+Math.sin(N*41+d.seed*50)*.05;if(Math.random()<dt*1.5)W.bleed(d,new G(d.x,d.y+.2,d.z),Math.random()-.5,Math.random()-.5,.4)}else{if(!d.gr88){d.gr88=1;dogSnd88(O,d,"snarl",1.3,1.35);if(D<34&&O.open59&&N>(O.dg88||0)){O.dg88=N+20;O.popFeed("THE DOG HAS TURNED AS WELL")}}d.roll=Math.max(0,d.roll-dt*2.6);if(d.roll<=0){d.down88=false;d.t88=0}}return}
 d.t88+=dt;d.cd88-=dt;d.drop=0;d.look*=1-Math.min(1,dt*6);
 // its dinner
 if(d.eat59>N){const b=d.meal59;if(d.leap88>0||d.lift){d.leap88=0;d.lift=d.pitch=0;d.hit88=0;d.cd88=.8}{const y=T.ground(d.x,d.z,d.y+.4);if(y!=null&&Math.abs(y-d.y)<1.2)d.y+=(y-d.y)*Math.min(1,dt*12)}if(!b||b.gone||b.infected){d.eat59=0}else{const x=b.lieX??b.x,z=b.lieZ??b.z,a=Math.atan2(z-d.z,x-d.x),e=Math.hypot(x-d.x,z-d.z);d.heading=lf(d.heading,a,dt*7);if(e>.85){const k=Math.min(e-.8,dt*2.4);d.x+=Math.cos(a)*k;d.z+=Math.sin(a)*k}d.mode=1;d.speed=0;d.amp=0;if(Math.random()<dt*2){dogSnd88(O,d,"flesh",.5,1.25);G8.gore?.hit?.(b,new G(b.x,b.y+.3,b.z),new G(Math.random()-.5,.6,Math.random()-.5),{zone:"torso",big:false,sever:false,sprayScale:.2})}if(D<5&&!me.inside)d.eat59-=dt*3;return}}
 d.mode=0;
 // who
 let q=d.prey88;if(q&&q!==me&&(q.dead||q.gone||q.infected||q.turn59||q.carried||q.mode==="inCar"))q=d.prey88=null;
 if((d.pt88=(d.pt88||0)-dt)<0&&!(d.leap88>0)){d.pt88=.3+Math.random()*.25;let bs=me.inside||me.hidden58?60:D*(me.vehicle?1.6:.9)+(O.dogs88n>2?3:0),b=me.inside?null:me;for(const p of G8.peds.list){if(p.infected||p.dead||p.gone||p.turn59||p.carried||p.driverOf||p.mode==="inCar"||p.inside!=null)continue;const x=p.x-d.x,z=p.z-d.z;if(x*x+z*z>900||Math.abs(p.y-d.y)>1.6)continue;let s=Math.hypot(x,z)*(p.reactPose==="flee"&&p.reactT>0?.82:1)+(p.dog88&&p.dog88!==d&&!p.dog88.dead?5:0)+(d.bad88===p?14:0);if(p===q)s*=.8;if(s<bs){bs=s;b=p}}d.prey88=q=b;if(b&&b!==me)b.dog88=d}
 if(!q){if(d.leap88>0){d.leap88=0;d.lift=d.pitch=0;d.hit88=0;d.cd88=.8}d.speed=0;d.amp=0;S.gait(d,dt);return}
 const x=q.x-d.x,z=q.z-d.z,e=Math.hypot(x,z)||.01,car=q===me&&!!me.vehicle,R=q===me?.95:.8;
 // the leap
 if(d.leap88>0){d.leap88-=dt;const k=1-Math.max(0,d.leap88)/.42,sp=8.4*dt,nx=d.x+Math.cos(d.heading)*sp,nz=d.z+Math.sin(d.heading)*sp;d.lift=Math.sin(Math.PI*k)*.62;d.pitch=(.5-k)*.9;const y=dogOK88(T,d,nx,nz);if(y!=null&&e>.45){d.x=nx;d.z=nz;d.y+=(y-d.y)*.4}d.speed=7;d.amp=1;
  if(!d.hit88&&e<R+.15&&k>.35){d.hit88=1;const a=d.heading;if(q===me){if(!(O.immune>0)&&!car&&!me.inside){O.damagePlayer(9);dogSnd88(O,d,"flesh",1,1.1)}}else{if(!q.bites59&&Math.random()<.5&&!q.officer&&!(q.fallT>0))G8.peds.hurt(q,a,"down",4,{by:"dead",how:"bitten"});bite59(O,d,q)}}
  if(d.leap88<=0){d.lift=0;d.pitch=0;d.cd88=(d.hit88?1.1:.7)+Math.random()*.7;d.hit88=0;d.back88=q===me?.45+Math.random()*.4:0}S.gait(d,dt);return}
 // runs at it, round what is in the way; after a bite it circles for a moment
 const to=Math.atan2(z,x);let want=to,v=d.v88*(e<4&&d.cd88>.25?.55:1);if(d.back88>0){d.back88-=dt;want=to+Math.PI*.62*(d.side||1);v=4.6}else if(e<R&&d.cd88>0){v=0}if(car&&e<3.1)v=0;
 if(d.dt88>0){d.dt88-=dt;want=d.dh88}
 if(v>0){d.vn88=(d.vn88||0)+(v-(d.vn88||0))*Math.min(1,dt*5);d.heading=lf(d.heading,want,dt*(5+v*.6));const s=d.vn88*dt;let ok=false;for(const a of[0,.55,-.55,1.15,-1.15,1.8,-1.8]){const h=d.heading+a*(d.side||1),nx=d.x+Math.cos(h)*(s+.12),nz=d.z+Math.sin(h)*(s+.12),y=dogOK88(T,d,nx,nz);if(y==null)continue;d.x+=Math.cos(h)*s;d.z+=Math.sin(h)*s;d.y+=(y-d.y)*Math.min(1,dt*14);if(a){d.heading=lf(d.heading,h,dt*9);d.dh88=h;d.dt88=.28;d.jam88=(d.jam88||0)+dt;if(d.jam88>2.6){d.jam88=0;d.bad88=q;d.pt88=0;d.side=-(d.side||1)}}else d.jam88=Math.max(0,(d.jam88||0)-dt*.5);ok=true;break}
  d.speed=ok?d.vn88:0;if(!ok){d.heading+=dt*3;d.jam88=(d.jam88||0)+dt;if(d.jam88>1.5){d.bad88=q;d.pt88=0;d.jam88=0}}else d.phase+=d.speed*dt*Ln/(d._st||.6)}
 else{d.vn88=0;d.speed=0;d.heading=lf(d.heading,to,dt*8);const y=T.ground(d.x,d.z,d.y+.4);if(y!=null)d.y+=(y-d.y)*Math.min(1,dt*10)}
 if(e<3&&e>.5&&d.cd88<=0&&!car&&!(d.back88>0)&&Math.abs(Math.atan2(Math.sin(to-d.heading),Math.cos(to-d.heading)))<.4){d.leap88=.42;d.hit88=0;d.heading=to;dogSnd88(O,d,"snarl",1.1,1.5+Math.random()*.3)}
 S.gait(d,dt);
 if((d.bk88=(d.bk88||.6)-dt)<0&&D<60){d.bk88=.9+Math.random()*2.2;if(Math.random()<.6)S.say(d,"bark",1.1);else dogSnd88(O,d,"snarl",.8,1.4)}}
// put down for good
function dogDead88(O,d,how){d.roll=0;d.down88=false;d.lift=0;const by=how==="police"||how==="traffic";dogSnd88(O,d,"flesh",1,1.1);if(by||!O.active||O.over)return;O.kills++;O.dogk88=(O.dogk88||0)+1;if(O.swarm35)O.bus27.score+=90;O.popFeed("ZOMBIE DOG DOWN \xb7 +90");const q=d.prey88;if(q&&q!==O.G.brothers.me&&!q.dead&&!q.gone&&Math.hypot(q.x-d.x,q.z-d.z)<4.5)saved59(O,{prey59:q,x:d.x,z:d.z},{by:"player"})}
// what shoots or hits the dead on two legs can hit these as well
function dogHit88(O,d,a,dmg,meta){O.G.wildlife.hurt(d,dmg*1.15,new G(d.x,d.y+.35,d.z),Math.cos(a||0),Math.sin(a||0),meta?.by==="police"||meta?.by==="traffic"?"police":"shot")}
// a few of the people out here have a dog with them
function feed88(O,dt){if((O.fd88=(O.fd88??1)-dt)>0)return;O.fd88=5;const G8=O.G,S=G8.wildlife?.sim,me=G8.brothers.me;if(!S?.attachDog)return;let n=dogs88(O).length;for(const d of S.list)if(d.key==="dog"&&d.owner&&!d.z88&&!d.dead&&!d.gone)n++;if(n>=(G8.quality==="low"?3:5))return;let b=null,m=70;for(const p of G8.peds.list){if(!p.id||p.infected||p.officer||p.dead||p.gone||p.turn59||p.pn88||p.mode!=="walk"||p.fear59||S.dogs.get(p.id))continue;const d=SA(p,me);if(d<14||d>m||d<45&&G8.camInfo?.visible?.(p.x,p.y+1,p.z,1.5))continue;m=d;b=p}if(b)S.attachDog(b,false,Math.random())}
