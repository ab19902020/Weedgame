// 1.8.96: the Night Bus together. Every phone runs the dead that are after its own player, so no bite ever comes late; the others see them
// where they are and may shoot them just the same. The host's phone keeps the rounds, hands out who is still to come, and drives the bus.
const ST63B=["seek","dig","down","rise","tear","vault","cling","leap","in","wait"],HB63=["shot","kick","knife","blast","burst","fade"];
var Bus63=class{
  constructor(Y,key="bus"){this.Y=Y;this.N=Y.N;this.G=Y.G;this.cats=["zed"];this.clean=true;this.lead0=2500;Y.runs.set(key,this);if(key!=="bus")return;const N=this.N,ok=f=>(p,d)=>{const c=Y.cur,T=c?.K;if(T instanceof Bus63&&T.b?.ready&&!T.b.closed&&d&&typeof d==="object"&&c.who.includes(p.n))f(T,p,d,c)};
    N.hear("us",ok((T,p,d,c)=>T.state(p,d,c)));N.hear("un",ok((T,p,d)=>{if(Array.isArray(d))for(const r of d.slice(0,20))T.born(p.n,r)}));
    N.hear("uq",ok((T,p,d)=>{if(Array.isArray(d)){for(const q of T.mine())if(d.includes(q.i63))q.new63=true}}));
    N.hear("uh",ok((T,p,d)=>T.struck(p,d)));N.hear("uk",ok((T,p,d)=>T.fall(p,d)));N.hear("ug",ok((T,p,d)=>T.taken(p,d)));
    N.hear("ud",ok((T,p,d)=>T.world(p,d)));N.hear("up",ok((T,p,d)=>{const b=T.b;if(!b.pows||!d.every?.((v,i)=>i===1||Number.isFinite(v))||!PW58[d[1]]||b.pows.length>12)return;const e=new Power58(b.S,d[1],d[2],d[3],d[4]);e.i63=d[0];b.pows.push(e);b.play9("ding",d[2],d[3]+1,d[4],.9)}));
    N.hear("ux",ok((T,p,d)=>{const b=T.b;if(!b.pows)return;const i=b.pows.findIndex(e=>e.i63===d[0]);if(i>=0){b.pows[i].off();b.pows.splice(i,1)}if(PW58[d[1]])T.got(d[1])}));
    N.hear("ul",ok((T,p,d)=>T.lob(d)));N.hear("uv",ok((T,p,d,c)=>{if(d.n===c.me&&T.dn){T.up(60);N.toast(p.name+" helped you up");T.b.say("Back on your feet",p.name+" helped you up",2.4)}}));N.hear("uo",ok((T,p,d)=>T.end(d.t)))}
  on(){const c=this.Y.cur;return c&&c.K===this?c:null}
  title(g){const c=g.split(":")[1],D=DP58[c];return"Night Bus: "+(D?D.say[0]+D.say.slice(1).toLowerCase():"")}
  items(){const B=lastbus58best();return Object.keys(CITY58).map(c=>{const D=DP58[c],n=D.say[0]+D.say.slice(1).toLowerCase();return{g:"bus:"+c,name:"Night Bus: "+n,sub:"Hold the depot, ride the number "+D.no+(B[c]?" · your best: round "+B[c]:""),tag:"Together"}})}
  make(k){return CITY58[k]&&(()=>new LastBus58(this.G,k))}
  // ---- getting there: every phone builds the depot for itself
  async run(c){const g=this.G,m=g.brothers.me,mk=this.make(c.g.split(":")[1]);if(!mk)return false;for(let i=0;i<80&&g.fight28;i++)await new Promise(f=>setTimeout(f,50));if(g.fight28||this.Y.cur!==c)return false;
    if(m.vehicle){const v=g.brothers.vehicleOf(m);m.vehicle=null;if(v){v.player=false;v.sp=0}}g.phone.toggle(false);
    this.Q=new Map;this.H=new Map;this.no=new Map;this.seq=0;this.sp=0;this.kl=0;this.gr={};this.pool=0;this.ph=0;this.rs=5.5;this.t0=0;this.sT=0;this.gT=0;this.mT=0;this.allT=0;this.dn=null;this.out=false;this.far=0;this.mute=0;this.noHit=this.noHurt=this.noDrop=this.inH=false;this.bt=null;this.gas=[];this.lift=[];this.goT=false;this.calmT=0;this.ended=false;this.shotN=0;
    const b=this.b=mk();g.fight28=b;this.hook(b,c);const H=this.N.ui?.host;if(H)b.ui.insertBefore(H,b.el.pn);this.lamp(true);
    while(!b.ready&&!b.closed&&this.Y.cur===c)await new Promise(f=>setTimeout(f,100));if(b.closed)return this.Y.cur!==c;if(this.Y.cur===c)this.Y.ready();return true}
  hook(b,c){const T=this,me=c.me,P=(k,f)=>{const o=b[k];b[k]=(...a)=>f((...x)=>o.apply(b,x),...a)},far=q=>q.n63&&q.n63!==me;b.net63=this;this.cl=null;this.noFoe=false;P("frame",(o,dt)=>{T.frame(o,Math.min(.05,Math.max(.001,dt)))});this.extra(b,c,P,far);this.base(b,c,P,far)}
  extra(b,c,P,far){const T=this,N=this.N,me=c.me;
    P("begin",o=>{o();b.rest=1e9;const i=c.who.indexOf(me),q=b.d.f.out(b.d.spots.start[0]+(i%4)*.9-1.35,b.d.spots.start[1]+(i>3?.9:0)),t=[q[0],b.p.y+.8,q[1]];b.S.push(t,.35);b.p.x=t[0];b.p.z=t[2];
      T.ears(b,me);
      const C8=b.crate,put=C8.put;C8.put=function(p){put.call(this,p);if(!T.mute&&b.ready)T.tell({k:"c",a:3,p:[p.x,p.y,p.z,p.yaw].map(v=>Math.round(v*1e3)/1e3)})};
      for(const n of c.who)if(n!==me)b.act.push({at:()=>{const p=N.peers.get(n);return p?[p.x,p.z]:[1e6,1e6]},get y(){return N.peers.get(n)?.y??0},r:1.9,hold:2.6,pr63:2,on:()=>{const h=T.H.get(n),p=N.peers.get(n);return!T.dn&&!T.out&&h?.st===1&&!!p&&!p.lost&&!c.out.has(n)},cost:()=>0,label:()=>"Help "+N.nameOf(n)+" up",fn:()=>{N.ev("uv",{n},null,"g");T.H.get(n).st=0;b.earn(100);b.say(N.nameOf(n)+" is back up","",1.8)}})});
    P("lost",o=>{o();const A=[...b.el.pn.querySelectorAll("button")],P=N.party;if(P&&!P.lead&&P.who.length>1&&A[0])A[0].textContent="Ask for another night";if(A[1])A[1].textContent="Back to the open world"});
    P("round8",(o,dt)=>T.round(o,dt));
    P("own8",(o,q,...a)=>far(q)?T.puppet(q,a[0]):o(q,...a));
    P("plough",(o,dt)=>T.own(()=>o(dt)));
    P("ride",(o,dt)=>{T.steer(dt);const f=b.b.f,w=f.yaw;o(dt);T.carry(f,wa58(f.yaw-w))});
    P("drop8",(o,...a)=>{if(T.noDrop)return;const n=b.pows.length;o(...a);if(b.pows.length>n){const e=b.pows.at(-1);e.i63=me*1000+(T.seq=T.seq%999+1);N.ev("up",[e.i63,e.k,...[e.x,e.y,e.z].map(v=>Math.round(v*100)/100)],null,"g")}});
    P("powStep",(o,dt)=>{const p=b.p,y=p.y;if(T.dn||T.out)p.y+=99;try{o(dt)}finally{p.y=y}});
    P("got",(o,k,e)=>{if(e?.i63)N.ev("ux",[e.i63,k],null,"g");T.got(k)});this.got0=k=>LastBus58.prototype.got.call(b,k);
    P("door",(o,D)=>{o(D);T.tell({k:"d",id:D.id})});P("power",o=>{o();T.tell({k:"p"})});P("fit",o=>{o();T.tell({k:"a"})});
    P("nail",(o,W,f)=>{const n=W.n5;o(W,f);if(W.n5!==n)T.tell({k:"w",i:b.d.win.indexOf(W),n:W.n5})});P("rip",(o,W)=>{const n=W.n5;o(W);if(W.n5!==n)T.tell({k:"w",i:b.d.win.indexOf(W),n:W.n5})});
    P("claim",o=>{const C=b.crate,s=C.st;o();if(s==="offer")return T.tell({k:"c",a:2});T.tell({k:"c",a:1});const f=C.cb;C.cb=w=>{T.tell({k:"c",a:4,w});f?.(w)}})}
  // what this phone does itself and the others have to hear about: grenades in the air, what the dead are doing with their arms, shots
  ears(b,me){const N=this.N,T=this;b.nades.push=n=>{if(!n.far63)N.ev("ul",[n.m.position.x,n.m.position.y,n.m.position.z,n.v.x,n.v.y,n.v.z].map(v=>Math.round(v*100)/100),null,"g");return Array.prototype.push.call(b.nades,n)};
    const u=b.Z.play;b.Z.play=function(z,n,o){u.call(this,z,n,o);if(z.n63===me){z.c63=((z.c63||0)+1)&15;z.a63=[T.clip(n),Math.round((o?.mask??1)*10),Math.round((o?.rate||1)*10)]}};const sh=b.c.shoot;b.c.shoot=function(...a){T.shotN++;return sh.apply(this,a)}}
  base(b,c,P,far){const T=this,N=this.N,me=c.me;
    P("foe",(o,...a)=>{const q=o(...a);if(q&&!T.mk){q.i63=me*1000+(T.seq=T.seq%999+1);q.n63=me;q.new63=true;T.Q.set(q.i63,q)}return q});
    P("walk",(o,dt,i)=>T.walk(o,dt,i));P("look",(o,dt,i)=>{o(dt,i);T.watch()});
    P("hurt",(o,...a)=>{if(!T.dn&&!T.out&&!T.noHurt)o(...a)});
    P("fallen",o=>{if(b.perk?.wind||T.ended||!T.fell())o()});
    P("hurtFoe",(o,q,n,part,p,d,f,how,W)=>{if(T.noHit)return true;if(!far(q))return o(q,n,part,p,d,f,how,W);if(q.dead)return true;T.inH=true;let r;try{r=o(q,n,part,p,d,f,how,W)}finally{T.inH=false}q.pr63=performance.now()+650;q.pa63=performance.now()+380;T.hit(q,[0,Math.round(n*10)/10,part,...[p.x,p.y,p.z,d.x,d.y,d.z,f].map(v=>Math.round(v*100)/100),Math.max(0,HB63.indexOf(how)),q.dead?1:0,W?.pellets||1]);return r});
    P("floor",(o,q,dx,dz,f)=>{if(T.noHit)return;if(!far(q))return o(q,dx,dz,f);if(!T.inH&&!q.dead)T.hit(q,[1,dx,dz,f??4].map(v=>Math.round(v*100)/100))});
    P("sever",(o,q,k,D,p)=>{const r=o(q,k,D,p);if(r&&far(q)&&!q.dead){q.pa63=performance.now()+300;T.hit(q,[2,k,...D.map(v=>Math.round(v*100)/100)])}return r});
    P("kill",(o,q,p,d,f,how,part,W,n)=>{if(q.dead)return;const w=far(q),was=T.noDrop;if(w)T.noDrop=true;try{o(q,p,d,f,how,part,W,n)}finally{T.noDrop=was}T.Q.delete(q.i63);T.no.set(q.i63,performance.now());if(!w){if(!T.far&&how!=="fade")T.kl++;N.ev("uk",[q.i63,...[p.x,p.y,p.z,d.x,d.y,d.z,f].map(v=>Math.round(v*100)/100),Math.max(0,HB63.indexOf(how)),part||"",T.far||me,q.quiet?1:0,Math.round(n||0),W?.pellets||1],null,"g")}else if(how==="fade"&&!T.rem&&!T.inH)T.hit(q,[0,99999,"chest",q.x,q.y+1,q.z,0,.2,0,1,5,1,1]);else if(!T.rem)T.kl++});
    P("blast",(o,x,y,w,R,dmg,gas)=>{const now=performance.now(),i=gas?T.gas.findIndex(e=>now-e[2]<900&&Math.hypot(e[0]-x,e[1]-w)<1.5):-1,n=!gas&&T.lift.find(e=>Math.abs(e.position.x-x)<.002&&Math.abs(e.position.z-w)<.002);if(i>=0)T.gas.splice(i,1);if(n)T.lift.splice(T.lift.indexOf(n),1);T.noHit=i>=0||!!n;T.noHurt=!!n;try{o(x,y,w,R,dmg,gas)}finally{T.noHit=T.noHurt=false}});
    P("pause",(o,on)=>{o(on);if(on&&b.paused&&T.up0()){const h=b.el.pn.querySelector("h1,h2,h3");h?.insertAdjacentHTML("afterend","<p>The others play on while you are here</p>")}});
    P("rows",o=>T.list([...o(),...c.who.filter(n=>n!==me).map(n=>{const h=T.H.get(n);return[N.nameOf(n)==="Player"?c.names[n]:c.names[n]||N.nameOf(n),h?h.k+" put down · "+T.pt(h.p):"left"]})]));
    P("lost",o=>{c.shown=true;N.ui?.bar(null);T.board(true);o()});
    P("panel",(o,...a)=>{o(...a);b.el.pn.classList.toggle("two63",(a[2]?.length||0)>7)});
    P("menu",(o,v)=>{if(v==="again"){this.G.audio?.tap?.("tile",.14,1.7);T.redo();return}o(v)});
    P("leave",o=>{if(b.closed)return;const H=N.ui?.host;if(H)(document.getElementById("hud")||document.body).append(H);T.sc?.remove();T.sc=null;N.ui?.bar(null);T.lamp(false);T.unscene?.();o();if(T.on()===c&&!T.stopping)T.Y.quit()})}
  list(a){return a}
  redo(){this.Y.again()}
  keep(q){return false}
  pt(n){return n+" points"}
  score(){return this.b.pts|0}
  // the list of the dead cut down to those this phone runs, for as long as f takes
  own(f){const b=this.b,me=this.on()?.me,all=b.live,L=b.live=all.filter(q=>q.n63===me);try{return f()}finally{const s=new Set(L);b.live=[...L.filter(q=>!q.dead),...all.filter(q=>!s.has(q)&&!q.dead&&q.n63!==me)]}}
  mine(){const me=this.on()?.me;return this.b.live.filter(q=>q.n63===me&&!q.dead)}
  // friends who are on their feet
  mates(){const L=[],c=this.on();if(!c)return L;for(const n of this.Y.others){const p=this.N.peers.get(n),h=this.H.get(n);if(p&&!p.lost&&h&&h.st===0&&performance.now()-h.at<9e3)L.push(p)}return L}
  up0(){return this.Y.others.length>0}
  all(){return 1+this.Y.others.filter(n=>!this.N.peers.get(n)?.lost).length}
  cap(){const n=this.mates().length+(this.dn||this.out?0:1),r=this.b.round,t=Math.min((this.b.S.low?10:15)+2*(n-1),5+Math.floor(r*1.25)+2*(n-1));return Math.max(3,Math.ceil(t/Math.max(1,n)))}
  tell(d){if(!this.mute&&this.b.ready)this.N.ev("ud",d,null,"g")}
  hush(f){this.mute++;try{return f()}finally{this.mute--}}
  // something that happened on another phone: seen and heard here, but nobody's points
  quiet(f){const b=this.b,s={...b.stat},no=()=>{};b.earn=b.cry=b.mark=no;const r=this.rem;this.rem=true;try{return f()}finally{this.rem=r;delete b.earn;delete b.cry;delete b.mark;Object.assign(b.stat,s)}}
  clip(n){this.cl||=Object.keys(this.b.Z.K.J.clips);return Math.max(0,this.cl.indexOf(n))}
  // ---- every picture
  frame(o,dt){const b=this.b,N=this.N;N.update(dt);if(b.closed)return;b.slow=1;if(!b.ready||b.over||!b.paused)return o(dt);
    // online nothing stands still because one of us looks at the menu
    b.panelKeys(b.in.read(dt));if(b.closed||!b.paused)return;b.paused=false;const e={mx:0,mz:0,lx:0,ly:0,tap:{}};b.in.read=()=>e;try{o(dt)}finally{delete b.in.read;if(!b.closed&&!b.over)b.paused=true}}
  tick(c,dt){const b=this.b,U=this.N.ui,now=performance.now();if(!b||b.closed||!b.ready||b.over)return;const T=this.N.L.now();
    if(!c.go||T<c.go){U?.bar("Waiting for your friends",0)}else if(!this.goT){this.goT=true;U?.bar(null);this.off0()}
    if((this.mT-=dt)<=0){this.mT=.5;this.lamp(true);this.share(c,now)}
    for(const[i,t]of this.no)if(now-t>8e3)this.no.delete(i);
    if(this.dn||this.out){const L=this.mates();if(!L.length&&!b.gone){if((this.allT+=dt)>1.2){this.N.ev("uo",{r:b.round},null,"g");this.end()}}else this.allT=0;
      if(this.dn){this.dn.t+=dt;b.p.inv=9;b.p.hp=1;const k=1-this.dn.t/40;U?.bar(L.length?"You are down. A friend can help you up":"Everybody is down",k);if(k<=0&&L.length)this.gone()}else if(this.out)U?.bar("Watching "+(L[0]?.name||"the others")+". You are back "+this.when(dt),0)}
    if((this.sT-=dt)<=0&&this.Y.others.length){this.sT=.125;this.send(c)}this.board()}
  off0(){const b=this.b;b.say(b.D.no+" · "+b.D.dest,"Everybody is here",2.4)}
  when(){return"when the round is held"}
  // ---- the rounds: the host counts, everybody follows
  round(o,dt){const b=this.b,c=this.on(),me=c?.me;if(!c||b.gone)return;const H=this.Y.amHost();b.rest=1e9;if(!this.goT)return;
    if(H){if(this.ph===0){if((this.rs-=dt)<=0){this.start(b.round+1);this.pool=Math.round(this.tot*(1+.6*(this.all()-1)));this.ph=1}}
      else{const up=n=>n===me?!this.dn&&!this.out:!this.N.peers.get(n)?.lost&&!c.out.has(n)&&this.H.get(n)?.st===0;let idle=true;for(const n of c.who){const sp=n===me?this.sp:this.H.get(n)?.sp??0,lv=n===me?this.mine().length:c.out.has(n)||this.N.peers.get(n)?.lost?0:this.H.get(n)?.lv||0;let g=this.gr[n]??sp,q=g-sp;if(!up(n)){if(q>0)this.pool+=q;this.gr[n]=sp;q=0}else if(q<2&&this.pool>0){const k=Math.min(2,this.pool);this.pool-=k;this.gr[n]=g+k;q+=k}else this.gr[n]=g;if(q>0||lv>0)idle=false}
        if(idle&&this.pool<=0&&b.clock-this.t0>(b.round%6?3:10)){if((this.calmT+=dt)>1){this.ph=0;this.rs=8.5;this.held()}}else this.calmT=0}}
    if(this.ph===1&&!this.dn&&!this.out){b.left=Math.max(0,(this.gr[me]||0)-this.sp);this.own(()=>{b.rest=0;if(b.left>0||b.live.length){const l=b.left;o(dt);this.sp+=l-b.left}b.rest=1e9})}}
  start(n){const b=this.b;b.round=n-1;LastBus58.prototype.start8.call(b);this.tot=b.left;b.left=0;this.t0=b.clock;this.calmT=0;if(n%6===0&&!this.Y.amHost())b.tq.pop();this.back()}
  held(){const b=this.b;b.play9("held",null,0,0,1);b.stat.wave=b.round;b.cry("zed_clear",{delay:2,chance:.85});this.back()}
  // whoever was down or out is with the others again
  back(){const b=this.b;if(this.dn)this.up(100);else if(this.out){const L=this.mates();this.out=false;const p=b.p,q=L[0];if(q){const t=[q.x+.7,q.y+.8,q.z+.5];b.S.push(t,.35);p.x=t[0];p.z=t[2];p.y=q.y}else{const s=this.home();p.x=s[0];p.z=s[1];p.y=s[2]}p.hp=p.max||100;p.inv=3;p.low=false;p.vx=p.vz=p.vy=0;b.spd8=this.s0;b.pickGun(this.w0||b.have[0]);b.say("Back with the others","",2);this.N.ui?.bar(null)}}
  home(){const f=this.b.d.f,s=this.b.d.spots.start,o=f.out(s[0],s[1]);return[o[0],o[1],f.y]}
  // ---- down, out, over
  fell(){const b=this.b,c=this.on(),p=b.p;if(!c||this.dn||this.out)return true;if(!this.mates().length){if(this.Y.others.length)this.N.ev("uo",{r:b.round},null,"g");this.ended=true;return false}
    this.dn={t:0};this.s0=b.spd8||1;p.hp=1;p.inv=9;p.low=true;b.spd8=.25;b.play9("over",null,0,0,.5);b.say("You are down","A friend can help you up",3);this.hand();this.sT=0;return true}
  up(hp){const b=this.b,p=b.p;this.dn=null;p.hp=Math.min(p.max||100,hp);p.inv=3;p.low=false;b.spd8=this.s0;b.S.U.low.value=0;this.N.ui?.bar(null);this.sT=0}
  gone(){const b=this.b;this.dn=null;this.out=true;this.w0=b.B.weapon;b.p.inv=1e9;b.p.low=false;b.B.weapon=null;b.c.ensureGun(0,null);b.c.fpArms?.hide?.();b.S.U.low.value=0;this.sT=0}
  end(){const b=this.b;if(this.ended||b.gone||b.over)return;this.ended=true;this.dn=null;this.out=false;b.paused=false;b.el.pn.classList.remove("on");if(b.perk)delete b.perk.wind;b.p.inv=0;this.N.ui?.bar(null);Object.getPrototypeOf(b).fallen.call(b)}
  walk(o,dt,i){const b=this.b,p=b.p;if(this.out){const m=this.mates()[0];p.yaw=wa58(p.yaw-i.lx);p.pitch=wc58(p.pitch-i.ly,-.9,.5);i.mx=i.mz=0;i.fire=i.aim=i.use=i.run=false;for(const k in i.tap)i.tap[k]=false;p.vx=p.vz=p.vy=0;p.sp=0;if(m){p.x=m.x;p.y=m.y;p.z=m.z}return}
    if(this.dn){i.run=i.use=false;for(const k of["crouch","nade","kick","med"])i.tap[k]=false;p.low=true}return o(dt,i)}
  // out until the round is held: over a friend's shoulder
  watch(){if(!this.out)return;const b=this.b,p=b.p,c=b.S.camera,h=p.y+1.55,f=[-Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),-Math.cos(p.yaw)*Math.cos(p.pitch)],q=b.S.hit({x:p.x,y:h,z:p.z},{x:-f[0],y:-f[1]+.12,z:-f[2]},2.9),d=Math.max(.5,(q.any?q.t:2.9)-.2);c.position.set(p.x-f[0]*d,h+(-f[1]+.12)*d,p.z-f[2]*d);c.up.set(0,1,0);c.lookAt(p.x+f[0]*3,h+f[1]*3,p.z+f[2]*3);c.updateMatrixWorld(true)}
  // ---- whose zombie is it: they go for whoever is closest
  share(c,now){const b=this.b,me=c.me,H=this.Y.amHost(),M=this.mates();let ad=[];
    for(const q of b.live){if(q.dead||q.n63===me)continue;const p=this.N.peers.get(q.n63),gone=c.out.has(q.n63)||!p||p.lost;if(gone){if(H){this.adopt(q);ad.push(q.i63)}else q.at63=now}else if(now-q.at63>2600&&now-(this.H.get(q.n63)?.at||0)<1500)q.old63=1}
    if(ad.length)this.N.ev("ug",[me,ad],null,"g");for(const q of b.live.filter(q=>q.old63)){b.Z.remove(q);b.live.splice(b.live.indexOf(q),1);this.Q.delete(q.i63);if(b.boss===q){b.boss=null;b.bossName("")}}
    if(this.dn||this.out)return this.hand();if(!M.length)return;const to=new Map,p=b.p;for(const q of this.mine()){if(q.st!=="seek"||q.act||q.gv63>now)continue;const d0=Math.hypot(p.x-q.x,p.z-q.z)+(Math.abs(p.y-q.y)>1.6?6:0);let a=null,ad=1e9;for(const m of M){const d=Math.hypot(m.x-q.x,m.z-q.z)+(Math.abs(m.y-q.y)>1.6?6:0);if(d<ad){ad=d;a=m}}if(ad<d0*.6&&d0>3||ad<d0-20)this.give(q,a.n,to)}this.gave(to)}
  hand(){const M=this.mates(),to=new Map;if(!M.length)return;for(const q of this.mine()){if(this.keep(q))continue;let a=M[0],ad=1e9;for(const m of M){const d=Math.hypot(m.x-q.x,m.z-q.z);if(d<ad){ad=d;a=m}}this.give(q,a.n,to)}this.gave(to)}
  give(q,n,to){const b=this.b,f=b.b.f;if(q.slot){q.slot.q=null;q.slot=null}if(q.win){q.win.q--;q.win=null}q.ent=null;q.hitting=false;q.swell=0;const a=q.ab===1;q.n63=n;q.at63=performance.now();q.pr63=q.pa63=0;q.kx=q.kz=0;q.ab=0;const[u,v]=f.in(q.x,q.z);q.s63={f:a?1:0,x:a?u:q.x,z:a?v:q.z,y:a?q.y-f.y:q.y,w:a?q.yaw-f.yaw:q.yaw,vx:0,vz:0,b:this.clip(q.base),r:q.rate,st:0};q.f63=q.s63.f;q.x63=q.s63.x;q.z63=q.s63.z;q.y63=q.s63.y;(to.get(n)||to.set(n,[]).get(n)).push(q.i63)}
  gave(to){for(const[n,l]of to)this.N.ev("ug",[n,l],null,"g")}
  adopt(q){const b=this.b,c=this.on(),s=q.s63;q.n63=c.me;q.old63=0;q.st="seek";q.act=null;q.kx=q.kz=0;q.cool=.6+Math.random()*.4;q.gv63=performance.now()+2500;q.ent=q.win=q.slot=null;q.hitting=false;q.ab=0;q.bs=0;if(s?.f&1){q.ab=1;q.bl=s.y>2.3?1:0;q.bs=s.y>.6&&s.y<=2.3?1:0}else q.y=b.gy(q.x,q.z,q.y+.4);q.idle=0;q.ox=q.oz=1e9;const g=q.crawl?["crawl",2.1]:q.gait;b.Z.set(q,g[0],g[1],.35);if(q.kind==="boss"){b.boss=q;q.called=true}}
  taken(p,d){const c=this.on(),me=c.me;if(!Array.isArray(d)||!Array.isArray(d[1]))return;for(const i of d[1].slice(0,60)){const q=this.Q.get(i);if(!q||q.dead)continue;if(d[0]===me){if(q.n63!==me)this.adopt(q)}else{if(q.n63===me)this.give(q,d[0],new Map);q.n63=d[0];q.at63=performance.now()}}}
  // ---- what goes over the line, eight times a second
  send(c){const b=this.b,N=this.N,Z=b.Z,f=b.b.f,p=b.p,bx=Math.round(p.x),bz=Math.round(p.z),by=Math.round(p.y),z=[],nw=[],K=Object.keys(Z.K.cut),own=this.mine(),R=Math.round;
    for(const q of own){if(q.new63){if(nw.length>14)continue;q.new63=false;nw.push([q.i63,q.kind,q.fast?1:0,R(q.k*100)/100,q.dye?q.dye.map(v=>R(v*100)/100):0,R(q.x*100)/100,R(q.z*100)/100,R(q.y*100)/100,R(q.yaw*100)/100,R(q.hp),R(q.max)])}
      const a=q.ab?1:0,[u,v]=a?f.in(q.x,q.z):[q.x-bx,q.z-bz],k=a?50:20;let m=0;q.cuts.forEach(n=>{const i=K.indexOf(n);if(i>=0)m|=1<<i});const A=q.act&&q.a63||null;
      z.push(q.i63,R(u*k),R(v*k),R((q.y-(a?f.y:by))*20),R(wa58(q.yaw-(a?f.yaw:0))*50),this.clip(q.base),R(q.rate*20),Math.max(1,Math.ceil(q.hp)),a|(q.crawl?2:0)|(q.swell?4:0)|(q.flinch>0?8:0),Math.max(0,ST63B.indexOf(q.st)),(q.c63||0)*256+(q.a63?q.a63[0]:0),q.a63?q.a63[1]*100+q.a63[2]:0,m)}
    if(nw.length)N.ev("un",nw,null,"g");const o={t:R(N.L.now()),b:[bx,bz,by],h:[this.score(),this.kl,this.out?2:this.dn?1:0,this.sp,own.length,this.dn?R(this.dn.t):0],z};
    if(this.Y.amHost())o.g=this.host8();this.more?.(o);N.ev("us",o,null,"g")}
  host8(){const b=this.b,R=Math.round,Q=b.sch,B=b.b;let d=0;Object.keys(b.dr).forEach((k,i)=>{if(b.dr[k].to)d|=1<<i});return{r:b.round,p:this.ph,s:R(this.rs*10),q:this.pool,g:this.gr,b:[Q.st==="go"?1:0,Q.i,R(Q.t*10),R(B.s*100),R(B.v*100),Q.held?1:0],d,w:b.lit8?1:0,a:b.armour?1:0,l:b.plates|0}}
  state(p,d,c){const b=this.b,me=c.me,now=performance.now(),h=d.h,z=d.z,B=d.b;if(!Array.isArray(h)||!h.every(Number.isFinite)||!Array.isArray(z)||!z.every(Number.isFinite)||!Array.isArray(B)||!B.every(Number.isFinite)||!Number.isFinite(d.t))return;const o=this.H.get(p.n)||{t:0};if(d.t<=o.t)return;const dt=o.t?clamp63((d.t-o.t)/1000,.05,1):.125;if(o.st===0&&h[2]===1)this.N.ui?.note(p.name+" is down");this.H.set(p.n,{t:d.t,at:now,p:h[0],k:h[1],st:h[2],sp:h[3],lv:h[4]});
    const K=Object.keys(b.Z.K.cut),miss=[],mine=[];for(let i=0;i+12<z.length;i+=13){const id=z[i],q=this.Q.get(id);if(!q){if(!this.no.has(id))miss.push(id);continue}if(q.dead)continue;if(q.n63===me){if(!(q.gv63>now)&&(this.Y.amHost()||(p.n<me&&c.host!==me)))mine.push(id);if(this.Y.amHost()||p.n!==c.host)continue;this.give(q,p.n,new Map)}
      const f=z[i+8],a=f&1,k=a?50:20,x=z[i+1]/k+(a?0:B[0]),w=z[i+2]/k+(a?0:B[1]),y=z[i+3]/20+(a?0:B[2]),s=q.s63,same=s&&(s.f&1)===a;q.n63=p.n;q.s63={f,x,z:w,y,w:z[i+4]/50,vx:same?s.vx+((x-s.x)/dt-s.vx)*.6:0,vz:same?s.vz+((w-s.z)/dt-s.vz)*.6:0,b:z[i+5],r:z[i+6]/20,st:z[i+9]};q.at63=now;if(!(q.pr63>now)||z[i+7]<q.hp)q.hp=z[i+7];if(q.kind==="boss"&&b.boss===q)b.bossV(q.hp/q.max);
      if(f&2&&!q.crawl){q.crawl=true;q.reach=[0,0]}q.flinch=f&8?.2:0;const ac=z[i+10];if(q.ac63==null)q.ac63=ac;else if(ac!==q.ac63){q.ac63=ac;const n=(this.cl||(this.clip(""),this.cl))[ac&255],m=z[i+11];if(n&&!(q.pa63>now))b.Z.play(q,n,{mask:Math.floor(m/100)/10,rate:(m%100)/10||1,in:.1,out:.22});if(/swipe|grab|swing|slam|pounce/.test(n||"")&&Math.hypot(q.x-b.p.x,q.z-b.p.z)<14)b.voice(q,"snarl",.7)}
      const m=z[i+12];for(let j=0;j<K.length;j++)if(m&1<<j&&!q.cuts.has(K[j])){const e=Math.random()*6.28;if(b.Z.cut(q,K[j],[Math.cos(e),.5,Math.sin(e)],3)){const t=b.Z.joint(q,b.Z.K.cut[K[j]]);b.S.fx.burst(t,.45)}else q.cuts.add(K[j])}}
    if(miss.length&&!(this.qT>now)){this.qT=now+500;this.N.ev("uq",miss.slice(0,40),[p.n],"g")}if(mine.length&&this.Y.amHost()&&!(this.mqT>now)){this.mqT=now+500;this.N.ev("ug",[me,mine.slice(0,60)],[p.n],"g")}
    this.also?.(p,d,c);if(p.n===c.host&&d.g)this.follow(d.g,d.t)}
  follow(g,t){const b=this.b,e=b.b;if(this.ended||!Array.isArray(g.b)||!g.b.every(Number.isFinite)||!Number.isFinite(g.r+g.p+g.q)||!g.g)return;this.gr=g.g;this.pool=g.q;this.rs=g.s/10;if(!this.goT){this.goT=true;this.N.ui?.bar(null)}
    if(g.p===1&&(this.ph===0||g.r!==b.round)){this.start(g.r);this.ph=1}else if(g.p===0&&this.ph===1){this.ph=0;this.held()}
    this.hush(()=>{Object.keys(b.dr).forEach((k,i)=>{if(g.d&1<<i&&!b.dr[k].to)b.door(b.dr[k])});if(g.w&&!b.lit8)b.power();if(g.a&&!b.armour&&b.fit)b.fit()});if(g.l>b.plates)b.plates=g.l;this.bt={st:g.b[0],i:g.b[1],t:g.b[2]/10,s:g.b[3]/100,v:g.b[4]/100,h:g.b[5],at:t}}
  // the bus is where the host has it; mine leans towards it, so nobody aboard feels a jerk
  steer(dt){const B=this.bt,b=this.b,Q=b.sch,e=b.b,L=b.R.L;if(!B||this.Y.amHost())return;const ag=(this.N.L.now()-B.at)/1000,age=clamp63(ag,0,2);if(ag>1.6){if(Q.held&&!B.h)Q.held=false;return}const snap=()=>{e.s=B.s;e.v=B.v;Q.i=B.i;Q.st=B.st?"go":"stand";b.d&&(e.f.skip=!!B.st);b.S.over()};if(!B.h&&Q.held)Q.held=false;
    if(Q.st==="stand"){if(B.st){if(B.i!==Q.i){if((Q.i+1)%4!==B.i)snap();else{Q.held=false;Q.t=0}}else Q.t=Math.max(Q.t,1)}else if(Q.i!==B.i)snap();else if(!Q.held)Q.t=Math.max(.4,B.t-age)}
    else if(B.st){if(Q.i!==B.i)return snap();let q=((B.s+B.v*age-e.s)%L+L*1.5)%L-L/2;if(Math.abs(q)>22)snap();else{const k=clamp63(q*Math.min(1,dt*1.1),-2.2*dt,2.2*dt);e.s=(e.s+k+L)%L}}
    else{const to=B.i?b.R.stops[B.i-1]:0,q=((to-e.s)%L+L)%L;if(Q.i!==B.i||(q>14&&q<L-8))snap()}}
  // ---- somebody else's zombie, on this phone
  born(n,r){const b=this.b;if(!Array.isArray(r)||this.Q.has(r[0])||this.no.has(r[0])||!(b.zk||b.Z.kinds).includes(r[1])||![0,3,5,6,7,8,9,10].every(i=>Number.isFinite(r[i])))return;this.mk=true;let q;try{q=b.foe(r[1],r[5],r[6],r[8],{y:r[7]})}finally{this.mk=false}if(!q)return;Object.assign(q,{i63:r[0],n63:n,k:clamp63(r[3],.6,1.6),fast:!!r[2],hp:r[9],max:r[10],y:r[7],at63:performance.now(),x63:r[5],z63:r[6],y63:r[7],f63:0,fk:(Math.random()*2-1)*1.1,pref:Math.random()});if(Array.isArray(r[4])&&r[4].every(Number.isFinite))q.dye=r[4];this.Q.set(r[0],q);
    if(q.kind==="boss"){b.boss=q;b.bossName(this.chief||"The Inspector");b.bossV(q.hp/q.max);b.voice(q,"alert",1.6);b.voice8?.("boss")}}
  puppet(q,dt){const b=this.b,s=q.s63,Z=b.Z,f=b.b.f;q.kx=q.kz=0;q.hitting=false;q.ab=0;q.busy9=0;if(!s)return true;const a=s.f&1,now=performance.now(),age=Math.min(.35,(now-q.at63)/1000);if(q.f63!==a||q.x63==null){q.f63=a;q.x63=s.x;q.z63=s.z;q.y63=s.y}
    const tx=s.x+s.vx*age,tz=s.z+s.vz*age,k=1-Math.exp(-dt*10),x0=q.x63,z0=q.z63;if(Math.hypot(tx-q.x63,tz-q.z63)>5){q.x63=tx;q.z63=tz}else{q.x63+=(tx-q.x63)*k;q.z63+=(tz-q.z63)*k}q.y63+=(s.y-q.y63)*Math.min(1,dt*14);const sp=Math.hypot(q.x63-x0,q.z63-z0)/Math.max(dt,.001);
    if(a){const o=f.out(q.x63,q.z63);q.x=o[0];q.z=o[1];q.y=f.y+q.y63}else{q.x=q.x63;q.z=q.z63;q.y=q.y63;if(s.st!==1&&s.st!==5&&s.st!==7){const g=b.gy(q.x,q.z,q.y63+.35);if(Math.abs(g-q.y63)<.5)q.y=g}}
    q.yaw=wa58(q.yaw+wa58(s.w+(a?f.yaw:0)-q.yaw)*Math.min(1,dt*10));q.go=sp>.2?1:0;q.st=ST63B[s.st]||"seek";if(q.st==="dig"){q.gt=b.S.street(q.x,q.z,q.y+1.3);if(Math.random()<dt*7)b.dirt(q,2)}
    if(!(q.pa63>now)){const n=(this.cl||(this.clip(""),this.cl))[s.b];if(n&&n!==q.base)Z.set(q,n,s.r,.22);else q.rate=s.r}
    const p=this.N.peers.get(q.n63);if(p){q.look[0]=p.x;q.look[1]=p.y+1.5;q.look[2]=p.z}q.blood=Math.max(q.blood,clamp63(1-q.hp/q.max,0,.8));return true}
  hit(q,a){this.N.ev("uh",[q.i63,...a],[q.n63],"g")}
  struck(p,d){const b=this.b,c=this.on();if(!Array.isArray(d))return;const q=this.Q.get(d[0]);if(!q||q.dead)return;if(q.n63!==c.me){if(d.at(-1)!=="f"&&this.N.peers.has(q.n63)&&q.n63!==p.n)this.N.ev("uh",[...d,"f"],[q.n63],"g");return}
    this.far=p.n;try{this.quiet(()=>{const L=LastBus58.prototype,F=v=>v.every(Number.isFinite);if(d[1]===0&&F([d[2],...d.slice(4,13)])){const P={x:d[4],y:d[5],z:d[6]},D={x:d[7],y:d[8],z:d[9]},W={pellets:clamp63(d[13]|0,1,12),key:"x",stoppingPower:1},n=clamp63(d[2],0,2e4);if(b.S.fx&&HB63[d[11]]==="shot")b.S.fx.spray([P.x,P.y,P.z],[D.x,D.y,D.z],.9,n>90);if(d[12])q.hp=Math.min(q.hp,n);b.hurtFoe(q,n,String(d[3]),P,D,clamp63(d[10],0,40),HB63[d[11]]||"shot",W)}
      else if(d[1]===1&&F(d.slice(2,5)))b.floor(q,d[2],d[3],clamp63(d[4],0,12));else if(d[1]===2&&F(d.slice(3,6)))b.sever(q,String(d[2]),[d[3],d[4],d[5]],{x:q.x,y:q.y+1,z:q.z})})}finally{this.far=0}}
  fall(p,d){const b=this.b,c=this.on();if(!Array.isArray(d)||![0,1,2,3,4,5,6,7,8,10].every(i=>Number.isFinite(d[i])))return;const q=this.Q.get(d[0]);this.no.set(d[0],performance.now());if(!q||q.dead)return;const how=HB63[d[8]]||"shot",P={x:d[1],y:d[2],z:d[3]},D={x:d[4],y:d[5],z:d[6]},W={pellets:clamp63(d[13]|0,1,12),key:"x"};if(q.foe.burst)this.gas.push([q.x,q.z,performance.now()]);if(d[11])q.quiet=1;q.n63=p.n;
    const f=()=>b.kill(q,P,D,clamp63(d[7],0,40),how,d[9]||undefined,W,d[12]||0);if(d[10]===c.me&&!d[11])f();else this.quiet(f)}
  // ---- doors, power, boards, the crate, plates
  plate(e){this.b.plates=Math.max(this.b.plates,0);this.tell({k:"l",x:Math.round(e.x*10)/10,z:Math.round(e.z*10)/10,n:this.b.plates})}
  world(p,d){const b=this.b;this.hush(()=>{switch(d.k){case"d":{const D=b.dr[d.id];if(D&&!D.to){b.door(D);this.N.ui?.note(p.name+" opened a door")}break}case"p":if(!b.lit8)b.power();break;case"a":if(!b.armour)b.fit();break;
      case"l":{const e=b.act.find(e=>e.o63&&!e.got&&Math.hypot(e.x-d.x,e.z-d.z)<3);if(e){e.got=true;e.o63.removeFromParent()}(this.pk||=[]).push([d.x,d.z]);b.plates=Math.max(b.plates,clamp63(d.n|0,0,3));b.say("Steel plate "+b.plates+" of 3",p.name+" found it",2.2);break}
      case"w":{const W=b.d.win[d.i|0],n=clamp63(d.n|0,0,5);if(!W)break;const w=b.wood;while(W.n5<n)b.nail(W,true);while(W.n5>n)b.rip(W);b.wood=w;break}
      case"c":{const C=b.crate;if(d.a===1&&C.st!=="gone"){C.mine=false;C.uses++;b.play9("chest",C.at.x,C.at.y+1,C.at.z,1);C.open(BOX58.filter(k=>fc[k]),()=>{});C.far63=true}else if(d.a===4&&fc[d.w]&&!C.mine){C.st="offer";C.t=0;C.model(d.w)}else if(d.a===2&&!C.mine)C.shut();else if(d.a===3&&Array.isArray(d.p)&&d.p.every(Number.isFinite)){const q={x:d.p[0],y:d.p[1],z:d.p[2],yaw:d.p[3]};C.shut();C.mine=false;C.st="gone";C.t=0;C.next=()=>this.hush(()=>C.put(q))}break}}})}
  got(k){this.hush(()=>k==="gone"?this.own(()=>this.got0(k)):this.got0(k))}
  lob(d){const b=this.b;if(!Array.isArray(d)||d.length<6||!d.every(Number.isFinite)||b.nades.length>8)return;b.c.model("grenade").then(t=>{if(!t||b.closed)return;const m=t.clone(true);m.position.set(d[0],d[1],d[2]);b.S.scene.add(m);this.lift.push(m);b.nades.push({m,v:new G(d[3],d[4],d[5]),t:0,w:new G(5,7,4),far63:true})})}
  // ---- the friends themselves
  me(){const b=this.b;return b&&!b.closed&&b.ready?b.p:null}
  // where I am, for the others: aboard in the metres of the bus, so nobody trails behind it
  pos(){const b=this.b,N=this.N;if(!b||b.closed||!b.ready)return{k:K63.bus,x:b?.home?.x||0,y:b?.home?.y||0,z:b?.home?.z||0,h:0,sp:0,hp:100,f:0};const p=b.p,e=b.b.f,on=b.onB,h=Math.atan2(-Math.cos(p.yaw),-Math.sin(p.yaw)),o={k:on?K63.aboard:K63.bus,x:p.x,y:p.y,z:p.z,h,sp:p.sp||0,hp:clamp63(p.hp/(p.max||100)*100,0,100),gun:b.B.weapon,ay:h,ap:p.pitch,shots:this.shotN,f:(this.out||b.gone?0:F63.vis)|(b.B.weapon?F63.armed:0)|(p.run?F63.run:0),clip:null,rl:b.c.s[0].reloadT||0};
    if(on){const[u,v]=e.in(p.x,p.z);o.x=u;o.z=v;o.y=p.y-e.y;o.h=o.ay=wrap63(h+e.yaw)}if(this.dn)o.clip=["kneel",1];else if(p.kick>.1)o.clip=["kick_straight",1.5];else if(p.crouch>.5)o.clip=o.sp>.35?["crouch_walk",clamp63(o.sp/1.3,.5,1.6)]:["crouch_idle",1];return o}
  hideTag(){return!!this.b?.el?.pn?.classList.contains("on")}
  seat(p,dt,now){const b=this.b,s=p.last,c=this.on();if(!b?.ready||b.closed||!c.who.includes(p.n)){p.a.visible=false;return}const f=b.b.f,L=p.loc63;if(p.S.some(e=>e.k!==s.k))p.S=p.S.filter(e=>e.k===s.k);if(L&&!p.jump&&L.k===s.k){p.x=L.x;p.y=L.y;p.z=L.z}else p.jump=true;p.walk(dt,now);p.loc63={k:s.k,x:p.x,y:p.y,z:p.z};const a=p.a;
    if(s.k===K63.aboard){const o=f.out(p.x,p.z);p.x=o[0];p.z=o[1];p.y+=f.y;p.h=wrap63(p.h-f.yaw);if(p.gunS)p.gunS={...p.gunS,ay:wrap63(p.gunS.ay-f.yaw)}}else{const g=b.gy(p.x,p.z,p.y+.5);if(Math.abs(g-p.y)<.45)p.y=g}a.x=p.x;a.y=p.y;a.z=p.z;a.heading=p.h;a.under=false}
  // the bus has moved on since they were placed: whoever is aboard moves with it, in the same picture
  carry(f,dw){for(const n of this.Y.others){const p=this.N.peers.get(n),L=p?.loc63;if(!L||L.k!==K63.aboard||p.last?.k!==K63.aboard)continue;const o=f.out(L.x,L.z),a=p.a;p.x=a.x=o[0];p.z=a.z=o[1];p.y=a.y=L.y+f.y;p.h=a.heading=wrap63(p.h-dw)}}
  shot(p,s,w,st){const b=this.b;if(!b?.ready||b.closed)return;const ay=s.ay-(s.k===K63.aboard?b.b.f.yaw:0),c=Math.cos(s.ap),d=new G(Math.cos(ay)*c,Math.sin(s.ap),Math.sin(ay)*c),m=st.posed?st.muzzle.clone():new G(p.x+d.x*.6,p.y+1.4,p.z+d.z*.6),X=b.S.fx;X.puff(2,m.x,m.y,m.z,d.x*.6,d.y*.6,d.z*.6,.07,.2,13,8,3,.95,.05);const h=b.S.hit(m,d,60),l=Math.min(h.t||60,26);if(l>3)X.puff(3,m.x+d.x,m.y+d.y,m.z+d.z,d.x*95,d.y*95,d.z*95,.0065,.004,7,4.6,2.2,.8,l/95,{dr:0,st:26});b.c.sample(w.fire.sample,m.x,m.y,m.z,w.fire.gain*.9,w.fire.rate,w.fire.muffle||0,0,null)}
  // people are lit by the town's lamps, and there are none in here: a little of the depot's own light on their clothes
  lamp(on){const R=this.G.people.rigs;if(!on){for(const m of this.lm||[]){m.emissiveMap=null;m.emissive.setRGB(0,0,0);m.needsUpdate=true}this.lm=null;return}this.lm||=[];const L=[R.templates.get("cal")?.scene];for(const n of this.Y.others)for(const M of[R.active,R.kept])L.push(M?.get("net-"+n)?.root);for(const o of L)o?.traverse(e=>{if(e.isMesh)for(const m of Array.isArray(e.material)?e.material:[e.material])if(m.isMeshStandardMaterial&&m.map&&!m.emissiveMap&&!m.emissiveNode){m.emissiveMap=m.map;m.emissive.setRGB(.25,.2,.16);m.needsUpdate=true;this.lm.push(m)}})}
  // who is who: points and how they are doing
  board(off){const b=this.b,c=this.on();if(off||!c||!this.up0()){this.sc?.remove();this.sc=null;return}if((this.bT||0)>performance.now())return;this.bT=performance.now()+250;let e=this.sc;if(!e){e=this.sc=document.createElement("div");e.className="bus63";b.ui.insertBefore(e,b.el.pn)}const h=c.who.filter(n=>n!==c.me&&!c.out.has(n)).map(n=>{const q=this.H.get(n),p=this.N.peers.get(n);return'<p class="'+(!p||p.lost?"off":q?.st===1?"dn":q?.st===2?"out":"")+'"><i style="background:'+hue63(n)+'"></i><b>'+esc63(this.N.nameOf(n))+"</b><span>"+(!p||p.lost?"connection…":!q?"loading":q.st===1?"DOWN":q.st===2?"out":q.p)+"</span></p>"}).join("");if(h!==this.h63){this.h63=h;e.innerHTML=h}}
  left(c,n){this.H.delete(n)}
  takeOver(c){this.bt=null;this.N.ui?.note("Your phone runs the rounds now")}
  handOver(c){}
  stop(c){const b=this.b;this.stopping=true;try{if(b&&!b.closed){b.swap8=false;b.leave()}}finally{this.stopping=false}this.N.ui?.bar(null);this.b=null;this.Q=new Map;this.H=new Map}
};
