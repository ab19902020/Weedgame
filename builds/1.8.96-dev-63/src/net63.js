// 1.8.96: playing online with friends. This file: the line to the server, the shared clock, sending yourself, showing the others.
// netui63.js has the Online window, netgame63.js the games played together. The server and its messages: server/PROTOCOL.md
const NET63_URL="@@NET63@@",NET63_AT="https://raw.githubusercontent.com/ab19902020/Weedgame/main/server/address.json",NK63="greenCounty.net",NS63="greenCounty.net.secret";
const clamp63=(v,a,b)=>v<a?a:v>b?b:v,PI63=Math.PI,esc63=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const N63bus=()=>P.net63.play?.cur?.K;const K63={foot:0,drive:1,ride:2,fly:3,chute:4,bus:5,aboard:6},F63={vis:1,fp:2,run:4,armed:8,swim:16,under:32,dead:64,light:128,brake:256,rev:512,horn:1024,siren:2048,boost:4096,inside:8192,beam:16384,hazard:32768};
// ---- the line: comes back by itself after a drop, a little later each time
var Link63=class{
  constructor(N){this.N=N;this.ws=null;this.st="off";this.n=0;this.off=null;this.rtt=0;this.best=[];this.tm=0}
  get url(){let u="";try{u=new URLSearchParams(location.search).get("net")||localStorage.getItem("greenCounty.net.url")||""}catch{}return /^wss?:\/\/[^\s]+$/.test(u)?u:NET63_URL.startsWith("ws")?NET63_URL:this.found||""}
  // where the server lives is written in a small file in the public repo: it can move or open later without a new version of the game
  async find(){if(this.url)return true;const K="greenCounty.net.at",ok=u=>typeof u==="string"&&/^wss:\/\/[a-z0-9.-]+(:\d+)?(\/[^\s]*)?$/i.test(u);let u="";this.deaf=false;const C=new AbortController,t=setTimeout(()=>C.abort(),7000);try{const r=await fetch(NET63_AT,{cache:"no-store",signal:C.signal,credentials:"omit",referrerPolicy:"no-referrer"});if(r.ok)u=(await r.json())?.url;else if(r.status===404)u="-"}catch{this.deaf=true}clearTimeout(t);try{if(ok(u))localStorage.setItem(K,u);else if(!u)u=localStorage.getItem(K)}catch{}this.found=ok(u)?u:"";return!!this.found}
  state(s){if(this.st===s)return;this.st=s;this.N.onState(s)}
  go(){if(this.ws||!this.url)return;clearTimeout(this.tm);this.state(this.n?"wait":"calling");let w;try{w=new WebSocket(this.url)}catch{return this.later()}this.ws=w;w.binaryType="arraybuffer";
    const slow=setTimeout(()=>{if(w.readyState===0)w.close()},this.ever?9e3:25e3);
    w.onopen=()=>{clearTimeout(slow);if(this.ws!==w)return w.close();this.say(this.N.hello())};
    w.onmessage=e=>{if(this.ws!==w)return;if(typeof e.data!=="string")return this.N.onBin(new DataView(e.data));let m;try{m=JSON.parse(e.data)}catch{return}
      if(m.t==="welcome"){this.n=0;this.ever=true;this.off=null;this.best.length=0;this.state("on");this.ping();clearInterval(this.pt);this.pt=setInterval(()=>this.ping(),this.best.length<6?900:4000)}else if(m.t==="pong")return this.pong(m);
      try{this.N.onMsg(m)}catch(x){console.warn("net "+m.t,x)}};
    w.onclose=e=>{clearTimeout(slow);if(this.ws!==w)return;this.ws=null;clearInterval(this.pt);if(this.st==="off")return;if(e.code===4001){this.state("off");return this.N.onOut("Your account is playing on another device")}if(e.code===4002){this.state("off");return this.N.onOut(e.reason==="old"?"There is a newer version of the game. Update to play online":"The server turned this phone away")}this.later()};w.onerror=()=>{}}
  // a small server sleeps after a quiet spell and needs a minute or two to get up: knock as soon as the Online window opens, and call at once when it answers
  wake(){if(this.up||this.wk>performance.now()-3e5)return;this.wk=performance.now();this.find().then(y=>{if(y&&!this.up)fetch(this.url.replace(/^ws/,"http").replace(/\/?(\?.*)?$/,"/healthz"),{mode:"no-cors",credentials:"omit",referrerPolicy:"no-referrer"}).then(()=>{if(performance.now()-this.wk<8e3||this.st!=="wait"&&this.st!=="calling")return;this.n=1;clearTimeout(this.tm);if(this.ws?.readyState===0)this.ws.close();else if(!this.ws)this.go()},()=>{})})}
  get waking(){return!this.deaf&&navigator.onLine!==false&&!this.ever&&this.n>0&&(this.st==="wait"||this.st==="calling")}
  later(){this.n++;this.state("wait");clearTimeout(this.tm);this.tm=setTimeout(()=>this.go(),Math.min(this.ever?20e3:5e3,700*1.8**Math.min(9,this.n))*(.8+Math.random()*.4))}
  end(say){if(say&&this.ws?.readyState===1)this.say({t:"bye"});const w=this.ws;this.ws=null;this.n=0;clearTimeout(this.tm);clearInterval(this.pt);this.state("off");try{w?.close(1000)}catch{}}
  get up(){return this.ws?.readyState===1&&this.st==="on"}
  say(m){if(this.ws?.readyState===1)this.ws.send(JSON.stringify(m))}
  bin(b){if(this.up&&this.ws.bufferedAmount<24e3)this.ws.send(b)}
  ping(){this.say({t:"ping",c:Math.round(performance.now()*10)/10})}
  // the quickest of the last answers tells the time best
  pong(m){const now=performance.now(),r=now-m.c,B=this.best;if(!(r>=0&&r<2e4))return;this.rtt=this.rtt?this.rtt*.8+r*.2:r;B.push([r,m.s+r/2-now]);if(B.length>10)B.shift();const o=B.reduce((a,b)=>b[0]<a[0]?b:a)[1];this.off=this.off==null||Math.abs(o-this.off)>250?o:this.off+(o-this.off)*.3;if(B.length===6){clearInterval(this.pt);this.pt=setInterval(()=>this.ping(),4000)}}
  now(){return performance.now()+(this.off??0)}
};
// a second G that differs from the game in a few things only, so that a friend can hold a gun with the main character's own pose code
function face63(P,o){const g=Object.create(P);for(const k in o)Object.defineProperty(g,k,{value:o[k],writable:true,configurable:true});return g}
let CLIPS63=null;const clips63=()=>{const t=P.people.rigs.templates.get("cal");if(!CLIPS63&&t)CLIPS63=[...new Set(t.animations.map(a=>a.name))].sort();return CLIPS63},GUNS63=()=>GUNS63.l||=Object.keys(fc).sort();
const POSE63=["idle","walk","seated","swim","jump","ride","ride_cycle","ridestand","hands","hang","aim","hold","kneel"];

// boards and boats, in a fixed order on every phone
const GEAR63=()=>GEAR63.l||=[null,...Object.keys(N0).sort().map(id=>({id})),...[Vl,F2t,N2t,FI].map(d=>({id:d.kind,boat:d}))];
const gearModel63=t=>{if(t.boat){const o=P.boat.objOf({def:t.boat});if(o)P.scene.remove(o);return o}const m=P.boards.load(t.id);return m?m.clone(true):null};
const gear63=G=>{const c=G.boat?.cur;if(c?.obj)return{o:c.obj,i:GEAR63().findIndex(t=>t?.boat&&t.boat===(c.def||Vl))};const b=G.boards,k=b?.mode&&b.cur;return k?.obj?{o:k.obj,i:GEAR63().findIndex(t=>t&&!t.boat&&t.id===k.type)}:null};

// ---- one of the others
var Peer63=class{
  constructor(N,c){this.N=N;this.n=c.n;this.S=[];this.gap=70;this.jit=20;this.k=-1;this.x=this.z=0;this.y=0;this.h=0;this.sp=0;this.hp=100;this.w=0;this.f=0;this.err={x:0,y:0,z:0,h:0};this.say=null;this.card(c);
    this.a={id:"net-"+c.n,previewRole:"cal",net63:this,x:0,y:0,z:0,heading:0,look:this.look63(),visible:false,speed:0,speedNow:0,gaitSpeed:0,phase:0,gaitPhase:0,t:0,pose:"idle",hp:100};
    this.wear={wear:"track",fit45:null};this.fit=new JH({brothers:{me:this.wear},hud:{toast(){}}});this.car=null;this.craft=null;this.shots=null}
  card(c){for(const k of["name","look","party","busy"])if(k in c||k!=="look")this[k]=c[k];this.lost=!!c.lost;if(this.a)this.a.look=this.look63()}
  look63(){return P.brothers.lookFor.call({b:[{outfit:{skin:this.look?.skin|0,hair:this.look?.hair|0,jacket:this.look?.jacket|0}}]})}
  get mate(){return this.party!=null&&this.party===this.N.party?.id}
  get friend(){return this.N.isMate(this.n)}
  // a packet: [1][n][x f32][z f32][y f32][time u32][kind][flags u16][heading i16][speed i16][hp][wanted] then what the kind needs
  take(d){const s={x:d.getFloat32(2,true),z:d.getFloat32(6,true),y:d.getFloat32(10,true),t:0,k:d.getUint8(18),f:d.getUint16(19,true),h:d.getInt16(21,true)/1e4,v:d.getInt16(23,true)/100,hp:d.getUint8(25),w:d.getUint8(26),at:performance.now()};
    if(!Number.isFinite(s.x+s.y+s.z)||Math.abs(s.x)>1e5||Math.abs(s.z)>1e5||Math.abs(s.y)>2e4)return;const T=this.N.L.now(),lo=d.getUint32(14,true);let t=Math.floor(T/4294967296)*4294967296+lo;if(t-T>2147483648)t-=4294967296;else if(T-t>2147483648)t+=4294967296;s.t=t;
    const l=this.S.at(-1);if(l&&s.t<=l.t)return;let o=27;const left=d.byteLength-o;
    if(s.k===K63.foot||s.k===K63.chute||s.k>=K63.bus){if(left<15)return;s.clip=d.getUint8(o);s.cs=d.getUint8(o+1)/50;s.cq=d.getUint8(o+2);s.gun=d.getUint8(o+3);s.aim=d.getUint8(o+4)/255;s.ay=d.getInt16(o+5,true)/1e4;s.ap=d.getInt16(o+7,true)/1e4;s.shots=d.getUint8(o+9);s.pose=d.getUint8(o+10);s.down=d.getUint8(o+11)/255;s.rl=d.getUint8(o+12)/50;s.gd=d.getUint8(o+13)/255;s.sw=d.getInt8(o+14)/80;if(left>=30&&d.getUint8(o+15)){const g=i=>d.getInt16(o+16+i*2,true);s.gear={i:d.getUint8(o+15),x:g(0)/100,y:g(1)/100,z:g(2)/100,a:g(3)/1e4,b:g(4)/1e4,c:g(5)/1e4,bank:d.getInt8(o+28)/100,tilt:d.getInt8(o+29)/100}}}
    else if(s.k===K63.drive){if(left<14)return;s.vx=d.getInt16(o,true)/100;s.vz=d.getInt16(o+2,true)/100;s.yr=d.getInt16(o+4,true)/1000;s.pt=d.getInt8(o+6)/200;s.rl=d.getInt8(o+7)/200;s.st=d.getInt8(o+8)/127;s.dm=[0,1,2,3].map(i=>d.getUint8(o+9+i)/255);s.cq=d.getUint8(o+13)}
    else if(s.k===K63.ride){if(left<2)return;s.of=d.getUint8(o);s.seat=d.getUint8(o+1)}
    else if(s.k===K63.fly){if(left<17)return;s.ty=d.getUint8(o);s.q=[0,1,2,3].map(i=>d.getInt16(o+1+i*2,true)/3e4);s.vx=d.getInt16(o+9,true)/50;s.vy=d.getInt16(o+11,true)/50;s.vz=d.getInt16(o+13,true)/50;s.thr=d.getUint8(o+15)/255;s.gr=d.getUint8(o+16)/255}else return;
    if(l){const g=s.t-l.t,a=s.at-l.at;if(g<3000){this.gap+=(g-this.gap)*.12;this.jit+=(Math.abs(a-g)-this.jit)*.12}else this.S.length=0}
    const far=l&&Math.hypot(s.x-l.x,s.z-l.z)>30+Math.max(Math.abs(s.v),Math.abs(l.v),14)*(s.t-l.t)/1000*1.6;if(far||(l&&l.k!==s.k&&s.k!==this.k))this.jump=true;if(far)this.S.length=0;
    this.S.push(s);if(this.S.length>14)this.S.shift();this.last=s;this.lost=false}
  get here(){return!!this.last&&!this.lost}
  // where somebody is right now: on foot a moment behind and exact, with wheels or wings worked out ahead and eased onto each packet
  step(dt){const l=this.last;if(!l)return;const N=this.N,now=N.T??N.L.now(),s=l;this.hp=s.hp;this.w=s.w;
    if(s.k!==this.k){this.leave(this.k,s.k);this.k=s.k;this.jump=true}
    this.f=s.f;const sil=performance.now()-s.at;this.quiet=sil>4000;
    if(s.k>=K63.bus){const K=N.play?.cur?.K;if(K?.seat)K.seat(this,dt,now);else{this.a.visible=false;this.sp=0;if(s.k===K63.bus){this.x=s.x;this.y=s.y;this.z=s.z}}}
    else if(s.k===K63.foot||s.k===K63.chute)this.walk(dt,now);else if(s.k===K63.drive)this.drive(dt,now,s);else if(s.k===K63.fly)this.fly(dt,now,s);
    else if(s.k===K63.ride){const c=N.carOf(s.of);if(c){this.x=c.x;this.y=c.y||0;this.z=c.z;this.h=c.heading}else{this.x=s.x;this.y=s.y;this.z=s.z}this.a.visible=false}
    this.jump=false}
  walk(dt,now){const S=this.S;if(!S.length)S.push(this.last);const D=clamp63(this.gap*1.35+this.jit*2+12,85,900);this.D=(this.D??D)+(D-(this.D??D))*Math.min(1,dt*2);const T=now-this.D;let i=S.length-1;while(i>0&&S[i-1].t>T)i--;const b=S[i],a=S[i-1]&&S[i-1].t<=T?S[i-1]:null;let k=1;
    if(a&&b.k===a.k)k=clamp63((T-a.t)/Math.max(1,b.t-a.t),0,1.35);const A=a&&a.k===b.k?a:b,s=k<.5?A:b,ac=this.a,px=this.x,pz=this.z;while(S.length>2&&S[1].t<T-400)S.shift();
    this.x=A.x+(b.x-A.x)*k;this.y=A.y+(b.y-A.y)*k;this.z=A.z+(b.z-A.z)*k;this.h=A.h+wrap63(b.h-A.h)*Math.min(1,k);this.sp=Math.abs(A.v+(b.v-A.v)*Math.min(1,k));
    if(!this.jump&&Math.hypot(this.x-px,this.z-pz)<4){const e=Math.min(1,dt*22);this.x=px+(this.x-px)*e;this.z=pz+(this.z-pz)*e}
    if(this.f&F63.vis&&!s.gear&&!(this.f&(F63.swim|F63.inside))&&s.k===K63.foot){const g=P.tiles.ground(this.x,this.z,this.y+.6);if(g!=null&&Math.abs(g-this.y)<.35)this.y=g}
    const C=clips63(),auto=s.clip===255||!C||!C[s.clip];ac.x=this.x;ac.y=this.y;ac.z=this.z;ac.heading=this.h;ac.hp=this.hp;ac.speed=ac.speedNow=ac.gaitSpeed=this.sp;ac.running=this.sp>3;ac.t+=dt;ac.phase=ac.gaitPhase=((ac.phase||0)+this.sp*dt*(this.sp>3?2.6:3.6))%(PI63*2);
    ac.pose=POSE63[s.pose]||"walk";ac.down=s.down;ac.swimPitch=s.sw;ac.under=!!(this.f&F63.under);ac.swimSpeed=this.sp;ac.ridingId=null;ac.bank=0;ac.tiltX=0;ac.helmet=false;
    if(auto)ac.act=null;else{const q=this.clipq!==s.cq+":"+s.clip;if(q){this.clipq=s.cq+":"+s.clip;this.actn=(this.actn||0)+1}ac.act={clip:C[s.clip],scale:s.cs,id:"n"+this.actn,fade:.14}}
    ac.visible=!!(this.f&F63.vis)&&this.shown()&&!this.lost;this.gunS=s;this.gear(dt,A,b,k,s);this.shoot(s);if(s.k===K63.chute)this.canopy(dt);else this.chute&&(this.chute.visible=false)}
  // the board under the feet or the boat they are in, tilted exactly as on their own phone
  gear(dt,A,b,k,s){const g=s.gear,t=g?GEAR63()[g.i]:null;let o=this.gr;if(o&&o.t!==t){P.scene.remove(o.m);o=this.gr=null}if(!t)return;if(!o){const m=gearModel63(t);if(!m)return;m.rotation.order="YXZ";P.scene.add(m);o=this.gr={t,m}}
    const p=A.gear&&A.gear.i===g.i?A.gear:g,q=b.gear&&b.gear.i===g.i?b.gear:g,l=(i,w)=>w?p[i]+wrap63(q[i]-p[i])*Math.min(1,k):p[i]+(q[i]-p[i])*Math.min(1,k),far=Math.hypot(this.x-P.camera.position.x,this.z-P.camera.position.z)>(t.boat?700:260);o.m.position.set(this.x+l("x"),this.y+l("y"),this.z+l("z"));o.m.rotation.set(l("a",1),l("b",1),l("c",1),"YXZ");o.m.visible=!!(this.f&F63.vis)&&!this.lost&&!far;this.a.bank=l("bank");this.a.tiltX=l("tilt")}
  dropGear(){if(this.gr){P.scene.remove(this.gr.m);this.gr=null}}
  shown(){const m=this.N.me;return!(this.f&F63.inside)||!!m.inside}
  // the gun in the hand, posed by the same code as the main character's own
  arm(){if(this.rc)return this.rc;const st={i:0,mag:{},aim:0,aimT:0,fireT:0,queued:false,reloadT:0,cues:[],recoil:0,pump:0,gun:null,gunKey:null,aimDir:new G(1,0,0),aimYaw:0,target:null,muzzle:new G(),gunQ:new Vt(),posed:false,move:null,combo:0,comboT:0,guard:0,slash:null,shake:0};
    const rc=this.rc=Object.create(P.combat);rc.s=[st];rc.weapon=()=>fc[GUNS63()[this.gunS?.gun]]||null;rc.key=()=>rc.weapon()?.key||null;rc.meleeTick=()=>{};rc.G=face63(P,{brothers:{me:{vehicle:null,swimming:false},b:[this.a],actor:[this.a],active:0,firstPerson:false,scopeActive:false},garden:null,boat:null,flight:null,parachute:null,countyCab:null,grow:null,outbreak:null});return rc}
  pose(rig,a,dt){const rc=this.arm(),st=rc.s[0],s=this.gunS;if(!s||a.pose==="ride"||a.pose==="ride_cycle"||(this.k!==K63.foot&&this.k<K63.bus)||this.f&F63.swim){rc.ensureGun(0,null);st.posed=false;return false}
    st.aim+=(s.aim-st.aim)*Math.min(1,dt*16);st.aimYaw=s.ay;const c=Math.cos(s.ap);st.aimDir.set(Math.cos(s.ay)*c,Math.sin(s.ap),Math.sin(s.ay)*c);st.reloadT=s.rl;st.guard=s.gd;st.recoil=Math.max(0,st.recoil-dt*6);st.pump=Math.max(0,st.pump-dt);
    const keep=a.armed;try{rc.pose(rig,a,dt)}catch(e){if(!this.bad){this.bad=1;console.warn("gun pose",e)}}if(st.gun)st.gun.visible=st.posed&&a.visible;return st.posed||keep}
  // each shot is only a picture and a sound here; nobody is hurt by it
  shoot(s){if(this.shots==null||this.jump){this.shots=s.shots;return}let n=(s.shots-this.shots+256)%256;if(!n)return;this.shots=s.shots;if(n>6)n=1;const rc=this.arm(),w=rc.weapon(),st=rc.s[0];if(!w?.fire)return;if(s.k>=K63.bus){st.recoil=1;if(!w.melee)N63bus()?.shot?.(this,s,w,st);return}if(Math.hypot(this.x-P.camera.position.x,this.z-P.camera.position.z)>320)return;st.recoil=1;const m=st.posed?st.muzzle.clone():new G(this.x+Math.cos(s.ay)*.6,this.y+1.4,this.z+Math.sin(s.ay)*.6);if(w.melee)return;
    const c=Math.cos(s.ap),d=new G(Math.cos(s.ay)*c,Math.sin(s.ap),Math.sin(s.ay)*c),C=P.combat;C.fx.flash(m,d,(w.hold==="rifle"?.3:.2)*(w.pellets?1.4:1));let L=w.range||80;try{const t=C.trace(m,d,L,0);if(Number.isFinite(t?.t))L=t.t;if(t&&t.kind!=="none"&&t.kind!=="ped")C.impact(t,d,{...w,damage:0,by:"net"})}catch{}C.fx.tracer(m,d,L);C.sample(w.fire.sample,m.x,m.y,m.z,w.fire.gain,w.fire.rate,w.fire.muffle||0,0,null)}
  canopy(dt){const s=P.scene;if(!this.chute){const g=this.chute=new Gt,m=new vt({color:0xd8572a,roughness:.8,side:Ot});const o=new at(dome63(),m);g.add(o);s.add(g)}this.chute.visible=this.a.visible;this.chute.position.set(this.x,this.y+5.2,this.z);this.chute.rotation.y=-this.h}
  // a car or a bike
  drive(dt,now,s){let v=this.car;const spec=this.spec;if(!spec){this.x=s.x;this.y=s.y;this.z=s.z;this.a.visible=false;if((this.askT||0)<performance.now()){this.askT=performance.now()+1500;this.N.ev("car?",null,[this.n])}return}
    if(v&&(v.dead||v.model!==spec.model)){this.dropCar();v=null}
    if(!v){v=this.car=P.traffic.add({id:"net-car-"+this.n+"-"+(this.N.cs=(this.N.cs||0)+1),kind:"net",model:spec.model,paint:spec.paint,x:s.x,y:s.y,z:s.z,heading:s.h,persistent:true});Object.assign(v,{driven:true,noSave:true,occupied:true,net63:this,parked:false});P.carDyn.ph(v);this.jump=true}
    if(this.dress!==spec){this.dress=spec;for(const k of["paint","livery","skin","tune","custom","reg","plate"])if(spec[k]!=null)v[k]=spec[k];else if(k!=="paint")delete v[k]}
    // ahead from the packet to now; a new packet never makes a jump, the difference to where the last one would have led fades out
    const W=this.lead(s,now),E=this.err,yr=s.yr;
    if(this.seen!==s){if(this.seen&&this.seen.k===s.k&&!this.jump){const O=this.lead(this.seen,now);E.x+=O.x-W.x;E.y+=O.y-W.y;E.z+=O.z-W.z;E.h+=wrap63(O.h-W.h);if(Math.hypot(E.x,E.z)>14)E.x=E.y=E.z=E.h=0}else E.x=E.y=E.z=E.h=0;this.seen=s}
    const q=Math.exp(-dt*(Math.hypot(E.x,E.z)>3?5:8));E.x*=q;E.y*=q;E.z*=q;E.h*=q;
    v.x=W.x+E.x;v.y=W.y+E.y;v.z=W.z+E.z;v.heading=W.h+E.h;const ph=P.carDyn.ph(v);ph.vx=s.vx;ph.vz=s.vz;ph.w=yr;v.sp=s.v;v.v=Math.abs(s.v);v.pitch=(v.pitch||0)+(s.pt-(v.pitch||0))*Math.min(1,dt*12);v.roll=(v.roll||0)+(s.rl-(v.roll||0))*Math.min(1,dt*12);v.steerVis=s.st;v.steer=s.st;ph.steer=s.st;v.brake=!!(s.f&F63.brake);v.reversing=!!(s.f&F63.rev);v.lights=!!(s.f&F63.light);v.fullBeam=!!(s.f&F63.beam);v.siren=!!(s.f&F63.siren);v.hazard=!!(s.f&F63.hazard);v.boost=s.f&F63.boost?1:0;v.hidden=this.lost||this.N.hideCars;
    if(!v.dmg||s.dm.some((d,i)=>Math.abs(d-v.dmg[i])>.02))v.dmg=s.dm.slice();if(s.f&F63.horn&&(this.hornT||0)<P.time){this.hornT=P.time+.55;P.audio?.horn?.(v)}
    this.x=v.x;this.y=v.y;this.z=v.z;this.h=v.heading;this.sp=s.v;this.ridePose(v)}
  lead(s,now){const g=clamp63((now-s.t)/1000,0,s.k===K63.fly?.7:.55);if(s.k===K63.fly)return{x:s.x+s.vx*g,y:s.y+s.vy*g,z:s.z+s.vz*g,h:s.h};if(s.vy==null){const l=this.S[this.S.indexOf(s)-1];s.vy=l&&l.k===s.k&&s.t-l.t<400?clamp63((s.y-l.y)/((s.t-l.t)/1000),-12,12):0}const yr=s.yr,y=s.y+s.vy*Math.min(g,.25),h=s.h+yr*g;if(Math.abs(yr)<.02)return{x:s.x+s.vx*g,y,z:s.z+s.vz*g,h};const sn=Math.sin(yr*g),cs=1-Math.cos(yr*g);return{x:s.x+(s.vx*sn-s.vz*cs)/yr,y,z:s.z+(s.vz*sn+s.vx*cs)/yr,h}}
  // the friend in the saddle, sitting like the main character does
  ridePose(v){const a=this.a;if(v.def.wheels!==2){a.visible=false;a.ridingId=null;return}const p=R9(v.model),m=v.model==="escooter",g=m?.2:p?(v.model==="bmx"?-.14:0):(cO[v.model]?.seat??.82)-.82,x=m?-.12:0,A=Math.abs(v.sp||0);
    Object.assign(a,{x:v.x+Math.cos(v.heading)*x,z:v.z+Math.sin(v.heading)*x,y:(v.y||0)+g,heading:v.heading,pose:m?"ridestand":p?"ride_cycle":"ride",bank:m?0:v._sus?.bank||0,act:null,down:0,swimPitch:0,pedal:A>.35&&!v.brake?Math.min(9,2+A)/(2*PI63):0,speed:0,speedNow:0,gaitSpeed:0,ridingId:v.id,visible:!this.lost&&!v.hidden});v._rigShown=true;if(v.model==="dirtbike")try{eX(a,v,(P._mxGround||=(b,y)=>P.motocross?.heightAt(b,y)??P.tiles.ground(b,y)))}catch{}else a.helmet=!!cO[v.model]?.helmet}
  dropCar(){const v=this.car;this.car=null;this.seen=null;this.dress=null;if(!v)return;if(P.traffic.byId.has(v.id))P.traffic.remove(v);const a=this.a;a.ridingId=null;a.bank=0;a.helmet=false;if(a.mxBike)try{sX(a)}catch{}}
  // a plane or the helicopter
  fly(dt,now,s){const ty=AIR63()[s.ty];this.a.visible=false;const W=this.lead(s,now),E=this.err;let o=this.craft;if(o&&o.ty!==ty){this.dropCraft();o=null}
    if(!o&&ty){const src=P.flight.src[ty]||P.flight.load(ty);if(src){const m=src.clone(true);m.rotation.order="YXZ";m.traverse(f=>{if(f.isMesh)f.castShadow=true});P.scene.add(m);o=this.craft={ty,m,spin:m.getObjectByName("spin"),tail:m.getObjectByName("tail")};this.jump=true}}
    if(this.seen!==s){if(this.seen&&this.seen.k===s.k&&!this.jump){const O=this.lead(this.seen,now);E.x+=O.x-W.x;E.y+=O.y-W.y;E.z+=O.z-W.z;if(Math.hypot(E.x,E.y,E.z)>60)E.x=E.y=E.z=0}else E.x=E.y=E.z=0;this.seen=s}const q=Math.exp(-dt*5);E.x*=q;E.y*=q;E.z*=q;this.x=W.x+E.x;this.y=W.y+E.y;this.z=W.z+E.z;this.sp=Math.hypot(s.vx,s.vy,s.vz);this.h=s.h;
    if(o){o.m.position.set(this.x,this.y,this.z);const Q=(this.q63||=new Vt()).set(...s.q).normalize();this.jump?o.m.quaternion.copy(Q):o.m.quaternion.slerp(Q,Math.min(1,dt*9));o.m.visible=!this.lost;const w=dt*(6+s.thr*30);if(o.spin)ty==="heli"?o.spin.rotation.y+=w:o.spin.rotation.x+=w;if(o.tail)o.tail.rotation.z+=w*1.5}}
  dropCraft(){if(this.craft){P.scene.remove(this.craft.m);this.craft=null;this.seen=null}}
  leave(a){if(a===K63.drive)this.dropCar();if(a===K63.fly)this.dropCraft();if(a===K63.foot)this.dropGear();if((a===K63.foot||a===K63.chute)&&this.rc){this.rc.ensureGun(0,null);if(this.chute)this.chute.visible=false}this.S=this.S.filter(s=>s.k===this.last.k);this.shots=null}
  gone(){this.dropCar();this.dropCraft();this.dropGear();this.rc&&this.rc.ensureGun(0,null);if(this.chute)P.scene.remove(this.chute);this.a.visible=false;const R=P.people.rigs,id=this.a.id,e=R.kept?.get(id)||R.active.get(id);R.kept?.delete(id);R.active.delete(id);if(e){for(const k of["helmet","hat45","gear45"])e[k]?.parent?.remove(e[k]);e.mixer.stopAllAction();e.mixer.uncacheRoot(e.body);if(e.base40)e.calMeshes.forEach((m,i)=>{if(m.material!==e.base40[i]){m.material.map?.dispose();m.material.dispose()}});e.body.traverse(n=>{if(n.isSkinnedMesh)n.skeleton.dispose()});P.scene.remove(e.root)}this.N.ui?.untag(this)}
  get top(){return this.k===K63.drive?this.y+(this.car?.def?.wheels===2?2.1:(this.car?.def?.H||1.5)+.55):this.k===K63.fly?this.y+4:this.y+2.12-(this.a.down||0)*1.2}
};
const AIR63=()=>AIR63.l||=Object.keys(af).sort();
function dome63(){const g=new Zt,v=[],n=9,w=4.6,d=1.35;for(let i=0;i<n;i++)for(const[a,b]of[[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]]){const u=(i+a)/n*2-1;v.push((b-.5)*2*d,-(u*u)*1.9+(b?-.12:0),u*w)}g.setAttribute("position",new es(new Float32Array(v),3));g.computeVertexNormals();return g}

// ---- everything together
var Net63=class{
  constructor(G){this.G=G;this.L=new Link63(this);this.peers=new Map;this.on63=new Map;this.reqs=[];this.invs=[];this.party=null;this.world=null;this.prop=null;this.code="";this.name="";this.game=null;this.ride63=null;this.buf=new DataView(new ArrayBuffer(64));this.sT=0;this.shotN=0;this.clipN=0;this.near=0;this.msgs=new Map;
    let p={};try{p=JSON.parse(localStorage.getItem(NK63)||"{}")||{}}catch{}this.pr={name:"",friends:[],blocks:[],open:true,tags:true,on:false,...p};if(!Array.isArray(this.pr.friends))this.pr.friends=[];if(!Array.isArray(this.pr.blocks))this.pr.blocks=[];
    try{this.back=sessionStorage.getItem("net63")==="1"}catch{}}
  keep(){try{localStorage.setItem(NK63,JSON.stringify(this.pr))}catch{}}
  secret(){let s="";try{s=localStorage.getItem(NS63)||""}catch{}if(!/^[0-9a-f]{64}$/.test(s)){s=[...crypto.getRandomValues(new Uint8Array(32))].map(b=>b.toString(16).padStart(2,"0")).join("");try{localStorage.setItem(NS63,s)}catch{}}return s}
  get me(){return this.G.brothers.me}
  get ready(){return!!this.L.url}
  hello(){const o=this.me?.outfit||{};return{t:"hello",v:1,secret:this.secret(),name:this.pr.name,look:{skin:o.skin|0,hair:o.hair|0,jacket:o.jacket|0,cast:0},open:this.pr.open,friends:this.pr.friends.map(f=>f.code),blocks:this.pr.blocks.map(b=>b.b)}}
  start(){if(!this.ready){this.stopped=false;this.L.find().then(y=>{if(y&&!this.stopped)this.start()});return}this.stopped=false;try{sessionStorage.setItem("net63","1")}catch{}this.L.go()}
  stop(){this.stopped=true;try{sessionStorage.removeItem("net63")}catch{}this.L.end(true);this.clear();this.party=null;this.on63.clear();this.invs.length=0;this.prop=null;this.ui?.draw()}
  clear(){for(const p of this.peers.values())p.gone();this.peers.clear();if(this.world){this.world=null;this.getOut();if(this.envd){this.envd=false;try{this.G.world.force("auto")}catch{}}}this.near=0;this.ui?.tagsOff()}
  onState(s){if(s!=="on")for(const p of this.peers.values())p.lost=true;if(s==="wait"&&!this.toldT){this.toldT=1;if(this.world)this.toast("Connection lost · trying again")}if(s==="on"){if(this.toldT&&this.world)this.toast("Back online");this.toldT=0}this.ui?.draw();this.play?.link(s)}
  onOut(t){this.clear();this.party=null;try{sessionStorage.removeItem("net63")}catch{}this.toast(t,5);this.ui?.draw()}
  toast(t,s=2.6){this.G.hud?.toast?.(t,s)}
  say(t,o){this.L.say({t,...o})}
  ev(k,d,to,s){this.L.say({t:"ev",k,d,to:to||undefined,s})}
  hear(k,f){this.msgs.set(k,f)}
  isMate(n){const w=this.party?.who;return!!w&&w.some(o=>o.n===n)&&n!==this.world?.you}
  isFriend(c){return this.pr.friends.some(f=>f.code===c)}
  carOf(n){if(n===this.world?.you)return this.G.brothers.vehicleOf(this.me);return this.peers.get(n)?.car}
  nameOf(n){return n===this.world?.you?"You":this.peers.get(n)?.name||"Player"}
  onBin(d){if(d.byteLength<29||d.getUint8(0)!==1)return;this.peers.get(d.getUint8(1))?.take(d)}
  onMsg(m){const U=this.ui;switch(m.t){
    case"welcome":this.code=m.code;this.name=m.name;if(!this.pr.name)this.pr.name=m.name;this.pr.on=true;this.keep();if(!this.play?.cur)this.say("gleave");this.keepWorld=!!this.world;const led=this.party?.lead?1:0;if(this.world)setTimeout(()=>{if(!this.keepWorld)return;
      // the server knows nothing of my room any more (started again, or I was away too long): back in with the same code
      const c=this.world.pub?"":this.world.code;this.keepWorld=false;if(this.play?.cur)this.play.quit("The connection was gone too long, the game is over");if(!c){this.clear();U?.draw();return}this.say("join",{room:c,back:1,lead:led});this.backT=setTimeout(()=>{this.clear();U?.draw()},4000)},1500);break;
    case"friends":this.on63=new Map(Object.entries(m.on));for(const f of this.pr.friends){const o=this.on63.get(f.code);if(o)f.name=o.name}this.keep();break;
    case"friend":{const was=this.on63.has(m.code);if(m.on)this.on63.set(m.code,m);else this.on63.delete(m.code);const f=this.pr.friends.find(x=>x.code===m.code);if(f){f.name=m.name||f.name;if(m.on&&!was)U?.note(f.name+" is online")}break}
    case"freq":if(!this.reqs.some(r=>r.code===m.code)){this.reqs.push({code:m.code,name:m.name});U?.pop("f"+m.code,{title:m.name,text:"wants to be your friend",yes:"Accept",no:"No thanks",ms:20e3,go:y=>this.answer(m.code,y)})}break;
    case"fadd":this.reqs=this.reqs.filter(r=>r.code!==m.code);U?.unpop("f"+m.code);if(!this.isFriend(m.code)){this.pr.friends.push({code:m.code,name:m.name});this.keep();this.toast("You and "+m.name+" are friends now")}break;
    case"world":{this.keepWorld=false;clearTimeout(this.backT);const fresh=!this.world||this.world.code!==m.code||this.world.seed!==m.seed;if(fresh)this.clear();this.world=m;const ns=new Set(m.who.map(o=>o.n));for(const[n,p]of this.peers)if(!ns.has(n)){p.gone();this.peers.delete(n)}for(const o of m.who)if(o.n!==m.you){const p=this.peers.get(o.n);p?p.card(o):this.peers.set(o.n,new Peer63(this,o))}this.specT=this.fitT=0;this.lastSpec=this.lastFit="";if(m.env&&m.host!==m.you)this.env(m.env,true);if(fresh)this.toast(m.pub?"You are in an open world · "+m.who.length+" of 8 here":m.who.length>1?"You joined "+(this.nameOf(m.host))+" · "+m.who.length+" of 8 here":"Your room is open · code "+m.code,4);this.play?.world();break}
    case"join":if(m.n!==this.world?.you){this.peers.get(m.n)?.gone();this.peers.set(m.n,new Peer63(this,m));this.lastSpec=this.lastFit="";U?.note(m.name+" joined");this.envT=0}break;
    case"gone":{const p=this.peers.get(m.n);if(p){U?.note(p.name+" left");if(this.ride63?.n===m.n)this.getOut();p.gone();this.peers.delete(m.n)}this.play?.gone(m.n);break}
    case"lag":{const p=this.peers.get(m.n);if(p)p.lost=true;break}
    case"back":{const p=this.peers.get(m.n);if(p){p.lost=false;p.S.length=0;p.last=null}this.lastSpec=this.lastFit="";break}
    case"card":this.peers.get(m.n)?.card(m);break;
    case"host":if(this.world){this.world.host=m.n;this.envT=0}break;
    case"left":this.clear();break;
    case"party":this.party={id:m.id,lead:!!m.lead,who:m.who};if(this.world&&m.room)this.world.code=m.room;break;
    case"pinv":U?.pop("p"+m.id,{title:m.name,text:"invites you to play together",yes:"Join",no:"No thanks",ms:60e3,go:y=>this.say(y?"pacc":"pdec",{id:m.id})});break;
    case"pno":this.toast(m.name+" can't join right now");break;
    case"kicked":this.toast("The lead removed you from the group",4);break;
    case"prop":this.prop={...m,ends:performance.now()+m.ms};this.play?.proposal(this.prop);break;
    case"propend":if(this.prop?.id===m.id)this.prop=null;this.play?.propEnd(m);break;
    case"start":this.prop=null;this.play?.begin(m);break;
    case"gleft":this.play?.left(m);break;
    case"ghost":this.play?.host(m);break;
    case"env":this.env(m.d);break;
    case"blocked":this.pr.friends=this.pr.friends.filter(f=>f.code!==m.code);if(!this.pr.blocks.some(b=>b.b===m.b))this.pr.blocks.push({b:m.b,name:m.name});this.keep();this.toast(m.name+" is blocked. You won't see each other again");break;
    case"me":this.name=this.pr.name=m.name;this.keep();break;
    case"ok":if(m.k==="freq")this.toast("Friend request sent"+(m.name?" to "+m.name:""));else if(m.k==="report")this.toast("Thank you. The report was sent");else if(m.k==="pinv")this.toast("Invite sent to "+m.name);break;
    case"err":this.toast({lead:"Only the lead can do that",full:"No room left",room:"No room with that code",off:"They are not online",shut:"They are not letting anyone join right now",wait:"You just asked. Give it a moment",gone:"That invite has run out",self:"That is your own code",code:"That code isn't right. It has 8 letters and numbers",reported:"Open worlds are closed to you today after several reports. Rooms with friends still work"}[m.k]||"That didn't work",3.5);break;
    case"ev":this.onEv(m);return}
    U?.draw()}
  onEv(m){const p=this.peers.get(m.n),d=m.d;if(!p)return;switch(m.k){
    case"car":if(d&&typeof d.model==="string"&&Os[d.model]&&!Os[d.model].prop?.includes?.("train"))p.spec=d;return;
    case"car?":this.lastSpec="";return;
    case"fit":if(d&&typeof d==="object"){p.wear.wear=typeof d.w==="string"?d.w:"track";p.wear.fit45=d.f&&typeof d.f==="object"?d.f:null}return;
    case"say":{const t=SAYS63[d|0];if(t)this.ui?.bubble(p,t);return}
    case"dent":{const v=this.G.brothers.vehicleOf(this.me);if(v&&d&&Number.isFinite(d.x+d.z+d.k)){const ph=this.G.carDyn.ph(v);ph.vx+=clamp63(d.x,-9,9);ph.vz+=clamp63(d.z,-9,9)}return}
    default:{const f=this.msgs.get(m.k);if(f)f(p,d,m)}}}
  answer(code,y){this.reqs=this.reqs.filter(r=>r.code!==code);this.say(y?"facc":"fdec",{code});this.ui?.draw()}
  unfriend(code){this.pr.friends=this.pr.friends.filter(f=>f.code!==code);this.on63.delete(code);this.keep();this.say("fdel",{code})}
  // ---- time of day and weather come from whoever opened the room
  env(d,first){const W=this.G.world;if(!d||!Number.isFinite(d.h)||this.game||this.G.outbreak?.active||this.G.fight28)return;const h=W.hours(),e=((d.h-h)%24+36)%24-12;try{if(Math.abs(e)>.2||first)W.setHour((d.h+24)%24);if(typeof d.w==="string"&&gd[d.w]&&this.envw!==d.w){this.envw=d.w;W.force(d.w)}this.envd=true}catch(x){console.warn("env",x)}}
  // ---- every frame
  // menus and the separate arenas (football, fights, Night Bus) stop the world's own steps: the shared game and the sign of life go on
  away(){const t=performance.now(),d=t-(this.ranAt||0);if(d<320||this.L.st==="off"||!this.world)return;const dt=Math.min(.5,(t-(this.awayAt||t))/1000);this.awayAt=t;this.T=this.L.now();try{for(const p of this.peers.values())p.step(dt);this.tell(dt);this.play?.update(dt);this.ui?.frame(dt)}catch(e){if(!this.bad63){this.bad63=1;console.warn("net away",e)}}}
  update(dt){this.ranAt=this.awayAt=performance.now();if(!this.away0)this.away0=setInterval(()=>this.away(),200);if(this.L.st==="off"&&!this.peers.size)return;const G=this.G,m=this.me;let near=0;const c=G.camera.position,r=this.L.now();
    // the clock for the pictures runs with the frames and only leans towards the shared one: no stutter from uneven frames
    if(this.T==null||Math.abs(r-this.T)>300)this.T=r;else{this.T+=dt*1000;this.T+=(r-this.T)*Math.min(1,dt*1.5)}
    
    for(const p of this.peers.values()){p.step(dt);if(p.a.visible&&(p.x-c.x)**2+(p.z-c.z)**2<4900)near++}this.near=near;
    if(this.world&&this.L.up){this.tell(dt);if((this.envT=(this.envT||0)-dt)<=0&&this.world.host===this.world.you&&this.peers.size&&!this.game){this.envT=20;this.say("env",{d:{h:Math.round(G.world.hours()*1000)/1000,w:G.world.s?.seg?.state}})}}
    this.play?.update(dt);this.crew?.update(dt);this.ui?.frame(dt)}
  // what my own character is doing, small enough to send 15 times a second
  tell(dt){const G=this.G,m=this.me,B=G.brothers,v=B.vehicleOf(m),fl=G.flight?.active;this.count();if((this.sT-=dt)>0)return;const D=this.buf,a=B.actor[B.active];let k=fl?K63.fly:this.ride63?K63.ride:v?K63.drive:G.parachute?.state?K63.chute:K63.foot,o=26,f=0;
    this.looks(v);let x=m.x,y=m.y,z=m.z,h=m.heading,sp=B.speedNow||0;const bu=this.play?.cur?.K.pos?.();
    if(bu){k=bu.k;x=bu.x;y=bu.y;z=bu.z;h=bu.h;sp=bu.sp;const C=clips63(),i=bu.clip&&C?C.indexOf(bu.clip[0]):-1;D.setUint8(o,i<0?255:i);D.setUint8(o+1,clamp63((bu.clip?.[1]??1)*50,0,255));if(i!==this.lc){this.lc=i;this.clipN++}D.setUint8(o+2,this.clipN&255);D.setUint8(o+3,bu.gun?GUNS63().indexOf(bu.gun):255);D.setUint8(o+4,bu.gun?255:0);D.setInt16(o+5,clamp63(wrap63(bu.ay||0)*1e4,-32000,32000),true);D.setInt16(o+7,clamp63((bu.ap||0)*1e4,-32000,32000),true);D.setUint8(o+9,(bu.shots||0)&255);D.setUint8(o+10,1);D.setUint8(o+11,0);D.setUint8(o+12,clamp63((bu.rl||0)*50,0,255));D.setUint8(o+13,0);D.setInt8(o+14,0);o+=15;f=bu.f}
    else if(k===K63.drive){x=v.x;y=v.y||0;z=v.z;h=v.heading;sp=v.sp||0;const p=G.carDyn.ph(v);D.setInt16(o,clamp63(p.vx*100,-32000,32000),true);D.setInt16(o+2,clamp63(p.vz*100,-32000,32000),true);D.setInt16(o+4,clamp63((p.w||0)*1000,-32000,32000),true);D.setInt8(o+6,clamp63((v.pitch||0)*200,-127,127));D.setInt8(o+7,clamp63((v.roll||0)*200,-127,127));D.setInt8(o+8,clamp63((v.steerVis??v.steer??0)*127,-127,127));for(let i=0;i<4;i++)D.setUint8(o+9+i,clamp63((v.dmg?.[i]||0)*255,0,255));D.setUint8(o+13,0);o+=14;f|=(v.lights?F63.light:0)|(v.brake?F63.brake:0)|(v.reversing?F63.rev:0)|(v.siren?F63.siren:0)|(v.boost>.3?F63.boost:0)|(v.fullBeam?F63.beam:0)|(v.hazard?F63.hazard:0)|(this.hornN?F63.horn:0);this.hornN=0}
    else if(k===K63.ride){D.setUint8(o,this.ride63.n);D.setUint8(o+1,this.ride63.seat);o+=2}
    else if(k===K63.fly){const F=G.flight,O=F.obj[F.type]?.m,q=O?.quaternion;x=(O?.position||F.p).x;y=(O?.position||F.p).y;z=(O?.position||F.p).z;D.setUint8(o,Math.max(0,AIR63().indexOf(F.type)));for(let i=0;i<4;i++)D.setInt16(o+1+i*2,(q?q.toArray()[i]:i===3?1:0)*3e4,true);D.setInt16(o+9,clamp63(F.v.x*50,-32000,32000),true);D.setInt16(o+11,clamp63(F.v.y*50,-32000,32000),true);D.setInt16(o+13,clamp63(F.v.z*50,-32000,32000),true);D.setUint8(o+15,clamp63((F.st?.thr??F.st?.throttle??.6)*255,0,255));D.setUint8(o+16,clamp63((F.st?.gear??1)*255,0,255));o+=17;sp=F.v.length();h=Math.atan2(F.v.z,F.v.x)}
    else{const C=clips63(),R=G.people.rigs,u=R.heroSlot,act=!B.firstPerson&&u&&R.active.get("brother0")===u,st=G.combat.s[B.active],w=G.combat.weapon(B.active);if(act&&u.clip!==this.lc){this.lc=u.clip;this.lt=0;this.clipN++}const A=act&&u.actions[u.clip];if(A&&!A.paused&&A.time<(this.lt||0)-.02&&A.loop===P2)this.clipN++;this.lt=A?A.time:0;
      D.setUint8(o,act&&C?Math.max(0,C.indexOf(u.clip)):255);D.setUint8(o+1,clamp63((u?.scale??1)*50,0,255));D.setUint8(o+2,this.clipN&255);D.setUint8(o+3,w?GUNS63().indexOf(w.key):255);D.setUint8(o+4,clamp63((st?.aim||0)*255,0,255));D.setInt16(o+5,clamp63(wrap63(st?.aimYaw||0)*1e4,-32000,32000),true);D.setInt16(o+7,clamp63(Math.asin(clamp63(st?.aimDir?.y||0,-1,1))*1e4,-32000,32000),true);D.setUint8(o+9,this.shotN&255);D.setUint8(o+10,Math.max(0,POSE63.indexOf(a.pose)));D.setUint8(o+11,clamp63((a.down||0)*255,0,255));D.setUint8(o+12,clamp63((st?.reloadT||0)*50,0,255));D.setUint8(o+13,clamp63((st?.guard||0)*255,0,255));D.setInt8(o+14,clamp63((a.swimPitch||0)*80,-127,127));o+=15;const ge=k===K63.foot&&gear63(G);if(ge){const q=ge.o.rotation,w=(i,v)=>D.setInt16(o+1+i*2,clamp63(v,-32000,32000),true);y=a.y;x=a.x;z=a.z;h=a.heading;D.setUint8(o,ge.i);w(0,(ge.o.position.x-x)*100);w(1,(ge.o.position.y-y)*100);w(2,(ge.o.position.z-z)*100);w(3,wrap63(q.x)*1e4);w(4,wrap63(q.y)*1e4);w(5,wrap63(q.z)*1e4);D.setInt8(o+13,clamp63((a.bank||0)*100,-127,127));D.setInt8(o+14,clamp63((a.tiltX||0)*100,-127,127));o+=15}if(k===K63.chute){const p=G.parachute.p;if(p){x=p.x;y=p.y;z=p.z}}
      f|=(w?F63.armed:0)|(m.swimming?F63.swim:0)|(a.under?F63.under:0)|(a.running?F63.run:0)}
    if(!bu)f|=(m.inside!=null&&m.inside!==false?F63.inside:0)|(m.hp<=0||this.dn63?F63.dead:0)|(B.firstPerson?F63.fp:0)|(k!==K63.foot||a.visible||B.firstPerson?F63.vis:0);
    if(!Number.isFinite(x+y+z+h))return;D.setUint8(0,1);D.setFloat32(1,x,true);D.setFloat32(5,z,true);D.setFloat32(9,y,true);D.setUint32(13,Math.floor(this.L.now())%4294967296,true);D.setUint8(17,k);D.setUint16(18,f,true);D.setInt16(20,clamp63(wrap63(h)*1e4,-32000,32000),true);D.setInt16(22,clamp63(sp*100,-32000,32000),true);D.setUint8(24,clamp63(bu?bu.hp:m.hp??100,0,255));D.setUint8(25,G.wanted?.level||0);
    let same=this.old?.byteLength===o;if(same)for(let i=17;i<o&&same;i++)if(D.getUint8(i)!==this.old[i])same=false;if(same&&(Math.abs(this.ox-x)>.02||Math.abs(this.oz-z)>.02||Math.abs(this.oy-y)>.02))same=false;const now=performance.now();
    if(this.peers.size&&(!same||now-(this.sentT||0)>480)){this.L.bin(D.buffer.slice(0,o));this.sentT=now}this.old=new Uint8Array(D.buffer.slice(0,o));this.ox=x;this.oy=y;this.oz=z;
    let q=1e9;for(const p of this.peers.values())if(p.last)q=Math.min(q,Math.hypot(p.x-x,p.z-z));this.sT=bu?1/15:q<470?(sp>25||k!==K63.foot?1/18:1/15):.2}
  count(){const C=this.G.combat;if(!C||C.net63w)return;C.net63w=true;const f=C.shoot,N=this;C.shoot=function(t,e){if(t===N.G.brothers.active)N.shotN++;return f.call(this,t,e)}}
  // the slow things: which car, what clothes. Sent when they change and to whoever comes new
  looks(v){if((this.lookT=(this.lookT||0)-1)>0)return;this.lookT=6;if(!this.peers.size)return;if(v){const c={model:v.model,paint:v.paint,livery:v.livery,skin:v.skin,tune:typeof v.tune==="string"||(v.tune&&typeof v.tune==="object")?v.tune:undefined,custom:v.custom||undefined},j=JSON.stringify(c);if(j!==this.lastSpec&&j.length<3000){this.lastSpec=j;this.ev("car",c)}}
    const F=this.G.outfits,d={w:F.wear,f:F.fit},j=JSON.stringify(d);if(j!==this.lastFit){this.lastFit=j;this.ev("fit",d)}}
  // ---- figures for the draw list
  add(c){for(const p of this.peers.values())if(p.a.visible)c.push(p.a)}
  hands(){for(const p of this.peers.values()){const s=p.rc?.s[0];if(s?.gun&&!(p.a.visible&&P.people.rigs.active.has(p.a.id)))s.gun.visible=false}}
  // ---- riding along
  promptFor(m){const z=this.play?.cur?.K.prompt?.(m);if(z)return z;if(!this.peers.size||m.vehicle||this.ride63||m.inside||this.G.royale?.active)return null;for(const p of this.peers.values()){const v=p.car;if(!v||p.lost||Math.abs(v.sp||0)>4||!SEATS63(v))continue;if(Math.hypot(m.x-v.x,m.z-v.z)>v.def.W/2+2.6||Math.abs(m.y-v.y)>2.2)continue;let n=0;for(const q of this.peers.values())if(q.k===K63.ride&&q.last?.of===p.n)n++;if(n>=SEATS63(v))continue;return{text:"Ride with "+p.name,act:"net63",peer:p,seat:n+1}}return null}
  act(t){if(t?.act!=="net63")return false;if(t.rev){this.play?.cur?.K.help?.(t.rev);return true}this.getIn(t.peer,t.seat);return true}
  getIn(p,seat=1){const G=this.G,v=p.car,B=G.brothers;if(!v)return;this.ride63={n:p.n,seat,t:0};G.audio?.play?.("Car_Door_Open",v.x,v.y+1,v.z,.5);setTimeout(()=>G.audio?.play?.("Car_Door_Close",v.x,v.y+1,v.z,.5),800);B.cam.yaw=v.heading+PI63;B.cam.lastUser=-10;this.me.riding=v.id;this.toast("Riding with "+p.name)}
  getOut(){const r=this.ride63;if(!r)return;this.ride63=null;const G=this.G,B=G.brothers,m=this.me,v=this.peers.get(r.n)?.car||r.v;m.riding=null;if(v){const h=v.heading,l=(v.def?.W||1.9)/2+.75;let x=v.x+Math.sin(h)*l,z=v.z-Math.cos(h)*l;if(G.tiles.insideBuilding?.(x,z)){x=v.x-Math.sin(h)*l;z=v.z+Math.cos(h)*l}m.x=x;m.z=z;m.y=G.tiles.ground(x,z,(v.y||0)+1)??v.y;m.heading=h;B.cam.yaw=h+PI63}B.actor[B.active].visible=true;B.cam.lastUser=-10}
  // in place of the player's own step while in somebody else's car
  ride(dt){const r=this.ride63;if(!r)return false;const p=this.peers.get(r.n),v=p?.car,I=this.G.input,B=this.G.brothers,m=this.me;r.t+=dt;if(!v||m.vehicle||m.hp<=0||m.inside){this.getOut();return false}r.v=v;for(const k of["jump","hit","pickup","wheel"])I.consume(k);if(I.consume("use")&&r.t>.6){if(Math.abs(v.sp||0)<6){this.getOut();return false}this.toast("Too fast to get out")}
    m.x=v.x;m.z=v.z;m.y=v.y;m.heading=v.heading;B.speedNow=0;B.actor[B.active].visible=false;B.firstPerson=false;const c=I.takeLook(),h=B.cam;if(c.dx||c.dy){h.yaw+=c.dx*.0062;h.pitch=clamp63(h.pitch+c.dy*.0045,-.25,1.1);h.lastUser=this.G.time}return true}
  view(dt){const v=this.ride63?.v;if(v)this.G.brothers.followCam(dt,v.x,(v.y||0)+1.5,v.z,7.4,Math.abs(v.sp||0)>1?v.heading:null,1.5,.24)}
  // ---- to a friend, wherever they are
  goTo(p){const G=this.G,m=this.me;const no=!p.last||p.lost?p.name+" is not here yet":p.k>=K63.bus?p.name+" is on the Night Bus":G.wanted?.level?"Lose the police first":m.inside?"Go outside first":this.game||G.racing?.race||G.outbreak?.active||G.royale?.active?"Finish your game first":p.k===K63.fly||p.y>250?p.name+" is in the air":null;if(no)return this.toast(no);if(this.ride63)this.getOut();const a=p.h+PI63,x=p.x+Math.cos(a)*9,z=p.z+Math.sin(a)*9;G.teleport(x,z,p.h);this.toast("On the way to "+p.name)}
  blips(){const L=[];for(const p of this.peers.values())if(p.last&&!p.lost)L.push({id:"net"+p.n,cat:"net63",icon:"net63",x:p.x,z:p.z,heading:p.h,name:p.name,sub:p.mate?"In your group":"Player",net63:p});return L}
};
const SEATS63=v=>v.def.wheels===2||v.def.prop==="kart"||/^f1/.test(v.model)?0:Math.min(7,(v.def.seats||4)-1);
const SAYS63=["Follow me","Wait for me","Get in","Let's race","Zombies?","Let's rob a bank","Over here","Police!","Help!","Nice one","Sorry","Ready","Not yet","On my way","Yes","No","Thanks","See you later"];
