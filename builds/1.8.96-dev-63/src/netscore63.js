// 1.8.96: the same game at the same time, each on their own phone, everybody's score live on the screen: football, fights, drones, surfing, skating, fishing
const lb63=n=>{const o=Math.round(n*16);return Math.floor(o/16)+" lb "+o%16+" oz"},mmss63=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")},wait63=ms=>new Promise(r=>setTimeout(r,ms));
var Score63=class{
  constructor(Y){this.Y=Y;this.N=Y.N;this.G=Y.G;this.cats=["more"];this.clean=true;this.lead0=4200;const g=this.G;this.kinds={
    foot:{title:()=>"Football",list:()=>[["foot","Football: same match, best result","Everybody plays Green County XI against Atlantic XI"]],cap:900,
      go:()=>{const S=g.stadium;if(S.active)S.exit();S.gate="players";S.open();S.season84=false;S.mode="team";S.side=0;S.minutes=3;S.start();return!!S.m},
      val:()=>{const s=g.stadium.m?.score;return s?(s[0]-s[1])*100+s[0]:null},txt:v=>{const d=Math.round(v/100),f=Math.round(v-d*100);return f+" – "+(f-d)},over:()=>!g.stadium.m||g.stadium.m.over,stop:()=>g.stadium.active&&g.stadium.exit()},
    bout:{title:k=>"Fight: "+(card28[k]?.[0]||""),list:()=>card28.map((c,i)=>["bout:"+i,"Fight "+c[0],c[3]+" · who beats them fastest?"]),cap:200,
      go:k=>{if(g.fight28)return false;liveFight28=g.fight28=new Fight28(g,k|0);return true},
      val:()=>{const b=g.fight28?.b;if(!b)return null;return b.ended&&b.win?3000-Math.round(b.time*10):Math.round(100-b.q.hp)},txt:v=>v>1000?"Won in "+((3000-v)/10).toFixed(1)+" s":v+"% done",over:()=>!g.fight28?.b||g.fight28.b.ended,stop:()=>g.fight28?.leave?.()},
    drone:{title:k=>"Drone race: "+(g.droneRace.find(k)?.name||""),list:()=>g.droneRace.courses().map(c=>["drone:"+c.id,"Drone: "+c.name,"Fastest round the gates wins"]),cap:420,
      go:async k=>{const m=g.brothers.me;if(!g.drone.kit()){g.drone.give(m);this.lent="drone"}await g.droneRace.start(k);return!!g.droneRace.race},
      val:()=>{const r=g.droneRace.race;return r?r.done!=null?1e5-Math.round(r.done*100):r.passed.length:null},txt:v=>v>1e4?((1e5-v)/100).toFixed(2)+" s":"Gate "+v,over:()=>!g.droneRace.race||g.droneRace.race.done!=null,stop:()=>g.droneRace.race&&g.droneRace.end("done")},
    surf:{title:()=>"Surfing",list:()=>[["surf","Surf battle","Sonning beach · most points in 3 minutes"]],secs:180,prep:()=>this.quick("surf_short",()=>g.boards.riding),val:c=>Math.round(g.boards.score-c.base),base:()=>g.boards.score,txt:v=>v+" pts",stop:()=>g.boards.mode&&g.boards.putDown()},
    skate:{title:()=>"Skating",list:()=>[["skate","Skate battle","Sonning Bay Skatepark · most points in 2 minutes"]],secs:120,prep:()=>this.quick("skate_radical",()=>g.boards.mode==="skate"),val:c=>Math.round(g.boards.score-c.base),base:()=>g.boards.score,txt:v=>v+" pts",stop:()=>g.boards.mode&&g.boards.putDown()},
    fish:{title:()=>"Fishing match",list:()=>[["fish","Fishing match","South Lake · heaviest catch in 6 minutes"]],secs:360,prep:c=>this.lake(c),val:c=>Math.round((c.lb||0)*100),txt:v=>v?lb63(v/100):"Nothing yet",stop:()=>{g.fishing.active&&g.fishing.stop()}}};
    for(const k in this.kinds)Y.runs.set(k,this);
    this.N.hear("sv",(p,d)=>{const c=this.on(),r=c&&c.row.get(p.n);if(!r||!d||!Number.isFinite(d.v))return;r.v=d.v;if(d.o&&!r.over){r.over=true;if(!c.shown)this.N.ui.note(p.name+": "+this.kd(c).txt(d.v))}this.dirty=true;this.check(c)})}
  on(){const c=this.Y.cur;return c&&c.K===this?c:null}
  kd(c){return this.kinds[c.g.split(":")[0]]}
  arg(g){return String(g).split(":").slice(1).join(":")}
  title(g){return this.kinds[String(g).split(":")[0]]?.title(this.arg(g))||"A game"}
  items(){return Object.values(this.kinds).flatMap(k=>{try{return k.list()}catch{return[]}}).map(([g,name,sub])=>({g,name,sub,tag:"Live scores"}))}
  // one of the Quick Play starts: wait until it has really begun
  async quick(id,ok){const g=this.G;launch84(g,id);const t=performance.now();while(!ok()){await wait63(150);if(performance.now()-t>22e3||!g.launch84&&performance.now()-t>1500&&!ok())return ok()}return true}
  async lake(c){const g=this.G,F=g.fishing,m=g.brothers.me;let L=F.lakes.get("southlake");if(!L){F.loading.has("southlake")||await F.load("southlake");for(let i=0;i<60&&!(L=F.lakes.get("southlake"));i++)await wait63(100)}if(!L)return false;const pegs=L.pegs.slice().sort((a,b)=>a.n-b.n),i=c.who.slice().sort((a,b)=>a-b).indexOf(c.me),p=pegs[(2+i)%pegs.length];
    const k=F.kit(m);if(!Object.keys(k.rods).length){k.rods.float={rig:true,wear:0};this.lent="rod"}if(!k.bait.maggots)k.bait.maggots=20;g.teleport(p.x-Math.cos(p.heading)*1.2,p.z-Math.sin(p.heading)*1.2,p.heading);const t=performance.now();while(g._needGround||performance.now()-t<900){await wait63(150);if(performance.now()-t>20e3)break}
    if(this.on()!==c)return false;c.lb=0;c.n=0;if(!F.landed63){const f=F.landed;F.landed63=true;F.landed=function(){const r=f.apply(this,arguments),k=P.net63.play.kind("fish"),q=k.on();if(q&&q.g==="fish"&&q.live&&this.caught){q.lb+=this.caught.lb;q.n++}return r}}F.start(L,p);return F.active}
  async run(c){const K=this.kd(c);c.row=new Map(c.who.map(n=>[n,{n,name:c.names[n],v:null,over:false,me:n===c.me}]));this.dirty=true;const ok=K.prep?await K.prep(c):true;if(this.Y.cur!==c)return true;if(ok===false)return false;this.Y.ready();return true}
  tick(c,dt){const K=this.kd(c),me=c.row.get(c.me),now=this.N.L.now();if(!c.go){this.N.ui.bar(c.mine?"Waiting for the others":"Loading",.0);return}const t=(now-c.go)/1000;
    if(t<0){this.N.ui.bar("Starts in "+Math.ceil(-t),1+t/4.2);return}
    if(!c.live){c.live=true;c.base=K.base?.()??0;this.N.ui.bar("");if(K.go)Promise.resolve(K.go(this.arg(c.g))).then(y=>{if(this.Y.cur!==c)return void K.stop?.(c);c.up=true;if(y===false)this.Y.quit("The game could not start here")},e=>{console.warn("score",e);this.Y.quit("The game could not start here")});else c.up=true;this.G.haptics?.rumble?.(.4,.4,200)}
    if(!c.up)return;const left=(K.secs||K.cap)-t;
    if(!me.over){const v=K.val(c);if(v!=null&&v!==me.v){me.v=v;this.dirty=true}const end=left<=0||K.over?.(c);if(end){me.over=true;me.v??=0;c.sent=-1;this.dirty=true;this.G.haptics?.select?.()}
      if((c.sT=(c.sT||0)-dt)<=0&&(me.v!==c.sent||me.over)){c.sT=.5;c.sent=me.v;this.N.ev("sv",{v:me.v??0,o:me.over?1:0},null,"g")}if(end)this.check(c)}
    if(K.secs&&!c.shown){const s=Math.ceil(left);if(s!==this.sec){this.sec=s;this.dirty=true}}if(left<-25)this.check(c,true);if((this.dirty||!this.el)&&!c.shown)this.board(c,left)}
  rows(c){return[...c.row.values()].filter(r=>r.me||!c.out.has(r.n)||r.over).sort((a,b)=>(b.v??-1e9)-(a.v??-1e9))}
  board(c,left){this.dirty=false;let e=this.el;if(!e){e=this.el=document.createElement("aside");e.id="net63sc";document.body.append(e)}const K=this.kd(c),h=(K.secs?"<h4>"+mmss63(left)+"</h4>":"")+this.rows(c).map(r=>'<p class="'+(r.me?"me":"")+(r.over?" over":"")+'"><b>'+esc63(r.me?"You":r.name)+"</b><span>"+esc63(r.v==null?"…":K.txt(r.v))+"</span></p>").join("");if(e.last!==h){e.last=h;e.innerHTML=h}}
  off(){this.el?.remove();this.el=null}
  check(c,force){if(c.shown)return;const me=c.row.get(c.me);if(!me.over&&!force)return;for(const r of c.row.values())if(!r.over&&!r.me&&c.out.has(r.n))r.over=true;const w=[...c.row.values()].filter(r=>!r.over);if(w.length&&!force){this.N.ui.bar("Waiting for "+w.map(r=>r.name).join(" and "),0);return}
    c.shown=true;this.N.ui.bar("");this.off();const K=this.kd(c),R=this.rows(c),best=R[0]?.v,top=R.filter(r=>r.v===best),won=top.some(r=>r.me)&&R.length>1&&best!=null,m=this.G.brothers.me,cash=won?Math.round(250*R.length/top.length):0;if(cash){m.cash=He(m)+cash;this.G.save?.now?.()}
    this.N.ui.result({title:R.length<2?this.title(c.g):top.length>1?"A draw":won?"You won":(top[0]?.me?"You":top[0]?.name)+" won",sub:this.title(c.g)+(cash?" · "+vn(cash)+" for you":""),rows:R.map((r,i)=>[(i+1)+". "+(r.me?"You":r.name),r.v==null?"No score":K.txt(r.v),""])});if(won)this.G.audio?.raceFinish?.(1)}
  left(c,n){this.dirty=true;this.check(c)}
  stop(c){this.off();this.N.ui.bar("");if(c.live||c.mine)try{this.kd(c).stop?.(c)}catch(e){console.warn(e)}const m=this.G.brothers.me;if(this.lent==="drone")delete m.items?.drone;else if(this.lent==="rod"&&m.items?.fishing)delete m.items.fishing.rods.float;this.lent=null}
};
