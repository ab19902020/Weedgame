// 1.8.96: zombies together. The host's phone runs the horde and the waves, zombies go for whoever is nearest. Every phone shows its own
// hits at once and tells the host; bites are decided by the host and felt on the phone of the one who is bitten. Whoever goes down can be helped up.
const ZONE63=["","head","torso","arm","leg"],HOW63=["shot","car","blast","fire","stabbed","punched","bloater","melee","explosion"];
const ZSKIP63=new Set(["id","x","y","z","t","cd","stun","swipe","fallAge","think","slide64","n63","sent63","hp","dead","dir","phase","gaitPhase","speed","speedNow","gaitSpeed","prey59","eat59","rise59"]);
var Zed63=class{
  constructor(Y){this.Y=Y;this.N=Y.N;this.G=Y.G;this.cat="zed";this.lead0=4200;this.dn=null;for(const k of["swarm","open"])Y.runs.set(k,this);const N=this.N;
    N.hear("zn",(p,d)=>{const c=this.on();if(c&&p.n===c.host&&Array.isArray(d))for(const q of d.slice(0,12))this.born(q)});
    N.hear("zs",(p,d)=>{const c=this.on();if(c&&p.n===c.host&&d)this.state(d)});
    N.hear("zh",(p,d)=>{const c=this.on();if(c&&Array.isArray(d))this.struck(p,d)});
    N.hear("zk",(p,d)=>{const c=this.on();if(!c||p.n!==c.host||!Array.isArray(d))return;const u=this.zs.get(d[0]),t={how:HOW63[d[2]]||"shot",zone:ZONE63[d[3]]||undefined,push:d[4],speed:d[5]};if(u&&!u.dead&&d[6]===c.me&&!this.O.over){t.echo63=true;u.hp=1;this.O.hit(u,d[1]||0,99,t,"shot")}else this.fall(u,d[1],t)});
    N.hear("zq",(p,d)=>{const c=this.on();if(c&&this.Y.amHost()&&Array.isArray(d))for(const u of this.G.peds.list)if(u.infected&&d.includes(u.n63))u.sent63=false});
    N.hear("zb",(p,d)=>{const c=this.on(),O=this.O;if(!c||p.n!==c.host||!d||O.over||this.dn)return;if(O.immune<=0&&!this.N.me.inside)O.damagePlayer(clamp63(d.d|0,1,60))});
    N.hear("zr",(p,d)=>{if(this.on()&&this.dn){this.up(55);this.N.toast(p.name+" helped you up")}});
    N.hear("zo",(p,d)=>{const c=this.on();if(c&&!this.O.over)this.finish()})}
  on(){const c=this.Y.cur;return c&&c.K===this?c:null}
  get O(){return this.G.outbreak}
  get client(){return!!this.on()&&!this.Y.amHost()}
  title(g){return g==="open"?"Outbreak: the open world":"Endless Swarm"}
  items(){const o=this.G.brothers.me,w=this.N.peers.size?" · where the lead stands":"";return[{g:"swarm",name:"Endless Swarm",sub:"Wave after wave, bosses, supply drops"+w,tag:"Together"},{g:"open",name:"Outbreak: the open world",sub:"The streets are full. It starts with one"+w,tag:"Together"}]}
  // the lead says where: everybody comes to that spot
  args(){const m=this.G.brothers.me;return{x:Math.round(m.x*10)/10,z:Math.round(m.z*10)/10}}
  async run(c){const g=this.G,O=this.O,m=g.brothers.me,a=c.a||{};this.dn=null;this.N.dn63=false;this.zs=new Map;this.ids=0;this.rv=null;this.sT=0;this.wv=0;this.gap0=0;this.w=null;this.lt=0;this.zsAt=0;this.allT=0;
    if(m.vehicle){const v=g.brothers.vehicleOf(m);m.vehicle=null;if(v){v.player=false;v.sp=0}}
    if(c.host!==c.me&&Number.isFinite(a.x+a.z)&&Math.hypot(m.x-a.x,m.z-a.z)>25){const i=c.who.indexOf(c.me),q=i*2.1;g.teleport(a.x+Math.cos(q)*3,a.z+Math.sin(q)*3,q);await this.ground(c)}
    if(this.Y.cur!==c)return true;const mode=c.g;O.net63=this;
    if(O.active){if(!O.over)return false;O.open59=mode==="open";O.swarm35=true;O.launchRun([{x:m.x,y:m.y,z:m.z,name:"Swarm Zone"}])}else O.act(mode);
    if(!O.active){O.net63=null;return false}this.Y.ready();return true}
  async ground(c){const g=this.G,t0=performance.now();await new Promise(f=>setTimeout(f,250));while(performance.now()-t0<2e4&&this.Y.cur===c&&(g._needGround||g.tiles.pending.size>0||g.loading?.active))await new Promise(f=>setTimeout(f,150))}
  // ---- called from the game's own zombie loop
  wait(){const c=this.on();return!!c&&(!c.go||this.N.L.now()<c.go)}
  // more people, more of them
  k(){const c=this.on();return c?.7+.45*Math.max(1,c.who.length-c.out.size):1}
  bodies(){const L=[];for(const n of this.Y.others){const p=this.N.peers.get(n);if(!p||!p.last||p.lost||p.f&F63.dead)continue;const b=p.body63||={peer63:p};b.x=p.x;b.y=p.y;b.z=p.z;b.hp=p.hp;b.vehicle=p.k!==K63.foot&&p.k!==K63.chute;b.inside=!!(p.f&F63.inside);L.push(b)}return L}
  // whom this one goes for
  near(u,s,f){if(this.dn)f=1e9;let b=s;for(const q of this.B||=this.bodies()){const d=Math.hypot(u.x-q.x,u.z-q.z)*(u.who63===q.peer63.n?.86:1);if(d<f){f=d;b=q}}if(f===1e9)f=Math.hypot(u.x-s.x,u.z-s.z);else if(b.peer63){u.who63=b.peer63.n;f=Math.hypot(u.x-b.x,u.z-b.z)}else u.who63=0;return[b,f]}
  around(){const L=this.bodies(),m=this.N.me;if(!this.dn)L.push(m);return L.length?L[Math.floor(Math.random()*L.length)]:m}
  crowd(x,z){for(const b of this.bodies())if(Math.hypot(b.x-x,b.z-z)<15)return true;return false}
  bite(u,b){this.N.ev("zb",{d:u.boss35?34:u.type===2?22:12,i:u.n63},[b.peer63.n],"g")}
  hit(O,u,dir,dmg,meta,kind){const c=this.on();if(!c||meta.by63||meta.echo63)return false;if(meta.by==="police"||meta.by==="traffic"||meta.how==="bloater")return this.client&&meta.how!=="bloater";const head=meta.zone==="head",k=(head?1.75:1)*(O.swarm35&&O.bus27.overdrive>0?2:1);
    if(this.client)u.pred63=performance.now()+500;if(u.n63&&!u.dead)this.N.ev("zh",[u.n63,Math.round(dir*100)/100,Math.round(dmg*k*10)/10,Math.max(0,ZONE63.indexOf(meta.zone)),Math.max(0,HOW63.indexOf(meta.how)),Math.round((meta.push||0)*100)/100,Math.round((meta.speed||0)*10)/10],null,"g");return false}
  // somebody else hit it: the host counts it, the others see it
  struck(p,d){const u=this.zs.get(d[0]),O=this.O;if(!u||u.dead||O.over||!d.slice(0,7).every(Number.isFinite))return;const meta={zone:ZONE63[d[3]]||undefined,how:HOW63[d[4]]||"shot",push:clamp63(d[5],0,9),speed:clamp63(d[6],0,90),by63:p.n},dir=d[1];
    if(this.Y.amHost()){u.by63=p.n;O.hit(u,dir,clamp63(d[2],0,900),meta,"shot");if(!u.dead)u.by63=0;return}
    u.stun=.3;u.dir=dir;if(!u.boss35)u.slide64=Math.min(5,(meta.push||.45)*1.35);this.G.gore?.hit?.(u,new G(u.x,u.y+(meta.zone==="head"?1.6:u.crawling?.32:1.05),u.z),new G(Math.cos(dir),.22,Math.sin(dir)),{zone:meta.zone||"torso",big:false,sever:false,sprayScale:.4})}
  kill(u,dir,meta){if(this.Y.amHost()&&this.on()&&u.n63)this.N.ev("zk",[u.n63,Math.round(dir*100)/100,Math.max(0,HOW63.indexOf(meta?.how)),Math.max(0,ZONE63.indexOf(meta?.zone)),Math.round((meta?.push||0)*10)/10,Math.round((meta?.speed||0)*10)/10,meta?.by63||this.on().me],null,"g")}
  fall(u,dir=0,meta={}){if(!u||u.dead)return;const O=this.O;u.hp=0;u.dead=true;u.fallT=3;u.fallAge=0;u.how58=meta.how;u.dir=dir;u.car64=meta.how==="car";u.slide64=Math.min(8,(meta.push||.45)*(u.car64?2.65:1.35));this.G.gore?.hit?.(u,new G(u.x,u.y+(meta.zone==="head"?1.62:.94),u.z),new G(Math.cos(dir),.22,Math.sin(dir)),{zone:meta.zone||"torso",big:true,sever:meta.zone==="head",sprayScale:.6});try{break64(O,u,meta)}catch{}if(O.bus27?.boss===u)O.bus27.boss=null}
  // ---- the host tells: who is new, where everybody is
  pack(u){const o={i:u.n63,l:{},p:{}};for(const k in u)if(!ZSKIP63.has(k)){const v=u[k],t=typeof v;if((t==="number"&&Number.isFinite(v))||t==="boolean"||(t==="string"&&v.length<24))o.p[k]=t==="number"?Math.round(v*1e3)/1e3:v}for(const k in u.look)if(k[0]!=="_"){const v=u.look[k],t=typeof v;if((t==="number"&&Number.isFinite(v))||t==="boolean"||(t==="string"&&v.length<24))o.l[k]=t==="number"?Math.round(v*1e3)/1e3:v}o.x=Math.round(u.x*100)/100;o.z=Math.round(u.z*100)/100;o.y=Math.round(u.y*100)/100;o.h=Math.round(u.heading*100)/100;if(u.rise59>this.O.time)o.r=1;return o}
  born(d){if(!d||this.zs.has(d.i)||!Number.isFinite(d.i+d.x+d.y+d.z)||!d.l||!d.p)return;const e=this.G,look=Object.assign(e.people.constructor.randomLook(),{citizen:null});for(const k in d.l)look[k]=d.l[k];const u={...d.p,id:"infected-n"+d.i,n63:d.i,net63:true,infected:true,look,x:d.x,y:d.y,z:d.z,heading:d.h||0,hp:d.p.maxHp||50,maxHp:d.p.maxHp||50,visible:true,alpha:1,mode:"walk",pose:"walk",phase:d.i,gaitPhase:d.i,t:0,cd:9,stun:0,swipe:0,fallAge:0,think:0,turn:1,tx:d.x,tz:d.z,vx:0,vz:0,at63:performance.now()};if(d.r)u.rise59=this.O.time+2;this.zs.set(d.i,u);e.peds.list.push(u)}
  tellAll(dt){const c=this.on(),O=this.O,L=this.G.peds.list;this.B=null;if((this.sT-=dt)>0||!this.Y.others.length)return;this.sT=.125;let size=0;const news=[],s=[],m=this.N.me,bx=Math.round(m.x),bz=Math.round(m.z),by=Math.round(m.y);const seen=new Set;
    for(const u of L)if(u.infected){if(!u.n63){u.n63=++this.ids;this.zs.set(u.n63,u)}seen.add(u.n63);if(!u.sent63&&!u.dead){if(news.length<4&&(this.budget=(this.budget??9e3))>900){const q=this.pack(u),l=JSON.stringify(q).length;if(l+size>3700)continue;size+=l;news.push(q);u.sent63=true;this.budget-=l}else continue}
      if(u.dead&&u.fallAge>1)continue;const f=(u.crawling?1:0)|(u.swipe>0?2:0)|(u.stun>0?4:0)|(u.eat59>O.time?8:0)|(u.dead?16:0)|(u.burst29>O.time?32:0);s.push(u.n63,Math.round((u.x-bx)*20),Math.round((u.z-bz)*20),Math.round((u.y-by)*10),Math.round(wrap63(u.heading)*50),Math.max(0,Math.ceil(u.hp)),f)}
    this.budget=Math.min(9e3,(this.budget??9e3)+9e3*.125);for(const i of this.zs.keys())if(!seen.has(i))this.zs.delete(i);if(news.length)this.N.ev("zn",news,null,"g");const b=O.bus27;
    this.N.ev("zs",{t:Math.round(this.N.L.now()),b:[bx,bz,by],s,w:[b.wave,b.waveKills,b.waveTarget>1e8?0:b.waveTarget,Math.round((b.gap||0)*10),b.boss&&!b.boss.dead?b.boss.n63||0:0,O.turned59||0,O.saved59||0,O.kills]},null,"g")}
  state(d){if(!Array.isArray(d.s)||!Array.isArray(d.b)||(this.lt&&d.t<=this.lt)||!d.s.every(Number.isFinite))return;const dt=this.lt?clamp63((d.t-this.lt)/1000,.05,1):.125;this.lt=d.t;this.zsAt=performance.now();const s=d.s,[bx,bz,by]=d.b,now=performance.now(),miss=[];this.live=new Set;
    for(let i=0;i+6<s.length;i+=7){const u=this.zs.get(s[i]);this.live.add(s[i]);if(!u){if(!(s[i+6]&16))miss.push(s[i]);continue}const x=bx+s[i+1]/20,z=bz+s[i+2]/20,f=s[i+6];if(f&16){this.fall(u,u.dir||0,{how:"shot"});continue}if(u.dead){if(u.fallAge>1.6){u.dead=false;u.fallAge=0;u.hp=s[i+5]}else continue}
      u.vx+=((x-u.tx)/dt-u.vx)*.6;u.vz+=((z-u.tz)/dt-u.vz)*.6;u.tx=x;u.tz=z;u.ty=by+s[i+3]/10;u.th=s[i+4]/50;u.hp=Math.min(u.pred63>now?u.hp:1e9,s[i+5]);u.crawling=!!(f&1)||u.crawling;if(f&2&&!(u.swipe>0)&&!(u.sw63>now)){u.swipe=.7;u.sw63=now+900}if(f&4)u.stun=Math.max(u.stun,.15);u.eat63=!!(f&8);u.at63=now}
    if(miss.length&&!(this.qT>now)){this.qT=now+700;this.N.ev("zq",miss.slice(0,40),[this.on().host],"g")}
    if(Array.isArray(d.w)&&d.w.every(Number.isFinite))this.w=d.w}
  // ---- a phone that is not the host: the same picture without the thinking
  loop(O,dt){const e=this.G,s=e.brothers.me,L=e.peds.list,now=performance.now();O.fxEl?.classList.toggle("low",s.hp>0&&s.hp<32);let n=1e9,near=0;
    for(let i=L.length-1;i>=0;i--){const u=L[i];if(!u.infected)continue;if(!u.net63||u.fallAge>3||(!u.dead&&((this.zsAt||0)-u.at63>1500||now-(this.zsAt||now)>2e4))){L.splice(i,1);this.zs.delete(u.n63);continue}this.puppet(u,dt);if(!u.dead){const f=Math.hypot(u.x-s.x,u.z-s.z);n=Math.min(n,f);if(f<5.5&&Math.abs(u.y-s.y)<1.8)near++}}
    if(s.hp<=0&&!this.fell())return;if(!s.vehicle&&near>=4&&O.time>=O.alert74){O.alert74=O.time+9;O.popFeed(near+" infected closing in")}
    if(n<12&&O.sound<=0){O.cue();O.sound=1.6+Math.random()*1.6}const b=O.bus27,w=this.w;if(w){O.turned59=w[5];O.saved59=Math.max(O.saved59||0,w[6]);b.boss=w[4]?this.zs.get(w[4])||null:null}b.update(dt,0)}
  puppet(u,dt){const g=this.G;tumble65(g,u,dt);stagger64(u,dt,g);u.t+=dt;if(u.dead){u.fallAge+=dt;return}u.stun=Math.max(0,u.stun-dt);u.swipe=Math.max(0,u.swipe-dt);if(u.flight65)return;const age=Math.min(.35,(performance.now()-u.at63)/1000),tx=u.tx+u.vx*age,tz=u.tz+u.vz*age,k=1-Math.exp(-dt*9),x=u.x+(tx-u.x)*k,z=u.z+(tz-u.z)*k,d=Math.hypot(x-u.x,z-u.z);if(Math.hypot(tx-u.x,tz-u.z)>7){u.x=tx;u.z=tz}else{u.x=x;u.z=z}
    const y=g.tiles.ground(u.x,u.z,(u.ty??u.y)+.7);u.y=y!=null&&Math.abs(y-(u.ty??y))<1.4?y:u.ty??u.y;u.heading+=wrap63((u.th??u.heading)-u.heading)*Math.min(1,dt*9);const sp=d/Math.max(dt,.001);u.gs63=(u.gs63||0)+(sp-(u.gs63||0))*Math.min(1,dt*6);const v=u.stun>0||u.gs63<.12?0:u.gs63;u.speed=u.speedNow=u.gaitSpeed=v;u.phase+=stride68(u,v,dt);u.gaitPhase=u.phase;u.mouth=u.swipe?.95:.32+.2*Math.sin(u.t*4)}
  // the waves of the host, the points are everybody's own
  follow(b,dt){if(!this.client)return false;const O=this.O,w=this.w,m=this.N.me;if(w){if(w[2]&&w[0]>b.wave)b.startWave(w[0]);b.wave=w[0];b.waveKills=w[1];if(w[2])b.waveTarget=w[2];const gap=w[3]/10;if(gap>0&&!(this.gap0>0)&&w[2]){const bonus=250+b.wave*100;b.score+=bonus;m.hp=Math.min(100,m.hp+25);O.armour=Math.min(100,O.armour+25);O.immune=Math.max(O.immune,3.5);O.sfx("wave");this.G.hud.banner("WAVE "+String(b.wave).padStart(2,"0")+" CLEARED   +"+bonus+" PTS · +25 HP & ARMOUR","clear",3.5);if(this.dn)this.up(60)}this.gap0=gap;b.gap=gap}if(O.time>=O.refresh){O.refresh=O.time+.12;b.drawHud()}return true}
  openFollow(b,dt){if(!this.client)return false;const lv=this.w?.[0]||1;if(lv>b.wave){if(lv>=4&&b.wave<4)this.G.world.force("mist");b.wave=lv;this.O.sfx("wave");this.G.hud.banner("IT IS SPREADING   /   Level "+lv,"clear",3)}b.want=0;Swarm35.prototype.update.call(b,dt);return true}
  // ---- down, but not out
  // the health is gone: true = still in it (a friend can help), false = nobody left
  fell(){const c=this.on(),O=this.O,m=this.N.me;if(!c)return false;if(!this.dn){if(!this.bodies().length)return false;this.dn={t:0};this.N.dn63=true;m.hp=1;O.immune=1e9;const W=this.G.wanted;W.hold=null;W.knock(600,null,null,"dead",1);this.G.hud.banner("YOU ARE DOWN   /   A friend can help you up","pursuit",4)}m.hp=1;return true}
  up(hp){const O=this.O,m=this.N.me,W=this.G.wanted,F=this.G.falls;if(!this.dn)return;this.dn=null;this.N.dn63=false;m.hp=hp;O.immune=3;if(W.hold?.kind==="knocked")W.hold=null;F?.reset?.();this.N.ui?.bar(null)}
  finish(){const O=this.O,c=this.on();if(!O.active||O.over)return;O.immune=0;O.finish(O.open59?"They got you all":"Overrun · Wave "+O.bus27.wave)}
  ended(){const c=this.on();if(!c||c.shown)return;c.shown=true;this.dn=null;this.N.dn63=false;this.rv=null;this.N.ui?.bar(null);const W=this.G.wanted;if(W.hold?.kind==="knocked")W.hold=null;this.N.ev("zo",{w:this.O.bus27?.wave|0},null,"g");setTimeout(()=>{const e=document.getElementById("lastLightEnd"),a=e?.querySelector(".swAgain"),b=e?.querySelector(".swExit"),P=this.N.party;if(a&&P&&!P.lead)a.textContent="Ask to play again";if(b)b.textContent="Back to the open world"},0)}
  again(){return this.on()?this.Y.again():false}
  // help somebody up: stay beside them for three seconds
  prompt(m){if(!this.on()||this.dn||this.rv||m.vehicle||m.inside||this.O.over)return null;for(const n of this.Y.others){const p=this.N.peers.get(n);if(p&&!p.lost&&p.f&F63.dead&&Math.hypot(p.x-m.x,p.z-m.z)<2.4&&Math.abs(p.y-m.y)<1.8)return{text:"Help "+p.name+" up",act:"net63",rev:n}}return null}
  help(n){this.rv={n,t:0}}
  tick(c,dt){const O=this.O,U=this.N.ui,m=this.N.me;if(!O.active&&c.mine&&!c.shown){this.Y.quit();return}if(c.shown||!O.active)return;if(this.Y.amHost()&&!this.wait())this.tellAll(dt);
    if(this.rv){const p=this.N.peers.get(this.rv.n);if(!p||p.lost||!(p.f&F63.dead)||this.dn||Math.hypot(p.x-m.x,p.z-m.z)>2.9){this.rv=null;U?.bar(null)}else{this.rv.t+=dt;U?.bar("Helping "+p.name+" up",this.rv.t/3);if(this.rv.t>=3){this.N.ev("zr",{n:p.n},[p.n],"g");this.rv=null;U?.bar(null);O.bus27.score+=200;O.popFeed("+200 · "+p.name+" IS BACK UP")}}}
    if(this.dn){const alive=this.bodies();if(this.G.wanted.hold?.kind!=="knocked"&&this.G.falls&&!this.G.falls.cur)this.G.wanted.knock(600,null,null,"dead",1);this.dn.t+=dt;m.hp=1;O.immune=1e9;if(!alive.length){if((this.allT+=dt)>1.2){this.finish();return}}else this.allT=0;U?.bar(alive.length?"Down · back in "+Math.max(0,Math.ceil(45-this.dn.t)):"Everybody is down",1-this.dn.t/45);if(this.dn.t>45&&alive.length){let b=alive[0];for(const q of alive)if(q.hp>b.hp)b=q;this.up(60);m.x=b.x+1.2;m.z=b.z+.6;m.y=this.G.tiles.ground(m.x,m.z,b.y+.8)??b.y}}}
  left(c,n){}
  // the host went: this phone carries on with the horde as it stands
  takeOver(c){const O=this.O;if(!O.active)return;for(const u of this.G.peds.list)if(u.net63){u.net63=false;u.sent63=true;u.cd=.6;u.think=0;this.ids=Math.max(this.ids,u.n63)}O.seq=Math.max(O.seq,this.ids+50);O.next=O.time+1;const b=O.bus27;if(b.open){b.began=true;b.t59=Math.max(b.t59||0,(b.wave-1)*85);O.next=0}this.N.ui?.note("Your phone runs the zombies now")}
  // the other way round: another phone runs the horde now, mine follow its orders
  handOver(c){for(const u of this.G.peds.list)if(u.infected&&u.n63&&!u.net63){u.net63=true;u.tx=u.x;u.tz=u.z;u.ty=u.y;u.th=u.heading;u.vx=u.vz=0;u.at63=performance.now()+1500}else if(u.infected&&!u.n63)u.fallAge=9;this.lt=0}
  stop(c){const O=this.O;this.dn=null;this.N.dn63=false;this.rv=null;this.N.ui?.bar(null);const W=this.G.wanted;if(W.hold?.kind==="knocked")W.hold=null;if(O.net63===this){O.net63=null;if(O.active&&!O.over&&c.mine)O.finish("You left the others")}}
};
