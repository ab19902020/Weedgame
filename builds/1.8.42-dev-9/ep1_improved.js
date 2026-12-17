te();var Mie={CAL:{name:"Cal",col:"#8fd0ff"},OLLIE:{name:"Ollie",col:"#ffcd6b"},GOON1:{name:"Kidnapper",col:"#ff8a7a"},GOON2:{name:"Kidnapper",col:"#ff8a7a"}},GH={x:-6787,z:-209},vi={firstRing:50,savedRing:75,recall:200,ringFor:24,near:[2500,3200],len:[3800,6500],fleeFar:85,carHp:100,ollieHp:100,bullet:1.4,bootRound:11,ram:{min:2,base:7,k:3.2,max:26,cool:.5},ollieRam:{min:14,k:1.3},pit:{spin:1.7,w:2.6,hp:55},spawnR:480,spotR:80,lostR:520,lostT:9,goonHp:100,home:[1300,2700],homeFar:3200},sS=(o14,t,e)=>Math.max(t,Math.min(e,o14)),vie=1,Eie=.33;var dy=o14=>o14<=0?0:o14>=1?1:o14*o14*(3-2*o14);function Tie(o14,t,e=15){let s=[],i=[0,0,0,0,0],n=0;for(let a of t){let r=o14.len[a>>1];for(let l=0;l<r;l+=e){o14.at(a,l,i);let c=s.at(-1);c&&(n+=Math.hypot(i[0]-c.x,i[2]-c.z)),s.push({x:i[0],z:i[2],dx:i[3],dz:i[4],d:n,h:a,s:l})}}return s}function F3t(o14,t){if(!o14.length)return null;if(t<=0)return{...o14[0],i:0};let e=0,s=o14.length-1;if(t>=o14[s].d)return{...o14[s],i:s};for(;s-e>1;){let r=e+s>>1;o14[r].d<=t?e=r:s=r}let i=o14[e],n=o14[s],a=(t-i.d)/Math.max(1e-6,n.d-i.d);return{x:i.x+(n.x-i.x)*a,z:i.z+(n.z-i.z)*a,dx:i.dx,dz:i.dz,d:t,h:i.h,s:i.s+(n.d-i.d)*a*(i.h===n.h?1:0),i:e}}function kie(o14,t){return t?o14>2500?6:o14>1500?9:o14>800?12:16:2}var Sie=/^(motorway|trunk|primary|secondary)$/;function N3t(o14,t,e,s=Math.random,i=vi.near,n=vi.len){let a=[0,0,0,0,0],r=[],l=[];for(let c=0;c<o14.len.length;c++){if(o14.dead?.[c]||!(o14.flags[c]&16)||!Sie.test(o14.classes[o14.cls[c]]||"")||o14.len[c]<40)continue;o14.at(c*2,o14.len[c]/2,a);let h=a[0]-t,d=a[2]-e,u=Math.hypot(h,d);if(u>=i[0]&&u<=i[1]){let f=(a[3]*h+a[4]*d)/u,p=o14.flags[c]&1;f>.35?r.push(c*2):f<-.35&&!p&&r.push(c*2+1)}u>i[0]+1500&&u<i[1]+n[1]&&l.push({e:c,x:a[0],z:a[2]})}for(let c=0;c<24&&r.length;c++){let h=r.splice(Math.floor(s()*r.length),1)[0];o14.at(h,o14.len[h>>1]/2,a);let d=a[0],u=a[2],f=d-t,p=u-e,m=Math.hypot(f,p),A=l.filter(g=>{let x=g.x-d,b=g.z-u,y=Math.hypot(x,b);return y>n[0]*.6&&y<n[1]*.85&&(x*f+b*p)/(y*m)>.2});for(let g=0;g<4&&A.length;g++){let x=A.splice(Math.floor(s()*A.length),1)[0],b=o14.flags[x.e]&1,y=x.e*2+(b?0:s()<.5?1:0),w=o14.route(o14.endNode(h),o14.startNode(y),{noService:true});if(!w)continue;let M=[h,...w,y],v=Tie(o14,M),E=v.at(-1)?.d||0;if(E>=n[0]&&E<=n[1]*1.3)return{hs:M,P:v}}}return null}var _ie={held:new Set,pressed:new Set,keys:new Set,padRun:false,padBrake:true,assists:1,consume:()=>false,takeLook:()=>({dx:0,dy:0}),axis:()=>({x:0,y:0}),driveControls:()=>({steer:0,gas:0,brake:0,lean:0,body:0,clutch:false,tricks:0})},LH=class{constructor(t){this.G=t,this.st=null,this.t=0,this.actors=[],this.q=[],this.cur=null,this.buf=new Map,this.lines=null,this.lips={},this.hold=false,this.cam=null,this.scene=false,this.flags={},this._m=new zt,this._q=new Vt,this._e=new Is,this._v=new G,this._s=new G(1,1,1),t.events?.on("impact",e=>this.onImpact(e))}get speaking(){return!!this.cur?.src}get active(){return!!this.st&&this.st!=="done"}load(){return this._loading?this._loading:this._loading=Promise.all([fetch("data/vo/ep1.json").then(t=>t.ok?t.json():null).catch(()=>null),fetch("audio/ep1/index.json").then(t=>t.ok?t.json():[]).catch(()=>[]),fetch("audio/ep1/lipsync.json").then(t=>t.ok?t.json():{}).catch(()=>({}))]).then(([t,e,s])=>{let i=new Set(e);this.lines=new Map,this.lips=s||{};for(let n of t?.lines||[])this.lines.set(n.id,{id:n.id,who:n.voice,text:n.text,rec:i.has(n.id),muffled:n.fx==="boot",call:n.fx==="call"});for(let n of this.lines.keys())/call_|go_|free_|end_/.test(n)&&this.clip(n)})}clip(t){if(this.buf.has(t))return this.buf.get(t);let e=this.G.audio?.ctx,s=this.lines?.get(t);if(!e||!s?.rec)return Promise.resolve(null);let i=fetch("audio/ep1/"+t+".mp3").then(n=>n.ok?n.arrayBuffer():Promise.reject(n.status)).then(n=>e.decodeAudioData(n)).catch(()=>null);return this.buf.set(t,i),i}say(t,{gap:e=.35,first:s=0}={}){Array.isArray(t)||(t=[t]);let i,n=new Promise(a=>i=a);return t.forEach((a,r)=>this.q.push({id:a,gap:r?e:s,done:r===t.length-1?i:null})),t.length||i(),n}bark(t,e=6){return this.cur||this.q.length||(this.flags["b_"+t]||0)>this.t?false:(this.flags["b_"+t]=this.t+e,this.say(t),true)}barkOne(t,e=6,s=t[0]){if(this.cur||this.q.length||(this.flags["k_"+s]||0)>this.t)return false;let i=t.filter(a=>!this.flags["said_"+a]),n=(i.length?i:t)[Math.floor(Math.random()*(i.length||t.length))];return this.flags["k_"+s]=this.t+e,this.flags["said_"+n]=1,this.say(n),true}drop(t){for(let e=this.q.length-1;e>=0;e--)this.lines?.get(this.q[e].id)?.who===t&&!this.q[e].done&&this.q.splice(e,1);if(this.cur?.line.who===t){let e=this.cur;try{e.src?.stop()}catch{}e.done?.(),this.endLine(e)}}hush(){for(let e of this.q)e.done?.();this.q.length=0;let t=this.cur;if(t){try{t.src?.stop()}catch{}t.done?.(),this.endLine(t)}}speaker(t){let e=this.G;return t==="CAL"?e.brothers?.actor?.[0]:t==="OLLIE"?this.ollie&&this.ollie.visible&&!this.ollie.inBoot?this.ollie:null:t==="GOON1"?this.goons?.[0]:t==="GOON2"?this.goons?.[1]:null}lineStep(t){let e=this.G,s=e.audio?.ctx,i=this.cur;if(i){if(i.wait&&(i.waitT=(i.waitT||0)+t)<4)return;let l=i.t0!=null&&s?s.currentTime-i.t0:i.el=(i.el||0)+t,c=this.speaker(i.line.who);c&&(c.mouth=i.line.rec?uJ(this.lips[i.line.id],l):l<i.dur?.25+.25*Math.sin(l*17)*Math.sin(l*5.3):0),i.mouthOf&&i.mouthOf!==c&&(i.mouthOf.mouth=0),i.mouthOf=c,(i.ended||l>i.dur+.15)&&(i.done?.(),this.endLine(i));return}let n=this.q[0];if(!n||(n.gap-=t,n.gap>0))return;this.q.shift();let a=this.lines?.get(n.id);if(!a){n.done?.();return}let r=this.cur={line:a,done:n.done,dur:Math.max(1.4,a.text.length*.062),t0:null};this.sub(a),!(!a.rec||!s||!e.audio?.on)&&(r.wait=true,this.clip(a.id).then(l=>{if(this.cur!==r||(r.wait=false,!l||!s))return;let c=s.createBufferSource(),h=s.createGain();c.buffer=l,h.gain.value=a.who.startsWith("GOON")?.92:1.05,c.connect(h),h.connect(e.audio.bus?.dialogue||e.audio.master),c.onended=()=>{r.ended=true,c.disconnect(),h.disconnect()},r.src=c,r.dur=l.duration,r.t0=s.currentTime,c.start()}))}endLine(t){this.cur===t&&(this.cur=null),t.mouthOf&&(t.mouthOf.mouth=0);let e=this.speaker(t.line.who);e&&(e.mouth=0),this.sub(null)}ui(){
  if(this.el)return this.el;
  let t=document.createElement("style");
  t.textContent=`
.ep-bar{position:fixed;left:0;right:0;height:10.5vh;background:linear-gradient(180deg,#000,#050608);z-index:60;pointer-events:none;transition:transform .65s cubic-bezier(.2,.7,.2,1)}
.ep-bar.top{top:0;transform:translateY(-100%)}.ep-bar.bot{bottom:0;transform:translateY(100%);background:linear-gradient(0deg,#000,#050608)}
.ep-cine .ep-bar{transform:none}
.ep-vig{position:fixed;inset:0;z-index:59;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 48%,transparent 52%,rgba(0,0,0,.55) 100%);transition:opacity .7s ease}
.ep-cine .ep-vig{opacity:1}
body.ep-cine #hud,body.ep-cine #gcRadioButton,body.ep-cine #gcRadioNow,body.ep-cine .reticle,body.ep-cine #reticle,body.ep-cine #wheel,body.ep-cine #speedo,body.ep-cine #touch,body.ep-cine #btns,body.ep-cine #bSpecial,body.ep-cine #banner,body.ep-cine #countyMeter,body.ep-cine #countyObjective,body.ep-cine #county .gate{display:none!important}
.ep-skip{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:max(12px,calc(5.2vh - 18px));z-index:65;pointer-events:auto;display:none;padding:8px 15px;border-radius:18px;border:1px solid rgba(255,255,255,.28);background:rgba(12,16,22,.78);color:#e8ecea;font:700 12px/1 'Segoe UI',Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;transition:background .15s,border-color .15s}
.ep-skip:hover,.ep-skip:active{background:rgba(255,205,107,.24);border-color:#ffcd6b}
.ep-skip.on{display:block}
.ep-sub{position:fixed;left:50%;bottom:13vh;transform:translateX(-50%);max-width:min(760px,88vw);z-index:62;pointer-events:none;text-align:center;
 font:600 clamp(14.5px,2.15vw,20px)/1.38 'Segoe UI',Arial,sans-serif;color:#f6f6f3;text-shadow:0 1px 3px #000;
 background:rgba(6,10,16,.76);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);padding:9px 18px;border-radius:10px;border:1px solid rgba(255,255,255,.1);border-left:3px solid var(--subCol,#ffcd6b);
 box-shadow:0 6px 24px rgba(0,0,0,.45);opacity:0;transition:opacity .2s}
.ep-sub b{font-weight:800;letter-spacing:.05em;margin-right:.45em}.ep-sub i{opacity:.78}
.ep-call{position:fixed;top:5vh;left:50%;transform:translate(-50%,-150%);z-index:63;width:min(380px,86vw);padding:13px 16px;border-radius:22px;
 background:linear-gradient(160deg,rgba(24,29,38,.96),rgba(10,13,18,.96));box-shadow:0 12px 42px rgba(0,0,0,.62);border:1px solid rgba(255,255,255,.12);
 display:flex;align-items:center;gap:13px;font:500 14px/1.25 'Segoe UI',Arial,sans-serif;color:#eef;transition:transform .55s cubic-bezier(.2,.8,.2,1)}
.ep-call.on{transform:translate(-50%,0)}
.ep-call .av{width:48px;height:48px;border-radius:50%;flex:none;background:radial-gradient(circle at 35% 30%,#ffcd6b,#b06a12);display:grid;place-items:center;font:800 21px Arial;color:#2a1600;box-shadow:0 2px 10px rgba(255,205,107,.35)}
.ep-call .nm{font-weight:800;font-size:17px;letter-spacing:.02em;display:flex;align-items:center;gap:8px}.ep-call .st{opacity:.76;font-size:12.5px;margin-top:2px;font-variant-numeric:tabular-nums}
.ep-call .wave{display:none;align-items:flex-end;gap:2.5px;height:14px}
.ep-call.live .wave{display:inline-flex}
.ep-call .wave i{width:3px;border-radius:2px;background:#6ee7b7;height:5px;animation:epWave .85s ease-in-out infinite alternate}
.ep-call .wave i:nth-child(2){animation-delay:.18s}.ep-call .wave i:nth-child(3){animation-delay:.36s}.ep-call .wave i:nth-child(4){animation-delay:.52s}
@keyframes epWave{0%{height:4px;opacity:.55}100%{height:14px;opacity:1}}
.ep-call .ans{margin-left:8px!important;flex:none;width:52px;height:52px;border-radius:50%;background:#1fb35a;border:0;color:#fff;font:800 11px Arial;cursor:pointer;box-shadow:0 0 0 0 rgba(31,179,90,.7);animation:epPulse 1.2s infinite}
.ep-call .dec{margin-left:auto;flex:none;width:52px;height:52px;border-radius:50%;background:#d8352a;border:0;color:#fff;font:800 10px Arial;cursor:pointer}
.ep-call.live .ans,.ep-call.live .dec{display:none}
@keyframes epPulse{0%{box-shadow:0 0 0 0 rgba(31,179,90,.7)}70%{box-shadow:0 0 0 14px rgba(31,179,90,0)}100%{box-shadow:0 0 0 0 rgba(31,179,90,0)}}
.ep-card{position:fixed;inset:0;z-index:64;display:grid;place-items:center;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 50%,rgba(6,10,16,.72),rgba(4,7,12,.88));transition:opacity .95s ease}
.ep-card.on{opacity:1}
.ep-card .in{text-align:center;color:#f5f2e9;text-shadow:0 4px 18px rgba(0,0,0,.9);padding:24px 32px;max-width:min(680px,90vw);transform:translateY(10px);transition:transform .9s cubic-bezier(.2,.8,.2,1)}
.ep-card.on .in{transform:none}
.ep-card .k{font:700 clamp(11px,1.4vw,13.5px)/1 'Segoe UI',Arial,sans-serif;letter-spacing:.52em;color:#ffcd6b;opacity:.92;margin-bottom:1.1em}
.ep-card .t{font:800 clamp(32px,6.6vw,68px)/1 Georgia,'Times New Roman',serif;letter-spacing:.1em}
.ep-card .rule{width:64px;height:2px;margin:18px auto 16px;background:linear-gradient(90deg,transparent,#ffcd6b,transparent);opacity:.85}
.ep-card.fail .k,.ep-card.fail .t{color:#ff6a5a}
.ep-card.fail .rule{background:linear-gradient(90deg,transparent,#ff6a5a,transparent)}
.ep-card .s{font:500 italic clamp(13.5px,1.8vw,18px)/1.45 Georgia,serif;opacity:.9;margin-top:.2em}
.ep-card .btns{margin-top:1.8em;display:flex;gap:12px;justify-content:center;pointer-events:auto}
.ep-card button{font:700 13.5px Arial;letter-spacing:.14em;padding:12px 24px;border-radius:26px;border:1px solid rgba(255,255,255,.38);background:rgba(12,18,26,.72);color:#fff;cursor:pointer;transition:background .15s,border-color .15s}
.ep-card button:hover,.ep-card button:active{background:#ffcd6b;color:#14181e;border-color:#ffcd6b}
.ep-bars{position:fixed;top:92px;left:50%;transform:translateX(-50%);width:min(330px,62vw);z-index:30;pointer-events:none;font:700 10.5px/1 Arial,sans-serif;letter-spacing:.13em;color:#ffcd6b;text-shadow:0 1px 2px #000;display:none}
.ep-bars .row{display:flex;align-items:center;gap:8px;margin-bottom:6px}.ep-bars .lab{width:74px;text-align:right}
.ep-bars .bar{flex:1;height:8px;border:1.5px solid rgba(255,205,107,.85);border-radius:5px;background:rgba(10,14,22,.6);overflow:hidden}
.ep-bars .bar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#ffcd6b,#ffe3a1);transition:width .2s}
.ep-bars .car i{background:linear-gradient(90deg,#9aa3ad,#d3d8de)}.ep-bars .ty{margin-left:82px;color:#d3d8de}`,document.head.appendChild(t);
  let e=(s,i="")=>{let n=document.createElement("div");return n.className=s,n.innerHTML=i,document.body.appendChild(n),n};
  let skipBtn=document.createElement("button");
  skipBtn.className="ep-skip";skipBtn.textContent="Skip scene \u203A";
  skipBtn.onclick=ev=>{ev.stopPropagation();this.skipScene()};
  document.body.appendChild(skipBtn);
  return this.el={
    vig:e("ep-vig"),top:e("ep-bar top"),bot:e("ep-bar bot"),skip:skipBtn,
    sub:e("ep-sub"),
    call:e("ep-call",'<div class="av">O</div><div><div class="nm">Ollie<span class="wave"><i></i><i></i><i></i><i></i></span></div><div class="st">Incoming call\u2026</div></div><button class="countySkip">Skip call</button><button class="dec">DECLINE</button><button class="ans">ANSWER</button>'),
    card:e("ep-card",'<div class="in"><div class="k"></div><div class="t"></div><div class="rule"></div><div class="s"></div><div class="btns"></div></div>'),
    bars:e("ep-bars",'<div class="row"><span class="lab">OLLIE</span><span class="bar"><i></i></span></div><div class="row car"><span class="lab">THEIR CAR</span><span class="bar car"><i></i></span></div><div class="ty"></div>')
  },
  this.el.call.querySelector(".ans").onclick=s=>{s.stopPropagation(),this.st==="ring"&&this.answer()},
  this.el.call.querySelector(".dec").onclick=s=>{s.stopPropagation(),this.decline()},
  this.el.call.querySelector(".countySkip").onclick=event=>{event.stopPropagation();if(this.st==="call")this.hush()},
  this.keys(),this.el
}
cinema(t){
  let ui=this.ui(),r=this.G.camera;
  document.body.classList.toggle("ep-cine",!!t);
  this.scene=!!t||this.st==="call";
  ui.skip.classList.toggle("on",!!t&&(this.st==="bootScene"||this.st==="arrive"));
  if(t){if(this._baseFov==null&&r)this._baseFov=r.fov}
  else if(this._baseFov!=null&&r){r.fov=this._baseFov;r.updateProjectionMatrix();this._baseFov=null}
}
skipScene(){
  let s=this.G;
  if(this.st==="bootScene"){
    this.hush();
    s.input.aimLatch=false;
    s.combat?.select?.(null);
    if(this.boot)this.boot.open=1;
    if(!this.ollie)this.makeOllie();
    let i=this.car,n=Math.cos(i.heading),a=Math.sin(i.heading),r=i.def.L/2,l=i.y||0;
    let mx=i.x-n*(r+.85),mz=i.z-a*(r+.85),cy=s.tiles.ground(mx,mz,l+1)??l;
    Object.assign(this.ollie,{x:mx,y:cy,z:mz,heading:i.heading+Math.PI,act:null,climb:null,climbDone:true,mode:"follow",visible:true});
    this.hold=false;this.cam=null;this.cinema(false);this.go("board");
    s.hud?.banner?.("Get in a car \u2014 Ollie\u2019s coming with you","clear",5)
  }else if(this.st==="arrive"){
    this.hush();
    if(this.ollie){this.ollie.mode="gone";this.ollie.visible=false}
    this.el?.skip?.classList.remove("on");
    if(!this.flags.card){this.flags.card=true;this.complete()}
  }
}
sub(t){
  let e=this.ui().sub;
  if(!t){e.style.opacity=0;return}
  let s=Mie[t.who]||{name:t.who,col:"#fff"};
  e.style.setProperty("--subCol",s.col);
  e.innerHTML=`<b style="color:${s.col}">${s.name.toUpperCase()}</b>${t.muffled?"<i>(from the boot) </i>":t.call?"<i>(on the phone) </i>":""}${t.text.replace(/</g,"&lt;")}`;
  e.style.opacity=1
}
card(t,e,s,i=[]){
  let n=this.ui().card,a=n.firstChild;
  if(!t){n.classList.remove("on");return}
  n.className="ep-card "+(t==="fail"?"fail":"");
  a.children[0].textContent=t==="fail"?"EPISODE ONE":t==="done"?"EPISODE ONE \xB7 COMPLETE":"EPISODE ONE";
  a.children[1].textContent=e;
  a.children[3].textContent=s||"";
  let r=a.children[4];
  r.innerHTML="";
  for(let[l,c]of i){let h=document.createElement("button");h.textContent=l,h.onclick=d=>{d.stopPropagation(),c()},r.appendChild(h)}
  requestAnimationFrame(()=>n.classList.add("on"))
}ring(t){let e=this.G.audio,s=e?.ctx;if(!t){if(this.ringer){try{this.ringer.g.gain.cancelScheduledValues(0),this.ringer.g.gain.setTargetAtTime(0,s.currentTime,.02);for(let r of this.ringer.o)r.stop(s.currentTime+.2)}catch{}this.ringer=null}return}if(!s||this.ringer)return;let i=s.createGain(),n=s.createBiquadFilter();i.gain.value=0,n.type="lowpass",n.frequency.value=2600;let a=[400,450].map(r=>{let l=s.createOscillator();return l.type="sine",l.frequency.value=r,l.connect(n),l.start(),l});n.connect(i),i.connect(e.bus?.dialogue||e.master),this.ringer={g:i,o:a,next:s.currentTime+.1}}ringStep(){let t=this.ringer,e=this.G.audio?.ctx;if(!t||!e||e.currentTime+.5<t.next)return;let s=t.next,i=t.g.gain,n=.11;for(let[a,r]of[[0,.4],[.6,1]])i.setValueAtTime(0,s+a),i.linearRampToValueAtTime(n,s+a+.015),i.setValueAtTime(n,s+r-.02),i.linearRampToValueAtTime(0,s+r);t.next=s+3,this.G.haptics?.rumble?.(.35,.2,380)}newGame(){this.pending=true,this.fresh=true}free(t){let e=this.G;return!t.inside&&!e.racing?.active&&!e.flight?.active&&!e.drone?.active&&!e.fishing?.active&&!e.garage?.open&&!e.dealers?.open&&!e.shipment?.active&&!e.parachute?.state&&!e.wanted?.hold&&!(e.wanted?.level>0)&&e.hud?.menu?.el?.hidden!==false&&!e.loading?.active&&!e._needGround}start(){this.reset(),this.flags={},this.path=null,this.k=null,this.load(),this.ui(),this.ringNow()}ringNow(){let t=this.G;this.go("ring"),this.ring(true),this.load();let e=this.ui().call;e.classList.remove("live"),e.querySelector(".st").textContent="Incoming call\u2026",e.classList.add("on");for(let s of["ollie","goonA","goonB"])t.people?.rigs?.load(s);this.calls=(this.calls||0)+1}reset(){
  let t=this.G;
  this.hush(),this.ring(false),this.cinema(false),this.hold=false,this.cam=null,this.camShake=0,
  this.car&&(t.traffic.remove(this.car),t.carDyn?.loose?.delete(this.car),this.car=null);
  for(let e of this.goons||[])e.dead||(e.gone=true);
  this.goons=null,this.ollie=null,this.actors.length=0,this.home=void 0,
  this.boot&&(this.boot.grp.removeFromParent(),this.boot=null),
  t.hud?.nav?.set?.(null),
  this.el&&(this.el.call.classList.remove("on","live"),this.el.bars.style.display="none",this.el.skip.classList.remove("on"),this.card(null)),
  t.brothers.actor[0].phoneT=0,this.phoneOn=false,this.phoneW=0,this.phone&&(this.phone.visible=false)
}ollieSite(){if(this.home!==void 0)return this.home;let t=this.G.interiors?.sites||[],e=null,s=80;for(let i of t){let n=Math.hypot(i.dx-GH.x,i.dz-GH.z);n<s&&(s=n,e=i)}return e}pickHome(t,e){let s=this.G.interiors?.sites||[],i=/^(terrace|semi|detached|bungalow|cottage)$/;this.home=void 0;let n=this.ollieSite();if(n&&Math.hypot(n.dx-t,n.dz-e)<vi.homeFar)return this.home=n,n;let a=null,r=1e9;for(let l of s){if(!i.test(l.kind||""))continue;let c=Math.hypot(l.dx-t,l.dz-e);if(c<vi.home[0]||c>vi.home[1])continue;let h=Math.abs(c-(vi.home[0]+vi.home[1])/2)+(l.kind==="terrace"||l.kind==="semi"?0:250);h<r&&(r=h,a=l)}return this.home=a||n||null,this.home}homeName(){return this.ollieSite()?.district||"Whitley"}outside(t,e){let s=-t.ay[0],i=-t.ay[1];return{x:t.dx+s*e,z:t.dz+i*e,h:Math.atan2(i,s)}}plan(){let t=this.G,e=t.brothers.me,s=e.vehicle&&t.brothers.vehicleOf(e)||e,i=N3t(t.net,s.x,s.z);return i||(i=N3t(t.net,s.x,s.z,Math.random,[vi.near[0]*.6,vi.near[1]*1.4],[vi.len[0]*.6,vi.len[1]*1.5])),i?.P||null}update(t){let e=this.G,s=e.brothers?.me;if(!s||(!this.st&&!this.armed&&!e.loading?.active&&e.hud?.menu?.el?.hidden!==false&&e.interiors?.ready&&!e._needGround&&(this.armed=true,this.pending=false,s.story?.ep1!=="done"&&!location.search.includes("noStory")&&(this.go("later"),this.laterT=this.fresh?18:38,this.load())),!this.st))return;this.t+=t,this.stT+=t;for(let n in this.flags)n.startsWith("cool_")&&(this.flags[n]-=t);this.lineStep(t),this.ringStep(),this.flags.titleAt!=null&&this.t-this.flags.titleAt>4.2&&(this.flags.titleAt=null,this.card(null)),this["s_"+this.st]?.call(this,t,s),this.st&&this.mission&&this.checkFail(s,t),this.goons&&this.goonsStep(t,s),this.ollieStep(t,s),this.barsStep(s),this.flashT=(this.flashT||0)-t}get mission(){return!!this.st&&!["later","ring","done","failed"].includes(this.st)}go(t){this.st=t,this.stT=0}s_later(t,e){if(this.G.calls?.S?.inbox?.ollie||this.G.calls?.busy()||this.G.phone?.open)return;this.free(e)&&(this.laterT-=t),this.laterT<=0&&this.ringNow()}s_ring(t,e){this.stT>2.5&&!this.flags["ringHint"+this.calls]&&(this.flags["ringHint"+this.calls]=true,this.G.hud?.banner?.("Ollie\u2019s calling \u2014 Triangle / F to answer, Circle / Backspace to decline","clear",7)),this.stT>vi.ringFor&&this.decline(true)}decline(t=false){if(this.st!=="ring")return;if(!t){this.ring(false);this.ui().call.classList.remove("on");this.go("later");countyText(this.G,"ollie");return}this.ring(false),this.ui().call.classList.remove("on"),this.go("later"),this.laterT=vi.recall,this.G.hud?.banner?.(t?"Missed call \u2014 Ollie. He\u2019ll ring back.":"Call declined \u2014 Ollie. He\u2019ll try you again.","clear",4),this.G.haptics?.rumble?.(.2,.1,80)}promptFor(t){if(this.st==="ring")return{text:"Answer the phone \u2014 Ollie (Circle / Backspace: decline)",act:"ep1Answer",d:0};if((this.st==="flee"||this.st==="boot")&&this.car&&!t.vehicle){let[e,s]=this.rearPoint(this.car,.9);if(Math.hypot(e-t.x,s-t.z)<3.4)return{text:"Shoot the lock off the boot \u2014 get Ollie out",act:"ep1Boot",d:0}}return null}act(t){return t.act==="ep1Answer"?(this.answer(),true):t.act==="ep1Boot"?(this.bootScene(),true):false}keys(){this._keys||(this._keys=true,addEventListener("keydown",t=>{this.st!=="ring"||t.repeat||(t.code==="KeyF"||t.code==="Enter"?(this.G.input?.pressed?.delete("use"),this.G.input?.held?.delete("use"),this.answer()):t.code==="Backspace"&&(t.preventDefault(),this.decline()))}))}answer(){
  let t=this.G,e=t.brothers.me;
  if(this.st!=="ring")return;
  this.ring(false),this.go("call"),this.flags={},this.path=null,this.k=null;
  let s=this.ui().call;
  s.classList.add("live","on"),s.querySelector(".st").textContent="On the call \xB7 00:00";
  this.hands=!!e.vehicle||!!e.swimming;
  this.hands||(this.hold=true,this.cinema(true),this.cam={kind:"face",beat:0,snap:true},this.phoneOn=true);
  this.scene=true;
  this.say(["EP1_call_01","EP1_call_02","EP1_call_03","EP1_call_04","EP1_call_05","EP1_call_06","EP1_call_07","EP1_call_08"],{gap:.16,first:.28}).then(()=>{
    this.st==="call"&&(this.phoneOn=false,this.ui().call.classList.remove("on"),this.cam=null,this.hold=false,this.cinema(false),
    this.card("title","HOLD TIGHT","01   /   Trace the blue signal"),this.flags.titleAt=this.t,
    this.say(["EP1_go_01","EP1_go_02"],{gap:.48,first:.45}),this.track())
  })
}
s_call(){
  let t=this.el?.call;
  if(t){
    let e=Math.floor(this.stT);
    if(t._rtcSecond!==e){
      t._rtcSecond=e;
      t.querySelector(".st").textContent="On the call \xB7 "+String(Math.floor(e/60)).padStart(2,"0")+":"+String(e%60).padStart(2,"0")
    }
  }
  // Direct dynamic camera cuts across the phone conversation beats
  if(this.cam?.kind==="face"){
    const id=this.cur?.line?.id||"";
    const beat=/07|08/.test(id)?3:/05|06/.test(id)?2:/03|04/.test(id)?1:0;
    if(beat!==this.cam.beat){
      this.cam.beat=beat;
      this.cam.beatT=0;
      this.cam.snap=true
    }
  }
}track(){let t=this.G;if(this.path||=this.plan(),this.k={d:this.k?.d??0,started:false},this.go("track"),this.scene=true,!this.path){t.hud?.banner?.("Ollie\u2019s phone has gone dead \u2014 he\u2019ll ring again","clear",5),this.go("later"),this.laterT=30;return}let e=t.brothers.me;t.hud?.banner?.(e.vehicle?"Follow Ollie\u2019s location \u2014 the blue dot on your map":"Get a car and follow Ollie\u2019s location \u2014 the blue dot on your map","clear",7),this.navT=0}dot(){return this.car?{x:this.car.x,z:this.car.z}:this.path?F3t(this.path,this.k.d):null}s_track(t,e){let s=this.G,i=this.path;if(!i){this.go("later"),this.laterT=30;return}let n=e.vehicle?s.brothers.vehicleOf(e):e,a=F3t(i,this.k.d),r=Math.hypot(a.x-n.x,a.z-n.z);if(e.vehicle&&(this.k.started=true),this.k.d=Math.min(i.at(-1).d,this.k.d+kie(r,this.k.started)*t),(this.navT-=t)<=0){this.navT=4;let l=s.hud?.nav;l&&(!l.pin||Math.hypot(l.pin.x-a.x,l.pin.z-a.z)>150)&&l.set({x:a.x,z:a.z,name:"Ollie\u2019s location"})}e.vehicle&&this.stT>14&&this.barkOne(["EP1_track_01","EP1_track_02","EP1_track_03","EP1_track_04"],22,"track"),r<1400&&!this.flags.call2&&(this.flags.call2=true,this.say(["EP1_call2_01","EP1_call2_02"],{gap:.5})),r<900&&!this.flags.gain&&(this.flags.gain=true,this.bark("EP1_track_05",1)),r<vi.spawnR&&e.vehicle&&this.spawnCar(a)}spawnCar(t){let e=this.G,s=e.traffic,i=s.spawnAt(t.h,sS(t.s,.5,e.net.len[t.h>>1]-.5),{kind:"kidnap",model:"saloon",paint:3816770,v:24});if(!i)return;s.byId.delete(i.id),i.id="ep1-kidnap",s.byId.set(i.id,i);let n=this.path.at(-1);Object.assign(i,{persistent:true,occupied:true,v0f:1,dest:e.net.endNode(n.h),lights:true}),this.car=i,this.carHp=vi.carHp,this.ollieHp??=vi.ollieHp,this.ollieHp=vi.ollieHp,this.c={v:i,armour:100,L:null},this.go("near"),e.hud?.banner?.("Not far now \u2014 a grey saloon, two men in the front","clear",5)}s_near(t,e){let s=this.G,i=this.car,n=s.brothers.vehicleOf(e)||e,a=Math.hypot(i.x-n.x,i.z-n.z);if(i.v0f=a>260?.72:a>140?.92:1.12,(this.navT-=t)<=0&&(this.navT=2,s.hud?.nav?.set({x:i.x,z:i.z,name:"Ollie\u2019s location"})),a<vi.spotR&&(this.flags.spot||(this.flags.spot=true,this.say(Math.random()<.5?"EP1_spot_01":"EP1_spot_02")),((this.flags.close=(this.flags.close||0)+t)>3.5||a<30)&&this.chase("seen")),a>900){let r=this.nearestOnPath(i.x,i.z);s.traffic.remove(i),this.car=null,this.k.d=r,this.go("track")}}nearestOnPath(t,e){let s=1e9,i=0;for(let n of this.path){let a=Math.hypot(n.x-t,n.z-e);a<s&&(s=a,i=n.d)}return i}chase(t){let e=this.G,s=this.car;!s||this.st==="chase"||(this.go("chase"),this.flags.lostT=0,this.c.L={stuckT:0,revT:0,ramT:0,ramCool:0,brakeT:0,brakeCool:3,turns:new Map},e.cashVans.takeWheel(s),e.hud?.nav?.set(null),e.hud?.banner?.("They\u2019ve clocked you \u2014 ram them off the road! Clip a back corner to spin them out. Go easy on the boot, Ollie\u2019s in it","pursuit",7),this.say(t==="shot"?["EP1_goon_01","EP1_chase_02"]:["EP1_goon_01","EP1_goon_02","EP1_chase_03"],{gap:.3}),this.ui().bars.style.display="block")}s_chase(t,e){let s=this.G,i=this.car,n=this.c,a=s.brothers.vehicleOf(e)||e,r=Math.hypot(i.x-a.x,i.z-a.z),l=Math.hypot(a.ph?.vx??0,a.ph?.vz??0),c=s.cashVans.driver(n,t);n.spin>0&&(n.spin-=t,c.throttle=0,c.brake=.2,c.handbrake=n.spin>vi.pit.spin*.45,c.steer=n.spinDir,c.assists=0),r>90&&(c.throttle=Math.min(c.throttle,Math.abs(i.sp||0)>l*.92+3?.15:c.throttle)),s.carDyn.drive(i,t,c),s.carDyn.flush(i),i.steerVis=i.steer,i.brake=c.brake>.1,i.reversing=i.sp<-.5;{let h=this._sweep||={v:null,x:0,z:0,speed:0};h.v=i,h.x=i.x,h.z=i.z,h.speed=Math.abs(i.sp),s.events.emit("vehicleSweep",h)}if(this.tyres(),this.carHp<=0||(i.flat||[]).filter(Boolean).length>=3){this.stopCar(this.carHp<=0?"wrecked":"rims");return}if(n.spin>0&&this.carHp<vi.pit.hp&&n.spin<vi.pit.spin*.6){this.stopCar("spun");return}if(n.stillT=Math.abs(i.sp||0)<1?(n.stillT||0)+t:0,n.stillT>5&&r<60){this.stopCar("stuck");return}if(r>vi.lostR){if(this.flags.lostT+=t,this.flags.lostT>vi.lostT){this.fail("lost");return}}else this.flags.lostT=0;r<120&&this.stT>6&&this.barkOne(["EP1_chase_01","EP1_chase_04","EP1_chase_05","EP1_chase_06","EP1_chase_03"],9,"chase")}tyres(){let t=this.car,e=(t.flat||[]).filter(Boolean).length;e>(this.flags.flats||0)&&(this.flags.flats=e,this.carHp-=8,this.G.audio?.shot?.("thud",t.x,t.z,.8,(t.y||0)+.4),this.hush(),this.say(e>=3?"EP1_tyre_03":e===1?"EP1_tyre_01":"EP1_tyre_02"),this.G.hud?.banner?.(e>=3?"On the rims \u2014 they\u2019re done":`Tyre gone \u2014 ${e} of 4`,"pursuit",2.5),this.st==="near"&&this.chase("shot"))}stopCar(t){let e=this.G,s=this.car;this.go("stopping"),s.smoking=this.carHp<40,s.hazard=true,e.hud?.banner?.(t==="rims"?"They\u2019re on the rims \u2014 the car\u2019s coming to a stop":t==="stuck"?"They\u2019re stuck \u2014 get over there":t==="spun"?"You\u2019ve spun them off the road!":"You\u2019ve run them off the road \u2014 the car\u2019s done","clear",4),this.c.offSteer=this.c.spinDir||(Math.random()<.5?1:-1),this.c.how=t,t!=="rims"&&(this.hush(),this.say(Math.random()<.5?"EP1_chase_04":"EP1_chase_06")),e.haptics?.rumble?.(.8,.6,260)}s_stopping(t){let e=this.G,s=this.car,i=this.c,n=i&&i.how!=="rims"&&i.how!=="stuck",a=this.stT<1.3;e.carDyn.drive(s,t,n?{throttle:a?.25:0,brake:a?.1:.8,steer:(i.offSteer||1)*(a?.85:.4),handbrake:this.stT>.35&&this.stT<1.1,assists:0}:{throttle:0,brake:.7,steer:0,handbrake:false,assists:1}),e.carDyn.flush(s),s.steerVis=s.steer,s.brake=true,(Math.abs(s.sp||0)<.4||this.stT>7)&&this.stopped()}stopped(){let t=this.G,e=this.car,s=t.brothers.me;Object.assign(e,{driven:false,parked:true,v:0,sp:0,hazard:true,crashed:true,occupied:true,brake:false}),t.carDyn.loose.delete(e),e.ph&&(e.ph.vx=e.ph.vz=e.ph.w=0);let i=e.heading,n=Math.cos(i),a=Math.sin(i),r=-a,l=n,c=e.def.W;this.goons=[1,-1].map((h,d)=>{let u=e.x+n*.2+r*h*(c/2+.55),f=e.z+a*.2+l*h*(c/2+.55),p=t.peds.adopt({x:u,y:t.tiles.ground(u,f,(e.y||0)+1)??e.y,z:f,look:this.goonLook(d),heading:Math.atan2(s.z-f,s.x-u)});return t.peds.list.includes(p)||t.peds.list.push(p),Object.assign(p,{gone:false,rig:d?"goonB":"goonA",_rk:1,foe:true,story:true,hp:vi.goonHp,speed:1.4,reactPose:"flee",reactT:120,fleeSp:4.7-d*.35,fleeTurn:h,side:h,reactHeading:Math.atan2(s.z-f,s.x-u)}),p}),this.go("flee"),this.ui().bars.style.display="none",this.pickHome(e.x,e.z),t.hud?.banner?.("They\u2019ve bailed out and they\u2019re legging it \u2014 drop them or let them run. Then get Ollie out of the boot","pursuit",7),this.say(["EP1_goon_06","EP1_fight_02"],{gap:.3,first:.6})}goonLook(t){let e=9+t*7,s=()=>(e=e*16807%2147483647)/2147483647,i=Es.randomLook(s);return Object.assign(i,{female:false,citizen:null,top:t?1911364:2237222,legs:1447706,hood:false,cap:false,beanie:false,bag:false,backpack:false,headphones:false,umbrella:null,coat:false,skirt:false,tights:false,shorts:false,h:1,build:.6})}down(t){return!t||t.dead||t.gone||(t.hp??100)<=0}away(t){return!t||t.gone||t.escaped}goonsStep(t,e){let s=this.G;if(this.goons){for(let i of this.goons){if(i.dead||i.gone||i.escaped||(i.hp??100)<=0)continue;let n=Math.hypot(i.x-e.x,i.z-e.z);!i.fight&&!i.impact&&!i.react&&i.fall==null&&(i.reactPose="flee",i.reactT=Math.max(i.reactT||0,20),i.fleeSp||=4.4,i.reactHeading=Math.atan2(e.z-i.z,e.x-i.x)+i.side*.55*Math.min(1,n/25)),n>vi.fleeFar&&!i.escaped&&(i.escaped=true,this.flags.gotAway||(this.flags.gotAway=true,s.hud?.banner?.("One of them\u2019s got away","clear",3))),i.escaped&&n>160&&(i.gone=true)}for(let i of this.goons)this.down(i)&&!i.gone&&!i._said&&(i._said=true,this.drop(i===this.goons[0]?"GOON1":"GOON2"),this.flags.stay||(this.flags.stay=true,this.say("EP1_fight_03",{first:.5})))}}s_flee(t,e){let s=this.G,i=this.goons[0];!this.flags.goon5&&!this.down(i)&&(i.hp??100)<vi.goonHp&&(this.flags.goon5=true,this.bark("EP1_goon_05",1)),this.goons.every(n=>this.down(n)||this.away(n))&&!this.flags.clear&&(this.flags.clear=true,this.go("boot"),s.hud?.banner?.("Get Ollie out \u2014 go round to the boot","clear",6))}s_boot(){}rearPoint(t,e=.75){let s=t.def.L/2+e;return[t.x-Math.cos(t.heading)*s,t.z-Math.sin(t.heading)*s]}bootScene(){
  let t=this.G,e=t.brothers,s=e.me,i=this.car;
  if(!i||this.st!=="boot"&&this.st!=="flee")return;
  this.go("bootScene"),this.hold=true,this.cinema(true),this.hush();
  let[n,a]=this.rearPoint(i,1.85);
  s.x=n,s.z=a,s.y=t.tiles.ground(n,a,(i.y||0)+1)??s.y,s.heading=i.heading,
  e.vel.x=e.vel.z=0,e.cam.yaw=s.heading+Math.PI,e.cam.pitch=.12,
  t.combat.select("pistol"),
  this.cam={kind:"bootIntro",snap:true},
  this.buildBoot(i),
  this.say(["EP1_free_01","EP1_free_02","EP1_free_03"],{gap:.28,first:.25}).then(()=>{
    this.st==="bootScene"&&(this.flags.aimAt=this.stT)
  })
}
s_bootScene(t,e){
  let s=this.G,i=this.car,n=this.flags;
  if(!n.opening){
    let[a,r]=this.rearPoint(i,.02),l=s.brothers;
    e.heading=Math.atan2(r-e.z,a-e.x),l.cam.yaw=e.heading+Math.PI,l.cam.pitch=.2;
    // Cut to tight over-the-shoulder aim when Cal warns Ollie away from the lock
    if((this.cur?.line?.id==="EP1_free_03"||n.aimAt!=null)&&this.cam?.kind==="bootIntro"){
      this.cam={kind:"shoulder",snap:true}
    }
  }
  if(n.aimAt!=null&&!n.fired&&(s.input.aimLatch=true,this.stT-n.aimAt>.82&&(n.fired=this.stT,this.shotNow=true,this.lockShot())),
    n.fired&&!n.opening&&this.stT-n.fired>.26&&(n.opening=this.stT,s.input.aimLatch=false,s.combat.select(null),s.audio?.play?.("Car_Trunk_Open",i.x,(i.y||0)+1,i.z,.55)),
    n.opening){
    let a=this.stT-n.opening;
    this.boot.open=a<.78?dy(a/.78):1+Math.sin((a-.78)*11)*Math.exp(-(a-.78)*4.2)*.055,
    a>.42&&!this.ollie&&this.makeOllie(),
    a>.45&&this.cam?.kind==="shoulder"&&(this.cam={kind:"boot",snap:true}),
    a>.45&&this.ollie&&this.ollie.climb==null&&!this.ollie.climbDone&&(this.ollie.climb=0)
  }
  if(this.ollie&&n.opening){
    // Keep Cal facing Ollie smoothly as he climbs out and reunites
    e.heading=Math.atan2(this.ollie.z-e.z,this.ollie.x-e.x)
  }
  this.ollie?.climbDone&&!n.freed&&(n.freed=true,this.cam={kind:"two",snap:true},
    this.say(["EP1_free_04","EP1_free_05"],{gap:.32,first:.25}).then(()=>{
      this.st==="bootScene"&&(this.hold=false,this.cam=null,this.cinema(false),s.combat.select(null),this.go("board"),this.ollie.mode="follow",
      s.hud?.banner?.("Get in a car \u2014 Ollie\u2019s coming with you","clear",5))
    }))
}
lockShot(){
  let t=this.G,e=this.car,[s,i]=this.rearPoint(e,.02),n=(e.y||0)+.86;
  this.camShake=.28;
  t.breakables?.scrape?.(s,n,i,0,0,14);
  t.breakables?.scrape?.(s,n+.05,i,0,.5,10);
  t.audio?.shot?.("iron",s,i,1,n);
  t.combat?.fx?.flash?.(new G(s,n,i),new G(-Math.cos(e.heading),.15,-Math.sin(e.heading)),.5);
  t.haptics?.rumble?.(.75,.55,190)
}buildBoot(t){let e=this.G,s=t.def.L/2,i=-s*.985,n=-s*.66,a=.96,r=1.062,l=Math.atan2(r-a,n-i),c=Math.hypot(n-i,r-a),h=t.def.W*.79,d=new Gt;d.matrixAutoUpdate=false;let u=new ze({color:t.paint??3816770,metalness:.55,roughness:.32}),f=new ze({color:723725,roughness:.95}),p=new ze({color:1842465,roughness:1}),m=new Gt;m.position.set((i+n)/2,(a+r)/2+.008,0),m.rotation.z=l;let A=new at(new St(c*.97,.012,h*.97),f);m.add(A);let g=new at(new St(c*.9,.02,h*.9),p);g.position.y=-.42,m.add(g);for(let T of[-1,1]){let k=new at(new St(c*.92,.42,.02),f);k.position.set(0,-.21,T*h*.46),m.add(k)}d.add(m);let x=new Gt;x.position.set(n,r+.012,0);let b=new St(c,.038,h);b.translate(-c/2,.019,0);let y=new at(b,u);x.add(y);let w=new ze({color:new Lt(t.paint??3816770).multiplyScalar(.62),metalness:.35,roughness:.55}),M=new at(new St(c*.98,.008,h*.98),w);M.position.set(-c/2,-.002,0),x.add(M);let v=new at(new St(c*.62,.012,h*.6),new ze({color:2895155,roughness:.9}));v.position.set(-c*.52,-.008,0),x.add(v);for(let T of[-1,1]){let k=new at(new St(c*.9,.022,.05),w);k.position.set(-c/2,-.012,T*h*.38),x.add(k)}let E=new Ml(16769712,0,2.2,2);E.position.set(-c*.3,-.05,0),x.add(E),d.add(x),e.scene.add(d),this.boot={grp:d,hinge:x,hole:m,slope:l,open:0,lamp:E,y:a}}sync(){let t=this.G,e=this.boot,s=this.car;if(!e||!s)return;s._bm&&s._bmF===t.vehicleRenderer?.frameNo?e.grp.matrix.copy(s._bm):(this._e.set(s.roll||0,-s.heading,s.pitch||0,"YXZ"),this._q.setFromEuler(this._e),e.grp.matrix.compose(this._v.set(s.x,s.y,s.z),this._q,this._s)),e.grp.matrixWorldNeedsUpdate=true;let i=e.open||0;e.grp.visible=i>.001&&!s.hidden,e.hinge.rotation.z=e.slope-i*1.72,e.lamp.intensity=Math.min(1,i)*1.6}ollieLook(){let t=1234,e=()=>(t=t*16807%2147483647)/2147483647,s=Es.randomLook(e),i=this.G.brothers.actor[0].look;return Object.assign(s,{female:false,citizen:null,skin:i?.skin??s.skin,hair:3022872,top:5198642,legs:3426667,hood:false,cap:false,beanie:false,bag:false,backpack:false,headphones:false,coat:false,skirt:false,tights:false,shorts:false,h:1,build:.34,shoe:1})}makeOllie(){let t=this.car,e=t.heading,s=t.def.L/2,i=t.x-Math.cos(e)*s*.8,n=t.z-Math.sin(e)*s*.8;this.ollie={id:"ollie",rig:"ollie",story:true,look:this.ollieLook(),x:i,y:(t.y||0)+.52,z:n,heading:e+Math.PI,visible:true,alpha:1,t:0,phase:0,speed:0,speedNow:0,gaitSpeed:0,mouth:0,mode:"boot",climb:null,sitRig:true},this.actors.push(this.ollie)}hasClip(t,e){return!!this.G.people?.rigs?.templates?.get(t.rig)?.animations?.some(s=>s.name===e)}climbStep(t,e){let s=this.car,i=s.heading,n=Math.cos(i),a=Math.sin(i),r=s.def.L/2,l=s.y||0,c=this.G.tiles.ground(t.x,t.z,l+1)??l;t.climb+=e;let h=t.climb,d=s.x-n*r*.78,u=s.z-a*r*.78,f=s.x-n*r*.98,p=s.z-a*r*.98,m=s.x-n*(r+.8),A=s.z-a*(r+.8);t.heading=i+Math.PI,t.speedNow=0,t.gaitSpeed=0;let g=[1.1,2.6,3.35,3.9];if(h<g[0])t.act={clip:"sit",id:"o-sit",scale:1,fade:.01},t.x=d,t.z=u,t.y=l+.4-(1-dy(h/g[0]))*.12;else if(h<g[1]){let x=dy((h-g[0])/(g[1]-g[0]));t.act={clip:this.hasClip(t,"run_upstairs")?"run_upstairs":"standing_relax",id:"o-up",scale:.55,fade:.3},t.x=d+(f-d)*x,t.z=u+(p-u)*x,t.y=l+.4+x*.28}else if(h<g[2]){let x=(h-g[1])/(g[2]-g[1]);t.act={clip:this.hasClip(t,"jump")?"jump":"standing_relax",id:"o-hop",scale:1.25,fade:.12},t.x=f+(m-f)*dy(x),t.z=p+(A-p)*dy(x),t.y=l+.68+(c-l-.68)*x+Math.sin(x*Math.PI)*.22}else h<g[3]?(t.act={clip:"standing_relax",id:"o-land",scale:1,fade:.25},t.x=m,t.z=A,t.y=c):(t.act=null,t.x=m,t.z=A,t.y=c,t.climb=null,t.climbDone=true,t.mode="stand")}seat(t,e){let s=e.heading,i=Math.cos(s),n=Math.sin(s),a=-n,r=i,l=e.def?.L||4.4,c=e.def?.W||1.8,h=e.def?.H||1.45,d=-l*.06,u=-c*.22,f=(e.y||0)+Math.max(.42,h*.3+.12),p=t.look?.h||1;if(t.heading=s,t.pose="seated",t.speedNow=0,t.act=null,t.visible=!e.hidden,t.sitRig){let m=Eie,A=-.026*p,g=.64*p,x=A*Math.cos(m)-g*Math.sin(m),b=g*Math.cos(m)+A*Math.sin(m);t.x=e.x+i*(d-x)+a*u,t.z=e.z+n*(d-x)+r*u,t.y=f+.04-b,t.tiltX=-m;return}t.x=e.x+i*d+a*u,t.z=e.z+n*d+r*u,t.y=f-.87*p}ollieStep(t,e){let s=this.ollie;if(!s)return;let i=this.G,n=i.brothers;if(s.t+=t,s.climb!=null){this.climbStep(s,t);return}if(s.mode==="seated"){let r=i.traffic.byId.get(s.car);if(!r||r.dead||r.burning||r.burnt){s.mode="follow",s.pose=null,s.car=null,s.tiltX=0;return}this.seat(s,r),e.vehicle&&e.vehicle!==s.car&&(this.unseat(s,r),s.mode="follow");return}if(s.mode==="gone"){s.alpha=Math.max(0,s.alpha-t*1.5),s.alpha<=0&&(s.visible=false);return}if(s.mode==="walkTo"){this.walk(s,s.to.x,s.to.z,1.4,t);return}if(s.mode!=="follow"){s.speedNow=0,s.pose=null;return}let a=e.vehicle?n.vehicleOf(e):null;if(a&&a.def?.wheels!==2){let r=a.heading,l=a.x+Math.sin(r)*(a.def.W/2+.55),c=a.z-Math.cos(r)*(a.def.W/2+.55),h=Math.hypot(l-s.x,c-s.z);if(h<.7||h<2.2&&Math.abs(a.sp||0)<1){s.mode="seated",s.car=a.id,i.audio?.play?.("Car_Door_Close",a.x,(a.y||0)+1,a.z,.35),this.seat(s,a);return}this.walk(s,l,c,h>6?4.2:2.2,t),Math.abs(a.sp||0)>3&&h>3&&!this.flags.waitHint&&(this.flags.waitHint=true,i.hud?.banner?.("Wait for Ollie to get in","clear",3))}else{let r=Math.hypot(e.x-s.x,e.z-s.z);r>2.4?this.walk(s,e.x,e.z,r>7?4.2:1.6,t,2.2):(s.speedNow=0,s.heading=Math.atan2(e.z-s.z,e.x-s.x)),a&&a.def?.wheels===2&&!this.flags.bikeHint&&(this.flags.bikeHint=true,i.hud?.banner?.("Ollie needs a car, not a bike","clear",3))}}unseat(t,e){let s=e.heading,i=e.def.W/2+.7;t.x=e.x+Math.sin(s)*i,t.z=e.z-Math.cos(s)*i,t.y=this.G.tiles.ground(t.x,t.z,(e.y||0)+1)??e.y,t.pose=null,t.car=null,t.tiltX=0}walk(t,e,s,i,n,a=.15){let r=Math.hypot(e-t.x,s-t.z);if(r<=a)return t.speedNow=0,true;let l=Math.atan2(s-t.z,e-t.x),c=Math.min(r-a,i*n),h=t.x+Math.cos(l)*c,d=t.z+Math.sin(l)*c;return this.G.brothers.collideCircle&&([h,d]=this.G.brothers.collideCircle(h,d,.3,t.y)),t.x=h,t.z=d,t.heading=l,t.speedNow=i,t.gaitSpeed=i,t.pose=null,t.y=this.G.tiles.ground(t.x,t.z,t.y+1)??t.y,t.phase=(t.phase+n*i*2.2)%6.283,false}s_board(t,e){let s=this.G,i=this.ollie;if(i.mode==="stand"&&i.climb==null&&(i.mode="follow"),i.mode==="seated"&&e.vehicle===i.car){this.go("home");let n=this.ollieSite(),a=n?this.outside(n,2):GH;s.hud?.nav?.set({x:a.x,z:a.z,name:"Ollie\u2019s mum\u2019s house, "+this.homeName()}),s.hud?.banner?.("Drive Ollie home \u2014 his mum\u2019s in "+this.homeName(),"clear",6),this.drive={t:0,beat:0}}else this.stT>25&&!this.flags.wait1&&(this.flags.wait1=true,this.say("EP1_ollie_wait"))}s_home(t,e){let s=this.G,i=this.ollie,n=this.drive,a=s.brothers.vehicleOf(e);if(!(i.mode==="seated"&&e.vehicle===i.car)){n.out=(n.out||0)+t,n.out>12&&!this.flags["wait_"+Math.floor(this.stT/60)]&&(this.flags["wait_"+Math.floor(this.stT/60)]=1,this.bark("EP1_ollie_wait",30));return}n.out=0,n.t+=t;let c=[[5,["EP1_home_01","EP1_home_02","EP1_home_03","EP1_home_04"]],[40,["EP1_home_05"]],[62,["EP1_home_06","EP1_home_07"]],[95,["EP1_home_08","EP1_home_09"]],[150,["EP1_hurry_01"]]][n.beat];c&&n.t>c[0]&&!this.cur&&!this.q.length&&(n.beat++,this.say(c[1],{gap:.45}));let h=this.ollieSite(),d=h?this.outside(h,2):GH,u=Math.hypot(a.x-d.x,a.z-d.z);u<35&&!this.flags.slowHint&&(this.flags.slowHint=true,s.hud?.banner?.("This is it \u2014 pull up outside","clear",3)),u<32&&Math.abs(a.sp||0)<2.2&&this.arrive(a,h,d)}arrive(t,e,s){
  let i=this.G,n=this.ollie;
  // Bring player vehicle cleanly to a halt so it never rolls into Ollie during the goodbye
  t.sp=0;if(t.ph){t.ph.vx=0;t.ph.vz=0;t.ph.w=0}
  this.go("arrive"),this.hold=true,this.cinema(true),this.hush(),i.hud?.nav?.set(null),
  this.unseat(n,t),n.mode="stand",n.heading=Math.atan2(t.z-n.z,t.x-n.x),
  i.audio?.play?.("Car_Door_Close",t.x,(t.y||0)+1,t.z,.45),
  this.cam={kind:"goodbye",v:t,snap:true},
  this.say(["EP1_end_01","EP1_end_02"],{gap:.45,first:.85}).then(()=>{
    if(this.st!=="arrive")return;
    n.mode="walkTo";
    n.to=e?{x:e.dx,z:e.dz}:s;
    this.flags.walkOff=this.stT;
    if(this.cam)this.cam.snap=true
  })
}
s_arrive(t){
  let e=this.ollie,v=this.cam?.v||this.G.brothers.vehicleOf(this.G.brothers.me);
  if(v){v.sp=0;if(v.ph){v.ph.vx=0;v.ph.vz=0;v.ph.w=0}}
  if(e.mode==="stand"){
    v&&(e.heading=Math.atan2(v.z-e.z,v.x-e.x));
    let i=this.G.tiles.ground(e.x,e.z,(v?.y??e.y)+1.5);
    i!=null&&(e.y=i)
  }
  this.flags.walkOff!=null&&(
    e.mode==="walkTo"&&Math.hypot(e.to.x-e.x,e.to.z-e.z)<.55&&(e.mode="gone"),
    this.stT-this.flags.walkOff>4.0&&!this.flags.card&&(this.flags.card=true,this.el?.skip?.classList.remove("on"),this.complete())
  )
}complete(){let t=this.G,e=t.brothers.me;e.story={...e.story||{},ep1:"done"},t.save?.now?.(),this.go("done"),this.card("done","HOLD TIGHT","Ollie\u2019s home. He owes you one \u2014 and he\u2019ll call you soon.",[["CONTINUE",()=>this.finish()]]),this.flags.doneAt=this.t}s_done(){let t=this.ollie;t?.mode==="walkTo"&&Math.hypot(t.to.x-t.x,t.to.z-t.z)<.4&&(t.mode="gone")}finish(){let t=this.G;this.card(null),this.hold=false,this.cam=null,this.cinema(false),this.scene=false,this.boot&&(this.boot.grp.removeFromParent(),this.boot=null),this.car&&(t.traffic.retire?.(this.car),this.car.occupied=false,this.car=null),this.ollie=null,this.actors.length=0;for(let e of this.goons||[])e.story=false;this.goons=null,this.st=null,t.hud?.banner?.("Free roam \u2014 the world\u2019s yours","clear",4)}checkFail(t,e){let s=this.G,i=s.wanted?.hold?.kind;if(i==="wasted"||i==="busted"){this.fail(i);return}if(this.ollieHp<=0){this.fail("dead");return}let n=this.car;if(n&&!this.ollie&&(n.burnt||n.dead)){this.fail("dead");return}n&&!this.ollie&&n.burning&&(this.flags.fireT=(this.flags.fireT||0)+e,this.flags.fireWarn||(this.flags.fireWarn=true,s.hud?.banner?.("Their car\u2019s on fire \u2014 Ollie\u2019s in the boot!","pursuit",4)),this.flags.fireT>7&&this.fail("dead"))}fail(t){let e=this.G;if(this.st==="failed")return;this.go("failed"),this.hold=false,this.cam=null,this.cinema(false),this.ring(false),this.hush();let s=t==="dead"?"EP1_fail_dead":t==="lost"?"EP1_fail_lost":null;s&&this.say(s,{first:.4}),this.ui().bars.style.display="none";let i={dead:"Ollie didn\u2019t make it.",lost:"They got away with him.",wasted:"You were taken down.",busted:"You got nicked."}[t]||"It went wrong.";this.card("fail","FAILED",i,[["RETRY",()=>this.retry()],["QUIT",()=>this.quit()]])}retry(){this.reset(),this.flags={},this.k=null,this.path=null,this.track(),this.scene=true}quit(){let t=this.G;this.reset(),this.scene=false,this.flags={},this.path=null,this.go("later"),this.laterT=vi.recall,t.hud?.banner?.("Free roam \u2014 Ollie will ring again","clear",5)}s_failed(){this.G.input?.pressed?.has("use")&&(this.G.input.pressed.delete("use"),this.retry())}carShot(t,e,s,i){if(t!==this.car||!this.car||this.st==="bootScene")return;let n=(s?.damage??30)/30;e===1&&i>.42&&i<1.15&&!this.boot?(this.ollieHp-=vi.bootRound*n,this.flashT=.35,this.hush(),this.say(["EP1_boot_03","EP1_boot_01","EP1_boot_02"][Math.floor(Math.random()*3)]),this.flags.bootWarn||(this.flags.bootWarn=true,this.G.hud?.banner?.("Not the boot \u2014 Ollie\u2019s in there!","pursuit",3))):this.carHp-=vi.bullet*n,this.st==="near"&&this.chase("shot")}onImpact(t){let e=this.car,s=this.G,i=s.brothers?.me;if(!e||!t||!i)return;let n=t.v?.player||i.vehicle&&t.v?.id===i.vehicle;if((this.st==="near"||this.st==="chase")&&n&&Math.hypot(t.x-e.x,t.z-e.z)<e.def.L/2+2.4){if(t.speed<vi.ram.min||this.t-(this.flags.ramAt??-9)<vi.ram.cool)return;this.flags.ramAt=this.t,this.flags.rams=(this.flags.rams||0)+1;let a=e.heading,r=Math.cos(a),l=Math.sin(a),c=t.x-e.x,h=t.z-e.z,d=c*r+h*l,u=-c*l+h*r,f=e.def.L/2,p=e.def.W/2,m=d<-f*.25,A=m&&Math.abs(u)>p*.35,g=d<-f*.55&&!A,x=Math.min(vi.ram.max,vi.ram.base+(t.speed-vi.ram.min)*vi.ram.k);(A||!m&&Math.abs(u)>p*.6)&&(x*=1.3),this.carHp-=x;let b=this.c;if(A&&b&&e.ph){let y=i.vehicle?s.brothers.vehicleOf(i):null,w=y?.ph?.vx??0,M=y?.ph?.vz??0,v=Math.hypot(w,M)||1,E=sS((c*M-h*w)/v,-1.6,1.6);e.ph.w+=Math.sign(E||u)*vi.pit.w*(.6+Math.min(1,t.speed/10)*.6),b.spin=vi.pit.spin,b.spinDir=Math.sign(E||u)*vie,this.flags.pitDone||(this.flags.pitDone=true,s.hud?.banner?.("Spun him! Keep on them","pursuit",2.5))}this.flags.rams===1&&!A&&s.hud?.banner?.("That\u2019s it \u2014 keep ramming! Clip a back corner to spin them","pursuit",3.5),s.haptics?.rumble?.(.5+Math.min(.4,t.speed/30),.4,140),g&&t.speed>vi.ollieRam.min?(this.ollieHp-=(t.speed-vi.ollieRam.min)*vi.ollieRam.k,this.flashT=.35,Math.random()<.7&&(this.hush(),this.say(Math.random()<.5?"EP1_boot_02":"EP1_boot_04"))):this.flags.rams%2===1&&this.barkOne(["EP1_chase_01","EP1_chase_04","EP1_chase_05","EP1_chase_06"],6,"ram"),this.st==="near"&&this.chase("rammed");return}this.st==="home"&&n&&t.speed>12&&this.ollie?.mode==="seated"&&this.bark("EP1_ollie_hurt_01",25)}barsStep(t){let e=this.el;if(!e||e.bars.style.display==="none"||!this.car)return;let s=sS(this.ollieHp/vi.ollieHp,0,1),i=sS(this.carHp/vi.carHp,0,1),[n,a]=e.bars.querySelectorAll(".bar i");n.style.width=(s*100).toFixed(1)+"%",a.style.width=(i*100).toFixed(1)+"%",n.style.background=this.flashT>0?"#ff4030":s<.35?"linear-gradient(90deg,#c41e1e,#ff5a3a)":"";let r="TYRES "+(this.car.flat||[0,0,0,0]).map(l=>l?"\u25CB":"\u25CF").join(" ");e._ty!==r&&(e._ty=r,e.bars.querySelector(".ty").textContent=r)}holdStep(t){let e=this.G,s=e.brothers,i=s.cam.foot;this.cam&&(s.cam.foot=0),s.update(t,_ie);let n=!!this.shotNow;if(this.shotNow=false,e.combat.update(t,n,false),s.cam.foot=i,this.cam){s.firstPerson=false,s.scopeActive=false,e.combat?.fpArms?.hide?.();let a=s.actor[s.active],r=a&&e.people?.rigs?.active?.get?.(a.id);a&&(a.visible=true),r?.root&&(r.root.visible=true)}this.camera(t)}safeCam(f,p,m,altF,altM,minClear=.45){
  let e=this.G;
  if(altF!=null&&e.tiles?.insideBuilding?.(f,m)&&!e.tiles?.insideBuilding?.(altF,altM)){f=altF;m=altM}
  let g=e.tiles?.ground?.(f,m,p+2);
  if(g!=null&&p<g+minClear)p=g+minClear;
  return[f,p,m]
}
camera(t){
  let e=this.G,s=e.brothers,i=s.me,n=s.actor[0],a=this.cam;
  if(!a)return;
  let r=e.camera,l=i.heading,c=Math.cos(l),h=Math.sin(l),d=-h,u=c,f,p,m,A,g,x,targetFov=46;
  a.elapsed=(a.elapsed||0)+t;
  a.beatT=(a.beatT||0)+t;
  if(a.kind==="room"){
    let w=dy(Math.min(1,this.stT/6)),M=3.1-w*1.1;
    f=i.x+c*M+d*(.9-w*.5),m=i.z+h*M+u*(.9-w*.5),p=i.y+1.75-w*.15,A=i.x,g=i.y+1.35,x=i.z;targetFov=48
  }else if(a.kind==="face"){
    // 4 dynamic story-synced shots across Ollie's distress call!
    let beat=a.beat||0,bt=dy(Math.min(1,a.beatT/4.2));
    if(beat===0){
      // Shot 1: Casual 3/4 medium establishing as Cal answers
      let M=1.82-bt*.22;
      f=i.x+c*M-d*(.68-.12*bt);m=i.z+h*M-u*(.68-.12*bt);p=i.y+1.62-.04*bt;
      A=i.x;g=i.y+1.46;x=i.z;targetFov=46;
      [f,p,m]=this.safeCam(f,p,m,i.x+c*M+d*.68,i.z+h*M+u*.68)
    }else if(beat===1){
      // Shot 2: Tight tense close-up pushing in as Cal realizes Ollie's been kidnapped
      let M=1.18-bt*.16;
      f=i.x+c*M-d*(.28-.1*bt);m=i.z+h*M-u*(.28-.1*bt);p=i.y+1.6-.03*bt;
      A=i.x;g=i.y+1.54;x=i.z;targetFov=40;
      [f,p,m]=this.safeCam(f,p,m,i.x+c*M+d*.28,i.z+h*M+u*.28)
    }else if(beat===2){
      // Shot 3: Urgent side-profile / OTS looking past Cal's phone out toward the street
      let M=.45-bt*.18;
      f=i.x+c*M-d*(1.05-.12*bt);m=i.z+h*M-u*(1.05-.12*bt);p=i.y+1.58;
      A=i.x+c*.55;g=i.y+1.5;x=i.z+h*.55;targetFov=44;
      [f,p,m]=this.safeCam(f,p,m,i.x+c*M+d*1.05,i.z+h*M+u*1.05)
    }else{
      // Shot 4: Heroic slight low-angle push-in on "Hold tight, cuz. I'm on my way."
      let M=1.32-bt*.24;
      f=i.x+c*M-d*(.34-.18*bt);m=i.z+h*M-u*(.34-.18*bt);p=i.y+1.45+.04*bt;
      A=i.x;g=i.y+1.56;x=i.z;targetFov=42;
      [f,p,m]=this.safeCam(f,p,m,i.x+c*M+d*.34,i.z+h*M+u*.34)
    }
  }else if(a.kind==="mouth"){
    f=i.x+c*.55,m=i.z+h*.55,p=i.y+1.6,A=i.x,g=i.y+1.6,x=i.z;targetFov=42
  }else if(a.kind==="bootIntro"){
    // Low side-3/4 establishing shot of Cal confronting the closed boot
    let w=this.car,M=w.heading,vx=Math.cos(M),vz=Math.sin(M),sx=-vz,sz=vx,T=w.def.L/2,bt=dy(Math.min(1,a.elapsed/4.2));
    let f1=w.x-vx*(T+2.85)+sx*(2.15-.35*bt),m1=w.z-vz*(T+2.85)+sz*(2.15-.35*bt);
    let f2=w.x-vx*(T+2.85)-sx*(2.15-.35*bt),m2=w.z-vz*(T+2.85)-sz*(2.15-.35*bt);
    [f,p,m]=this.safeCam(f1,(w.y||0)+1.38+.12*bt,m1,f2,m2);
    A=(i.x+(w.x-vx*T))*.5;x=(i.z+(w.z-vz*T))*.5;g=(w.y||0)+1.15;targetFov=44
  }else if(a.kind==="shoulder"){
    // Tight dramatic over-the-shoulder aim down the barrel at the boot lock
    let w=this.car,[M,v]=this.rearPoint(w,.02),E=Math.cos(w.heading),T=Math.sin(w.heading),bt=dy(Math.min(1,a.elapsed/2.2));
    let f1=i.x-E*(1.08-.24*bt)-T*.46,m1=i.z-T*(1.08-.24*bt)+E*.46;
    let f2=i.x-E*(1.08-.24*bt)+T*.46,m2=i.z-T*(1.08-.24*bt)-E*.46;
    [f,p,m]=this.safeCam(f1,i.y+1.58-.06*bt,m1,f2,m2);
    A=M,g=(w.y||0)+.88,x=v;targetFov=40
  }else if(a.kind==="boot"){
    // Smooth crane angle framing the glowing open boot & Ollie climbing out
    let w=this.car,M=w.heading,vx=Math.cos(M),vz=Math.sin(M),sx=-vz,sz=vx,T=w.def.L/2,bt=dy(Math.min(1,a.elapsed/3.6));
    let f1=w.x-vx*(T+2.85-.45*bt)+sx*(2.35-.35*bt),m1=w.z-vz*(T+2.85-.45*bt)+sz*(2.35-.35*bt);
    let f2=w.x-vx*(T+2.85-.45*bt)-sx*(2.35-.35*bt),m2=w.z-vz*(T+2.85-.45*bt)-sz*(2.35-.35*bt);
    [f,p,m]=this.safeCam(f1,(w.y||0)+1.72-.28*bt,m1,f2,m2);
    let ox=this.ollie?this.ollie.x:w.x-vx*T*.9,oz=this.ollie?this.ollie.z:w.z-vz*T*.9,oy=this.ollie?this.ollie.y+.95:(w.y||0)+.95;
    A=ox;x=oz;g=oy;targetFov=45
  }else if(a.kind==="two"){
    // Emotional two-shot reunion with speaker-weighted focus shift (Ollie on free_04, Cal on free_05)
    let w=this.ollie,M=(i.x+w.x)/2,v=(i.z+w.z)/2,E=w.x-i.x,T=w.z-i.z,k=Math.hypot(E,T)||1,bt=dy(Math.min(1,a.elapsed/3.4));
    let spk=this.cur?.line?.who,bias=spk==="OLLIE"?.34:spk==="CAL"?-.34:0;
    let f1=M-T/k*(2.45-.28*bt)+(w.x-i.x)*bias*.45,m1=v+E/k*(2.45-.28*bt)+(w.z-i.z)*bias*.45;
    let f2=M+T/k*(2.45-.28*bt)+(w.x-i.x)*bias*.45,m2=v-E/k*(2.45-.28*bt)+(w.z-i.z)*bias*.45;
    [f,p,m]=this.safeCam(f1,i.y+1.52+.05*bt,m1,f2,m2);
    A=M+(w.x-i.x)*bias*.55;x=v+(w.z-i.z)*bias*.55;g=i.y+1.46;targetFov=43
  }else if(a.kind==="goodbye"){
    // FIXED: Always position camera OUTSIDE the passenger side of the car — never inside the cabin!
    let w=this.ollie,M=a.v,outX=w.x-M.x,outZ=w.z-M.z,T=Math.hypot(outX,outZ)||1;
    outX/=T;outZ/=T;
    let fwdX=Math.cos(M.heading),fwdZ=Math.sin(M.heading);
    if(this.flags.walkOff!=null){
      // Warm wide departure shot from outside behind passenger rear quarter tracking Ollie to his mum's door
      let bt=dy(Math.min(1,(this.stT-this.flags.walkOff)/3.8));
      let f1=M.x+outX*(M.def.W/2+2.35)-fwdX*(M.def.L/2+1.25-bt*.6),m1=M.z+outZ*(M.def.W/2+2.35)-fwdZ*(M.def.L/2+1.25-bt*.6);
      let f2=M.x+outX*(M.def.W/2+2.35)+fwdX*(M.def.L/2+1.25),m2=M.z+outZ*(M.def.W/2+2.35)+fwdZ*(M.def.L/2+1.25);
      [f,p,m]=this.safeCam(f1,(M.y||0)+1.85+.18*bt,m1,f2,m2);
      A=w.x;x=w.z;g=w.y+1.25;targetFov=47
    }else{
      // Intimate outside 3/4 framing on passenger side: shows Ollie facing the car window clearly!
      let bt=dy(Math.min(1,a.elapsed/4.5)),calSpeaking=this.cur?.line?.who==="CAL";
      let distOut=calSpeaking?1.75:2.05-bt*.2,distFwd=calSpeaking?1.45:1.75-.2*bt;
      let f1=w.x+outX*distOut+fwdX*distFwd,m1=w.z+outZ*distOut+fwdZ*distFwd;
      let f2=w.x+outX*distOut-fwdX*distFwd,m2=w.z+outZ*distOut-fwdZ*distFwd;
      [f,p,m]=this.safeCam(f1,w.y+1.52-.04*bt,m1,f2,m2);
      A=w.x-outX*(calSpeaking?.38:.15);x=w.z-outZ*(calSpeaking?.38:.15);g=w.y+1.48;targetFov=42
    }
  }else if(a.kind==="look"){[f,p,m]=a.at;[A,g,x]=a.to}
  else return;
  // Subtle organic handheld camera breathing + damped gunshot recoil impulse
  const breath=a.kind==="look"?0:.014;
  f+=Math.sin(a.elapsed*1.35)*breath;
  p+=Math.cos(a.elapsed*.92)*breath*.8;
  m+=Math.cos(a.elapsed*1.18)*breath;
  if(this.camShake>0){
    const sk=this.camShake;
    f+=(Math.sin(a.elapsed*63))*sk*.18;
    p+=(Math.cos(a.elapsed*51))*sk*.22;
    m+=(Math.sin(a.elapsed*71))*sk*.18;
    this.camShake=Math.max(0,this.camShake-t*1.4)
  }
  let b=a.snap?1:1-Math.exp(-t*6.5);
  a.snap=false;
  a.p||(a.p={x:f,y:p,z:m,lx:A,ly:g,lz:x});
  let y=a.p;
  y.x+=(f-y.x)*b,y.y+=(p-y.y)*b,y.z+=(m-y.z)*b,y.lx+=(A-y.lx)*b,y.ly+=(g-y.ly)*b,y.lz+=(x-y.lz)*b;
  if(Math.abs(r.fov-targetFov)>.05){r.fov+=(targetFov-r.fov)*(b===1?1:1-Math.exp(-t*4.5));r.updateProjectionMatrix()}
  r.position.set(y.x,y.y,y.z),r.lookAt(y.lx,y.ly,y.lz),s.cam.x=y.x,s.cam.y=y.y,s.cam.z=y.z,n.visible=true
}
phoneMesh(){
  if(this.phone)return this.phone;
  let t=new Gt,
      e=new at(new St(.071,.148,.0085),new ze({color:1381914,metalness:.65,roughness:.3})),
      cv=document.createElement("canvas");
  cv.width=128;cv.height=256;
  let cx=cv.getContext("2d");
  if(cx){
    let gr=cx.createLinearGradient(0,0,0,256);gr.addColorStop(0,"#0d261f");gr.addColorStop(1,"#08121a");
    cx.fillStyle=gr;cx.fillRect(0,0,128,256);
    cx.fillStyle="#ffcd6b";cx.beginPath();cx.arc(64,74,26,0,Math.PI*2);cx.fill();
    cx.fillStyle="#241200";cx.font="bold 28px Arial";cx.textAlign="center";cx.fillText("O",64,84);
    cx.fillStyle="#f4f8f6";cx.font="bold 20px Arial";cx.fillText("Ollie",64,126);
    cx.fillStyle="#6ee7b7";cx.font="12px Arial";cx.fillText("LIVE CALL",64,148);
    for(let k=0;k<7;k++){cx.fillStyle="#6ee7b7";cx.fillRect(28+k*11,175-(k%3)*7,6,14+(k%3)*14)}
    cx.fillStyle="#d8352a";cx.beginPath();cx.arc(64,224,14,0,Math.PI*2);cx.fill()
  }
  let tex=new Ae(cv);tex.colorSpace=ie;
  let s=new at(new ne(.064,.138),new ze({map:tex,emissive:16777215,emissiveMap:tex,emissiveIntensity:.75,roughness:.12,metalness:.15}));
  return s.position.z=-.0046,s.rotation.y=Math.PI,t.add(e,s),this.G.scene.add(t),this.phone=t
}
poseArms(t,e,s,i=1/60){
  if(e.id!=="brother0")return;
  this.phoneW=sS((this.phoneW||0)+(this.phoneOn?i:-i)*2.2,0,1);
  let n=dy(this.phoneW);
  if(n<=.001||!s?.ok||!t.head){this.phone&&(this.phone.visible=false);return}
  t.body.updateMatrixWorld(true);
  let a=t._phSk||=(()=>{let A=null;return t.body.traverse(g=>{if(!A&&g.isSkinnedMesh){let x=g.skeleton.bones.indexOf(t.head);x>=0&&(A={sk:g.skeleton,i:x})}}),A})();
  if(!a)return;
  let r=this._m.multiplyMatrices(t.head.matrixWorld,a.sk.boneInverses[a.i]),
      l=(A,g,x)=>new G(A,g,x).applyMatrix4(r),
      c=(A,g,x)=>new G(A,g,x).transformDirection(r).normalize(),
      h=l(-.118,1.585,.028),d=c(.05,1,-.32),u=c(1,-.05,.12),f=c(-.55,-.85,.25);
  s.reach("R",s.wristFor("R",h,d,u),d,u,f,n),s.curl("R",[.55,.65,.4],[.6,.7,.45],[.35,.4,.3],n);
  let p=this.phoneMesh(),m=s.palm("R");
  p.visible=n>.55,p.position.copy(m.p).addScaledVector(m.N,.012).addScaledVector(m.F,.01),p.quaternion.setFromRotationMatrix(this._m.makeBasis(m.X,m.F,m.N))
}drawMini(t,e,s,i,n){if(!this.mission)return;let a=this.st==="track"||this.st==="near"||this.st==="chase"?this.dot():null;if(a){let r=a.x-e.x,l=a.z-e.z,c=Math.hypot(r,l),h=i*.88;c>h&&(r*=h/c,l*=h/c);let d=e.x+r,u=e.z+l,f=6.5/s,p=performance.now()/900%1;t.beginPath(),t.arc(d,u,f*(1+p*1.8),0,7),t.fillStyle=`rgba(66,160,255,${.4*(1-p)})`,t.fill(),t.beginPath(),t.arc(d,u,f,0,7),t.fillStyle="#2f8cff",t.fill(),t.lineWidth=2/s,t.strokeStyle="#fff",t.stroke()}if(this.goons&&this.mission)for(let r of this.goons)this.down(r)||this.away(r)||(t.beginPath(),t.arc(r.x,r.z,4/s,0,7),t.fillStyle="#ff3b30",t.fill())}};