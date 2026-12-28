// ---- street life: what people get up to near you. Rows, fights, chats, drunks, dancers, snatched bags, kickabouts ----
class Street58{
 constructor(G8){this.G=G8;this.S=[];this.t=3;this.last={};this.seq=0;this.ballM=null}
 r(a,b){return a+Math.random()*(b-a)}pick(a){return a[Math.floor(Math.random()*a.length)]}
 free(p){return p.visible&&!p.gone&&p.mode==="walk"&&!p.life58&&!p.leader&&!p.partner&&!p.officer&&!p.hiVis&&!p.staff&&!p.story&&!p.dead&&!p.react&&!p.impact&&!(p.fallT>0)&&!(p.fall>0)&&!p.fight&&!p.act&&!(p.reactT>0)&&!p.carried&&!p.wound&&!p.boardId&&!p.corner&&!p.cross&&!(p.hurryUntil>p.t)&&PPL58.can(p)}
 say(p,cat,o){return this.G.barks?.say?.(p,cat,o)}
 play(n,p,v=.7){this.G.audio?.play?.(n,p.x,(p.y||0)+1.3,p.z,v)}
 // --- one person under direction: they stand where they are, facing a point, doing a clip ---
 hold(p,s,clip,f){p.life58=s;p.mode="scene";p.sceneT=1e6;p.scenePose="idle";p.idle58=clip;p.goal=null;p.corner=null;p.nextH=null;if(f){p.sceneX=f.x;p.sceneZ=f.z}else{p.sceneX=p.x;p.sceneZ=p.z}}
 once(p,clip,rate=1,still=true){p.act58={clip,rate,still}}
 let(p,walk,T=20){if(p.life58==null)return;p.life58=null;p.idle58=null;p.act58=null;p.fight58=false;p.angry58=false;p.look58=0;if(p.speed58!=null){p.speed=p.speed58;p.speed58=null}if(p.mode==="scene"){this.G.peds.reattach(p)}if(walk){p.walk58=walk;p.walkT58=(p.t||0)+T;(this.walks||=new Set).add(p)}}
 // walks (or runs) one of them to a spot; true once there
 go(p,x,z8,v,dt,stop=.12){const dx=x-p.x,dz=z8-p.z,d=Math.hypot(dx,dz);if(d<stop){p.speedNow=0;return true}const st=Math.min(d,v*dt),nx=p.x+dx/d*st,nz=p.z+dz/d*st,Q8=this.G.peds;if(!Q8.bodyOK(nx,nz)||Q8.isRoad(nx,nz)&&!Q8.isRoad(p.x,p.z)){p.stuck58=(p.stuck58||0)+dt;if(p.stuck58>.8){p.stuck58=0;return true}return false}p.x=nx;p.z=nz;Q8.ground(p);const h=Math.atan2(dz,dx);let e=h-p.heading;e=Math.atan2(Math.sin(e),Math.cos(e));p.heading+=e*Math.min(1,dt*9);p.speedNow=p.gaitSpeed=v;p.pose="walk";p.sceneX=p.x;p.sceneZ=p.z;return false}
 face(p,x,z8){p.sceneX=x;p.sceneZ=z8}
 ok(s){for(const p of s.p)if(p.life58!==s||p.dead||p.react||p.impact||p.fallT>0||p.reactT>0||p.mode!=="scene"&&!s.loose?.has(p)||p.gone||!p.visible&&s.t>4)return false;return true}
 end(s){s.done=true;for(const p of s.p.concat(s.w||[]))if(p.life58===s)this.let(p,p.after58,p.afterT58||25),p.after58=null}
 start(k,p,T,o={}){const s={k,p,t:0,T,...o};this.S.push(s);this.last[k]=this.now;for(const q of p)this.hold(q,s,null);return s}
 near(p,n,r,f){return this.free8.filter(q=>q!==p&&!q.life58&&Math.hypot(q.x-p.x,q.z-p.z)<r&&(!f||f(q))).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,n)}
 room(x,z8,r=1.2){const Q8=this.G.peds;for(const[a,b]of[[r,0],[-r,0],[0,r],[0,-r]])if(!Q8.bodyOK(x+a,z8+b)||Q8.isRoad(x+a,z8+b))return false;return true}
 update(dt){const G8=this.G,me=G8.brothers?.me;if((this.tidy=(this.tidy||0)-dt)<0){this.tidy=1.3;for(const p of G8.peds?.list||[])if(p.life58==null&&(p.idle58||p.fight58||p.act58)&&p.mode!=="park"&&p.mode!=="scene"){p.idle58=p.act58=null;p.fight58=false}}if(!me||!PPL58||!G8.peds?.list)return;this.now=G8.time||0;
  if(this.walks)for(const p of this.walks)if(!((p.walkT58||0)>(p.t||0))||p.gone){p.walk58=null;this.walks.delete(p)}
  for(const s of this.S){s.t+=dt;if(!this.ok(s)||s.t>s.T||G8.outbreak?.active){this.end(s);continue}try{this["s_"+s.k](s,dt)}catch(e){console.warn("street58",s.k,e);this.end(s)}
   if(s.w)for(const w of s.w){if(w.life58!==s||w.mode!=="scene"){if(w.life58===s){w.life58=null;w.idle58=null}continue}if(w.to58&&this.go(w,w.to58[0],w.to58[1],1.5,dt,.25)){w.to58=null;w.stuck58=0;const c=s.c||s.p[0];this.face(w,c.x,c.z)}}}
  this.S=this.S.filter(s=>!s.done);
  if((this.t-=dt)<=0){this.t=1.1;this.direct(me)}}
 direct(me){const G8=this.G,Q8=G8.peds;if(G8.wanted?.level>1||me.inside)return;const L=this.free8=Q8.list.filter(p=>{const d=Math.hypot(p.x-me.x,p.z-me.z);return d>7&&d<65&&Math.abs((p.y||0)-me.y)<9&&this.free(p)});if(!L.length)return;
  const busy=iG(me.x,me.z),h=G8.world.hours(),night=h>20.5||h<4,rain=G8.world.cur?.rain>.35,n=Q8.list.filter(p=>Math.hypot(p.x-me.x,p.z-me.z)<65).length,max=Math.min(9,1+n/7);if(this.S.length>=max)return;
  const since=k=>this.now-(this.last[k]??-1e3),W=[],add=(k,w,gap)=>{since(k)>gap&&W.push([k,w])};
  add("chat",5,4);add("row",1.7,28);add("brawl",night?1.1:.35,night?70:130);add("snatch",.35,150);
  if(!rain){add("look",busy>.2?3:1,6);add("phone",2,8);if(busy>.3&&!night)add("dance",1.4,75);if(busy>.2||night)add("greet",1.6,14)}
  if(night&&busy>.15){add("drunk",6,9);add("fall",1.3,35)}if(!night&&busy>.15)add("sweep",.9,60);if(!night)add("tie",.6,30);
  let q=W.reduce((a,w)=>a+w[1],0)*Math.random(),k=null;for(const w of W)if((q-=w[1])<=0){k=w[0];break}if(!k)return;const p=this.pick(L);this["n_"+k]?.(p,L,night)}
 // --- chats: two or three stop, say hello, talk with their hands ---
 n_greet(p,L){const q=this.near(p,1,12)[0];if(q&&this.room(p.x,p.z,.6))this.start("chat",[p,q],this.r(14,30),{hi:true})}
 n_chat(p,L){const q=this.near(p,Math.random()<.3?2:1,10);if(q.length&&this.room(p.x,p.z,.6))this.start("chat",[p,...q],this.r(12,34))}
 s_chat(s,dt){const[a,b,c]=s.p;if(!s.at){const A=this.meet(a,b,s.hi?1.05:1.15,dt);if(!A)return s.t>9&&this.end(s);s.at=s.t;s.g=s.hi?1.9:0;if(s.hi){this.once(a,"greet_a");this.once(b,"greet_b")}this.say(a,s.hi?"greet":"chat");s.say=3}
  const t=s.t-s.at;if(c&&!s.cAt){const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,dx=-(b.z-a.z),dz=b.x-a.x,l=Math.hypot(dx,dz)||1;if(this.go(c,mx+dx/l*1.05,mz+dz/l*1.05,1.2,dt,.2)){s.cAt=1;this.face(c,mx,mz);c.idle58="talk_b"}}
  if(t>s.g&&!s.talk){s.talk=1;a.act58=b.act58=null;a.idle58="talk_a";b.idle58="talk_b"}if((s.say-=dt)<0){s.say=this.r(4,8);this.say(this.pick(s.p),"chat");if(Math.random()<.3)this.once(this.pick(s.p),"agree")}
  for(const q of s.p)if(q.act58&&q.act58.clip==="agree"&&(q.actT58=(q.actT58||0)+dt)>3.6){q.act58=null;q.actT58=0}
  if(s.t>s.T-.1&&Math.random()<.5)this.once(a,"wave2")}
 // two people end up face to face, d apart
 meet(a,b,d,dt,v=1.35){const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;if(l>d+.12){this.go(b,a.x+dx/l*d,a.z+dz/l*d,v,dt,.08);this.face(a,b.x,b.z);return false}if(l<d-.18){const nx=b.x+dx/l*.02,nz=b.z+dz/l*.02;if(this.G.peds.bodyOK(nx,nz)){b.x=nx;b.z=nz}}b.speedNow=0;this.face(a,b.x,b.z);this.face(b,a.x,a.z);return true}
 // --- a row in the street; some come to blows ---
 n_row(p,L,night){const q=this.near(p,1,14)[0];if(q&&this.room(p.x,p.z,1))this.start("row",[p,q],this.r(16,30),{v:Math.random()<.5?"row":"row2"})}
 s_row(s,dt){const[a,b]=s.p;if(!s.at){if(!this.meet(a,b,1.2,dt,1.9))return s.t>9&&this.end(s);s.at=s.t;s.say=.2;s.i=0;a.angry58=b.angry58=true;a.idle58=s.v+"_a";b.idle58=s.v+"_b";this.crowd(s,3,5)}
  if((s.say-=dt)<0){s.say=this.r(2.4,3.8);this.say(s.p[s.i++%2],"row")}
  if(s.t>s.T-.4){const men=!a.look?.female&&!b.look?.female;if(men&&Math.random()<.42){s.k="brawl";s.t=0;s.T=60;s.bt=.8;s.at=1;s.hp=[4+Math.random()*3,4+Math.random()*3];a.idle58=b.idle58=null;a.fight58=b.fight58=true;return}
   a.after58="walk_angry";b.after58=this.pick(["walk_sad","walk_angry",null]);if(Math.random()<.3)this.once(a,"pull_a")}}
 n_brawl(p,L){const M=L.filter(q=>!q.look?.female&&!PPL58.st.get(q)?.old);if(!M.length)return;p=this.pick(M);const q=this.near(p,1,16,q=>!q.look?.female)[0];if(q&&this.room(p.x,p.z,1.4)){const s=this.start("brawl",[p,q],70,{hp:[4+Math.random()*3,4+Math.random()*3],bt:.8});p.fight58=q.fight58=true;this.say(p,"angry")}}
 s_brawl(s,dt){const[a,b]=s.p;if(s.out!=null)return this.beaten(s,dt);if(!s.at){if(!this.meet(a,b,1.35,dt,2.6))return s.t>9&&this.end(s);s.at=1;this.crowd(s,5,5.5);this.say(a,"angry")}
  // they circle, close in, trade blows
  s.turn=(s.turn||this.r(-.3,.3));const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,w=dt*.42*Math.sign(s.turn),c=Math.cos(w),n=Math.sin(w);if(!s.mv)for(const p of s.p){const x=p.x-mx,z8=p.z-mz,X=mx+x*c-z8*n,Y=mz+x*n+z8*c;if(this.G.peds.bodyOK(X,Y)&&!this.G.peds.isRoad(X,Y)){p.x=X;p.z=Y}else s.turn*=-1;this.G.peds.ground(p)}
  this.face(a,b.x,b.z);this.face(b,a.x,a.z);
  if(s.hit){s.hit.t-=dt;if(s.hit.t<=0){const{q,i,kick,slip}=s.hit;s.hit=null;if(slip){this.play("swing",q,.4)}else{s.hp[i]-=kick?1.5:1;q.hit58={clip:this.pick(kick?["react_gut","react_hit"]:["react_face","react_hit","hit_react","react_face1"])};this.play(kick?"kick":"punch",q,.7);if(Math.random()<.4)this.say(q,"hit");if(s.cops86&&s.hp[i]<=0&&s.t<s.T-4)s.hp[i]=1.2;if(s.hp[i]<=0){s.out=i;s.ot=0;q.fight58=false;this.once(q,this.pick(["knock_down1","knock_down","falling_down"]));s.p[1-i].fight58=false;s.p[1-i].idle58="idle_hips";this.say(s.p[1-i],"row")}}}return}
  if((s.bt-=dt)<=0){const i=Math.random()<.5?0:1,p=s.p[i],q=s.p[1-i],m=this.pick([["bx_jab",.42],["bx_cross",.52],["bx_lhook",.24],["bx_rupper",.3],["bx_shorthook",.4],["kick_straight",.66,1],["bx_jab",.42]]);p.atk=m[0];p.atkId=(p.atkId||0)+1;p.atkStart=0;const slip=Math.random()<.24;if(slip){q.dodgeId=(q.dodgeId||0)+1;q.dodgeClip="dodge_"+this.pick(["a","b"])}s.hit={q,i:1-i,kick:!!m[2],slip,t:m[1]};s.bt=this.r(1.15,2.1)}}
 beaten(s,dt){const l=s.p[s.out],w=s.p[1-s.out];s.ot+=dt;if(s.ot>2.4&&!s.wGo){s.wGo=1;w.after58="walk_swagger"}if(s.ot>4.6&&!s.up){s.up=1;this.once(l,"stand_up"+(1+Math.floor(Math.random()*3)))}if(s.ot>(s.up?9.5:99)){l.after58=this.pick(["limp","hurt","walk_sad"]);l.afterT58=30;this.end(s)}}
 // people nearby stop to watch, some with their phones out
 crowd(s,n,r){const c=s.c={x:(s.p[0].x+s.p[1].x)/2,z:(s.p[0].z+s.p[1].z)/2},W=s.w=[];const L=this.free8.filter(q=>!q.life58&&this.free(q)&&Math.hypot(q.x-c.x,q.z-c.z)<24).slice(0,n);for(const q of L){const a=Math.atan2(q.z-c.z,q.x-c.x),d=this.r(2.6,r-1),x=c.x+Math.cos(a)*d,z8=c.z+Math.sin(a)*d;if(this.G.peds.isRoad(x,z8)||!this.G.peds.bodyOK(x,z8))continue;this.hold(q,s,this.pick(["idle_text","idle_text","idle_fold","idle_hips","idle_look","idle_call"]),c);q.to58=[x,z8];W.push(q)}W.length&&setTimeout(()=>W[0].life58===s&&this.say(W[0],"watch"),2500)}
 // --- someone's bag is snatched and they give chase ---
 n_snatch(p,L){const q=this.near(p,1,18)[0],T=L.filter(x=>!x.look?.female&&!PPL58.st.get(x)?.old);const th=T.includes(p)?p:null;if(!th||!q)return;const s=this.start("snatch",[th,q],22,{loose:new Set([th,q])})}
 s_snatch(s,dt){const[a,b]=s.p;if(!s.got){if(this.go(a,b.x,b.z,3.6,dt,.75)||Math.hypot(a.x-b.x,a.z-b.z)<.8){s.got=s.t;this.once(b,"hit_react");this.say(b,"thief",{force:true,gain:1.2});for(const p of s.p){p.speed58=p.speed;p.idle58=null}const st=PPL58.st.get(b),sa=PPL58.st.get(a);if(st)st.carry=null;if(sa)sa.carry="handbag";a.speed=4.9;this.G.peds.reattach(a);if(a.mode!=="walk")a.mode="walk"}return}
  const t=s.t-s.got;if(t>1&&!s.run){s.run=1;b.act58=null;b.speed=4.1;this.G.peds.reattach(b);if(b.mode!=="walk")b.mode="walk";b.h=a.h;b.s=Math.max(0,a.s-5);b.sideSign=a.sideSign}
  if(s.run&&t>4&&!s.again){s.again=1;this.say(b,"thief",{force:true})}if(t>11){b.after58="walk_sad";this.end(s)}}
 // --- drink ---
 n_drunk(p,L){const q=this.near(p,Math.random()<.5?2:1,14),a=[p,...q];if(!this.room(p.x,p.z,.7))return;const s=this.start("drunk",a,this.r(18,40));for(const x of a)x.drunk58=true}
 s_drunk(s,dt){const[a,...o]=s.p;let all=true;o.forEach((q,i)=>{if(q.ok58)return;const g=(i-.5)*1.7+1,x=a.x+Math.cos(g)*1.25,z8=a.z+Math.sin(g)*1.25;if(this.go(q,x,z8,1.05,dt,.2)){q.ok58=true;this.face(q,a.x,a.z);q.idle58=this.pick(["idle_drunk","drunk_drink","laugh2","dance2"])}else all=false});
  if(!s.at){s.at=1;a.idle58=this.pick(["drunk_drink","dance","laugh2","idle_drunk"]);if(o[0])this.face(a,o[0].x,o[0].z);s.say=1;s.sw=this.r(6,11)}
  if((s.say-=dt)<0){s.say=this.r(3.5,8);this.say(this.pick(s.p),"drunk")}if((s.sw-=dt)<0){s.sw=this.r(5,10);this.pick(s.p).idle58=this.pick(["idle_drunk","drunk_drink","laugh2","dance","dance2","laugh"])}
  if(s.t>s.T-.2)for(const q of s.p){q.ok58=false;q.after58=this.pick(["walk_drunk","walk_drunk3","walk_drunk2"]);q.afterT58=90}}
 n_fall(p){if(this.room(p.x,p.z,1))this.start("fall",[p],12)}
 s_fall(s,dt){const p=s.p[0];if(!s.at){s.at=1;p.drunk58=true;this.once(p,this.pick(["falling_down","knock_down"]));setTimeout(()=>this.say(p,"drunk"),900)}if(s.t>5&&!s.up){s.up=1;this.once(p,this.pick(["stand_up1","stand_up3"]))}if(s.t>11){p.after58="walk_drunk";p.afterT58=90;this.end(s)}}
 // --- lone things ---
 one(p,clip,a,b,cat){if(this.room(p.x,p.z,.5)){const s=this.start("solo",[p],this.r(a,b),{cat});p.idle58=clip;const h=p.heading+this.pick([-1.2,1.2,-.6,.6]);this.face(p,p.x+Math.cos(h)*3,p.z+Math.sin(h)*3);return s}}
 s_solo(s,dt){if(s.cat&&!s.c1&&s.t>1.2){s.c1=1;this.say(s.p[0],s.cat)}}
 n_look(p){this.one(p,this.pick(["idle_look","idle_text","idle_text","idle_look"]),7,16)}n_phone(p){this.one(p,this.pick(["idle_phone","idle_phone","idle_call"]),10,26,"phone")}n_tie(p){this.one(p,this.pick(["kneel","idle_hips","idle_back"]),4,8)}
 n_sweep(p,L){p=L.find(q=>PPL58.st.get(q)?.sweeper);if(!p||!this.room(p.x,p.z,1))return;const s=this.start("sweep",[p],80);p.idle58="sweep"}
 s_sweep(s,dt){const p=s.p[0];if((s.n=(s.n??9)-dt)<0){if(!s.to){const a=p.heading+this.r(-.7,.7);s.to=[p.x+Math.cos(a)*2.2,p.z+Math.sin(a)*2.2];p.idle58=null}if(this.go(p,...s.to,.8,dt)){s.to=null;s.n=this.r(8,14);p.idle58="sweep";const h=p.heading;this.face(p,p.x+Math.cos(h)*2,p.z+Math.sin(h)*2)}}}
 // --- a street dancer, or a couple dancing, and a ring of people watching ---
 n_dance(p,L){if(!this.room(p.x,p.z,2.2))return;const two=Math.random()<.35,q=two&&this.near(p,1,14,x=>!!x.look?.female!==!!p.look?.female)[0],s=this.start("dance",q?[p,q]:[p],this.r(45,80));}
 s_dance(s,dt){const[a,b]=s.p;if(!s.at){if(b&&!this.meet(a,b,.75,dt))return s.t>9&&this.end(s);s.at=1;if(b){a.idle58="salsa_a";b.idle58="salsa_b"}else a.idle58=this.pick(["dance","dance2"]);s.p[1]||(s.p[1]=a);this.crowd(s,6,5);s.p.length=b?2:1;s.sw=9}if(!b&&(s.sw-=dt)<0){s.sw=this.r(7,12);a.idle58=this.pick(["dance","dance2","dance"])}}
}
// --- a kickabout in the park: two or three on the grass with a ball ---
class Kick58{
 constructor(G8){this.G=G8;this.g=[];this.t=2;const g=new Be(.11,12,9),c=document.createElement("canvas");c.width=128;c.height=64;const x=c.getContext("2d");x.fillStyle="#f2f2ee";x.fillRect(0,0,128,64);x.fillStyle="#1b1c20";for(let i=0;i<12;i++){x.beginPath();x.arc((i%6)*21+(i>5?21:10),i>5?46:18,5.5,0,7);x.fill()}const t=new Ae(c);t.colorSpace=ie;const m=new vt({map:t,roughness:.6});this.m=new we(g,m,4);this.m.count=0;this.m.castShadow=true;this.m.frustumCulled=false;this.m.instanceMatrix.setUsage(ve);G8.scene.add(M0(this.m));this.pn=[];this.cols=[0xb23a3a,0x2f5d8c,0x3f7a4d,0xc9a35a,0x7a4a86].map(h=>new Lt(h));const rc=document.createElement("canvas");rc.width=rc.height=128;const y=rc.getContext("2d");y.fillStyle="#fff";y.fillRect(0,0,128,128);for(let i=0;i<128;i+=32){y.fillStyle="rgba(20,20,30,.28)";y.fillRect(i,0,14,128);y.fillRect(0,i,128,14)}const rt=new Ae(rc);rt.colorSpace=ie;this.rug=new we(new St(1.7,.02,1.5),new vt({map:rt,roughness:.95}),4);this.rug.count=0;this.rug.visible=false;this.rug.receiveShadow=true;this.rug.frustumCulled=false;this.rug.setColorAt(0,this.cols[0]);this.rug.instanceMatrix.setUsage(ve);G8.scene.add(M0(this.rug));this.a=new zt;this.q=new Vt}
update(dt){this.picnic(dt);this.play(dt)}
 picnic(dt){const G8=this.G,me=G8.brothers?.me,Q8=G8.peds,S8=G8.street58;if(!me||!PPL58||!Q8?.list)return;const R=this.rug;
  if((this.pt=(this.pt??3)-dt)<=0){this.pt=5;const h=G8.world.hours();if(this.pn.length<4&&h>9&&h<20.5&&!(G8.world.cur?.rain>.2)&&!(G8.wanted?.level>1)){const C=Q8.list.filter(p=>p.mode==="park"&&!p.life58&&!p.jog58&&!p.park?.jog&&!p.park?.seat&&PPL58.can(p)&&Math.hypot(p.x-me.x,p.z-me.z)<110);for(const p of C){const q=C.filter(q=>q!==p&&Math.hypot(q.x-p.x,q.z-p.z)<40).slice(0,1+Math.floor(Math.random()*3));if(!q.length)continue;const lc=G8.tiles.landcover(p.x,p.z);if(lc!==0&&lc!==7)continue;const g=[p,...q],s={p:g,x:p.x,z:p.z,t:0,T:120+Math.random()*160,a:Math.random()*6.28,c:Math.floor(Math.random()*5)};g.forEach((r,i)=>{r.life58=s;r.mode="scene";r.sceneT=1e6;r.scenePose="idle";r.idle58=null;r.park=null;const a=s.a+i/g.length*6.28+.35;r.to58=[s.x+Math.cos(a)*.82,s.z+Math.sin(a)*.82]});this.pn.push(s);break}}}
  let n=0;for(const s of this.pn){s.t+=dt;if(s.p.some(p=>p.life58!==s||p.mode!=="scene"||p.dead||p.reactT>0||p.gone||p.react)||s.t>s.T){s.done=1;for(const p of s.p)if(p.life58===s)S8.let(p);continue}for(const p of s.p)if(p.to58&&S8.go(p,p.to58[0],p.to58[1],1.3,dt,.15)){p.to58=null;p.stuck58=0;S8.face(p,s.x,s.z);p.idle58="ground"}if((s.say=(s.say??6)-dt)<0){s.say=6+Math.random()*9;S8.say(S8.pick(s.p),"chat")}
   if(n<4){const y=(x,z)=>G8.tiles.ground(x,z)??s.p[0].y,c=y(s.x,s.z),e=.7,nx=(y(s.x-e,s.z)-y(s.x+e,s.z))/(2*e),nz=(y(s.x,s.z-e)-y(s.x,s.z+e))/(2*e);this.a.compose(new G(s.x,c+.03,s.z),this.q.setFromUnitVectors(new G(0,1,0),new G(nx,1,nz).normalize()).multiply(new Vt().setFromAxisAngle(new G(0,1,0),s.a)),new G(1,1,1));R.setMatrixAt(n,this.a);R.setColorAt(n++,this.cols[s.c])}}
  this.pn=this.pn.filter(s=>!s.done);if(R.count!==n||n){R.count=n;R.visible=n>0;R.instanceMatrix.needsUpdate=true;if(R.instanceColor)R.instanceColor.needsUpdate=true}}
 play(dt){const G8=this.G,me=G8.brothers?.me,Q8=G8.peds;if(!me||!PPL58||!Q8?.list)return;
  if((this.t-=dt)<=0){this.t=4;const h=G8.world.hours();if(this.g.length<2&&h>8&&h<20&&!(G8.world.cur?.rain>.3)&&!(G8.wanted?.level>1)){const C=Q8.list.filter(p=>p.mode==="park"&&!p.life58&&!p.jog58&&!p.park?.seat&&PPL58.can(p)&&Math.hypot(p.x-me.x,p.z-me.z)<75);for(const p of C){const q=C.find(q=>q!==p&&Math.hypot(q.x-p.x,q.z-p.z)<45);if(!q)continue;const a=Math.random()*6.28,d=10,X=p.x+Math.cos(a)*d,Z8=p.z+Math.sin(a)*d,ok=k=>{const c=G8.tiles.landcover(p.x+(X-p.x)*k,p.z+(Z8-p.z)*k);return c===0||c===7||c===13};if(![0,.3,.6,1].every(ok))continue;const s={p:[p,q],b:[p.x,p.y+.11,p.z],i:0,t:0,T:70+Math.random()*60,to:[X,Z8],k:0};for(const r of s.p){r.life58=s;r.mode="scene";r.sceneT=1e6;r.scenePose="idle";r.idle58="idle_hips";r.park=null}this.g.push(s);break}}}
  let n=0;for(const s of this.g){s.t+=dt;const S8=G8.street58,[a,b]=s.p;if(s.p.some(p=>p.life58!==s||p.mode!=="scene"||p.dead||p.reactT>0||p.gone)||s.t>s.T){s.done=1;for(const p of s.p)if(p.life58===s)S8.let(p);continue}
   if(!s.set){if(S8.go(b,...s.to,1.8,dt,.3)){s.set=1;s.w=1}else{S8.face(a,b.x,b.z)}}
   else if(s.fly!=null){s.fly+=dt/s.dur;const f=Math.min(1,s.fly),x=s.from,y=s.dst;s.b[0]=x[0]+(y[0]-x[0])*f;s.b[2]=x[2]+(y[1]-x[2])*f;s.b[1]=x[1]+((s.p[s.i].y||0)+.11-x[1])*f+Math.sin(f*Math.PI)*s.up;s.k+=dt*9;if(f>=1){s.fly=null;s.w=.5+Math.random()*.9}}
   else if(s.kick!=null){s.kick+=dt;if(s.kick>.52&&!s.sent){s.sent=1;const p=s.p[s.i],o=s.p[1-s.i],h=Math.atan2(p.z-o.z,p.x-o.x);s.from=s.b.slice();s.dst=[o.x+Math.cos(h)*.55,o.z+Math.sin(h)*.55];s.up=.1+Math.random()*1.5;s.dur=.75+s.up*.32;s.i=1-s.i;s.fly=0;G8.audio?.play?.("kick",p.x,p.y+.2,p.z,.35)}if(s.kick>1.6){s.kick=null;s.p[1-s.i].act58=null}}
   else if((s.w-=dt)<=0){const p=s.p[s.i];p.act58={clip:Math.random()<.5?"kickball":"kickball2",rate:1.35,still:true};s.kick=0;s.sent=0}
   if(s.kick!=null&&s.fly!=null){s.kick+=dt;if(s.kick>1.5){s.kick=null;s.p[1-s.i].act58=null}}
   if(s.set){S8.face(a,b.x,b.z);S8.face(b,a.x,a.z)}if(n<4){this.a.compose(new G(s.b[0],s.b[1],s.b[2]),this.q.setFromAxisAngle(new G(.3,0,.95).normalize(),s.k),new G(1,1,1));this.m.setMatrixAt(n++,this.a)}}
  this.g=this.g.filter(s=>!s.done);this.m.count=n;this.m.visible=n>0;if(n)this.m.instanceMatrix.needsUpdate=true}
}
// what somebody does when they stop in a park
const PARK58=["stretch","jacks","ground","ground","ground","ground","ground","idle_drink","idle_look","idle_phone","idle_hips","idle_back"],parkDo58=(p,k)=>{if(k.jog){p.jog58=true;return k.pause>2?(Math.random()<.6?"stretch":"jacks"):null}const c=PARK58[Math.floor(Math.random()*PARK58.length)];if(/stretch|jacks|dance/.test(c))k.pause=Math.max(k.pause,12+Math.random()*20);if(c==="ground")k.pause=Math.max(k.pause,40+Math.random()*90);return c};
// one step of all of it; a slip here must never stop the game
function life58(dt){try{P.street58.update(dt);P.kick58.update(dt)}catch(e){P._life58||(P._life58=1,console.warn("life58",e))}}
// a path with grass, park or pitch on both sides of it
function green58(T,d){const g=c=>c===7||c===0||c===13||c===16||c===5,x=-d[4],z8=d[3];return g(T.landcover(d[0]+x*7,d[2]+z8*7))&&g(T.landcover(d[0]-x*7,d[2]-z8*7))&&(T.landcover(d[0]+x*7,d[2]+z8*7)===7||T.landcover(d[0]-x*7,d[2]-z8*7)===7||T.landcover(d[0]+x*13,d[2]+z8*13)===7)}
// parks are already busy when you walk in: groups on rugs, people sat in the sun, somebody stretching, a kickabout. They are people
// from streets you can't see, set down where you can't see it happen
Kick58.prototype.seed=function(dt){if((this.st=(this.st??1.5)-dt)>0)return;this.st=1.4;const G8=this.G,me=G8.brothers?.me,Q8=G8.peds,T=G8.tiles;if(!me||me.inside||!PPL58||!Q8?.info||!T?.landcover||me.vehicle&&(G8.brothers.speedNow||0)>16)return;
 const h=G8.world.hours(),wet=G8.world.cur?.rain||0;if(h<8.5||h>20.3||wet>.2||G8.wanted?.level>1||G8.outbreak?.active)return;
 if(!this.gr||Math.hypot(this.gr.x-me.x,this.gr.z-me.z)>30||(this.gr.t+=1.4)>12){let n=0;for(let i=0;i<40;i++){const a=i*2.4,r=12+i*2.1,c=T.landcover(me.x+Math.cos(a)*r,me.z+Math.sin(a)*r);n+=c===7||c===13?1:0}this.gr={x:me.x,z:me.z,t:0,k:n/40}}
 const k=this.gr.k,S8=G8.street58;if(k<.22)return;const lie=Math.round(Math.min(1,k*1.5)*(h>11&&h<19?1:.5)*4),ball=k>.4?2:1,solo=Math.round(k*7);this.so=(this.so||[]).filter(s=>{if(s.p.life58!==s||s.p.mode!=="scene"||s.p.gone||s.p.reactT>0||s.p.dead||(s.t-=1.4)<0||Math.hypot(s.p.x-me.x,s.p.z-me.z)>190){if(s.p.life58===s)S8.let(s.p);return false}return true});
 const want=this.pn.length<lie?"rug":this.g.length<ball?"ball":this.so.length<solo?"solo":null;if(!want)return;
 const cam=G8.camera?.position||me,vis=(x,z,y)=>{const d=Math.hypot(x-cam.x,z-cam.z);return d<26||d<78&&Q8.info.visible(x,y+1,z,3)},green=(x,z,r)=>{for(let i=0;i<9;i++){const a=i*.785,q=i?r:0,c=T.landcover(x+Math.cos(a)*q,z+Math.sin(a)*q);if(c!==7&&c!==13&&c!==0||!Q8.bodyOK(x+Math.cos(a)*q,z+Math.sin(a)*q))return false}return true};
 let X,Z8,Y,ok=false;for(let i=0;i<14&&!ok;i++){const a=Math.random()*6.28,r=24+Math.random()*66;X=me.x+Math.cos(a)*r;Z8=me.z+Math.sin(a)*r;Y=T.ground(X,Z8);ok=Number.isFinite(Y)&&T.landcover(X,Z8)===7&&green(X,Z8,want==="ball"?5.5:1.6)&&!vis(X,Z8,Y)&&!this.pn.some(s=>Math.hypot(s.x-X,s.z-Z8)<9)&&!this.g.some(s=>Math.hypot(s.p[0].x-X,s.p[0].z-Z8)<20)}if(!ok)return;
 const n=want==="rug"?2+Math.floor(Math.random()*3):want==="ball"?2:1,C=Q8.list.filter(p=>S8.free(p)&&PPL58.can(p)&&!p.jog58&&!p.old58&&!PPL58.st.get(p)?.sweeper&&!vis(p.x,p.z,p.y)&&Math.hypot(p.x-me.x,p.z-me.z)>45).slice(0,n);if(C.length<n)return;
 const put=(p,x,z,s,idle)=>{p.x=x;p.z=z;p.y=T.ground(x,z)??Y;p.life58=s;p.mode="scene";p.sceneT=1e6;p.scenePose="idle";p.park=null;p.goal=null;p.corner=null;p.speedNow=p.gaitSpeed=0;p.idle58=idle;const w=PPL58.st.get(p);if(w){w.yaw=null;w.k=1;w.v=0}};
 if(want==="solo"){const s={p:C[0],t:60+Math.random()*180},r=Math.random();put(C[0],X,Z8,s,r<.6?"ground":r<.72?"stretch":r<.8?"jacks":r<.9?"idle_text":"idle_call");C[0].heading=Math.random()*6.28;this.so.push(s);return}
 if(want==="rug"){const s={p:C,x:X,z:Z8,t:0,T:150+Math.random()*200,a:Math.random()*6.28,c:Math.floor(Math.random()*5)};C.forEach((p,i)=>{const a=s.a+i/n*6.28+.35;put(p,X+Math.cos(a)*.82,Z8+Math.sin(a)*.82,s,"ground");p.heading=Math.atan2(Z8-p.z,X-p.x);S8.face(p,X,Z8)});this.pn.push(s);return}
 const a=Math.random()*6.28,q=[X+Math.cos(a)*5,Z8+Math.sin(a)*5],w=[X-Math.cos(a)*5,Z8-Math.sin(a)*5],s={p:C,b:[q[0],(T.ground(...q)??Y)+.11,q[1]],i:0,t:0,T:90+Math.random()*120,to:w,k:0,set:1,w:1};put(C[0],...q,s,"idle_hips");put(C[1],...w,s,"idle_hips");C[0].heading=a+Math.PI;C[1].heading=a;this.g.push(s)};
Kick58.prototype.update=function(dt){this.seed(dt);this.picnic(dt);this.play(dt)};
