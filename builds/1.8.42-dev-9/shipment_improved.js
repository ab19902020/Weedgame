te();var l6={
  drone:{at:3,name:"Recon drone"},
  strike:{at:5,name:"Airstrike"},
  gunner:{at:7,name:"Chopper gunner"}
},O3t=45;
var wst=34,QH=9,Mst=(o14,t,e)=>o14<t?t:o14>e?e:o14,G0=new G,uy=new G,U3t=new zt,V3t=new G;

var c8s={
  assault:{
    name:"Assault",primary:"carbine",secondary:"pistol",pMag:30,sMag:15,frags:2,
    blurb:"ACOG Carbine & Pistol · Balanced rifleman"
  },
  smg:{
    name:"SMG Flanker",primary:"smg",secondary:"heavy",pMag:30,sMag:8,frags:2,
    blurb:"Suppressed SMG & Heavy Pistol · Fast CQC"
  },
  breacher:{
    name:"Breacher",primary:"shotgun",secondary:"uzi",pMag:8,sMag:32,frags:2,
    blurb:"Pump Shotgun & Uzi · Container room clearer"
  },
  marksman:{
    name:"Marksman",primary:"sniper",secondary:"ak",pMag:5,sMag:30,frags:2,
    blurb:"Scoped Sniper & AK · Lane overwatch"
  }
},c8k=["assault","smg","breacher","marksman"],c8w={
  carbine:"CARBINE",pistol:"PISTOL",smg:"SMG",heavy:"HEAVY",shotgun:"SHOTGUN",
  uzi:"UZI",ak:"AK-47",sniper:"SNIPER",knife:"KNIFE",grenade:"FRAG",
  FRAG:"FRAG",AIRSTRIKE:"AIRSTRIKE",CHOPPER:"CHOPPER"
};

function shipTone(kind){
  try{
    let AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    let ctx=shipTone._c||(shipTone._c=new AC);
    if(ctx.state==="suspended")ctx.resume().catch(()=>{});
    let now=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();
    o.connect(g),g.connect(ctx.destination);
    if(kind==="hit"){
      o.type="triangle",o.frequency.setValueAtTime(1650,now),o.frequency.exponentialRampToValueAtTime(620,now+.042);
      g.gain.setValueAtTime(.14,now),g.gain.exponentialRampToValueAtTime(.001,now+.045);
      o.start(now),o.stop(now+.05);
    }else if(kind==="crit"){
      o.type="sawtooth",o.frequency.setValueAtTime(2200,now),o.frequency.exponentialRampToValueAtTime(920,now+.065);
      g.gain.setValueAtTime(.16,now),g.gain.exponentialRampToValueAtTime(.001,now+.07);
      o.start(now),o.stop(now+.075);
      let o2=ctx.createOscillator(),g2=ctx.createGain();
      o2.type="sine",o2.frequency.setValueAtTime(140,now),o2.frequency.exponentialRampToValueAtTime(55,now+.09);
      g2.gain.setValueAtTime(.18,now),g2.gain.exponentialRampToValueAtTime(.001,now+.095);
      o2.connect(g2),g2.connect(ctx.destination),o2.start(now),o2.stop(now+.1);
    }else if(kind==="crack"){
      o.type="sawtooth",o.frequency.setValueAtTime(980,now),o.frequency.exponentialRampToValueAtTime(240,now+.055);
      g.gain.setValueAtTime(.08,now),g.gain.exponentialRampToValueAtTime(.001,now+.06);
      o.start(now),o.stop(now+.065);
    }else if(kind==="cap"){
      o.type="triangle",o.frequency.setValueAtTime(523,now),o.frequency.setValueAtTime(659,now+.08),o.frequency.setValueAtTime(784,now+.16);
      g.gain.setValueAtTime(.14,now),g.gain.exponentialRampToValueAtTime(.001,now+.34);
      o.start(now),o.stop(now+.36);
    }else if(kind==="pack"){
      o.type="sine",o.frequency.setValueAtTime(680,now),o.frequency.setValueAtTime(1020,now+.06);
      g.gain.setValueAtTime(.11,now),g.gain.exponentialRampToValueAtTime(.001,now+.18);
      o.start(now),o.stop(now+.19);
    }else if(kind==="pin"){
      o.type="square",o.frequency.setValueAtTime(1250,now),o.frequency.exponentialRampToValueAtTime(420,now+.05);
      g.gain.setValueAtTime(.09,now),g.gain.exponentialRampToValueAtTime(.001,now+.055);
      o.start(now),o.stop(now+.06);
    }
  }catch(_){}
}

var WH=class{
  constructor(t){
    this.S=t,this.G=t.G,this.ready=[],this.cam=null,this.droneT=0,this.pad={
      lx:0,ly:0,rx:0,ry:0,r2:0,l2:0,go:false,back:false
    },this.marks=[]
  }
  reset(){
    this.end(),this.ready=[];
    for(let t of this.S.bots||[])t.markT=0;
    this.drawMarks(true)
  }
  earn(t){
    this.ready.includes(t)||(this.css(),this.ready.push(t),this.G.calVoice?.say?.("streak",{
      force:true,delay:.8,chance:.8
    }),this.S.pop(`${l6[t].name.toUpperCase()} READY`,true),this.G.hud?.toast?.(`${l6[t].name} ready: Press Y / 4 or tap it under your streak`,3))
  }
  use(t=this.ready[0]){
    let e=this.S,s=this.G;
    return!t||this.cam||s.drone?.streak||!e.active||!e.me.alive||e.state!=="live"||t==="drone"&&!this.startDrone()?false:(this.ready.splice(this.ready.indexOf(t),1),t==="strike"&&this.begin({
      kind:"strike",u:0,v:0,ang:0,t:0
    }),t==="gunner"&&this.begin({
      kind:"gunner",t:0,yaw:null,pitch:-.9,zoom:0,heat:0,fireT:0,hot:false,s:e.chopper(true)
    }),true)
  }
  begin(t){
    let e=this.G;
    this.cam=t,this.saved={fov:e.camera.fov,far:e.camera.far},e.input?.release?.(),e.input?.takeLook?.();
    let s=e.combat?.s?.[e.brothers.active]?.gun;
    s&&(s.visible=false),e.combat?.fpArms?.hide?.(),this.ui(t.kind),document.body.classList.add("streak-cam"),t.kind==="strike"?(this.S.pop("MARK THE TARGET",true),this.markers(true)):this.S.pop("CHOPPER GUNNER",true)
  }
  end(){
    let t=this.G,e=this.cam;
    t.drone?.streak&&t.drone.pack(""),e&&(this.cam=null,e.kind==="strike"&&this.markers(false),e.kind==="gunner"&&e.s&&(e.s.until=Math.min(e.s.until,t.time+.1)),this.saved&&(t.camera.fov=this.saved.fov,t.camera.far=this.saved.far,t.camera.updateProjectionMatrix()),document.getElementById("streakUI")?.remove(),document.body.classList.remove("streak-cam"),t.input?.takeLook?.())
  }
  startDrone(){
    let t=this.G,e=t.drone;
    return e?(e.streak={kit:{model:"kestrel-t3",props:4,battery:1,upgrades:{guards:true}}},e.deploy({sticky:false})?(e.mode="SPORT",e.cam="thermal",e.view="fpv",e.gimbalWant=-.6,e.takeoff?.(),e.p.y+=1.2,e.v.y=7,this.droneT=O3t,this.S.uav[this.S.me.team]=O3t,this.S.pop("RECON DRONE UP",true),t.hud?.toast?.("Anyone the drone sees is spotted for your squad · Exit lands it",3),true):(e.streak=null,false)):false
  }
  updateDrone(t){
    let e=this.G,s=e.drone,i=this.S;
    if(!s?.streak)return;
    this.droneT-=t,i.uav[i.me.team]=Math.max(i.uav[i.me.team],this.droneT);
    let n=Math.hypot(s.p.x-this.S.toWorld(0,0)[0],s.p.z-this.S.toWorld(0,0)[1]);
    if(this.droneT<=0||n>160||s.state==="crashed"&&(s.crashT||0)>1.2){
      i.pop(this.droneT<=0?"DRONE BATTERY OUT":n>160?"DRONE OUT OF RANGE":"DRONE DOWN",true),s.pack("");
      return
    }
    let a=e.camera,[r,l]=i.toUV(s.p.x,s.p.z),c=s.p.y-i.gy;
    for(let h of i.enemies())if(G0.set(h.x,i.gy+1.2,h.z),!(G0.distanceTo(s.p)>85)&&(uy.copy(G0).project(a),!(uy.z>1||Math.abs(uy.x)>1||Math.abs(uy.y)>1)&&i.grid.sight(r,l,c,h.u,h.v,1.2)&&(h.markT>0||i.pop("ENEMY SPOTTED +25"),h.markT>0||(i.me.score+=25),h.markT=10,i.know[i.me.team]={u:h.u,v:h.v,t:e.time},c<26&&Math.hypot(h.u-r,h.v-l)<30&&!h.dead&&Math.random()<t*.1))){
      i.pop("DRONE SHOT DOWN",true),i.feedPush(`<b style="color:#ff5340">${h.name}</b> ▸ your drone`),s.pack("");
      return
    }
  }
  update(t){
    let e=this.S;
    for(let s of e.bots)s.markT>0&&(s.markT-=t);
    this.updateDrone(t),this.cam&&(!e.me.alive||e.state!=="live")&&this.end(),this.drawMarks()
  }
  control(t){
    let e=this.cam;
    if(!e)return;
    let s=this.G,i=s.input,n=this.pad,a=i.keys||new Set,r=i.axis(),l=i.takeLook();
    if(e.t+=t,e.kind==="strike"){
      let u=30*t;
      e.u=Mst(e.u+(r.x+n.lx)*u-l.dx*.06,-54,54),e.v=Mst(e.v-(r.y-n.ly)*u+l.dy*.06,-28,30);
      let f=n.rx+(a.has("KeyE")?1:0)-(a.has("KeyQ")?1:0)+(a.has("ArrowRight")?1:0)-(a.has("ArrowLeft")?1:0)+(this.btn?.turn||0);
      if(e.ang+=f*t*1.8,n.go||a.has("Space")||i.pressed?.has("hit")||this.btn?.go){
        n.go=false,this.btn&&(this.btn.go=false),i.pressed?.delete?.("hit"),this.callStrike(e);
        return
      }
      if(n.back||this.btn?.back){
        n.back=false,this.btn.back=false,this.ready.unshift("strike"),this.end();
        return
      }
      this.placeStrikeCam(e,t),this.markers(true,e);
      return
    }
    let c=e.s;
    if(!c||!this.S.strikes.includes(c)||s.time>c.until-.2){
      this.S.pop("GUNNER OFF STATION"),this.end();
      return
    }
    let h=.0022*(1-e.zoom*.6);
    e.yaw??=this.yawToYard(c),e.yaw-=l.dx*h+n.rx*t*1.3*(1-e.zoom*.6),e.pitch=Mst(e.pitch-l.dy*h+n.ry*t*1*(1-e.zoom*.6),-1.45,-.25),e.zoom+=((n.l2>.3||i.held?.has("aim")||this.btn?.zoom?1:0)-e.zoom)*Math.min(1,t*8);
    let d=n.r2>.3||i.held?.has("hit")||s.controller?.padFire||this.btn?.fire;
    e.heat=Math.max(0,e.heat-t*(e.hot?.35:.5)),e.hot&&e.heat<.35&&(e.hot=false),e.fireT-=t,this.placeGunCam(e,c,t),d&&!e.hot&&e.fireT<=0&&(e.fireT=.2,e.heat+=.075,e.heat>=1&&(e.hot=true,this.S.pop("OVERHEATED")),this.cannon(e,c)),this.gunHud(e)
  }
  placeStrikeCam(t,e){
    let s=this.G,i=this.S,n=s.camera,[a,r]=i.toWorld(t.u*.35,t.v*.35);
    G0.set(a,i.gy+92,r),uy.set(a,i.gy,r);
    let[l,c]=i.toWorld(0,-1),[h,d]=i.toWorld(0,0);
    V3t.set(l-h,0,c-d).normalize(),n.position.copy(G0),U3t.lookAt(G0,uy,V3t),n.quaternion.setFromRotationMatrix(U3t),Math.abs(n.fov-52)>.1&&(n.fov=52),n.far<600&&(n.far=600),n.updateProjectionMatrix(),n.updateMatrixWorld()
  }
  markers(t,e){
    let s=this.G,i=this.S;
    if(!t){
      this.mk&&(s.scene.remove(this.mk),this.mk.traverse(h=>{h.geometry?.dispose?.()}),this.mk=null);
      return
    }
    if(!this.mk){
      let h=new Gt,d=new ps({color:16724e3,transparent:true,opacity:.85,depthTest:false}),u=new at(new wa(4.2,5.2,40),d);
      u.rotation.x=-Math.PI/2,h.add(u);
      for(let p=0;p<QH;p++){
        let m=new at(new Yi(1.1,16),d);
        m.rotation.x=-Math.PI/2,m.position.x=(p/(QH-1)-.5)*wst,h.add(m)
      }
      let f=new at(new ai(2.2,5,3),d);
      f.rotation.z=-Math.PI/2,f.position.x=wst/2+4,f.scale.y=1,h.add(f),h.renderOrder=10,h.traverse(p=>{p.renderOrder=10,p.frustumCulled=false}),s.scene.add(h),this.mk=h
    }
    if(!e)return;
    let[n,a]=i.toWorld(e.u,e.v),[r,l]=i.toWorld(e.u+Math.cos(e.ang),e.v+Math.sin(e.ang));
    this.mk.position.set(n,i.gy+.4,a),this.mk.rotation.y=-Math.atan2(l-a,r-n);
    let c=.85+Math.sin(e.t*6)*.15;
    this.mk.children[0].scale.setScalar(c)
  }
  callStrike(t){
    let e=this.S,s=this.G,i=Math.cos(t.ang),n=Math.sin(t.ang);
    for(let a=0;a<QH;a++){
      let r=(a/(QH-1)-.5)*wst;
      e.strikes.push({kind:"bomb",at:s.time+3.2+a*.13,u:t.u+i*r+(Math.random()-.5)*1.5,v:t.v+n*r+(Math.random()-.5)*1.5})
    }
    e.flyJet(t.u-i*400,t.v-n*400,i,n),e.pop("AIRSTRIKE INBOUND",true),this.end()
  }
  yawToYard(t){
    let e=this.S,[s,i]=e.toWorld(0,0),[n,a]=e.toWorld(Math.cos(t.a)*34,Math.sin(t.a)*20);
    return Math.atan2(-(s-n),-(i-a))
  }
  placeGunCam(t,e,s){
    let i=this.G,n=this.S,a=i.camera,[r,l]=n.toWorld(Math.cos(e.a)*34,Math.sin(e.a)*20),c=this.yawToYard(e);
    t.bear!=null&&(t.yaw+=Math.atan2(Math.sin(c-t.bear),Math.cos(c-t.bear))),t.bear=c,a.position.set(r,n.gy+40.6,l),a.quaternion.setFromEuler(new Is(t.pitch,t.yaw,0,"YXZ")),a.rotateZ(Math.sin(i.time*1.7)*.004);
    let h=58-t.zoom*36;
    Math.abs(a.fov-h)>.05&&(a.fov=h),a.far<600&&(a.far=600),a.updateProjectionMatrix(),a.updateMatrixWorld()
  }
  cannon(t,e){
    let s=this.G,i=this.S,n=s.camera,a=i.grid,r=n.position.clone(),l=uy.set(0,0,-1).applyQuaternion(n.quaternion).normalize().clone();
    l.x+=(Math.random()-.5)*.006,l.z+=(Math.random()-.5)*.006,l.normalize();
    let c=null;
    for(let d=2;d<220;d+=.4){
      let u=r.x+l.x*d,f=r.y+l.y*d,p=r.z+l.z*d;
      if(f<=i.gy){c=new G(u,i.gy,p);break}
      let[m,A]=i.toUV(u,p),g=a.cell(m,A);
      if(g>=0&&a.top[g]>0&&f-i.gy<a.top[g]){c=new G(u,f,p);break}
    }
    if(!c)return;
    let h=c.distanceTo(r);
    s.combat.fx.tracer(G0.copy(r).addScaledVector(l,3),l,h-3),s.combat.sample?.("ak",r.x,r.y-2,r.z,.55,.55),s.haptics?.shot?.({key:"ak",hold:"rifle"}),setTimeout(()=>{
      if(!i.active)return;
      s.audio?.explosion?.(c.x,c.y,c.z,.45,true),s.combat.fx.flash(c,G0.set(0,1,0),1.1),s.combat.fx.puff(c,G0.set(0,2,0),[.3,.27,.24],.8,.6,2.6,1.3);
      let[d,u]=i.toUV(c.x,c.z);
      for(let f of i.bots){
        if(f.dead||f.team===i.me.team)continue;
        let p=Math.hypot(f.u-d,f.v-u)+Math.abs(c.y-i.gy)*.3;
        p>3.8||i.damage(f,p<1.2?200:145*(1-p/3.8)+35,i.me,false,{key:"CHOPPER"})
      }
    },Math.min(400,h*2.2))
  }
  gunHud(t){
    let e=document.getElementById("streakUI");
    if(!e)return;
    let s=Math.max(0,t.s.until-this.G.time);
    e.querySelector(".st").textContent=`CHOPPER GUNNER · ${s.toFixed(0)} s${t.hot?" · OVERHEATED":""}`,e.querySelector(".heat i").style.width=`${Math.min(100,t.heat*100)}%`,e.querySelector(".heat").classList.toggle("hot",t.hot)
  }
  drawMarks(t){
    let e=this.G,s=this.S,i=e.camera,n=document.getElementById("streakMarks");
    if(t||!s.active){n?.remove();return}
    n||(n=document.createElement("div"),n.id="streakMarks",document.body.appendChild(n),this.css());
    let a=this.cam?.kind==="gunner"||e.drone?.streak,uavOn=s.uav[s.me.team]>0,r=0;
    for(let l of s.bots){
      if(l.dead||l.team===s.me.team)continue;
      let spotted=a||l.markT>0||(uavOn&&l.firedT>0);
      if(!spotted)continue;
      if(G0.set(l.x,s.gy+(l.crouch?1.6:2.15),l.z).project(i),G0.z>1||Math.abs(G0.x)>1.05||Math.abs(G0.y)>1.05)continue;
      let c=n.children[r];
      c||(c=document.createElement("i"),n.appendChild(c)),c.style.transform=`translate(${(G0.x*.5+.5)*innerWidth-7}px,${(-G0.y*.5+.5)*innerHeight-14}px) rotate(45deg)`,c.className=this.cam?.kind==="gunner"?"hot":"",r++
    }
    for(;n.children.length>r;)n.lastChild.remove()
  }
  ui(t){
    this.css(),document.getElementById("streakUI")?.remove();
    let e=document.createElement("div");
    e.id="streakUI",e.className=t,this.btn={go:false,back:false,turn:0,fire:false,zoom:false},t==="strike"?e.innerHTML=`<div class="st">AIRSTRIKE · drag or stick moves target · turn run · CALL IN</div>
      <div class="bt"><button data-b="l">⟲</button><button data-b="r">⟳</button><button data-b="back">CANCEL</button><button data-b="go" class="go">CALL IN</button></div>`:e.innerHTML=`<div class="scan"></div><div class="ret"><b></b><i></i></div><div class="st">CHOPPER GUNNER</div><div class="heat"><i></i></div>
      <div class="bt"><button data-b="zoom">ZOOM</button><button data-b="fire" class="go">FIRE</button></div>`;
    let s=(i,n)=>{
      let a=i.dataset.b;
      a==="l"&&(this.btn.turn=n?-1:0),a==="r"&&(this.btn.turn=n?1:0),a==="fire"&&(this.btn.fire=n),a==="zoom"&&(this.btn.zoom=n),n&&a==="go"&&(this.btn.go=true),n&&a==="back"&&(this.btn.back=true)
    };
    for(let i of e.querySelectorAll("button")){
      i.addEventListener("pointerdown",n=>{n.stopPropagation(),n.preventDefault(),s(i,true)});
      for(let n of["pointerup","pointercancel","pointerleave"])i.addEventListener(n,a=>{a.stopPropagation(),s(i,false)})
    }
    document.body.appendChild(e)
  }
  css(){
    if(document.getElementById("streakCss"))return;
    let t=document.createElement("style");
    t.id="streakCss",t.textContent=`body.streak-cam #btns,body.streak-cam #ammo,body.streak-cam #speedo,body.streak-cam #road,body.streak-cam #guidance,body.streak-cam #shipHud .btns,body.drone-on #shipHud .streak,body.drone-on #shipHud .btns{display:none!important}
#streakMarks{position:fixed;inset:0;pointer-events:none;z-index:40}
#streakMarks i{position:absolute;left:0;top:0;width:12px;height:12px;border:2px solid #ff3a2a;background:rgba(255,58,42,.35);box-shadow:0 0 6px #ff3a2a}
#streakMarks i.hot{border-color:#fff;background:rgba(255,255,255,.25);box-shadow:0 0 8px #fff}
#streakUI{position:fixed;inset:0;z-index:45;pointer-events:none;font:700 13px Arial,sans-serif;color:#fff}
#streakUI .st{position:absolute;top:58px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.5);padding:5px 12px;letter-spacing:1px;white-space:nowrap}
#streakUI .bt{position:absolute;right:18px;bottom:22px;display:flex;gap:10px;pointer-events:auto}
#streakUI button{pointer-events:auto;min-width:74px;height:64px;border-radius:12px;border:2px solid rgba(255,255,255,.7);background:rgba(10,14,18,.6);color:#fff;font:800 15px Arial,sans-serif;touch-action:none}
#streakUI button.go{background:rgba(200,40,24,.8);border-color:#ffb0a0;min-width:110px}
#streakUI.gunner{background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(0,0,0,.55) 100%)}
#streakUI.gunner .scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 3px);mix-blend-mode:screen}
#streakUI .ret{position:absolute;left:50%;top:50%;width:90px;height:90px;transform:translate(-50%,-50%)}
#streakUI .ret b{position:absolute;inset:0;border:2px solid rgba(255,255,255,.85);border-radius:4px;clip-path:polygon(0 0,28% 0,28% 6%,6% 6%,6% 28%,0 28%,0 72%,6% 72%,6% 94%,28% 94%,28% 100%,72% 100%,72% 94%,94% 94%,94% 72%,100% 72%,100% 28%,94% 28%,94% 6%,72% 6%,72% 0,100% 0,100% 100%,0 100%)}
#streakUI .ret i{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#fff}
#streakUI .heat{position:absolute;top:88px;left:50%;transform:translateX(-50%);width:180px;height:6px;background:rgba(255,255,255,.2)}
#streakUI .heat i{display:block;height:100%;width:0;background:#ffd04a}
#streakUI .heat.hot i{background:#ff3a2a}
#shipHud .streak button.use{display:block;margin:3px 0;pointer-events:auto;background:#c82818;color:#fff;border:1px solid #ffb0a0;border-radius:6px;font:800 12px Arial,sans-serif;padding:5px 8px}`,document.head.appendChild(t)
  }
  padInput(t,e,s){
    let i=this.pad;
    i.lx=s(0),i.ly=-s(1),i.rx=s(2),i.ry=-s(3),i.r2=t.buttons[7]?.value||0,i.l2=t.buttons[6]?.value||0,(e(0)||this.cam?.kind==="strike"&&e(7))&&(i.go=true),e(1)&&(i.back=true)
  }
};

var Q3t=(o14,t,e)=>o14<t?t:o14>e?e:o14,c6=o14=>Math.atan2(Math.sin(o14),Math.cos(o14));
function W3t(o14){
  let t=[],e=new Set;
  for(let[s,i,n,a,r]of o14.boxes){
    if(r<1)continue;
    let l=[[s,n,i,n,0,-1],[s,a,i,a,0,1],[s,n,s,a,-1,0],[i,n,i,a,1,0]];
    for(let[c,h,d,u,f,p]of l){
      let m=Math.hypot(d-c,u-h);
      if(m<.8)continue;
      let A=(d-c)/m,g=(u-h)/m,x=Math.max(1,Math.round(m/1.6));
      for(let b=0;b<=x;b++){
        let y=b/x,w=c+(d-c)*y+f*.78,M=h+(u-h)*y+p*.78;
        if(!o14.free(w,M))continue;
        let v=Math.round(w)+","+Math.round(M);
        e.has(v)||(e.add(v),t.push({u:w,v:M,nu:f,nv:p,tu:A,tv:g,h:r,c:o14.cell(w,M)}))
      }
    }
  }
  return t
}

var q3t={
  roles(){
    for(let o14 of[0,1]){
      let t=0;
      for(let e of this.bots)if(e.team===o14){
        let rl=["point","left","right","anchor","point","anchor"][t++%6];
        e.role=rl,e.weap=rl==="point"?"smg":rl==="anchor"?"ak":e.team===0?"carbine":"ak"
      }
    }
  },
  canSee(o14,t){
    let e=t.u-o14.u,s=t.v-o14.v,i=Math.hypot(e,s),n=(t.crouch?.8:1)*72;
    if(i>n)return false;
    if(i>3){
      let a=Math.cos(o14.facing??0),r=Math.sin(o14.facing??0);
      if((e*a+s*r)/i<Math.cos(o14.target?1.35:1.1))return false
    }
    return this.grid.sight(o14.u,o14.v,o14.crouch?1.1:1.6,t.u,t.v,t.crouch?1:1.4)
  },
  stepRange(o14){
    if(o14===this.me){
      let t=this.G.brothers.speedNow||0;
      return this.G.parkour?.crouch?0:t>5?18:t>3?13:t>.6?5:0
    }
    return o14.crouch?0:o14.speed>5?16:o14.speed>3?11:o14.speed>.5?4:0
  },
  think(o14){
    let t=this.G,e=this.enemiesOf(o14.team),s=this.me,i=null,n=1e9;
    for(let a of e){
      let r=Math.hypot(a.u-o14.u,a.v-o14.v),l=a===s&&t.time-(t.combat.lastShotAt??-9)<.5||a.firedT>1.2;
      (r<this.stepRange(a)||l&&r<45)&&(this.know[o14.team]={u:a.u,v:a.v,t:t.time},o14.target||(o14.facingWant=Math.atan2(a.v-o14.v,a.u-o14.u),o14.alertT=3)),r<n&&this.canSee(o14,a)&&(i=a,n=r)
    }
    if(this.uav[o14.team]>0&&!i){
      let a=e[0];
      a&&(this.know[o14.team]={u:a.u,v:a.v,t:t.time})
    }
    i?(this.know[o14.team]={u:i.u,v:i.v,t:t.time},(o14.target!==i||o14.lostT>.3)&&(o14.target=i,o14.react=this.skill.react*(.7+Math.random()*.6)*(o14.supp>.5?1.4:1)),o14.lostT=0,o14.seenAt=[i.u,i.v]):o14.target&&(o14.lostT=(o14.lostT||0)+.15,(o14.lostT>3||o14.target.dead||o14.target.alive===false)&&(o14.target=null,o14.cover=null)),o14.target||this.objective(o14)
  },
  nearMiss(o14,t,e){
    for(let s of this.bots){
      if(s.dead||s.team===this.me.team)continue;
      let i=s.x-o14.x,n=s.z-o14.z,a=i*t.x+n*t.z;
      if(a<0||a>e+2)continue;
      let r=i-t.x*a,l=n-t.z*a;
      Math.hypot(r,l)<2.6&&(s.supp=Math.min(1,(s.supp||0)+.22),s.shotAtT=this.G.time,s.target||(s.target=this.me,s.lostT=1,s.react=this.skill.react,s.seenAt=[this.me.u,this.me.v]))
    }
  },
  findCover(o14,t,e,s=13){
    let i=this.grid,n=this.spots||(this.spots=W3t(i)),a=null,r=1e9,l=Math.hypot(t-o14.u,e-o14.v);
    for(let c of n){
      let h=Math.hypot(c.u-o14.u,c.v-o14.v);
      if(h>s)continue;
      let d=Math.hypot(c.u-t,c.v-e);
      if(d<5||d>55||(t-c.u)*c.nu+(e-c.v)*c.nv>0||i.sight(t,e,1.4,c.u,c.v,1))continue;
      let u=0;
      for(let m of this.bots)if(m!==o14&&!m.dead&&m.team===o14.team){
        let A=m.cover||m;
        Math.hypot(A.u-c.u,A.v-c.v)<3.2&&u++
      }
      let f=h*1+Math.abs(d-Math.min(l,18))*.35+u*9+(d>l+4?3:0);
      if(f>=r)continue;
      let p=null;
      for(let m of[.6,-.6,1.1,-1.1,1.7,-1.7,2.4,-2.4]){
        let A=c.u+c.tu*m,g=c.v+c.tv*m;
        if(i.free(A,g)&&i.sight(t,e,1.4,A,g,1.5)){p=[A,g];break}
      }
      !p&&c.h<1.5&&i.sight(t,e,1.4,c.u,c.v,1.6)&&(p=[c.u,c.v,"up"]),p&&(r=f,a={u:c.u,v:c.v,pu:p[0],pv:p[1],up:!!p[2],from:[t,e],spot:c})
    }
    return a
  },
  coverHolds(o14,t,e){
    return!this.grid.sight(t,e,1.4,o14.u,o14.v,1)&&Math.hypot(t-o14.u,e-o14.v)>4
  },
  objective(o14){
    let t=this.grid,e=this.G,s=this.mode.short==="S&D";
    if((o14.repathT-=.15)>0&&(!s||o14.routeBomb===this.bomb))return;
    o14.routeBomb=this.bomb;
    let i=null,n=false;
    if(s){
      let l=o14.team===this.attack,c=this.bomb,h=this.SITES;
      if(l&&!c)i=h[o14.siteGo||this.siteGo];
      else if(l&&c)i=this.holdNear(o14,c.u,c.v,10),n=true;
      else if(!l&&c&&!c.defused){
        let u=this.bots.filter(f=>f.team===o14.team&&!f.dead).reduce((f,p)=>Math.hypot(p.u-c.u,p.v-c.v)<Math.hypot(f.u-c.u,f.v-c.v)?p:f,o14);
        i=o14===u?[c.u,c.v]:this.holdNear(o14,c.u,c.v,8)
      }else{
        o14.siteGo||=o14.role==="left"||o14.role==="anchor"?"A":"B";
        let d=h[o14.siteGo];
        i=this.holdNear(o14,d[0],d[1],9),n=true
      }
    }else if(this.mode.short==="DOM"&&this.flags?.length){
      let best=null,bestScore=-1e9;
      for(let fl of this.flags){
        let d=Math.hypot(fl.u-o14.u,fl.v-o14.v);
        let rolePref=(o14.role==="left"&&fl.id==="A")||(o14.role==="right"&&fl.id==="C")||(o14.role==="point"&&fl.id==="B")?18:0;
        let sc=rolePref-d*.45;
        if(fl.owner!==o14.team)sc+=fl.owner===-1?38:30;
        else if(fl.contested||fl.prog>0)sc+=42;
        else if(o14.role==="anchor")sc+=16;
        sc+=Math.random()*8;
        if(sc>bestScore){bestScore=sc;best=fl}
      }
      if(best){
        if(best.owner===o14.team&&!best.contested&&best.prog<=0)i=this.holdNear(o14,best.u,best.v,8),n=true;
        else i=[best.u+(Math.random()-.5)*2.2,best.v+(Math.random()-.5)*2.2];
      }
    }else{
      if(this.mode.short==="KC"){
        let c=null,h=22;
        for(let d of this.tags){
          let u=Math.hypot(d.u-o14.u,d.v-o14.v);
          u<h&&(h=u,c=d)
        }
        c&&(i=[c.u,c.v])
      }
      let l=this.know[o14.team];
      if(!i&&l&&e.time-l.t<14){
        let c=l.u-o14.u,h=l.v-o14.v,d=Math.hypot(c,h)||1,u=-h/d,f=c/d,p=o14.role==="left"?1:o14.role==="right"?-1:0,m=o14.role==="anchor"?14:o14.role==="point"?3:6;
        i=[l.u-c/d*m+u*p*(11+Math.random()*5),l.v-h/d*m+f*p*(11+Math.random()*5)],o14.role==="anchor"&&(i=this.holdNear(o14,i[0],i[1],8,l)||i,n=true)
      }
      if(!i){
        let c={point:0,left:-18,right:18,anchor:6}[o14.role]??0,h=o14.team===0?1:-1;
        i=[Q3t(o14.u*h+15+Math.random()*12,-40,45)*h,c+(Math.random()-.5)*8],n=Math.random()<.45
      }
    }
    n&&!Array.isArray(i)&&(i=null);
    if(!i)i=[0,0];
    let[a,r]=t.nearestFree(i[0],i[1]);
    o14.path=t.path(o14.u,o14.v,a,r,this.occupiedLanes(o14)),o14.pi=0,o14.goal=[a,r],o14.holdAt=n?[a,r]:null,o14.repathT=o14.path?2.5+Math.random()*2.5:.45
  },
  holdNear(o14,t,e,s,i){
    let n=this.spots||(this.spots=W3t(this.grid)),a=i||this.know?.[o14.team]||{u:o14.team===0?45:-45,v:0},r=null,l=1e9;
    for(let d of n){
      let u=Math.hypot(d.u-t,d.v-e);
      if(u>s||(a.u-d.u)*d.nu+(a.v-d.v)*d.nv>0)continue;
      let f=0;
      for(let m of this.bots)m!==o14&&!m.dead&&m.team===o14.team&&m.goal&&Math.hypot(m.goal[0]-d.u,m.goal[1]-d.v)<4&&f++;
      let p=u+f*10+Math.random()*3;
      p<l&&(l=p,r=d)
    }
    if(r)return[r.u,r.v];
    let c=this.bots.filter(d=>d.team===o14.team),h=2*Math.PI*Math.max(0,c.indexOf(o14))/Math.max(1,c.length)+.4;
    return[t+Math.cos(h)*s*.8,e+Math.sin(h)*s*.8]
  },
  stepTo(o14,t,e,s){
    let i=this.grid,n=t-o14.u,a=e-o14.v,r=Math.hypot(n,a);
    if(r<1e-4||s<=0)return 0;
    let l=Math.min(r,s)/r,c=o14.u+n*l,h=o14.v+a*l;
    return i.free(c,h)?(o14.u=c,o14.v=h,r*l):Math.abs(n*l)>1e-4&&i.free(c,o14.v)?(o14.u=c,Math.abs(n*l)):Math.abs(a*l)>1e-4&&i.free(o14.u,h)?(o14.v=h,Math.abs(a*l)):0
  },
  follow(o14,t,e){
    let s=o14.path;
    if(!s||o14.pi>=s.length)return null;
    let[i,n]=s[o14.pi],a=i-o14.u,r=n-o14.v;
    return Math.hypot(a,r)<.35?(o14.pi++,this.follow(o14,t,e)):(this.stepTo(o14,i,n,e*t),Math.atan2(r,a))
  },
  goTo(o14,t,e){
    let s=this.grid;
    o14.path=s.walkLine(o14.u,o14.v,t,e)?[[t,e]]:s.path(o14.u,o14.v,t,e,this.occupiedLanes(o14)),o14.pi=0
  },
  botStep(o14,t){
    let e=this.grid,s=this.G;
    if(o14.spawnT=Math.max(0,o14.spawnT-t),o14.hitT=Math.max(0,o14.hitT-t),o14.firedT=Math.max(0,(o14.firedT||0)-t),o14.supp=Math.max(0,(o14.supp||0)-t*.35),o14.alertT=Math.max(0,(o14.alertT||0)-t),o14.dead){
      o14.deadT+=t,this.corpseStep(o14,t),o14.deadT>6&&(o14.body.root.visible=false),this.mode.respawn&&o14.deadT>this.mode.respawn&&this.state==="live"&&this.spawn(o14,false);
      return
    }
    o14.hp<100&&s.time-(o14.hurtAt??-9)>5&&(o14.hp=Math.min(100,o14.hp+t*22)),o14.ammo??=30,o14.reloadT>0&&(o14.reloadT-=t,o14.reloadT<=0&&(o14.ammo=30)),(o14.thinkT-=t)<=0&&(o14.thinkT=.15,this.think(o14));
    let i=0,n=o14.facingWant??o14.heading,a=false,r=o14.target,l=r&&!(r.dead||r.alive===false);
    if(l){
      let u=o14.lostT<=0,[f,p]=u?[r.u,r.v]:o14.seenAt||[r.u,r.v],m=Math.hypot(f-o14.u,p-o14.v);
      if((!o14.cover||!this.coverHolds(o14.cover,f,p))&&s.time>(o14.coverLook??0)){
        o14.coverLook=s.time+.8+Math.random()*.6;
        let y=this.findCover(o14,f,p,o14.supp>.4||o14.hp<60?16:12);
        y?(o14.cover=y,o14.phase="go",this.goTo(o14,y.u,y.v)):o14.cover=null
      }
      let A=o14.cover,g=false,x=1,b=0;
      if(A&&o14.phase==="go"){
        let y=this.follow(o14,t,m<10?4.3:5.04);
        if(y==null||Math.hypot(A.u-o14.u,A.v-o14.v)<.45)o14.phase="in",o14.phaseT=.5+Math.random()*.5,o14.path=null;
        else{
          b=m<10?4.3:5.6*.9;
          let w=Math.atan2(p-o14.v,f-o14.u);
          u&&Math.abs(c6(w-y))<1.6?(n=w,g=true,x=.5):n=y
        }
      }else if(A)if(o14.phaseT-=t,o14.phase==="in")a=true,n=Math.atan2(p-o14.v,f-o14.u),Math.hypot(A.u-o14.u,A.v-o14.v)>.12&&this.stepTo(o14,A.u,A.v,1.9*t)>0&&(b=1.9),o14.ammo<=0&&!(o14.reloadT>0)&&(o14.reloadT=2.3),o14.phaseT<=0&&!(o14.reloadT>0)&&(o14.phase="out",o14.phaseT=1.1+Math.random()*1.3*this.skill.burst);
      else{
        let y=Math.hypot(A.pu-o14.u,A.pv-o14.v);
        y>.12&&this.stepTo(o14,A.pu,A.pv,1.9*1.3*t)>0&&(b=1.9),n=Math.atan2(p-o14.v,f-o14.u),a=A.up?false:o14.peekLow??=Math.random()<.3,g=y<.4,x=1.1,(o14.phaseT<=0||o14.ammo<=0||o14.supp>.6&&Math.random()<t*2)&&(o14.phase="in",o14.peekLow=void 0,o14.phaseT=(.5+Math.random()*.9)*(o14.supp>.4?2:1)*(o14.hp<50?1.6:1),o14.role!=="anchor"&&m>14&&Math.random()<.3&&(o14.coverLook=0,o14.cover=null)),!u&&o14.lostT>1.5&&(o14.target=null,o14.cover=null)
      }
      else n=Math.atan2(p-o14.v,f-o14.u),g=true,a=o14.crouchFight??=Math.random()<.35,a||(o14.strafeT=(o14.strafeT||0)-t,o14.strafeT<=0&&(o14.strafeT=.5+Math.random()*.8,o14.strafe=Math.random()<.5?-1:1)),!a&&o14.strafe&&(this.stepTo(o14,o14.u-Math.sin(n)*o14.strafe,o14.v+Math.cos(n)*o14.strafe,1.9*t)>0?b=1.9:o14.strafe=-o14.strafe);
      i=b,o14.react-=t,g&&u&&o14.react<=0&&!(o14.reloadT>0)&&Math.abs(c6(n-o14.heading))<.35&&(o14.fireT-=t,o14.fireT<=0&&this.canSee(o14,r)&&(o14.burst<=0&&(o14.burst=Math.round((3+Math.random()*4)*this.skill.burst)),this.fire(o14,r,x*(1-(o14.supp||0)*.5)*(o14.hitT>0?.5:1)),o14.burst--,o14.ammo--,o14.fireT=o14.burst>0?60/760:.3+Math.random()*.5,o14.ammo<=0&&(o14.reloadT=2.3,A&&(o14.phase="in",o14.phaseT=2.3))))
    }else{
      if(o14.crouchFight=void 0,o14.cover=null,o14.phase=null,o14.ammo<30&&!(o14.reloadT>0)&&o14.ammo<20&&(o14.reloadT=2.3),this.mode.short==="S&D"&&this.state==="live"){
        let A=o14.team===this.attack,g=this.bomb,x=null;
        if(A&&!g)for(let[b,[y,w]]of Object.entries(this.SITES))Math.hypot(o14.u-y,o14.v-w)<2.6&&(x=b);
        else!A&&g&&!g.defused&&Math.hypot(o14.u-g.u,o14.v-g.v)<1.8&&(x="defuse");
        if(x){
          o14.plantT+=t,a=true,(x==="defuse"?o14.plantT>=this.DEFUSE:o14.plantT>=this.PLANT)&&(x==="defuse"?this.defuse(o14):this.plantBomb(o14,x,o14.u,o14.v),o14.plantT=0),o14.crouch=true,o14.speed=0,this.anim(o14,0,true),o14.heading+=c6(n-o14.heading)*Math.min(1,t*6),this.pose(o14),this.steps(o14,t);
          return
        }else o14.plantT=0
      }
      let u=this.know[o14.team],f=u&&s.time-u.t<6&&Math.hypot(u.u-o14.u,u.v-o14.v)<20,p=f||o14.alertT>0?1.9:(o14.sprintOk??=Math.random()<.3)?5.6:4.3,m=this.follow(o14,t,p);
      if(m!=null)i=p,n=f&&u&&Math.abs(c6(Math.atan2(u.v-o14.v,u.u-o14.u)-m))<1.2?Math.atan2(u.v-o14.v,u.u-o14.u):m;
      else if(o14.path&&(o14.path=null,o14.sprintOk=void 0,o14.repathT=o14.holdAt?2.5+Math.random()*4:.4+Math.random()*.8,o14.holdT=0),o14.holdAt){
        a=true;
        let A=u&&s.time-u.t<14?u:{u:o14.team===0?45:-45,v:0};
        n=o14.facingWant??Math.atan2(A.v-o14.v,A.u-o14.u)
      }
    }
    o14.facingWant!=null&&!l&&o14.alertT<=0&&(o14.facingWant=void 0);
    for(let u of this.bots)if(u!==o14&&!u.dead){
      let f=o14.u-u.u,p=o14.v-u.v,m=Math.hypot(f,p),A=u.team===o14.team&&i>0?1.8:.75;
      if(m<A&&m>.001){
        let g=(A-m)*(A>1?t*2.5:.5),x=o14.u+f/m*g,b=o14.v+p/m*g;
        e.free(x,b)&&(o14.u=x,o14.v=b)
      }
    }
    if(!e.free(o14.u,o14.v)){
      let[u,f]=e.nearestFree(o14.u,o14.v);
      o14.u=u,o14.v=f
    }
    let c=o14._mv||={u:o14.u,v:o14.v,t:0};
    i>.5?(c.t+=t,c.t>1.1&&(Math.hypot(o14.u-c.u,o14.v-c.v)<.35&&(o14.path=null,o14.repathT=0,o14.phase==="go"&&(o14.cover=null,o14.coverLook=0),o14.stuckN=(o14.stuckN||0)+1),c.u=o14.u,c.v=o14.v,c.t=0)):(c.u=o14.u,c.v=o14.v,c.t=0),o14.crouch=a,o14.speed=i;
    let h=c6(n-o14.heading)*Math.min(1,t*(l?10:6)),d=9*t;
    o14.heading=c6(o14.heading+Q3t(h,-d,d)),o14.facing=o14.heading,o14.animSp=(o14.animSp??i)+(i-(o14.animSp??i))*Math.min(1,t*7),a!==o14.crouchShown&&s.time-(o14.crouchAt??-9)>.3&&(o14.crouchShown=a,o14.crouchAt=s.time),this.anim(o14,o14.animSp<.15&&i===0?0:o14.animSp,!!o14.crouchShown),this.pose(o14),this.steps(o14,t)
  },
  steps(o14,t){
    let e=this.G.audio;
    if(!e?.step||o14.crouch||o14.speed<.5)return;
    let s=this.G.brothers.me;
    if(Math.hypot(o14.x-s.x,o14.z-s.z)>32||(o14.stepT=(o14.stepT??Math.random())-t*(o14.speed>3?3.3:1.9),o14.stepT>0))return;
    o14.stepT=1;
    let n=o14.speed>3,a=o14.team!==this.me.team;
    e.step({x:o14.x,y:this.gy,z:o14.z},n,(n?.42:.24)*(a?1.15:.8))
  }
};

var wh={
  tdm:{name:"Team Deathmatch",short:"TDM",goal:40,time:600,respawn:3,blurb:"First squad to 40 kills"},
  dom:{name:"Domination",short:"DOM",goal:150,time:600,respawn:3,blurb:"Capture & hold flags A, B, and C · first to 150"},
  kc:{name:"Kill Confirmed",short:"KC",goal:30,time:600,respawn:3,blurb:"Collect enemy dog tags · deny your squad’s"},
  snd:{name:"Search & Destroy",short:"S&D",goal:4,time:90,blurb:"One life a round · plant or defuse · first to 4"}
},Y3t={
  recruit:{name:"Recruit",react:.85,acc:.6,burst:.7},
  regular:{name:"Regular",react:.5,acc:1,burst:1},
  veteran:{name:"Veteran",react:.3,acc:1.35,burst:1.2}
},Po=[{name:"Task Force",color:"#46a6ff",tint:11847398},{name:"Outlanders",color:"#ff5340",tint:15254682}],
Iie=["Rook","Kestrel","Havoc","Brick","Jinx","Sparrow","Tank","Moth","Diesel","Nomad","Rusty","Flint","Vex","Badger","Cobalt","Wren"],cf=.5,qH=.42;
var j3t={death:{go:1,end:2.9},death_back:{go:1.15,end:4.45}},$3t={walk:1.25,run:3.7,crouch_walk:.42};
var xye=Math.cos(1.15);
var Gie=26,Lie=2.3;
var vst=4,Est=6,X3t=35,Og=(o14,t,e)=>o14<t?t:o14>e?e:o14;
var L1=new G,Pd=new G,Z3t=new G,fy=new G,K3t=new G,J3t=new G,Pie=new qi,Hie=new zt,Oie=o14=>Math.atan2(Math.sin(o14),Math.cos(o14));

function Uie(o14){
  let t=new qi,e=new zt().copy(o14.matrixWorld).invert(),s=new zt;
  o14.updateMatrixWorld(true),o14.traverse(r=>{
    !r.isMesh||!r.geometry||(r.geometry.boundingBox||r.geometry.computeBoundingBox(),t.union(r.geometry.boundingBox.clone().applyMatrix4(s.multiplyMatrices(e,r.matrixWorld))))
  });
  let i=t.isEmpty()?[1,.2,.1]:[t.max.x-t.min.x,t.max.y-t.min.y,t.max.z-t.min.z],n=i.indexOf(Math.max(...i)),a=i.indexOf(Math.min(...i));
  return{long:n,thin:a===n?(n+1)%3:a}
}
function Vie(o14,t){
  let e=o14||{long:2,thin:0},s=[null,null,null];
  s[e.long]=new G(Math.cos(t),0,Math.sin(t)),s[e.thin]=new G(0,1,0);
  let i=3-e.long-e.thin;
  return s[i]=(e.long+1)%3===e.thin?s[e.long].clone().cross(s[e.thin]):s[e.thin].clone().cross(s[e.long]),new Vt().setFromRotationMatrix(Hie.makeBasis(s[0],s[1],s[2]))
}

var aS=class{
  constructor(t,e,s=vL){
    let i=s.W/2,n=s.D/2;
    this.u0=-i+.5,this.u1=i-.5,this.v0=-n+3,this.v1=n-.6,this.nu=Math.ceil((this.u1-this.u0)/cf),this.nv=Math.ceil((this.v1-this.v0)/cf);
    let a=this.nu*this.nv;
    this.block=new Uint8Array(a),this.top=new Float32Array(a),this.boxes=[];
    for(let r of t){
      let l=r.pts,c=1e9,h=-1e9,d=1e9,u=-1e9;
      for(let p=0;p<4;p++){
        let[m,A]=e(l[p*2],l[p*2+1]);
        c=Math.min(c,m),h=Math.max(h,m),d=Math.min(d,A),u=Math.max(u,A)
      }
      let f=r.top-s.padY;
      this.boxes.push([c,h,d,u,f]),this.fill(c-qH,h+qH,d-qH,u+qH,p=>{this.block[p]=1}),this.fill(c,h,d,u,p=>{this.top[p]=Math.max(this.top[p],f)})
    }
    for(let r=0;r<this.nu;r++)for(let l of[0,this.nv-1])this.block[l*this.nu+r]=1;
    for(let r=0;r<this.nv;r++)for(let l of[0,this.nu-1])this.block[r*this.nu+l]=1;
    this.heap=new Int32Array(a),this.g=new Float32Array(a),this.from=new Int32Array(a),this.mark=new Uint32Array(a),this.gen=0,this.closed=new Uint32Array(a)
  }
  fill(t,e,s,i,n){
    let a=Math.max(0,Math.floor((t-this.u0)/cf)),r=Math.min(this.nu-1,Math.floor((e-this.u0)/cf)),l=Math.max(0,Math.floor((s-this.v0)/cf)),c=Math.min(this.nv-1,Math.floor((i-this.v0)/cf));
    for(let h=l;h<=c;h++)for(let d=a;d<=r;d++)n(h*this.nu+d)
  }
  cell(t,e){
    let s=Math.floor((t-this.u0)/cf),i=Math.floor((e-this.v0)/cf);
    return s<0||i<0||s>=this.nu||i>=this.nv?-1:i*this.nu+s
  }
  center(t){return[this.u0+(t%this.nu+.5)*cf,this.v0+(Math.floor(t/this.nu)+.5)*cf]}
  free(t,e){let s=this.cell(t,e);return s>=0&&!this.block[s]}
  inside(t,e){return t>this.u0+.6&&t<this.u1-.6&&e>this.v0+.6&&e<this.v1-.6}
  nearestFree(t,e){
    let s=this.cell(Og(t,this.u0+1,this.u1-1),Og(e,this.v0+1,this.v1-1));
    if(s>=0&&!this.block[s])return this.center(s);
    for(let i=1;i<40;i++)for(let n=-i;n<=i;n++)for(let a=-i;a<=i;a++){
      if(Math.max(Math.abs(a),Math.abs(n))!==i)continue;
      let r=s%this.nu+a,l=Math.floor(s/this.nu)+n;
      if(r<0||l<0||r>=this.nu||l>=this.nv)continue;
      let c=l*this.nu+r;
      if(!this.block[c])return this.center(c)
    }
    return[t,e]
  }
  walkLine(t,e,s,i,n){
    let a=Math.hypot(s-t,i-e),r=Math.ceil(a/(cf*.5));
    for(let l=1;l<r;l++){
      let c=l/r,h=this.cell(t+(s-t)*c,e+(i-e)*c);
      if(h<0||this.block[h]||n?.has(h))return false
    }
    return true
  }
  sight(t,e,s,i,n,a){
    let r=Math.hypot(i-t,n-e),l=Math.ceil(r/.3);
    for(let c=1;c<l;c++){
      let h=c/l,d=this.cell(t+(i-t)*h,e+(n-e)*h);
      if(d>=0&&this.top[d]>s+(a-s)*h)return false
    }
    return true
  }
  path(t,e,s,i,n){
    let a=this.cell(...this.nearestFree(t,e)),r=this.cell(...this.nearestFree(s,i));
    if(a<0||r<0)return null;
    if(a===r)return[this.center(r)];
    let l=this.nu,c=this.g,h=this.from,d=this.mark,u=this.closed,f=this.heap,p=++this.gen,m=r%l,A=Math.floor(r/l),g=_=>{
      let C=Math.abs(_%l-m),R=Math.abs(Math.floor(_/l)-A);
      return C+R+(1.4142-2)*Math.min(C,R)
    },x=new Float32Array(0),b=0,y=this._fv||(this._fv=new Float32Array(this.g.length)),w=_=>{
      let C=b++;
      for(f[C]=_;C>0;){
        let R=C-1>>1;
        if(y[f[R]]<=y[_])break;
        f[C]=f[R],C=R
      }
      f[C]=_
    },M=()=>{
      let _=f[0],C=f[--b],R=0;
      for(;;){
        let B=R*2+1;
        if(B>=b||(B+1<b&&y[f[B+1]]<y[f[B]]&&B++,y[f[B]]>=y[C]))break;
        f[R]=f[B],R=B
      }
      return f[R]=C,_
    };
    c[a]=0,d[a]=p,h[a]=-1,y[a]=g(a),w(a);
    let v=false,E=0;
    for(;b>0&&E++<4e4;){
      let _=M();
      if(u[_]===p)continue;
      if(u[_]=p,_===r){v=true;break}
      let C=_%l,R=Math.floor(_/l);
      for(let B=-1;B<=1;B++)for(let D=-1;D<=1;D++){
        if(!D&&!B)continue;
        let F=C+D,N=R+B;
        if(F<0||N<0||F>=l||N>=this.nv)continue;
        let I=N*l+F;
        if(this.block[I]||u[I]===p||D&&B&&(this.block[R*l+F]||this.block[N*l+C]))continue;
        let L=c[_]+(D&&B?1.4142:1)+(n?.has(I)?2:0);
        (d[I]!==p||L<c[I])&&(d[I]=p,c[I]=L,h[I]=_,y[I]=L+g(I),w(I))
      }
    }
    if(!v)return null;
    let T=[];
    for(let _=r;_!==-1;_=h[_])T.push(this.center(_));
    T.reverse();
    let k=[],S=0;
    for(;S<T.length-1;){
      let _=S+1;
      for(let C=Math.min(T.length-1,S+40);C>S+1;C--)if(this.walkLine(T[S][0],T[S][1],T[C][0],T[C][1],n)){_=C;break}
      k.push(T[_]),S=_
    }
    return k
  }
};

var oS=class{
  constructor(t){
    this.G=t,this.active=false,this.state="off",this.bots=[],this.tags=[],this.flags=[],this.frags=[],this.packs=[],this.feed=[],this.pops=[],this.dmgArcs=[],this.suppT=0,this.hitX=0,this.hitCrit=false,this.loader=new os().setMeshoptDecoder(Ra),this.opts={
      mode:"dom",team:0,skill:"regular",cls:"assault",size:4
    },this.terminal=null,this.site=vL,this.grids={},this.streaks=new WH(this)
  }
  toWorld(t,e){
    let s=this.site;
    return[s.cx+s.ax[0]*t-s.ay[0]*e,s.cz+s.ax[1]*t-s.ay[1]*e]
  }
  toUV(t,e){
    let s=this.site,i=t-s.cx,n=e-s.cz;
    return[i*s.ax[0]+n*s.ax[1],-(i*s.ay[0]+n*s.ay[1])]
  }
  get L(){return m7(this.site)}
  get SITES(){return this.L.sites}
  portOf(t){return(this.G.ports||[this.G.port]).find(e=>e?.site===t)||null}
  nearestSite(t,e){
    let s=this.site,i=1e18;
    for(let n of this.G.ports||[this.G.port]){
      if(!n)continue;
      let a=(n.site.cx-t)**2+(n.site.cz-e)**2;
      a<i&&(i=a,s=n.site)
    }
    return s
  }
  useSite(t){this.active||t===this.site||(this.site=t,this.grid=null,this.spawnPts=null)}
  gridReady(){
    if(!this.grid){
      let t=this.portOf(this.site)?.footprints;
      if(!t)return null;
      this.grid=this.grids[this.site.id]||=new aS(t,(e,s)=>this.toUV(e,s),this.site)
    }
    return this.grid
  }
  termPos(){return this.toWorld(10.5,this.site.D/2+2.6)}
  promptFor(t){
    if(t.vehicle)return null;
    if(this.active){
      let i=this.plantPrompt(t);
      return i||null
    }
    this.useSite(this.nearestSite(t.x,t.z));
    let[e,s]=this.termPos();
    return Math.hypot(t.x-e,t.z-s)<2.4?{text:"SHIPMENT · Tactical Shootout (4v4 / 6v6)",act:"shipment"}:null
  }
  act(t){
    return t.act==="shipment"?(this.openMenu(),true):t.act==="snd-plant"||t.act==="snd-defuse"?(this.startPlant(t.act==="snd-plant"),true):false
  }
  updateTerminal(){
    let t=this.G,e=t.camera.position;
    this.useSite(this.nearestSite(e.x,e.z));
    let[s,i]=this.termPos(),n=e,a=Math.hypot(n.x-s,n.z-i)<300;
    if(!a&&!this.terminal)return;
    if(!this.terminal){
      let l=new Gt,c=new at(new wa(1.1,1.45,40).rotateX(-Math.PI/2),new ps({color:16756768,transparent:true,opacity:.75,depthWrite:false,blending:ts}));
      c.position.y=.06,l.add(c);
      let h=document.createElement("canvas");
      h.width=512,h.height=192;
      let d=h.getContext("2d");
      d.fillStyle="rgba(14,18,22,.92)",d.fillRect(0,0,512,192),d.strokeStyle="#ffb020",d.lineWidth=8,d.strokeRect(6,6,500,180),d.fillStyle="#ffb020",d.font="bold 90px Arial Black, Arial, sans-serif",d.textAlign="center",d.fillText("SHIPMENT",256,102),d.fillStyle="#e8edf2",d.font="bold 34px Arial, sans-serif",d.fillText("4v4 / 6v6 · TDM · DOM · KC · S&D",256,156);
      let u=new Ae(h);
      u.colorSpace=ie;
      let f=new at(new ne(2.5,.94),new ps({map:u,side:Ot}));
      f.position.y=2.6,l.add(f);
      let p=new at(new St(.12,2.2,.12),new ze({color:3159354,roughness:.6,metalness:.5}));
      p.position.y=1.1,l.add(p),l.position.set(s,this.site.padY,i),this.terminal={g:l,ring:c,sign:f},t.scene.add(l)
    }
    let r=this.terminal;
    r.g.visible=a&&!this.active,r.g.visible&&(r.g.position.x=s,r.g.position.z=i,r.g.position.y=t.tiles.ground(s,i)??this.site.padY,r.ring.material.opacity=.5+.3*Math.sin((t.time||0)*3),r.sign.lookAt(n.x,r.sign.getWorldPosition(L1).y,n.z))
  }
  css(){
    if(document.getElementById("shipCss"))return;
    let t=document.createElement("style");
    t.id="shipCss",t.textContent=`
#shipMenu{position:fixed;inset:0;background:radial-gradient(ellipse at 50% 30%,rgba(28,36,44,.94),rgba(6,8,10,.98));z-index:60;display:flex;align-items:center;justify-content:center;font-family:'Arial Narrow',Arial,sans-serif;color:#e9eef2}
#shipMenu .box{width:min(820px,95vw);max-height:92vh;overflow:auto;padding:20px 24px;border:1px solid rgba(255,176,32,.55);background:rgba(10,13,16,.84);box-shadow:0 0 60px rgba(0,0,0,.7)}
#shipMenu h1{margin:0;font:900 40px 'Arial Black',Arial,sans-serif;letter-spacing:4px;color:#ffb020}#shipMenu h1 small{font-size:15px;color:#9aa6b0;letter-spacing:2px;margin-left:10px}
#shipMenu h2{font-size:12px;letter-spacing:3px;color:#9aa6b0;margin:13px 0 5px;text-transform:uppercase}
#shipMenu .row{display:flex;gap:8px;flex-wrap:wrap}
#shipMenu button{flex:1;min-width:145px;padding:10px 10px;border:1px solid #39424b;background:#161b20;color:#e9eef2;font:700 15px Arial,sans-serif;text-align:left;cursor:pointer;transition:border-color .15s,background .15s}
#shipMenu button small{display:block;font-weight:400;font-size:11.5px;color:#8e9aa4;margin-top:3px}
#shipMenu button.on{border-color:#ffb020;background:#2a2312;box-shadow:inset 0 0 0 1px #ffb020}
#shipMenu .go{display:flex;gap:10px;margin-top:16px}#shipMenu .go button{text-align:center;font-size:19px;letter-spacing:2px}
#shipMenu .go .start{background:#ffb020;color:#111;border-color:#ffb020}
#shipHud{position:fixed;inset:0;pointer-events:none;z-index:30;font-family:'Arial Narrow',Arial,sans-serif;color:#fff;text-shadow:0 1px 2px #000}
#shipHud .vig{position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .08s;background:radial-gradient(ellipse at center,transparent 48%,rgba(195,18,14,.72) 100%)}
#shipHud .sup{position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .12s;background:radial-gradient(ellipse at center,transparent 56%,rgba(0,0,0,.74) 100%)}
#shipHud .hitx{position:fixed;left:50%;top:50%;width:30px;height:30px;transform:translate(-50%,-50%) scale(.85);opacity:0;pointer-events:none;transition:opacity .06s,transform .06s}
#shipHud .hitx.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
#shipHud .hitx.crit{transform:translate(-50%,-50%) scale(1.25)}
#shipHud .hitx i{position:absolute;left:50%;top:50%;width:10px;height:2px;background:#fff;box-shadow:0 0 4px #000}
#shipHud .hitx.crit i{background:#ff3226;height:2.5px;box-shadow:0 0 7px #ff3226}
#shipHud .hitx i:nth-child(1){transform:translate(-100%,-50%) rotate(45deg) translateX(-4px)}
#shipHud .hitx i:nth-child(2){transform:translate(0,-50%) rotate(-45deg) translateX(4px)}
#shipHud .hitx i:nth-child(3){transform:translate(-100%,-50%) rotate(-45deg) translateX(-4px)}
#shipHud .hitx i:nth-child(4){transform:translate(0,-50%) rotate(45deg) translateX(4px)}
#shipHud .bar{position:absolute;top:8px;left:50%;transform:translateX(-50%);display:flex;align-items:stretch;gap:0;font:800 19px Arial,sans-serif}
#shipHud .bar>div{padding:4px 12px;background:rgba(8,10,12,.88)}#shipHud .bar .t{min-width:72px;text-align:center;color:#ffd27a}
#shipHud .bar .s0{border-bottom:3px solid ${Po[0].color}}#shipHud .bar .s1{border-bottom:3px solid ${Po[1].color}}
#shipHud .alive{position:absolute;top:43px;left:50%;transform:translateX(-50%);font-size:13px;letter-spacing:2px;background:rgba(8,10,12,.62);padding:2px 10px;white-space:nowrap}
#shipHud .flags{position:absolute;top:67px;left:50%;transform:translateX(-50%);display:flex;gap:10px}
#shipHud .flags .fl{position:relative;width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:rgba(8,10,12,.82);border:2px solid #9aa6b0;font:900 14px Arial,sans-serif;color:#fff;transform:rotate(45deg);overflow:hidden}
#shipHud .flags .fl b{transform:rotate(-45deg);position:relative;z-index:2}
#shipHud .flags .fl i{position:absolute;left:0;right:0;bottom:0;height:0;opacity:.55;z-index:1}
#shipHud .flags .fl.t0{border-color:${Po[0].color};box-shadow:0 0 8px rgba(70,166,255,.5)}
#shipHud .flags .fl.t1{border-color:${Po[1].color};box-shadow:0 0 8px rgba(255,83,64,.5)}
#shipHud .flags .fl.cont{border-color:#ffb020;animation:shipPulse .5s infinite alternate}
@keyframes shipPulse{from{box-shadow:0 0 4px #ffb020}to{box-shadow:0 0 14px #ffb020}}
#shipHud .feed{position:absolute;top:96px;right:10px;display:flex;flex-direction:column;align-items:flex-end;gap:3px;font:700 13px Arial,sans-serif}
#shipHud .feed div{background:rgba(8,10,12,.68);padding:3px 8px;border-right:2px solid rgba(255,176,32,.6)}
#shipHud .feed .wp{color:#aeb8c2;font-size:11px;margin:0 4px;letter-spacing:.5px}
#shipHud .pops{position:absolute;top:58%;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:2px}
#shipHud .pops div{font:900 17px Arial,sans-serif;color:#ffe08a;animation:shipPop 1.6s ease-out forwards}
#shipHud .pops div.medal{font-size:21px;color:#fff;letter-spacing:2px;text-shadow:0 0 10px rgba(255,176,32,.75)}
@keyframes shipPop{0%{opacity:0;transform:scale(1.4)}12%{opacity:1;transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:translateY(-14px)}}
#shipHud .msg{position:absolute;top:24%;left:50%;transform:translateX(-50%);font:900 32px 'Arial Black',Arial,sans-serif;letter-spacing:3px;text-align:center}
#shipHud .msg small{display:block;font:700 15px Arial,sans-serif;letter-spacing:1px;color:#cfd6dc;margin-top:6px}
#shipHud .prog{position:absolute;top:65%;left:50%;transform:translateX(-50%);width:250px;background:rgba(0,0,0,.72);border:1px solid #ffb020;padding:2px}
#shipHud .prog .plbl{font:800 11px Arial,sans-serif;letter-spacing:1.5px;text-align:center;color:#ffd27a;margin-bottom:2px}
#shipHud .prog .pbar{height:8px;background:rgba(255,255,255,.15)}
#shipHud .prog .pbar i{display:block;height:100%;background:#ffb020;width:0}
#shipHud .snd,#shipHud .dmg{position:absolute;left:50%;top:50%;width:0;height:0}
#shipHud .snd i{position:absolute;left:-22px;top:-14px;width:44px;height:28px;filter:drop-shadow(0 0 4px rgba(255,160,40,.85));background:radial-gradient(ellipse at 50% 100%,rgba(255,165,45,.82),rgba(255,165,45,0) 70%);clip-path:polygon(0 100%,50% 0,100% 100%,50% 72%);transform-origin:22px 14px}
#shipHud .dmg i{position:absolute;left:-42px;top:-16px;width:84px;height:32px;filter:drop-shadow(0 0 8px rgba(255,30,20,.95));background:radial-gradient(ellipse at 50% 100%,rgba(255,36,24,.95),rgba(255,36,24,0) 72%);clip-path:polygon(0 100%,50% 0,100% 100%,50% 58%);transform-origin:42px 16px}
#shipHud .streak{position:absolute;top:248px;left:12px;font:700 12.5px Arial,sans-serif;background:rgba(8,10,12,.62);padding:5px 8px;line-height:1.45;border-left:2px solid #ffb020}
#shipHud .streak b{color:#ffb020}
#shipHud .btns{position:absolute;top:206px;left:12px;display:flex;gap:5px;flex-wrap:wrap;max-width:340px;pointer-events:auto}
#shipHud .btns button{background:rgba(8,10,12,.76);border:1px solid #4b555e;color:#fff;font:800 11.5px Arial,sans-serif;padding:6px 8px;letter-spacing:.8px;cursor:pointer}
#shipHud .btns button.frag{border-color:#ffb020;color:#ffe08a}
#shipHud .btns button.frag:disabled{opacity:.42;border-color:#4b555e;color:#8e9aa4}
#shipBoard{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:61;min-width:min(640px,94vw);background:rgba(8,10,12,.94);border:1px solid #39424b;font:700 14px Arial,sans-serif;color:#e9eef2;padding:14px 18px;pointer-events:auto}
#shipBoard h3{margin:0 0 8px;font:900 22px 'Arial Black',Arial,sans-serif;letter-spacing:2px}
#shipBoard table{width:100%;border-collapse:collapse;margin-bottom:8px}#shipBoard td,#shipBoard th{padding:4px 6px;text-align:right}#shipBoard td:first-child,#shipBoard th:first-child{text-align:left}
#shipBoard tr.me td{color:#ffd27a}#shipBoard th{color:#8e9aa4;font-size:12px;letter-spacing:1px}
#shipBoard .go{display:flex;gap:8px;margin-top:10px}#shipBoard .go button{flex:1;padding:10px;font:800 16px Arial,sans-serif;border:1px solid #39424b;background:#161b20;color:#fff;cursor:pointer}#shipBoard .go .start{background:#ffb020;color:#111;border-color:#ffb020}
`,document.head.appendChild(t)
  }
  openMenu(){
    if(this.css(),document.getElementById("shipMenu"))return;
    let t=this.G,e=this.opts,s=document.createElement("div");
    e.cls||="assault",e.size||=4;
    s.id="shipMenu",s.dataset.pad="menu";
    let i=(n,a,r,l)=>`<button data-g="${n}" data-k="${a}" class="${String(e[n])===String(a)?"on":""}">${r}<small>${l}</small></button>`;
    s.innerHTML=`<div class="box"><h1>SHIPMENT<small>${String(this.site.name).toUpperCase()} · TACTICAL OPS</small></h1>
      <h2>Mode</h2><div class="row">${Object.entries(wh).map(([n,a])=>i("mode",n,a.name,a.blurb)).join("")}</div>
      <h2>Loadout Class</h2><div class="row">${Object.entries(c8s).map(([n,a])=>i("cls",n,a.name,a.blurb)).join("")}</div>
      <h2>Squad Size &amp; Team</h2><div class="row">${i("size",4,"4v4 Tactical","Focused container gunfights")}${i("size",6,"6v6 Chaos","Non-stop Shipment mayhem")}${Po.map((n,a)=>i("team",a,`<span style="color:${n.color}">■</span> ${n.name}`,a?"Storage blocks end":"Container maze end")).join("")}</div>
      <h2>Bot Difficulty</h2><div class="row">${Object.entries(Y3t).map(([n,a])=>i("skill",n,a.name,n==="recruit"?"Slow reactions, forgiving":n==="regular"?"Balanced tactical firefights":"Fast flanks & sharp aim")).join("")}</div>
      <div class="go"><button class="leave">BACK</button><button class="start">DEPLOY</button></div></div>`,s.addEventListener("click",n=>{
      let a=n.target.closest("button");if(a){
        if(a.dataset.g){
          e[a.dataset.g]=(a.dataset.g==="team"||a.dataset.g==="size")?+a.dataset.k:a.dataset.k,s.querySelectorAll(`button[data-g="${a.dataset.g}"]`).forEach(r=>r.classList.toggle("on",r===a)),t.audio?.tap?.("tile",.15,2);return
        }
        if(a.classList.contains("leave")){s.remove();return}
        a.classList.contains("start")&&(s.remove(),this.start(e))
      }
    }),document.body.appendChild(s),s.querySelector(".start")?.focus({preventScroll:true})
  }
  loadSoldier(){
    return this.tpl?Promise.resolve(this.tpl):this._load||=new Promise((t,e)=>this.loader.load("characters/soldier.glb",s=>{
      s.scene.traverse(i=>{i.isMesh&&(i.castShadow=true,i.receiveShadow=false,i.frustumCulled=false)}),this.tpl=s,t(s)
    },void 0,e))
  }
  makeBody(t,e){
    let s=this.tpl,i=im(s.scene),n=this._mats||={},a=i.getObjectByName("rifle"),r=p=>{
      for(let m=p;m;m=m.parent)if(m===a)return true;
      return false
    };
    if(i.traverse(p=>{
      if(!p.isMesh||r(p))return;
      let m=p.material.uuid+":"+(e??t);
      if(!n[m]){let A=p.material.clone();A.color=new Lt(e??Po[t].tint),n[m]=A}
      p.material=n[m]
    }),!s._trimmed){
      s._trimmed=true;
      for(let p of s.animations){
        let m=j3t[p.name]?.end;
        m&&(p.duration=Math.min(p.duration,m))
      }
    }
    let l=new fp(i),c={};
    for(let p of s.animations){
      let m=l.clipAction(p);
      c[p.name]=m,/death|hit/.test(p.name)&&(m.setLoop(P2),m.clampWhenFinished=true)
    }
    let h=i.getObjectByName("rifle"),d=i.getObjectByName("mixamorig:Spine1")||i.getObjectByName("mixamorigSpine1"),u=h?{parent:h.parent,p:h.position.clone(),q:h.quaternion.clone(),s:h.scale.clone()}:null;
    h&&!this._gunAxes&&(this._gunAxes=Uie(h));
    let f=null;
    return t===this.myTeam&&(f=new Gi(new gn({map:this.tagTex(),color:Po[t].color,depthTest:false,transparent:true})),f.scale.set(.35,.35,1),f.position.y=2.05,f.renderOrder=10,i.add(f)),this.G.scene.add(i),{
      root:i,mixer:l,acts:c,rifle:h,spine:d,tag:f,cur:null,gunHome:u
    }
  }
  tagTex(){
    if(this._tagTex)return this._tagTex;
    let t=document.createElement("canvas");
    t.width=t.height=64;
    let e=t.getContext("2d");
    return e.fillStyle="#fff",e.beginPath(),e.moveTo(32,58),e.lineTo(8,14),e.lineTo(56,14),e.closePath(),e.fill(),this._tagTex=new Ae(t)
  }
  flagTex(letter,col){
    let t=document.createElement("canvas");
    t.width=t.height=128;
    let e=t.getContext("2d");
    e.fillStyle="rgba(10,14,18,.82)",e.beginPath(),e.moveTo(64,8),e.lineTo(120,64),e.lineTo(64,120),e.lineTo(8,64),e.closePath(),e.fill();
    e.strokeStyle=col,e.lineWidth=8,e.stroke();
    e.fillStyle="#fff",e.font="900 58px Arial Black,Arial,sans-serif",e.textAlign="center",e.textBaseline="middle",e.fillText(letter,64,68);
    let tex=new Ae(t);
    return tex.colorSpace=ie,tex
  }
  setupFlags(){
    this.clearFlags();
    if(this.mode!==wh.dom)return;
    let g=this.grid,defs=[["A",-34,-14],["B",0,0],["C",34,14]];
    for(let[id,du,dv]of defs){
      let[u,v]=g.nearestFree(du*this.L.flip,dv),[wx,wz]=this.toWorld(u,v);
      let grp=new Gt,ringMat=new ps({color:15134962,transparent:true,opacity:.65,depthWrite:false,side:Ot,blending:ts});
      let ring=new at(new wa(3.4,4.05,36).rotateX(-Math.PI/2),ringMat);
      ring.position.y=.08,grp.add(ring);
      let pole=new at(new Xt(.07,.07,4.2,10),new ze({color:4871514,metalness:.6,roughness:.4}));
      pole.position.y=2.1,grp.add(pole);
      let bannerMat=new gn({map:this.flagTex(id,"#e6ecf2"),depthTest:false,transparent:true});
      let banner=new Gi(bannerMat);
      banner.scale.set(1.65,1.65,1),banner.position.y=4.8,banner.renderOrder=11,grp.add(banner);
      grp.position.set(wx,this.gy,wz),this.G.scene.add(grp);
      this.flags.push({id,u,v,x:wx,z:wz,owner:-1,capTeam:-1,prog:0,contested:false,g:grp,ringMat,bannerMat,colKey:"-1"})
    }
    this.domTick=0
  }
  clearFlags(){
    for(let f of this.flags||[]){
      this.G.scene.remove(f.g);
      f.bannerMat?.map?.dispose?.(),f.bannerMat?.dispose?.(),f.ringMat?.dispose?.()
    }
    this.flags=[]
  }
  clearFrags(){
    for(let f of this.frags||[])this.G.scene.remove(f.m);
    this.frags=[]
  }
  clearPacks(){
    for(let p of this.packs||[])this.G.scene.remove(p.m);
    this.packs=[]
  }
  applyLoadout(clsKey){
    let e=this.G,i=e.combat,n=e.brothers,st=i.s[n.active],cls=c8s[clsKey]||c8s.assault;
    this.activeCls=clsKey in c8s?clsKey:"assault";
    this.swapPrimary=cls.primary,this.swapSecondary=cls.secondary;
    st.mag[cls.primary]=cls.pMag,st.mag[cls.secondary]=cls.sMag,st.reloadT=0;
    i.select(cls.primary);
    st.mag[cls.primary]=cls.pMag,st.mag[cls.secondary]=cls.sMag,st.reloadT=0;
    this.me&&(this.me.frags=cls.frags);
    this._btnDirty=true
  }
  cycleClass(){
    if(!this.active)return;
    let cur=this.nextCls||this.activeCls||"assault";
    let idx=(c8k.indexOf(cur)+1)%c8k.length,nk=c8k[idx];
    this.nextCls=nk,this.opts.cls=nk;
    if(this.state==="pre"||(this.me?.alive&&this.me.spawnT>0)){
      this.applyLoadout(nk),this.nextCls=null,this.pop(`CLASS: ${c8s[nk].name.toUpperCase()}`)
    }else{
      this.G.hud?.toast?.(`Next life: ${c8s[nk].name} (${c8s[nk].blurb})`,2.8)
    }
    this._btnDirty=true
  }
  async start(t){
    let e=this.G,s=e.brothers.me;
    if(this.active&&this.end(true),!this.gridReady()){e.hud?.toast?.("The port isn’t ready yet");return}
    e.hud?.toast?.("Deploying…",2);
    try{await this.loadSoldier()}catch(r){console.warn("Soldier load failed",r),e.hud?.toast?.("Couldn’t load the soldiers");return}
    if(s.vehicle){
      let r=e.brothers.vehicleOf(s);
      r&&(r.player=false,r.parked=true,r.sp=0),s.vehicle=null
    }
    let i=e.combat,n=e.brothers;
    this.saved={x:s.x,z:s.z,weapon:n.b[n.active].weapon||null,foot:n.cam.foot,hp:s.hp},e.wanted?.clear?.(null);
    let modeKey=wh[t.mode]?t.mode:"dom",clsKey=c8s[t.cls]?t.cls:"assault",sz=t.size===6?6:4;
    this.opts={...t,mode:modeKey,cls:clsKey,size:sz},this.mode=wh[modeKey],this.skill=Y3t[t.skill]||Y3t.regular,this.myTeam=t.team?1:0,this.teamSize=sz;
    this.active=true,this.state="live",this.t=0,this.score=[0,0],this.round=0,this.rounds=[0,0],this.attack=0,this.matchWinner=null,this.know=[null,null],this.feed=[],this.pops=[],this.tags=[],this.frags=[],this.packs=[],this.dmgArcs=[],this.suppT=0,this.hitX=0,this.hitCrit=false,this.firstBlood=false,this.bomb=null,this.uav=[0,0],this.strikes=[],this.nextCls=null,this.gy=e.tiles.ground(this.site.cx,this.site.cz)??this.site.padY;
    let a=Iie.slice().sort(()=>Math.random()-.5);
    this.me={id:"me",name:s.short||"Cal",team:this.myTeam,player:true,kills:0,deaths:0,score:0,streak:0,alive:true,frags:c8s[clsKey].frags};
    this.bots.forEach(r=>{this.holster(r),this.G.scene.remove(r.body.root)}),this.bots=[],this.clearCorpses();
    let totalBots=sz*2-1,allies=sz-1;
    for(let r=0;r<totalBots;r++){
      let l=r<allies?this.myTeam:1-this.myTeam,c={
        id:"b"+r,name:a[r%a.length],team:l,hp:100,dead:false,gone:false,alpha:1,x:0,y:0,z:0,u:0,v:0,heading:0,look:{h:1},
        kills:0,deaths:0,score:0,streak:0,path:null,pi:0,repathT:Math.random()*2,thinkT:Math.random()*.2,target:null,react:0,burst:0,fireT:0,
        crouch:false,speed:0,anim:null,deadT:0,aimPitch:0,hitT:0,goal:null,plantT:0,spawnT:0,weap:"carbine"
      };
      c.body=this.makeBody(l),this.bots.push(c)
    }
    this.saved.mag={...i.s[n.active].mag};
    n.cam.foot=1;
    this.applyLoadout(clsKey);
    this.ring28=this.mode===wh.snd||this.mode===wh.dom?null:{count:0,time:0};
    this.setupFlags(),this.roles(),this.streaks.reset(),this.hudBuild(),this.bindKeys(true);
    if(this.mode===wh.snd)this.newRound();
    else{
      for(let r of this.bots)this.spawn(r,true);
      this.spawnMe(true)
    }
    this.banner(this.mode.name.toUpperCase(),`${Po[this.myTeam].name} · ${sz}v${sz} · ${c8s[clsKey].name}`,3.5),e.audio?.raceGo?.()
  }
  bindKeys(on){
    if(this._kd){window.removeEventListener("keydown",this._kd);this._kd=null}
    if(!on)return;
    this._kd=ev=>{
      if(!this.active)return;
      if(ev.code==="Tab"){ev.preventDefault(),this.toggleBoard()}
      else if(ev.code==="KeyQ"&&!this.streaks.cam){this.quickSwap()}
      else if(ev.code==="KeyG"&&!this.streaks.cam){this.throwFrag()}
      else if(ev.code==="Digit4"&&!this.streaks.cam){this.streaks.use()}
    };
    window.addEventListener("keydown",this._kd)
  }
  end(t=false){
    let e=this.G,s=e.brothers,i=s.me,n=this.saved;
    if(!this.active)return;
    this.bindKeys(false);
    this.ring28?.token?.clear(),this.ring28=null;
    this.streaks.reset(),this.active=false,this.state="off",this.matchWinner=null;
    for(let l of this.bots)this.holster(l),e.scene.remove(l.body.root);
    this.clearCorpses(),this.clearFlags(),this.clearFrags(),this.clearPacks();
    for(let l of this.tags)e.scene.remove(l.m);
    for(let l of this.strikes)l.heli&&e.scene.remove(l.heli);
    this.bomb?.m&&e.scene.remove(this.bomb.m),this.bomb=null;
    this.bots=[],this.tags=[],this.strikes=[],this.dmgArcs=[],this.suppT=0,this.hitX=0;
    document.getElementById("shipHud")?.remove(),document.getElementById("shipBoard")?.remove();
    {let l=document.getElementById("clock");l&&(l.style.visibility="")}
    e.wanted?.hold?.kind==="match"&&(e.wanted.hold=null),e.falls?.reset?.(),s.actor[s.active].down=0,n&&(e.combat.s[s.active].mag=n.mag,s.cam.foot=n.foot,e.combat.select(n.weapon)),i.hp=100;
    let[a,r]=this.toWorld(10,this.site.D/2+4);
    i.x=a,i.z=r,i.y=e.tiles.ground(a,r)??i.y,i.heading=Math.PI/2,t||e.hud?.toast?.("Back out of Shipment",3)
  }
  spawnPoints(t){
    let e=this.grid,s=[];
    for(let i=0;i<60;i++){
      let n=-50+i%10*11.2+i*7%5,a=-26+Math.floor(i/10)*10.5,[r,l]=e.nearestFree(n,a);
      s.push([r,l])
    }
    return s
  }
  enemiesOf(t){
    let e=this.bots.filter(s=>s.team!==t&&!s.dead);
    return this.me.team!==t&&this.me.alive&&e.push(this.meUnit()),e
  }
  friendsOf(t){
    let e=this.bots.filter(s=>s.team===t&&!s.dead);
    return this.me.team===t&&this.me.alive&&e.push(this.meUnit()),e
  }
  meUnit(){
    let t=this.G.brothers.me,[e,s]=this.toUV(t.x,t.z),i=this.me;
    return i.u=e,i.v=s,i.x=t.x,i.z=t.z,i.y=t.y,i.heading=t.heading,i
  }
  pickSpawn(t,e){
    let s=this.grid,i=this.mode===wh.snd;
    if(e||i){
      let c,h;
      if(i){let d=t===this.attack;c=(Math.random()-.5)*22+2,h=d?30:-27}
      else c=(t===0?-51+Math.random()*4:50+Math.random()*4)*this.L.flip,h=(Math.random()-.5)*44;
      return s.nearestFree(c,h)
    }
    let n=this.enemiesOf(t),a=this.friendsOf(t),r=null,l=-1e9;
    let ownFlags=this.mode===wh.dom?(this.flags||[]).filter(fl=>fl.owner===t):[];
    for(let[c,h]of this.spawnPts||(this.spawnPts=this.spawnPoints())){
      let d=1e9,u=false;
      for(let m of n){
        let A=Math.hypot(m.u-c,m.v-h);
        d=Math.min(d,A),A<60&&s.sight(m.u,m.v,1.6,c,h,1.6)&&(u=true)
      }
      let f=0;
      for(let m of a)Math.hypot(m.u-c,m.v-h)<16&&f++;
      let flBonus=0;
      for(let fl of ownFlags)Math.hypot(fl.u-c,fl.v-h)<20&&(flBonus+=10);
      let p=Math.min(d,45)+f*4+flBonus-(u?80:0)+Math.random()*6;
      p>l&&(l=p,r=[c,h])
    }
    return r||s.nearestFree(0,0)
  }
  place(t,e,s){
    t.u=e,t.v=s;
    let[i,n]=this.toWorld(e,s);
    t.x=i,t.z=n,t.y=this.gy
  }
  spawn(t,e){
    t.dead&&t.body.root.visible&&this.leaveCorpse(t);
    let[s,i]=this.pickSpawn(t.team,e);
    this.place(t,s,i),t.hp=100,t.dead=false,t.gone=false,t.deadT=0,t.path=null,t.target=null,t.react=0,t.streak=0,t.spawnT=2,t.plantT=0,t.fireT=0,t.burst=0,t.lostT=0,t.repathT=0,t.routeBomb=null,t.siteGo=null,t.hitT=0,t.firedT=0,t.crouchFight=void 0,t.facingWant=void 0,t.cover=null,t.phase=null,t.supp=0,t.ammo=30,t.reloadT=0,t.holdAt=null,t.seenAt=null,t.heading=Math.atan2(-i,-s),t.body.root.visible=true,this.holster(t),t.slide=null,t.flinch=0,this.play(t,"idle",0)
  }
  spawnMe(t){
    let e=this.G,s=e.brothers,i=s.me,n=this.me,[a,r]=this.pickSpawn(n.team,t),[l,c]=this.toWorld(a,r);
    i.x=l,i.z=c,i.y=this.gy,i.heading=Math.atan2(-this.toWorld(0,0)[1]+c,-this.toWorld(0,0)[0]+l)+Math.PI,s.cam.yaw=i.heading+Math.PI,i.hp=100,n.alive=true,n.streak=0,n.spawnT=2,n.deadT=0,this.suppT=0,this.dmgArcs=[];
    e.wanted?.hold?.kind==="match"&&(e.wanted.hold=null),e.falls?.reset?.(),s.actor[s.active].down=0;
    let ck=this.nextCls||this.activeCls||this.opts.cls||"assault";
    this.nextCls=null,this.applyLoadout(ck)
  }
  newRound(){
    let t=this.G;
    this.round++,this.roundT=0,this.bomb?.m&&t.scene.remove(this.bomb.m),this.bomb=null,this.state="pre",this.preT=4,this.round===4&&(this.attack=1-this.attack,this.banner("SWITCHING SIDES","",2.5));
    this.clearFrags(),this.clearPacks();
    for(let s of this.bots)this.spawn(s,true),s.goal=null;
    for(let s of this.tags)t.scene.remove(s.m);
    this.tags=[],this.spawnMe(true);
    let e=this.attack===this.me.team;
    this.siteGo=Math.random()<.5?"A":"B",this.banner(`ROUND ${this.round}`,e?"ATTACK · plant the bomb at A or B":"DEFEND · protect sites A and B",3.5)
  }
  roundOver(t,e){
    if(this.state==="roundEnd")return;
    this.state="roundEnd",this.rounds[t]++,this.endT=4.5;
    let s=t===this.me.team;
    this.banner(s?"ROUND WON":"ROUND LOST",e,4),this.G.audio?.raceFinish?.(s?1:4),this.rounds[t]>=this.mode.goal&&(this.endT=3,this.matchWinner=t)
  }
  quickSwap(){
    if(!this.active||this.state!=="live"||!this.me.alive||this.plantJob)return;
    let t=this.G.combat,e=t.status(),sec=this.swapSecondary||"pistol",pri=this.swapPrimary||"carbine";
    e?.key===sec?t.select(pri):(e&&!e.melee&&(this.swapPrimary=e.key),t.select(sec))
  }
  throwFrag(){
    if(!this.active||this.state!=="live"||!this.me.alive||this.plantJob||this.streaks.cam)return false;
    if((this.me.frags||0)<=0){this.G.hud?.toast?.("No frags left · pick up a Scavenger pack",1.6);return false}
    this.me.frags--,this._btnDirty=true;
    let e=this.G,me=e.brothers.me,cam=e.camera;
    let dir=new G(0,0,-1);
    cam?.getWorldDirection?cam.getWorldDirection(dir):dir.set(Math.sin(me.heading||0),0,Math.cos(me.heading||0));
    dir.normalize();
    let sx=me.x+dir.x*.7,sy=(me.y??this.gy)+1.45,sz=me.z+dir.z*.7;
    let vx=dir.x*18,vy=Math.max(3.5,dir.y*16+5.5),vz=dir.z*18;
    let m=new at(new Cc(.14),new ze({color:2963992,roughness:.55,metalness:.4}));
    let led=new at(new St(.07,.07,.07),new ps({color:16724787}));
    led.position.y=.12,m.add(led),m.position.set(sx,sy,sz),e.scene.add(m);
    this.frags.push({x:sx,y:sy,z:sz,vx,vy,vz,t:1.75,m,led});
    shipTone("pin"),e.haptics?.rumble?.(.25,.15,80);
    return true
  }
  updateFrags(t){
    let e=this.G,g=this.grid;
    for(let i=this.frags.length-1;i>=0;i--){
      let f=this.frags[i];
      f.t-=t,f.vy-=18*t;
      let nx=f.x+f.vx*t,ny=f.y+f.vy*t,nz=f.z+f.vz*t;
      if(ny<=this.gy+.14){ny=this.gy+.14,f.vy=Math.abs(f.vy)*.42,f.vx*=.68,f.vz*=.68}
      let[nu,nv]=this.toUV(nx,nz);
      if(!g.free(nu,nv)){f.vx*=-.45,f.vz*=-.45,nx=f.x+f.vx*t,nz=f.z+f.vz*t}
      f.x=nx,f.y=ny,f.z=nz,f.m.position.set(nx,ny,nz),f.m.rotation.x+=t*9,f.m.rotation.z+=t*7;
      f.led.visible=(f.t%(f.t<.5?.12:.26))<.08;
      if(f.t<=0){
        e.scene.remove(f.m),this.frags.splice(i,1);
        e.audio?.explosion?.(f.x,f.y+.3,f.z,1.15,true);
        e.combat?.fx?.flash?.(L1.set(f.x,f.y+.4,f.z),Pd.set(0,1,0),2.2);
        e.combat?.fx?.puff?.(L1.set(f.x,f.y+.5,f.z),Pd.set(0,2.8,0),[.28,.24,.2],.95,1.3,5.5,2.1);
        this.blast({x:f.x,y:f.y,z:f.z},7.8,170,"FRAG");
        if(this.me.alive){
          let d=Math.hypot(e.brothers.me.x-f.x,e.brothers.me.z-f.z);
          d<12&&(e.combat.s[e.brothers.active].shake=Math.min(1.2,(e.combat.s[e.brothers.active].shake||0)+(12-d)*.08))
        }
      }
    }
  }
  dropPack(u,v){
    if(this.packs.length>=6)return;
    let[x,z]=this.toWorld(u,v);
    let m=new at(new St(.42,.26,.3),new ze({color:2666804,emissive:935952,roughness:.45,metalness:.3}));
    let stripe=new at(new St(.44,.07,.32),new ps({color:16756768}));
    m.add(stripe),m.position.set(x,this.gy+.38,z),this.G.scene.add(m);
    this.packs.push({u,v,x,z,m,t:0})
  }
  updatePacks(t){
    let e=this.G,me=this.me,bm=e.brothers.me;
    for(let i=this.packs.length-1;i>=0;i--){
      let p=this.packs[i];
      p.t+=t,p.m.rotation.y+=t*2.4,p.m.position.y=this.gy+.38+Math.sin(p.t*3.5)*.08;
      if(me.alive&&Math.hypot(me.u-p.u,me.v-p.v)<1.55){
        e.scene.remove(p.m),this.packs.splice(i,1);
        let cls=c8s[this.activeCls]||c8s.assault,st=e.combat.s[e.brothers.active];
        st.mag[cls.primary]=cls.pMag,st.mag[cls.secondary]=cls.sMag,st.reloadT=0;
        me.frags=Math.min(3,(me.frags||0)+1),bm.hp=Math.min(100,(bm.hp||100)+40),me.score+=50;
        this._btnDirty=true,shipTone("pack"),this.pop("SCAVENGER · AMMO + STIM");
        continue
      }
      if(p.t>28){e.scene.remove(p.m),this.packs.splice(i,1)}
    }
  }
  updateFlags(t){
    if(this.mode!==wh.dom||this.state!=="live"||!this.flags.length)return;
    let units=[...this.bots.filter(b=>!b.dead)];
    this.me.alive&&units.push(this.meUnit());
    this.myCapFlag=null;
    let owned=[0,0];
    for(let fl of this.flags){
      let c0=0,c1=0,meIn=false;
      for(let u of units)if(Math.hypot(u.u-fl.u,u.v-fl.v)<4.6){
        u.team===0?c0++:c1++;
        u===this.me&&(meIn=true)
      }
      fl.contested=c0>0&&c1>0;
      if(fl.contested){
        // Contested pauses capture
      }else if(c0>0||c1>0){
        let tm=c0>0?0:1,cnt=c0>0?c0:c1;
        if(fl.owner!==tm){
          let spd=.24+.08*Math.min(3,cnt-1);
          if(fl.capTeam!==tm&&fl.prog>0){fl.prog=Math.max(0,fl.prog-t*spd*1.4);if(fl.prog<=0)fl.capTeam=tm}
          else{fl.capTeam=tm,fl.prog=Math.min(1,fl.prog+t*spd)}
          if(fl.prog>=1){
            fl.owner=tm,fl.prog=0,fl.capTeam=-1;
            let col=Po[tm].color;
            fl.ringMat.color.set(col);
            let oldMap=fl.bannerMat.map;
            fl.bannerMat.map=this.flagTex(fl.id,col),fl.bannerMat.needsUpdate=true,oldMap?.dispose?.();
            if(meIn&&tm===this.me.team){
              this.me.score+=200,this.pop(`FLAG ${fl.id} CAPTURED +200`,true),shipTone("cap")
            }
            this.feedPush(`<b style="color:${col}">${Po[tm].name}</b> captured Flag <b>${fl.id}</b>`);
            this.banner(tm===this.me.team?`FLAG ${fl.id} SECURED`:`ENEMY TOOK ${fl.id}`,`${Po[tm].name} holds ${fl.id}`,2.2);
            this.G.audio?.checkpoint?.(tm===this.me.team)
          }
        }else{
          fl.prog=Math.max(0,fl.prog-t*.35),fl.prog<=0&&(fl.capTeam=-1)
        }
      }else{
        fl.prog=Math.max(0,fl.prog-t*.2),fl.prog<=0&&(fl.capTeam=-1)
      }
      if(meIn)this.myCapFlag=fl;
      if(fl.owner===0)owned[0]++;
      else if(fl.owner===1)owned[1]++;
      fl.ringMat.opacity=fl.contested?.45+.4*Math.abs(Math.sin(this.t*8)):.55+.15*Math.sin(this.t*3)
    }
    this.domTick=(this.domTick||0)+t;
    if(this.domTick>=1.6){
      this.domTick-=1.6;
      if(owned[0]>0)this.score[0]=Math.min(this.mode.goal,this.score[0]+owned[0]);
      if(owned[1]>0)this.score[1]=Math.min(this.mode.goal,this.score[1]+owned[1]);
      if(owned[this.me.team]===3&&!this._triCap){this._triCap=true,this.pop("TRIPLE CAP · DOMINATING!",true)}
      else if(owned[this.me.team]<3)this._triCap=false
    }
  }
  plantPrompt(t){
    if(this.mode!==wh.snd||this.state!=="live"||!this.me.alive||this.plantJob)return null;
    let[e,s]=this.toUV(t.x,t.z);
    if(this.me.team===this.attack&&!this.bomb){
      for(let[i,[n,a]]of Object.entries(this.SITES))if(Math.hypot(e-n,s-a)<3)return{text:`Plant the bomb at ${i}`,act:"snd-plant",site:i}
    }else if(this.me.team!==this.attack&&this.bomb&&!this.bomb.defused&&Math.hypot(e-this.bomb.u,s-this.bomb.v)<2.2)return{text:"Defuse the bomb",act:"snd-defuse"};
    return null
  }
  startPlant(t){
    let e=this.G.brothers.me,[s,i]=this.toUV(e.x,e.z),n=null;
    if(t)for(let[a,[r,l]]of Object.entries(this.SITES))Math.hypot(s-r,i-l)<3&&(n=a);
    this.plantJob={plant:t,t:0,u:s,v:i,site:n}
  }
  updatePlantJob(t){
    let e=this.plantJob;
    if(!e)return;
    let s=this.G.brothers.me,[i,n]=this.toUV(s.x,s.z);
    if(!this.me.alive||Math.hypot(i-e.u,n-e.v)>1.2||this.state!=="live"){this.plantJob=null;return}
    e.t+=t,e.plant&&e.t>=vst?(this.plantJob=null,this.plantBomb(this.me,e.site,i,n)):!e.plant&&e.t>=Est&&(this.plantJob=null,this.defuse(this.me))
  }
  plantBomb(t,e,s,i){
    if(this.bomb)return;
    this.bomb={site:e,u:s,v:i,t:X3t,by:t};
    let[n,a]=this.toWorld(s,i),r=new at(new St(.42,.22,.3),new ze({color:3885612,roughness:.7})),l=new at(new St(.08,.04,.08),new ps({color:16719888}));
    l.position.y=.13,r.add(l),r.position.set(n,this.gy+.11,a),this.G.scene.add(r),this.bomb.m=r,this.bomb.led=l,t.score+=300,this.feedPush(`${this.nameOf(t)} planted the bomb at ${e}`,t.team),t===this.me&&this.pop("BOMB PLANTED +300",true),this.banner("BOMB PLANTED",`Site ${e} · ${X3t} seconds`,2.5),this.G.audio?.checkpoint?.(false)
  }
  defuse(t){
    this.bomb&&(this.bomb.defused=true,t.score+=300,t===this.me&&this.pop("DEFUSED +300",true),this.feedPush(`${this.nameOf(t)} defused the bomb`,t.team),this.roundOver(1-this.attack,"The bomb was defused"))
  }
  nameOf(t){return t===this.me?this.me.name:t.name}
  rayHit(t,e,s,i){
    if(!this.active)return null;
    s>3&&this.nearMiss(t,e,s);
    let n=null,a=s;
    for(let r of this.bots){
      if(r.dead)continue;
      let l=r.x-t.x,c=r.z-t.z;
      if(l*l+c*c>(a+1)**2)continue;
      let h=r.crouch?.72:1,d=this.gy,u=i(t,e,K3t.set(r.x,d+.25,r.z),J3t.set(r.x,d+1.3*h,r.z),.28),f=i(t,e,K3t.set(r.x,d+1.48*h,r.z),J3t.set(r.x,d+1.66*h,r.z),.13),p=f!=null&&(u==null||f<u),m=p?f:u;
      m!=null&&m<a&&(a=m,n={t:m,s:r,head:p})
    }
    return n
  }
  shotByPlayer(t,e,s,i,n){
    if(t.dead||t.team===this.me.team){
      t.dead||this.G.combat?.fx?.puff?.(i,Pd.set(-n.x,.4,-n.z),[.5,.48,.45],.4,.05,.25,.4);
      return
    }
    this.G.combat.fx.puff(i,Pd.set(-n.x*.6,.3,-n.z*.6),[.42,.02,.02],.85,.05,.32,.55),this.damage(t,(e.damage||30)*(s?e.headMult||2.5:1),this.me,s,e)
  }
  showHitX(crit){
    this.hitX=.24,this.hitCrit=!!crit;
    shipTone(crit?"crit":"hit")
  }
  damage(t,e,s,i,n){
    if(t.dead||t.spawnT>0)return;
    if(t.hp-=e,t.hitT=.35,t.lastHitBy=s,t.hurtAt=this.G.time,t.supp=Math.min(1,(t.supp||0)+.4),s&&!t.target){
      let r=s===this.me?this.meUnit():s;
      t.target=s,t.lostT=.5,t.seenAt=[r.u,r.v],t.react=this.skill.react*.5,t.coverLook=0
    }
    if(s===this.me){
      let r=this.G.combat,crit=!!(i||t.hp<=0);
      r.hitMarkerT=.28,r.hitMarkerCrit=crit,this.showHitX(crit),this.G.audio?.tap?.("tile",crit?.24:.15,i?2.6:1.9)
    }
    let a=s?s===this.me?this.meUnit():s:null;
    let wKey=typeof n==="string"?n:n?.key||(s&&s!==this.me?s.weap:null);
    t.hitRel=a?Oie(Math.atan2(a.v-t.v,a.u-t.u)-t.heading):(Math.random()-.5)*6,t.hitHead=!!i,t.hp<=0?this.kill(t,s,i,wKey):(t.animSp||0)>1||t.crouch?t.flinch=Math.min(1.3,(t.flinch||0)+(i?1.1:.8)):t.hp<60&&Math.random()<.5?this.play(t,"hit",.05,true):t.flinch=Math.min(1.3,(t.flinch||0)+.8)
  }
  hurtMe(t,e){
    let s=this.G,i=s.brothers.me;
    if(!this.me.alive||this.me.spawnT>0)return;
    this.me.lastHitBy=e;
    if(e){
      this.dmgArcs.push({x:e.x,z:e.z,t:1.1});
      if(this.dmgArcs.length>5)this.dmgArcs.shift();
    }
    this.suppT=Math.min(1,this.suppT+.45);
    s.combat?.s?.[s.brothers.active]&&(s.combat.s[s.brothers.active].shake=Math.min(1,(s.combat.s[s.brothers.active].shake||0)+.18));
    s.wanted.hurt(t,e.x,e.z,e.name);
    i.hp<=0&&this.kill(this.me,e,false,e?.weap||"ak")
  }
  playerDied(){
    return this.me?.alive&&this.kill(this.me,this.me.lastHitBy||null,false,this.me.lastHitBy?.weap),true
  }
  kill(t,e,s,wKey){
    let i=this.G,n=t===this.me,vicStreak=t.streak||0;
    if(n){
      if(!this.me.alive)return;
      this.me.alive=false,this.me.deaths++,this.me.deadT=0,this.me.streak=0;
      let l=i.brothers.me;
      l.hp=0,i.wanted.hold={kind:"match",t:0},i.falls?.reset?.(),i.falls?.start?.("dead",e?.x??l.x+1,e?.z??l.z),this.plantJob=null,this.banner("KILLED",e?`by ${e.name}${wKey&&c8w[wKey]?" · "+c8w[wKey]:""}`:"",2.5)
    }else{
      t.dead=true,t.deaths++,t.deadT=0,t.streak=0,t.target=null,t.plantT=0;
      let l=t.hitRel??0,c=Math.cos(l),h=c>.25?"death_back":c<-.25||Math.random()<.5?"death":"death_back",d=t.body.acts[h];
      d&&(d.timeScale=t.hitHead?1.45:1.2+Math.random()*.12),this.play(t,h,.14,true),d&&(d.time=j3t[h].go+Math.random()*.12);
      let u=Math.min(5,t.animSp||0)*.55,f=t.heading+l,p=e?1.3:2.2;
      t.slide={u:Math.cos(t.heading)*u-Math.cos(f)*p,v:Math.sin(t.heading)*u-Math.sin(f)*p},t.fellBack=h==="death_back",t.gunT=t.hitHead?.15:.3+Math.random()*.2,t.pooled=false,t.flinch=0
    }
    let[a,r]=n?this.toUV(i.brothers.me.x,i.brothers.me.z):[t.u,t.v];
    if(e){
      e.kills++,e.streak=(e.streak||0)+1;
      let l=100+(s?50:0);
      e.score+=l,this.mode===wh.tdm&&this.score[e.team]++;
      e===this.me?this.myKill(t,s,a,r,vicStreak):e.streak===4&&(this.uav[e.team]=25,e.team!==this.me.team&&this.banner("ENEMY UAV ONLINE","",2))
    }
    let wTag=wKey&&c8w[wKey]?`<span class="wp">[${c8w[wKey]}]</span>`:"";
    this.feedPush(e?`<b style="color:${Po[e.team].color}">${this.nameOf(e)}</b> ${wTag}${s?"⌖":"▸"} <b style="color:${Po[t.team].color}">${this.nameOf(t)}</b>`:`<b style="color:${Po[t.team].color}">${this.nameOf(t)}</b> died`);
    !this.firstBlood&&e&&(this.firstBlood=true,e===this.me&&(this.me.score+=100,this.pop("FIRST BLOOD +100",true)));
    this.mode===wh.kc&&this.dropTag(t,a,r);
    !n&&t.team!==this.me.team&&Math.random()<.42&&this.dropPack(a,r)
  }
  myKill(t,e,s,i,vicStreak=0){
    let n=this.G,a=this.me,r=n.time,dist=Math.hypot(s-a.u,i-a.v);
    this.pop(`+${100+(e?50:0)}`);
    e&&this.pop("HEADSHOT +50",true);
    dist<7?(a.score+=25,this.pop("POINT BLANK +25",true)):dist>30&&(a.score+=50,this.pop("LONGSHOT +50",true));
    vicStreak>=3&&(a.score+=100,this.pop("SHUTDOWN +100",true));
    a.lastHitBy===t&&a.revengeOk&&(a.score+=50,this.pop("REVENGE +50",true),a.revengeOk=false);
    if(this.mode===wh.dom&&this.flags.length){
      for(let fl of this.flags){
        let nearMe=Math.hypot(a.u-fl.u,a.v-fl.v)<6.5,nearVic=Math.hypot(s-fl.u,i-fl.v)<6.5;
        if(nearMe||nearVic){
          if(fl.owner===a.team){a.score+=50,this.pop("DEFENDER +50",true)}
          else{a.score+=50,this.pop("OFFENSE +50",true)}
          break
        }
      }
    }
    a.multi=r-(a.lastKillT??-9)<4.2?(a.multi||1)+1:1,a.lastKillT=r;
    a.multi===2?this.pop("DOUBLE KILL",true):a.multi===3?this.pop("TRIPLE KILL",true):a.multi===4?this.pop("FURY KILL",true):a.multi>=5&&this.pop("UNSTOPPABLE!",true);
    a.streak===5&&this.pop("BLOODTHIRSTY",true);
    a.streak===10&&this.pop("MERCILESS",true);
    for(let[c,h]of Object.entries(l6))a.streak===h.at&&this.streaks.earn(c)
  }
  dropTag(t,e,s){
    let[i,n]=this.toWorld(e,s),a=new at(new Cc(.22),new ps({color:Po[t.team].color,transparent:true,opacity:.9}));
    a.position.set(i,this.gy+.9,n),this.G.scene.add(a),this.tags.push({u:e,v:s,team:t.team,m:a,t:0})
  }
  updateTags(t){
    for(let e=this.tags.length-1;e>=0;e--){
      let s=this.tags[e];
      s.t+=t,s.m.rotation.y+=t*3,s.m.position.y=this.gy+.9+Math.sin(s.t*3)*.12;
      let i=[...this.bots.filter(a=>!a.dead)];
      this.me.alive&&i.push(this.meUnit());
      let n=null;
      for(let a of i)if(Math.hypot(a.u-s.u,a.v-s.v)<1.1){n=a;break}
      !n&&s.t<40||(this.G.scene.remove(s.m),this.tags.splice(e,1),n&&(n.team!==s.team?(this.score[n.team]++,n.score+=50,n===this.me&&this.pop("KILL CONFIRMED +50")):(n.score+=50,n===this.me&&this.pop("KILL DENIED +50"))))
    }
  }
  airstrike(){
    let t=this.G;
    this.pop("AIRSTRIKE INBOUND",true);
    let e=this.bots.filter(n=>n.team!==this.me.team&&!n.dead).map(n=>[n.u,n.v]);
    e.length||e.push([0,0]);
    let s=t.flyovers;
    s?.load?.("jet"),setTimeout(()=>{
      if(!s?.models?.jet)return;
      s.plane=null,s.launch("jet");
      let n=s.plane,[a,r]=this.toWorld(0,0);
      n.x=a-n.dx*760,n.z=r-n.dz*760,n.y=this.gy+90,n.s=0
    },600),e.forEach(([n,a],r)=>{
      for(let l=0;l<3;l++)this.strikes.push({at:t.time+3+r*.35+l*.18,u:n+(Math.random()-.5)*5,v:a+(Math.random()-.5)*5,kind:"bomb"})
    })
  }
  flyJet(t,e,s,i){
    let n=this.G.flyovers;
    n?.load?.("jet"),setTimeout(()=>{
      if(!n?.models?.jet)return;
      n.plane=null,n.launch("jet");
      let r=n.plane,[l,c]=this.toWorld(t,e),[h,d]=this.toWorld(t+s,e+i),u=h-l,f=d-c,p=Math.hypot(u,f)||1;
      r.dx=u/p,r.dz=f/p,r.h=Math.atan2(r.dz,r.dx),r.roll=0;
      let[m,A]=this.toWorld(t+s*400,e+i*400);
      r.x=m-r.dx*760,r.z=A-r.dz*760,r.y=this.gy+75,r.s=0
    },400)
  }
  chopper(t=false){
    let e=this.G;
    t||this.pop("ATTACK HELICOPTER",true);
    let s={kind:"heli",at:e.time,until:e.time+(t?35:32),a:0,fireT:2,gunner:t};
    return this.loader.load("props/aircraft/heli.glb",i=>{
      !this.active||!this.strikes.includes(s)||(s.heli=i.scene,s.rotor=i.scene.getObjectByName("spin"),s.tail=i.scene.getObjectByName("tail"),e.scene.add(i.scene))
    }),this.strikes.push(s),s
  }
  takeDown(t){
    let e=this.strikes.findIndex(l=>l.heli===t);
    if(e<0||!t.visible)return null;
    let s=this.strikes.splice(e,1)[0],[i,n]=this.toWorld(Math.cos(s.a)*34,Math.sin(s.a)*20),[a,r]=this.toWorld(Math.cos(s.a+.022)*34,Math.sin(s.a+.022)*20);
    return this.G.scene.remove(t),t.visible=false,new G((a-i)*10,0,(r-n)*10)
  }
  updateStrikes(t){
    let e=this.G;
    for(let s=this.strikes.length-1;s>=0;s--){
      let i=this.strikes[s];
      if(i.kind==="bomb"){
        if(e.time<i.at)continue;
        let[r,l]=this.toWorld(i.u,i.v);
        e.audio?.explosion?.(r,this.gy+.5,l,1.1,true),e.combat?.fx?.puff?.(L1.set(r,this.gy+1,l),Pd.set(0,3,0),[.25,.22,.2],.9,1.5,6,2.4),e.combat?.fx?.flash?.(L1.set(r,this.gy+1,l),Pd.set(0,1,0),2.4);
        for(let c of this.bots)!c.dead&&c.team!==this.me.team&&Math.hypot(c.u-i.u,c.v-i.v)<5.8&&this.damage(c,200,this.me,false,{key:"AIRSTRIKE"});
        if(this.me.alive){
          let c=this.meUnit(),h=Math.hypot(c.u-i.u,c.v-i.v);
          h<12&&(e.combat.s[e.brothers.active].shake+=(12-h)*.08)
        }
        this.strikes.splice(s,1);
        continue
      }
      if(e.time>i.until){i.heli&&e.scene.remove(i.heli),this.strikes.splice(s,1);continue}
      i.a+=t*.22;
      let[n,a]=this.toWorld(Math.cos(i.a)*34,Math.sin(i.a)*20);
      if(i.heli&&(i.heli.position.set(n,this.gy+42,a),i.heli.rotation.set(0,-(i.a+Math.PI/2)+Math.PI,-.12),i.rotor&&(i.rotor.rotation.y+=t*26),i.tail&&(i.tail.rotation.z+=t*120)),e.audio?.heli?.(.7),!i.gunner&&(i.fireT-=t)<=0){
        i.fireT=1.6;
        let r=this.bots.filter(l=>l.team!==this.me.team&&!l.dead);
        if(r.length){
          let l=r[Math.floor(Math.random()*r.length)];
          e.combat.fx.tracer(L1.set(n,this.gy+41,a),Pd.set(l.x-n,this.gy+1-(this.gy+41),l.z-a).normalize(),Math.hypot(l.x-n,40,l.z-a)),e.combat.sample?.("uzi",n,this.gy+40,a,.6,.8),Math.random()<.55&&this.damage(l,60,this.me,false,{key:"CHOPPER"})
        }
      }
    }
  }
  play(t,e,s=.2,i=false){
    let n=t.body;
    if(n.cur===e&&!i)return;
    let a=n.acts[e];
    if(!a)return;
    let r=n.cur&&n.acts[n.cur]!==a?n.acts[n.cur]:null;
    a.reset(),a.setEffectiveTimeScale(a.timeScale||1),a.play(),r&&(s?a.crossFadeFrom(r,s,false):r.stop()),n.cur=e,t.animAt=this.G.time
  }
  occupiedLanes(t){
    let e=this.laneCells??=new Set;
    e.clear();
    let s=(i,n)=>this.grid.fill(i-1,i+1,n-1,n+1,a=>e.add(a));
    for(let i of this.bots){
      if(i===t||i.dead||i.team!==t.team)continue;
      let n=i.u,a=i.v,r=12;
      if(s(n,a),!(i.target&&!i.lostT))for(let l=i.pi;l<(i.path?.length??0)&&r>0;l++){
        let[c,h]=i.path[l],d=Math.hypot(c-n,h-a),u=Math.min(r,d);
        for(let f=.5;f<=u;f+=.5)s(n+(c-n)*f/d,a+(h-a)*f/d);
        r-=u,n=c,a=h
      }
    }
    return e
  }
  fire(t,e,s=1){
    let i=this.G,n=Math.hypot(e.u-t.u,e.v-t.v);
    t.team!==this.me.team&&this.heard(t),t.firedT=1.5;
    let a=t.body.rifle,r;
    a?(a.updateWorldMatrix(true,false),r=Z3t.set(0,0,.345).applyMatrix4(a.matrixWorld)):r=Z3t.set(t.x,this.gy+1.4,t.z);
    let l=e===this.me?i.brothers.me.y+1.2:this.gy+(e.crouch?.8:1.15),c=e===this.me?i.brothers.me.x:e.x,h=e===this.me?i.brothers.me.z:e.z,d=e===this.me?(i.brothers.speedNow||0)>2:e.speed>1.5,u=Og(.62-n*.0085,.1,.62)*this.skill.acc*(d?.72:1)*(e.crouch?.85:1)*(t.crouch?1.1:1);
    u*=s,(e===this.me?this.coverFor(this.meUnit(),t):e.phase==="out"||e.phase==="in")&&(u*=.7);
    let f=Math.random()<u;
    !f&&e!==this.me&&(e.supp=Math.min(1,(e.supp||0)+.15));
    let p=f?0:.6+Math.random()*1.2,m=Math.random()*Math.PI*2;
    fy.set(c+Math.cos(m)*p-r.x,l+(f?0:(Math.random()-.3)*.8)-r.y,h+Math.sin(m)*p-r.z);
    let A=fy.length();
    let wSample=t.weap==="smg"?"smg":t.team===0?"carbine":"ak";
    if(fy.divideScalar(A),i.combat.fx.tracer(r,fy,A+(f?0:6)),i.combat.fx.flash(r,fy,.22),i.combat.sample(wSample,r.x,r.y,r.z,e===this.me?.75:.5,.97+Math.random()*.06),!f){
      if(e===this.me&&A<42){
        this.suppT=Math.min(1,this.suppT+.24);
        Math.random()<.38&&(i.combat.sample("ricochet",c+Math.cos(m),l,h+Math.sin(m),.35),shipTone("crack"))
      }
      return
    }
    let g=Math.random()<.1,x=Gie*(g?Lie:1)*(.85+Math.random()*.3);
    e===this.me?this.hurtMe(x,t):(i.combat.fx.puff(L1.set(e.x,l,e.z),Pd.set(-fy.x,.3,-fy.z),[.42,.02,.02],.8,.05,.3,.5),this.damage(e,x,t,g,t.weap||wSample))
  }
  blast(t,e,s,wKey){
    if(this.active)for(let i of this.bots){
      if(i.dead||i.team===this.me.team)continue;
      let n=Math.hypot(i.x-t.x,this.gy+1-t.y,i.z-t.z);
      n>e||this.damage(i,s*(1-n/e)*1.1+25,this.me,false,wKey)
    }
  }
  coverFor(t,e){return!this.grid.sight(e.u,e.v,1.5,t.u,t.v,.6)}
  heard(t){
    let e=this.G.brothers.me;
    if(Math.hypot(t.x-e.x,t.z-e.z)>50||!this.me.alive)return;
    let i=this.sounds||=[],n=i.find(a=>a.b===t);
    if(n){n.t=1.2;return}
    i.push({b:t,t:1.2}),i.length>6&&i.shift()
  }
  hudSound(t){
    let e=this.hud;
    if(!e)return;
    let s=e.querySelector(".snd");
    s||(s=document.createElement("div"),s.className="snd",e.appendChild(s));
    let dm=e.querySelector(".dmg");
    dm||(dm=document.createElement("div"),dm.className="dmg",e.appendChild(dm));
    let i=this.sounds||[],n=this.G.camera,a=this.G.brothers.me;
    n.getWorldDirection(Pd);
    let r=Math.hypot(Pd.x,Pd.z)||1,l=Pd.x/r,c=Pd.z/r,h=[];
    for(let d=i.length-1;d>=0;d--){
      let u=i[d];
      if(u.t-=t,u.t<=0||u.b.dead){i.splice(d,1);continue}
      if(L1.set(u.b.x,this.gy+1.2,u.b.z).project(n),L1.z<1&&Math.abs(L1.x)<.85&&Math.abs(L1.y)<.85)continue;
      let f=u.b.x-a.x,p=u.b.z-a.z;
      h.push([Math.atan2(l*p-c*f,l*f+c*p),Math.min(1,u.t)])
    }
    for(;s.children.length<h.length;)s.appendChild(document.createElement("i"));
    for(;s.children.length>h.length;)s.lastChild.remove();
    h.forEach(([d,u],f)=>{let p=s.children[f];p.style.transform=`rotate(${d*180/Math.PI}deg) translateY(-118px)`,p.style.opacity=u});
    let dh=[];
    for(let d=this.dmgArcs.length-1;d>=0;d--){
      let u=this.dmgArcs[d];
      if((u.t-=t)<=0){this.dmgArcs.splice(d,1);continue}
      let f=u.x-a.x,p=u.z-a.z;
      dh.push([Math.atan2(l*p-c*f,l*f+c*p),Math.min(1,u.t/.85)])
    }
    for(;dm.children.length<dh.length;)dm.appendChild(document.createElement("i"));
    for(;dm.children.length>dh.length;)dm.lastChild.remove();
    dh.forEach(([d,u],f)=>{let p=dm.children[f];p.style.transform=`rotate(${d*180/Math.PI}deg) translateY(-92px)`,p.style.opacity=u})
  }
  corpseStep(t,e){
    let s=this.grid,i=t.slide;
    if(i){
      let r=Math.exp(-e*3.2);
      i.u*=r,i.v*=r;
      let l=t.u+i.u*e,c=t.v+i.v*e;
      s.free(l,c)?(t.u=l,t.v=c):s.free(l,t.v)?t.u=l:s.free(t.u,c)?t.v=c:i.u=i.v=0;
      let[h,d]=this.toWorld(t.u,t.v);
      t.x=h,t.z=d,t.body.root.position.set(h,this.gy,d),Math.abs(i.u)+Math.abs(i.v)<.05&&(t.slide=null)
    }
    let n=t.body,a=n.rifle;
    if(a&&t.gunT!=null&&(t.gunT-=e)<=0&&!n.gunFree){
      this.G.scene.attach(a),n.gunFree=true;
      let[r,l]=this.toWorld(t.u+Math.cos(t.heading),t.v+Math.sin(t.heading)),[c,h]=this.toWorld(t.u,t.v),d=t.fellBack?-1:1,u=(Math.random()-.5)*2;
      n.gunV=new G((r-c)*d*1.3+(l-h)*u,1.2+Math.random()*.8,(l-h)*d*1.3-(r-c)*u),n.gunW=new G((Math.random()-.5)*9,(Math.random()-.5)*6,(Math.random()-.5)*9),n.gunRest=false
    }
    if(n.gunFree&&!n.gunRest&&a&&(n.gunV.y-=9.8*e,a.position.addScaledVector(n.gunV,e),a.rotation.x+=n.gunW.x*e,a.rotation.y+=n.gunW.y*e,a.rotation.z+=n.gunW.z*e,a.position.y<this.gy+.08&&n.gunV.y<0)){
      n.gunRest=true,a.quaternion.copy(Vie(this._gunAxes,Math.random()*Math.PI*2)),a.updateMatrixWorld(true);
      let r=Pie.setFromObject(a);
      a.position.y+=this.gy+.004-r.min.y,this.G.audio?.tap?.("tile",.12,.7)
    }
    if(!t.pooled&&t.deadT>.9&&this.G.gore?.pool){
      t.pooled=true;
      let r=t.fellBack?-.85:.85,[l,c]=this.toWorld(t.u+Math.cos(t.heading)*r,t.v+Math.sin(t.heading)*r);
      this.G.gore.pool(l,this.gy+.012,c,.7+Math.random()*.4,10)
    }
    t.deadT>6&&a&&n.gunFree&&(a.visible=false)
  }
  leaveCorpse(t){
    let e=t.body,s=this.G,i=this.corpses||=[],n=im(e.root);
    n.traverse(r=>{r.isSprite&&(r.visible=false)});
    let a=[n];
    if(s.scene.add(n),e.gunFree&&e.rifle){let r=e.rifle.clone();s.scene.add(r),a.push(r)}
    for(i.push({parts:a,t:0,y:a.map(r=>r.position.y)});i.length>4;)this.dropCorpse(i.shift())
  }
  dropCorpse(t){for(let e of t.parts)this.G.scene.remove(e)}
  tickCorpses(t){
    let e=this.corpses;
    if(e?.length)for(let s=e.length-1;s>=0;s--){
      let i=e[s];
      if(i.t+=t,i.t>8){let n=Math.min(1,(i.t-8)/1.5);i.parts.forEach((a,r)=>{a.position.y=i.y[r]-n*.45})}
      i.t>9.5&&(this.dropCorpse(i),e.splice(s,1))
    }
  }
  clearCorpses(){for(let t of this.corpses||[])this.dropCorpse(t);this.corpses=[]}
  holster(t){
    let e=t.body,s=e?.rifle,i=e?.gunHome;
    !s||!i||!e.gunFree||(i.parent.add(s),s.position.copy(i.p),s.quaternion.copy(i.q),s.scale.copy(i.s),s.visible=true,e.gunFree=false,e.gunRest=false,t.gunT=null)
  }
  anim(t,e,s){
    let i=s?e>.2?"crouch_walk":"crouch":e>2.6?"run":e>.2?"walk":"idle";
    t.hitT>.15&&t.body.cur==="hit"&&(i="hit"),i!==t.body.cur&&t.body.cur!=="hit"&&this.G.time-(t.animAt??-9)<.2&&(i=t.body.cur),this.play(t,i,.18);
    let n=t.body.acts[i];
    n&&$3t[i]&&(n.timeScale=Og(e/$3t[i],.7,1.55))
  }
  pose(t){
    let[e,s]=this.toWorld(t.u,t.v);
    t.x=e,t.z=s;
    let i=this.site,[n,a]=[i.ax[0]*Math.cos(t.heading)-i.ay[0]*Math.sin(t.heading),i.ax[1]*Math.cos(t.heading)-i.ay[1]*Math.sin(t.heading)],r=t.body.root;
    r.position.set(e,this.gy,s),r.rotation.set(0,Math.atan2(n,a),0),t.y=this.gy-(t.crouch?.42:0)
  }
  update(t){
    if(this.updateTerminal(),!this.active||!t)return;
    let e=this.G,s=this.me,i=e.brothers.me,n=this.grid;
    this.know||=[null,null],this.t+=t;
    this.suppT=Math.max(0,(this.suppT||0)-t*.75);
    this.hitX=Math.max(0,(this.hitX||0)-t);
    for(let l of[0,1])this.uav[l]=Math.max(0,this.uav[l]-t);
    let[a,r]=this.toUV(i.x,i.z);
    if(s.u=a,s.v=r,s.crouch=!!e.parkour?.crouch,s.alive){
      if(s.spawnT=Math.max(0,(s.spawnT||0)-t),!n.inside(a,r)){
        let l=Og(a,n.u0+.8,n.u1-.8),c=Og(r,n.v0+.8,n.v1-.8),[h,d]=this.toWorld(l,c);
        i.x=h,i.z=d
      }
      i.hp>0&&i.hp<100&&e.time-(e.wanted.lastHurt??-9)>4&&(i.hp=Math.min(100,i.hp+t*24)),s.revengeOk=true
    }else s.deadT+=t,this.mode.respawn&&s.deadT>this.mode.respawn&&this.state==="live"&&this.spawnMe(false);
    if(i.vehicle){
      let l=e.brothers.vehicleOf(i);
      l&&(l.player=false,l.parked=true),i.vehicle=null
    }
    if(this.state==="pre"&&(this.preT-=t,this.preT<=0&&(this.state="live")),this.state==="live"||this.state==="pre"){
      dock28(this,t);
      for(let c of this.bots)this.state==="pre"?(this.anim(c,0,false),this.pose(c)):this.botStep(c,t);
      this.updatePlantJob(t),this.updateTags(t),this.updateFlags(t),this.updateFrags(t),this.updatePacks(t),this.updateStrikes(t);
      let l=!!e.input?.keys?.has("KeyY");
      l&&!this._yk&&this.streaks.use(),this._yk=l,this.rules(t)
    }else if(this.state==="roundEnd"){
      for(let l of this.bots)l.dead||(this.anim(l,0,false),this.pose(l));
      (this.endT-=t)<=0&&(this.matchWinner!=null?this.finish(this.matchWinner):this.newRound())
    }
    this.streaks.update(t);
    for(let l of this.bots)if(l.body.root.visible)l.body.mixer.update(t);
    this.tickCorpses(t);
    for(let l of this.bots){
      let c=l.body.spine;
      if(!c||l.dead)continue;
      let h=l.crouch?0:Og(((l.animSp||0)-2.2)*.07,0,.2);
      if(h>.005&&c.rotateX(h),l.flinch>.01){
        let f=l.flinch*l.flinch,p=l.hitRel??0;
        c.rotateX(-Math.cos(p)*f*.42),c.rotateY(-Math.sin(p)*f*.5),c.rotateZ(Math.sin(p)*f*.18),l.flinch=Math.max(0,l.flinch-t*4.5)
      }
      let d=l.target,u=0;
      if(d&&!(d.dead||d.alive===false)){
        let f=d===s?i.y+1.2:this.gy+1.15,p=Math.hypot(d.u-l.u,d.v-l.v)||1;
        u=Og(Math.atan2(f-(this.gy+(l.crouch?1:1.4)),p),-.6,.6)
      }
      l.aimPitch+=(u-l.aimPitch)*Math.min(1,t*8),Math.abs(l.aimPitch)>.01&&c.rotateX(-l.aimPitch)
    }
    if(this.bomb&&!this.bomb.defused&&this.state==="live"){
      this.bomb.t-=t;
      let l=this.bomb.t%(this.bomb.t<10?.5:1)<.12;
      if(this.bomb.led.visible=l,l&&!this.bomb.beep){e.audio?.tap?.("tile",.2,3.2)}
      if(this.bomb.beep=l,this.bomb.t<=0){
        let[c,h]=this.toWorld(this.bomb.u,this.bomb.v);
        e.audio?.explosion?.(c,this.gy+.5,h,2,false),e.combat?.fx?.puff?.(L1.set(c,this.gy+1,h),Pd.set(0,4,0),[.25,.2,.18],.9,2,10,3);
        for(let d of this.bots)!d.dead&&Math.hypot(d.u-this.bomb.u,d.v-this.bomb.v)<8&&this.kill(d,null,false);
        s.alive&&Math.hypot(s.u-this.bomb.u,s.v-this.bomb.v)<8&&this.kill(s,null,false),e.scene.remove(this.bomb.m),this.roundOver(this.attack,"The bomb went off")
      }
    }
    this.hudSound(t),this.hudUpdate(t)
  }
  rules(t){
    let e=this.mode;
    if(this.state!=="live")return;
    if(e===wh.snd){
      this.roundT+=t;
      let i=[0,1].map(a=>this.friendsOf(a).length),n=1-this.attack;
      if(this.bomb){
        if(!this.bomb.defused&&i[n]===0)return this.roundOver(this.attack,"The defenders were wiped out")
      }else{
        if(i[this.attack]===0)return this.roundOver(n,"The attackers were wiped out");
        if(i[n]===0)return this.roundOver(this.attack,"The defenders were wiped out");
        if(this.roundT>e.time)return this.roundOver(n,"Time ran out")
      }
      return
    }
    let s=this.score[0]>=e.goal?0:this.score[1]>=e.goal?1:null;
    if(s!=null)return this.finish(s);
    if(this.t>e.time)return this.finish(this.score[0]===this.score[1]?-1:this.score[0]>this.score[1]?0:1)
  }
  finish(t){
    let e=this.G,s=e.brothers.me,i=this.me;
    this.state="over",this.lastWinner=t;
    let n=t===i.team,a=n?500:t===-1?250:150;
    this.ring28?.token?.clear(),this.ring28=null;
    if(n)badge28("ship");
    s.cash=Math.round(((s.cash||0)+a)*100)/100;
    for(let r of this.bots)r.dead||this.anim(r,0,false);
    e.wanted?.hold?.kind!=="match"&&(e.wanted.hold={kind:"match",t:0}),this.board(true,n?"VICTORY":t===-1?"DRAW":"DEFEAT",`+£${a}`),e.audio?.raceFinish?.(n?1:4)
  }
  hudBuild(){
    this.css(),document.getElementById("shipHud")?.remove();
    let t=document.createElement("div");
    t.id="shipHud",t.innerHTML=`<div class="vig"></div><div class="sup"></div><div class="hitx"><i></i><i></i><i></i><i></i></div>
      <div class="bar"><div class="s0"></div><div class="t"></div><div class="s1"></div></div><div class="alive"></div>
      <div class="flags" hidden></div>
      <div class="feed"></div><div class="pops"></div><div class="msg" hidden></div>
      <div class="prog" hidden><div class="plbl"></div><div class="pbar"><i></i></div></div>
      <div class="streak"></div>
      <div class="btns"><button class="frag">FRAG (2)</button><button class="swap">SWAP [Q]</button><button class="cls">CLASS</button><button class="sc">SCORES</button><button class="lv">LEAVE</button></div>`;
    t.querySelector(".frag").onclick=()=>this.throwFrag();
    t.querySelector(".swap").onclick=()=>this.quickSwap();
    t.querySelector(".cls").onclick=()=>this.cycleClass();
    t.querySelector(".sc").onclick=()=>this.toggleBoard();
    t.querySelector(".lv").onclick=()=>this.end();
    document.body.appendChild(t),this.hud=t,this._btnDirty=true;
    let e=document.getElementById("clock");
    e&&(e.style.visibility="hidden")
  }
  banner(t,e,s){
    let i=this.hud?.querySelector(".msg");
    if(!i){this._banner=[t,e,s];return}
    i.innerHTML=`${t}${e?`<small>${e}</small>`:""}`,i.hidden=false,clearTimeout(this._mt),this._mt=setTimeout(()=>{i.hidden=true},s*1e3)
  }
  pop(t,e=false){
    let s=this.hud?.querySelector(".pops");
    if(!s)return;
    let i=document.createElement("div");
    i.textContent=t,e&&(i.className="medal"),s.appendChild(i),setTimeout(()=>i.remove(),1700),e&&this.G.audio?.tap?.("tile",.2,1.4)
  }
  feedPush(t,e){
    this.feed.unshift({html:t,t:6}),this.feed.length>5&&(this.feed.length=5),this._feedDirty=true
  }
  hudUpdate(t){
    let e=this.hud;
    if(!e)return;
    if(this._banner){let[p,m,A]=this._banner;this._banner=null,this.banner(p,m,A)}
    let hx=e.querySelector(".hitx");
    if(hx){
      hx.classList.toggle("on",this.hitX>0),hx.classList.toggle("crit",this.hitX>0&&this.hitCrit)
    }
    let vig=e.querySelector(".vig"),hp=this.G.brothers.me.hp??100;
    if(vig)vig.style.opacity=this.me.alive&&hp<65?((65-hp)/65*.75).toFixed(2):"0";
    let sup=e.querySelector(".sup");
    if(sup)sup.style.opacity=this.me.alive&&this.suppT>.05?(this.suppT*.55).toFixed(2):"0";
    if(this._btnDirty){
      this._btnDirty=false;
      let fb=e.querySelector(".btns .frag"),fc=this.me.frags||0;
      if(fb){fb.textContent=`FRAG (${fc}) [G]`,fb.disabled=fc<=0}
      let cb=e.querySelector(".btns .cls"),ck=this.nextCls||this.activeCls||"assault";
      if(cb)cb.textContent=`${c8s[ck].name.split(" ")[0].toUpperCase()}${this.nextCls?"*":""}`
    }
    let s=this.me.team,i=1-s,n=this.mode,a=n===wh.snd,r=a?this.rounds:this.score,l=a?Math.max(0,this.bomb&&!this.bomb.defused?this.bomb.t:n.time-(this.roundT||0)):Math.max(0,n.time-this.t),c=Math.floor(l/60),h=Math.floor(l%60);
    if(this._acc=(this._acc||0)+t,this._acc>.18){
      this._acc=0;
      const scoreKey=[s,r[s],r[i],c,h,!!this.bomb?.defused,!!this.bomb].join("/");
      if(e._score!==scoreKey){
        e._score=scoreKey;
        e.querySelector(".s0").innerHTML=`<span style="color:${Po[s].color}">${Po[s].name.toUpperCase()}</span> ${r[s]}`,e.querySelector(".s1").innerHTML=`${r[i]} <span style="color:${Po[i].color}">${Po[i].name.toUpperCase()}</span>`,e.querySelector(".s0").className="s"+s,e.querySelector(".s1").className="s"+i,e.querySelector(".t").textContent=`${c}:${String(h).padStart(2,"0")}${this.bomb&&!this.bomb.defused?" 💣":""}`
      }
      let p=e.querySelector(".alive"),ts=this.teamSize||4;
      if(a){
        let x=[0,1].map(b=>this.friendsOf(b).length);
        p.hidden=false,p.innerHTML=`<span style="color:${Po[s].color}">${"●".repeat(x[s])}${"○".repeat(Math.max(0,ts-x[s]))}</span> · ROUND ${this.round} · ${s===this.attack?"ATTACK":"DEFEND"} · <span style="color:${Po[i].color}">${"●".repeat(x[i])}${"○".repeat(Math.max(0,ts-x[i]))}</span>`
      }else p.innerHTML=`${n.short} ${ts}v${ts} · ${r[s]===r[i]?"LEVEL":r[s]>r[i]?"LEAD +"+(r[s]-r[i]):"TRAIL "+(r[i]-r[s])} · ${Math.max(0,n.goal-r[s])} TO WIN${this.uav[s]>0?' · <b style="color:#ffb020">UAV</b>':""}${this.uav[i]>0?' · <b style="color:#ff5340">ENEMY UAV</b>':""}`;
      if(this.ring28?.token)p.textContent+=" · RINGS "+this.ring28.count+"/3";
      let flBox=e.querySelector(".flags");
      if(flBox){
        if(n===wh.dom&&this.flags.length){
          flBox.hidden=false;
          flBox.innerHTML=this.flags.map(fl=>{
            let cl="fl"+(fl.owner===0?" t0":fl.owner===1?" t1":"")+(fl.contested?" cont":"");
            let fillCol=fl.capTeam===0?Po[0].color:fl.capTeam===1?Po[1].color:"#ffb020";
            return`<div class="${cl}"><i style="height:${Math.round(fl.prog*100)}%;background:${fillCol}"></i><b>${fl.id}</b></div>`
          }).join("")
        }else flBox.hidden=true
      }
      let m=this.me.streak,A=this.streaks.ready,g=`${m}|${A.join()}|${this.me.kills}|${this.me.deaths}`;
      if(g!==this._stKey){
        this._stKey=g;
        let x=e.querySelector(".streak");
        x.innerHTML=`STREAK <b>${m}</b><br>${Object.values(l6).map(b=>m>=b.at?`<b>✔ ${b.name}</b>`:`${b.at} · ${b.name}`).join("<br>")}<br>K ${this.me.kills} · D ${this.me.deaths}`+A.map(b=>`<button class="use" data-k="${b}">▶ ${l6[b].name.toUpperCase()}</button>`).join("");
        for(let b of x.querySelectorAll("button.use"))b.addEventListener("pointerdown",y=>{y.stopPropagation(),y.preventDefault(),this.streaks.use(b.dataset.k)})
      }
    }
    (this._feedDirty||this.feed.some(p=>(p.t-=t)<=0))&&(this.feed=this.feed.filter(p=>p.t>0),e.querySelector(".feed").innerHTML=this.feed.map(p=>`<div>${p.html}</div>`).join(""),this._feedDirty=false);
    let d=this.plantJob,u=e.querySelector(".prog"),fl=this.myCapFlag;
    if(d){
      u.hidden=false,u.querySelector(".plbl").textContent=d.plant?`PLANTING AT ${d.site}…`:"DEFUSING BOMB…",u.querySelector(".pbar i").style.width=`${Math.min(100,d.t/(d.plant?vst:Est)*100)}%`
    }else if(fl&&this.mode===wh.dom&&(fl.contested||fl.owner!==this.me.team)){
      u.hidden=false,u.querySelector(".plbl").textContent=fl.contested?`CONTESTED · FLAG ${fl.id}`:`CAPTURING FLAG ${fl.id} · ${Math.round(fl.prog*100)}%`,u.querySelector(".pbar i").style.width=`${Math.round(fl.prog*100)}%`
    }else u.hidden=true;
    if(!this.me.alive&&this.mode===wh.snd&&this.state==="live"){
      let p=e.querySelector(".msg");
      p.hidden&&(p.innerHTML="YOU’RE OUT<small>Waiting for the round to end</small>",p.hidden=false)
    }
  }
  toggleBoard(){
    if(!this.active)return;
    let t=document.getElementById("shipBoard");
    t?t.remove():this.board(false)
  }
  board(t,e="SCORES",s=""){
    this.css(),document.getElementById("shipBoard")?.remove();
    let i=document.createElement("div");
    i.id="shipBoard",i.dataset.pad="menu";
    let n=[this.me,...this.bots],a=c=>n.filter(h=>h.team===c).sort((h,d)=>d.score-h.score).map(h=>`<tr class="${h===this.me?"me":""}"><td>${this.nameOf(h)}</td><td>${h.score}</td><td>${h.kills}</td><td>${h.deaths}</td></tr>`).join(""),r=n.slice().sort((c,h)=>h.score-c.score)[0],l=this.mode===wh.snd?this.rounds:this.score;
    i.innerHTML=`<h3>${e} <small style="font-size:14px;color:#ffd27a">${s}</small></h3>
      ${[this.me.team,1-this.me.team].map(c=>`<table><tr><th style="color:${Po[c].color}">${Po[c].name.toUpperCase()} · ${l[c]}</th><th>SCORE</th><th>K</th><th>D</th></tr>${a(c)}</table>`).join("")}
      ${t?`<div>MVP: <b>${this.nameOf(r)}</b> · ${r.score}</div><div class="go"><button class="lv">LEAVE</button><button class="start">PLAY AGAIN</button></div>`:'<div class="go"><button class="cl">CLOSE</button></div>'}`,i.addEventListener("click",c=>{
      let h=c.target.closest("button");h&&(h.classList.contains("cl")&&i.remove(),h.classList.contains("lv")&&(i.remove(),this.end()),h.classList.contains("start")&&(i.remove(),this.start(this.opts)))
    }),document.body.appendChild(i),i.querySelector(t?".start":".cl")?.focus({preventScroll:true})
  }
  drawMini(t,e,s){
    let i=this.G,n=i.brothers.me,a=this.grid;
    if(!a)return;
    let r=e/2,l=e*.95/72,c=this.me;
    t.setTransform(s,0,0,s,0,0),t.clearRect(0,0,e,e),t.save(),t.beginPath(),t.arc(r,r,r,0,7),t.clip(),t.fillStyle="rgba(16,20,24,.92)",t.fillRect(0,0,e,e);
    let h=i.brothers.cam.yaw,[d,u]=this.toUV(n.x,n.z),f=Math.atan2(Math.sin(h+Math.PI),Math.cos(h+Math.PI)),[p,m]=this.toUV(n.x+Math.cos(f),n.z+Math.sin(f)),A=Math.atan2(m-u,p-d);
    t.translate(r,r),t.rotate(-A-Math.PI/2),t.scale(l,l),t.translate(-d,-u),t.fillStyle="#2a3036",t.fillRect(a.u0,a.v0,a.u1-a.u0,a.v1-a.v0),t.fillStyle="#123",t.fillRect(a.u0-10,a.v0-14,a.u1-a.u0+20,11);
    for(let[x,b,y,w,M]of a.boxes)t.fillStyle=M>6?"#6b7178":M>3?"#8d939a":"#a9afb5",t.fillRect(x,y,b-x,w-y);
    if(this.ring28?.token){
      const b=this.ring28;
      t.save(),t.strokeStyle="#42edff",t.lineWidth=.6,t.beginPath(),t.arc(b.u,b.v,2.6,0,7),t.stroke(),t.strokeStyle="#fff",t.beginPath(),t.arc(b.u,b.v,2.6,-1.57,-1.57+Math.PI*b.time),t.stroke(),t.restore()
    }
    if(this.mode===wh.dom)for(let fl of this.flags){
      let col=fl.contested&&Math.floor(this.t*6)%2?"#ffb020":fl.owner===0?Po[0].color:fl.owner===1?Po[1].color:"#e6ecf2";
      t.fillStyle=col+"33",t.beginPath(),t.arc(fl.u,fl.v,4.2,0,7),t.fill(),t.strokeStyle=col,t.lineWidth=.55,t.stroke();
      t.save(),t.translate(fl.u,fl.v),t.rotate(A+Math.PI/2),t.fillStyle=col,t.font="bold 4.4px Arial",t.textAlign="center",t.textBaseline="middle",t.fillText(fl.id,0,0),t.restore()
    }
    if(this.mode===wh.snd)for(let[x,[b,y]]of Object.entries(this.SITES))t.fillStyle="rgba(255,176,32,.25)",t.beginPath(),t.arc(b,y,3,0,7),t.fill(),t.save(),t.translate(b,y),t.rotate(A+Math.PI/2),t.fillStyle="#ffb020",t.font="bold 4px Arial",t.textAlign="center",t.textBaseline="middle",t.fillText(x,0,0),t.restore();
    this.bomb&&!this.bomb.defused&&(t.fillStyle=i.time%.6<.3?"#ff2010":"#ffb020",t.beginPath(),t.arc(this.bomb.u,this.bomb.v,1.2,0,7),t.fill());
    for(let x of this.tags)t.fillStyle=Po[x.team].color,t.fillRect(x.u-.6,x.v-.6,1.2,1.2);
    for(let pk of this.packs||[])t.fillStyle="#42f578",t.fillRect(pk.u-.55,pk.v-.55,1.1,1.1);
    let g=(x,b,y,w,M)=>{
      t.save(),t.translate(x,b),t.fillStyle=w,M?(t.rotate(y),t.beginPath(),t.moveTo(1.8,0),t.lineTo(-1.2,1.1),t.lineTo(-.6,0),t.lineTo(-1.2,-1.1),t.closePath(),t.fill()):(t.beginPath(),t.arc(0,0,1.1,0,7),t.fill()),t.restore()
    };
    for(let x of this.bots)x.dead||(x.team===c.team?g(x.u,x.v,x.heading,Po[x.team].color,true):(x.firedT>0||this.uav[c.team]>0||x.markT>0)&&g(x.u,x.v,0,Po[x.team].color,false));
    g(d,u,A,"#ffffff",true),t.restore(),t.strokeStyle="rgba(255,176,32,.7)",t.lineWidth=2,t.beginPath(),t.arc(r,r,r-1,0,7),t.stroke()
  }
  enemies(){return this.bots.filter(t=>!t.dead&&t.team!==this.me.team)}
};
Object.assign(oS.prototype,q3t,{PLANT:vst,DEFUSE:Est});
var tyt=86400,Qie=900,Tst=4*3600,Wie=480,py=3,qie=300,eyt=700,Ug=6.06;var Yie=7173248,jie=["blue","red","yellow"],kst=["MSKU","TGHU","CMAU","HLXU","OOLU","MEDU","SEGU","TCLU","CAIU","FCIU","GESU","TRHU"],YH=(o14,t,e)=>o14<t?t:o14>e?e:o14,jH=o14=>Math.atan2(Math.sin(o14),Math.cos(o14)),Sst=o14=>"\xA3"+Math.round(o14).toLocaleString("en-GB"),rS=o14=>o14[Math.floor(Math.random()*o14.length)%o14.length],$ie=o14=>((Math.imul(o14|0,2654435761)^2654435769)>>>0)/4294967296;function cS(o14){return o14=Math.imul(o14^2654435769,2654435761),o14^=o14>>>15,o14=Math.imul(o14,2246822507),((o14^o14>>>13)>>>0)/4294967296}var syt=new G,iyt=new G,nyt=new G,lS=new G,Xie=new G,h6=[{what:"designer trainers",yard:0,guards:3,dogs:0,acc:.7,dmg:11,pay:4e3},{what:"cartons of cigarettes",yard:1,guards:3,dogs:0,acc:.75,dmg:11,pay:5e3},{what:"flat-screen tellies",yard:2,guards:4,dogs:0,acc:.8,dmg:12,pay:6e3},{what:"cases of vodka",yard:3,guards:4,dogs:1,acc:.8,dmg:12,pay:7e3},{what:"phones, still boxed",yard:4,guards:4,dogs:1,acc:.85,dmg:12,pay:8500},{what:"perfume",yard:0,guards:5,dogs:1,acc:.85,dmg:13,pay:9e3},{what:"games consoles",yard:2,guards:5,dogs:1,acc:.9,dmg:13,pay:1e4},{what:"laptops",yard:1,guards:5,dogs:1,acc:.9,dmg:13,pay:11500},{what:"designer handbags",yard:4,guards:5,dogs:2,acc:.95,dmg:14,pay:12500},{what:"power tools",yard:3,guards:6,dogs:1,acc:.95,dmg:14,pay:13e3},{what:"alloy wheels",yard:0,guards:6,dogs:2,acc:1,dmg:14,pay:15e3},{what:"e-bikes",yard:1,guards:6,dogs:2,acc:1,dmg:15,pay:16500},{what:"sunglasses and watches",yard:2,guards:6,dogs:2,acc:1.05,dmg:15,pay:18e3},{what:"whisky, the good stuff",yard:3,guards:7,dogs:2,acc:1.05,dmg:15,pay:2e4},{what:"camera drones",yard:4,guards:7,dogs:2,acc:1.1,dmg:16,pay:22e3},{what:"catalytic converters",yard:0,guards:7,dogs:3,acc:1.1,dmg:16,pay:24e3},{what:"Swiss watches",yard:1,guards:8,dogs:2,acc:1.15,dmg:16,pay:27e3},{what:"paintings, wrapped",yard:2,guards:8,dogs:3,acc:1.15,dmg:17,pay:3e4},{what:"a classic motorbike in a crate",yard:3,guards:8,dogs:3,acc:1.2,dmg:17,pay:34e3},{what:"gold bars",yard:4,guards:9,dogs:3,acc:1.25,dmg:18,pay:4e4}],$H=class{constructor(t){this.G=t,this.freeT=0,this._t=1,this.run=null,this.guards=[],this.dogs=[],this.plates=[],this.beam=null,t.events?.on?.("gunfire",e=>this.heard(e.x,e.z,75))}get me(){return this.G.brothers.me}get S(){let t=this.me;return t.trevor||={calls:0,jobs:0,done:0,next:0,day:-1,job:null,offer:null,paid:0}}get day(){return Math.floor((this.G.world.time||0)/tyt)}makeOffer(){let t=this.S,e=t.done,s=e<h6.length?e:Math.floor(Math.random()*h6.length),i=h6[s],n=T0[i.yard],a=this.targetBox(n,e*7+s),r=this.dropFor(n);return!a||!r?null:{i:s,n:e,site:n.id,box:a,drop:r,what:i.what,pay:Math.round(i.pay*(e>=h6.length?1.1:1)/50)*50}}siteOf(t){return T0.find(e=>e.id===t.site)||T0[0]}boxesAt(t){let e=m7(t),s=this.gridFor(t),i=[],n=0;for(let[a,r,l,,c]of[...e.maze,...e.blocks]){let h=c+(t.layout?t.id:0),d=jie[Math.floor($ie(h*13)*3)];for(let u of[-1,1]){let f=l?0:u,p=l?u:0,m=a+f*(Ug/2+.9),A=r+p*(Ug/2+.9);if(!(s&&(!s.free(m,A)||!s.inside(m,A)))){i.push({k:n,u:a,v:r,du:f,dv:p,colour:d,code:Zie(t.id*1e3+n)});break}}n++}return i}targetBox(t,e){let s=this.boxesAt(t);if(!s.length)return null;let i=s.filter(r=>Math.abs(r.u)>9||r.v<t.D/2-14),n=i.length?i:s,a=n[Math.floor(cS(e*131+t.id)*n.length)%n.length];return{k:a.k,code:a.code,colour:a.colour}}dropFor(t){let e=Ltt.map(i=>({d:i,k:Math.hypot(i.x-t.cx,i.z-t.cz)})).sort((i,n)=>i.k-n.k),s=(e.find(i=>i.k>700&&i.k<3500)||e.find(i=>i.k>400)||e[0])?.d;return s?{x:s.x,z:s.z,name:"Trevor\u2019s van, "+(s.name.split(", ")[1]||s.area)}:null}gridFor(t){let e=this.G,s=(e.ports||[]).find(n=>n.site===t);if(!s)return null;let i=(n,a)=>{let r=n-t.cx,l=a-t.cz;return[r*t.ax[0]+l*t.ax[1],-(r*t.ay[0]+l*t.ay[1])]};return(this._grids||={})[t.id]||=new aS(s.footprints,i,t)}job(){return this.S.job}pitch(t,e){let s=T0.find(r=>r.id===t.site),i=t.box,n=h6[t.i],a=n.dogs?`Security on it, ${n.guards} or so, and dogs.`:`Security on it. ${n.guards} of them, give or take.`;return e?[["them","You don\u2019t know me. Trevor. I move things in and out of the docks."],["me","How\u2019d you get this number?"],["them","Doesn\u2019t matter. I hear you\u2019re handy, and you keep your mouth shut."],["them",`There\u2019s a shipment come in at ${s.name}. One of the boxes on it is mine, only the paperwork says different.`],["them",`A ${i.colour} container, number ${i.code}. Inside: ${t.what}.`],["them",`${a} Go in quiet if you\u2019ve any sense. After dark\u2019s better. Or don\u2019t, your funeral.`],["them",`Get it to ${t.drop.name}. ${Sst(t.pay)} when it\u2019s in my van. You in?`]]:[["them",rS(["Trevor. Got one for you.","It\u2019s Trevor. Something\u2019s come in.","Trevor here. You busy?"])],["them",`${s.name}. A ${i.colour} box, ${i.code}. ${t.what[0].toUpperCase()+t.what.slice(1)}.`],["them",`${a} ${t.drop.name}, ${Sst(t.pay)}. Well?`]]}ringWithJob(){let t=this.G,e=this.S,s=this.makeOffer();if(!s)return false;let i=!t.calls.knows("trevor");return e.offer=s,e.calls++,t.calls.ring("trevor",this.pitch(s,i),{unknown:"Unknown number",onAnswer:()=>t.calls.meet("trevor"),onMiss:missed=>{if(!missed)countyText(t,"trevor");e.offer=null,e.next=t.world.time+Wie},choice:[["I\u2019m in",()=>(this.take(s),[["me","Go on then."],["them",e.jobs>=py?"Good. After this one, you ring me when you want work.":"Good. Don\u2019t hang about, it won\u2019t sit there for ever."]])],["Not now",()=>(countyText(t,"trevor"),e.offer=null,e.next=t.world.time+Tst,[["me","Not this time."],["them","No worries. Ring me when you're free."]])]]}),true}dial(){let t=this.G,e=this.S,s=this.day;t.calls.dial("trevor",()=>{if(e.job)return[["me","Trevor."],["them",e.job.stage==="deliver"?"You\u2019ve got my gear. Get it in the van.":`You\u2019ve got ${this.siteOf(e.job).name} to see to. ${e.job.box.code}. Get on with it.`]];if(!t.calls.S.inbox?.trevor&&e.done<py&&e.jobs<py)return[["me","Trevor. Anything?"],["them","I\u2019ll ring you. Don\u2019t ring me."]];if(!t.calls.S.inbox?.trevor&&!(e.day!==s&&cS(s*11+5)<.6))return[["me","Trevor. Anything come in?"],["them",rS(["Nothing today. Try tomorrow.","Nothing worth having. Ring me tomorrow.","Ship\u2019s late. Tomorrow."])]];let n=this.makeOffer();return n?(this._dialOffer=n,[["me","Trevor. Anything come in?"],...this.pitch(n,false)]):[["me","Trevor. Anything come in?"],["them","Nothing today. Try tomorrow."]]},{onEnd:()=>{this._dialOffer=null},choice:()=>{let i=this._dialOffer;return i?[["Yes",()=>(this.take(i),this._dialOffer=null,[["me","I\u2019ll have it."],["them","Good. Number\u2019s on the doors. Don\u2019t open the wrong one."]])],["No",()=>(this._dialOffer=null,[["me","Not this one."],["them","Suit yourself."]])]]:null}})}take(t){let e=this.G,s=this.S,i=this.siteOf(t);s.offer=null,s.jobs++,s.day=this.day,s.job={...t,stage:"go",until:e.world.time+2*tyt,dead:[]},e.hud?.nav?.set?.({x:i.cx,z:i.cz,name:i.name}),e.hud?.banner?.(`Trevor\u2019s container: ${t.box.code} (${t.box.colour}) at ${i.name}`,"mission",5),e.save?.now?.()}status(){let t=this.S,e=t.job;return e?e.stage==="deliver"?`Take it to ${e.drop.name}`:`${e.box.code} \xB7 ${e.box.colour} \xB7 ${this.siteOf(e).name}`:t.done>=py||t.jobs>=py?"Ring him for work":"Shipments"}inYard(){let t=this.S.job,e=this.run;if(!t||!e)return false;let[s,i]=this.toUV(this.me.x,this.me.z);return Math.abs(s)<e.site.W/2+15&&Math.abs(i)<e.site.D/2+15}toWorld(t,e){let s=this.run.site;return[s.cx+s.ax[0]*t-s.ay[0]*e,s.cz+s.ax[1]*t-s.ay[1]*e]}toUV(t,e){let s=this.run.site,i=t-s.cx,n=e-s.cz;return[i*s.ax[0]+n*s.ax[1],-(i*s.ay[0]+n*s.ay[1])]}async turnOut(t){let e=this.G,s=this.siteOf(t),i=e.shipment,n=(e.ports||[]).find(u=>u.site===s);if(!i||!n||this._turning)return;this._turning=true;try{await i.loadSoldier()}catch(u){console.warn("Trevor: soldier load failed",u),this._turning=false;return}if(this._turning=false,this.S.job!==t||this.run)return;let a=this.gridFor(s),r=h6[t.i],l=this.run={j:t,site:s,grid:a,port:n,J:r,gy:e.tiles.ground(s.cx,s.cz)??s.padY,alarm:0,rung:false,open:null,t:0,barkT:0},c=(()=>{let u=t.n*977+13>>>0||1;return()=>(u=Math.imul(u^u>>>15,2246822519)+1831565813>>>0,((u^u>>>13)>>>0)/4294967296)})(),h=s.W/2,d=s.D/2;for(let u=0;u<r.guards;u++){if(t.dead.includes(u))continue;let f,p,m,A=null;if(u===0)[p,m]=a.nearestFree(3.5,d-4),A=Math.PI/2,f=[[p,m]];else{f=[];for(let x=0;x<4+u%2;x++)f.push(a.nearestFree(-h+8+c()*(h*2-16),-d+16+c()*(d*2-22)));[p,m]=f[0]}let g={id:u,guard:true,name:"Security",hp:100,dead:false,gone:false,alpha:1,u:p,v:m,x:0,y:l.gy,z:0,heading:A??0,post:A,route:f,ri:1,state:"patrol",sus:0,seen:null,seenAt:-99,sees:false,path:null,pi:0,goal:null,pathT:0,thinkT:c()*.2,fireT:0,burst:0,crouch:false,waitT:0,firedT:0,hitT:0};g.body=i.makeBody(-1,Yie),g.mark=new Gi(new gn({map:ayt("?"),depthTest:false,transparent:true,opacity:0})),g.mark.scale.set(.42,.42,1),g.mark.position.y=2.15,g.mark.renderOrder=10,g.body.root.add(g.mark),this.pose(g),i.play(g,"idle",0),this.guards.push(g)}for(let u=0;u<r.dogs;u++){let f=this.guards[1+u]||this.guards[0],p={key:"dog",dogT:true,breed:8.5/14,seed:c(),scale:1.05,u:f.u+1,v:f.v,x:0,y:l.gy,z:0,heading:0,phase:0,amp:0,mode:0,S:{draw:140},handler:f,wag:.3,offLead:true,state:"heel",sus:0,biteT:0,path:null,pi:0,pathT:0};[p.x,p.z]=this.toWorld(p.u,p.v),this.dogs.push(p)}this.platesOn(l)}packAway(){let t=this.G,e=t.shipment;for(let s of this.guards)e?.holster?.(s),s.body.root.removeFromParent(),s.mark?.material?.dispose?.();this.guards=[],this.dogs=[];for(let s of this.plates)s.removeFromParent(),s.material.map?.dispose(),s.material.dispose();this.plates=[],this.run=null}platesOn(t){let e=this.boxesAt(t.site),s=this._plateGeo||=new ne(1.7,.52);t.boxes=e,t.target=e.find(i=>i.k===t.j.box.k)||null;for(let i of e){let n=Kie(i.code),a=new at(s,new Qt({map:n,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));a.position.set(i.u+i.du*(Ug/2+.03),2.02,i.v+i.dv*(Ug/2+.03)),a.rotation.y=Math.atan2(i.du,i.dv),t.port.group.add(a),this.plates.push(a)}}player(){let t=this.G,e=this.me,s=this.run,i=this._P||={};return[i.u,i.v]=this.toUV(e.x,e.z),i.x=e.x,i.z=e.z,i.crouch=!!t.parkour?.crouch&&!e.vehicle,i.car=!!e.vehicle,i.h=e.y-s.gy+(i.crouch?.9:1.5),i.speed=t.brothers.speedNow||0,i.moving=i.speed>1.2,i.alive=(e.hp??100)>0&&!t.wanted?.hold,i}canSee(t,e){let s=this.run;if(!e.alive)return false;let i=e.u-t.u,n=e.v-t.v,a=Math.hypot(i,n);if(t.sd=a,!s.alarm&&t.state!=="combat"&&(Math.abs(e.u)>s.site.W/2-.3||e.v>s.site.D/2-.3))return false;let l=(30-13*(this.G.U?.night?.value??0))*(e.crouch?.6:1)*(e.car?1.4:1)*(t.state==="combat"||s.alarm?1.8:1);if(a>l)return false;let c=Math.abs(jH(Math.atan2(n,i)-t.heading));return c>(t.state==="combat"?1.6:1)&&!(t.state==="combat"||s.alarm)&&(e.crouch||a>(e.moving?2.6:1.1))||c>1.6&&a>2.6?false:s.grid.sight(t.u,t.v,1.6,e.u,e.v,e.h)}heard(t,e,s){if(!this.run)return;let[n,a]=this.toUV(t,e);for(let r of this.guards)!r.dead&&Math.hypot(n-r.u,a-r.v)<s&&r.state!=="combat"&&(r.seen=[n,a],r.state="search",r.searchT=10,r.path=null,r.sus=Math.max(r.sus,.6));Math.hypot(n,a)<s&&this.raise("gunfire")}raise(t){let e=this.run;if(!e||e.alarm)return;e.alarm=this.G.time;let s=this.player();for(let i of this.guards)!i.dead&&i.state!=="combat"&&(i.state="search",i.seen=[s.u,s.v],i.searchT=14,i.path=null);for(let i of this.dogs)i.dead||(i.state="attack");this.G.hud?.banner?.(t==="body"?"They\u2019ve found a body: the alarm\u2019s up":t==="gunfire"?"Shots heard: the alarm\u2019s up":"You\u2019ve been seen: the alarm\u2019s up","pursuit",3.5),this.G.audio?.tap?.("metal",.25,.6)}alert(t,e){t.state="combat",t.sus=1.2,t.react=.35+Math.random()*.3,t.seen=[e.u,e.v],t.seenAt=this.G.time,t.path=null,this.run.alarm||this.G.hud?.toast?.(`Security: \u201C${rS(["Oi! Stop right there!","Intruder! By the containers!","We\u2019ve got one! Over here!","Hold it!"])}\u201D`,2.4),this.raise("seen")}pose(t){let[e,s]=this.toWorld(t.u,t.v);t.x=e,t.z=s;let i=this.run.site,n=Math.cos(t.heading),a=Math.sin(t.heading),r=i.ax[0]*n-i.ay[0]*a,l=i.ax[1]*n-i.ay[1]*a,c=t.body.root;c.position.set(e,this.run.gy,s),c.rotation.set(0,Math.atan2(r,l),0),t.y=this.run.gy-(t.crouch?.42:0)}goTo(t,e,s,i,n){let a=this.run;if((!t.path||(t.pathT-=n)<=0||!t.goal||Math.hypot(t.goal[0]-e,t.goal[1]-s)>1.5)&&(t.path=a.grid.path(t.u,t.v,e,s),t.pi=0,t.goal=[e,s],t.pathT=1.2,!t.path))return t.speed=0,true;let r=t.path[t.pi];if(!r)return t.speed=0,true;let l=r[0]-t.u,c=r[1]-t.v,h=Math.hypot(l,c);if(h<.25)return t.pi++,t.pi>=t.path.length?(t.speed=0,true):false;let d=Math.min(h,i*n);return t.u+=l/h*d,t.v+=c/h*d,t.speed=i,t.heading+=YH(jH(Math.atan2(c,l)-t.heading),-6*n,6*n),false}face(t,e,s,i,n=5){t.heading+=YH(jH(Math.atan2(s-t.v,e-t.u)-t.heading),-n*i,n*i)}guardStep(t,e,s){let i=this.G,n=this.run,a=i.shipment;if(t.body.mixer.update(e),t.dead)return;if(t.hitT=Math.max(0,t.hitT-e),t.firedT=Math.max(0,t.firedT-e),(t.thinkT-=e)<=0&&(t.thinkT=.12,t.sees=this.canSee(t,s),!n.alarm&&(t.bodyT=(t.bodyT||0)-.12)<=0)){t.bodyT=.6;for(let u of this.guards)if(u.dead&&Math.hypot(u.u-t.u,u.v-t.v)<15&&n.grid.sight(t.u,t.v,1.6,u.u,u.v,.3)){i.hud?.toast?.("Security: \u201CMan down! Man down!\u201D",2.5),this.raise("body");break}}if(t.sees){t.seen=[s.u,s.v],t.seenAt=i.time;let u=Math.max(4,30-13*(i.U?.night?.value??0)),f=t.state==="combat"?9:(.45+2.4*YH(1-t.sd/u,0,1))*(s.crouch?.55:1)*(s.moving?1.25:.8)*(t.sd<3&&!s.crouch?4:1);t.sus=Math.min(1.2,t.sus+f*e)}else t.sus=Math.max(0,t.sus-(t.state==="combat"?.03:.18)*e);t.sus>=1&&t.state!=="combat"&&t.sees?this.alert(t,s):t.sus>.3&&t.state==="patrol"&&(t.state="suspicious",t.waitT=1.1,i.hud?.toast?.(`Security: \u201C${rS(["Hello? Who\u2019s there?","What was that?","Someone there?","Hang on\u2026"])}\u201D`,2));let r=0;switch(t.state){case"patrol":{if(t.post!=null){t.heading=t.post+Math.sin(i.time*.35+t.id)*.9;break}if(t.waitT>0){t.waitT-=e;break}let u=t.route[t.ri%t.route.length];this.goTo(t,u[0],u[1],1.35,e)&&(t.ri++,t.waitT=1.5+Math.random()*2.5),r=t.speed;break}case"suspicious":{t.seen&&this.face(t,t.seen[0],t.seen[1],e,3),(t.waitT-=e)<=0&&t.seen&&(this.goTo(t,t.seen[0],t.seen[1],1.1,e)&&(t.seen=null),r=t.speed),t.sus<=.02&&(t.state="patrol",t.path=null,i.hud?.toast?.(`Security: \u201C${rS(["Must be the wind.","Probably a fox.","Nothing. Getting jumpy."])}\u201D`,2));break}case"search":{if(t.seen&&this.goTo(t,t.seen[0],t.seen[1],n.alarm?3.4:1.8,e)&&(t.seen=null,t.searchT=n.alarm?6:5),r=t.speed,!t.seen&&(t.heading+=e*1.4*Math.sin(i.time*.8+t.id),(t.searchT-=e)<=0))if(n.alarm){let[u,f]=n.grid.nearestFree(s.u+(Math.random()-.5)*16,s.v+(Math.random()-.5)*16);t.seen=[u,f]}else t.state="patrol",t.path=null;break}case"combat":{let u=i.time-t.seenAt;t.sees?(this.face(t,s.u,s.v,e,8),(t.react-=e)<=0&&(t.crouch=t.sd>14&&t.id%2===0,(t.fireT-=e)<=0&&(t.burst<=0&&(t.burst=2+Math.floor(Math.random()*4)),this.fire(t,s),t.burst--,t.fireT=t.burst>0?.11:.7+Math.random()*.8)),t.sd>22&&(this.goTo(t,s.u,s.v,2.4,e),r=t.speed,t.crouch=false,this.face(t,s.u,s.v,e,8))):(t.crouch=false,t.react=Math.max(t.react,.25),t.seen&&u>1.5&&(this.goTo(t,t.seen[0],t.seen[1],3.6,e)&&(t.state="search",t.seen=null,t.searchT=5),r=t.speed));break}}a.anim(t,r,t.crouch),this.pose(t);let l=t.mark;if(l){let u=t.state==="combat"?"!":t.sus>.05?"?":null;u&&l._k!==u&&(l.material.map=ayt(u),l.material.needsUpdate=true,l._k=u),l.material.opacity=u==="!"?t.sees?1:.55:u?.35+.65*Math.min(1,t.sus):0,l.material.color.setRGB(1,u==="!"?.25:1-.6*Math.min(1,t.sus),u==="!"?.2:.3)}let c=this.me,h=c.vehicle&&i.traffic.byId.get(c.vehicle),d=h?Math.max(Math.abs(h.sp||0),Math.hypot(h.ph?.vx||0,h.ph?.vz||0)):0;h&&d>3.5&&Math.hypot(h.x-t.x,h.z-t.z)<(h.def?.L||4.4)*.5+.65&&this.kill(t,true,false)}fire(t,e){let s=this.G,i=this.me,n=this.run,a=n.J,r=t.body.rifle,l;r?(r.updateWorldMatrix(true,false),l=nyt.set(0,0,.345).applyMatrix4(r.matrixWorld)):l=nyt.set(t.x,n.gy+1.4,t.z);let c=i.y+(e.crouch?.8:1.2),h=Math.hypot(e.u-t.u,e.v-t.v),d=YH(.5-h*.009,.08,.5)*a.acc*(e.moving?.7:1)*(e.crouch?.85:1)*(e.car?.75:1)*(t.crouch?1.1:1);n.grid.sight(t.u,t.v,1.5,e.u,e.v,Math.max(.4,e.h-.9))||(d*=.6);let u=Math.random()<d,f=u?0:.6+Math.random()*1.2,p=Math.random()*Math.PI*2;lS.set(i.x+Math.cos(p)*f-l.x,c+(u?0:(Math.random()-.3)*.8)-l.y,i.z+Math.sin(p)*f-l.z);let m=lS.length();if(lS.divideScalar(m),s.combat.fx.tracer(l,lS,m+(u?0:6)),s.combat.fx.flash(l,lS,.22),s.combat.sample("ak",l.x,l.y,l.z,.7,.97+Math.random()*.06),t.firedT=1.5,!u){m<40&&Math.random()<.3&&s.combat.sample("ricochet",i.x+Math.cos(p),c,i.z+Math.sin(p),.35);return}let A=a.dmg*(Math.random()<.08?2:1)*(.85+Math.random()*.3)*(e.car?.5:1);s.wanted.hurt(A,t.x,t.z,"a security guard")}dogStep(t,e,s){let i=this.G,n=this.run;if(t.dead)return;let a=n.site,r=(u,f)=>{let p=a.ax[0]*u-a.ay[0]*f,m=a.ax[1]*u-a.ay[1]*f;return Math.atan2(m,p)},l=0,c=0,h=0,d=Math.hypot(s.u-t.u,s.v-t.v);if(t.state==="heel"){let u=t.handler;if(u&&!u.dead){let f=u.u+Math.cos(u.heading)*.5-Math.sin(u.heading)*.8,p=u.v+Math.sin(u.heading)*.5+Math.cos(u.heading)*.8;c=f-t.u,h=p-t.v;let m=Math.hypot(c,h);l=m>.15?Math.min(5,m*3):0,m>.15?(c/=m,h/=m):(c=Math.cos(u.heading),h=Math.sin(u.heading)),t.u+=c*l*e,t.v+=h*l*e,(u.state==="combat"||u.state==="search")&&(t.state="attack")}else t.state="attack";if(s.alive){let f=s.crouch?4:7,p=d<16&&n.grid.sight(t.u,t.v,.6,s.u,s.v,s.h);d<f||p?t.sus+=e*(d<f?1.6:.8):t.sus=Math.max(0,t.sus-e*.3),t.sus>.8&&(t.state="attack",this.raise("seen"))}}if(t.state==="attack")if(!s.alive||d>70)t.state="heel",t.sus=0,t.path=null;else{let u=s.u,f=s.v;if(n.grid.inside(t.u,t.v)&&n.grid.inside(s.u,s.v)&&!n.grid.walkLine(t.u,t.v,s.u,s.v)){(!t.path||(t.pathT-=e)<=0)&&(t.path=n.grid.path(t.u,t.v,s.u,s.v),t.pi=0,t.pathT=.5);let m=t.path?.[t.pi];m&&(u=m[0],f=m[1],Math.hypot(u-t.u,f-t.v)<.4&&t.pi++)}else t.path=null;c=u-t.u,h=f-t.v;let p=Math.hypot(c,h)||1;c/=p,h/=p,l=d>1.3?s.car?6:7.2:0,t.u+=c*l*e,t.v+=h*l*e,d<=1.3&&(c=(s.u-t.u)/(d||1),h=(s.v-t.v)/(d||1)),d<1.5&&!s.car&&(t.biteT-=e)<=0&&(t.biteT=.9,i.wanted.hurt(n.J.dmg*.6,t.x,t.z,"a guard dog")),(t.barkT=(t.barkT||0)-e)<=0&&(t.barkT=.9+Math.random()*.8,i.wildlife?.sim?.say?.(t,"bark",1))}(l>0||c||h)&&(t.heading=r(c,h)),[t.x,t.z]=this.toWorld(t.u,t.v),t.y=i.tiles.ground(t.x,t.z,n.gy+1)??n.gy,t.phase=(t.phase+e*(l>4?l*2.4:l*4.2))%6.283,t.amp=l>.2?l>4?1:.6:0,t.mode=0,t.wag=t.state==="attack"?.1:.3+.2*Math.sin(i.time*3)}targets(){return this.run?this.guards:null}rayHit(t,e,s,i){if(!this.run)return null;let n=null,a=s,r=this.run.gy;for(let l of this.guards){if(l.dead)continue;let c=l.x-t.x,h=l.z-t.z;if(c*c+h*h>(a+1)**2)continue;let d=l.crouch?.72:1,u=i(t,e,syt.set(l.x,r+.25,l.z),iyt.set(l.x,r+1.3*d,l.z),.28),f=i(t,e,syt.set(l.x,r+1.48*d,l.z),iyt.set(l.x,r+1.66*d,l.z),.13),p=f!=null&&(u==null||f<u),m=p?f:u;m!=null&&m<a&&(a=m,n={t:m,s:l,head:p})}return n}shotByPlayer(t,e,s,i,n){if(t.dead)return;this.G.combat.fx.puff(i,Xie.set(-n.x*.6,.3,-n.z*.6),[.42,.02,.02],.85,.05,.32,.55),this.damage(t,(e.damage||30)*(s?e.headMult||2.5:1),s)}damage(t,e,s){let i=this.G,n=i.combat;if(t.hp-=e,t.hitT=.35,n.hitMarkerT=.22,n.hitMarkerCrit=s||t.hp<=0,i.audio?.tap?.("tile",s||t.hp<=0?.24:.15,s?2.6:1.9),t.hp<=0){this.kill(t,false,s);return}t.state!=="combat"&&this.alert(t,this.player()),Math.random()<.5&&i.shipment.play(t,"hit",.05,true)}blast(t,e,s){if(this.run)for(let i of this.guards){if(i.dead)continue;let n=Math.hypot(i.x-t.x,this.run.gy+1-t.y,i.z-t.z);n<e&&this.damage(i,s*(1-n/e)*1.1+25,false)}}kill(t,e,s){let i=this.G,n=this.run;if(!t.dead){t.dead=true,t.hp=0,t.state="dead",t.crouch=false,t.mark&&(t.mark.material.opacity=0),i.shipment.play(t,Math.random()<.5?"death":"death_back",.12,true),n.j.dead.push(t.id);for(let a of this.dogs)a.handler===t&&(a.handler=null);i.events?.emit?.("guardKilled",{x:t.x,z:t.z,quiet:e,head:s})}}takedownTarget(t){if(!this.run||t.car)return null;for(let e of this.guards){if(e.dead||e.state==="combat"||e.sus>.7)continue;let s=t.u-e.u,i=t.v-e.v;if(Math.hypot(s,i)<1.8&&Math.abs(jH(Math.atan2(i,s)-e.heading))>1.9)return e}return null}promptFor(t){let e=this.run,s=this.S.job;if(!e||!s||t.vehicle)return null;let i=this.player();if(e.open)return{text:`Breaking the seal\u2026 ${Math.round(e.open.t/3*100)}%`,act:"none"};let n=this.takedownTarget(i);if(n)return{text:"Take him down (quietly)",act:"trevor-takedown",g:n};if(s.stage!=="go")return null;for(let a of e.boxes||[]){let r=a.u+a.du*(Ug/2+.7),l=a.v+a.dv*(Ug/2+.7);if(Math.hypot(i.u-r,i.v-l)<1.5&&t.y-e.gy<1.2)return a===e.target?{text:`Break the seal \xB7 ${a.code}`,act:"trevor-open"}:{text:`${a.code} \xB7 not this one`,act:"none"}}return null}act(t){if(t.act==="trevor-open")return this.run&&!this.run.open&&(this.run.open={t:0}),true;if(t.act==="trevor-takedown"){let e=t.g;return!e||e.dead||(this.kill(e,true,false),this.G.audio?.tap?.("tile",.22,.7),this.G.haptics?.rumble?.(.6,.4,200),this.G.hud?.toast?.("Down, quietly",1.6)),true}return false}openStep(t,e){let s=this.G,i=this.run,n=i.open;if(!n)return;let a=i.target,r=a.u+a.du*(Ug/2+.7),l=a.v+a.dv*(Ug/2+.7);if(Math.hypot(e.u-r,e.v-l)>2.2||e.car||!e.alive){i.open=null,s.hud?.toast?.("Stopped",1.2);return}if(n.t+=t,(n.tickT=(n.tickT||0)-t)<=0){n.tickT=.6,s.audio?.tap?.("metal",.18,1.2+Math.random()*.3);for(let c of this.guards)!c.dead&&c.state!=="combat"&&Math.hypot(c.u-e.u,c.v-e.v)<11&&(c.sus=Math.max(c.sus,.45),c.seen=[e.u,e.v],c.state==="patrol"&&(c.state="suspicious",c.waitT=.6))}if(n.t>=3){i.open=null;let c=i.j;c.stage="deliver",s.hud?.banner?.(`Got the ${c.what}. Get it to ${c.drop.name}`,"mission",5),s.hud?.nav?.set?.({x:c.drop.x,z:c.drop.z,name:c.drop.name}),s.audio?.play?.("Car_Trunk_Open",this.me.x,this.me.y+1,this.me.z,.4),s.save?.now?.()}}deliver(){let t=this.G,e=this.S,s=e.job,i=this.me;i.cash=Math.round((He(i)+s.pay)*100)/100,e.done++,e.paid+=s.pay,e.job=null,e.next=t.world.time+Tst*(.7+Math.random()*.6),t.hud?.banner?.(`Trevor\u2019s gear delivered: ${s.what} \xB7 ${Sst(s.pay)}`,"mission",5),t.audio?.play?.("cash",i.x,i.y,i.z),t.hud?.nav?.set?.(null),e.done===py&&t.hud?.toast?.("Trevor: \u201CGood work. You want more, you ring me.\u201D \xB7 Contacts",4.5),this.markerOff(),this.run&&!this.inYard()&&this.packAway(),t.save?.now?.()}fail(t){let e=this.G,s=this.S;s.job&&(s.job=null,s.next=e.world.time+Tst,e.hud?.toast?.(`Trevor: \u201C${t==="dead"?"You got yourself done, and my gear with you. Forget it.":t==="nicked"?"You got nicked? Forget my gear then.":"Too slow. Somebody else has had it."}\u201D`,4),this.markerOff())}showMarker(t,e){let s=this.beam;if(!s){let i=new Xt(1.6,1.6,26,24,1,true).translate(0,13,0),n=new Qt({color:9425151,transparent:true,opacity:.14,depthWrite:false,blending:ts,side:Ot,fog:false});s=this.beam=new at(i,n),s.frustumCulled=false,this.G.scene.add(s)}s.position.set(t,(this.G.tiles.ground(t,e)??0)+.06,e)}markerOff(){let t=this.beam;t&&(t.removeFromParent(),t.geometry.dispose(),t.material.dispose(),this.beam=null)}blips(){let t=this.S.job;if(!t)return[];if(t.stage==="deliver")return[{id:"trevor-drop",cat:"theft",icon:"buyer",x:t.drop.x,z:t.drop.z,name:t.drop.name,sub:`Trevor\u2019s ${t.what}`,big:true}];let e=this.siteOf(t);return[{id:"trevor-box",cat:"theft",icon:"port",x:e.cx,z:e.cz,name:`Trevor\u2019s container \xB7 ${e.name}`,sub:`${t.box.code} \xB7 ${t.box.colour} \xB7 ${t.what}`,big:true}]}update(t){let e=this.G,s=this.me;if(!s||!e.calls)return;let i=this.S,n=i.job;if(n?this.jobStep(t,n):this.run&&(!this.inYardLoose()||e.shipment?.active?this.packAway():this.runStep(t)),!((this._t-=t)>0)&&(this._t=1,!(e.calls.S.inbox?.trevor||i.jobs>=py||n||e.calls.busy()||i.offer)&&e.calls.free(s))){if(i.calls===0){if(this.freeT+=1,this.freeT<Qie)return}else if(e.world.time<i.next)return;this.ringWithJob()}}runStep(t){let e=this.G,s=this.run,i=this.player(),n=s.site;for(let a of this.guards)this.guardStep(a,t,i);for(let a of this.dogs)this.dogStep(a,t,i);this.S.job&&this.openStep(t,i),s.alarm&&!s.rung&&e.time-s.alarm>9&&this.guards.some(a=>!a.dead)&&(s.rung=true,e.wanted?.reportIn?.(n.cx,n.cz,2,`an armed break-in at ${n.name}`,10))}inYardLoose(){if(!this.run)return false;let[t,e]=this.toUV(this.me.x,this.me.z);return Math.hypot(t,e)<eyt}jobStep(t,e){let s=this.G,i=this.me,n=this.siteOf(e);if(s.world.time>e.until){this.fail("late");return}let a=s.wanted?.hold?.kind;if((a==="wasted"||(i.hp??100)<=0)&&!s.shipment?.active){this.fail("dead");return}if(a==="busted"){this.fail("nicked");return}let r=Math.hypot(i.x-n.cx,i.z-n.cz);if(s.shipment?.active){this.run&&this.packAway();return}if(!this.run&&r<qie?this.turnOut(e):this.run&&r>eyt&&this.packAway(),this.run&&this.runStep(t),e.stage==="deliver"){this.showMarker(e.drop.x,e.drop.z);let l=i.vehicle&&s.traffic.byId.get(i.vehicle),c=l?l.x:i.x,h=l?l.z:i.z;Math.hypot(e.drop.x-c,e.drop.z-h)<7?s.wanted?.level>0?this._hot||(this._hot=true,s.hud?.toast?.("Trevor: \u201CNot with the police on you. Lose them.\u201D",3)):(!l||Math.abs(l.sp||0)<2)&&this.deliver():this._hot=false}}};function Zie(o14){let t=kst[Math.floor(cS(o14*17+1)*kst.length)%kst.length],e=String(1e5+Math.floor(cS(o14*29+5)*899999)),s=Math.floor(cS(o14*41+9)*10)%10;return`${t} ${e} ${s}`}function Kie(o14){let t=document.createElement("canvas");t.width=512,t.height=156;let e=t.getContext("2d");e.fillStyle="rgba(20,20,22,.18)",e.fillRect(0,0,512,156),e.fillStyle="#f4f2ea",e.font="bold 74px GCSans,system-ui,sans-serif",e.textAlign="center",e.textBaseline="middle";let[s,i,n]=o14.split(" ");e.lineWidth=7,e.strokeStyle="rgba(30,28,26,.55)",e.lineJoin="round",e.strokeText(`${s} ${i}`,236,64,440),e.fillText(`${s} ${i}`,236,64,440),e.strokeStyle="#f4f2ea",e.lineWidth=5,e.strokeRect(446,30,50,68),e.fillText(n,471,66),e.font="bold 34px GCSans,system-ui,sans-serif",e.fillText("22G1",120,128);let a=new Ae(t);return a.colorSpace=ie,a.anisotropy=4,a}var _st={};function ayt(o14){if(_st[o14])return _st[o14];let t=document.createElement("canvas");t.width=t.height=64;let e=t.getContext("2d");return e.fillStyle="#fff",e.font="bold 56px GCSans,system-ui,sans-serif",e.textAlign="center",e.textBaseline="middle",e.lineWidth=6,e.strokeStyle="rgba(0,0,0,.6)",e.strokeText(o14,32,35),e.fillText(o14,32,35),_st[o14]=new Ae(t)}