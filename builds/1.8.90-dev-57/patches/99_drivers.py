# drivers with a character: boy racers, Sunday drivers, overtaking, horns and shouting (drive58.js)
A='app.js'
before(A,'function kft(o14){o14.geo.setIndex(null)',src('drive58.js'))
rep(A,'t.wanderP=e()*6.283}spawnAt(','t.wanderP=e()*6.283,driver58(this,t)}spawnAt(')
rep(A,'N!=null&&N!==t.lane&&this.changeLane(t,N,s)}let x=','N!=null&&N!==t.lane&&this.changeLane(t,N,s)}pass58(this,t,e,s,c,h,l,p);let x=')
rep(A,'let M=c,v=d;if(t.leadObj=','if(t.sig58&&(t.sig58[1]-=e)>0)t.ind=t.sig58[0];let M=c,v=d;if(t.leadObj=')
rep(A,'if(P.traffic.update(o14,P.focus,$o),','if(P.traffic.update(o14,P.focus,$o),road58(o14),')
# another driver's horn: its own note, let go after a moment
rep(A,'horn(t,e,s=null){let i=','honk58(t,e,n=.3){const A=this.ctx;if(!this.on||!A||!this.wbank||!W3.sustain?.horn)return;const i=(this.G.tiles.terrain(t,e)??this.G.brothers.me.y)+.8,[a,,r,l]=W3.sustain.horn,h=A.createBufferSource(),d=A.createGain(),u=A.createPanner();h.buffer=this.wbank;h.loop=true;h.loopStart=r;h.loopEnd=l;h.playbackRate.value=.86+Math.random()*.34;const v=.5*F8(W3.sustain.horn),T=A.currentTime;d.gain.setValueAtTime(v,T);d.gain.setValueAtTime(v,T+n);d.gain.linearRampToValueAtTime(0,T+n+.05);u.refDistance=6;this.setPos(u,t,i,e);h.connect(d);d.connect(u);u.connect(this.engineBus);h.start(0,a);h.stop(T+n+.08);h.onended=()=>{h.disconnect(),d.disconnect(),u.disconnect()}}horn(t,e,s=null){let i=')
# cars go round a car left in the road (yours too) instead of queueing for ever
rep(A,'tryPass(t,e){let s=this.net,i=t.h>>1;','tryPass(t,e){if(around58(this,t,e))return;let s=this.net,i=t.h>>1;')
rep(A,'t.status==="onscene"||t.atStop):false}drive(','t.status==="onscene"||t.atStop||t.player&&Math.abs(t.sp||0)<.3):false}drive(')
rep(A,'m.r=n.def.L/2,m.v=Math.abs(n.sp||0)):(m.x=s.x,m.z=s.z,m.r=.5,m.v=0)','m.r=n.def.L/2,m.b58=n,m.v=Math.abs(n.sp||0)):(m.x=s.x,m.z=s.z,m.r=.5,m.b58=null,m.v=0)')
rep(A,'if(O>0&&Math.abs(Y)<(L.r||1)+1.1){','if(O>0&&Math.abs(Y)<(L.b58?half58(L.b58,t.heading):L.r||1)+(t.around58?.95:1.1)){')
rep(A,'Y=v.parked?.14:.34,j=h*.5+O+Y;','Y=v.parked?.14:t.around58?.1:.34,j=h*.5+O+Y;')
rep(A,'Math.atan2(-t.latV,Math.max(2.5,t.v)):0),d=this.net.len[t.h>>1]-t.s','Math.atan2(-t.latV,Math.max(2.5,t.v)):t.around58&&t.latV?Math.atan2(-t.latV,2.2):0),d=this.net.len[t.h>>1]-t.s')
rep(A,'if(p>30&&(t.stopped=false),','if(t.around58){l=Math.min(l,5);t.passing||(t.around58=false)}if(p>30&&(t.stopped=false),')
# once out, stay out until clear of it
rep(A,'(c>18&&t.s>(t.passUntil??-1e9)||t.passT>7)&&(','(t.around58?t.s>t.passUntil||t.passT>60:c>18&&t.s>(t.passUntil??-1e9)||t.passT>7)&&(')
# a car already beside something in the road drives on past it
rep(A,'let j=O-t.len/2-(L.r||1);j<c&&(','let j=O-t.len/2-(L.r||1);j<c&&(!L.b58||j>-t.len*.65)&&(')
# no pair of cars waits for each other for ever
rep(A,'if(v===t||v.dead||v.hidden||v.raceHidden||Math.abs(x-(v.y||0))>2.4)continue;let E=v.x-t.x','if(v===t||v.dead||v.hidden||v.raceHidden||Math.abs(x-(v.y||0))>2.4||t.go58>this.clock&&t.ring58.includes(v))continue;let E=v.x-t.x')
rep(A,'if(t.around58){l=Math.min(l,5);','if(t.go58>this.clock)l=Math.min(l,2.6);if(t.around58){l=Math.min(l,5);')
rep(A,'this.retiring?.size&&this.retireTick(t,e,s),this.spawnTimer-=t','ties58(this,t),this.retiring?.size&&this.retireTick(t,e,s),this.spawnTimer-=t')
# a green lasts at most 18 s while anybody else is waiting, so nobody sits at a red for two minutes
rep(A,'n=e.timer>s.green*jjt;(i||n)','n=e.timer>Math.min(18,s.green*jjt);(i||n)')
