  // A suspended mobile network can keep a socket open after replies stop.
  retry83(w){
    if(!w||w!==this.ws||this.st==="off")return;
    this.ws=null;clearInterval(this.pt);clearTimeout(this.hello83);
    try{w.close(4000,"timeout")}catch{}
    this.later()
  }
  ping(){
    if(!this.up)return;
    const now=performance.now();
    if(now-this.reply83>15500)return this.retry83(this.ws);
    this.say({t:"ping",c:Math.round(now*10)/10})
  }
  label83(){
    if(!this.best.length)return "Online";
    return (this.rtt>200||this.jitter83>80?"Unstable · ":"Online · ")+Math.round(this.rtt)+" ms"
  }
  status83(){
    const el=this.N.ui?.el?.querySelector?.("header .s_on");
    if(el&&this.up)el.textContent=this.label83()
  }
  again83(){
    if(this.st!=="wait"&&this.st!=="calling")return;
    clearTimeout(this.tm);clearTimeout(this.hello83);
    const w=this.ws;this.ws=null;
    try{w?.close()}catch{}
    this.go()
  }
