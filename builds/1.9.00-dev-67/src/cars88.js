// ---- your own cars, one call away: somebody drives any car you own to where you are, or takes it home for you. ----
// The car itself never leaves the save: while it is on the road a driver sits in its twin, and the two change places at the kerb.
class Cars88{
 constructor(G8){this.G=G8;this.J=[];this.sel=null;try{this.sel=localStorage.getItem("rtc.home88")}catch{}this.fam}
 get me(){return this.G.brothers.me}
 get L(){return this.G.life86}
 say(t,s=3){this.G.hud?.toast?.(t,s)}
 name(c){return c.listing?.name||(c.skin==="police_bike"?"Police motorbike":d8(c.model))}
 mine(){const s=this.me;return this.G.traffic.list.filter(c=>!c.dead&&!c.stolen&&!c.noSave&&!c.net63&&!c.forSale&&!c.orderId&&!c.garaged&&!c.patrol34&&c.def&&!c.def.air&&(c.owner===s.short||c.free&&(c.bought||c.parkedBy===s.short)))}
 d(a,b=this.me){return Math.hypot(a.x-b.x,a.z-b.z)}
 seen(c,r=3){return this.L.seen(c.x,c.y,c.z,r)}
 drv(e){return this.L.drv(e)}
 small(c){return c.def.wheels===2||/^(f1b?|kart|bmx|bicycle|ebike|escooter|backhoe)$/.test(c.model)}
 where(c){const g=this.G,E=g.estate;if(E?.L&&E.inGarage?.(c.x-Ms,c.z-Ts)&&Math.abs(c.y-(E.Y0+E.L.garage.floor))<2)return"Sonning House, in the garage";if(E?.L&&E.owned&&c.x-Ms>-4&&c.x-Ms<164&&Math.abs(c.z-Ts)<60)return"Outside Sonning House";for(const h of g.buyableHomes?.homes||[])if(g.buyableHomes.isOwned(h.id)&&Math.hypot(c.x-h.doorX,c.z-h.doorZ)<22)return h.garage&&Math.hypot(c.x-h.garage.x,c.z-h.garage.z)<2.6?h.name+", in the garage":"Outside "+h.name;const f=this.fam;if(f&&Math.hypot(c.x-f.x,c.z-f.z)<14)return"Outside the family house";const r=g.roadName?.(c.x,c.z),a=g.districtName?.(c.x,c.z);return[r,a].filter(Boolean).join(", ")||"On the street"}
 atHome(c){return/garage$|^Outside /.test(this.where(c))}
 // where the family has always parked
 get fam(){return this._f||=((c)=>c?{x:c.home.x,y:c.home.y,z:c.home.z,heading:c.home.heading}:{x:-2857,z:-2227,heading:0})(this.G.traffic.list.find(c=>c.id==="cal-car"&&c.home))}
 // a race, a match, the outbreak: no deliveries
 busy(){const g=this.G;return!!(g.racing?.race&&g.racing.race.state!=="finished"||g.royale?.active||g.outbreak?.active||g.duty34||g.fight28||g.heist?.active||g.traffic.hold)}
 // --- the places a car can go home to ---
 homes(){const g=this.G,H=[],B=g.buyableHomes,cal=this.fam;if(g.estate?.owned&&g.estate.L)H.push({id:"sonning",name:"Sonning House",x:fi.gateX,z:fi.gateZ});for(const h of B?.homes||[])if(B.isOwned(h.id))H.push({id:h.id,name:h.name,x:h.doorX,z:h.doorZ,h});H.push({id:"family",name:"The family house",x:cal.x,z:cal.z,cal});return H}
 home(){const H=this.homes();return H.find(h=>h.id===this.sel)||H[0]}
 // nothing standing in the way
 free(p,car){const c=Math.cos(p.heading),s=Math.sin(p.heading),L=car.def.L,W=car.def.W||1.9;return!this.G.traffic.list.some(o=>{if(o===car||o.dead||o.hidden||!o.def||Math.abs((o.y??p.y)-p.y)>3)return false;const dx=o.x-p.x,dz=o.z-p.z;if(dx*dx+dz*dz>200)return false;const a=Math.abs(dx*c+dz*s),b=Math.abs(dz*c-dx*s),k=Math.abs(Math.cos((o.heading||0)-p.heading)),l=o.def.L*k+(o.def.W||1.9)*(1-k),w=(o.def.W||1.9)*k+o.def.L*(1-k);return a<(L+l)/2+.35&&b<(W+w)/2+.3})}
 kerbPose(h,s,def){const N=this.G.net,F=this.G.traffic.frameAt(h,s,[0,0,0,0,0]),o=Math.max(.6,N.width[h>>1]/2-(def.W||1.9)/2-.16);return{x:F[0]+F[4]*o,y:F[1]+.045,z:F[2]-F[3]*o,heading:Math.atan2(F[4],F[3]),h,s}}
 // a piece of road long and wide enough that a car left there is in nobody's way
 road(x,z,R){const N=this.G.net;let b=null;for(const[r,l,w]of[[Math.min(R,60),46,6.4],[R,34,5.6],[R,17,0]]){b=N.nearest(x,z,r,e=>this.drv(e)&&N.len[e]>l&&N.width[e]>=w);if(b)return b}return null}
 kerbs(x,z,car,R=90){const N=this.G.net,M=this.road(x,z,R);if(!M)return null;const L=N.len[M.e],one=N.flags[M.e]&1;for(const k of[0,7,-7,14,-14,21,-21,28,-28,38,-38])for(const d of one?[0]:[0,1]){const s=(d?L-M.s:M.s)+k;if(s<Math.min(14,L*.4)||s>L-Math.min(18,L*.45))continue;const p=this.kerbPose(M.e*2+d,s,car.def);if(this.free(p,car))return p}return null}
 spot(H,car){const g=this.G,out=[],L=car.def.L;
  if(H.id==="sonning"){const E=g.estate,y=E.Y0+E.L.garage.floor;for(const[x,z,h]of E.bays()){const c=Math.max(0,L/2-2.45);out.push({x:x+Ms+Math.cos(h)*c,y,z:z+Ts+Math.sin(h)*c,heading:h,g:1})}for(let x=132;x>52;x-=7.5){const X=x+Ms,Z=Ts+(E.L.drive.w/2-.95);out.push({x:X,z:Z,y:g.tiles.ground(X,Z)??E.Y0,heading:0})}}
  else if(H.h?.garage){const q=H.h.garage,c=Math.cos(q.face),s=Math.sin(q.face),w=q.double?[1.35,-1.35]:[0],gy=(x,z)=>g.tiles.ground(x,z)??H.h.baseY??0;if(L<5.2)for(const o of w)out.push({x:q.x-s*o,z:q.z+c*o,heading:q.face,g:1});for(const o of w){const a=L/2+.8;out.push({x:q.doorX+c*a-s*o,z:q.doorZ+s*a+c*o,heading:q.face})}for(const p of out)p.y=gy(p.x,p.z)}
  else if(H.cal){const own=car.home;if(own&&Math.hypot(own.x-H.x,own.z-H.z)<60)out.push({...own});out.push({...H.cal});for(const p of out)p.y=g.tiles.ground(p.x,p.z,p.y)??p.y??0}
  return out.find(p=>this.free(p,car))||this.kerbs(H.x,H.z,car,140)}
 put(car,p){const g=this.G;Object.assign(car,{x:p.x,y:p.y,z:p.z,heading:p.heading,sp:0,v:0,parked:true,player:false,hidden:false,brake:false,lights:false,camInside:false,crashed:false,hazard:false,pitch:0,roll:0});if(car.ph){car.ph.vx=car.ph.vz=car.ph.w=0}car._air=null;g.carDyn?.loose?.delete(car);if(car.engineDead){car.engineDead=false;car.engineK=null;car.eng=Math.min(car.eng||0,.5)}car.flat=null;g.save?.markVehicle?.(car)}
 pay(n){const m=this.me;if(Ga(m,n))return n;if((m.bank||0)>=n){m.bank=Math.round((m.bank-n)*100)/100;return n}return 0}
 job(c){return this.J.find(j=>j.car===c&&!j.done)}
 // why not, in words
 no(c){const g=this.G,m=this.me;if(this.job(c))return"Somebody is already on it";if(c.burnt||c.burning)return"There is nothing left of it to drive";if(c.player||m.vehicle===c.id)return"You are sitting in it";if(g.wanted?.level>0)return"Nobody comes out with the police about. Lose them first";if(this.busy())return"Not in the middle of this";if(this.J.filter(j=>!j.done).length>1)return"Both drivers are out. Give them a minute";return null}
 // --- bring it to me ---
 aim(c,def){const g=this.G,N=g.net,m=this.me,v=m.vehicle?g.traffic.byId.get(m.vehicle):null,sp=v?Math.abs(v.sp||0):0,ax=m.x+(v?Math.cos(v.heading)*sp*3:0),az=m.z+(v?Math.sin(v.heading)*sp*3:0),M=this.road(ax,az,170);if(!M)return null;const L=N.len[M.e],T=[];for(const d of N.flags[M.e]&1?[0]:[0,1])for(const k of[0,8,-8,16,-16,24,-24]){const s=(d?L-M.s:M.s)+k;if(s<Math.min(14,L*.4)||s>L-Math.min(18,L*.42))continue;const p=this.kerbPose(M.e*2+d,s,def);if(this.free(p,c))T.push([Math.hypot(p.x-ax,p.z-az)+Math.abs(k)*.1,p])}return T.sort((a,b)=>a[0]-b[0]).slice(0,3).map(t=>t[1])}
 way(h,q){const N=this.G.net;if(h===q.h)return null;const r=N.route(N.endNode(h),N.startNode(q.h),{limit:9e3});if(!r||r.length&&(r[0]^1)===h||(q.h^1)===(r.length?r[r.length-1]:h))return null;const R=[h,...r,q.h];let L=0,c=0;for(const e of R){L+=N.len[e>>1];c+=(N.stopAt.get(e)?.length?70:0)+9}return{route:R,L,c:L+c}}
 bring(c){const no=this.no(c);if(no)return this.say(no);const g=this.G,N=g.net,m=this.me;if(m.inside)return this.say("Step outside first, so the driver can find you");if(this.d(c)<42&&Math.abs(c.y-m.y)<4&&!c.hidden){g.hud?.nav?.set?.({x:c.x,z:c.z,name:this.name(c)});return this.say("It is right here, "+Math.round(this.d(c))+" metres away")}
  const Q=this.aim(c,c.def);if(!Q?.length)return this.say("No road near you for the driver. Get closer to one");const van=this.small(c),model=van?"van":c.model;let best=null;
  const from=(x,z,R)=>{const A=N.nearest(x,z,R,e=>this.drv(e)&&N.len[e]>14);if(!A)return;const y=g.tiles.ground(A.x,A.z);if(this.d(A)<68||this.L.seen(A.x,y??m.y,A.z,6))return;for(const k of N.flags[A.e]&1?[0]:[0,1])for(const q of Q){const h=A.e*2+k,w=this.way(h,q);if(w&&w.L<720&&(!best||w.c<best.c))best={...w,q,s:Math.max(2,Math.min(N.len[A.e]-4,k?N.len[A.e]-A.s:A.s))}}};
  if(this.d(c)<520)from(c.x,c.z,60);for(let i=0;i<22&&!(best&&best.c<230);i++){const a=Math.random()*6.283,R=80+Math.random()*(50+i*6);from(m.x+Math.cos(a)*R,m.z+Math.sin(a)*R,60)}
  if(!best)return this.say("The driver can't find a way to you from here. Try another street");
  const fee=this.pay(20),j={k:"bring",car:c,q:best.q,t:0,ph:0,van,fee};this.J.push(j);j.a=this.twin(c,model,best);if(!this.seen(c,3))c.hidden=true;
  this.say((van?"A van is bringing your ":"Somebody is on the way with your ")+this.name(c)+(fee?" · £"+fee:""),4);g.haptics?.tick?.();return j}
 twin(c,model,w){const own=model===c.model,a=this.L.car(w.route[0],w.s,{kind:"traffic",model,paint:own?c.paint:15921906,route:w.route,ri:0,v:9});if(own){a.custom=c.custom;a.skin=c.skin;a.tune=c.tune;a.dmg=c.dmg?.slice?.()??c.dmg}Object.assign(a,{cars88:true,fixedRoute:true,v0f:1.12,T:.9,s0:1.8,amax:2.6,bc:3,react:0,wanderA:0,id88:c.id});return a}
 s_bring(j,dt){const g=this.G,N=g.net,m=this.me,c=j.car,a=j.a,q=j.q;
  if(c.player||c.dead)return this.end(j);if(!c.hidden&&j.ph<2&&!this.seen(c,3))c.hidden=true;
  if(j.ph===0){if(!a||a.dead||a.player||a.crashed||a.burning||a.driven||j.t>150||j.lost)return this.late(j);
   // you moved on: he follows
   if((j.rt=(j.rt||0)-dt)<0){j.rt=4;if(Math.hypot(q.x-m.x,q.z-m.z)>95&&(j.re=(j.re||0)+1)<25){const Q=this.aim(c,c.def)||[];let b=null;for(const p of Q){const w=this.way(a.h,p);if(w&&w.L<2500&&(!b||w.L<b.L))b={...w,p}}if(b&&a.s<N.len[a.h>>1]-10){a.route=b.route;a.ri=0;j.q=b.p;j.t=Math.min(j.t,60)}}
    const k=j.lx==null?9:Math.hypot(a.x-j.lx,a.z-j.lz);j.lx=a.x;j.lz=a.z;j.still=k<.6?(j.still||0)+4:0;if(j.still>28&&!this.seen(a,3)){j.lost=true;return this.late(j)}}
   if(a.wait>6)a.skip88=g.traffic.clock+7;const mine=!m.vehicle&&!m.inside&&a.v<8&&Math.hypot(a.x+Math.cos(a.heading)*3-m.x,a.z+Math.sin(a.heading)*3-m.z)<7.5,left=mine||j.near?0:a.h===q.h?q.s-a.s:1e9;if(mine)j.near=true;
   if(left<34){a.v0f=.62;const w=N.width[a.h>>1]/2-g.traffic.laneOffset(a.h,0)-(a.def.W||1.9)/2-.16;if(left<22)a.latT=Math.max(0,w)}
   if(left<a.v*a.v/12+.6||left<1){a.hold86=1;a.hazard=true}
   if(a.hold86&&a.v<.25){j.ph=1;j.w=0}return}
  if(j.ph===1){if((j.w+=dt)<.5)return;
   // the twin stops, the real one takes its place
   if(j.van){const s=Math.sin(a.heading),k=Math.cos(a.heading),b=a.def.L/2+c.def.L/2+1.2,p={x:a.x-k*b,z:a.z-s*b,y:0,heading:a.heading};p.y=g.tiles.ground(p.x,p.z)??a.y;this.put(c,p);j.go=a}
   else{const p={x:a.x,y:a.y,z:a.z,heading:a.heading};g.traffic.remove(a);j.a=null;this.put(c,p);c.steer=0}
   j.p=this.L.out(j.van?a:c,.35,{});j.p.life58=j;j.p.alpha=1;this.L.play("Car_Door_Close",c,.5);j.ph=2;j.w=0;const D=this.d(c);this.say(D>30?"Your "+this.name(c)+" is here, "+Math.round(D)+" metres away":"Your "+this.name(c)+" is here",3.5);if(D>30)g.hud?.nav?.set?.({x:c.x,z:c.z,name:this.name(c)});g.save?.now?.();return}
  // the keys, a word, and off he goes
  const p=j.p;j.w+=dt;if(!p||p.dead||p.gone||p.react||p.impact)return this.end(j);
  if(j.ph===2){const n=!m.vehicle&&!m.inside&&this.d(p)<26&&Math.abs(p.y-m.y)<3;if(!n||j.w>16){j.ph=4;return}if(this.L.walk(p,m.x,m.z,1.7,dt,1.35)){this.L.stand(p,m);p.idle58="talk_a";this.say(["Here you go, keys are in it.","All yours. Runs sweet, that.","There you are. Filthy traffic.","Not a scratch on it, promise."][Math.random()*4|0],3);j.ph=3;j.w=0}return}
  if(j.ph===3){this.L.face(p,m);if(j.w>2.6)j.ph=4;return}
  if(j.ph===4){p.idle58=null;p.life58=null;if(j.van&&j.go&&!j.go.dead&&!j.go.player){this.G.peds.boardCar(p,j.go);j.ph=5;j.w=0;return}this.L.leave(p,"walk_quick",25);return this.end(j)}
  if(j.ph===5&&(p.gone||j.w>16)){p.gone=true;const v=j.go;v.hold86=0;v.hazard=false;this.L.free(v);return this.end(j)}}
 // held up somewhere: it turns up round the corner instead
 late(j){const g=this.G,c=j.car,a=j.a;if(a&&!a.dead&&!a.player){if(this.seen(a,3)&&!(a.burning||j.t>230))return;g.traffic.remove(a)}j.a=null;let p=null;for(const R of[0,28,55,85]){const b=Math.random()*6.283,k=this.kerbs(this.me.x+Math.cos(b)*R,this.me.z+Math.sin(b)*R,c);if(k&&(!p||!this.L.seen(k.x,k.y,k.z,3)))p=k;if(p&&!this.L.seen(p.x,p.y,p.z,3))break}if(p&&this.L.seen(p.x,p.y,p.z,3)&&j.t<230)return;if(p){this.put(c,p);g.hud?.nav?.set?.({x:p.x,z:p.z,name:this.name(c)});this.say("Your "+this.name(c)+" is parked "+Math.round(this.d(c))+" metres away",4);g.save?.now?.()}else{c.hidden=false;this.say("The driver had to turn back. Your "+this.name(c)+" is where you left it",4)}this.end(j)}
 // --- take it home ---
 send(c){const no=this.no(c);if(no)return this.say(no);const g=this.G,H=this.home(),p=this.spot(H,c);if(!p)return this.say("No room for it at "+H.name);if(Math.hypot(p.x-c.x,p.z-c.z)<9)return this.say("It is already there");const fee=this.pay(15),j={k:"home",car:c,H,sp:p,t:0,ph:0,fee},D=this.d(c);this.J.push(j);g.haptics?.tick?.();
  if(D>170||this.small(c)||!this.seen(c,3)&&D>60||Math.abs(c.y-(g.tiles.ground(c.x,c.z)??c.y))>2){if(this.seen(c,3)&&D<120){j.ph=3}else this.take(j);this.say(j.ph===3?"It will be gone as soon as you turn round":this.name(c)+": on its way to "+H.name+(fee?" · £"+fee:""),4);return j}
  // near enough to watch: somebody walks up, gets in and drives away
  const N=g.net;let s=null;for(let i=0;i<20&&!s;i++){const a=Math.random()*6.283,R=13+Math.random()*24,n=N.nearest(c.x+Math.cos(a)*R,c.z+Math.sin(a)*R,20,e=>N.walkable(e));if(!n)continue;const y=g.tiles.ground(n.x,n.z);if(y==null||Math.abs(y-c.y)>4||Math.hypot(n.x-c.x,n.z-c.z)<7||!g.peds.bodyOK(n.x,n.z)||i<14&&this.L.seen(n.x,y,n.z,1.5))continue;s=n}
  if(!s){this.take(j);this.say(this.name(c)+": on its way to "+H.name,4);return j}
  j.p=this.L.man(s.x,s.z,0,{});j.p.life58=j;this.say("Somebody is coming for your "+this.name(c)+(fee?" · £"+fee:""),4);return j}
 // the real one is home at once (and saved there), the twin drives out of sight
 take(j,watch){const g=this.G,N=g.net,c=j.car,o={x:c.x,y:c.y,z:c.z,heading:c.heading};let a=null;
  if(watch){const M=N.nearest(c.x,c.z,30,e=>this.drv(e)&&N.len[e]>8);if(M){const F=g.traffic.frameAt(M.e*2,M.s,[0,0,0,0,0]),d=N.flags[M.e]&1||Math.cos(c.heading)*F[3]+Math.sin(c.heading)*F[4]>=0?0:1,h=M.e*2+d,s=d?N.len[M.e]-M.s:M.s,E=N.nearest(j.H.x,j.H.z,300,e=>this.drv(e)),r=E&&N.route(N.endNode(h),N.eb[E.e],{limit:2e4}),ok=r&&r.length&&(r[0]^1)!==h;a=this.twin(c,c.model,{route:ok?[h,...r]:[h],s});a.fixedRoute=!!ok;a.v=0;a.v0f=1;a.T=1.3;a.dest=null;a.x=o.x;a.y=o.y;a.z=o.z;a.heading=o.heading;a._offLane=true;a.lights=c.lights;this.L.play("Car_Door_Close",o,.5);g.audio?.engineStart?.(a)}}
  if(watch&&!a&&this.seen(c,3)){j.ph=3;return}const p=j.sp;this.put(c,p);c.home={x:p.x,y:p.y,z:p.z,heading:p.heading};if(a||Math.hypot(p.x-this.me.x,p.z-this.me.z)<130){c.hidden=true}j.a=a;j.ph=2;j.w=0;g.save?.now?.()}
 s_home(j,dt){const g=this.G,c=j.car,p=j.p;
  if(j.ph===3){if(c.player)return this.end(j);if(!this.seen(c,3)||j.t>45)this.take(j);return}
  if(j.ph===0){if(c.player||c.dead)return this.end(j);if(!p||p.dead||p.gone||p.react||p.impact)return this.end(j,"He has changed his mind. Try again");const k=this.L.kerb(c,.35,.5);if(c.def.wheels===2||this.L.walk(p,k[0],k[1],1.75,dt,.55)||j.t>38){if(!j.b){j.b=j.t;p.speedNow=0;this.L.play("Car_Door_Open",c,.45);return}if(j.t-j.b>.7){p.gone=true;j.p=null;this.L.play("Car_Door_Close",c,.5);this.take(j,true)}}return}
  // gone from view: finished
  if(j.ph===2){j.w+=dt;const a=j.a,out=!a||a.dead||a.player||this.d(a)>150||this.d(a)>55&&!this.seen(a,4)||j.w>90&&!this.seen(a,4);if(out&&(j.w>6||!a)){if(a&&!a.dead&&!a.player)g.traffic.remove(a);if(c.hidden&&!(this.L.seen(c.x,c.y,c.z,3)&&this.d(c)<90&&j.w<25))c.hidden=false;if(!c.hidden){this.say("Your "+this.name(c)+" is home: "+this.where(c),4);this.end(j)}}}}
 end(j,t){if(j.done)return;j.done=true;const c=j.car;if(c&&!c.dead)c.hidden=false;if(j.a&&!j.a.dead&&!j.a.player&&j.a!==j.go){if(this.seen(j.a,3)){j.a.hold86=0;j.a.hazard=false;this.G.traffic.retire(j.a)}else this.G.traffic.remove(j.a)}if(j.p&&!j.p.gone&&j.p.life58===j)this.L.leave(j.p,"walk_quick",25);if(t)this.say(t)}
 cancel(c){const j=this.job(c);if(j&&(j.k==="bring"?j.ph<1:j.ph===0||j.ph===3))this.end(j,"Cancelled. It stays where it is")}
 update(dt){if(!this.J.length)return;if(!this.L?.man)return;if(this.busy()){for(const j of this.J)this.end(j);this.J=[];return}for(const j of this.J){j.t+=dt;try{this["s_"+j.k](j,dt)}catch(e){console.warn("cars88",e);this.end(j)}}this.J=this.J.filter(j=>!j.done)}
 // --- the app ---
 phone(){const L=this.mine().sort((a,b)=>this.d(a)-this.d(b)),H=this.homes(),h=this.home(),km=d=>d<950?Math.round(d/10)*10+" m":(d/1609.34).toFixed(1)+" miles",esc=Hi;
  const card=c=>{const j=this.job(c),me=this.me.vehicle===c.id,dm=Math.max(0,...(c.dmg||[0])),st=c.burnt?"Burnt out":[c.fuel!=null&&this.G.fuel?.hasTank?.(c)!==false?(Sd(c.model)?"Charge ":"Fuel ")+Math.round(c.fuel*100)+"%":"",dm>.45?"Badly damaged":dm>.12?"Some damage":"",c.engineDead?"Won't start":""].filter(Boolean).join(" · "),D=this.d(j?.a&&!j.a.dead?j.a:c),line=j?j.k==="bring"?j.ph<1?"On the way, "+km(D)+" from you":"Here":"On its way home":me?"You are in it":this.where(c)+" · "+km(D);
   return`<div class="car88 ${j||me?"on":""}"><b>${esc(this.name(c))}</b><span>${esc(line)}</span>${st&&!j?`<span>${esc(st)}</span>`:""}${me||c.burnt?"":`<div class="phSeg">${j?`<button data-act="cars88" data-arg="stop:${esc(c.id)}">Cancel</button>`:`<button data-act="cars88" data-arg="bring:${esc(c.id)}">Bring to me</button>${this.atHome(c)?"":`<button data-act="cars88" data-arg="home:${esc(c.id)}">Send home</button>`}<button data-act="cars88" data-arg="route:${esc(c.id)}">Route</button>`}</div>`}</div>`};
  return`<div class="phApp-head estate"><b>My cars</b><span>${L.length} ${L.length===1?"vehicle":"vehicles"} · £20 to bring one, £15 to send one home</span></div>
   ${H.length>1?`<p class="phNote">Home for your cars</p><div class="phSeg phWrap88">${H.slice(0,12).map(q=>`<button data-act="cars88" data-arg="pick:${q.id}" class="${q.id===h.id?"on":""}">${esc(q.name)}</button>`).join("")}</div>`:`<p class="phNote">Cars go home to ${esc(h.name)}. Buy a house in the Homes app and they can go there.</p>`}
   ${L.length?[["On the move",L.filter(c=>this.job(c))],["Out and about",L.filter(c=>!this.job(c)&&!this.atHome(c))],["At home",L.filter(c=>!this.job(c)&&this.atHome(c))]].filter(g=>g[1].length).map(g=>`<p class="phNote">${g[0]}</p>${g[1].map(card).join("")}`).join(""):'<p class="phNote">You do not own a car yet. Buy one from a dealer, or keep one that is yours.</p>'}`}
 act(arg){const i=String(arg||"").indexOf(":"),k=String(arg).slice(0,i),id=String(arg).slice(i+1),c=this.G.traffic.byId.get(id);if(k==="pick"){this.sel=id;try{localStorage.setItem("rtc.home88",id)}catch{}return}if(!c)return;if(k==="route"){this.G.hud?.nav?.set?.({x:c.x,z:c.z,name:this.name(c)});this.say("Route set: "+this.name(c));this.G.phone?.toggle?.(false);return}if(k==="stop")return this.cancel(c);const j=k==="bring"?this.bring(c):k==="home"?this.send(c):null;if(j)this.G.phone?.toggle?.(false)}
}
function cars88At(dt){try{(P.cars88||=new Cars88(P)).update(dt)}catch(e){console.warn("cars88",e)}}
// a car of yours stays where you left it (it used to go home on its own a minute after you were out of sight); only one that lies on
// its side, or somewhere no road goes, is still brought home
function stays88(g,c){return c.owner===g.brothers?.me?.short&&!c.onSide&&!c.crashed&&!c._air&&Number.isFinite(c.y)&&!!g.net?.nearest?.(c.x,c.z,70,e=>!!(g.net.flags[e]&16))}
