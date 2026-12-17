  stop43(){
    ++this.seq43;
    if(this.live43){try{this.live43.stop()}catch{}this.live43=null}
    if(this.native43){this.native43=false;this.speak("")}
    this.until=0;this.rank43=0
  }
  call43(key,rank=1,follow=null){
    const now=performance.now(),ctx=this.ctx,bank=this.bank43;
    if(!this.voice||!bank[key]||this.mix43?.on===false)return;
    if(now<this.until&&rank<=this.rank43&&rank<5)return;
    if(now<(this.repeat43[key]||0)&&rank<4)return;
    this.stop43();
    const choices=bank[key],index=((this.pick43[key]??Math.floor(Math.random()*choices.length))+1)%choices.length;
    this.pick43[key]=index;
    const [id,line]=choices[index],token=this.seq43;
    this.rank43=rank;this.until=now+3000;
    this.repeat43[key]=now+(rank===1?18000:choices.length===1?10000:3200);
    const current=()=>token===this.seq43&&this.voice&&this.mix43?.on!==false;
    const fallback=()=>{if(current()&&rank>=3){this.native43=true;this.speak(line)}};
    if(!ctx)return fallback();
    if(!this.memo43.has(id)){
      const job=fetch('audio/gantry/'+id+'.mp3').then(r=>{if(!r.ok)throw Error(id);return r.arrayBuffer()}).then(buf=>ctx.decodeAudioData(buf));
      this.memo43.set(id,job);
      if(this.memo43.size>12)this.memo43.delete(this.memo43.keys().next().value)
    }
    this.memo43.get(id).then(buffer=>{
      if(!current()||performance.now()-now>(rank<3?650:2600))return;
      const src=ctx.createBufferSource(),gain=ctx.createGain();
      src.buffer=buffer;gain.gain.value=.91;
      src.connect(gain);gain.connect(this.mix43?.bus?.dialogue||this.mix43?.master||this.bus||ctx.destination);
      this.live43=src;
      this.until=performance.now()+buffer.duration*1000+(rank===1?4200:rank>=4?1400:360);
      src.onended=()=>{
        src.disconnect();gain.disconnect();
        if(!current())return;
        this.live43=null;
        if(follow&&bank[follow]){this.until=0;this.call43(follow,4)}
      };
      src.start()
    }).catch(()=>{this.memo43.delete(id);fallback()})
  }
  minute43(m){
    if(!m||m.over||m.goal||m.wait>0||!this.voice)return;
    const minute=Math.floor(m.time/m.duration*45)+(m.half-1)*45;
    if(minute===this.minuteSeen43)return;
    this.minuteSeen43=minute;
    const [h,a]=m.score;
    if(minute===45&&m.half===2)this.call43("second",3);
    else if(minute===30&&!h&&!a)this.call43("quiet",1);
    else if(minute===42&&h!==a)this.call43(h>a?"ahead":"behind",1);
    else if(minute===85&&Math.abs(h-a)<=1)this.call43(h===a?"last":"pressure",1);
    else if(minute===89)this.call43("onemin",1)
  }
  describe43(event,m){
    if(!m||!this.voice)return;
    const [h,a]=m.score;
    if(event==="Goal"){
      const rec=m.goalLog?.at(-1)||{},kind=rec.kind||"";
      const key=h===a?"level":rec.min>=85&&Math.abs(h-a)===1?"late":
        rec.name==="Calvin"?"cal":/header/i.test(kind)?"headergoal":/volley/i.test(kind)?"volleygoal":
        m.scoring?"away":"home";
      return this.call43(key,5,h<3&&a<3?"goal"+h+a:null)
    }
    if(event==="Full time")return this.call43(h===a?"draw":h>a?"win":"loss",6);
    if(event.startsWith("Half time"))return this.call43("half",5);
    if(event==="Pass"){
      if(performance.now()<this.until||Math.random()>.26)return;
      let x=(m.target?.x??m.b.x)*m.dir(m.last?.team??0);
      return this.call43(x>32?"danger":x< -18?"back":"pass",1)
    }
    if(event==="Shot"){
      const player=m.last&&m.playerName(m.last);
      const idx=["Calvin","Messi","Ronaldo","Haaland","Salah","Mbappé","Bellingham","Bruno Fernandes","Vinícius Jr","De Bruyne"].indexOf(player);
      return this.call43(idx>=0?"name"+idx:"shot",2)
    }
    const cue={"Kick off":"kick",Saved:"save","Off the woodwork":"post",Corner:"corner",Penalty:"pen",Offside:"off","Free kick":"free","Into the box":"cross",Tackle:"tackle",Header:"head",Volley:"volley","Half-volley":"volley","Throw in":"throw","Goal kick":"gk"}[event];
    if(cue)this.call43(cue,["kick","pen"].includes(cue)?4:["post","save","off"].includes(cue)?3:["tackle","throw","gk"].includes(cue)?1:2)
  }
