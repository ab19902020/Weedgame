return Math.sqrt(-2*Math.log(o14))*Math.cos(2*Math.PI*t)},aL=class{
  constructor(t){this.G=t,this.el=null,this.game=null,this.raf=0}
  get open(){return!!this.el}
  frame(t){
    this.close();
    let e=this.el=document.createElement("div");
    e.id="gamePanel",
    e.innerHTML=`<div class="gp-top"><b>${t}</b><span class="gp-msg"></span><span class="gp-cash"></span><button class="gp-x">Leave</button></div><canvas></canvas><div class="gp-btns"></div>`,
    document.body.appendChild(e),
    e.querySelector(".gp-x").onclick=()=>this.close(),
    this.cv=e.querySelector("canvas"),this.ctx=this.cv.getContext("2d"),
    this.btns=e.querySelector(".gp-btns"),this.msgEl=e.querySelector(".gp-msg"),this.cashEl=e.querySelector(".gp-cash");
    let s={},i=n=>{
      if(!this.el||(this.raf=requestAnimationFrame(i),document.hidden||!BF(s,n,Math.min(this.G._fps||60,this.game?this.game.mode==="idle"?30:60:15))))return;
      this.size(),this.game?.frame(n/1e3);
      let a=`${this.me.short}: ${dh(He(this.me))}`;
      this.cashEl.textContent!==a&&(this.cashEl.textContent=a)
    };
    this.raf=requestAnimationFrame(i)
  }
  size(){
    let t=this.cv,e=t.getBoundingClientRect(),s=Math.min(2,devicePixelRatio||1),i=Math.round(e.width*s),n=Math.round(e.height*s);
    (t.width!==i||t.height!==n)&&(t.width=i,t.height=n),this.W=e.width,this.H=e.height,this.ctx.setTransform(s,0,0,s,0,0)
  }
  msg(t){this.msgEl.textContent!==t&&(this.msgEl.textContent=t)}
  buttons(t){
    this.btns.innerHTML="";
    for(let[e,s,i]of t){
      let n=document.createElement("button");
      n.textContent=e,i&&(n.className=i),n.onclick=s,this.btns.appendChild(n)
    }
  }
  close(){cancelAnimationFrame(this.raf),this.el?.remove(),this.el=null,this.game?.stop?.(),this.game=null}
  get me(){return this.G.brothers.me}
  tone(type,f1,f2,dur,vol=.08,delay=0){
    let a=this.G.audio,ctx=a?.ctx;
    if(!ctx||!a.sfxBus||ctx.state!=="running")return;
    let t0=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(f1,t0);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t0+dur);
    g.gain.setValueAtTime(1e-4,t0);g.gain.linearRampToValueAtTime(vol,t0+.012);g.gain.exponentialRampToValueAtTime(1e-4,t0+dur);
    o.connect(g).connect(a.sfxBus);o.start(t0);o.stop(t0+dur+.02)
  }
  start(t,e,oppName=null){
    this.site=e;
    let s=oppName||Vgt[Math.floor(Math.random()*Vgt.length)];
    if(t==="fruit"){this.frame(`Fruit machine \xB7 ${e.name}`),this.game=new utt(this);return}
    this.frame(`${t==="darts"?"Darts":"Pool"} with ${s} \xB7 ${e.name}`);
    let i=c=>{
      if(c&&!Ga(this.me,c)){this.G.hud?.toast?.("Not enough cash for that");return}
      this.game=t==="darts"?new ctt(this,s,c,this.dartsMode||"301"):new dtt(this,s,c,this.poolMode||"8ball")
    };
    let n=ptt(s),
        da=()=>this.dartsMode||(this.dartsMode="301"),
        pa=()=>this.poolMode||(this.poolMode="8ball"),
        r=()=>t==="darts"
          ?({301:"301 · double out",501:"501 · double out",high:"High Score · 3 rounds",blitz:"Bull Blitz · 9 darts closest to bull",clock:"Around the Clock · 1 to 20 + Bull"}[da()]||da())
          :(pa()==="speed"?"Speed Clearance · solo race against the clock":"UK 8-Ball · 2 shots on foul & baulk ball-in-hand");
    this.game={
      frame:()=>{
        let c=this.ctx,w=this.W,h=this.H;
        let gr=c.createRadialGradient(w/2,h*.38,20,w/2,h/2,Math.max(w,h)*.7);
        gr.addColorStop(0,"#203a31");gr.addColorStop(1,"#0d1915");
        c.fillStyle=gr;c.fillRect(0,0,w,h);
        c.strokeStyle="rgba(255,215,120,.28)";c.lineWidth=1.5;
        c.beginPath();c.roundRect(w/2-Math.min(260,w*.44),h/2-82,Math.min(520,w*.88),164,14);c.stroke();
        c.fillStyle="#ffd873";c.font="800 12px GCSans,system-ui";c.textAlign="center";
        c.fillText(`${e.name.toUpperCase()}  \xB7  PUB ${t.toUpperCase()}`,w/2,h/2-52);
        c.fillStyle="#fcf5db";c.font="800 20px GCSans,system-ui";
        c.fillText(t==="pool"&&pa()==="speed"?`Speed Clearance Challenge`:`${s} fancies a game of ${t}`,w/2,h/2-20);
        c.font="700 14px GCSans,system-ui";c.fillStyle="#9ee8c4";
        c.fillText(r(),w/2,h/2+10);
        c.font="13px GCSans,system-ui";c.fillStyle="#cfe3d4";
        c.fillText(t==="pool"&&pa()==="speed"?"Pot all 15 balls before time runs out · beat 75s for a cash bonus!":`${s} is ${n.word} at it. Winner takes both stakes.`,w/2,h/2+38);
        c.fillStyle="#97b8a8";c.fillText("Tap a stake below to step up to the "+(t==="darts"?"oche.":"table."),w/2,h/2+60)
      }
    };
    this.msg("");
    let l=()=>{
      let modeBtn=t==="darts"
        ?[({301:"Mode: 301",501:"Mode: 501",high:"Mode: High Score",blitz:"Mode: Bull Blitz",clock:"Mode: Clock"}[da()]),()=>{
          this.dartsMode={301:"501",501:"high",high:"blitz",blitz:"clock",clock:"301"}[da()];l()
        },"on"]
        :[pa()==="speed"?"Mode: Speed Clear":"Mode: UK 8-Ball",()=>{
          this.poolMode=pa()==="8ball"?"speed":"8ball";l()
        },"on"];
      let stakes=t==="pool"&&pa()==="speed"
        ?[["Start Speed Run",()=>i(0),"big"]]
        :[["Just for fun",()=>i(0)],["\xA35",()=>i(5)],["\xA320",()=>i(20)],["\xA350",()=>i(50)]];
      let oppBtn=["New rival",()=>this.start(t,e)];
      this.buttons([...stakes,modeBtn,oppBtn])
    };
    l()
  }
  settle(t,e,s){
    if(t)badge28("round");
    e&&t&&(this.me.cash=He(this.me)+e*2),
    this.G.hud?.toast?.(t?`You beat ${s}${e?` and win ${dh(e*2)}`:""}!`:`${s} wins${e?`: ${dh(e)} gone`:""}.`,4)
  }
},ftt=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
function Qgt(o14,t){
  let e=Math.hypot(o14,t);
  if(e<=6.35)return{s:50,label:"Bull",ring:"bull"};
  if(e<=15.9)return{s:25,label:"25",ring:"obull"};
  if(e>170)return{s:0,label:"Miss",ring:"miss"};
  let s=(90-Math.atan2(t,o14)*180/Math.PI+9+720)%360,i=ftt[Math.floor(s/18)%20],n=e>=99&&e<=107?3:e>=162?2:1;
  return{s:i*n,label:(n===3?"T":n===2?"D":"")+i,num:i,mult:n}
}
function oZt(o14){
  if(o14==="Bull")return[0,0];
  if(o14==="25")return[0,11];
  let t=o14[0],e=+(t==="T"||t==="D"||t==="S"?o14.slice(1):o14),s=ftt.indexOf(e),i=s*18*Math.PI/180,n=t==="T"?103:t==="D"?166:135;
  return[Math.sin(i)*n,Math.cos(i)*n]
}
var rZt=[20,16,8,18,12,10,4,14,6,2,19,17,15,13,11,9,7,5,3,1],r7=null;
function ntt(o14){
  if(!r7){
    r7=new Map;let e=[];
    for(let n=1;n<=20;n++)e.push(["T"+n,3*n,n>=17?(20-n)*2:30+(20-n)],["S"+n,n,8+(20-n)],["D"+n,2*n,60]);
    e.push(["25",25,45],["Bull",50,50]);
    let s=[...rZt.map((n,a)=>["D"+n,2*n,a*3]),["Bull",50,40]],i=(n,a,r)=>{let l=r7.get(n);(!l||r<l.cost)&&r7.set(n,{darts:a,cost:r})};
    for(let[n,a,r]of s){i(a,[n],1e3+r);for(let[l,c,h]of e){i(c+a,[l,n],2e3+h+r);for(let[d,u,f]of e)i(c+u+a,[l,d,n],3e3+h+f+r)}}
  }
  let t=r7.get(o14);
  return o14>=2&&o14<=170&&t?t.darts:null
}
function ptt(o14){
  let t=0;for(let s of o14)t=t*31+s.charCodeAt(0)>>>0;
  let e=13+t%13;
  return{sd:e,word:e<17?"handy":e<21?"decent":"hopeless"}
}
var ctt=class{
  constructor(t,e,s,i="301"){
    this.h=t,this.name=e,this.stake=s,this.mode=i,this.skill=ptt(e),
    this.turnStart=i==="501"?501:301,this.rem=[this.turnStart,this.turnStart],
    this.countdown=i==="301"||i==="501",this.clock=i==="clock",
    this.clockTarget=[1,1],this.last=["",""],this.scores=[0,0],
    this.dartsThrown=[0,0],this.totalScored=[0,0],
    this.turn=0,this.round=1,this.thrown=[],this.aim=null,this.t0=0,this.cpuT=0,this.over=false,
    this.chalkSeed=Array.from({length:55},(_,k)=>[((k*73)%100)/100,((k*41+17)%100)/100,10+(k*19)%18]);
    let n=t.cv,a=r=>{let l=n.getBoundingClientRect();return this.toMM(r.clientX-l.left,r.clientY-l.top)};
    n.onpointerdown=r=>{
      this.turn!==0||this.over||this.thrown.length>=3||this.busy||this.aim||this.thrown.some(l=>!l.landed)||(n.setPointerCapture(r.pointerId),this.aim=a(r),this.wob=null,this.aimStart=performance.now()/1e3,this.focus=0)
    };
    n.onpointermove=r=>{this.aim&&(this.aim=a(r))};
    n.onpointercancel=()=>{this.aim=this.wob=null};
    n.onpointerup=()=>{
      if(!this.aim)return;
      let r=this.wob||this.aim;
      let spread=Math.max(1.8,5.8-this.focus*3.9+(t.me.drunk||0)*1.6);
      this.throwAt(r[0],r[1],spread);
      this.aim=null
    };
    t.buttons([]);
    t.msg(this.countdown?i+" \xB7 Double out. Hold to steady until the ring turns green, release to throw."
      :this.clock?"Around the Clock \xB7 Hit 1 through 20 in order, then Bull to win!"
      :i==="blitz"?"Bull Blitz \xB7 50 inner bull, 25 outer, 10 inner, 5 outer. Nine darts."
      :"High Score \xB7 Nine darts (3 rounds). Hold to steady, release to throw.")
  }
  get geom(){
    let t=Math.min(this.h.W*.62,this.h.H)/2-10;
    return{cx:Math.min(this.h.W*.36,this.h.W-t-196)+4,cy:this.h.H/2,k:t/225}
  }
  toMM(t,e){let s=this.geom;return[(t-s.cx)/s.k,-(e-s.cy)/s.k]}
  scoreAt(x,y){
    if(this.mode==="blitz"){
      const dist=Math.hypot(x,y);
      const s=dist<=6.35?50:dist<=15.9?25:dist<=107?10:dist<=170?5:0;
      return{s,label:s===50?"BULL 50":s===25?"OUTER 25":s?String(s):"Miss"}
    }
    return Qgt(x,y)
  }
  throwAt(t,e,s){
    let i=t+ltt()*s,n=e+ltt()*s,a=this.scoreAt(i,n),r={
      x:i,y:n,...a,who:this.turn,t0:performance.now()/1e3,lean:(Math.random()-.5)*.5,landed:false
    };
    this.thrown.push(r);
    setTimeout(()=>{
      if(this.h.game!==this)return;
      this.dartsThrown[r.who]++;
      if(!r.who&&a.s===50)badge28("bull");
      r.landed=true;r.tl=performance.now()/1e3;this.shake=.09;
      let l=this.h.me;
      this.h.G.audio?.shot?.("wood",l.x,l.z,a.s?.38:.2,l.y+1.6);
      if(a.s>=50||a.mult===3)this.h.tone("triangle",660,990,.16,.07);
      if(this.clock){
        if(this.done)return;
        const need=this.clockTarget[r.who];
        const hit=(need===21&&(a.ring==="bull"||a.ring==="obull"))||(need<=20&&a.num===need);
        if(hit){
          this.clockTarget[r.who]++;
          this.h.tone("sine",520+need*20,780+need*20,.14,.08);
          if(this.clockTarget[r.who]>21){
            this.done=true;this.winner=r.who;
            this.pop={text:"CLOCK CLEARED!",x:0,y:0,t:r.tl,big:true,centre:true};
            this.busy||(this.busy=true,setTimeout(()=>this.next(),1500));return
          }
          this.pop={text:`HIT ${need===21?"BULL":need}!`,x:i,y:n,t:r.tl,big:true}
        }else{
          this.pop={text:a.s?a.label:"Miss",x:i,y:n,t:r.tl,big:false}
        }
        return
      }
      if(this.countdown){
        if(this.done)return;
        let h=this.rem[r.who]-a.s,d=a.label[0]==="D"||a.label==="Bull";
        if(h<0||h===1||h===0&&!d){
          this.rem[r.who]=this.turnStart,this.done=true,
          this.h.tone("sawtooth",220,110,.28,.08),
          this.pop={text:"BUST!",x:0,y:0,t:r.tl,big:true,centre:true};
          this.busy||(this.busy=true,setTimeout(()=>this.next(),1400));return
        }
        this.totalScored[r.who]+=a.s;
        if(this.rem[r.who]=h,h===0){
          this.done=true,this.winner=r.who;
          this.h.tone("triangle",523,1046,.32,.11);this.h.tone("triangle",659,1318,.35,.09,.12);
          this.pop={text:`GAME SHOT \xB7 ${a.label}`,x:0,y:0,t:r.tl,big:true,centre:true};
          this.busy||(this.busy=true,setTimeout(()=>this.next(),1600));return
        }
      }else{
        this.scores[r.who]+=a.s;this.totalScored[r.who]+=a.s
      }
      this.pop={text:a.s?`${a.label}${a.label!==String(a.s)&&a.s!==25&&a.s!==50?" \xB7 "+a.s:""}`:"Miss",x:i,y:n,t:r.tl,big:a.s>=50};
      let landed=this.thrown.filter(h=>h.who===r.who&&h.landed);
      let c=landed.reduce((h,d)=>h+d.s,0);
      if(landed.length>=3){
        if(c===180){this.h.tone("triangle",587,1174,.45,.12);this.pop={text:"ONE HUNDRED AND EIGHTY!",x:0,y:0,t:r.tl,big:true,centre:true}}
        else if(c>=140){this.h.tone("triangle",523,784,.25,.09);this.pop={text:`TON ${c}!`,x:0,y:0,t:r.tl,big:true,centre:true}}
        else if(c>=100){this.pop={text:`TON (${c})!`,x:0,y:0,t:r.tl,big:true,centre:true}}
      }
    },220);
    this.thrown.length>=3&&(this.busy=true,setTimeout(()=>this.next(),1550))
  }
  next(){
    if(this.h.game!==this)return;
    this.busy=false;
    let t=this.thrown.filter(e=>e.landed).reduce((e,s)=>e+s.s,0);
    if(this.countdown)this.last[this.turn]=this.rem[this.turn]===this.turnStart&&t?"bust":String(t);
    this.thrown=[];this.done=false;
    if((this.countdown||this.clock)&&this.winner!=null){
      this.over=true;
      let e=this.winner===0;
      this.h.settle(e,this.stake,this.name);
      this.h.buttons([["Rematch",()=>this.h.start("darts",this.h.site,this.name),"big"],["Change rival",()=>this.h.start("darts",this.h.site)],["Done",()=>this.h.close()]]);
      this.h.msg(e?"Game shot, and the match!":`${this.name} takes the leg.`);return
    }
    if(this.turn===1)this.round++;
    this.turn=1-this.turn;
    this.turnStart=this.rem[this.turn];
    if(this.clock){
      const nt=this.clockTarget[this.turn];
      this.h.msg(this.turn===0?`Your darts \xB7 aim for ${nt===21?"Bull":nt}`:`${this.name} needs ${nt===21?"Bull":nt}\u2026`);
      if(this.turn===1)this.cpuT=performance.now()/1e3+.95;return
    }
    if(this.countdown){
      let e=ntt(this.rem[this.turn]);
      this.h.msg(this.turn===0?`Your darts: ${this.rem[0]} left${e?" \xB7 Checkout: "+e.join(" "):""}.`:`${this.name} needs ${this.rem[1]}\u2026`);
      if(this.turn===1)this.cpuT=performance.now()/1e3+.95;return
    }
    if(this.round>3){
      this.over=true;
      let e=this.scores[0]>this.scores[1];
      this.h.settle(e,this.stake,this.name);
      this.h.buttons([["Rematch",()=>this.h.start("darts",this.h.site,this.name),"big"],["Change rival",()=>this.h.start("darts",this.h.site)],["Done",()=>this.h.close()]]);
      this.h.msg(this.scores[0]===this.scores[1]?"A draw! Stakes returned.":e?"You win!":`${this.name} wins.`);
      this.scores[0]===this.scores[1]&&this.stake&&(this.h.me.cash=He(this.h.me)+this.stake);return
    }
    this.h.msg(this.turn===0?`Round ${this.round}: your darts.`:`${this.name} steps up\u2026`);
    if(this.turn===1)this.cpuT=performance.now()/1e3+.95
  }
  cpuTarget(){
    if(this.clock){let nt=this.clockTarget[1];return nt>20?"Bull":"S"+nt}
    if(this.mode==="blitz")return"Bull";
    if(!this.countdown)return Math.random()<.1?"Bull":"T20";
    let t=this.rem[1],e=3-this.thrown.length,s=ntt(t);
    if(s&&s.length<=e)return s[0];
    if(t<=60){for(let i of[32,40,16,8,24,36]){let n=t-i;if(n>=1&&n<=20)return"S"+n}return t>40?"S"+Math.min(20,t-40):"S1"}
    return s&&t<=100?s[0]:this.thrown.filter(i=>i.label==="T20"||i.label==="20").length>=2&&Math.random()<.4?"T19":"T20"
  }
  boardCanvas(t){
    let e=228*t.k,s=Math.round(e);
    if(this._bc&&this._bk===s)return this._bc;
    let i=Math.min(2,devicePixelRatio||1),n=Math.ceil(e*2+8),a=document.createElement("canvas");
    a.width=n*i,a.height=n*i;
    let r=a.getContext("2d");r.scale(i,i);
    let l=n/2,c=n/2,h=t.k,d=(f,p,m,A)=>{
      let g=(90-(m*18-9))*Math.PI/180,x=(90-(m*18+9))*Math.PI/180;
      r.beginPath(),r.arc(l,c,p*h,-g,-x),r.arc(l,c,f*h,-x,-g,true),r.closePath(),r.fillStyle=A,r.fill()
    },u=r.createRadialGradient(l-e*.2,c-e*.25,e*.2,l,c,e);
    u.addColorStop(0,"#2a2a2a"),u.addColorStop(1,"#0b0b0b"),r.fillStyle=u,r.beginPath(),r.arc(l,c,226*h,0,7),r.fill();
    for(let f=0;f<20;f++){let p=f%2===0;d(15.9,99,f,p?"#1d1b19":"#eadcb8"),d(99,107,f,p?"#b8261c":"#1f7a40"),d(107,162,f,p?"#1d1b19":"#eadcb8"),d(162,170,f,p?"#b8261c":"#1f7a40")}
    r.fillStyle="#1f7a40",r.beginPath(),r.arc(l,c,15.9*h,0,7),r.fill(),r.fillStyle="#b8261c",r.beginPath(),r.arc(l,c,6.35*h,0,7),r.fill(),r.save(),r.beginPath(),r.arc(l,c,170*h,0,7),r.clip();
    for(let f=0;f<5200;f++){let p=Math.random()*6.283,m=Math.sqrt(Math.random())*170*h;r.fillStyle=Math.random()<.5?"rgba(255,255,255,0.09)":"rgba(0,0,0,0.12)",r.fillRect(l+Math.cos(p)*m,c+Math.sin(p)*m,1.2,1.2)}
    u=r.createRadialGradient(l-e*.25,c-e*.3,0,l,c,170*h),u.addColorStop(0,"rgba(255,250,235,0.12)"),u.addColorStop(1,"rgba(0,0,0,0.18)"),r.fillStyle=u,r.fillRect(0,0,n,n),r.restore(),r.strokeStyle="#d8dadc",r.lineWidth=Math.max(.8,1.1*h*2);
    for(let f of[6.35,15.9,99,107,162,170])r.beginPath(),r.arc(l,c,f*h,0,7),r.stroke();
    for(let f=0;f<20;f++){let p=(90-(f*18+9))*Math.PI/180;r.beginPath(),r.moveTo(l+Math.cos(p)*15.9*h,c-Math.sin(p)*15.9*h),r.lineTo(l+Math.cos(p)*170*h,c-Math.sin(p)*170*h),r.stroke()}
    return r.fillStyle="#e9ecef",r.font=`800 ${Math.max(10,24*h)}px GCSans,system-ui`,r.textAlign="center",r.textBaseline="middle",ftt.forEach((f,p)=>{
      let m=(90-p*18)*Math.PI/180,A=l+Math.cos(m)*196*h,g=c-Math.sin(m)*196*h;r.save(),r.translate(A,g),r.rotate(-m+Math.PI/2),r.fillText(f,0,0),r.restore()
    }),this._bc=a,this._bk=s,this._bs=n,a
  }
  drawTargetHighlight(e,n,code,l){
    if(!code)return;
    const pulse=.28+.2*Math.sin(l*5.5);
    e.save();e.fillStyle=`rgba(255,222,95,${pulse})`;e.strokeStyle=`rgba(255,235,130,${pulse+.35})`;e.lineWidth=2.5;
    if(code==="Bull"||code==="25"){
      const rad=(code==="Bull"?7.5:16.5)*n.k;
      e.beginPath();e.arc(n.cx,n.cy,rad,0,7);e.fill();e.stroke();e.restore();return
    }
    const kind=code[0],num=+(kind==="T"||kind==="D"||kind==="S"?code.slice(1):code),idx=ftt.indexOf(num);
    if(idx<0){e.restore();return}
    const a1=(90-(idx*18-9))*Math.PI/180,a2=(90-(idx*18+9))*Math.PI/180;
    const [r0,r1]=kind==="T"?[99,107]:kind==="D"?[162,170]:[15.9,170];
    e.beginPath();e.arc(n.cx,n.cy,r1*n.k,-a1,-a2);e.arc(n.cx,n.cy,r0*n.k,-a2,-a1,true);e.closePath();e.fill();e.stroke();e.restore()
  }
  drawDart(t,e,s,i,n,a,r=0){
    let l=30*i,c=-2+a+r,h=Math.cos(c),d=Math.sin(c),u=-d,f=h,p=(b,y)=>[e+h*b+u*y,s+d*b+f*y];
    t.fillStyle="rgba(0,0,0,0.35)",t.beginPath();
    let m=[e+3*i,s+2*i];
    t.moveTo(...m),t.lineTo(m[0]+h*l*.55+10*i,m[1]+d*l*.2+14*i),t.lineTo(m[0]+h*l*.55+14*i,m[1]+d*l*.2+10*i),t.closePath(),t.fill(),t.lineCap="round",t.strokeStyle="#c9ccd0",t.lineWidth=1.6*i,t.beginPath(),t.moveTo(e,s),t.lineTo(...p(l*.12,0)),t.stroke();
    let A=t.createLinearGradient(...p(0,-3*i),...p(0,3*i));
    A.addColorStop(0,"#5d6266"),A.addColorStop(.45,"#e6e8ea"),A.addColorStop(1,"#3a3e42"),t.strokeStyle=A,t.lineWidth=5.5*i,t.beginPath(),t.moveTo(...p(l*.12,0)),t.lineTo(...p(l*.46,0)),t.stroke(),t.strokeStyle="rgba(0,0,0,0.45)",t.lineWidth=.8*i;
    for(let b=.17;b<.44;b+=.045)t.beginPath(),t.moveTo(...p(l*b,-2.6*i)),t.lineTo(...p(l*b,2.6*i)),t.stroke();
    t.strokeStyle="#1c1c1c",t.lineWidth=3*i,t.beginPath(),t.moveTo(...p(l*.46,0)),t.lineTo(...p(l*.76,0)),t.stroke();
    let g=.68,x=1;
    for(let[b,y]of[[9,1],[-6,.75],[4,.55]])t.fillStyle=y===1?n:y>.6?n+"cc":n+"99",t.beginPath(),t.moveTo(...p(l*g,0)),t.lineTo(...p(l*(g+.08),b*i)),t.lineTo(...p(l*x,b*i*1.05)),t.lineTo(...p(l*x,0)),t.closePath(),t.fill(),t.strokeStyle="rgba(0,0,0,0.4)",t.lineWidth=.7*i,t.stroke();
    t.lineCap="butt"
  }
  frame(t){
    let e=this.h.ctx,{W:s,H:i}=this.h,n=this.geom;
    if(this.turn===1&&!this.over&&!this.busy&&!this.done&&t>this.cpuT&&this.thrown.length<3){
      this.cpuT=t+1.0;let[w,M]=oZt(this.cpuTarget());this.throwAt(w,M,this.skill.sd)
    }
    let a=t-(this.aimStart||t);
    // Smooth steady curve: builds cleanly to sweet spot (.55s-1.35s) then gently tires if held too long
    this.focus=Math.max(0,Math.min(1,a/.55,(2.5-a)/1.05));
    let r=12-9*this.focus+(this.h.me.drunk||0)*4;
    this.wob=this.aim?[this.aim[0]+Math.sin(t*1.9)*r,this.aim[1]+Math.sin(t*3.1+1)*r*.8]:null;
    let l=performance.now()/1e3,c=e.createLinearGradient(0,0,s,0);
    c.addColorStop(0,"#24170f"),c.addColorStop(.5,"#3a2617"),c.addColorStop(1,"#22160e"),e.fillStyle=c,e.fillRect(0,0,s,i),e.strokeStyle="rgba(0,0,0,0.25)",e.lineWidth=2;
    for(let w=0;w<s;w+=46)e.beginPath(),e.moveTo(w,0),e.lineTo(w,i),e.stroke();
    let h=Math.max(0,t-(this.lastDraw??t));this.lastDraw=t;
    let d=this.shake>0?(this.shake-=h,Math.sin(l*90)*2.2):0,u=228*n.k,f=u*1.18;
    e.fillStyle="#4a2d18",e.fillRect(n.cx-f,n.cy-f,f*2,f*2),e.fillStyle="#2b1a0e",e.fillRect(n.cx-f+8,n.cy-f+8,f*2-16,f*2-16);
    for(let w of[-1,1])e.fillStyle="#5a3820",e.fillRect(n.cx+w*f-(w<0?f*.55:0),n.cy-f,f*.55,f*2),e.strokeStyle="#2b1a0e",e.lineWidth=3,e.strokeRect(n.cx+w*f-(w<0?f*.55:0)+8,n.cy-f+8,f*.55-16,f*2-16);
    c=e.createRadialGradient(n.cx,n.cy-u*.4,u*.2,n.cx,n.cy,f*1.4),c.addColorStop(0,"rgba(255,240,200,0.18)"),c.addColorStop(1,"rgba(0,0,0,0)"),e.fillStyle=c,e.fillRect(0,0,s,i);
    let p=this.boardCanvas(n);
    e.drawImage(p,n.cx-this._bs/2+d,n.cy-this._bs/2,this._bs,this._bs);
    // Highlight recommended checkout bed or Around-the-Clock target bed right on the dartboard!
    if(this.turn===0&&!this.over&&!this.done){
      let hint=this.clock?(this.clockTarget[0]>20?"Bull":"S"+this.clockTarget[0]):this.countdown?(ntt(this.rem[0])?.[0]||null):this.mode==="blitz"?"Bull":null;
      hint&&this.drawTargetHighlight(e,n,hint,l)
    }
    let m=w=>w?"#3a8ee8":"#e8b820";
    for(let w of this.thrown){
      let M=n.cx+w.x*n.k+d,v=n.cy-w.y*n.k;
      if(w.landed){let E=l-w.tl,T=Math.sin(E*38)*.22*Math.exp(-E*7);this.drawDart(e,M,v,Math.max(.7,n.k*3),m(w.who),w.lean,T)}
      else{let E=Math.min(1,(l-w.t0)/.22),T=E*E,k=s*.62,S=i+60,_=k+(M-k)*T,C=S+(v-S)*T-Math.sin(E*Math.PI)*i*.18;this.drawDart(e,_,C,Math.max(.7,n.k*3)*(1+(1-E)*2.2),m(w.who),w.lean-(1-E)*.6)}
    }
    if(this.wob){
      let w=n.cx+this.wob[0]*n.k,M=n.cy-this.wob[1]*n.k,v=this.scoreAt(...this.wob);
      let spreadPx=Math.max(4,(5.8-this.focus*3.9+(this.h.me.drunk||0)*1.6)*1.8*n.k);
      let col=this.focus>.88?"#7affb8":a>1.65?"#ff8266":"#ffd873";
      e.save();
      // Dynamic actual landing-spread circle
      e.strokeStyle=col+"88";e.fillStyle=col+"18";e.lineWidth=1.8;
      e.beginPath();e.arc(w,M,spreadPx,0,7);e.fill();e.stroke();
      // Crisp reticle + focus progress arc
      e.strokeStyle="rgba(255,255,255,0.92)";e.lineWidth=1.8;
      e.beginPath();e.moveTo(w-12,M);e.lineTo(w+12,M);e.moveTo(w,M-12);e.lineTo(w,M+12);e.stroke();
      e.fillStyle="#ff3b2f";e.beginPath();e.arc(w,M,2.2,0,7);e.fill();
      e.lineWidth=3;e.strokeStyle=col;e.beginPath();e.arc(w,M,19,-Math.PI/2,-Math.PI/2+6.28*this.focus);e.stroke();
      // Accurate tooltip (fixed for Bull Blitz too!)
      let tag=v.label+(v.s&&!v.label.includes(String(v.s))?" \xB7 "+v.s:"");
      e.fillStyle="#0d191ced";e.beginPath();e.roundRect(w-44,Math.max(4,M-52),88,24,6);e.fill();
      e.textAlign="center";e.textBaseline="middle";e.font="bold 12.5px system-ui";e.fillStyle=col;e.fillText(tag,w,Math.max(4,M-52)+12);
      e.restore()
    }
    if(this.pop){
      let w=l-this.pop.t;
      if(w>1.35)this.pop=null;
      else{
        let M=this.pop.centre?n.cx:n.cx+this.pop.x*n.k,v=(this.pop.centre?n.cy:n.cy-this.pop.y*n.k)-24-w*30;
        e.globalAlpha=Math.min(1,2.2-w*1.65),e.font=`900 ${this.pop.big?28:20}px GCSans,system-ui`,e.textAlign="center",e.lineWidth=5,e.strokeStyle="#000",e.strokeText(this.pop.text,M,v),e.fillStyle=this.pop.big?"#ffd25a":"#ffffff",e.fillText(this.pop.text,M,v),e.globalAlpha=1
      }
    }
    // Flicker-free pub chalkboard
    let A=Math.min(s-204,n.cx+f+18),g=Math.max(182,s-A-10),x=14;
    e.fillStyle="#5a3a22",e.fillRect(A-8,x-8,g+16,258),e.fillStyle="#1c2622",e.fillRect(A,x,g,242),e.fillStyle="rgba(255,255,255,0.035)";
    for(let[sx,sy,sw]of this.chalkSeed)e.fillRect(A+sx*(g-sw),x+sy*238,sw,1.2);
    let b=(w,M,v,E,T="#f2f0e6")=>{e.fillStyle=T,e.font=`700 ${E}px "Segoe Print","Bradley Hand","Comic Neue",system-ui`,e.textAlign="left",e.textBaseline="middle",e.fillText(w,M,v)};
    if(this.clock){
      b("Around the Clock",A+12,x+22,15,"#cfe3d4");
      for(let[M,v]of[[0,this.h.me.short],[1,this.name]]){
        let nt=this.clockTarget[M];
        b(`${v}  \u2192 ${nt>21?"WIN":nt===21?"BULL":nt}`,A+12,x+58+M*36,20,this.turn===M&&!this.over?"#ffe28a":"#f2f0e6")
      }
    }else if(this.countdown){
      b(this.mode+" \xB7 double out",A+12,x+22,15,"#cfe3d4");
      for(let[M,v]of[[0,this.h.me.short],[1,this.name]]){
        b(`${v}  ${this.rem[M]}`,A+12,x+56+M*34,21,this.turn===M&&!this.over?"#ffe28a":"#f2f0e6");
        this.last[M]&&b(this.last[M],A+g-46,x+56+M*34,13,"#9fd0b0")
      }
      let w=!this.over&&ntt(this.rem[this.turn]);
      w&&b(`Out: ${w.join(" ")}`,A+12,x+124,14,"#ffd25a")
    }else{
      b((this.mode==="blitz"?"Bull Blitz":"High Score")+` \xB7 R${Math.min(3,this.round)}/3`,A+12,x+22,14,"#cfe3d4");
      for(let[w,M]of[[0,this.h.me.short],[1,this.name]])b(`${M}  ${this.scores[w]}`,A+12,x+58+w*36,21,this.turn===w&&!this.over?"#ffe28a":"#f2f0e6")
    }
    let y=this.thrown.filter(w=>w.landed).map(w=>w.label).join("  ");
    y&&b(y,A+12,x+152,15,"#9fd0b0");
    let avg=this.dartsThrown[0]?Math.round(this.totalScored[0]/this.dartsThrown[0]*3):0;
    !this.clock&&b(`3-Dart Avg: ${avg}`,A+12,x+180,12.5,"#b8d8c8");
    this.stake&&b(`${dh(this.stake)} each on it`,A+12,x+202,12.5,"#ffd873");
    !this.aim&&this.turn===0&&!this.over&&!this.busy&&b(`Dart ${this.thrown.length+1} of 3`,A+12,x+224,12.5,"#cfe3d4")
  }
},wi=1.9,Ni=.95,ca=.0254,T8=[[0,0,.072],[wi/2,-.012,.062],[wi,0,.072],[0,Ni,.072],[wi/2,Ni+.012,.062],[wi,Ni,.072]],htt=class o11{
  constructor(){
    this.balls=[{id:0,c:"cue",x:wi*.22,y:Ni/2,vx:0,vy:0,in:false}];
    let t=wi*.73,e=["red","yellow","red","yellow","black","red","red","yellow","red","yellow","yellow","red","yellow","red","yellow"],s=0;
    for(let i=0;i<5;i++)for(let n=0;n<=i;n++)this.balls.push({id:s+1,c:e[s++],x:t+i*ca*1.78,y:Ni/2+(n-i/2)*ca*2.06,vx:0,vy:0,in:false})
  }
  get moving(){return this.balls.some(t=>!t.in&&(t.vx||t.vy))}
  shoot(t,e,s=null){
    let i=this.balls[0];
    i.vx=t,i.vy=e,this.first=null,this.potted=[];
    let n=Math.hypot(t,e)||1;
    this.spin={x:s?.x||0,y:s?.y||0,dx:t/n,dy:e/n,rails:0}
  }
  clone(){
    let t=new o11;
    return t.balls=this.balls.map(e=>({id:e.id,c:e.c,x:e.x,y:e.y,vx:e.vx,vy:e.vy,in:e.in})),t.passes=3,t
  }
  step(t){
    let e=this.balls.filter(s=>!s.in);
    for(let s of e){
      let i=Math.hypot(s.vx,s.vy);
      if(!i)continue;
      let n=Math.max(0,i-(.3+.1*i)*t);
      if(n<.004){s.vx=s.vy=0;continue}
      s.vx*=n/i,s.vy*=n/i,s.x+=s.vx*t,s.y+=s.vy*t;
      for(let[r,l,c]of T8)if(Math.hypot(s.x-r,s.y-l)<c){s.in=true,s.vx=s.vy=0,this.potted?.push(s);break}
      if(s.in)continue;
      if(T8.some(([r,l,c])=>Math.hypot(s.x-r,s.y-l)<c+ca*1.3))s.x=Math.max(-.03,Math.min(wi+.03,s.x)),s.y=Math.max(-.03,Math.min(Ni+.03,s.y));
      else{
        let r=Math.hypot(s.vx,s.vy);
        s.x<ca&&(s.x=ca,s.vx=-s.vx*.78),s.x>wi-ca&&(s.x=wi-ca,s.vx=-s.vx*.78),s.y<ca&&(s.y=ca,s.vy=-s.vy*.78),s.y>Ni-ca&&(s.y=Ni-ca,s.vy=-s.vy*.78);
        let l=Math.hypot(s.vx,s.vy)<r*.99;
        if(l&&r>.3&&this.cushions?.push(r),l&&s.id===0&&this.spin?.x&&this.spin.rails<3){
          let c=this.spin.x*.28,h=Math.cos(c),d=Math.sin(c),u=s.vx*h-s.vy*d;
          s.vy=s.vx*d+s.vy*h,s.vx=u,this.spin.x*=.55,this.spin.rails++
        }
      }
    }
    for(let s=0;s<(this.passes||6);s++)for(let i=0;i<e.length;i++)for(let n=i+1;n<e.length;n++){
      let a=e[i],r=e[n];
      if(!a.vx&&!a.vy&&!r.vx&&!r.vy)continue;
      let l=r.x-a.x,c=r.y-a.y;
      if(Math.abs(l)>=ca*2||Math.abs(c)>=ca*2)continue;
      let h=Math.hypot(l,c);
      if(h>=ca*2||!h)continue;
      let d=l/h,u=c/h,f=ca*2-h;
      a.x-=d*f/2,a.y-=u*f/2,r.x+=d*f/2,r.y+=u*f/2;
      let p=(a.vx-r.vx)*d+(a.vy-r.vy)*u;
      if(p<=0)continue;
      let m=p*.965;
      if(a.vx-=m*d,a.vy-=m*u,r.vx+=m*d,r.vy+=m*u,p>.05&&this.knocks?.push(p),this.first==null&&(a.id===0||r.id===0)){
        this.first=a.id===0?r:a;
        let A=a.id===0?a:r,g=this.spin;
        if(g&&g.y){let x=g.y*p*(g.y>0?.55:.7);A.vx+=g.dx*x,A.vy+=g.dy*x,g.y=0}
      }
    }
  }
  run(t){for(let e=0;e<t&&this.moving;e+=1/240)this.step(1/240)}
  ray(t,e,s,i,n=0){
    let a=null;
    for(let r of this.balls){
      if(r.in||r.id===n)continue;
      let l=r.x-t,c=r.y-e,h=l*s+c*i;
      if(h<=0)continue;
      let d=l*l+c*c-h*h,u=4*ca*ca;
      if(d>u)continue;
      let f=h-Math.sqrt(u-d);
      (!a||f<a.t)&&(a={b:r,t:f})
    }
    return a
  }
  clear(t,e,s,i,n){let a=Math.hypot(s-t,i-e),r=this.ray(t,e,(s-t)/a,(i-e)/a,n);return!r||r.t>a-ca*2.2}
},att=.034,ott=.085,Wgt={cue:"#f4f1e6",red:"#c4221a",yellow:"#efc317",black:"#141414"},nL=(o14,t,e)=>{
  let s=Math.cos(e),i=Math.sin(e),n=t[0]*o14[0]+t[1]*o14[1]+t[2]*o14[2];
  return[o14[0]*s+(t[1]*o14[2]-t[2]*o14[1])*i+t[0]*n*(1-s),o14[1]*s+(t[2]*o14[0]-t[0]*o14[2])*i+t[1]*n*(1-s),o14[2]*s+(t[0]*o14[1]-t[1]*o14[0])*i+t[2]*n*(1-s)]
},rtt=(o14,t)=>{
  let e=parseInt(o14.slice(1),16),s=i=>Math.max(0,Math.min(255,Math.round(t>0?i+(255-i)*t:i*(1+t))));
  return`rgb(${s(e>>16)},${s(e>>8&255)},${s(e&255)})`
};
function lZt(o14,t,e){
  let s=o14.clone();s.passes=6,s.shoot(t.dx*t.power*5.2,t.dy*t.power*5.2,e);
  let i=s.balls.map(n=>[[n.x,n.y]]);
  for(let n=0;n<288&&s.moving;n++)if(s.step(1/240),n%5===0)for(let a of s.balls)!a.in&&(a.vx||a.vy)&&i[a.id].push([a.x,a.y]);
  return i
}
var dtt=class o12{
  constructor(t,e,s,mode="8ball"){
    this.h=t,this.name=e,this.stake=s,this.poolMode=mode,this.speedMode=mode==="speed",
    this.sim=new htt,this.sim.knocks=[],this.sim.cushions=[],this.turn=0,this.group=[null,null],
    this.over=false,this.drag=null,this.shooting=false,this.cpuT=0,this.tray=[],this.sparks=[],
    this.visits=1,this.ballInHand=false,this.placingCue=false,this.potStreak=0,this.shotsTaken=0,
    this.speedClock=0,this.spin={x:0,y:0},this.skill=ptt(e);
    for(let l of this.sim.balls)l.e1=nL([1,0,0],[0,0,1],Math.random()*6),l.e3=l.c==="black"?[0,0,1]:nL([0,0,1],[1,0,0],Math.random()*3),l.lx=l.x,l.ly=l.y;
    let i=t.cv,n=l=>{let c=i.getBoundingClientRect();return this.toT(l.clientX-c.left,l.clientY-c.top)},
        a=l=>{
          let c=i.getBoundingClientRect(),h=this.spinW,d=l.clientX-c.left-h.x,u=l.clientY-c.top-h.y;
          if(Math.hypot(d,u)>h.r*1.25)return false;
          let f=Math.hypot(d,u),p=f>h.r*.8?h.r*.8/f:1;
          return this.spin={x:d*p/(h.r*.8),y:-u*p/(h.r*.8)},true
        },
        placeCueAt=(tx,ty)=>{
          let cb=this.sim.balls[0];
          let x=Math.max(ca*1.2,Math.min(wi*.22,tx)),y=Math.max(ca*1.2,Math.min(Ni-ca*1.2,ty));
          if(!this.sim.balls.some(f=>f!==cb&&!f.in&&Math.hypot(f.x-x,f.y-y)<ca*2.05)){
            cb.x=cb.lx=x;cb.y=cb.ly=y
          }
        };
    i.onpointerdown=l=>{
      if(this.turn!==0||this.over||this.shooting||this.cueMove)return;
      if(l.button===2){this.drag=null;return}
      i.setPointerCapture(l.pointerId);
      if(this.spinW&&a(l)){this.spinning=true;return}
      let pt=n(l);
      if(this.ballInHand&&pt[0]<=wi*.26){
        this.placingCue=true;placeCueAt(pt[0],pt[1]);return
      }
      this.ballInHand=false;
      this.drag=pt;this.dragOrigin=pt
    };
    i.onpointermove=l=>{
      if(this.spinning){a(l);return}
      if(this.placingCue){let pt=n(l);placeCueAt(pt[0],pt[1]);return}
      if(this.drag)this.drag=n(l)
    };
    i.onpointercancel=()=>{this.spinning=false;this.placingCue=false;this.drag=null};
    i.onpointerup=()=>{
      if(this.spinning){this.spinning=false;return}
      if(this.placingCue){this.placingCue=false;this.ballInHand=false;this.h.msg("Cue ball placed \xB7 drag back to aim and shoot.");return}
      if(!this.drag)return;
      let l=this.aim();
      this.drag=null;
      if(l&&l.power>.045){
        this.shotsTaken++;
        this.strike(l.dx,l.dy,l.power*5.35,.04+l.power*.18,0,{...this.spin})
      }
    };
    this.preview=true;
    this.refreshButtons();
    t.msg(this.speedMode?"Speed Clearance \xB7 pot all 15 balls (black last) as fast as you can!":"Your break: drag back from the white ball to aim and set power. Pull further for a harder break.")
  }
  refreshButtons(){
    let t=this.h;
    t.buttons([
      [this.preview?"Aim Guide: ON":"Aim Guide: OFF",()=>{this.preview=!this.preview;this.refreshButtons()},this.preview?"on":""],
      ["Centre Spin",()=>{this.spin={x:0,y:0}}],
      ...(this.drag?[["Cancel Shot",()=>{this.drag=null}]]:[])
    ])
  }
  get geom(){
    let t=(att+ott)*2,e=Math.min((this.h.W-16)/(wi+t),(this.h.H-64)/(Ni+t));
    return{k:e,x0:(this.h.W-wi*e)/2,y0:(this.h.H-30-Ni*e)/2+26}
  }
  toT(t,e){let s=this.geom;return[(t-s.x0)/s.k,(e-s.y0)/s.k]}
  aim(){
    let t=this.sim.balls[0],[e,s]=this.drag,i=t.x-e,n=t.y-s,a=Math.hypot(i,n);
    return a<.012?null:{dx:i/a,dy:n/a,power:Math.min(1,a/.52)}
  }
  strike(t,e,s,i,n,a=null){this.cueMove={dx:t,dy:e,sp:s,back:i,aimT:n,spin:a,t0:performance.now()/1e3}}
  shoot(t,e,s){this.sim.shoot(t,e,s),this.stepCredit=0,this.lt=performance.now()/1e3,this.shooting=true,this.shooter=this.turn}
  sfx(t,e,s){this.h.G.audio?.tap?.(t,e,s)}
  spawnSpark(x,y,col="#fff3c4",cnt=6){
    for(let k=0;k<cnt;k++){
      let ang=Math.random()*6.283,sp=.25+Math.random()*.6;
      this.sparks.push({x,y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,t:0,life:.32+Math.random()*.18,col})
    }
  }
  mine(t){let e=this.group[t];return e?this.sim.balls.filter(s=>s.c===e&&!s.in):[]}
  onBlack(t){return this.group[t]&&!this.mine(t).length}
  replaceCueBall(){
    let t=this.sim,u=t.balls[0];
    for(u.in=false,u.vx=u.vy=0,u.x=wi*.22,u.y=Ni/2;t.balls.some(f=>f!==u&&!f.in&&Math.hypot(f.x-u.x,f.y-u.y)<ca*2.1);)u.y+=ca*2.2;
    if(u.y>Ni-ca*2)u.y=Ni/2-ca*2.4;
    u.lx=u.x,u.ly=u.y,u.potT=null,this.tray=this.tray.filter(f=>f!==u)
  }
  settle(){
    let t=this.sim,e=this.shooter??this.turn,s=1-e,i=t.potted||[],n=t.first,a=i.some(u=>u.id===0),r=i.some(u=>u.c==="black");
    if(this.speedMode){
      if(a){this.replaceCueBall();this.ballInHand=true;this.speedClock+=5;this.flash={text:"SCRATCH +5s",good:false,t:performance.now()/1e3}}
      let remColors=t.balls.filter(u=>!u.in&&(u.c==="red"||u.c==="yellow")).length;
      if(r){
        if(remColors>0)return this.end(1,"potted the 8-ball before clearing the colours");
        let bonus=this.speedClock<=75?35:this.speedClock<=110?15:5;
        this.h.me.cash=He(this.h.me)+bonus;
        return this.end(0,`rack cleared in ${this.speedClock.toFixed(1)}s (${this.shotsTaken} shots) \xB7 +${dh(bonus)} bonus`)
      }
      this.h.msg(`Speed Clearance \xB7 ${remColors?remColors+" balls left before the 8-ball":"Pot the 8-ball to finish!"}`);
      return
    }
    let l=a||!n||(this.group[e]?this.onBlack(e)?n.c!=="black":n.c!==this.group[e]:n.c==="black");
    if(r){
      let u=!l&&this.onBlackBefore,f=e===0?"you":this.name;
      return this.end(u?e:s,u?`${f} potted the 8-ball cleanly`:`${f} potted the black ${l?"on a foul":"too early"}`)
    }
    let c=i.filter(u=>u.c==="red"||u.c==="yellow");
    if(!e&&!l&&c.length>=2)badge28("pool");
    !this.group[e]&&!l&&c.length&&(this.group[e]=c[0].c,this.group[s]=c[0].c==="red"?"yellow":"red");
    let h=!l&&c.some(u=>u.c===this.group[e]);
    if(a)this.replaceCueBall();
    // AUTHENTIC UK 8-BALL TWO-VISITS RULE ON FOUL!
    if(l){
      this.potStreak=0;
      this.turn=s;
      this.visits=2;
      if(a&&this.turn===0)this.ballInHand=true;
    }else if(h){
      if(e===0){this.potStreak++;this.h.tone("sine",520+this.potStreak*55,740+this.potStreak*55,.12,.06)}
    }else{
      if(e===0)this.potStreak=0;
      if(this.visits>1){this.visits--}
      else{this.turn=s;this.visits=1}
    }
    let d=this.turn===0?(this.ballInHand?"Ball in hand (drag cue ball in D) \xB7 Your shot":this.visits>1?"Your shot (2 visits!)":"Your shot"):`${this.name}'s shot${this.visits>1?" (2 visits)":""}`;
    this.h.msg(`${l?"Foul! ":h?"Good pot. ":""}${d}${this.group[0]?` \xB7 you're on ${this.onBlack(0)?"the 8-ball":this.group[0]+"s"}`:""}.`);
    if(l||h){
      this.flash={
        text:l?"FOUL \u2014 TWO VISITS":this.potStreak>=3?`${this.potStreak} IN A ROW!`:i.length>1?`${i.length} POTTED!`:"GOOD POT",
        good:!l,t:performance.now()/1e3
      }
    }
    this.turn===1&&(this.cpuT=performance.now()/1e3+.95)
  }
  end(t,e){
    this.over=true;
    let s=t===0;
    this.h.msg(`${s?"You win":this.name+" wins"}: ${e}.`),
    this.flash={text:s?"FRAME WON!":`${this.name} wins`,good:s,t:performance.now()/1e3,big:true};
    if(s)this.h.tone("triangle",523,1046,.32,.1);
    if(!this.speedMode)this.h.settle(s,this.stake,this.name);
    this.h.buttons([
      [this.stake&&!this.speedMode?`Rematch (${dh(this.stake)})`:"Rack again",()=>{
        if(this.stake&&!this.speedMode&&!Ga(this.h.me,this.stake)){this.h.G.hud?.toast?.("Not enough cash for that stake");return}
        this.h.game=new o12(this.h,this.name,this.speedMode?0:this.stake,this.poolMode)
      },"big"],
      ["Change mode / stake",()=>this.h.start("pool",this.h.site,this.name)],
      ["Done",()=>this.h.close()]
    ])
  }
  cpu(){
    let t=this.sim,e=t.balls[0],s=this.onBlack(1),i=this.group[1],
        n=s?t.balls.filter(c=>c.c==="black"&&!c.in):i?this.mine(1):t.balls.filter(c=>!c.in&&(c.c==="red"||c.c==="yellow")),
        a=(c,h,d)=>{
          let u=0;
          for(let f of d)for(let[p,m]of T8){
            let A=p-f.x,g=m-f.y,x=Math.hypot(A,g),b=f.x-A/x*ca*2,y=f.y-g/x*ca*2,w=b-h.x,M=y-h.y,v=Math.hypot(w,M);
            if(v<.001)continue;
            if(Math.acos(Math.max(-1,Math.min(1,(w*A+M*g)/(v*x))))<1.05&&c.clear(h.x,h.y,b,y,0)&&c.clear(f.x,f.y,p,m,f.id)){u++;break}
          }
          return u
        },r=[];
    for(let c of n)for(let[h,d]of T8){
      let u=h-c.x,f=d-c.y,p=Math.hypot(u,f),m=c.x-u/p*ca*2,A=c.y-f/p*ca*2,g=m-e.x,x=A-e.y,b=Math.hypot(g,x),y=Math.acos(Math.max(-1,Math.min(1,(g*u+x*f)/(b*p))));
      y>1.2||!t.clear(e.x,e.y,m,A,0)||!t.clear(c.x,c.y,h,d,c.id)||r.push({score:y*1.5+(b+p)*.4,dx:g/b,dy:x/b,d:b+p,cut:y})
    }
    r.sort((c,h)=>c.score-h.score);
    let l=[];for(let c of r.slice(0,6))for(let[h,d]of[[.85,0],[1.15,0],[1,.5],[1,-.6],[1.35,-.3]])l.push([c,h,d]);
    this.think={tries:l,k:0,best:null,pots:a,targets:n,on8:s,grp:i}
  }
  cpuStep(){
    let t=this.think,e=this.sim,{pots:s,on8:i,grp:n}=t;
    for(let p=0;p<4&&t.k<t.tries.length;p++,t.k++){
      let[m,A,g]=t.tries[t.k],x=Math.min(4.2,1.1+m.d*1.1+m.cut*.8);
      let b=e.clone(),y=Math.min(4.6,x*A);
      b.shoot(m.dx*y,m.dy*y,{x:0,y:g}),b.run(4);
      let w=b.potted||[],M=w.some(_=>_.id===0),v=w.some(_=>_.c==="black"),E=b.first,
          T=E&&(i?E.c==="black":n?E.c===n:E.c!=="black"),
          k=w.filter(_=>i?_.c==="black":n?_.c===n:_.c==="red"||_.c==="yellow").length,
          S=k*10-(M?30:0)-(T?0:20)-(v&&!(i&&T&&!M)?100:0)-w.filter(_=>n&&_.c!==n&&_.c!=="black"&&_.id).length*2;
      if(k&&!M){let _=b.balls[0],C=i?[]:b.balls.filter(R=>!R.in&&(n?R.c===n:R.c===w.find(B=>B.id)?.c));S+=Math.min(3,s(b,_,C.length?C:b.balls.filter(R=>R.c==="black"&&!R.in)))*2.5}
      (!t.best||S>t.best.sc)&&(t.best={sc:S,dx:m.dx,dy:m.dy,sp:y,spin:{x:0,y:g}})
    }
    if(t.k<t.tries.length)return;
    this.think=null;
    let a=e.balls[0],r=t.targets,l=t.best;
    if(!l){let p=r.slice().sort((x,b)=>Math.hypot(x.x-a.x,x.y-a.y)-Math.hypot(b.x-a.x,b.y-a.y))[0],m=p.x-a.x,A=p.y-a.y,g=Math.hypot(m,A);l={dx:m/g,dy:A/g,sp:1.6,spin:null}}
    let c=ltt()*(.008+(this.skill.sd-13)/12*.024),h=Math.cos(c),d=Math.sin(c),u=l.dx*h-l.dy*d,f=l.dx*d+l.dy*h;
    this.onBlackBefore=this.onBlack(1),this.strike(u,f,l.sp,.05+l.sp/5.2*.18,.8,l.spin)
  }
  tableCanvas(t,e,s){
    let i=`${Math.round(t.k)}x${Math.round(e)}x${Math.round(s)}`;
    if(this._tc&&this._tk===i)return this._tc;
    let n=Math.min(2,devicePixelRatio||1),a=document.createElement("canvas");
    a.width=Math.ceil(e*n),a.height=Math.ceil(s*n);
    let r=a.getContext("2d");r.scale(n,n);
    let l=t.k,c=E=>t.x0+E*l,h=E=>t.y0+E*l,d=att*l,u=ott*l,f=r.createLinearGradient(0,0,0,s);
    f.addColorStop(0,"#1b120c"),f.addColorStop(1,"#2c1d12"),r.fillStyle=f,r.fillRect(0,0,e,s),r.strokeStyle="rgba(0,0,0,0.35)",r.lineWidth=1;
    for(let E=0;E<s;E+=22)r.beginPath(),r.moveTo(0,E),r.lineTo(e,E),r.stroke();
    r.fillStyle="rgba(0,0,0,0.45)",r.fillRect(c(0)-d-u+6,h(0)-d-u+10,wi*l+2*(d+u),Ni*l+2*(d+u));
    let p=c(0)-d-u,m=h(0)-d-u,A=wi*l+2*(d+u),g=Ni*l+2*(d+u),x=u*.5,b=(E,T,k,S,_)=>{
      r.beginPath(),r.moveTo(E+_,T),r.arcTo(E+k,T,E+k,T+S,_),r.arcTo(E+k,T+S,E,T+S,_),r.arcTo(E,T+S,E,T,_),r.arcTo(E,T,E+k,T,_),r.closePath()
    };
    f=r.createLinearGradient(0,m,0,m+g),f.addColorStop(0,"#7a4524"),f.addColorStop(.5,"#5a3018"),f.addColorStop(1,"#3e200f"),b(p,m,A,g,x),r.fillStyle=f,r.fill(),r.save(),b(p,m,A,g,x),r.clip();
    for(let E=0;E<140;E++){let T=m+Math.random()*g;r.strokeStyle=`rgba(${Math.random()<.5?"255,200,150":"0,0,0"},${.04+Math.random()*.06})`,r.lineWidth=.6+Math.random(),r.beginPath(),r.moveTo(p,T),r.bezierCurveTo(p+A*.3,T+(Math.random()-.5)*6,p+A*.7,T+(Math.random()-.5)*6,p+A,T+(Math.random()-.5)*4),r.stroke()}
    r.restore(),r.strokeStyle="rgba(255,220,180,0.25)",r.lineWidth=1.5,b(p+1.5,m+1.5,A-3,g-3,x),r.stroke(),r.strokeStyle="rgba(0,0,0,0.5)",r.lineWidth=2,r.strokeRect(c(0)-d,h(0)-d,wi*l+2*d,Ni*l+2*d),r.fillStyle="#efe6cf";
    let y=(E,T)=>{let k=Math.max(2,u*.12);r.beginPath(),r.moveTo(E,T-k),r.lineTo(E+k*.7,T),r.lineTo(E,T+k),r.lineTo(E-k*.7,T),r.closePath(),r.fill()};
    for(let E=1;E<8;E++)if(E!==4){let T=c(wi*E/8);y(T,h(0)-d-u/2),y(T,h(Ni)+d+u/2)}
    for(let E=1;E<4;E++){let T=h(Ni*E/4);y(c(0)-d-u/2,T),y(c(wi)+d+u/2,T)}
    r.fillStyle="#13693a",r.fillRect(c(0)-d,h(0)-d,wi*l+2*d,Ni*l+2*d),r.save(),r.beginPath(),r.rect(c(0)-d,h(0)-d,wi*l+2*d,Ni*l+2*d),r.clip();
    for(let E=0;E<wi*Ni*l*l/9;E++)r.fillStyle=Math.random()<.5?"rgba(255,255,255,0.035)":"rgba(0,0,0,0.05)",r.fillRect(c(0)-d+Math.random()*(wi*l+2*d),h(0)-d+Math.random()*(Ni*l+2*d),1.3,1.3);
    for(let E of[.3,.7])f=r.createRadialGradient(c(wi*E),h(Ni/2),0,c(wi*E),h(Ni/2),wi*l*.42),f.addColorStop(0,"rgba(190,255,170,0.16)"),f.addColorStop(1,"rgba(0,0,0,0)"),r.fillStyle=f,r.fillRect(c(0)-d,h(0)-d,wi*l+2*d,Ni*l+2*d);
    f=r.createRadialGradient(c(wi/2),h(Ni/2),Ni*l*.4,c(wi/2),h(Ni/2),wi*l*.62),f.addColorStop(0,"rgba(0,0,0,0)"),f.addColorStop(1,"rgba(0,0,0,0.32)"),r.fillStyle=f,r.fillRect(c(0)-d,h(0)-d,wi*l+2*d,Ni*l+2*d);
    let w=(E,T,k,S,_,C)=>{let R=Math.hypot(k-E,S-T),B=(k-E)/R,D=(S-T)/R,F=d,N=d*1.1;r.beginPath(),r.moveTo(E-_*F,T-C*F),r.lineTo(k-_*F,S-C*F),r.lineTo(k-B*N,S-D*N),r.lineTo(E+B*N,T+D*N),r.closePath();let I=r.createLinearGradient(E-_*F,T-C*F,E,T);I.addColorStop(0,"#0c4a28"),I.addColorStop(.75,"#15703e"),I.addColorStop(1,"#2c8f55"),r.fillStyle=I,r.fill()},M=.085,v=.06;
    w(c(M),h(0),c(wi/2-v),h(0),0,1),w(c(wi/2+v),h(0),c(wi-M),h(0),0,1),w(c(wi/2-v),h(Ni),c(M),h(Ni),0,-1),w(c(wi-M),h(Ni),c(wi/2+v),h(Ni),0,-1),w(c(0),h(Ni-M),c(0),h(M),1,0),w(c(wi),h(M),c(wi),h(Ni-M),-1,0),r.restore(),r.strokeStyle="rgba(255,255,255,0.28)",r.lineWidth=1,r.beginPath(),r.moveTo(c(wi*.22),h(0)),r.lineTo(c(wi*.22),h(Ni)),r.stroke(),r.beginPath(),r.arc(c(wi*.22),h(Ni/2),Ni*l*.17,Math.PI/2,Math.PI*1.5),r.stroke(),r.fillStyle="rgba(255,255,255,0.4)",r.beginPath(),r.arc(c(wi*.73),h(Ni/2),1.6,0,7),r.fill();
    for(let[E,T,k]of T8){let S=c(E),_=h(T),C=k*l*.95;r.fillStyle="#2a170c",r.beginPath(),r.arc(S,_,C*1.22,0,7),r.fill(),f=r.createRadialGradient(S,_,C*.2,S,_,C),f.addColorStop(0,"#000"),f.addColorStop(.8,"#070605"),f.addColorStop(1,"#1d1712"),r.fillStyle=f,r.beginPath(),r.arc(S,_,C,0,7),r.fill(),r.strokeStyle="rgba(255,200,150,0.18)",r.lineWidth=1.5,r.beginPath(),r.arc(S,_,C*1.18,0,7),r.stroke()}
    return this._tc=a,this._tk=i,a
  }
  ball(t,e,s,i,n,a=1){
    let r=Wgt[e.c];t.globalAlpha=a;
    let c=(e.x-wi/2)/wi*n*.9,h=(e.y-Ni/2)/Ni*n*.9,d=t.createRadialGradient(s+c+n*.15,i+h+n*.3,0,s+c+n*.15,i+h+n*.3,n*1.3);
    d.addColorStop(0,"rgba(0,0,0,0.55)"),d.addColorStop(1,"rgba(0,0,0,0)"),t.fillStyle=d,t.beginPath(),t.arc(s+c+n*.15,i+h+n*.3,n*1.3,0,7),t.fill(),d=t.createRadialGradient(s-n*.38,i-n*.42,n*.05,s,i,n*1.05),d.addColorStop(0,rtt(r,e.c==="black"?.35:.55)),d.addColorStop(.35,r),d.addColorStop(.85,rtt(r,-.45)),d.addColorStop(1,rtt(r,-.7)),t.fillStyle=d,t.beginPath(),t.arc(s,i,n,0,7),t.fill(),t.save(),t.beginPath(),t.arc(s,i,n*.98,0,7),t.clip();
    let u=[e.e3[1]*e.e1[2]-e.e3[2]*e.e1[1],e.e3[2]*e.e1[0]-e.e3[0]*e.e1[2],e.e3[0]*e.e1[1]-e.e3[1]*e.e1[0]],f=e.c==="black"?[[e.e3,.42,"#f4f1e6",true],[e.e3.map(p=>-p),.42,"#f4f1e6",true]]:e.c==="cue"?[e.e1,e.e1.map(p=>-p),u,u.map(p=>-p),e.e3,e.e3.map(p=>-p)].map(p=>[p,.17,"#c0281e"]):[];
    for(let[p,m,A,g]of f){
      if(p[2]<=.02)continue;
      let x=s+p[0]*n,b=i+p[1]*n,y=n*Math.sin(m),w=Math.atan2(p[1],p[0]);
      t.fillStyle=A,t.beginPath(),t.ellipse(x,b,Math.max(.3,y*p[2]),y,w,0,7),t.fill(),g&&p[2]>.3&&(t.save(),t.translate(x,b),t.rotate(w),t.scale(p[2],1),t.rotate(-w),t.fillStyle="#141414",t.font=`800 ${Math.max(6,n*.62)}px GCSans,system-ui`,t.textAlign="center",t.textBaseline="middle",t.fillText("8",0,n*.04),t.restore())
    }
    t.restore(),t.fillStyle="rgba(255,255,255,0.85)",t.beginPath(),t.ellipse(s-n*.36,i-n*.42,n*.22,n*.14,-.6,0,7),t.fill(),t.fillStyle="rgba(255,255,255,0.18)",t.beginPath(),t.ellipse(s+n*.3,i+n*.42,n*.3,n*.12,-.6,0,7),t.fill(),t.globalAlpha=1
  }
  cue(t,e,s,i,n,a,r){
    let l=g=>[e-i*g*r,s-n*g*r],c=-n,h=i,d=(g,x,b,y,w)=>{let[M,v]=l(g),[E,T]=l(x);t.beginPath(),t.moveTo(M+c*b*r,v+h*b*r),t.lineTo(E+c*y*r,T+h*y*r),t.lineTo(E-c*y*r,T-h*y*r),t.lineTo(M-c*b*r,v-h*b*r),t.closePath(),t.fillStyle=w,t.fill()},u=ca+a,f=1.45,p=g=>.0052+(g-u)/f*.0095;
    t.save(),t.translate(6,9),d(u,u+f,p(u)*1.2,p(u+f)*1.2,"rgba(0,0,0,0.3)"),t.restore();
    let m=(g,x)=>{let[b,y]=l(0),w=t.createLinearGradient(b+c*.016*r,y+h*.016*r,b-c*.016*r,y-h*.016*r);return w.addColorStop(0,g),w.addColorStop(.45,x),w.addColorStop(1,g),w},A=[[0,.006,m("#2b5aa0","#5d8fd8")],[.006,.026,m("#cfc8b4","#fbf7ea")],[.026,.86,m("#b88a52","#f0d6a4")],[.86,1.08,m("#1a0f08","#4a2c18")],[1.08,1.38,m("#111","#3a3a3a")],[1.38,1.45,m("#0a0a0a","#2a2a2a")]];
    for(let[g,x,b]of A)d(u+g,u+x,p(u+g),p(u+x),b);
    for(let g of[-1,1]){let[x,b]=l(u+.86),[y,w]=l(u+.98),M=p(u+.86)*r;t.fillStyle="#e0bf86",t.beginPath(),t.moveTo(x+c*M*.85*g,b+h*M*.85*g),t.lineTo(x+c*M*.15*g,b+h*M*.15*g),t.lineTo(y+c*M*.6*g,w+h*M*.6*g),t.closePath(),t.fill()}
    t.strokeStyle="rgba(255,255,255,0.08)",t.lineWidth=1;
    for(let g=1.1;g<1.37;g+=.018){let[x,b]=l(u+g),y=p(u+g)*r;t.beginPath(),t.moveTo(x+c*y,b+h*y),t.lineTo(x-c*y,b-h*y),t.stroke()}
  }
  frame(t){
    let e=this.sim,s=this.h.ctx,{W:i,H:n}=this.h,a=this.geom,r=performance.now()/1e3,l=Math.min(.1,Math.max(0,t-(this.lt??t)));
    this.lt=t;
    if(this.speedMode&&!this.over)this.speedClock+=l;
    if(this.shooting){
      for(this.stepCredit+=l*240;this.stepCredit>=1;)this.stepCredit--,e.step(1/240);
      e.moving||(this.shooting=false,this.settle())
    }else if(!this.speedMode){
      this.think?this.cpuStep():this.turn===1&&!this.over&&!this.cueMove&&t>this.cpuT&&(this.cpuT=t+99,this.cpu())
    }
    if(!this.shooting&&this.turn===0&&(this.onBlackBefore=this.onBlack(0)),e.knocks.length){
      let x=Math.max(...e.knocks);
      if(r-(this.kt||0)>.035){
        this.sfx("tile",Math.min(.5,.08+x*.14),1.75+Math.random()*.2);this.kt=r;
        if(x>1.6)this.spawnSpark(e.balls[0].x,e.balls[0].y,"#fff7d6",5)
      }
      e.knocks.length=0
    }
    if(e.cushions.length){let x=Math.max(...e.cushions);this.sfx("wood",Math.min(.25,x*.06),1.5),e.cushions.length=0}
    for(let x of e.balls){
      if(x.in){
        if(x.potT==null){
          x.potT=r;
          let M=T8.reduce((v,E)=>Math.hypot(x.x-E[0],x.y-E[1])<Math.hypot(x.x-v[0],x.y-v[1])?E:v);
          x.potP=M,x.potFrom=[x.x,x.y],this.sfx("wood",.3,.8),
          this.spawnSpark(M[0],M[1],Wgt[x.c],8),
          this.h.G.audio?.shot?.("thud",this.h.me.x,this.h.me.z,.12,this.h.me.y+1)
        }
        continue
      }
      x.potT=null;
      let b=x.x-x.lx,y=x.y-x.ly,w=Math.hypot(b,y);
      if(w>1e-6){let M=[-y/w,b/w,0];x.e1=nL(x.e1,M,w/ca),x.e3=nL(x.e3,M,w/ca)}
      x.lx=x.x,x.ly=x.y
    }
    let c=x=>a.x0+x*a.k,h=x=>a.y0+x*a.k,d=ca*a.k;
    s.drawImage(this.tableCanvas(a,i,n),0,0,i,n);
    // Highlight baulk zone when player has Ball-in-Hand!
    if(this.ballInHand&&this.turn===0&&!this.over){
      s.save();s.fillStyle=`rgba(120,255,190,${.08+.06*Math.sin(r*5)})`;
      s.fillRect(c(0),h(0),wi*.22*a.k,Ni*a.k);
      s.strokeStyle="#7affc2";s.lineWidth=2;s.setLineDash([5,5]);
      s.strokeRect(c(0),h(0),wi*.22*a.k,Ni*a.k);
      s.restore()
    }
    let u=null;
    if(this.drag&&!this.shooting&&!this.cueMove){
      let x=this.aim();
      x&&(u={dx:x.dx,dy:x.dy,back:.04+x.power*.18,power:x.power,guide:true})
    }
    if(this.cueMove){
      let x=this.cueMove,b=r-x.t0;
      if(b<x.aimT)u={dx:x.dx,dy:x.dy,back:.04+(x.back-.04)*Math.min(1,b/x.aimT*1.6)+Math.sin(b*9)*.006*(b<x.aimT*.7?1:0),power:x.sp/5.35,guide:x.aimT===0};
      else{
        let y=(b-x.aimT)/Math.max(.05,.07+x.back*.15);
        y>=1?(this.cueMove=null,this.shoot(x.dx*x.sp,x.dy*x.sp,x.spin),this.sfx("tile",Math.min(.55,.15+x.sp*.08),1.3),this.spawnSpark(e.balls[0].x,e.balls[0].y,"#cde8ff",4),this.after={dx:x.dx,dy:x.dy,t:r}):u={dx:x.dx,dy:x.dy,back:x.back*(1-y*y),power:x.sp/5.35}
      }
    }
    let f=e.balls[0];
    if(u?.guide&&this.preview){
      (!this.path||r-this.path.time>.07)&&(this.path={time:r,tracks:lZt(e,u,this.spin)});
      s.save();s.lineWidth=2;s.setLineDash([4,4]);
      this.path.tracks.forEach((x,b)=>{
        if(x.length<2)return;
        s.strokeStyle=b?"#ffdf82d8":"#adffece6";s.beginPath();for(let[y,w]of x)s.lineTo(c(y),h(w));s.stroke()
      });
      // Ghost ball contact indicator on first target hit
      let hit=e.ray(f.x,f.y,u.dx,u.dy,0);
      if(hit){
        let gx=f.x+u.dx*hit.t,gy=f.y+u.dy*hit.t;
        s.setLineDash([]);s.strokeStyle="rgba(255,255,255,0.75)";s.lineWidth=1.5;
        s.beginPath();s.arc(c(gx),h(gy),d,0,7);s.stroke()
      }
      s.restore()
    }else if(this.path=null,u?.guide&&!this.preview){
      let x=e.ray(f.x,f.y,u.dx,u.dy,0),b=x?x.t:2.2;
      s.strokeStyle="rgba(255,255,255,0.75)",s.setLineDash([5,6]),s.lineWidth=1.5,s.beginPath(),s.moveTo(c(f.x),h(f.y)),s.lineTo(c(f.x+u.dx*b),h(f.y+u.dy*b)),s.stroke(),s.setLineDash([]);
      if(x){
        let y=f.x+u.dx*b,w=f.y+u.dy*b,M=x.b.x-y,v=x.b.y-w,E=Math.hypot(M,v),T=M/E,k=v/E;
        s.strokeStyle="rgba(255,255,255,0.6)",s.beginPath(),s.arc(c(y),h(w),d,0,7),s.stroke();
        let S=u.dx*T+u.dy*k;
        s.strokeStyle="rgba(255,210,90,0.85)",s.lineWidth=2,s.beginPath(),s.moveTo(c(x.b.x),h(x.b.y)),s.lineTo(c(x.b.x+T*(.1+.3*S)),h(x.b.y+k*(.1+.3*S))),s.stroke()
      }
    }
    for(let x of e.balls){
      if(!x.in){this.ball(s,x,c(x.x),h(x.y),d);continue}
      let b=(r-x.potT)/.28;
      if(b>=1){this.tray.includes(x)||this.tray.push(x);continue}
      let y=x.potFrom[0]+(x.potP[0]-x.potFrom[0])*Math.min(1,b*1.6),w=x.potFrom[1]+(x.potP[1]-x.potFrom[1])*Math.min(1,b*1.6);
      this.ball(s,x,c(y),h(w),d*(1-b*.55),1-b*.7)
    }
    // Render impact/pot chalk & spark particles
    for(let k=this.sparks.length-1;k>=0;k--){
      let sp=this.sparks[k];sp.t+=l;
      if(sp.t>=sp.life){this.sparks.splice(k,1);continue}
      sp.x+=sp.vx*l;sp.y+=sp.vy*l;
      s.globalAlpha=1-sp.t/sp.life;s.fillStyle=sp.col;
      s.beginPath();s.arc(c(sp.x),h(sp.y),2.5,0,7);s.fill();s.globalAlpha=1
    }
    u&&!f.in&&this.cue(s,c(f.x),h(f.y),u.dx,u.dy,u.back,a.k);
    // Live Power Bar with Percentage readout
    let p=Math.min(260,wi*a.k*.5),m=i/2-p/2,A=Math.min(n-18,h(Ni)+(att+ott)*a.k+8);
    if(u){
      s.fillStyle="rgba(0,0,0,0.68)",s.fillRect(m-2,A-2,p+4,12);
      let x=s.createLinearGradient(m,0,m+p,0);
      x.addColorStop(0,"#5bd16a"),x.addColorStop(.6,"#f0d040"),x.addColorStop(1,"#e8402c"),s.fillStyle=x,s.fillRect(m,A,p*Math.min(1,u.power),8);
      s.fillStyle="#fff";s.font="800 11px GCSans,system-ui";s.textAlign="center";s.textBaseline="middle";
      s.fillText(`${Math.round(u.power*100)}% POWER`,i/2,A-9)
    }
    {
      let x=Math.max(22,Math.min(34,a.k*.04)),b=i-x-14,y=n-x-12;
      this.spinW={x:b,y,r:x};
      let w=this.turn===0&&!this.over&&!this.shooting;
      s.globalAlpha=w?1:.45;
      let M=s.createRadialGradient(b-x*.35,y-x*.4,x*.1,b,y,x);
      M.addColorStop(0,"#ffffff"),M.addColorStop(.6,"#ece6d4"),M.addColorStop(1,"#9a9484"),s.fillStyle=M,s.beginPath(),s.arc(b,y,x,0,7),s.fill(),s.strokeStyle="rgba(0,0,0,0.35)",s.lineWidth=1,s.beginPath(),s.moveTo(b-x,y),s.lineTo(b+x,y),s.moveTo(b,y-x),s.lineTo(b,y+x),s.stroke(),s.fillStyle="#d0201a",s.beginPath(),s.arc(b+this.spin.x*x*.8,y-this.spin.y*x*.8,Math.max(4,x*.16),0,7),s.fill(),s.fillStyle="#cfe3d4",s.font="700 11px GCSans,system-ui",s.textAlign="right",s.textBaseline="middle";
      let v=Math.abs(this.spin.y)<.15&&Math.abs(this.spin.x)<.15?"Centre":`${this.spin.y>.15?"Top":this.spin.y<-.15?"Screw":""}${Math.abs(this.spin.x)>.15?(this.spin.y>.15||this.spin.y<-.15?" + ":"")+(this.spin.x>0?"right":"left"):""}`;
      s.fillText(`Spin: ${v}`,b+x,y-x-10),s.globalAlpha=1
    }
    this.tray.forEach((x,b)=>this.ball(s,x,14+b*d*2.3+d,n-d-6,d*.8)),s.font="700 14px GCSans,system-ui",s.textBaseline="middle";
    if(this.speedMode){
      s.textAlign="left";s.fillStyle="#ffd25a";
      s.fillText(`SPEED CLEAR \xB7 ${this.speedClock.toFixed(1)}s \xB7 ${this.shotsTaken} shots`,12,15);
      s.textAlign="right";s.fillStyle="#9ee8c4";
      s.fillText(`${e.balls.filter(b=>!b.in&&b.id).length} / 15 left`,i-12,15)
    }else{
      let g=(x,b,y,w)=>{
        let M=this.group[x],v=this.turn===x&&!this.over;
        let vTag=v&&this.visits>1?" [2 SHOTS]":"";
        if(s.textAlign=w,s.fillStyle=v?"#ffd25a":"#cfe3d4",s.fillText(`${v?"\u25B6 ":""}${y}${vTag}${M?` \xB7 ${this.onBlack(x)?"on 8-ball":M+"s, "+this.mine(x).length+" left"}`:""}`,b,14),M&&!this.onBlack(x)){
          let E=this.mine(x).length;
          for(let T=0;T<E;T++){let k=w==="left"?b+6+T*13:b-6-T*13;s.fillStyle=Wgt[M],s.beginPath(),s.arc(k,30,5,0,7),s.fill()}
        }
      };
      g(0,12,this.h.me.short,"left");g(1,i-12,this.name,"right")
    }
    if(this.flash){
      let x=r-this.flash.t;
      if(x>(this.flash.big?3:1.45))this.flash=null;
      else{
        s.globalAlpha=Math.min(1,(this.flash.big?3.5:1.95)-x*1.3),s.font=`900 ${this.flash.big?34:22}px GCSans,system-ui`,s.textAlign="center",s.lineWidth=5,s.strokeStyle="#000";
        let b=h(Ni/2)-x*14;
        s.strokeText(this.flash.text,i/2,b),s.fillStyle=this.flash.good?"#ffd25a":"#ff7a6a",s.fillText(this.flash.text,i/2,b),s.globalAlpha=1
      }
    }
  }
},qgt=[["\u{1F352}",6,8],["\u{1F34B}",6,8],["\u{1F34A}",5,10],["\u{1F347}",5,12],["\u{1F514}",3,20],["BAR",2,40],["7",1,100],["\u2605",2,15]],S2e=qgt.flatMap(([o14,t])=>Array(t).fill(o14));
function cZt(o14){return o14[0]===o14[1]&&o14[1]===o14[2]?qgt.find(e=>e[0]===o14[0])[2]:o14.filter(e=>e==="\u{1F352}").length>=2?2:o14[0]===o14[1]&&o14[0]!=="\u2605"?1:0}
var hZt=[["\u{1F352}",4],["\u{1F34B}",4],["\u{1F34A}",4],["\u{1F347}",3],["\u{1F514}",2],["BAR",2],["7",1],["\u2605",2]];
function dZt(){
  return[0,1,2].map(o14=>{
    let t=97+o14*131,e=()=>(t=t*16807%2147483647)/2147483647,s=hZt.flatMap(([a,r])=>Array(r).fill(a));
    for(let a=s.length-1;a>0;a--){let r=Math.floor(e()*(a+1));[s[a],s[r]]=[s[r],s[a]]}
    let i=s.length,n=a=>s[a]===s[(a+1)%i]||s[a]===s[(a+i-1)%i];
    for(let a=0;a<200;a++){let r=a*7%i;if(!n(r))continue;let l=Math.floor(e()*i);[s[r],s[l]]=[s[l],s[r]]}
    return s
  })
}
function E8(o14,t,e,s,i){
  o14.save(),o14.translate(e,s),o14.scale(i/100,i/100),o14.lineJoin="round";
  let n=(r,l,c)=>{let h=o14.createRadialGradient(-12,-14,4,0,0,46);h.addColorStop(0,l),h.addColorStop(.5,r),h.addColorStop(1,"#000"),o14.fillStyle=h,c(),o14.fill(),o14.strokeStyle="rgba(0,0,0,0.55)",o14.lineWidth=3,o14.stroke()},
      a=(r,l,c)=>{o14.save(),o14.translate(r,l),o14.rotate(c),o14.fillStyle="#2f9a3a",o14.beginPath(),o14.ellipse(0,0,14,6,0,0,7),o14.fill(),o14.strokeStyle="#1b5a22",o14.lineWidth=2,o14.stroke(),o14.restore()};
  if(t==="\u{1F352}"){o14.strokeStyle="#4a7a2a",o14.lineWidth=4,o14.beginPath(),o14.moveTo(-16,10),o14.quadraticCurveTo(-8,-26,10,-36),o14.moveTo(18,14),o14.quadraticCurveTo(16,-14,10,-36),o14.stroke(),a(18,-34,-.4);for(let[r,l]of[[-18,20],[18,22]])o14.save(),o14.translate(r,l),n("#d8141c","#ff8a8a",()=>{o14.beginPath(),o14.arc(0,0,19,0,7)}),o14.restore()}
  else if(t==="\u{1F34B}")n("#f2d21a","#fff7a8",()=>{o14.beginPath(),o14.ellipse(0,0,38,27,-.25,0,7)}),o14.fillStyle="#e8c010",o14.beginPath(),o14.ellipse(36,-9,7,5,-.25,0,7),o14.ellipse(-36,9,6,4,-.25,0,7),o14.fill();
  else if(t==="\u{1F34A}"){n("#ff8a10","#ffd08a",()=>{o14.beginPath(),o14.arc(0,4,33,0,7)}),o14.fillStyle="rgba(0,0,0,0.18)";for(let r=0;r<30;r++)o14.fillRect(Math.cos(r*2.4)*22*(r%5/5+.2),4+Math.sin(r*2.4)*22*(r%5/5+.2),2,2);a(10,-30,-.5),o14.fillStyle="#5a3a1a",o14.fillRect(-2,-33,4,6)}
  else if(t==="\u{1F347}"){a(14,-34,-.3),o14.strokeStyle="#5a3a1a",o14.lineWidth=4,o14.beginPath(),o14.moveTo(0,-24),o14.lineTo(2,-38),o14.stroke();for(let[r,l]of[[-16,-14],[0,-16],[16,-14],[-8,0],[8,0],[-16,13],[16,13],[0,14],[-7,27],[7,27],[0,39]])o14.save(),o14.translate(r,l),n("#6a2aa8","#d0a0ff",()=>{o14.beginPath(),o14.arc(0,0,10,0,7)}),o14.restore()}
  else if(t==="\u{1F514}")n("#e8b41a","#fff1a0",()=>{o14.beginPath(),o14.moveTo(0,-36),o14.bezierCurveTo(24,-36,26,-6,30,18),o14.lineTo(36,26),o14.lineTo(-36,26),o14.lineTo(-30,18),o14.bezierCurveTo(-26,-6,-24,-36,0,-36),o14.closePath()}),o14.fillStyle="#b07a10",o14.beginPath(),o14.arc(0,32,8,0,7),o14.fill(),o14.fillStyle="#c89018",o14.fillRect(-5,-44,10,9);
  else if(t==="BAR")o14.fillStyle="#111",o14.strokeStyle="#d8b040",o14.lineWidth=4,o14.beginPath(),o14.roundRect(-44,-24,88,48,8),o14.fill(),o14.stroke(),o14.fillStyle="#fff",o14.font="900 34px Arial Black, GCSans,system-ui",o14.textAlign="center",o14.textBaseline="middle",o14.fillText("BAR",0,2);
  else if(t==="7"){o14.font="900 96px Arial Black, Impact, GCSans,system-ui",o14.textAlign="center",o14.textBaseline="middle",o14.lineWidth=10,o14.strokeStyle="#f2c230",o14.strokeText("7",0,4);let r=o14.createLinearGradient(0,-40,0,40);r.addColorStop(0,"#ff5a4a"),r.addColorStop(1,"#a8100a"),o14.fillStyle=r,o14.fillText("7",0,4)}
  else t==="\u2605"&&n("#f6c21a","#fff6c0",()=>{o14.beginPath();for(let r=0;r<10;r++){let l=r%2?17:40,c=-Math.PI/2+r*Math.PI/5;o14.lineTo(Math.cos(c)*l,Math.sin(c)*l+3)}o14.closePath()});
  o14.restore()
}
var Fm=8,utt=class{
  constructor(t){
    this.h=t,this.strips=dZt(),this.reels=this.strips.map((e,s)=>({pos:Math.floor(Math.random()*e.length),from:0,to:0,t0:0,t1:0,hold:false,spin:false,nudge:0})),
    this.mode="idle",this.stake=1,this.freeSpins=0,this.holds=false,this.nudges=0,this.trail=0,this.bank=0,
    this.lit=null,this.flashT=0,this.gamble=null,this.pot=6+Math.floor(Math.random()*5)*2,this.coinDrops=[],
    t.cv.onpointerdown=e=>{
      if(this.mode!=="idle"||!this.windowBox)return;
      let s=t.cv.getBoundingClientRect(),{x0:i,y0:n,bw:a,bh:r}=this.windowBox,l=e.clientX-s.left-i,c=e.clientY-s.top-n;
      if(l<0||l>=a||c<0||c>r)return;
      let h=Math.floor(l*3/a);
      this.nudges?this.nudge(h):this.holds&&this.hold(h)
    };
    this.ui();
    t.msg("\xA31/\xA32/\xA35 stake. 3-of-a-kind pays big; 3\xD7\u2605 triggers Free 2\xD7 Super Spins; skill-stop Gamble!")
  }
  stop(){this.mode==="win"&&this.bank>0&&(this.h.me.cash=He(this.h.me)+this.bank,this.bank=0)}
  cycleStake(){
    if(this.mode!=="idle")return;
    this.stake={1:2,2:5,5:1}[this.stake];
    this.sfx("tile",.18,1.9);this.ui();
    this.h.msg(`Stake set to ${dh(this.stake)} per spin \xB7 Jackpot 777 pays ${dh(100*this.stake)}!`)
  }
  hold(t){
    let e=this.reels[t];
    if(!e.hold&&this.reels.filter(s=>s.hold).length===2){this.h.msg("Leave one reel free to spin.");return}
    e.hold=!e.hold,this.sfx("tile",.17,1.8),this.ui()
  }
  line(t){let e=this.reels[t],s=this.strips[t];return s[(Math.round(e.pos)%s.length+s.length)%s.length]}
  sfx(t,e,s){this.h.G.audio?.tap?.(t,e,s)}
  spawnCoins(cnt=18){
    for(let k=0;k<cnt;k++)this.coinDrops.push({
      x:this.h.W*(.25+Math.random()*.5),y:-10-Math.random()*40,
      vx:(Math.random()-.5)*140,vy:120+Math.random()*180,r:8+Math.random()*5,rot:Math.random()*6,vr:(Math.random()-.5)*8
    })
  }
  ui(){
    let t=this.h,e=[];
    if(this.mode==="win"){
      e.push(["Collect "+dh(this.bank),()=>this.collect(),"big"]);
      if(this.bank>=2)e.push(["Take Half",()=>this.takeHalf()]);
      e.push(["Skill Gamble (2\xD7)",()=>this.startGamble(),"on"])
    }else if(this.mode==="gamble"){
      e.push(["STOP ON DOUBLE!",()=>this.stopGamble(),"big"])
    }else{
      let lbl=this.freeSpins>0?`FREE 2\xD7 SPIN (${this.freeSpins})`:`Spin \xB7 ${dh(this.stake)}`;
      e.push([lbl,()=>this.spin(),"big"]);
      if(this.mode==="idle"&&!this.freeSpins)e.push([`Stake: ${dh(this.stake)}`,()=>this.cycleStake()]);
      this.mode==="idle"&&this.holds&&this.reels.forEach((s,i)=>e.push([s.hold?`Held ${i+1}`:`Hold ${i+1}`,()=>this.hold(i),s.hold?"on":""]));
      this.mode==="idle"&&this.nudges>0&&this.reels.forEach((s,i)=>e.push([`Nudge ${i+1}`,()=>this.nudge(i),"on"]))
    }
    t.buttons(e)
  }
  spin(){
    if(this.mode!=="idle")return;
    let isFree=this.freeSpins>0;
    if(isFree)this.freeSpins--;
    else if(!Ga(this.h.me,this.stake)){this.h.G.hud?.toast?.("Not enough cash for that stake");return}
    this.wasFree=isFree;
    let t=performance.now()/1e3,e=this.holds;
    this.mode="spin",this.nudges=0,this.lit=null;
    this.reels.forEach((s,i)=>{
      if(e&&s.hold){s.spin=false;return}
      let n=this.strips[i],a=n.length,r=Math.floor(Math.random()*a);
      s.from=s.pos,s.to=Math.ceil(s.pos/a)*a+a*(2+i)+r,s.t0=t,s.t1=t+.85+i*.4,s.spin=true
    });
    this.holds=false,this.reels.forEach(s=>s.hold=false),this.sfx("wood",.25,.9),this.h.msg(isFree?"FREE 2\xD7 SUPER SPIN!":"Spinning\u2026"),this.ui()
  }
  nudge(t){
    if(this.mode!=="idle"||this.nudges<=0)return;
    let e=this.reels[t],s=performance.now()/1e3;
    e.from=e.pos,e.to=e.pos-1,e.t0=s,e.t1=s+.22,e.spin=true,e.nudge=1,this.nudges--,this.mode="spin",this.sfx("tile",.2,1.6),this.ui()
  }
  result(){
    let t=[0,1,2].map(a=>this.line(a)),e=cZt(t),s=t.filter(a=>a==="\u2605").length,i=this.reels.some(a=>a.nudge);
    this.reels.forEach(a=>a.nudge=0);
    let mult=this.stake*(this.wasFree?2:1);
    if(s===3){this.freeSpins+=5;this.h.tone("triangle",523,1046,.35,.11);this.spawnCoins(24)}
    else if(s){this.trail=Math.min(Fm,this.trail+s);this.sfx("tile",.3,2.6)}
    let n=e*mult;
    if(this.trail>=Fm){
      badge28("fruit");
      let potPay=this.pot*this.stake;
      n+=potPay;this.feature=performance.now()/1e3;this.trail=0;
      this.h.msg(`FEATURE POT! Paid ${dh(potPay)}!`);
      this.h.tone("triangle",587,1174,.4,.12);this.spawnCoins(30);
      this.pot=6+Math.floor(Math.random()*5)*2
    }
    if(n){
      this.bank=n,this.mode="win",
      this.lit=e?t[0]===t[1]&&t[1]===t[2]?t[0]:t.filter(a=>a==="\u{1F352}").length>=2?"cc":"pair":null,
      this.flashT=performance.now()/1e3;
      if(n>=20*this.stake)this.spawnCoins(26);
      (!this.feature||performance.now()/1e3-this.feature>.2)&&this.h.msg(`You win ${dh(n)}${s===3?" + 5 FREE 2\xD7 SPINS":""}! Collect, Take Half, or Skill Gamble.`);
      this.coins(Math.min(12,Math.ceil(n/this.stake)))
    }else{
      this.mode="idle";
      let a=Math.random();
      if(!i&&a<.2){this.nudges=1+Math.floor(Math.random()*3);this.h.msg(`${this.nudges} nudge${this.nudges>1?"s":""}: tap a reel to nudge it down.`)}
      else if(!i&&a<.48){this.holds=true;this.h.msg("Holds active: lock matching reels, then spin!")}
      else this.h.msg(this.nudges?`${this.nudges} nudge${this.nudges>1?"s":""} left.`:this.freeSpins?`${this.freeSpins} free 2\xD7 spins left!`:"No luck. Spin again?")
    }
    this.ui()
  }
  coins(t){for(let e=0;e<Math.min(12,2+t);e++)setTimeout(()=>this.sfx("tile",.16,2.8+Math.random()*.5),60+e*65)}
  collect(){
    this.mode==="win"&&(this.h.me.cash=He(this.h.me)+this.bank,this.h.msg(`Collected ${dh(this.bank)}.`),this.coins(this.bank),this.bank=0,this.mode="idle",this.lit=null,this.ui())
  }
  takeHalf(){
    if(this.mode!=="win"||this.bank<2)return;
    let half=Math.floor(this.bank/2);
    this.h.me.cash=He(this.h.me)+half;this.bank-=half;
    this.sfx("tile",.22,2.4);this.h.msg(`Banked ${dh(half)} \xB7 ${dh(this.bank)} left to gamble or collect.`);this.ui()
  }
  startGamble(){
    this.mode==="win"&&(this.mode="gamble",this.gamble={t0:performance.now()/1e3,rate:6.8},this.h.msg(`Skill Gamble ${dh(this.bank)}: hit STOP while DOUBLE is lit!`),this.ui())
  }
  stopGamble(){
    if(this.mode!=="gamble")return;
    // FIXED: Real skill-stop! Reads the actual live flashing lamp instead of a rigged coin flip!
    let now=performance.now()/1e3,litDouble=Math.floor((now-this.gamble.t0)*(this.gamble.rate||6.8))%2===1;
    this.gamble.res=litDouble,this.gamble.end=now;
    if(litDouble){
      this.bank*=2;this.mode="win";this.spawnCoins(16);
      this.h.tone("triangle",660,1320,.25,.1);
      this.h.msg(`DOUBLE! ${dh(this.bank)} in the bank \xB7 Collect, Take Half, or Gamble again!`);this.coins(5)
    }else{
      this.h.msg(`Missed! ${dh(this.bank)} gone.`);this.bank=0;this.mode="idle";this.sfx("wood",.3,.6)
    }
    this.ui()
  }
  frame(t){
    let e=this.h.ctx,{W:s,H:i}=this.h,n=performance.now()/1e3,dt=Math.min(.05,Math.max(0,n-(this._lt??n)));
    this._lt=n;
    if(this.mode==="spin"){
      let E=false;
      this.reels.forEach((T,k)=>{
        if(!T.spin)return;
        let S=Math.min(1,(n-T.t0)/(T.t1-T.t0)),
            _=T.nudge?1-(1-S)*(1-S):S<.12?S/.12*(S/.12)*.06:.06+.94*(1-Math.pow(1-(S-.12)/.88,3)),
            C=T.nudge?0:Math.sin(Math.min(1,Math.max(0,(n-T.t1)/.22))*Math.PI)*.18*(n>T.t1?1:0);
        T.pos=T.from+(T.to-T.from)*_-C;
        S>=1&&n-T.t1>.22?(T.pos=T.to,T.spin=false,this.sfx("wood",.28,1.25+k*.08)):E=true
      });
      E||(this.mode="idle",this.result())
    }
    e.fillStyle="#120a18",e.fillRect(0,0,s,i);
    let a=Math.min(s*.62,520,(i-40)*1.35),r=a*.5,l=(s-a)/2+Math.min(70,s*.08),c=Math.max(46,(i-r)/2+6);
    this.windowBox={x0:l,y0:c,bw:a,bh:r};
    let h={x:l-26,y:c-56,w:a+52,h:r+112},d=e.createLinearGradient(0,h.y,0,h.y+h.h);
    d.addColorStop(0,"#7a1a6a"),d.addColorStop(.5,"#3a0e52"),d.addColorStop(1,"#1a0828"),e.fillStyle=d,e.beginPath(),e.roundRect(h.x,h.y,h.w,h.h,18),e.fill();
    let u=34,f=this.mode==="win"||this.mode==="gamble"||this.freeSpins>0;
    for(let E=0;E<u;E++){
      let T=E/u,k=2*(h.w+h.h),S=T*k,[_,C]=S<h.w?[h.x+S,h.y]:S<h.w+h.h?[h.x+h.w,h.y+S-h.w]:S<2*h.w+h.h?[h.x+h.w-(S-h.w-h.h),h.y+h.h]:[h.x,h.y+h.h-(S-2*h.w-h.h)],R=f?Math.floor(n*8)%2===0:(Math.floor(n*10)+E)%6<2;
      e.fillStyle=R?E%2?"#ffe36a":"#ff6ad0":"#5a3a4a",e.beginPath(),e.arc(_,C,4.5,0,7),e.fill(),R&&(e.fillStyle="rgba(255,220,120,0.22)",e.beginPath(),e.arc(_,C,10,0,7),e.fill())
    }
    e.font=`900 ${Math.round(a*.056)}px Arial Black, GCSans,system-ui`,e.textAlign="center",e.textBaseline="middle",e.shadowColor="#ff4ad0",e.shadowBlur=16,e.fillStyle="#fff0fa",
    e.fillText(this.freeSpins>0?`SUPER SPINS \xB7 ${this.freeSpins} LEFT`:"CASH SPINNER",l+a/2,c-30),e.shadowBlur=0,
    e.fillStyle="#c8ccd2",e.beginPath(),e.roundRect(l-8,c-8,a+16,r+16,10),e.fill();
    let p=a/3,m=r/3;
    // Detect matching pair for subtle Hold hint
    let curSyms=[0,1,2].map(k=>this.line(k));
    this.reels.forEach((E,T)=>{
      let k=l+T*p+3,S=this.strips[T],_=S.length;
      e.save(),e.beginPath(),e.rect(k,c,p-6,r),e.clip(),e.fillStyle="#fbf6ea",e.fillRect(k,c,p-6,r);
      let C=Math.floor(E.pos),R=E.pos-C,B=E.spin&&!E.nudge?Math.min(1,Math.abs(E.to-E.from)/Math.max(.1,E.t1-E.t0)/40)*(1-Math.min(1,(n-E.t0)/(E.t1-E.t0))):0;
      for(let D=-2;D<=2;D++){
        let F=S[((C+D)%_+_)%_],N=c+r/2+(D-R)*m,I=1-Math.min(1,Math.abs(N-(c+r/2))/(r*.75))*.35;
        e.save(),e.translate(k+(p-6)/2,N),e.scale(1,I),e.globalAlpha=1-B*.55,E8(e,F,0,0,m*.78),B>.05&&(e.globalAlpha=B*.35,E8(e,F,0,-m*.25,m*.78),E8(e,F,0,m*.25,m*.78)),e.restore()
      }
      d=e.createLinearGradient(0,c,0,c+r),d.addColorStop(0,"rgba(0,0,0,0.55)"),d.addColorStop(.28,"rgba(0,0,0,0)"),d.addColorStop(.72,"rgba(0,0,0,0)"),d.addColorStop(1,"rgba(0,0,0,0.55)"),e.fillStyle=d,e.fillRect(k,c,p-6,r),e.fillStyle="rgba(255,255,255,0.10)",e.fillRect(k+6,c,10,r),e.restore();
      let pairHint=this.holds&&this.mode==="idle"&&curSyms.filter(x=>x===curSyms[T]).length>=2;
      if(this.mode==="idle"&&(this.holds||this.nudges)){
        e.save(),e.strokeStyle=E.hold?"#ffd25a":pairHint&&Math.floor(n*5)%2?"#8effb8":"#46dffe",e.lineWidth=E.hold?5:pairHint?3.5:2,e.strokeRect(k+1,c+1,p-8,r-2),e.restore()
      }
      E.hold?(e.fillStyle="#ffd25a",e.font="900 15px GCSans,system-ui",e.fillText("HELD",k+p/2,c+r+16)):this.nudges>0&&this.mode==="idle"&&(e.fillStyle="#7ae0ff",e.font="900 14px GCSans,system-ui",e.fillText("\u25BC NUDGE",k+p/2,c+r+16))
    });
    let A=f&&Math.floor(n*6)%2===0;
    e.strokeStyle=A?"#ffe36a":"#ff3a3a",e.lineWidth=A?5:3,e.beginPath(),e.moveTo(l-14,c+r/2),e.lineTo(l+a+14,c+r/2),e.stroke();
    for(let E of[l-14,l+a+14])e.fillStyle=e.strokeStyle,e.beginPath(),e.moveTo(E,c+r/2-8),e.lineTo(E+(E<l?10:-10),c+r/2),e.lineTo(E,c+r/2+8),e.fill();
    let g=(E,T,k,S)=>{e.fillStyle="#0a0606",e.beginPath(),e.roundRect(k,c+r+26,S,26,5),e.fill(),e.fillStyle="#ff3a2a",e.shadowColor="#ff3a2a",e.shadowBlur=8,e.font="700 16px ui-monospace, Menlo, monospace",e.textAlign="right",e.fillText(dh(T),k+S-8,c+r+40),e.shadowBlur=0,e.fillStyle="#e8c8e0",e.font="700 10px GCSans,system-ui",e.textAlign="left",e.fillText(E,k+6,c+r+40)};
    g("BANK",this.bank,l,a*.46),g("CASH",He(this.h.me),l+a*.54,a*.46);
    let x=[["7",100],["BAR",40],["\u{1F514}",20],["\u2605",15],["\u{1F347}",12],["\u{1F34A}",10],["\u{1F34B}",8],["\u{1F352}",8],["cc",2],["pair",1]],b=Math.max(6,h.x-Math.min(150,h.x-6)),y=h.x-b-8,w=Math.min(22,(h.h-10)/x.length);
    y>70&&x.forEach(([E,T],k)=>{
      let S=h.y+6+k*w,_=this.lit===E&&Math.floor(n*6)%2===0;
      e.fillStyle=_?"#ffe36a":k%2?"#24102e":"#2c1438",e.fillRect(b,S,y,w-2);
      let C=w*.8;
      if(E==="cc")E8(e,"\u{1F352}",b+C*.6,S+w/2-1,C),E8(e,"\u{1F352}",b+C*1.5,S+w/2-1,C);
      else if(E==="pair")e.fillStyle=_?"#2a0a20":"#e8c8e0",e.font=`700 ${Math.round(w*.5)}px GCSans,system-ui`,e.textAlign="left",e.fillText("any pair L+M",b+4,S+w/2);
      else for(let R=0;R<3;R++)E8(e,E,b+C*(.6+R*.95),S+w/2-1,C);
      e.fillStyle=_?"#2a0a20":"#ffe9a8",e.font=`800 ${Math.round(w*.6)}px GCSans,system-ui`,e.textAlign="right",e.fillText(dh(T*this.stake),b+y-4,S+w/2)
    });
    let M=h.x+h.w+14,v=Math.min(110,s-M-8);
    if(v>50){
      let E=Math.min(h.h,6+(Fm+1)*34);
      for(let T=0;T<=Fm;T++){
        let k=h.y+E-(T+1)*(E/(Fm+1)),S=T===Fm,_=S?this.trail>=Fm-1&&Math.floor(n*4)%2===0:T<this.trail;
        e.fillStyle=_?S?"#ffe36a":"#ff6ad0":"#3a1c40",e.beginPath(),e.roundRect(M,k+2,v,E/(Fm+1)-4,6),e.fill(),e.fillStyle=_?"#2a0a20":"#c8a8c0",e.font=`800 ${S?13:12}px GCSans,system-ui`,e.textAlign="center",e.fillText(S?`POT ${dh(this.pot*this.stake)}`:`\u2605 ${T+1}`,M+v/2,k+E/(Fm+1)/2)
      }
    }
    if(this.mode==="gamble"||this.gamble?.end&&n-this.gamble.end<1.2){
      let E=l+a/2,T=c+r/2,k=this.gamble,S=k.end?(k.res?1:0):Math.floor((n-k.t0)*(k.rate||6.8))%2;
      e.fillStyle="rgba(10,4,14,0.86)",e.beginPath(),e.roundRect(E-156,T-44,312,88,12),e.fill();
      [["NOTHING",-76,0],["DOUBLE",76,1]].forEach(([_,C,R])=>{
        let B=S===R;e.fillStyle=B?R?"#ffe36a":"#ff5a4a":"#3a2a3a",e.beginPath(),e.roundRect(E+C-68,T-28,136,56,8),e.fill(),e.fillStyle=B?"#1a0a14":"#9a8a9a",e.font="900 20px GCSans,system-ui",e.textAlign="center",e.fillText(_,E+C,T+2)
      })
    }
    // Animated falling gold coin shower on wins!
    for(let k=this.coinDrops.length-1;k>=0;k--){
      let cn=this.coinDrops[k];cn.x+=cn.vx*dt;cn.y+=cn.vy*dt;cn.vy+=420*dt;cn.rot+=cn.vr*dt;
      if(cn.y>i+20){this.coinDrops.splice(k,1);continue}
      e.save();e.translate(cn.x,cn.y);e.scale(Math.cos(cn.rot),1);
      e.fillStyle="#ffd84d";e.strokeStyle="#b87a00";e.lineWidth=2;
      e.beginPath();e.arc(0,0,cn.r,0,7);e.fill();e.stroke();e.restore()
    }
    if(this.feature&&n-this.feature<2.2){
      let E=n-this.feature;
      e.globalAlpha=Math.min(1,2.6-E),e.font=`900 ${Math.round(a*.09)}px Arial Black, GCSans,system-ui`,e.textAlign="center",e.lineWidth=8,e.strokeStyle="#3a0a30",e.strokeText("CASH POT!",l+a/2,c+r/2-E*10),e.fillStyle="#ffe36a",e.fillText("CASH POT!",l+a/2,c+r/2-E*10),e.globalAlpha=1
    }
  }
};
var uZt=o14=>()=>{o14|=0,o14=o14+1831565813|0;let t=Math.imul(o14^o14>>>15,1|o14);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296},mtt={hello:["Alright?","Hiya.","Morning!","You alright there?","Just shout if you need anything."],armed:["Okay, okay! Take it!","Please, don't shoot!","Alright! Here, it's all yours!","Don't hurt me!"],bare:["You're having a laugh.","I'm not giving you anything!","Get out of my shop!","I'm calling the police!"],wary:["We've already been done today.","Not again\u2026 the police are on their way.","There's nothing left in there!"]},Att=o14=>o14[Math.floor(Math.random()*o14.length)];function fZt(o14){let t=o14.items||[],e=[],s=(i,n)=>i>.45&&i<o14.W-.45&&n>.45&&n<o14.D-.45&&t.every(a=>{let r=Math.cos(a.rot||0),l=Math.sin(a.rot||0),c=i-a.x,h=n-a.y,d=c*r+h*l,u=-c*l+h*r;return Math.abs(d)>(a.w||0)/2+.22||Math.abs(u)>(a.d||0)/2+.22});return t.forEach((i,n)=>{if(!/^(gondola2?|chiller|freezer|fridge2)$/.test(i.type))return;let a=Math.cos(i.rot||0),r=Math.sin(i.rot||0);for(let l of i.type==="gondola2"?[1,-1]:[1]){let c=(i.d/2+.55)*l;for(let h=-i.w/2+.45;h<=i.w/2-.45+1e-6;h+=1.05){let d=i.x+h*a-c*r,u=i.y+h*r+c*a;