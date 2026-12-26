// 1.8.96: robbing a bank together. Works in the free open world for everybody in the same group: one alarm, one vault, one pile of money.
// Whoever bags something, the whole crew gets it. The lead can also pick a bank for everyone ("Bank job").
var Crew63=class{
  constructor(N){this.N=N;this.G=N.G;N.crew=this;this.jobs=new Map;this.vs=new Map;this.lv=new Map;this.t=0;this.who="";this.jk="";this.jT=0;this.echo=false;this.al=0;this.wk="";
    N.hear("bk",(p,d)=>{if(p.mate&&d)this.state(p,d)});N.hear("bt",(p,d)=>{if(p.mate&&d)this.share(p,d)});
    N.hear("bf",p=>{const j=this.J?.job;if(p.mate&&j?.jammed){j.jammed=false;j.repaired=true;N.toast(p.name+" got your drill going again")}})}
  get J(){return this.G.interiors?.bankJobs}
  mates(){return[...this.N.peers.values()].filter(p=>p.mate&&!p.lost&&p.last)}
  send(k,d){this.N.ev(k,d,null,"p")}
  site(i){return this.G.interiors.byId.get(i)||this.G.interiors.auto?.resolve?.(i)}
  // is this friend in the building with that number?
  isIn(p,s){if(!(p.f&F63.inside))return false;const[x,y]=this.G.interiors.toLocal(s,p.x,p.z);return x>-1&&x<s.W+1&&y>-1&&y<s.D+1}
  near(s,r=150){const m=this.N.me;return m.inside===s.id||Math.hypot(m.x-s.dx,m.z-s.dz)<r}
  drill(IN){for(const q of this.jobs.values())if(q.i===IN.site.id&&q.k==="vault"&&q.m!=="blast")return q;return null}
  update(dt){const G=this.G,N=this.N,J=this.J,m=N.me;if(!this.ev&&G.events?.on){this.ev=true;G.events.on("robbery",e=>{if(!this.echo&&e?.site&&!e.bank&&!e.atm&&!e.cashvan&&e.take>0&&N.world)this.send("bt",{i:e.site.id,s:Math.round(e.take*100)/100,k:e.jewel?"jewel":"shop"})})}
    if(!J||!N.world||!N.L.up){if(this.jobs.size)this.jobs.clear();return}const L=this.mates();if(!L.length){if(this.jobs.size)this.jobs.clear();return}
    for(const[n,q]of this.jobs){if(!q.j)q.t=Math.min(q.d,q.t+dt);if(performance.now()-q.at>5e3)this.jobs.delete(n)}
    const IN=m.inside?G.interiors.at(m):null;if(IN){const q=!J.job&&this.drill(IN);if(q)J.ensureDrillMesh(IN,true,!!q.j)}
    if((this.t-=dt)>0)return;this.t=.2;const who=L.map(p=>p.n).join();if(who!==this.who){this.who=who;this.vs.clear();this.jk="";this.wk="";this.al=0}
    const o={},j=J.job;let any=false;
    // what I am working on
    const jk=j&&j.site?[j.site.id,j.kind,j.method85||"",j.jammed?1:0].join():"";if(jk!==this.jk||(jk&&(this.jT-=.2)<=0)){this.jk=jk;this.jT=1.4;o.j=jk?{i:j.site.id,k:j.kind,m:j.method85||0,d:j.dur,t:Math.round(j.t*10)/10,j:j.jammed?1:0}:0;any=true}
    for(const[i,v]of J.vaults){if(!v.open||G.time-v.at>600)continue;const k=[...v.taken].sort().join()+"|"+(v.boxes||0);if(this.vs.get(i)!==k){this.vs.set(i,k);o.v={i,t:[...v.taken],b:v.boxes||0};any=true;break}}
    const w=[],s=[];for(const[i,t]of J.robbed)if(G.time-t<600)w.push(i);for(const[i,q]of J.safes)if(G.time-q.at<600)s.push(i);const wk=w+"|"+s;if(wk!==this.wk){this.wk=wk;if(w.length+s.length){o.w=w.slice(-6);o.s=s.slice(-6);any=true}}
    const a=G.heist?.alarm;if(!a)this.al=0;else if(this.al!==a.s.id){this.al=a.s.id;o.a={i:a.s.id,l:a.level,t:Math.round(a.t*10)/10,w:String(a.what).slice(0,40)};any=true}
    if(any)this.send("bk",o);
    // friends with a gun keep the staff here off the alarm as well, and who is wanted beside me gets me wanted too
    const run=!!J.run49;for(const p of L){if(IN&&(IN.site.kind==="bank"||IN.site.jewel)&&p.f&F63.armed&&p.last.aim>.3&&this.isIn(p,IN.site))this.guard(IN,p);const was=this.lv.get(p.n)||0,l=p.last.w|0;this.lv.set(p.n,l);if(l>was&&l>(G.wanted?.level||0)&&(run||this.N.ride63?.n===p.n)&&Math.hypot(p.x-m.x,p.z-m.z)<70)G.wanted.setLevel(l,"The police are after you and "+p.name)}}
  guard(IN,p){const H=this.G.heist,h=p.last.ay??p.h;for(const q of H.people(IN)){if(q.dead||q.gone||(q.guard&&q.hostile48))continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d>10.5||Math.abs(wrap63(Math.atan2(dz,dx)-h))>(d<3.2?1.05:.58))continue;H.watch=H.watch.filter(w=>w.a!==q);q.cowedT=Math.max(q.cowedT||0,14);q.leaving=false}}
  state(p,d){const G=this.G,J=this.J,m=this.N.me;if(!J)return;const was=this.jobs.get(p.n);
    if(d.j&&Number.isFinite(d.j.i+d.j.d+d.j.t)){const q=this.site(d.j.i);if(q){this.jobs.set(p.n,{...d.j,at:performance.now(),name:p.name});const IN=G.interiors.built.get(q.id);if(IN)IN.robbedAt=G.time;if(d.j.j&&!was?.j&&m.inside===q.id)G.hud?.banner?.("THE DRILL IS STUCK   /   "+p.name+" needs a hand at the vault","pursuit",4)}}else if(d.j===0)this.jobs.delete(p.n);
    if(d.v&&Array.isArray(d.v.t)){const s=this.site(d.v.i);if(s?.kind==="bank"){let v=J.vaultState(s.id);if(!v){v={at:G.time,open:true,taken:new Set,boxes:0};J.vaults.set(s.id,v);J.cracked.set(s.id,G.time);if(J.job?.kind==="vault"&&J.job.site===s){J.ensureDrillMesh(J.job.IN,false,false);J.job=null}if(this.near(s,60)){if(was?.m==="blast")this.boom(s,s.plan.bank.vault);G.hud?.banner?.("VAULT OPEN   /   "+p.name+" is through","clear",4)}}for(const t of d.v.t)v.taken.add(t|0);v.boxes=Math.max(v.boxes||0,d.v.b|0);this.vs.set(s.id,[...v.taken].sort().join()+"|"+v.boxes)}}
    if(Array.isArray(d.w))for(const i of d.w)if(!(G.time-(J.robbed.get(i)??-1e9)<600))J.robbed.set(i,G.time);if(Array.isArray(d.s))for(const i of d.s)if(!(G.time-(J.safes.get(i)?.at??-1e9)<600)){J.safes.set(i,{at:G.time});const s=this.site(i);if(s&&was?.m==="blast"&&this.near(s,60)&&s.plan?.bank)this.boom(s,J.safeSpot({plan:s.plan,site:s}))}
    if(d.w||d.s){const w=[],s=[];for(const[i,t]of J.robbed)if(G.time-t<600)w.push(i);for(const[i,q]of J.safes)if(G.time-q.at<600)s.push(i);this.wk=w+"|"+s}
    if(d.a&&!G.heist.alarm){const s=this.site(d.a.i);if(s&&this.near(s,90)){this.al=s.id;const IN=G.interiors.built.get(s.id)||{site:s,plan:s.plan};G.heist.raise(IN,clamp63(d.a.l|0,2,5),String(d.a.w||"alarm"));if(G.heist.alarm)G.heist.alarm.t=clamp63(+d.a.t||30,2,60)}}}
  boom(s,q){const[x,z]=this.G.interiors.toWorld(s,q.x,q.y),y=(this.G.interiors.built.get(s.id)?.floor0??s.base)+1;this.G.audio?.explosion?.(x,y,z,.95);this.G.fireFx?.explosion?.(x,y,z,.53,"rocket")}
  // money: my haul goes out, theirs comes in
  take(s,cash,k){if(this.echo||!this.N.world||!(cash>0)||!this.mates().length)return;this.send("bt",{i:s.id,s:Math.round(cash*100)/100,k})}
  share(p,d){const s=this.site(d.i),J=this.J,m=this.N.me,G=this.G;if(!s||!J||!Number.isFinite(d.s)||d.s<=0||m.hp<=0||!(this.near(s)||this.N.ride63?.n===p.n))return;const c=Math.min(3e4,d.s);this.echo=true;try{m.cash=Math.round((He(m)+c)*100)/100;if(s.kind==="bank")bankScore49(J,s,c,["window","safe","bag","box"].includes(d.k)?d.k:"window");else shop64(G,s,c,d.k==="jewel",false);if(d.k==="shop")G.interiors.rob?.robbed?.set(s.id,G.time);G.save&&(G.save.dirty=true)}finally{this.echo=false}this.N.toast(p.name+" "+({window:"emptied the till",safe:"cleared the safe",bag:"filled a bag",box:"opened a box",jewel:"cleared a case"}[d.k]||"took the till")+" · +"+vn(c)+" each",3)}
  prompt(IN,m){const J=this.J;if(J.job||IN.site.kind!=="bank")return null;for(const[n,q]of this.jobs)if(q.i===IN.site.id&&(q.k==="vault"||q.k==="safe")){if(!J.spots(IN,m)?.[q.k])continue;if(q.j)return{text:"Get "+q.name+"’s drill going again",act:"crew63",n,site:IN.site};return{text:q.name+" · "+(q.m==="blast"?"stand clear":q.k==="vault"?"drilling":"cracking the safe")+" "+Math.round(q.t/q.d*100)+"%",act:"none",busy:true,site:IN.site}}return null}
  fix(t){const q=this.jobs.get(t.n);if(!q)return true;q.j=0;this.N.ev("bf",{i:q.i},[t.n],"p");this.G.audio?.shot?.("metal",this.N.me.x,this.N.me.z,.55);this.N.toast("Drill running again. Keep them back!");return true}
  over(r,ok,bonus=0){const c=this.N.play.cur;if(c?.K instanceof Bank63&&r&&!r.shop64)c.K.done(c,ok,Math.round(r.sum),ok?Math.round(bonus):0)}
};
// the same as a game: the lead picks the bank, everybody stands outside it
var Bank63=class{
  constructor(Y){this.Y=Y;this.N=Y.N;this.G=Y.G;this.cat="job";this.lead0=2600;Y.runs.set("bank",this);this.N.hear("bo",(p,d)=>{const c=this.on();if(c&&d){c.fin.set(p.n,{ok:!!d.ok,s:d.s|0,b:d.b|0});if(!c.shown)this.N.ui.note(p.name+(d.ok?" got away with it":" is out"));this.check(c)}})}
  on(){const c=this.Y.cur;return c&&c.K===this?c:null}
  site(g){return this.G.interiors?.byId.get(+String(g).split(":")[1])}
  title(g){return"Bank job: "+(this.site(g)?.name||"the bank")}
  items(){const m=this.N.me,I=this.G.interiors;if(!I?.ready)return[];return I.sites.filter(s=>s.kind==="bank").map(s=>[Math.hypot(s.dx-m.x,s.dz-m.z),s]).sort((a,b)=>a[0]-b[0]).map(([d,s])=>({g:"bank:"+s.id,name:s.name||"The bank",sub:mm63(d)+" · vault, safe and tills, everyone gets the haul",tag:"Together"}))}
  async run(c){const G=this.G,m=this.N.me,B=G.brothers,s=this.site(c.g),J=G.interiors?.bankJobs;c.fin=new Map;if(!s||!J)return false;
    if(m.vehicle){const v=B.vehicleOf(m);m.vehicle=null;if(v){v.player=false;v.sp=0}}for(const k of["vaults","cracked","robbed","safes"])J[k].delete(s.id);J.job=null;J.run49=null;this.N.crew.vs.delete(s.id);
    const i=c.who.indexOf(c.me),l=(i-(c.who.length-1)/2)*1.7,ox=-s.ay[0],oz=-s.ay[1],d=7.5;G.teleport(s.dx+ox*d+s.ax[0]*l,s.dz+oz*d+s.ax[1]*l,Math.atan2(-oz,-ox));await Zed63.prototype.ground.call(this,c);if(this.Y.cur!==c)return true;
    if(c.drv===c.me)this.car(s,ox,oz);if(!G.combat.weapon(B.active))G.combat.select?.("pistol");this.Y.ready();return true}
  // something with room for the crew, parked near the door
  car(s,ox,oz){const G=this.G,T=G.tiles;for(const d of[13,16,10,20,24])for(const l of[0,7,-7,13,-13]){const x=s.dx+ox*d+s.ax[0]*l,z=s.dz+oz*d+s.ax[1]*l;if(T.insideBuilding?.(x,z)||!T.bodyClear(x,z,2.4))continue;const y=T.ground(x,z,s.base+1);if(y==null||Math.abs(y-s.base)>1.6)continue;const v=G.traffic.add({id:"crew-"+Date.now(),kind:"parked",model:Os.rangerover?"rangerover":"saloon",paint:0x16181b,x,y,z,heading:Math.atan2(s.ax[1],s.ax[0]),parked:true,free:true});if(v)v.keep=true;return}}
  tick(c){if(c.go&&!c.told&&this.N.L.now()>=c.go){c.told=true;this.G.hud?.banner?.("BANK JOB   /   In, empty it, get away together","clear",4)}if(!c.told||c.fin.has(c.me))return;const m=this.N.me;if(m.hp<=0||this.G.wanted?.holding?.()){this.done(c,false,0,0)}}
  done(c,ok,s,b){if(c.fin.has(c.me))return;c.fin.set(c.me,{ok,s,b});this.N.ev("bo",{ok:ok?1:0,s,b},null,"g");if(!this.check(c)&&ok)this.N.toast("You are clear. Waiting for the others",4)}
  left(c){this.check(c)}
  check(c){if(c.shown||!c.fin.has(c.me)||this.Y.others.some(n=>!c.fin.has(n)))return false;c.shown=true;const L=[...c.fin].map(([n,f])=>({n,f,name:n===c.me?this.N.name:c.names[n]})),ok=L.filter(x=>x.f.ok).length,top=Math.max(0,...L.map(x=>x.f.s));this.N.ui.result({title:ok===L.length?"Clean getaway":ok?"Some of you got away":"The job went wrong",sub:this.title(c.g)+" · haul "+vn(top),rows:L.map(x=>[x.name,x.f.ok?"Got away":"Caught",vn(x.f.s+x.f.b)]),again:c.g});return true}
  stop(c){}
};
