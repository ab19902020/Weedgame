# drivers with a character: boy racers, Sunday drivers, overtaking, horns and shouting (drive58.js)
A='app.js'
before(A,'function kft(o14){o14.geo.setIndex(null)',src('drive58.js'))
rep(A,'t.wanderP=e()*6.283}spawnAt(','t.wanderP=e()*6.283,driver58(this,t)}spawnAt(')
rep(A,'N!=null&&N!==t.lane&&this.changeLane(t,N,s)}let x=','N!=null&&N!==t.lane&&this.changeLane(t,N,s)}pass58(this,t,e,s,c,h,l,p);let x=')
rep(A,'let M=c,v=d;if(t.leadObj=','if(t.sig58&&(t.sig58[1]-=e)>0)t.ind=t.sig58[0];let M=c,v=d;if(t.leadObj=')
rep(A,'if(P.traffic.update(o14,P.focus,$o),','if(P.traffic.update(o14,P.focus,$o),road58(o14),')
# another driver's horn: its own note, let go after a moment
rep(A,'horn(t,e,s=null){let i=','honk58(t,e,n=.3){const A=this.ctx;if(!this.on||!A||!this.wbank||!W3.sustain?.horn)return;const i=(this.G.tiles.terrain(t,e)??this.G.brothers.me.y)+.8,[a,,r,l]=W3.sustain.horn,h=A.createBufferSource(),d=A.createGain(),u=A.createPanner();h.buffer=this.wbank;h.loop=true;h.loopStart=r;h.loopEnd=l;h.playbackRate.value=.86+Math.random()*.34;const v=.5*F8(W3.sustain.horn),T=A.currentTime;d.gain.setValueAtTime(v,T);d.gain.setValueAtTime(v,T+n);d.gain.linearRampToValueAtTime(0,T+n+.05);u.refDistance=6;this.setPos(u,t,i,e);h.connect(d);d.connect(u);u.connect(this.engineBus);h.start(0,a);h.stop(T+n+.08);h.onended=()=>{h.disconnect(),d.disconnect(),u.disconnect()}}horn(t,e,s=null){let i=')
