// 1.8.96: games together. The lead picks, everybody says yes or no, all start at the same moment. Races share one grid; see also netz63.js
const mm63=(n)=>n<950?Math.round(n/10)*10+" m":(n/1609.34).toFixed(1)+" miles";
const CATS63=[["race","Races"],["track","Karts, F1 and scrambles"],["zed","Zombies"],["job","Robberies"],["war","Shootouts and plane drops"],["more","Score battles"]];
var Play63=class{
  constructor(N){this.N=N;N.play=this;this.G=N.G;this.cat="race";this.filter="near";this.cur=null;this.runs=new Map;this.want=null;
    N.hear("want",(p,d)=>{if(N.party?.lead&&p.mate&&d&&typeof d.g==="string"&&this.known(d.g))N.ui.pop("gw"+p.n,{title:p.name,text:"suggests "+this.title(d.g),yes:"Pick it",no:"Not now",ms:20e3,go:y=>y&&this.pick(d.g,d.a)})});
    N.hear("rdy",(p,d)=>{const c=this.cur;if(!c||c.id!==d?.id)return;c.rdy.add(p.n);this.poll()});N.hear("at",(p,d)=>{const c=this.cur;if(c&&c.id===d?.id&&p.n===c.host&&Number.isFinite(d.at))c.go=clamp63(d.at,N.L.now()-2e4,N.L.now()+3e4)});new Race63(this);new Zed63(this);new Bank63(this);new Score63(this);new Ship63(this);new Drop63(this);new Bus63(this);new Works63(this);new Crew63(N)}
  // ---- what there is to play. Every kind has: items(), run(cur) and, if it needs it, more
  kind(g){return this.runs.get(String(g).split(":")[0])}
  known(g){return!!this.kind(g)}
  title(g){try{return this.kind(g)?.title(g)||"a game"}catch{return"a game"}}
  menu(U){const N=this.N,on=N.L.st==="on",lead=!N.party||N.party.lead,n=N.party?.who.length||1,q=N.prop,boss=N.party?.who.find(o=>o.lead)?.name;let h="";
    if(q)h='<div class="r63 ask"><span><b>'+esc63(this.title(q.g))+"</b><small>"+esc63(q.by)+" picked this · "+q.yes.length+" of "+q.of+" said yes</small></span>"+(lead?'<button class="go63" data-k="gonow">Start now</button><button data-k="gcancel">Cancel</button>':q.you===1?'<b>You are in</b><button data-k="gans" data-a="0">Leave it</button>':'<button class="go63" data-k="gans" data-a="1">Accept</button><button data-k="gans" data-a="0">No thanks</button>')+"</div>";
    if(this.cur)h+='<div class="r63 ask"><span><b>'+esc63(this.title(this.cur.g))+"</b><small>Playing now</small></span><button data-k='gquit'>Leave the game</button></div>";
    const items=[];for(const k of new Set(this.runs.values()))if(k.cat===this.cat||k.cats?.includes(this.cat))items.push(...k.items(this.cat));
    h+='<div class="cat63">'+CATS63.filter(c=>[...this.runs.values()].some(k=>k.cat===c[0]||k.cats?.includes(c[0]))).map(c=>'<button data-k="gcat" data-a="'+c[0]+'" class="'+(this.cat===c[0]?"go63":"")+'">'+c[1]+"</button>").join("")+"</div>";
    h+='<p class="lead63">'+(!on?"Go online first. Then pick any game here and your friends get an invite.":lead?n>1?"You are the lead. Pick a game and your group gets an invite.":"Pick a game. Friends in your group get an invite and you all start together.":esc63(boss||"The lead")+" picks the game. Tap one to suggest it.")+"</p>";
    return h+'<div class="games63">'+items.map(i=>'<button data-k="gpick" data-a="'+esc63(i.g)+'"'+(on&&!this.cur?"":" disabled")+"><b>"+esc63(i.name)+"</b><small>"+esc63(i.sub||"")+"</small>"+(i.tag?"<em>"+esc63(i.tag)+"</em>":"")+"</button>").join("")+"</div>"}
  tap(k,a,U){const N=this.N;switch(k){case"gcat":this.cat=a;return true;case"gpick":{if(N.party&&!N.party.lead){N.ev("want",{g:a},[N.party.who.find(o=>o.lead)?.n],"p");U.msg="Suggested to the lead";return true}const no=this.blocked(a);if(no){U.msg=no;return true}this.pick(a);U.msg=N.party?.who.length>1?"Invite sent. Waiting for your group":"";return true}case"gans":this.answer(a==="1");return true;case"gonow":N.say("go");return true;case"gcancel":N.say("cancel");return true;case"gquit":this.quit();return true}return false}
  pick(g,a){const x=a??this.kind(g)?.args?.(g)??null;this.N.say("pick",{g,a:x})}
  answer(y){const q=this.N.prop;if(!q)return;if(y){const no=this.blocked(q.g);if(no){this.N.toast(no);y=false}}q.you=y?1:-1;this.N.say("ans",{id:q.id,yes:y?1:0});this.N.ui.unpop("g"+q.id);if(y&&this.N.ui.el)this.N.ui.draw(true)}
  // something of one's own that has to be finished first
  blocked(k){const g=this.G,m=g.brothers.me,O=g.outbreak,over=!!this.cur?.shown,zed=O?.active&&O.over;if(over&&this.cur.K.clean)return null;if(zed)return k==="swarm"||k==="open"?null:"Press \"Back to the open world\" first";if(this.cur&&!over)return"Finish the game you are in first";if(O?.active||g.fight28||g.royale?.active||g.stadium?.active||g.shipment?.active||g.duty34||!over&&(g.karting?.session||g.racing?.race))return"Finish your own game first";if(m.inside)return"Go outside first";if(m.hp<=0)return"Get back on your feet first";if((g.wanted?.level||0)>0||g.wanted?.holding?.())return"Lose the police first";if(g.flight?.active||g.parachute?.state||g.drone?.active)return"Land first";return null}
  proposal(q){const N=this.N,id="g"+q.id;if(q.you===0&&!N.party?.lead){if(!N.ui.pops.has(id))N.ui.pop(id,{title:this.title(q.g),text:q.by+" picked this for everyone",yes:"Accept",no:"No thanks",ms:q.ms,go:y=>this.answer(y)})}else N.ui.unpop(id)}
  propEnd(m){const N=this.N;N.ui.unpop("g"+m.id);if(m.why==="no")N.toast(N.party?.lead?"Nobody wanted to play that":"No game this time");else if(m.why==="cancel"&&!N.party?.lead)N.toast("The lead called it off");else if(m.why==="time")N.toast("Nobody answered in time")}
  status(){const q=this.N.prop;if(q)return this.title(q.g)+": "+q.yes.length+" of "+q.of+" said yes";return""}
  // ---- everybody starts
  begin(m){const N=this.N,K=this.kind(m.g);if(this.cur)this.stop();N.ui.unpop("g"+m.id);if(!K){N.toast("This phone doesn't know that game. Update the game");N.say("gleave");return}const no=this.blocked(m.g);if(no){N.toast(no);N.say("gleave");return}
    N.ui.shut();N.ui.quick(false);if(N.ride63)N.getOut();const c=this.cur={id:m.id,g:m.g,a:m.a,seed:m.seed,at:m.at,host:m.host,drv:m.host,who:m.who.slice(),me:N.world?.you,rdy:new Set,go:0,K,t:0,out:new Set};N.game=c;c.names=Object.fromEntries(c.who.map(n=>[n,n===c.me?N.name:N.nameOf(n)]));this.G.hud?.banner?.(this.title(m.g),"clear",2.6);
    Promise.resolve().then(()=>K.run(c)).then(ok=>{if(ok===false&&this.cur===c)this.quit("The game could not start here")},e=>{console.warn("net game",e);if(this.cur===c)this.quit("The game could not start here")})}
  amHost(){return!!this.cur&&this.cur.host===this.N.world?.you}
  get others(){const c=this.cur;return c?c.who.filter(n=>n!==c.me&&!c.out.has(n)):[]}
  // this phone has loaded; once all have (or after a while) the host gives the starting time on the shared clock
  ready(){const c=this.cur;if(!c||c.mine)return;c.mine=true;c.rdy.add(c.me);c.rT=performance.now();this.N.ev("rdy",{id:c.id},null,"g");this.poll()}
  poll(){const c=this.cur;if(!c||c.go||!this.amHost()||!c.mine)return;const all=c.who.every(n=>c.rdy.has(n)||c.out.has(n)||this.N.peers.get(n)?.lost);if(!all&&performance.now()-c.rT<25e3)return;c.go=this.N.L.now()+(c.K.lead0??4600);this.N.ev("at",{id:c.id,at:c.go},null,"g")}
  left(m){const c=this.cur;if(!c||c.id!==m.id)return;c.out.add(m.n);this.N.ui.note(m.name+" left the game");c.K.left?.(c,m.n);this.poll()}
  gone(n){const c=this.cur;if(c&&c.who.includes(n)&&!c.out.has(n)){c.out.add(n);c.K.left?.(c,n);this.poll()}}
  host(m){const c=this.cur;if(c&&c.id===m.id&&c.host!==m.n){const was=this.amHost();c.host=m.n;if(this.amHost()){c.K.takeOver?.(c);this.poll()}else if(was)c.K.handOver?.(c)}}
  link(s){}
  world(){}
  // the game is over on this phone
  stop(){const c=this.cur;this.N.ui.noResult?.();if(!c)return;this.cur=null;this.N.game=null;this.N.envT=0;try{c.K.stop?.(c)}catch(e){console.warn(e)}}
  quit(t){const c=this.cur;if(!c)return;this.stop();this.N.say("gleave");if(t)this.N.toast(t);this.N.ui.draw()}
  // the same game once more: the lead invites the group again, anybody else suggests it
  again(){const g=this.cur?.g,N=this.N;if(!g)return false;this.quit();if(!N.party||N.party.lead){this.pick(g);if((N.party?.who.length||1)>1)N.toast("Invite sent")}else{N.ev("want",{g},[N.party.who.find(o=>o.lead)?.n],"p");N.toast("Suggested to the lead")}return true}
  update(dt){const c=this.cur;if(!c)return;c.t+=dt;if(!c.go&&c.mine&&(this.pT=(this.pT||0)-dt)<=0){this.pT=1;this.poll()}c.K.tick?.(c,dt)}
};
function rng63(s){let a=s>>>0||1;return()=>{a|=0;a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function shuf63(l,r){l=l.slice();for(let i=l.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l}

// ---- racing: friends and rivals on the same grid. Every phone drives its own car, the host drives the rivals for all.
var Race63=class{
  constructor(Y){this.Y=Y;this.N=Y.N;this.G=Y.G;this.cats=["race","track"];this.lead0=5200;for(const k of["race","kart","gp"])Y.runs.set(k,this);const N=this.N;
    N.hear("bots",(p,d)=>{const c=this.on();if(!c||p.n!==c.drv||!d)return;if(Array.isArray(d.l))this.names(c,d.l);if(Array.isArray(d.s))for(const s of d.s){const b=c.bots?.[s[0]];if(b)b.take63(s,d.t)}});
    N.hear("lap",(p,d)=>{const c=this.on(),r=c&&c.row.get(p.n);if(r&&d){r.lap=clamp63(d.l|0,0,99);r.cp=d.c|0}});
    N.hear("fin",(p,d)=>{const c=this.on(),r=c&&c.row.get(p.n);if(!r||!d||!Number.isFinite(d.t)||d.t<5)return;r.done=d.t;r.lap=this.G.racing.race?.V.laps||1;const R=this.G.racing.race;if(R&&R.me.done==null)this.G.hud?.toast?.(p.name+" finished · "+Ll(d.t),2.5);this.check(c)});
    N.hear("bfin",(p,d)=>{const c=this.on();if(!c||p.n!==c.drv||!Array.isArray(d))return;const r=c.bots?.[d[0]]?.row;if(r&&Number.isFinite(d[1]))r.done=d[1]})}
  on(){const c=this.Y.cur;return c&&c.K===this?c:null}
  title(g){const[k,...r]=g.split(":");if(k==="kart")return"Karting: "+(this.G.karting.byId.get(r[0])?.name||"");if(k==="gp")return"Grand Prix";return this.G.racing.find(r.join(":"))?.name||"A race"}
  items(cat){const g=this.G,m=g.brothers.me;if(cat==="track"){const l=[...g.karting.list().map(k=>({g:"kart:"+k.id,name:"Karting: "+k.name,sub:"Eight karts · "+k.laps+" laps"+(k.indoor?" · indoors":""),tag:"Together"})),{g:"gp",name:"Grand Prix",sub:"Formula One, eight on the grid",tag:"Together"}];for(const v of g.racing.all())if(v.mx)l.push(this.item(v,m));return l}
    return g.racing.all().filter(v=>!v.mx&&!v.kart&&!v.gp&&v.type!=="timeattack"&&!v.custom).map(v=>this.item(v,m)).sort((a,b)=>a.q-b.q)}
  item(v,m){const g=this.G,ty=g.racing.typeOf(v),q=Math.hypot(v.X[v.start]-m.x,v.Z[v.start]-m.z),L=v.total||v.length||0;return{g:"race:"+g.racing.key(v),name:v.name,q,sub:(ty==="drag"?"Quarter mile":ty==="p2p"?"Any route you like · "+(v.crow/1609.34).toFixed(1)+" miles":v.loop?v.laps+" laps of "+(L/1609.34).toFixed(1)+" miles":(L/1609.34).toFixed(1)+" miles")+" · starts "+mm63(q)+" away",tag:"Together"}}
  async run(c){const g=this.G,R=g.racing,[k,...r]=c.g.split(":");c.row=new Map;c.bots=[];{const m=g.brothers.me,v=g.brothers.vehicleOf(m),bike=v&&/dirtbike|pitbike/.test(v.model),mx=r[0]==="mx";if(v&&(k!=="race"||bike!==mx)){m.vehicle=null;v.player=false;v.sp=0}}
    if(k==="kart"){const t=g.karting.byId.get(r[0]);if(!t)return false;const m=g.brothers.me;m.cash=(m.cash??0)+t.price;await g.karting.quick(r[0])}else if(k==="gp")await g.circuit.quick();else{const id=r.join(":"),t0=performance.now();while(!R.find(id)&&performance.now()-t0<2e4)await new Promise(f=>setTimeout(f,300));if(!R.find(id))return false;await R.quickStart(id,"porsche911")}
    const t0=performance.now();while(!R.race&&performance.now()-t0<4e4&&this.Y.cur===c)await new Promise(f=>setTimeout(f,150));return!!R.race}
  // called as soon as the ordinary race stands on the grid: friends take their places, the rest are rivals driven by the host
  grid(){const c=this.on(),R=this.G.racing,S=R.race;if(!c||!S||c.set)return;c.set=true;S.net63=c;const V=S.V,g=this.G,rnd=rng63(c.seed),pl=c.who.filter(n=>!c.out.has(n)).sort((a,b)=>a-b),ty=R.typeOf(V),max=V.kart||V.gp?8:ty==="drag"?Math.max(2,pl.length):6,total=Math.max(pl.length,Math.min(max,V.grid.length)),slots=Array.from({length:total},(_,i)=>this.slot(V,i)),order=pl.length>=total?shuf63([...slots.keys()],rnd):this.mix(total,pl.length,rnd);
    const put=(v,i,row)=>{const s=slots[i];R.placeCar(v,s[0],s[1],s[2],V.kart||V.town?V.Y[s[3]]:null);row.i=s[3];row.lap=row.cp=0;row.done=null;row.slot=i};
    const me=S.me,ai=S.racers.filter(x=>!x.player);put(me.v,order[pl.indexOf(c.me)],me);g.brothers.cam.yaw=me.v.heading+PI63;S.px=me.v.x;S.pz=me.v.z;c.row.set(c.me,me);
    for(const n of pl)if(n!==c.me){const p=this.N.peers.get(n);const row={v:this.stand(p,slots[order[pl.indexOf(n)]]),player:false,net63:n,name:c.names[n],model:p?.spec?.model||"porsche911",i:slots[order[pl.indexOf(n)]][3],lap:0,cp:0,done:null,grip:1,skill:1,pace:1,lat:0,latT:0,off:0,brkF:0,nitro:0,keep:true};c.row.set(n,row)}
    const free=slots.map((_,i)=>i).filter(i=>!order.slice(0,pl.length).includes(i)),keep=ai.slice(0,free.length);for(const x of ai.slice(keep.length))g.traffic.remove(x.v);
    if(c.drv===c.me){const nm=new Set(Object.values(c.names).map(n=>n.toLowerCase())),ex=["Jas","Kayla","Reece","Tom","Ada","Nia","Dev","Ellis","Priya","Marcus","Shan","Callum","Bea","Yusuf","Lena"];for(const x of keep){let k=0;while(nm.has(String(x.name).toLowerCase())&&k<ex.length)x.name=ex[k++];nm.add(String(x.name).toLowerCase())}keep.forEach((x,i)=>{put(x.v,free[i],x);x.bot63=i});c.ai=keep;this.tellBots(c)}else{for(const x of keep)g.traffic.remove(x.v);c.free=free;c.slots=slots}
    S.racers=[me,...[...c.row.values()].filter(x=>x!==me),...(c.ai||[])];S.ranked=null;S.t=-6;c.hold=true;this.Y.ready()}
  // friends spread over the grid, not all in front
  mix(total,n,r){const a=shuf63(Array.from({length:total},(_,i)=>i),r);return a}
  slot(V,i){const s=V.grid[i];if(s)return s;const n=V.grid.length,b=V.grid[Math.max(0,n-2+(i-n)%2)],k=1+Math.floor((i-n)/2),h=b[2];return[b[0]-Math.cos(h)*7.5*k,b[1]-Math.sin(h)*7.5*k,h,Math.max(0,b[3]-Math.round(7.5*k/4))]}
  // until the first packet of a friend's car arrives there has to be something in the row
  stand(p,s){return p?.car||{id:"net-none",x:s[0],y:0,z:s[1],heading:s[2],sp:0,v:0,model:"porsche911",paint:0x888888,def:Os.porsche911,ph:{vx:0,vz:0,w:0},hidden:true,dead:false}}
  tellBots(c){this.N.ev("bots",{l:c.ai.map(x=>[x.name,x.v.model,x.v.paint,x.v.livery??0,x.v.skin||"",x.slot,typeof x.v.tune==="string"?x.v.tune:""])},null,"g")}
  names(c,l){const S=this.G.racing.race;if(!S||c.bots.length||c.drv===c.me){if(!S)c.late=l;return}l.slice(0,8).forEach((b,i)=>{if(!Os[b[1]])return;const s=c.slots?.[b[5]]||S.V.grid[0],p=new Peer63(this.N,{n:100+i,name:String(b[0]).slice(0,20)});p.spec={model:b[1],paint:b[2]|0,livery:b[3]||undefined,skin:b[4]||undefined,tune:b[6]||undefined};const row={v:this.stand(null,s),player:false,net63:100+i,bot:true,name:p.name,model:b[1],i:s[3],lap:0,cp:0,done:null,grip:1,skill:1,pace:1,lat:0,latT:0,off:0,brkF:0,nitro:0,keep:true};
      p.row=row;p.take63=(q,t)=>{const l=p.last,x=q[1]/20,z=q[2]/20;if(l&&t<=l.t)return;const s={k:1,t,at:performance.now(),x,z,y:q[3]/20,h:q[4]/1e3,vx:q[5]/50,vz:q[6]/50,yr:q[7]/500,v:q[8]/50,st:q[9]/100,pt:q[10]/200,rl:q[11]/200,f:F63.light|(q[12]&1?F63.brake:0)|(q[12]&2?F63.boost:0)|F63.vis,dm:[0,0,0,0],hp:100,w:0};if([x,z,s.y,s.h,s.vx,s.vz].some(n=>!Number.isFinite(n)))return;p.S.push(s);if(p.S.length>6)p.S.shift();p.last=s};
      c.bots.push(p);S.racers.push(row)})}
  // the race clock is the shared clock, so a time is the same time on every phone
  clock(t,dt){const c=this.on();if(!c)return t+dt;if(!c.go)return-6;return(this.N.L.now()-c.go)/1000}
  // a friend's car or a rival on this phone: only its place on the lap has to be worked out
  follow(R,x,V,dt){const c=this.on(),b=x.bot,p=b?c.bots.find(q=>q.row===x):this.N.peers.get(x.net63);if(!p||(!b&&c.out.has(x.net63))){x.dnf=true;return}if(p.car)x.v=p.car;if(x.done!=null)return;const k=x.i,m=d3(V,x.i,p.x,p.z,60);if(p.k===K63.drive&&m.d<120){x.i=m.i;x.off=m.d;const l=x.lap;if(b)R.lapCheck(V,x,k);else if(V.loop){x.i>V.n*.4&&x.i<V.n*.6&&(x.half=true);if(x.half&&k>V.n*.8&&x.i<V.n*.2){x.half=false;x.lap=Math.min(V.laps-1,l+1)}}}}
  // my own finish: tell the others, wait for the friends still driving
  mine(R,S){const c=this.on();if(!c)return R.finish();this.N.ev("fin",{t:Math.round(S.me.done*1000)/1000},null,"g");c.fT=performance.now();const l=S.racers.filter(x=>!x.dnf&&x.done!=null&&x.done<S.me.done).length+1;if(!this.check(c))this.G.hud?.toast?.("You finished "+["first","second","third","fourth","fifth","sixth","seventh","eighth"][l-1]+" · waiting for the others",5)}
  check(c){const R=this.G.racing,S=R.race;if(!S||S.me.done==null||c.shown)return false;const wait=[...c.row.values()].some(x=>x.net63&&x.done==null&&!x.dnf&&!c.out.has(x.net63));if(wait&&performance.now()-c.fT<6e4)return false;c.shown=true;R.finish();return true}
  tick(c,dt){const S=this.G.racing.race;if(!S){if(c.set)this.Y.quit();return}if(c.late){const l=c.late;c.late=null;this.names(c,l)}for(const b of c.bots){b.step(dt);if(b.last&&b.row.done==null&&!b.row.dnf&&performance.now()-b.last.at>9e3){b.row.dnf=true;b.dropCar()}}if(c.fT&&!c.shown&&(this.cT=(this.cT||0)-dt)<=0){this.cT=.5;this.check(c)}
    if(c.ai&&c.drv===c.me&&(this.bT=(this.bT||0)-dt)<=0){this.bT=.1;const r=Math.round,s=[];c.ai.forEach((x,i)=>{const v=x.v,p=v.ph||{vx:0,vz:0,w:0};if(x.done!=null&&!x.told){x.told=1;this.N.ev("bfin",[i,Math.round(x.done*1000)/1000],null,"g")}if(v.dead||x.dnf)return;s.push([i,r(v.x*20),r(v.z*20),r((v.y||0)*20),r(wrap63(v.heading)*1e3),r(p.vx*50),r(p.vz*50),r((p.w||0)*500),r((v.sp||0)*50),r((v.steerVis||0)*100),r((v.pitch||0)*200),r((v.roll||0)*200),(v.brake?1:0)|(v.boost>.3?2:0)])});if(s.length)this.N.ev("bots",{t:Math.round(this.N.L.now()),s},null,"g")}
    if(c.lapS!==S.me.lap+":"+S.me.cp){c.lapS=S.me.lap+":"+S.me.cp;this.N.ev("lap",{l:S.me.lap,c:S.me.cp},null,"g")}}
  left(c,n){const x=c.row?.get(n);if(x&&x.done==null)x.dnf=true;if(n===c.drv)this.takeOver(c);this.check(c)}
  // whoever drives the rivals has left: they are out. (If that phone is only quiet for a moment, it goes on driving them)
  takeOver(c){if(!c.out.has(c.drv))return;if(!c.set){if(this.Y.amHost())c.drv=c.me;return}if(!c.ai){for(const b of c.bots){if(b.row.done==null)b.row.dnf=true;b.dropCar()}c.bots.length=0;c.ai=[]}}
  stop(c){for(const b of c.bots||[])b.gone();const S=this.G.racing.race;if(S?.net63===c){for(const x of S.racers)if(x.net63)x.keep=true;S.net63=null;this.G.racing.end("done")}}
};
