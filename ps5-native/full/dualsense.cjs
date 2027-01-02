// The DualSense in the game. The game already had trigger effects, recoil and a light for a DualSense on a computer, over WebHID; here the same calls reach the
// console's own controller functions (src/feel.hpp), with more in them: the engine, the road and every step in the grips, weapons that differ, and the speaker.
module.exports=src=>{
 const put=(from,to)=>{const n=src.split(from).length-1;if(n!==1)throw Error('dev-87 dualsense mismatch ('+n+'): '+from.slice(0,70));src=src.replace(from,()=>to)}
 put('P.haptics=new cP(P);','P.haptics=new cP(P);P.haptics.ds=new DualSense14(P);')
 put('function wKt(o14){',`const feel14=(()=>{let s={};try{s=JSON.parse(localStorage.getItem("green-county-interface-v1")||"{}")}catch{}globalThis.smooth14=s.smooth14!=="Off";return{trig:s.trig14||"On",grip:s.grip14||"Full",spk:s.spk14||"On"}})();
// The way to the controller's speaker, with its own volume
function padSend14(ctx){if(!ctx?.pad||feel14.spk==="Off")return null;const g=ctx.pad14||=(()=>{const n=ctx.createGain();n.connect(ctx.pad);return n})();g.gain.value=feel14.spk==="Quiet"?.4:1;return g}
let shots14;
// Magazines and bolts of the weapon in the player's hands are heard from the controller as well, and of a shot its sharp part
function padCopy14(G,ctx,buf,at,len,name,x,z){const me=G.brothers?.me,out=me&&Math.hypot(x-me.x,z-me.z)<1.6&&padSend14(ctx);if(!out)return;const shot=(shots14||=new Set(Object.values(fc).map(w=>w.fire?.sample))).has(name),s=ctx.createBufferSource(),g=ctx.createGain();let to=g;
 if(shot){const f=ctx.createBiquadFilter();f.type="highpass";f.frequency.value=1400;g.connect(f);f.connect(out);len=Math.min(len,.16);to=f}else g.connect(out);
 s.buffer=buf;g.gain.value=shot?.35:.9;if(shot){g.gain.setValueAtTime(.35,ctx.currentTime+.05);g.gain.linearRampToValueAtTime(0,ctx.currentTime+len)}s.connect(g);s.start(0,at,len);s.onended=()=>{s.disconnect();g.disconnect();to.disconnect()}}
class DualSense14{
 constructor(G){this.G=G;this.kickT=0;this.walk=0;this.side=1;this.gear=0;}
 get i(){return pad89.raw?.index??0}
 motors(){} // ordinary vibration goes the ordinary way
 kick(k){const w=this.weapon(),big=w?.pellets||w?.bolt||k>=.9;this.kickT=.07+k*.05;padHit(this.i,.45,.55+k*.75,big?52:78,big?150:70);padHit(this.i,.8,.4,210,18)}
 weapon(){const c=this.G.combat;try{return c?.weapon?.(this.G.brothers.active)}catch{return null}}
 light(c){padLight(this.i,c[0],c[1],c[2])}
 set(side,...v){padTrigger(this.i,side,...v)}
 // The game's names for what the two triggers do. Modes: 0 free, 1 push back, 2 a trigger that breaks, 3 shaking, 5 a slope
 triggers(r,l){this.r=r;this.l=l}
 apply(){const G=this.G;if(feel14.trig==="Off"||!this.r){this.set(0,0);this.set(1,0);return}
  const soft=feel14.trig==="Light",F=n=>soft?Math.max(1,Math.round(n*.5)):n,r=this.r,l=this.l,w=this.weapon(),st=G.combat?.status?.(),v=G.brothers.vehicleOf?.(G.brothers.me),ph=v?.ph;
  // left: the brake, aiming, or the rod
  if(l==="abs")this.set(0,3,1,F(5),22);else if(l==="brake")this.set(0,5,1,9,F(2),F(6));else if(l==="aim")this.set(0,1,2,F(w?.hold==="rifle"||w?.pellets||w?.bolt?4:2));else this.set(0,0);
  // right: the throttle, the gun, or the line
  if(r.startsWith("reel")){const n=+r[4];n>4?this.set(1,3,0,F(6),14):n?this.set(1,1,0,F(1+Math.round(n*1.5))):this.set(1,0)}
  else if(v&&r.startsWith("gas")){const red=ph?.red&&ph.rpm>ph.red*.97;red&&ph.thr>.5?this.set(1,3,4,F(3),38):(ph?.spinT||0)>.1||ph?.thr>.6&&(ph?.slip||0)>.45?this.set(1,3,3,F(3),26):this.set(1,5,1,9,1,F(1+Math.min(4,+r[3])))}
  else if(w&&!w.melee&&r!=="off"){const empty=st&&!st.reloading&&st.mag<=0;
   if(st?.reloading)this.set(1,0);else if(empty)this.set(1,1,5,1);else if(this.kickT>0)this.set(1,3,1,F(w.automatic?6:8),w.automatic?Math.round((w.rpm||720)/60):30);
   else if(w.pellets||w.bolt)this.set(1,2,4,7,F(8));else if(w.automatic)this.set(1,2,2,4,F(4));else this.set(1,2,3,6,F(w.hold==="rifle"?6:5))}
  else this.set(1,0)}
 // Every frame
 flush(){const G=this.G,me=G.brothers?.me;if(!me)return;const now=performance.now(),dt=Math.min(.1,(now-(this.at||now))/1000);this.at=now;
  const v=G.brothers.vehicleOf?.(me),ph=v?.ph,on=feel14.grip!=="Off"&&G.haptics.on,level=feel14.grip==="Light"?.5:1;let e=0,hz=40,road=0,skid=0;
  if(v&&on&&!G.paused){const sp=Math.abs(v.sp??v.v??0);
   if(ph&&ph.rpm){const k=Math.min(1,ph.rpm/(ph.red||6500)),two=v.model==="motorcycle"||v.model==="dirtbike";hz=Math.max(28,Math.min(190,ph.rpm/60*(two?1:1.4)));e=v.model==="ebike"?0:(two?.06:.035)+.1*k*(.35+.65*(ph.thr||0))}
   road=Math.min(1,sp/32)*(ph?.soft?.34:.1);skid=Math.max(0,Math.min(1,((ph?.slip||0)-.25)*1.4))*Math.min(1,sp/8)*.5;
   if(ph?.gear&&this.gear&&ph.gear!==this.gear&&sp>2)padHit(this.i,0,.32,95,45);this.gear=ph?.gear||0;this.x=null}
  else if(on&&!v){ // one foot after the other, and a landing
   const x=me.x,z=me.z,y=me.y;if(this.x!=null){const d=Math.hypot(x-this.x,z-this.z),s=d/Math.max(.001,dt);if(d<1.2){const air=!!(me.air||me.vy>1||me.vy<-1);if(!air)this.walk+=d;
     const step=s>5?1.15:s>2.6?.95:.72;if(s>.5&&this.walk>step){this.walk=0;this.side=-this.side;padHit(this.i,this.side*.8,me.crouch?.03:s>5?.2:s>2.6?.12:.06,s>5?70:90,s>5?34:24)}
     if(this.air&&!air)padHit(this.i,0,Math.min(.9,.2+Math.abs(this.vy||0)*.07),60,70);this.air=air;if(air)this.vy=me.vy}}this.x=x;this.z=z;this.y=y;this.gear=0}
  padFeel(this.i,e,hz,road,skid,level);this.apply()}
}
function wKt(o14){`)
 // one kind of thing twice: the plain vibration for a skid and for loose ground is in padFeel now
 put('b+y+w>.04&&this.rumble(b+w,y+w*.6,140)','this.ds instanceof DualSense14||b+y+w>.04&&this.rumble(b+w,y+w*.6,140)')
 // and a shot's pattern is in kick
 put('this.pattern(i),this.ds?.kick(s)','feel14.grip==="Light"&&this.pattern(i.slice(0,1)),this.ds?.kick(s)')
 put('let g=d.createBufferSource(),x=d.createGain(),b=d.createPanner();g.buffer=f,g.playbackRate.value=a*(.97+','padCopy14(this.G,d,f,p,m,t,e,i);let g=d.createBufferSource(),x=d.createGain(),b=d.createPanner();g.buffer=f,g.playbackRate.value=a*(.97+')
 // The phone rings in the hand
 put('i.connect(e.bus?.dialogue||e.master)','i.connect(e.bus?.dialogue||e.master),(()=>{const q=padSend14(s);if(q){const k=s.createGain();k.gain.value=2.4;i.connect(k);k.connect(q)}})()')
 // Settings
 put('M=>this.settings.invert=M),','M=>this.settings.invert=M),t14=[["trig14","trig","Trigger resistance",["On","Light","Off"]],["grip14","grip","Haptic feedback",["Full","Light","Off"]],["spk14","spk","Controller speaker",["On","Quiet","Off"]]].map(([key,k,label,all])=>f(key,label,all,()=>this.settings[key]||all[0],M=>{this.settings[key]=feel14[k]=M})),s14=f("smooth14","Extra pictures for smoother motion",["On","Off"],()=>this.settings.smooth14||"On",M=>{this.settings.smooth14=M;globalThis.smooth14=M!=="Off"}).parentNode.dataset.rg="smooth14",')
 return src}
