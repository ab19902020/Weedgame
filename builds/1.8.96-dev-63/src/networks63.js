// 1.8.96: Blackmoor Works together, story and Overtime. As on the Night Bus every phone runs the dead that are after its own player. The host's
// phone tells the story: which part we are in, the waves, the shutters, the breakers, the hive. The others follow it, and what they do counts for all.
var Works63=class extends Bus63{
  constructor(Y){super(Y,"works");this.chief="The Foreman"}
  title(g){return g==="works:over"?"Blackmoor Works: Overtime":"Blackmoor Works"}
  items(){const w=works58best().wave;return[{g:"works:story",name:"Blackmoor Works",sub:"Bring the power back, burst the hive, get out alive",tag:"Together"},{g:"works:over",name:"Overtime",sub:"The works, wave after wave"+(w?" · your best: wave "+w:""),tag:"Together"}]}
  make(k){return(k==="story"||k==="over")&&(()=>new Works58(this.G,k))}
  run(c){Object.assign(this,{mir:0,rn:0,an:0,am:null,cd:false,be:false,boom:false,oT:0,askT:0,tn:false,aw:false,rw:false,sd:new Map,hp63:new Map});return super.run(c)}
  extra(b,c,P,far){const T=this,N=this.N,me=c.me,H=()=>T.Y.amHost();this.menu0=b.menu.bind(b);
    b.b={f:{in:(x,z)=>[x,z],out:(x,z)=>[x,z],y:0,yaw:0}};b.own8=(q,dt)=>far(q)?T.puppet(q,dt):false;b.play9=(n,x,y,z,v)=>{if(n==="over")b.snd.play("fall",null,0,0,v)};
    P("begin",o=>{T.o0=o;T.ears(b,me);T.nest(b);T.stage(b);T.aw=true;b.aimAt("Waiting for your friends","");T.aw=false});
    P("go",(o,i,fresh)=>{if(H()){if(i===3&&b.hive)for(const s of b.hive.L)s.max=230*(1+.5*(T.all()-1));o(i,fresh);if(!fresh)T.back()}else if(T.mir){const n=b.tq.length;o(i,fresh);b.tq.length=fresh?0:Math.min(n,b.tq.length)}else return;if(fresh)T.spread()});
    P("over8",o=>{o();T.spread()});
    P("next8",(o,w)=>{if(!H())return;if(b.stat.wave>0)T.back();o(w)});
    P("foe",(o,...a)=>H()||T.mk?o(...a):null);
    P("waves",(o,w)=>{if(H())o(T.more8(w))});P("push8",(o,dt)=>{if(H())o(dt)});P("need",o=>{if(H())o()});
    P("open",(o,id,on=true)=>{if(H()||T.mir)o(id,on)});
    P("tan",(o,n)=>{if(H()){T.tell({k:"t",n});o(n)}else if(T.tn)o(n)});
    P("aimAt",(o,...a)=>{if(H()){T.an=(T.an+1)%1000;T.am=a}else if(!T.aw)return;o(...a)});
    P("breaker",(o,i)=>{o(i);const u=b.uses.at(-1),f=u.fn;u.fn=()=>{if(H())return f();T.askT=performance.now();T.tell({k:"b",i})}});
    P("blocked",(o,s)=>{if(o(s))return true;const p=b.p;for(const m of T.mates()){b.p=m;try{if(o(s))return true}finally{b.p=p}}return false});
    P("bossV",(o,v)=>{const q=b.boss;if(H()&&v===1&&q&&!q.dead&&!q.sc63&&q.n63===me){q.sc63=1;const k=1+.6*(T.all()-1);q.hp*=k;q.max*=k}o(v)});
    P("foreman",(o,q,...a)=>{const w=q.called;if(!H()&&q.half&&!w&&!(q.stun>0)&&!q.charge&&!q.act){q.called=T.cd=true;T.tell({k:"h"});b.Z.play(q,"roar",{mask:1,rate:.75});b.voice(q,"alert",1.4);b.shake=.7;return false}const r=o(q,...a);if(!w&&q.called){T.cd=true;T.tell({k:"i"})}return r});
    P("story",(o,dt,i)=>T.tale(o,dt,i));
    P("clearAll",o=>{const t=performance.now();for(const i of T.Q.keys())T.no.set(i,t);T.Q.clear();T.cd=T.be=false;o()});
    P("won",o=>{if(b.over||b.gone||T.ended)return;if(!T.rw)T.tell({k:"w"});T.ended=true;T.dn=null;T.out=false;b.spd8=1;b.p.hp=Math.max(1,b.p.hp);N.ui?.bar(null);o()});
    P("out8",o=>{c.shown=true;N.ui?.bar(null);T.board(true);o()});
    P("lost",o=>{T.sl=true;try{o()}finally{T.sl=false}const A=b.el.pn.querySelectorAll("button");if(A[1])A[1].textContent="Back to the open world"})}
  // ---- the start: when everybody has loaded, side by side
  off0(){this.b.say("","Everybody is here",2);if(this.Y.amHost())this.start0()}
  start0(){this.rn=1;this.o0()}
  spread(){const b=this.b,c=this.on(),p=b.p;if(!c)return;const i=c.who.indexOf(c.me),n=Math.min(4,c.who.length),u=(i%4-(n-1)/2)*.85,v=Math.floor(i/4)*.9,t=[p.x+Math.cos(p.yaw)*u+Math.sin(p.yaw)*v,p.y+.8,p.z-Math.sin(p.yaw)*u+Math.cos(p.yaw)*v];b.S.push(t,.35);if(b.S.clear(p.x,p.y+1,p.z,t[0],p.y+1,t[2])){p.x=t[0];p.z=t[2]}}
  more8(w){const n=this.all()-1;if(n<1)return w;const L=w.n,x=[];if(!w.loop)for(let i=0;i<Math.round(L.length*.5*n);i++){const k=L[(i*3+1)%L.length];x.push(k==="bloater"?"stray":k)}return{...w,n:[...L,...x],max:Math.min(Math.max(w.max,S58max(this.b.S)),w.max+Math.round(1.5*n)),gap:w.gap/(1+.3*n)}}
  walk(o,dt,i){if(!this.goT){i.mx=i.mz=0;i.fire=i.use=false;for(const k of["nade","kick","fire"])i.tap[k]=false}return super.walk(o,dt,i)}
  // ---- one step of the story. A door or the way out counts whoever gets there; whoever is down touches nothing
  tale(o,dt,i){const b=this.b,c=this.on();if(!c||!this.goT||!this.rn){b.near=null;return}const H=this.Y.amHost(),M=this.mates(),idle=!!(this.dn||this.out),us=b.uses,pk=b.pick,q=b.boss,ex=b.exit8,p=b.p;
    if(this.out&&b.mode==="story"&&(this.oT-=dt)<=0&&M.length)this.back();
    for(const n of this.Y.others){const h=this.H.get(n),f=this.N.peers.get(n),on=!idle&&h?.st===1&&f&&!f.lost;if(!on)this.hp63.delete(n);else if(!this.hp63.has(n))this.hp63.set(n,{get x(){return f.x},get y(){return(f.y||0)+.5},get z(){return f.z},r:1.9,hold:2.6,label:"Help "+this.N.nameOf(n)+" up",fn:()=>{this.N.ev("uv",{n},null,"g");h.st=0;this.hp63.delete(n);b.score=(b.score||0)+50;b.say("",this.N.nameOf(n)+" is back up",1.8)}})}
    const near=[...this.hp63.values()].filter(u=>Math.hypot(u.x-p.x,u.z-p.z)<u.r);if(idle){b.uses=[];b.pick=[];b.exit8=false}else if(near.length)b.uses=near;
    try{if(H){if(b.gate8&&!b.gone&&p.x<=18.9&&M.some(m=>m.x>18.9)){const x=p.x;p.x=19;try{b.gate8()}finally{p.x=x}}if(b.timer!=null&&!b.gone&&b.timer<=dt)this.boom=true;o(dt,i)}
      else{if(b.timer!=null)b.timer=Math.max(b.timer,dt+.05);b.gate8=null;if(q?.dead&&!this.be){this.be=true;b.bossName("");b.shake=1.2}else if(q&&!q.dead)this.be=false;b.boss=null;try{o(dt,i)}finally{b.boss=q}}}
    finally{if(b.uses!==us)b.uses=us;if(idle){b.pick=[...pk,...b.pick];b.exit8=ex}}}
  // ---- what the host sends of it, and what the others make of that
  host8(){const b=this.b,R=Math.round,h=b.hive;if(!this.rn||!b.lit&&b.mode==="story")return null;let d=0,l=0;Object.keys(b.sht).forEach((k,i)=>{if(b.sht[k].to)d|=1<<i});WU58.forEach((u,i)=>{if(b.lit?.has(u[0]))l|=1<<i});
    return{r:this.rn,a:b.at8|0,l,d,al:R(b.al*100),b:R(b.base*100),t:b.timer==null?-1:R(b.timer*10),n:this.an,o:this.am,h:h?[h.on?1:0,...h.L.map(s=>R(s.hp))]:0,w:b.stat.wave,q:[R((b.hard||1)*100),R((b.dm||1)*100)],k:b.wave?b.awake+b.wave.left.length:-1}}
  more(o){if(this.sd.size){if(!this.Y.amHost())o.s=[...this.sd].map(([i,n])=>[i,Math.round(n)]);this.sd.clear()}}
  also(p,d){const h=this.b.hive;if(!Array.isArray(d.s)||!this.Y.amHost()||!h?.on)return;for(const e of d.s.slice(0,16)){const s=h.L[e?.[0]];if(!s||s.hp<=0||!Number.isFinite(e[1]))continue;s.hp-=clamp63(e[1],0,3000);h.beat.value=2.6;if(s.hp<=0)h.pop(s)}}
  mirror(f){this.mir++;try{return f()}finally{this.mir--}}
  follow(g){const b=this.b,N=this.N,F=Number.isFinite,over=b.mode==="over";if(this.Y.amHost()||!Array.isArray(g.q)||![g.r,g.a,g.l,g.d,g.al,g.b,g.t,g.n,g.w,g.k,...g.q].every(F)||g.a<0||g.a>5||!this.o0)return;if(!this.goT){this.goT=true;N.ui?.bar(null)}
    if(g.r!==this.rn){const w=this.rn>0;this.rn=g.r;b.at8=g.a;this.mirror(()=>w?this.reset():this.o0())}else if(!over&&g.a!==b.at8){const s=g.a!==b.at8+1;this.mirror(()=>b.go(g.a,s));this.back()}
    if(b.over||b.gone)return;
    if(!over)WU58.forEach(([k,x,y,z],i)=>{const j=b.uses.findIndex(u=>u.id===k);if(g.l&1<<i){if(j>=0)b.uses.splice(j,1);if(!b.lit.has(k)){b.lit.add(k);b.snd.play("clunk",x,y,z,1.3);b.snd.play("hum",x,y,z,1);b.S.fx.sparks([x,y,z],i?[0,.3,1]:[1,.3,0],22);b.flT8=1.1}}else if(j<0&&(i?1:0)===g.a&&g.a<2&&performance.now()-this.askT>3e3)b.breaker(i)});
    Object.keys(b.sht).forEach((k,i)=>{const on=!!(g.d&1<<i);if(!!b.sht[k].to!==on)this.mirror(()=>b.open(k,on))});b.al=g.al/100;b.base=g.b/100;b.hard=g.q[0]/100;b.dm=g.q[1]/100;
    if(g.t<0)b.timer=null;else if(b.timer==null||Math.abs(b.timer-g.t/10)>.6)b.timer=g.t/10;
    const h=b.hive;if(h&&Array.isArray(g.h)&&b.at8===3){h.on=!!g.h[0]||h.L.some((s,i)=>s.hp>0&&g.h[i+1]<=0);h.L.forEach((s,i)=>{const v=g.h[i+1];if(!F(v))return;if(v<=0){if(s.hp>0)h.pop(s)}else s.hp=v});h.on=h.on&&!!g.h[0]}
    if(over&&g.w>b.stat.wave){const n=b.stat.wave;if(n>0){const e=60+n*25;b.cash8=(b.cash8||0)+e;b.p.hp=n%2?b.p.hp:Math.min(100,b.p.hp+25);this.back()}b.stat.wave=g.w;b.say("Wave "+g.w,n?"Wave "+n+" held · £"+(60+n*25)+" on top":"The shotgun is on the crate behind you",3)}
    b.wave=over&&g.k>=0?{left:{length:Math.max(0,g.k-b.awake)}}:null;
    if(g.n!==this.an&&Array.isArray(g.o)){this.an=g.n;const[t,s,x,y,z]=g.o;this.aw=true;try{b.aimAt(String(t??"").slice(0,80),String(s??"").slice(0,80),...([x,y,z].every(F)?[x,y,z]:[]))}finally{this.aw=false}}}
  world(p,d){const b=this.b,H=this.Y.amHost();switch(d.k){case"t":if(!H&&/^t\d$/.test(d.n)){this.tn=true;try{b.tan(d.n)}finally{this.tn=false}}break;
      case"b":{const id=WU58[d.i|0]?.[0],j=H?b.uses.findIndex(u=>u.id===id):-1;if(j<0)break;const[u]=b.uses.splice(j,1);this.N.ui?.note(p.name+" threw the breaker");u.fn();break}
      case"h":case"i":this.cd=true;if(b.boss)b.boss.called=true;if(H&&d.k==="h"){b.open("cold");for(let i=0;i<4;i++)b.tq.push([b.clock+.8+i*.7,()=>b.from(i===2?"patient":"stray",b.sht.hive.to?"hive":i%2?"hall":"cold",{fast:1})])}break;
      case"w":this.rw=true;try{b.won()}finally{this.rw=false}break;case"r":if(H&&(b.over||this.ended)&&!b.win)this.retry()}}
  // ---- the hive: the host's phone counts what it can take, whoever shot at it
  nest(b){const h=b.hive,T=this;if(!h)return;for(const k of["hurt","blast"]){const f=h[k];h[k]=function(...a){if(k==="blast"&&T.noHit)return;if(T.Y.amHost()||!T.on())return f.apply(h,a);const L=h.L.map(s=>s.hp);for(const s of h.L)if(s.hp>0)s.hp+=1e6;try{f.apply(h,a)}finally{h.L.forEach((s,i)=>{if(L[i]>0){const n=L[i]+1e6-s.hp;s.hp=L[i];if(n>.5)T.sd.set(i,(T.sd.get(i)||0)+n)}})}}}}
  // ---- friends live in the works' own room, with its own lamps, for as long as this lasts
  stage(b){const T=this,S=b.S,d=S.draw;S.camera.layers.enable(4);S.draw=function(...a){if(T.b===b&&!b.closed)T.paint(b);return d.apply(S,a)}}
  paint(b){const g=this.G,R=g.people.rigs,S=b.S,A=[],l=g.peds.list,now=performance.now(),dt=clamp63((now-(this.pT||now))/1000,.001,.05);this.pT=now;if(R.scene!==S.scene){this.sc0=R.scene;R.scene=S.scene}this.N.add(A);
    for(const M of[R.active,R.kept])if(M)for(const[id,u]of M)if(String(id).startsWith("net-")&&u.root.parent!==S.scene)S.scene.add(u.root);for(const p of this.N.peers.values())if(p.rc&&p.rc.G.scene!==S.scene){const s=p.rc.s[0];p.rc.G.scene=S.scene;if(s.gun)S.scene.add(s.gun)}
    if(A.length)g.combat.beginFrame();g.peds.list=[];try{g.peds.draw(g.people,A,S.camera.position,dt)}finally{g.peds.list=l}this.N.hands()}
  unscene(){const g=this.G,R=g.people.rigs,S=this.b?.S;if(!this.sc0)return;R.scene=this.sc0;this.sc0=null;for(const M of[R.active,R.kept])if(M)for(const u of M.values())if(u.root.parent===S.scene)R.scene.add(u.root);for(const p of this.N.peers.values())if(p.rc&&p.rc.G.scene===S.scene){delete p.rc.G.scene;const s=p.rc.s[0];if(s.gun)g.scene.add(s.gun)}}
  lamp(){}
  // ---- zombies: those who stand and wait wake up for anybody; the Foreman changes hands only between two attacks
  keep(q){return q.st==="wait"||q.st==="in"||q.st==="leap"||q.kind==="boss"&&!!(q.charge||q.stun>0||q.windup>0||q.act)}
  share(c,now){const b=this.b,M=this.mates();for(const q of this.mine()){if(q.st==="wait"&&M.some(m=>{const d=Math.hypot(m.x-q.x,m.z-q.z);return d<2||d<6.2&&b.S.clear(q.x,q.y+1.25,q.z,m.x,m.y+1.5,m.z)}))b.wake(q);if(q.kind==="boss"&&this.keep(q))q.gv63=Math.max(q.gv63||0,now+900)}super.share(c,now)}
  adopt(q){super.adopt(q);if(q.kind==="boss"){q.called=this.cd;q.half=q.hp<q.max*.5;q.charge=q.stun=q.windup=0;q.sc63=1}}
  // someone else's kill: no money from it and nothing left lying about here
  quiet(f){const b=this.b,s=b.score,l=b.lootT;b.lootT=b.clock;try{return super.quiet(f)}finally{b.score=s;b.lootT=l}}
  // the short list after a lost part has no room for the shooting, but for the friends it has
  list(a){if(!this.sl||this.b.mode==="over")return a;const r=a.filter((e,i)=>i!==3);r.slice=()=>r;return r}
  pt(n){return"£"+n}
  score(){return Math.round((this.b.score||0)+(this.b.cash8||0))}
  // ---- down, out, over, once more
  home(){const p=this.b.p;return[p.x,p.z,0]}
  gone(){super.gone();this.oT=30}
  when(){return this.b.mode==="over"?"when the wave is held":"in "+Math.max(1,Math.ceil(this.oT))+" s"}
  fell(){if(this.boom){this.boom=false;this.N.ev("uo",{t:1},null,"g");this.ended=true;this.dn=null;this.out=false;this.N.ui?.bar(null);return false}return super.fell()}
  end(t){const b=this.b;if(this.ended||b.gone||b.over)return;if(t){b.timer=0;b.S.U.white.value=1;b.lostBy="The boilers went first"}super.end()}
  redo(){const b=this.b;if(this.Y.amHost()){this.retry();return}if(!b.over){b.pause(false);this.N.toast("The lead can start this part again");return}this.tell({k:"r"})}
  retry(){this.rn=this.rn%1000+1;this.reset()}
  reset(){const b=this.b,c=this.on();this.dn=null;this.out=this.ended=this.boom=false;this.allT=0;c.shown=false;b.p.inv=0;b.spd8=1;b.tq.length=0;b.slow=1;this.N.ui?.bar(null);for(const h of this.H.values())if(h.st)h.st=0;this.menu0("again")}
  // ---- the host has left: this phone goes on from where the story stands
  takeOver(c){const b=this.b;if(!b?.ready||b.closed)return;this.N.ui?.note("Your phone runs the works now");if(!this.goT||b.over||b.gone||this.ended)return;if(!this.rn)return this.start0();b.wave=b.gate8=null;const K=["stray","flayed","stray","patient"];
    if(b.mode==="over"){b.stat.wave=Math.max(0,b.stat.wave-1);b.next8(5);return}
    switch(b.at8){case 0:if(b.lit.has("hall"))b.waves({n:K.slice(0,3),doors:["hall"],max:4,gap:2.4,at:2,start:()=>b.open("hall"),done:()=>{b.open("hall",false);b.al=0;b.base=.8;b.go(1)}});break;
      case 1:if(b.al>.5||b.lit.size>2)b.waves({n:K,doors:["boil"],max:4,gap:2,at:2,start:()=>b.open("boil"),done:()=>{b.open("boil",false);b.al=0;b.lit.size>2?b.go(2):b.need()}});else b.need();break;
      case 3:{const h=b.hive,L=h.L.map(s=>s.hp);b.go(3);h.L.forEach((s,i)=>{if(L[i]>0)s.hp=L[i];else{s.hp=0;h.gone[s.i].value=1}});b.sacs?.(L.filter(v=>v>0).length);break}
      case 4:if(b.boss&&!b.boss.dead){b.bossEnd=false;b.waves({n:["stray","flayed","stray","patient"],doors:["hive"],max:4,gap:7,at:4,loop:true})}else if(b.boss?.dead){b.bossEnd=true;b.tq.push([b.clock+3,()=>b.go(5)])}else b.go(4);break;
      case 5:{const t=b.timer;b.go(5);b.timer=t??60;break}default:b.go(b.at8)}}
  handOver(c){const b=this.b;if(b){b.wave=b.gate8=null;b.tq.length=0}}
};
