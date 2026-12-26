// 1.8.96: the shootout in the container yard with friends, together against the bots or against each other.
// Every phone owns its own player, the host owns the bots. Who owns a target takes the hit and tells everybody when it falls
var Ship63=class{
  constructor(Y){this.Y=Y;this.N=Y.N;this.G=Y.G;this.S=Y.G.shipment;this.cats=["war"];this.clean=true;this.lead0=4200;Y.runs.set("ship",this);const N=this.N,ok=f=>(p,d)=>{const c=this.on();if(c&&c.up&&Array.isArray(d)&&c.who.includes(p.n))f(c,p,d)};
    N.hear("ps",ok((c,p,d)=>{if(p.n===c.host&&!this.boss)this.snap(c,d)}));
    N.hear("pd",ok((c,p,d)=>{const S=this.S,t=this.seat(d[0]),s=this.seat(d[4]),k=clamp63(+d[1]||0,0,250);if(!t||!s||S.state!=="live"||!(s.n63===p.n||p.n===c.host&&!s.n63))return;if(t===S.me){s.weap=String(d[3]).slice(0,16)||s.weap;S.hurtMe(k,s)}else if(!t.n63&&this.boss)this.P.damage.call(S,t,k,s,!!d[2],String(d[3]).slice(0,16))}));
    N.hear("pk",ok((c,p,d)=>{const S=this.S,t=this.seat(d[0]),e=d[1]<0?null:this.seat(d[1]);if(!t||t===S.me||t.dead||t.n63&&t.n63!==p.n||!t.n63&&p.n!==c.host)return;t.hitHead=!!d[2];if(e&&e!==S.me)t.hitRel=wrap63(Math.atan2(e.v-t.v,e.u-t.u)-t.heading);this.P.kill.call(S,t,e,!!d[2],String(d[3]).slice(0,16)||void 0);if(t.n63)t.body.root.visible=false}));
    N.hear("pr",ok((c,p,d)=>{const S=this.S,b=this.seat(d[0]);if(!b||b===S.me||(b.n63?b.n63!==p.n:p.n!==c.host)||!Number.isFinite(d[1]+d[2]))return;this.born(b,d[1],d[2])}));
    N.hear("po",ok((c,p,d)=>{if(p.n!==c.host||c.shown)return;this.S.score=[d[1]|0,d[2]|0];this.over(c,d[0]|0)}))}
  on(){const c=this.Y.cur;return c&&c.K===this?c:null}
  get P(){return Object.getPrototypeOf(this.S)}
  get boss(){return this.Y.amHost()}
  title(g){return/duel/.test(g)?"Shootout: squad against squad":"Shootout: together"}
  items(){return[{g:"ship:coop",name:"Shootout: together",sub:"Container yard · all of you in one squad against the bots",tag:"Together"},{g:"ship:duel",name:"Shootout: against each other",sub:"Container yard · two squads, bots fill the gaps · first to 40",tag:"Against each other"}]}
  args(){const S=this.S,m=this.G.brothers.me;return S.nearestSite(m.x,m.z)?.id??null}
  // who sits where: the same on every phone
  sides(c){const w=c.who.slice().sort((a,b)=>a-b),split=/duel/.test(c.g)||w.length>6,T=[[],[]];w.forEach((n,i)=>T[split?i%2:0].push(n));return{T,sz:Math.max(T[0].length,T[1].length)>4?6:4}}
  id(b){return b===this.S.me?this.my:b?.id63??-1}
  seat(i){return i===this.my?this.S.me:this.S.bots.find(b=>b.id63===i)}
  async run(c){const g=this.G,S=this.S,m=g.brothers.me,site=(g.ports||[]).map(p=>p?.site).find(s=>s&&s.id===c.a)||S.nearestSite(m.x,m.z);if(S.active)this.P.end.call(S,true);S.useSite(site);const[x,z]=S.termPos();g.teleport(x,z,PI63/2);const t=performance.now();
    while(g._needGround||!S.portOf(S.site)?.footprints||performance.now()-t<700){await wait63(150);if(this.Y.cur!==c)return true;if(performance.now()-t>30e3)return false}await S.loadSoldier();if(this.Y.cur!==c)return true;this.Y.ready();return true}
  async begin(c){const S=this.S,P=this.P,{T,sz}=this.sides(c),N=this.N,G=this.G,mt=T[0].includes(c.me)?0:1;await P.start.call(S,{mode:"tdm",team:mt,skill:"regular",cls:S.opts.cls||"assault",size:sz});if(this.Y.cur!==c){if(S.active)P.end.call(S,true);return}if(!S.active)return this.Y.quit("The game could not start here");
    this.my=mt*10+T[mt].indexOf(c.me);S.me.name=N.pr.name||S.me.name;const names=shuf63(Iie,rng63(c.seed||7)),seats=[0,1].map(t=>Array.from({length:sz},(_,i)=>t*10+i).filter(i=>i!==this.my));
    for(const b of S.bots){b.id63=seats[b.team].shift();const n=T[b.team][b.id63%10];b.n63=n||0;b.ai63=names[(b.team*6+b.id63%10)%names.length];b.name=n?c.names[n]||N.nameOf(n):b.ai63;b.shots63=0;b.q63=null;if(n)b.body.root.visible=false}
    S.botStep=(b,dt)=>b.n63||!this.boss?this.puppet(b,dt):P.botStep.call(S,b,dt);
    S.fire=(b,e,k)=>{b.shots63=(b.shots63+1)&255;b.tg63=this.id(e);return P.fire.call(S,b,e,k)};
    S.damage=(b,e,s,h,w)=>{if(b.dead||b.spawnT>0)return;if(!b.n63&&this.boss)return P.damage.call(S,b,e,s,h,w);if(s!==S.me&&!(this.boss&&s&&!s.n63))return;const k=typeof w==="string"?w:w?.key||s.weap||"";N.ev("pd",[b.id63,Math.round(e*10)/10,h?1:0,k,this.id(s)],[b.n63||c.host],"g");b.hitT=.35;b.flinch=Math.min(1.3,(b.flinch||0)+.8);if(s===S.me){G.combat.hitMarkerT=.28;G.combat.hitMarkerCrit=!!h;S.showHitX(!!h);G.audio?.tap?.("tile",h?.24:.15,h?2.6:1.9)}};
    S.kill=(b,e,h,w)=>{const me=b===S.me;if(me?!S.me.alive:b.dead||b.n63||!this.boss)return;N.ev("pk",[this.id(b),e?this.id(e):-1,h?1:0,typeof w==="string"?w:""],null,"g");return P.kill.call(S,b,e,h,w)};
    S.spawn=(b,f)=>{if(b.n63||!this.boss)return;P.spawn.call(S,b,f);N.ev("pr",[b.id63,Math.round(b.u*10)/10,Math.round(b.v*10)/10],null,"g")};
    S.spawnMe=f=>{P.spawnMe.call(S,f);const[u,v]=S.toUV(m63().x,m63().z);N.ev("pr",[this.my,Math.round(u*10)/10,Math.round(v*10)/10],null,"g")};const m63=()=>G.brothers.me;
    S.rules=dt=>{if(this.boss)P.rules.call(S,dt)};S.finish=w=>{if(!this.boss||c.shown)return;N.ev("po",[w,S.score[0],S.score[1]],null,"g");this.over(c,w)};S.start=()=>{this.Y.again()};S.end=()=>{if(this.Y.cur===c)this.Y.quit()};
    c.up=true;N.ui.bar("")}
  unhook(){for(const k of["botStep","fire","damage","kill","spawn","spawnMe","rules","finish","start","end"])delete this.S[k]}
  over(c,w){const S=this.S;c.shown=true;this.P.finish.call(S,w)}
  born(b,u,v){const S=this.S;if(b.n63){b.dead=false;b.hp=100;b.deadT=0;b.streak=0;b.spawnT=2;b.u=u;b.v=v}else{this.P.spawn.call(S,b,false);S.place(b,u,v);b.q63=null}}
  // the bots eight times a second
  tell(c,dt){if((c.sT=(c.sT||0)-dt)>0)return;c.sT=.125;const S=this.S,l=[];for(const b of S.bots)if(!b.n63)l.push([b.id63,Math.round(b.u*20),Math.round(b.v*20),Math.round(wrap63(b.heading)*100),Math.round((b.animSp||b.speed||0)*10),(b.crouch?1:0)|(b.dead?2:0),b.shots63,b.tg63??-1]);this.N.ev("ps",[Math.round(this.N.L.now()),S.score[0],S.score[1],Math.round(S.t*10),l],null,"g")}
  snap(c,d){const S=this.S;if(!Array.isArray(d[4]))return;S.score[0]=d[1]|0;S.score[1]=d[2]|0;if(Math.abs(S.t-d[3]/10)>1)S.t=d[3]/10;for(const r of d[4]){const b=this.seat(r[0]);if(!b||b.n63||!r.every(Number.isFinite))continue;const u=r[1]/20,v=r[2]/20,o=b.q63,g=o?clamp63((d[0]-o.t)/1000,.05,.6):.125;b.q63={t:d[0],u,v,h:r[3]/100,sp:r[4]/10,vu:o?clamp63((u-o.u)/g,-8,8):0,vv:o?clamp63((v-o.v)/g,-8,8):0,at:performance.now()};if(!o||Math.hypot(b.u-u,b.v-v)>5){b.u=u;b.v=v}b.crouch=!!(r[5]&1);if(r[5]&2&&!b.dead&&(b.late63=(b.late63||0)+1)>8){b.late63=0;this.P.kill.call(S,b,null,false)}else if(!(r[5]&2)){b.late63=0;if(b.dead&&b.deadT>1.5)this.born(b,u,v)}
      const n=o?(r[6]-b.shots63+256)&255:0;b.shots63=r[6];b.tg63=r[7];b.sq63=Math.min(4,(b.sq63||0)+(n>12?0:n))}}
  // somebody who is moved by another phone
  puppet(b,dt){const S=this.S;b.spawnT=Math.max(0,b.spawnT-dt);b.hitT=Math.max(0,b.hitT-dt);b.firedT=Math.max(0,(b.firedT||0)-dt);if(b.dead){b.deadT+=dt;if(b.n63)return;S.corpseStep(b,dt);if(b.deadT>6)b.body.root.visible=false;return}
    if(b.n63){const p=this.N.peers.get(b.n63);b.body.root.visible=false;if(!p?.last)return;const[u,v]=S.toUV(p.x,p.z);b.speed=b.animSp=p.sp;b.u=u;b.v=v;b.x=p.x;b.y=p.y;b.z=p.z;b.crouch=/crouch|slide/.test(p.a.act?.clip||"");b.heading=p.h;return}
    const q=b.q63,E=b.tg63>=0?this.seat(b.tg63):null;b.target=E&&!(E.dead||E.alive===false)?E:null;if(q){const a=Math.min(.3,(performance.now()-q.at)/1000),k=Math.min(1,dt*11);b.u+=(q.u+q.vu*a-b.u)*k;b.v+=(q.v+q.vv*a-b.v)*k;b.heading+=wrap63(q.h-b.heading)*Math.min(1,dt*12);b.speed=b.animSp=q.sp}
    S.anim(b,b.speed||0,b.crouch);S.pose(b);if(b.sq63>0&&b.target&&(b.fT63=(b.fT63||0)-dt)<=0){b.fT63=.09;b.sq63--;this.P.fire.call(S,b,b.target,0)}}
  tick(c,dt){const N=this.N;if(!c.go){N.ui.bar(c.mine?"Waiting for the others":"Going to the container yard",0);return}const t=(N.L.now()-c.go)/1000;if(t<0){N.ui.bar("Starts in "+Math.ceil(-t),1+t/4.2);return}if(!c.live){c.live=true;this.begin(c).catch(e=>{console.warn("ship63",e);this.Y.quit("The game could not start here")});return}if(c.up&&!c.shown&&this.boss&&this.S.state==="live")this.tell(c,dt)}
  hideTag(p){const c=this.on();if(!c?.up)return false;const b=this.S.bots.find(b=>b.n63===p.n);return!!b&&b.team!==this.S.me.team}
  left(c,n){if(!c.up)return;const S=this.S,b=S.bots.find(b=>b.n63===n);if(!b)return;b.n63=0;b.name=b.ai63;b.q63=null;b.hp=100;if(!b.dead){const[u,v]=S.grid.nearestFree(b.u,b.v);S.place(b,u,v);b.body.root.visible=true}if(this.boss)this.wake([b])}
  wake(l){for(const b of l)Object.assign(b,{path:null,target:null,cover:null,phase:null,thinkT:Math.random()*.2,repathT:0,react:.4,fireT:.3,burst:0,ammo:30,reloadT:0,lostT:0,seenAt:null})}
  takeOver(c){if(c.up)this.wake(this.S.bots.filter(b=>!b.n63))}
  handOver(c){if(c.up)for(const b of this.S.bots)b.q63=null}
  stop(c){this.N.ui.bar("");this.unhook();if(this.S.active)this.P.end.call(this.S,false)}
};
