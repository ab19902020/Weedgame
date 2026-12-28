// 1.9.05: PlayStack 5, the games console in the living room (made by tv/code/join.sh from its parts)
const{Stack72,Seat72}=(()=>{
// ---------------------------------------------------------------- the kit every game on the console uses
const TW=1280,TH=720,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b=0)=>b+(a-b)*Math.random(),pick=a=>a[Math.random()*a.length|0],TAU=Math.PI*2;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const seeded=n=>()=>{n|=0;n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// ---- what is saved: one small book, never anything of the open world ----
const Book={key:'rtc_stack72',d:null,
 load(){if(this.d)return this.d;let d=null;try{d=JSON.parse(localStorage.getItem(this.key))}catch{}this.d=d&&typeof d==='object'&&!Array.isArray(d)?d:{};const o=this.d;for(const k of['games','tro','set'])if(!o[k]||typeof o[k]!=='object')o[k]={};return o},
 save(){try{localStorage.setItem(this.key,JSON.stringify(this.d))}catch{}},
 of(g){const G=this.load().games;return G[g]||={}},
 get set(){return this.load().set}};
// ---- controllers, touch and keys. A device is one pair of hands: 't' = touch and keys, 'p0'..'p3' = controllers ----
const B={X:0,O:1,S:2,T:3,L1:4,R1:5,L2:6,R2:7,SH:8,OP:9,L3:10,R3:11,U:12,D:13,L:14,R:15,PS:16,TP:17};
const blank=()=>({x:0,y:0,rx:0,ry:0,l2:0,r2:0,b:new Uint8Array(18),hit:new Uint8Array(18),up:new Uint8Array(18),on:false});
class Input72{
 constructor(){this.dev={t:blank(),p0:blank(),p1:blank(),p2:blank(),p3:blank()};this.players=[['t','p0','p1','p2','p3']];this.keys=new Set;this.hot=new Set;this.touch={x:0,y:0,b:new Uint8Array(18),l:new Uint8Array(18)};this.last='t';this.at=0;this.pads=[];this.eat=0;
  this.kd=e=>{if(/^(input|textarea)$/i.test(e.target?.tagName||''))return;const k=e.key.toLowerCase();if(this.map[k]!=null||this.mv[k]){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){this.keys.add(k);this.hot.add(k);this.last='t';this.at=performance.now();this.kb=true}}};
  this.ku=e=>{const k=e.key.toLowerCase();if(this.keys.delete(k))e.stopImmediatePropagation()};this.bl=()=>{this.keys.clear();this.touch.b.fill(0);this.touch.x=this.touch.y=0};
  this.map={' ':B.X,enter:B.X,escape:B.O,backspace:B.O,e:B.S,q:B.O,r:B.T,f:B.T,shift:B.R2,c:B.L1,v:B.R1,p:B.OP,h:B.PS,j:B.X,k:B.O,u:B.S,i:B.T};
  this.mv={w:[0,-1],a:[-1,0],s:[0,1],d:[1,0],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]}}
 on(){addEventListener('keydown',this.kd,true);addEventListener('keyup',this.ku,true);addEventListener('blur',this.bl)}
 off(){removeEventListener('keydown',this.kd,true);removeEventListener('keyup',this.ku,true);removeEventListener('blur',this.bl);this.bl()}
 // each controller the phone knows, in the standard order whatever make it is (the game's own table of makes and the player's own changes count here as well)
 raw(){let L=[];try{L=[...navigator.getGamepads?.()||[]].filter(p=>p&&p.connected&&p.buttons.length>=4&&(p.mapping==='standard'||p.axes.length>=2))}catch{}return L.slice(0,4)}
 pad(p,o){const P=typeof pad89==='undefined'?null:pad89,v=new Float32Array(18),L=P?P.layout(p)||0:0,d=P?.of(p.id)||{};
  for(let i=0;i<18;i++){if(L&&L.b)v[i]=P.val(p,L.b[i]);else{const b=p.buttons[i];v[i]=b?b.value||(b.pressed?1:0):0}}
  const n=o.b;n.fill(0);o.l2=o.r2=0;for(let i=0;i<18;i++){let t=d.map&&d.map[i]!=null?d.map[i]:i;if(d.sho)t=t===4?6:t===6?4:t===5?7:t===7?5:t;if(d.abx)t=t===0?1:t===1?0:t===2?3:t===3?2:t;if(v[i]>.35)n[t]=1;if(t===6)o.l2=Math.max(o.l2,v[i]);if(t===7)o.r2=Math.max(o.r2,v[i])}
  const a=[0,1,2,3].map(i=>{const s=L&&L.a?L.a[i]:null;const q=s?(p.axes[s[0]]||0)*s[1]:p.axes[i]||0;return Number.isFinite(q)?clamp(q,-1,1):0});if(d.stk)a.push(...a.splice(0,2));
  const dz=(x,y)=>{const m=Math.hypot(x,y);if(m<.16)return[0,0];const k=Math.min(1,(m-.16)/.78)/m;return[x*k,y*k]};[o.x,o.y]=dz(a[0],a[1]);[o.rx,o.ry]=dz(a[2],a[3])}
 poll(){const D=this.dev,old={};for(const k in D)old[k]=D[k].b.slice();const L=this.raw();this.pads=L;
  for(let i=0;i<4;i++){const o=D['p'+i],p=L[i];o.on=!!p;if(p){this.pad(p,o);if(o.b.some(Boolean)||Math.hypot(o.x,o.y)>.3){this.last='p'+i;this.at=performance.now()}}else{o.b.fill(0);o.x=o.y=o.rx=o.ry=o.l2=o.r2=0}}
  const t=D.t;t.on=true;for(let i=0;i<18;i++){t.b[i]=this.touch.b[i]|this.touch.l[i];this.touch.l[i]=0}t.x=this.touch.x;t.y=this.touch.y;let kx=0,ky=0;for(const k of new Set([...this.keys,...this.hot])){const m=this.mv[k];if(m){kx+=m[0];ky+=m[1]}const b=this.map[k];if(b!=null)t.b[b]=1}this.hot.clear();if(kx||ky){const m=Math.hypot(kx,ky);t.x=kx/m;t.y=ky/m}t.l2=t.b[6];t.r2=t.b[7];
  for(const k in D){const o=D[k];if(o.b[B.L])o.x=-1;if(o.b[B.R])o.x=1;if(o.b[B.U])o.y=-1;if(o.b[B.D])o.y=1;if(this.eat>0&&k!=='z'){if(o.b.some(Boolean))old[k]=o.b.slice()}for(let i=0;i<18;i++){o.hit[i]=o.b[i]&&!old[k][i]?1:0;o.up[i]=!o.b[i]&&old[k][i]?1:0}}
  if(this.eat>0)this.eat--}
 // what player n is doing, all of his devices together
 get(n){const o=(this.out||=[])[n]||(this.out[n]=blank());o.b.fill(0);o.hit.fill(0);o.up.fill(0);o.x=o.y=o.rx=o.ry=o.l2=o.r2=0;o.on=false;for(const k of this.players[n]||[]){const d=this.dev[k];if(!d.on)continue;o.on=true;if(Math.hypot(d.x,d.y)>Math.hypot(o.x,o.y)){o.x=d.x;o.y=d.y}if(Math.hypot(d.rx,d.ry)>Math.hypot(o.rx,o.ry)){o.rx=d.rx;o.ry=d.ry}o.l2=Math.max(o.l2,d.l2);o.r2=Math.max(o.r2,d.r2);for(let i=0;i<18;i++){o.b[i]|=d.b[i];o.hit[i]|=d.hit[i];o.up[i]|=d.up[i]}}return o}
 any(b){for(const k in this.dev)if(this.dev[k].hit[b])return k;return null}
 all(){this.players=[['t','p0','p1','p2','p3']]}
 get padNow(){return this.last!=='t'&&this.dev[this.last]?.on}
 rumble(n,strong=.5,ms=120){if(Book.set.shake===false)return;for(const k of this.players[n]||[]){if(k==='t'){if(this.last==='t'&&!this.kb)try{navigator.vibrate?.(Math.min(60,ms*strong))}catch{}}else{const p=this.pads[+k[1]];try{p?.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:strong,weakMagnitude:strong*.7})?.catch?.(()=>{})}catch{}}}}
}
// ---- sound: through the game's own mixer, so the phone's volume settings hold ----
class Sound72{
 constructor(audio){const c=this.ctx=audio?.ctx||null;this.ok=!!c;if(!c)return;this.main=c.createGain();this.main.gain.value=1;this.lim=c.createDynamicsCompressor();this.lim.threshold.value=-10;this.lim.ratio.value=6;this.lim.attack.value=.003;this.lim.release.value=.18;this.main.connect(this.lim);this.lim.connect(audio.master||c.destination);
  this.fx=c.createGain();this.mu=c.createGain();this.fx.connect(this.main);this.mu.connect(this.main);const n=c.sampleRate*2|0,b=this.nb=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  // a small room, so nothing sounds bone dry
  const r=c.sampleRate*1.1|0,ib=c.createBuffer(2,r,c.sampleRate);for(let k=0;k<2;k++){const q=ib.getChannelData(k);for(let i=0;i<r;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/r,3.2)}this.rev=c.createConvolver();this.rev.buffer=ib;this.rg=c.createGain();this.rg.gain.value=.22;this.rev.connect(this.rg);this.rg.connect(this.main);this.levels()}
 levels(){if(!this.ok)return;const s=Book.set;this.fx.gain.value=(s.fx??.8)*.9;this.mu.gain.value=(s.music??.6)*.55}
 get t(){return this.ctx.currentTime}
 env(g,t,a,v,d){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
 tone(f,type='sine',d=.15,v=.1,to=0,at=0,o={}){if(!this.ok)return;const c=this.ctx,t=this.t+at,s=c.createOscillator(),g=c.createGain();s.type=type;s.frequency.setValueAtTime(Math.max(1,f),t);if(to)s.frequency.exponentialRampToValueAtTime(Math.max(1,to),t+d);this.env(g,t,o.a??.004,v,d);s.connect(g);this.way(g,o);s.start(t);s.stop(t+d+(o.a??.004)+.03);s.onended=()=>g.disconnect()}
 way(g,o){let n=g;if(o.pan!=null&&this.ctx.createStereoPanner){const p=this.ctx.createStereoPanner();p.pan.value=clamp(o.pan,-1,1);g.connect(p);n=p}n.connect(o.to||this.fx);if(o.wet){const w=this.ctx.createGain();w.gain.value=o.wet;n.connect(w);w.connect(this.rev)}}
 noise(d=.2,v=.2,type='lowpass',f=1200,to=0,q=.7,at=0,o={}){if(!this.ok)return;const c=this.ctx,t=this.t+at,s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);this.env(g,t,o.a??.003,v,d);s.connect(b);b.connect(g);this.way(g,o);s.start(t,Math.random()*1.2);s.stop(t+d+(o.a??.003)+.03);s.onended=()=>g.disconnect()}
 // a sound that stays: returns {g,f,s,stop}
 loop(kind,o={}){if(!this.ok)return{set(){},stop(){}};const c=this.ctx,g=c.createGain(),f=c.createBiquadFilter();g.gain.value=0;f.type=o.type||'lowpass';f.frequency.value=o.f||900;f.Q.value=o.q??.7;f.connect(g);g.connect(o.to||this.fx);let S=[];if(kind==='noise'){const s=c.createBufferSource();s.buffer=this.nb;s.loop=true;s.connect(f);s.start(0,Math.random());S=[s]}else S=kind.map(([type,ratio,v])=>{const s=c.createOscillator(),k=c.createGain();s.type=type;s.r9=ratio;k.gain.value=v;s.connect(k);k.connect(f);s.start();return s});
  return{g,f,S,set:(v,hz,cut)=>{const t=c.currentTime;g.gain.setTargetAtTime(v,t,.05);if(hz)for(const s of S)s.frequency?.setTargetAtTime(hz*s.r9,t,.03);if(cut)f.frequency.setTargetAtTime(cut,t,.05)},stop:()=>{try{g.gain.setTargetAtTime(0,c.currentTime,.05);for(const s of S)s.stop(c.currentTime+.4)}catch{}setTimeout(()=>g.disconnect(),700)}}}
 ui(k='move'){if(k==='move')this.tone(520,'sine',.06,.06,700);else if(k==='ok'){this.tone(660,'sine',.09,.09,990);this.tone(1320,'sine',.12,.04,0,.05)}else if(k==='back')this.tone(620,'sine',.1,.07,330);else if(k==='no')this.tone(160,'square',.12,.05,120);else if(k==='tick')this.tone(880,'square',.04,.03);else if(k==='trophy'){[784,988,1175,1568].forEach((f,i)=>this.tone(f,'triangle',.5,.09,0,i*.09,{wet:.6}));this.tone(3136,'sine',.7,.03,0,.36,{wet:.8})}}
 // ---- music: patterns of notes, played a little ahead of time ----
 play(tune,o={}){if(!this.ok||this.tune===tune&&!o.force)return;this.stop(.25);if(!tune)return;this.tune=tune;this.step=0;this.next=this.t+.08;this.bpm=tune.bpm;const g=this.tg=this.ctx.createGain();g.gain.value=.0001;g.gain.linearRampToValueAtTime(o.v??1,this.t+.4);g.connect(this.mu);this.tim=setInterval(()=>this.ahead(),40)}
 stop(f=.4){clearInterval(this.tim);this.tim=0;this.tune=null;const g=this.tg;this.tg=null;if(g){try{g.gain.cancelScheduledValues(this.t);g.gain.setTargetAtTime(0,this.t,f/3)}catch{}setTimeout(()=>g.disconnect(),f*1000+900)}}
 duck(v){if(this.tg)this.tg.gain.setTargetAtTime(v,this.t,.12)}
 ahead(){const T=this.tune;if(!T||this.ctx.state!=='running'){if(this.ctx)this.next=Math.max(this.next||0,this.t+.05);return}if(this.next<this.t-.3)this.next=this.t+.05;while(this.next<this.t+.16){const s=this.step++,sw=T.swing&&s%2?T.swing*15/this.bpm:0;for(const v of T.v)this.note(v,s,this.next+sw);this.next+=15/this.bpm}}
 note(v,s,t){const bar=Math.floor(s/16),ord=v.o,p=v.p[ord?ord[bar%ord.length]:bar%v.p.length];if(!p)return;const x=p[s%p.length];if(!x||x===0)return;const c=this.ctx,out=this.tg;if(!out)return;
  if(v.k==='kick'){const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);this.env(g,t,.002,v.v*x,.18);o.connect(g);g.connect(out);o.start(t);o.stop(t+.25);return}
  if(v.k==='snare'||v.k==='hat'||v.k==='clap'){const n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();n.buffer=this.nb;b.type=v.k==='hat'?'highpass':'bandpass';b.frequency.value=v.k==='hat'?8200:v.k==='clap'?1500:2100;b.Q.value=.6;this.env(g,t,.001,v.v*x,v.k==='hat'?(x>1?.14:.035):.13);n.connect(b);b.connect(g);g.connect(out);n.start(t,Math.random());n.stop(t+.25);if(v.k==='snare'){const o=c.createOscillator(),q=c.createGain();o.frequency.setValueAtTime(230,t);o.frequency.exponentialRampToValueAtTime(140,t+.08);this.env(q,t,.001,v.v*.6*x,.08);o.connect(q);q.connect(out);o.start(t);o.stop(t+.12)}return}
  const len=(v.l||1)*15/this.bpm,N=Array.isArray(x)?x:[x];for(const m of N){const f=440*Math.pow(2,(m+(v.t||0)-69)/12),g=c.createGain(),b=c.createBiquadFilter();b.type='lowpass';b.Q.value=v.q||1;b.frequency.setValueAtTime(v.f||3000,t);if(v.fe)b.frequency.exponentialRampToValueAtTime(v.fe,t+len);this.env(g,t,v.a||.004,v.v/Math.sqrt(N.length),len*(v.r||1));b.connect(g);g.connect(out);if(v.w9){const w=c.createGain();w.gain.value=v.w9;g.connect(w);w.connect(this.rev)}for(const d of v.d?[-v.d,v.d]:[0]){const o=c.createOscillator();o.type=v.k||'square';o.frequency.value=f;o.detune.value=d;o.connect(b);o.start(t);o.stop(t+len*(v.r||1)+(v.a||0)+.05)}}}
 bye(){this.stop(.1);if(this.ok){const m=this.main,l=this.lim;m.gain.setTargetAtTime(0,this.t,.08);setTimeout(()=>{try{m.disconnect();l.disconnect();this.rg.disconnect()}catch{}},600)}}
}
// notes: 'c4 . e4 . ' to numbers
const NT={c:0,'c#':1,d:2,'d#':3,e:4,f:5,'f#':6,g:7,'g#':8,a:9,'a#':10,b:11},nn=w=>{const m=/^([a-g]#?)(\d)$/.exec(w);return m?NT[m[1]]+12*(+m[2]+1):0},seq=s=>s.trim().split(/\s+/).map(w=>w==='.'?0:w==='x'?1:w==='X'?1.6:w==='-'?.45:w.includes('+')?w.split('+').map(nn):nn(w));
const TUNES={
 home:{bpm:74,v:[{k:'sine',v:.16,l:15,a:.9,r:1.1,d:7,f:1500,w9:.9,p:[seq('d3+a3+f4+c5 '+'. '.repeat(15)),seq('a#2+f3+d4+a4 '+'. '.repeat(15)),seq('f3+c4+a4+e5 '+'. '.repeat(15)),seq('c3+g3+e4+b4 '+'. '.repeat(15))]},{k:'triangle',v:.05,l:3,f:2600,w9:1,p:[seq('. . d5 . . a5 . . f5 . . . c6 . . .'),seq('. . . . d5 . . f5 . . a5 . . . . .'),seq('. . e5 . . c6 . . a5 . . . g5 . . .'),seq('. . . . b5 . . g5 . . e5 . . d5 . .')]},{k:'sine',v:.14,l:8,f:500,p:[seq('d2 . . . . . . . . . . . . . . .'),seq('a#1 . . . . . . . . . . . . . . .'),seq('f2 . . . . . . . . . . . . . . .'),seq('c2 . . . . . . . . . . . . . . .')]}]},
 lms:{bpm:138,v:[{k:'kick',v:.5,p:[seq('x . . . x . . . x . . . x . x .')]},{k:'snare',v:.22,p:[seq('. . . . x . . . . . . . x . . .'),seq('. . . . x . . . . . . . x . x x')],o:[0,0,0,1]},{k:'hat',v:.07,p:[seq('- . x . - . x . - . x . - . X .')]},
  {k:'square',v:.085,l:1,f:900,p:[seq('a2 . a2 a3 . a2 . a3 a2 . a2 a3 . a2 g2 g3'),seq('f2 . f2 f3 . f2 . f3 g2 . g2 g3 . g2 g2 g3'),seq('d2 . d2 d3 . d2 . d3 e2 . e2 e3 . e2 e2 g#2')],o:[0,1,0,2]},
  {k:'square',v:.05,l:1.6,f:3200,w9:.3,p:[seq('a4 . c5 . e5 . . d5 . c5 . a4 . . g4 .'),seq('a4 . c5 . f5 . . e5 . d5 . b4 . . g4 .'),seq('a4 . c5 . e5 . . g5 . e5 . a5 . . . .'),seq('f5 . e5 . d5 . . c5 . b4 . g#4 . . b4 .')],o:[0,1,2,3]},{k:'triangle',v:.05,l:.8,t:12,f:4000,p:[seq('a4 e5 a5 e5 c5 e5 a5 e5 a4 e5 a5 e5 c5 e5 a5 e5'),seq('f4 c5 f5 c5 a4 c5 f5 c5 g4 d5 g5 d5 b4 d5 g5 d5')],o:[0,1,0,1]}]},
 lmsHot:{bpm:168,v:[{k:'kick',v:.55,p:[seq('x . . x . . x . x . . x . . x x')]},{k:'snare',v:.24,p:[seq('. . . . x . . . . . . . x . . x')]},{k:'hat',v:.08,p:[seq('x - x - x - x - x - x - x - X -')]},{k:'sawtooth',v:.075,l:1,f:1100,p:[seq('e2 e2 e3 e2 f2 f2 f3 f2 e2 e2 e3 e2 d#2 d#2 d#3 d#2')]},{k:'square',v:.045,l:1.2,f:3000,w9:.3,p:[seq('e5 . f5 . e5 . d#5 . e5 . b4 . c5 . b4 .'),seq('e5 . g5 . f5 . e5 . d#5 . e5 . b5 . . .')]}]},
 race:{bpm:126,v:[{k:'kick',v:.6,p:[seq('x . . . x . . . x . . . x . . .')]},{k:'clap',v:.26,p:[seq('. . . . x . . . . . . . x . . .')]},{k:'hat',v:.07,p:[seq('. - x - . - x - . - x - . - X -')]},
  {k:'sawtooth',v:.1,l:1,d:8,f:520,fe:220,q:4,p:[seq('d2 d2 d2 d2 d2 d2 d2 d2 d2 d2 d2 d2 d2 d2 d3 d2'),seq('a#1 a#1 a#1 a#1 a#1 a#1 a#1 a#1 a#1 a#1 a#1 a#1 a#1 a#1 a#2 a#1'),seq('f2 f2 f2 f2 f2 f2 f2 f2 f2 f2 f2 f2 f2 f2 f3 f2'),seq('c2 c2 c2 c2 c2 c2 c2 c2 c2 c2 c2 c2 c2 c2 c3 c2')]},
  {k:'sawtooth',v:.045,l:14,a:.12,d:12,f:1600,w9:.5,p:[seq('d3+a3+d4+f4 '+'. '.repeat(15)),seq('a#2+f3+d4+f4 '+'. '.repeat(15)),seq('f3+c4+f4+a4 '+'. '.repeat(15)),seq('c3+g3+e4+g4 '+'. '.repeat(15))]},
  {k:'square',v:.045,l:1.4,d:5,f:2800,w9:.7,p:[seq('a5 . . f5 . . d5 . a5 . . f5 . . g5 .'),seq('f5 . . d5 . . a#4 . f5 . . d5 . . e5 .'),seq('c6 . . a5 . . f5 . c6 . . a5 . . a#5 .'),seq('g5 . . e5 . . c5 . g5 . e5 . d5 . c5 .')]}]},
 foot:{bpm:112,swing:.18,v:[{k:'kick',v:.55,p:[seq('x . . x . . x . . . x . . . . .')]},{k:'snare',v:.22,p:[seq('. . . . x . . - . - . . x . . -')]},{k:'hat',v:.07,p:[seq('x - x - x - x - x - x - x - x X')]},
  {k:'triangle',v:.3,l:1.4,f:800,p:[seq('e2 . . e2 . g2 . a2 . . e2 . d2 . b1 d2'),seq('a2 . . a2 . c3 . d3 . . a2 . g2 . e2 g2')],o:[0,0,1,0]},{k:'square',v:.045,l:.7,f:2200,p:[seq('. . g3+b3+d4 . . . g3+b3+d4 . . g3+b3+d4 . . . . g3+b3+d4 .'),seq('. . c4+e4+g4 . . . c4+e4+g4 . . c4+e4+g4 . . . . c4+e4+g4 .')],o:[0,0,1,0]},{k:'sawtooth',v:.04,l:2,f:2400,w9:.4,p:[0,seq('b4 . d5 . e5 . . . g5 . e5 . d5 . b4 .'),0,seq('a4 . b4 . d5 . . . b4 . a4 . g4 . e4 .')]}]}};
// ---------------------------------------------------------------- a small 3D engine for the console's own games
const M4={id:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
 mul(a,b,o=new Float32Array(16)){for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 persp(f,as,n,z){const t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/as;o[5]=t;o[10]=(z+n)/(n-z);o[11]=-1;o[14]=2*z*n/(n-z);return o},
 ortho(r,n,f){const o=new Float32Array(16);o[0]=o[5]=1/r;o[10]=-2/(f-n);o[14]=-(f+n)/(f-n);o[15]=1;return o},
 look(e,t,u=[0,1,0]){let z=nrm([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),x=nrm(crs(u,z)),y=crs(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dt3(x,e),-dt3(y,e),-dt3(z,e),1])},
 // place, turn (yaw, pitch, roll), size
 trs(x,y,z,ya=0,pi=0,ro=0,sx=1,sy=sx,sz=sx,o=new Float32Array(16)){const a=Math.cos(ya),b=Math.sin(ya),c=Math.cos(pi),d=Math.sin(pi),e=Math.cos(ro),f=Math.sin(ro);
  // R = Ry(-ya) * Rz(pi) * Rx(ro): x forward, y up, z right, heading as in the big game
  o[0]=a*c*sx;o[1]=d*sx;o[2]=b*c*sx;o[3]=0;o[4]=(-a*d*e-b*f)*sy;o[5]=c*e*sy;o[6]=(-b*d*e+a*f)*sy;o[7]=0;o[8]=(a*d*f-b*e)*sz;o[9]=-c*f*sz;o[10]=(b*d*f+a*e)*sz;o[11]=0;o[12]=x;o[13]=y;o[14]=z;o[15]=1;return o}};
const crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};
const hex=h=>typeof h==='number'?[h>>16&255,h>>8&255,h&255]:Array.isArray(h)?h:hex(parseInt(h.slice(1),16));
const mix3=(a,b,t)=>{a=hex(a);b=hex(b);return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]};
// what a surface is made of
const MA={matte:0,paint:1,glass:2,glow:3,road:4,grass:5,metal:6,water:7,earth:8,cloth:9};
class Mb{ // building geometry: triangles with a colour and a material; t = takes the colour of the copy
 constructor(){this.p=[];this.c=[];this.m=M4.id();this.st=[]}
 push(...a){this.st.push(this.m);this.m=M4.mul(this.m,a.length===1?a[0]:M4.trs(...a));return this}pop(){this.m=this.st.pop();return this}
 v(p){const m=this.m;return[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]}
 tri(a,b,c,col,mat=0,t=0,sm=0){const k=Array.isArray(col)&&Array.isArray(col[0])?col:null,q=k?k[0]:hex(col);this.p.push(this.v(a),this.v(b),this.v(c));this.c.push([q[0],q[1],q[2],mat,t,sm,k]);return this}
 // a board with a picture from the sheet: u0 v0 u1 v1 in 0..1
 pic(a,b,c,d,U,mat=10){const q=(u,v)=>[Math.round(u*255),Math.round(v*255),0],A=q(U[0],U[3]),B=q(U[2],U[3]),C=q(U[2],U[1]),D=q(U[0],U[1]);return this.tri(a,b,c,[A,B,C],mat).tri(a,c,d,[A,C,D],mat)}
 quad(a,b,c,d,col,mat,t,sm){return this.tri(a,b,c,col,mat,t,sm).tri(a,c,d,col,mat,t,sm)}
 box(x,y,z,w,h,d,col,mat=0,t=0,o={}){const X=w/2,Y=h/2,Z=d/2,s=o.top??1,q=o.tx??s,P=(i,j,k)=>[x+i*X*(j>0?q:1)+(j>0?(o.sx||0):0),y+j*Y,z+k*Z*(j>0?s:1)],f=(a,b,c,e,kk)=>this.quad(a,b,c,e,kk||col,mat,t);f(P(-1,1,-1),P(-1,1,1),P(1,1,1),P(1,1,-1),o.lid);if(!o.nb)f(P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1));f(P(1,-1,-1),P(1,1,-1),P(1,1,1),P(1,-1,1),o.front);f(P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1),o.back);f(P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1));f(P(-1,-1,-1),P(-1,1,-1),P(1,1,-1),P(1,-1,-1));return this}
 // round things: along y
 cyl(x,y,z,r0,r1,h,n,col,mat=0,t=0,o={}){const sm=o.flat?0:1,P=(i,k)=>{const a=i/n*TAU,r=k?r1:r0;return[x+Math.cos(a)*r,y+(k?h:0),z+Math.sin(a)*r]};for(let i=0;i<n;i++){if(r1>0)this.quad(P(i,0),P(i,1),P(i+1,1),P(i+1,0),col,mat,t,sm);else this.tri(P(i,0),[x,y+h,z],P(i+1,0),col,mat,t,sm);if(o.cap!==0){if(r1>0)this.tri(P(i,1),[x,y+h,z],P(i+1,1),o.lid||col,mat,t);this.tri(P(i,0),P(i+1,0),[x,y,z],o.lid||col,mat,t)}}return this}
 ball(x,y,z,rx,ry,rz,n,col,mat=0,t=0,o={}){const m=Math.max(3,n/2|0),P=(i,j)=>{const a=i/n*TAU,b=(j/m-.5)*Math.PI,k=o.j?1+(o.j*(Math.sin(i*91.7+j*37.3+x*3.1)*.5)):1;return[x+Math.cos(a)*Math.cos(b)*rx*k,y+Math.sin(b)*ry*k,z+Math.sin(a)*Math.cos(b)*rz*k]};for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=P(i,j),b=P(i,j+1),c=P((i+1)%n,j+1),d=P((i+1)%n,j);if(j>0)this.tri(a,c,d,col,mat,t,o.flat?0:1);if(j<m-1||true)this.tri(a,b,c,col,mat,t,o.flat?0:1)}return this}
 // a skin over cross sections: S = [[x,[[y,z]...]]...], same number of points everywhere
 loft(S,colf,mat=0,t=0,sm=1,o={}){for(let i=0;i<S.length-1;i++){const[A,p]=S[i],[C,q]=S[i+1];for(let j=0;j<p.length-1;j++){const k=colf(i,j);if(!k)continue;const g=k.length===3&&typeof k!=='string'&&typeof k[0]!=='number'?k:[k,mat,t];this.quad([A,p[j][0],p[j][1]],[C,q[j][0],q[j][1]],[C,q[j+1][0],q[j+1][1]],[A,p[j+1][0],p[j+1][1]],g[0],g[1],g[2],sm)}}if(o.cap){for(const[i,f]of[[0,1],[S.length-1,0]]){const[x,p]=S[i];let cy=0,cz=0;for(const q of p){cy+=q[0]/p.length;cz+=q[1]/p.length}for(let j=0;j<p.length-1;j++)f?this.tri([x,cy,cz],[x,p[j][0],p[j][1]],[x,p[j+1][0],p[j+1][1]],o.cap,mat,0):this.tri([x,cy,cz],[x,p[j+1][0],p[j+1][1]],[x,p[j][0],p[j][1]],o.cap,mat,0)}}return this}
 // vertices with normals: smooth ones share theirs with neighbours that face about the same way
 data(cr=.62){const n=this.p.length,N=new Float32Array(n*3),F=[];for(let i=0;i<n;i+=3){const a=this.p[i],b=this.p[i+1],c=this.p[i+2],f=crs([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[c[0]-a[0],c[1]-a[1],c[2]-a[2]]);F.push(f)}
  const H=new Map,key=p=>Math.round(p[0]*400)+','+Math.round(p[1]*400)+','+Math.round(p[2]*400);for(let i=0;i<n;i++)if(this.c[i/3|0][5]){const k=key(this.p[i]);let l=H.get(k);l?l.push(i/3|0):H.set(k,[i/3|0])}
  const u=F.map(nrm);for(let i=0;i<n;i++){const f=i/3|0;let v=F[f];if(this.c[f][5]){v=[0,0,0];for(const g of H.get(key(this.p[i])))if(dt3(u[g],u[f])>cr){v[0]+=F[g][0];v[1]+=F[g][1];v[2]+=F[g][2]}}v=nrm(v);N.set(v,i*3)}
  const buf=new ArrayBuffer(n*20),fl=new Float32Array(buf),by=new Uint8Array(buf),sb=new Int8Array(buf);let r=0;for(let i=0;i<n;i++){const p=this.p[i],c=this.c[i/3|0],kc=c[6]?c[6][i%3]:c;fl[i*5]=p[0];fl[i*5+1]=p[1];fl[i*5+2]=p[2];const o=i*20;sb[o+12]=N[i*3]*127;sb[o+13]=N[i*3+1]*127;sb[o+14]=N[i*3+2]*127;sb[o+15]=c[4]*127;by[o+16]=kc[0];by[o+17]=kc[1];by[o+18]=kc[2];by[o+19]=c[3]*16+8;r=Math.max(r,Math.hypot(...p))}return{buf,n,r}}
}
const VS=`#version 300 es
precision highp float;layout(location=0)in vec3 P;layout(location=1)in vec4 N;layout(location=2)in vec4 C;layout(location=3)in vec4 a;layout(location=4)in vec4 b;layout(location=5)in vec4 c;layout(location=6)in vec4 T;
uniform mat4 VP,LP;uniform vec3 E;out vec3 w,n;out vec4 k,s;out float d;flat out int m;out vec4 tt;out vec2 uv;
void main(){vec4 q=vec4(P,1.);w=vec3(dot(a,q),dot(b,q),dot(c,q));n=vec3(dot(a.xyz,N.xyz),dot(b.xyz,N.xyz),dot(c.xyz,N.xyz));vec3 l=pow(C.rgb,vec3(2.2));k=vec4(mix(l,l*pow(T.rgb,vec3(2.2)),N.w),T.a);m=int(C.a*255./16.);tt=T;uv=C.rg;s=LP*vec4(w+normalize(n)*.05,1.);gl_Position=VP*vec4(w,1.);d=distance(w,E);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 w,n;in vec4 k,s;in float d;flat in int m;in vec4 tt;in vec2 uv;uniform sampler2D TX;uniform sampler2DShadow SM;uniform vec3 E,Sd,Sc,Hz,Zn,Gr;uniform vec4 Fg;uniform vec4 Lp[4],Ld[4];uniform float Nt,Tm,Gl,Ws;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float z(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 sky(vec3 v){float y=max(v.y,0.);vec3 c=mix(Hz,Zn,pow(y,.55));float g=max(dot(v,Sd),0.);return c+Sc*(pow(g,6.)*.14+pow(g,180.)*1.2)*(1.-Nt*.6);}
void main(){vec3 V=normalize(E-w),N=normalize(n);vec3 c=k.rgb;float gl=0.,mt=0.;if(m>=10)c=pow(texture(TX,uv).rgb,vec3(2.2));
 if(m==3||m==11){vec3 e=c*Gl;float f=1.-exp(-pow(d*Fg.w,1.6));o=vec4(e*(1.-f*.7)+Hz*f*.3,k.a);o.rgb=pow(clamp(o.rgb*(2.51*o.rgb+.03)/(o.rgb*(2.43*o.rgb+.59)+.14),0.,1.),vec3(1./2.2));return;}
 if(m==4){float a=z(w.xz*7.)*.5+z(w.xz*31.)*.5;float b=z(w.xz*.23);c*=.8+.28*a+.18*b;gl=Ws*(.35+.65*smoothstep(.35,.7,z(w.xz*.17+3.)));}
 else if(m==5){float a=z(w.xz*.09)*.55+z(w.xz*.9)*.25+z(w.xz*6.)*.3;c*=.66+.62*a;c=mix(c,c*vec3(1.16,1.02,.7),smoothstep(.45,.8,z(w.xz*.035+9.)));}
 else if(m==8){float a=z(w.xz*.4)*.4+z(w.xz*5.)*.35+z(w.xz*17.)*.25;c*=.78+.4*a;}
 else if(m==1){gl=.75;}else if(m==2){gl=1.;}else if(m==6){gl=.8;mt=1.;}else if(m==9){c*=.9+.2*z(w.xz*9.+w.y*7.);}
 else if(m==7){N=normalize(vec3((z(w.xz*.5+Tm*.7)-.5)*.35+(z(w.xz*2.1-Tm)-.5)*.2,1.,(z(w.xz*.5+7.-Tm*.6)-.5)*.35+(z(w.xz*2.3+Tm)-.5)*.2));gl=1.;}
 float nl=max(dot(N,Sd),0.);float sh=1.;vec3 q=s.xyz/s.w*.5+.5;vec2 ed=abs(q.xy-.5);if(ed.x<.499&&ed.y<.499&&q.z<1.&&nl>0.){float t=1./1536.;sh=0.;sh+=texture(SM,q+vec3(-t,-t*.4,0.));sh+=texture(SM,q+vec3(t*.4,-t,0.));sh+=texture(SM,q+vec3(t,t*.4,0.));sh+=texture(SM,q+vec3(-t*.4,t,0.));sh*=.25;sh=mix(sh,1.,smoothstep(.42,.499,max(ed.x,ed.y)));}
 vec3 am=mix(Gr,mix(Hz,Zn,.5),N.y*.5+.5);vec3 L=c*(am*.85+Sc*nl*sh);
 vec3 F=vec3(0.);for(int i=0;i<4;i++){if(Lp[i].w<=0.)continue;vec3 r=w-Lp[i].xyz;float e=length(r);r/=e;float cn=smoothstep(Ld[i].w,min(1.,Ld[i].w+.16),dot(r,Ld[i].xyz));F+=vec3(1.,.93,.78)*cn*Lp[i].w/(1.+e*e*.0045)*(max(dot(N,-r),0.)*.8+.2);}L+=c*F;
 if(gl>0.){vec3 R=reflect(-V,N);float fr=pow(1.-max(dot(N,V),0.),5.);vec3 S=sky(vec3(R.x,abs(R.y),R.z));float a=m==2?.12+.8*fr:m==4?.05+.6*fr:m==6?.55:m==7?.12+.85*fr:.06+.7*fr;L=mix(L,S*(mt>0.?c*1.6:vec3(1.)),a*gl);vec3 H=normalize(V+Sd);float p=pow(max(dot(N,H),0.),m==6?60.:m==4?90.:220.);L+=Sc*p*sh*gl*(m==4?.5:1.6)*(1.-Nt*.5);}
 float f=1.-exp(-pow(d*Fg.w,1.6));vec3 fc=mix(Hz,Hz+Sc*.35,pow(max(dot(-V,Sd),0.),5.)*(1.-Nt));L=mix(L,fc,f);
 L*=Fg.x;L=clamp(L*(2.51*L+.03)/(L*(2.43*L+.59)+.14),0.,1.);o=vec4(pow(L,vec3(1./2.2)),k.a);}`;
const SHV=`#version 300 es
layout(location=0)in vec3 P;layout(location=3)in vec4 a;layout(location=4)in vec4 b;layout(location=5)in vec4 c;uniform mat4 LP;void main(){vec4 q=vec4(P,1.);gl_Position=LP*vec4(dot(a,q),dot(b,q),dot(c,q),1.);}`,SHF=`#version 300 es
precision mediump float;void main(){}`;
const SKV=`#version 300 es
out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p;gl_Position=vec4(p,.99999,1.);}`,SKF=`#version 300 es
precision highp float;in vec2 u;uniform mat4 IV;uniform vec3 Sd,Sc,Hz,Zn;uniform vec4 Fg;uniform float Nt,Tm,Cl;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float z(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 q=IV*vec4(u,1.,1.);vec3 v=normalize(q.xyz/q.w);float y=max(v.y,0.);vec3 c=mix(Hz,Zn,pow(y,.55));float g=max(dot(v,Sd),0.);c+=Sc*(pow(g,6.)*.14+pow(g,900.)*6.*(1.-Nt)+pow(g,2400.)*9.*Nt);
 if(v.y>.01){vec2 p=v.xz/(v.y+.16)*1.7+Tm*.006;float a=z(p)*.5+z(p*2.1+4.)*.27+z(p*4.3+1.)*.15+z(p*8.7)*.08;float k=smoothstep(1.-Cl,1.25-Cl*.6,a)*smoothstep(.01,.2,v.y);c=mix(c,mix(Hz*1.05+Sc*.12,Hz*.75,smoothstep(.5,.95,a))*(1.-Nt*.5),k*.85);if(Nt>.4){vec2 s=v.xz/(v.y+.4)*140.;float r=h(floor(s));vec2 f=fract(s)-.5;c+=vec3(.9,.95,1.)*step(.985,r)*smoothstep(.28,.0,length(f))*(1.-k)*Nt;}}
 c*=Fg.x;c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);o=vec4(pow(c,vec3(1./2.2)),1.);}`;
const SPV=`#version 300 es
layout(location=0)in vec2 Q;layout(location=3)in vec4 a;layout(location=4)in vec4 b;uniform mat4 VP;uniform vec3 R,U;out vec2 u;out vec4 k;void main(){u=Q;k=b;vec3 p=a.xyz+(R*Q.x+U*Q.y)*a.w;gl_Position=VP*vec4(p,1.);}`,SPF=`#version 300 es
precision mediump float;in vec2 u;in vec4 k;out vec4 o;uniform float Ad;void main(){float r=length(u);float a=smoothstep(1.,0.,r);a*=a;o=vec4(k.rgb*(Ad>.5?a*k.a:1.),Ad>.5?0.:a*k.a);}`;
const linc=(h,k=1)=>hex(h).map(v=>Math.pow(v/255,2.2)*k);
class Gl72{
 constructor(cv){this.cv=cv;this.sc=1;const g=this.g=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!g)throw Error('no webgl2');this.P=this.prog(VS,FS,['VP','LP','E','Sd','Sc','Hz','Zn','Gr','Fg','Lp','Ld','Nt','Tm','Gl','Ws','SM','TX']);this.PS=this.prog(SHV,SHF,['LP']);this.PK=this.prog(SKV,SKF,['IV','Sd','Sc','Hz','Zn','Fg','Nt','Tm','Cl']);this.PP=this.prog(SPV,SPF,['VP','R','U','Ad']);
  const S=this.S=1536,t=this.sm=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,S,S);for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE],[g.TEXTURE_COMPARE_FUNC,g.LEQUAL]])g.texParameteri(g.TEXTURE_2D,a,b);this.fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,t,0);g.drawBuffers([g.NONE]);g.bindFramebuffer(g.FRAMEBUFFER,null);
  this.nx=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.nx);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([200,200,200,255]));this.ev=g.createVertexArray();const qb=g.createBuffer();this.sv=g.createVertexArray();this.sb=g.createBuffer();g.bindVertexArray(this.sv);g.bindBuffer(g.ARRAY_BUFFER,qb);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.bindBuffer(g.ARRAY_BUFFER,this.sb);for(let i=0;i<2;i++){g.enableVertexAttribArray(3+i);g.vertexAttribPointer(3+i,4,g.FLOAT,false,32,i*16);g.vertexAttribDivisor(3+i,1)}g.bindVertexArray(null);this.meshes=[];this.spr=new Float32Array(8*1400);this.L=new Float32Array(16);this.D=new Float32Array(16)}
 prog(v,f,U){const g=this.g,p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h));g.attachShader(p,h)}g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));const o={p};for(const u of U)o[u]=g.getUniformLocation(p,u);return o}
 size(W,H){this.cv.width=W*this.sc&~1;this.cv.height=H*this.sc&~1}
 // max copies; sh = throws a shadow; blend = see-through, no shadow
 mesh(b,max=1,o={}){const g=this.g,d=b.data(o.cr),v=g.createVertexArray(),vb=g.createBuffer(),ib=g.createBuffer();g.bindVertexArray(v);g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,d.buf,g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,20,0);g.enableVertexAttribArray(1);g.vertexAttribPointer(1,4,g.BYTE,true,20,12);g.enableVertexAttribArray(2);g.vertexAttribPointer(2,4,g.UNSIGNED_BYTE,true,20,16);g.bindBuffer(g.ARRAY_BUFFER,ib);const D=new Float32Array(max*16);g.bufferData(g.ARRAY_BUFFER,D.byteLength,o.still?g.STATIC_DRAW:g.DYNAMIC_DRAW);for(let i=0;i<4;i++){g.enableVertexAttribArray(3+i);g.vertexAttribPointer(3+i,4,g.FLOAT,false,64,i*16);g.vertexAttribDivisor(3+i,1)}g.bindVertexArray(null);const m={v,vb,ib,n:d.n,r:d.r,D,max,c:0,sh:o.sh!==false&&!o.blend,blend:!!o.blend,still:!!o.still,dirty:true,near:o.near||0};this.meshes.push(m);if(max===1&&o.one!==false)this.put(m,M4.id());return m}
 put(m,M,t=[1,1,1,1]){if(m.c>=m.max)return m.c;const D=m.D,o=m.c*16;D[o]=M[0];D[o+1]=M[4];D[o+2]=M[8];D[o+3]=M[12];D[o+4]=M[1];D[o+5]=M[5];D[o+6]=M[9];D[o+7]=M[13];D[o+8]=M[2];D[o+9]=M[6];D[o+10]=M[10];D[o+11]=M[14];D[o+12]=t[0];D[o+13]=t[1];D[o+14]=t[2];D[o+15]=t[3]??1;m.dirty=true;return m.c++}
 sheet(cv){const g=this.g;if(!this.tx)this.tx=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.tx);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,cv);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)}
 free(m){const g=this.g;g.deleteVertexArray(m.v);g.deleteBuffer(m.vb);g.deleteBuffer(m.ib);const i=this.meshes.indexOf(m);if(i>=0)this.meshes.splice(i,1)}
 clear(){for(const m of[...this.meshes])this.free(m)}
 // e = the light: sun direction and colour, horizon, zenith, ground, fog, night, exposure
 env(e){this.e={sun:nrm(e.sun),sc:linc(e.sunC||'#ffffff',e.sunK??3),hz:linc(e.hz,e.hk??1),zn:linc(e.zn,e.zk??1),gr:linc(e.gr||'#4a4a40',.5),fog:e.fog??.0022,nt:e.night||0,ex:e.ex??1,cl:e.cloud??.45,glow:e.glow??1.6,wet:e.wet||0}}
 shadow(cx,cy,cz,r){const g=this.g,s=this.e.sun,S=this.S,tx=2*r/S,V0=M4.look([s[0]*r*2.4,s[1]*r*2.4,s[2]*r*2.4],[0,0,0]);let x=V0[0]*cx+V0[4]*cy+V0[8]*cz,y=V0[1]*cx+V0[5]*cy+V0[9]*cz;const z=V0[2]*cx+V0[6]*cy+V0[10]*cz;V0[12]=-Math.round(x/tx)*tx;V0[13]=-Math.round(y/tx)*tx;V0[14]=-z-r*2.4;this.LP=M4.mul(M4.ortho(r,.1,r*5.5),V0);g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.viewport(0,0,S,S);g.enable(g.DEPTH_TEST);g.depthMask(true);g.clear(g.DEPTH_BUFFER_BIT);g.disable(g.BLEND);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.6,3);g.enable(g.CULL_FACE);g.useProgram(this.PS.p);g.uniformMatrix4fv(this.PS.LP,false,this.LP);for(const m of this.meshes)if(m.sh&&m.c&&!m.hide){this.up(m);g.bindVertexArray(m.v);g.drawArraysInstanced(g.TRIANGLES,0,m.n,m.c)}g.disable(g.POLYGON_OFFSET_FILL);g.bindFramebuffer(g.FRAMEBUFFER,null)}
 up(m){if(!m.dirty)return;const g=this.g;g.bindBuffer(g.ARRAY_BUFFER,m.ib);g.bufferSubData(g.ARRAY_BUFFER,0,m.D,0,m.c*16);m.dirty=false}
 lamp(i,p,d,k,c){this.L.set([...p,k],i*4);this.D.set([...nrm(d),c],i*4)}
 // one eye: {e,t,fov,up}, box = [x,y,w,h] of the picture, 0..1
 view(cam,box=[0,0,1,1],t=0){const g=this.g,W=this.cv.width,H=this.cv.height,x=box[0]*W|0,y=box[1]*H|0,w=box[2]*W|0,h=box[3]*H|0,e=this.e,V=M4.look(cam.e,cam.t,cam.up),Pj=M4.persp(cam.fov*Math.PI/180,w/h,cam.near||.25,cam.far||1800),VP=this.VP=M4.mul(Pj,V);this.V=V;g.viewport(x,y,w,h);g.enable(g.SCISSOR_TEST);g.scissor(x,y,w,h);g.enable(g.DEPTH_TEST);g.depthMask(true);g.clear(g.DEPTH_BUFFER_BIT);g.disable(g.BLEND);g.enable(g.CULL_FACE);
  const P=this.P,fg=[e.ex,0,0,e.fog];g.useProgram(P.p);g.uniformMatrix4fv(P.VP,false,VP);g.uniformMatrix4fv(P.LP,false,this.LP);g.uniform3fv(P.E,cam.e);g.uniform3fv(P.Sd,e.sun);g.uniform3fv(P.Sc,e.sc);g.uniform3fv(P.Hz,e.hz);g.uniform3fv(P.Zn,e.zn);g.uniform3fv(P.Gr,e.gr);g.uniform4fv(P.Fg,fg);g.uniform4fv(P.Lp,this.L);g.uniform4fv(P.Ld,this.D);g.uniform1f(P.Nt,e.nt);g.uniform1f(P.Tm,t);g.uniform1f(P.Gl,e.glow);g.uniform1f(P.Ws,e.wet);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.sm);g.uniform1i(P.SM,0);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.tx||this.nx);g.uniform1i(P.TX,1);g.activeTexture(g.TEXTURE0);
  for(const m of this.meshes)if(m.c&&!m.blend&&!m.hide){this.up(m);g.bindVertexArray(m.v);g.drawArraysInstanced(g.TRIANGLES,0,m.n,m.c)}
  const K=this.PK;g.useProgram(K.p);g.bindVertexArray(this.ev);g.depthFunc(g.LEQUAL);g.disable(g.CULL_FACE);const R=V.slice();R[12]=R[13]=R[14]=0;g.uniformMatrix4fv(K.IV,false,inv4(M4.mul(Pj,R)));g.uniform3fv(K.Sd,e.sun);g.uniform3fv(K.Sc,e.sc);g.uniform3fv(K.Hz,e.hz);g.uniform3fv(K.Zn,e.zn);g.uniform4fv(K.Fg,fg);g.uniform1f(K.Nt,e.nt);g.uniform1f(K.Tm,t);g.uniform1f(K.Cl,e.cl);g.drawArrays(g.TRIANGLES,0,3);
  g.enable(g.BLEND);g.depthMask(false);g.useProgram(P.p);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(-2,-4);for(const m of this.meshes)if(m.c&&m.blend&&!m.hide){this.up(m);g.bindVertexArray(m.v);g.drawArraysInstanced(g.TRIANGLES,0,m.n,m.c)}g.disable(g.POLYGON_OFFSET_FILL);
  for(const ad of[0,1]){const L=ad?this.add:this.puff;if(!L||!L.length)continue;const n=Math.min(1400,L.length);for(let i=0;i<n;i++){const q=L[i],o=i*8;this.spr[o]=q[0];this.spr[o+1]=q[1];this.spr[o+2]=q[2];this.spr[o+3]=q[3];this.spr[o+4]=q[4];this.spr[o+5]=q[5];this.spr[o+6]=q[6];this.spr[o+7]=q[7]}g.useProgram(this.PP.p);g.bindVertexArray(this.sv);g.bindBuffer(g.ARRAY_BUFFER,this.sb);g.bufferData(g.ARRAY_BUFFER,this.spr.subarray(0,n*8),g.DYNAMIC_DRAW);g.uniformMatrix4fv(this.PP.VP,false,VP);g.uniform3f(this.PP.R,V[0],V[4],V[8]);g.uniform3f(this.PP.U,V[1],V[5],V[9]);g.uniform1f(this.PP.Ad,ad);g.blendFunc(ad?g.ONE:g.SRC_ALPHA,ad?g.ONE:g.ONE_MINUS_SRC_ALPHA);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,n)}
  g.depthMask(true);g.disable(g.BLEND);g.disable(g.SCISSOR_TEST);g.bindVertexArray(null)}
 // where a point of the world is on the 1280 x 720 picture
 at(p,box=[0,0,1,1]){const m=this.VP,w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];if(w<=.1)return null;return[(box[0]+((m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5)*box[2])*TW,(1-box[1]-((m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5+.5)*box[3])*TH,w]}
 bye(){try{this.clear();this.g.getExtension('WEBGL_lose_context')?.loseContext()}catch{}}
}
function inv4(m){const o=new Float32Array(16),a=[];for(let i=0;i<4;i++){a.push([m[i],m[4+i],m[8+i],m[12+i],i===0?1:0,i===1?1:0,i===2?1:0,i===3?1:0])}for(let c=0;c<4;c++){let p=c;for(let r=c;r<4;r++)if(Math.abs(a[r][c])>Math.abs(a[p][c]))p=r;[a[c],a[p]]=[a[p],a[c]];const d=a[c][c]||1e-9;for(let k=0;k<8;k++)a[c][k]/=d;for(let r=0;r<4;r++)if(r!==c){const f=a[r][c];for(let k=0;k<8;k++)a[r][k]-=f*a[c][k]}}for(let r=0;r<4;r++)for(let c=0;c<4;c++)o[c*4+r]=a[r][4+c];return o}
const LMS72=(()=>{
// LAST MAN STANDING: the owner's own game (github: LastManStanding), its rules, bots, mounts, boss and characters as they are there.
// New here: the arena and its crowd, matches over several rounds, up to four people on one sofa, controllers.
let G=null;const TILE_SIZE=48;
const shade=(hex,f)=>{let h=hex.replace('#','');if(h.length===3)h=[...h].map(c=>c+c).join('');const n=parseInt(h,16);return`rgb(${(n>>16&255)*f|0},${(n>>8&255)*f|0},${(n&255)*f|0})`};
const Sfx={
 get S(){return!G||G.mute?null:G.os.snd},
 playTone(f,t,d,v,s){Sfx.S?.tone(f,t,d,v*1.1,s||0)},playUI(){Sfx.S?.ui('ok')},playDrop(){const S=Sfx.S;if(S){S.tone(170,'triangle',.14,.16,55);S.noise(.05,.06,'bandpass',900,300,1)}},
 playBossWarn(){Sfx.S?.tone(100,'sawtooth',.55,.2,320,0,{wet:.3})},playRoar(){const S=Sfx.S;if(S){S.tone(120,'sawtooth',.45,.16,55,0,{wet:.3});S.noise(.4,.12,'bandpass',420,160,1.2)}},
 playNeigh(){const S=Sfx.S;if(S)for(let i=0;i<5;i++)S.tone(620-i*45,'triangle',.08,.09,520-i*50,i*.06)},playSplash(){const S=Sfx.S;if(S){S.noise(.45,.3,'lowpass',900,250);S.noise(.3,.12,'highpass',2500,900,.7,.05)}},
 updateFuseSound(n){const S=Sfx.S;if(!S||!S.ok){return}if(n>0&&!G.fuse)G.fuse=S.loop('noise',{type:'bandpass',f:7600,q:2});if(G.fuse)G.fuse.set(n>0?Math.min(.05,.014+n*.006):0)},
 playExplosion(dirty,mega,r=1){const S=Sfx.S;if(!S)return;const v=Math.min(1.5,1+r*.05);if(mega){S.tone(85,'sine',1.2,.6*v,18);S.noise(.9,.4*v,'lowpass',1800,90,.7,0,{wet:.35})}else if(dirty){S.tone(190,'square',.6,.15*v,28);S.noise(.8,.32*v,'bandpass',700,120,1.4,0,{wet:.4});S.tone(70,'sine',.7,.4,20)}else{S.noise(.42,.34*v,'lowpass',3200,160,.7,0,{wet:.22});S.tone(120,'sine',.3,.34*v,32)}},
 playPowerup(id){const S=Sfx.S;if(!S)return;const hi=id>=16||id===6||id===9;[0,4,7,hi?12:0].forEach((n,i)=>n||!i?S.tone(660*Math.pow(2,n/12),'square',.09,.05,0,i*.055):0);S.tone(1320,'sine',.2,.05,0,.16)},
 playDeath(){const S=Sfx.S;if(S){S.tone(420,'sawtooth',.75,.16,45);S.tone(300,'square',.4,.06,60,.08)}},playShieldBreak(){const S=Sfx.S;if(S){S.tone(900,'square',.18,.09,220);S.noise(.25,.16,'highpass',3500,1500)}}};
const MAP_SIZES = {
  TINY: { cols: 11, rows: 9, name: 'DUEL (11x9)', max: 4 },
  SMALL: { cols: 15, rows: 11, name: 'ARENA (15x11)', max: 4 },
  MEDIUM: { cols: 19, rows: 13, name: 'STADIUM (19x13)', max: 6 },
  LARGE: { cols: 25, rows: 15, name: 'WARZONE (25x15)', max: 8 },
  HUGE: { cols: 31, rows: 19, name: 'MEGALOPOLIS', max: 8 }
};
const MAP_THEMES = { CLASSIC: { id: 'CLASSIC', name: 'CLASSIC' }, NIGHT: { id: 'NIGHT', name: 'NEON' }, RETRO: { id: 'RETRO', name: 'RETRO' }, SILO: { id: 'SILO', name: 'THE SILO' }, BEACH: { id: 'BEACH', name: 'SEASIDE' } };
const POWERUPS = {
  BOMB: { id: 1, icon: '💣', color: '#111', bg: '#475569', text: 'BOMB UP' }, FIRE: { id: 2, icon: '🔥', color: '#FF0000', bg: '#FDE047', text: 'FIRE UP' },
  SPEED: { id: 3, icon: '🛼', color: '#0055FF', bg: '#7DD3FC', text: 'SPEED UP' }, KICK: { id: 4, icon: '🥾', color: '#8B4513', bg: '#FDBA74', text: 'KICK' },
  PUNCH: { id: 5, icon: '🥊', color: '#DC2626', bg: '#FCA5A5', text: 'PUNCH' }, MEGA: { id: 6, icon: '☢️', color: '#9333EA', bg: '#D8B4FE', text: 'MEGA BOMB' },
  DIRTY: { id: 7, icon: '☣️', color: '#16A34A', bg: '#86EFAC', text: 'DIRTY BOMB' }, SKULL: { id: 8, icon: '☠️', color: '#111', bg: '#94A3B8', text: 'CURSED' },
  SHIELD: { id: 9, icon: '🛡️', color: '#0891B2', bg: '#67E8F9', text: 'SHIELD' }, GHOST: { id: 10, icon: '👻', color: '#475569', bg: '#F1F5F9', text: 'GHOST' },
  GLOVE: { id: 11, icon: '🧤', color: '#FFF', bg: '#3B82F6', text: 'GLOVE' }, HEART: { id: 13, icon: '❤️', color: '#DB2777', bg: '#F9A8D4', text: '1-UP' },
  DINO: { id: 16, icon: '🦖', color: '#16A34A', bg: '#4ADE80', text: 'DINO MOUNT' }, MECH: { id: 17, icon: '🤖', color: '#64748B', bg: '#94A3B8', text: 'MECH SUIT' },
  HORSE: { id: 18, icon: '🐎', color: '#92400E', bg: '#F59E0B', text: 'HORSE MOUNT' }, DOLPHIN: { id: 19, icon: '🐬', color: '#0284C7', bg: '#7DD3FC', text: 'AQUA MOUNT' }
};
const GAME_MODES = {
  CLASSIC: { id: 'classic', name: 'CLASSIC', isTeam: false, timer: 180, suddenDeath: true, startLives: 1, botSpeed: 0.8 },
  TEAM_3V3: { id: 'team', name: 'TEAM BATTLE', isTeam: true, timer: 180, suddenDeath: true, startLives: 1, botSpeed: 0.9 },
  BOSS: { id: 'boss', name: 'BOSS RAID', isTeam: true, timer: 300, suddenDeath: false, startLives: 3, botSpeed: 0.9 },
  CRAZY: { id: 'crazy', name: 'CRAZY MOUNTS', isTeam: false, timer: 180, suddenDeath: true, startLives: 1, botSpeed: 1.0 },
  HARDCORE: { id: 'hardcore', name: 'EXPERT', isTeam: false, timer: -1, suddenDeath: false, startLives: 1, botSpeed: 1.25 },
  CUSTOM: { id: 'custom', name: 'CUSTOM BATTLE', isTeam: false, timer: 180, suddenDeath: true, startLives: 1, botSpeed: 0.9 }
};
const HELMETS = [
  { id: 0, name: 'NONE' }, { id: 1, name: 'KNIGHT' }, { id: 2, name: 'NINJA' }, { id: 3, name: 'CROWN' }, 
  { id: 4, name: 'ASTRO' }, { id: 5, name: 'CYBER' }, { id: 6, name: 'WIZARD' }, { id: 7, name: 'SAMURAI' }, 
  { id: 8, name: 'SPARTAN' }, { id: 9, name: 'VIKING' }, { id: 10, name: 'NEKO' }, { id: 11, name: 'HALO' },
  { id: 12, name: 'PIRATE' }, { id: 13, name: 'ALIEN' }, { id: 14, name: 'PUMPKIN' }, { id: 15, name: 'HORNS' },
  { id: 16, name: 'DEMON' }, { id: 17, name: 'ANGEL' }, { id: 18, name: 'DIVER' }, { id: 19, name: 'PLAGUE' },
  { id: 20, name: 'MUSHROOM' }
];
const GLOVES = [
  { id: 0, name: 'STANDARD' }, { id: 1, name: 'BOXING' }, { id: 2, name: 'CLAWS' }, 
  { id: 3, name: 'ROBOTIC' }, { id: 4, name: 'WRAPS' }, { id: 5, name: 'SPIKED' },
  { id: 6, name: 'ENERGY' }, { id: 7, name: 'HOOKS' }, { id: 8, name: 'FLAMING' }, { id: 9, name: 'SHIELDED' }
];
const SHOES = [
  { id: 0, name: 'SNEAKERS' }, { id: 1, name: 'HEAVY BOOTS' }, { id: 2, name: 'HOVER JETS' }, 
  { id: 3, name: 'TABI' }, { id: 4, name: 'BEAST CLAWS' }, { id: 5, name: 'SPRINGS' },
  { id: 6, name: 'WHEELS' }, { id: 7, name: 'NINJA SOCKS' }, { id: 8, name: 'CLEATS' }, { id: 9, name: 'MAGNETIC' }
];
const CUSTOM_COLORS = [
  '#FFFFFF', '#FF0055', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#111111', '#EC4899', 
  '#06B6D4', '#EAB308', '#F97316', '#64748B', '#84CC16', '#D946EF', '#14B8A6', '#6366F1'
];
const BOT_COLORS = [
  { body: '#333333', glove: '#00FF00', shoe: '#00FF00', visor: '#FF0000' }, { body: '#FF0000', glove: '#0055FF', shoe: '#0055FF', visor: '#FFFF00' },    
  { body: '#0000FF', glove: '#FFFF00', shoe: '#FFFF00', visor: '#FF00FF' }, { body: '#F59E0B', glove: '#8B5CF6', shoe: '#8B5CF6', visor: '#10B981' },     
  { body: '#8B5CF6', glove: '#F59E0B', shoe: '#F59E0B', visor: '#FFFFFF' }, { body: '#10B981', glove: '#EC4899', shoe: '#EC4899', visor: '#FDE047' },
  { body: '#06B6D4', glove: '#EAB308', shoe: '#EAB308', visor: '#FF0055' }
];
const getRgba = (hex, alpha) => {
  let h = hex.replace('#', ''); if(h.length === 3) h = [...h].map(c => c+c).join('');
  return `rgba(${parseInt(h.substring(0,2),16)},${parseInt(h.substring(2,4),16)},${parseInt(h.substring(4,6),16)},${alpha})`;
};
const GameJuice = {
  particles: [], shockwaves: [], shakeIntensity: 0,
  triggerShake: (intensity) => { GameJuice.shakeIntensity = Math.max(GameJuice.shakeIntensity, intensity); },
  emitDebris: (c, r, themeId) => {
    if (GameJuice.particles.length > 500) return; const isRetro = themeId === 'RETRO';
    for(let i=0; i<10; i++) GameJuice.particles.push({ x: c*TILE_SIZE+TILE_SIZE/2, y: r*TILE_SIZE+TILE_SIZE/2, vx: (Math.random() - 0.5) * 16, vy: (Math.random() - 0.5) * 16 - 6, vz: 4 + Math.random()*8, life: 1.0, maxLife: 0.4 + Math.random()*0.5, color: isRetro ? '#E11D48' : ['#E68A45', '#C27A3E', '#A45D23'][Math.floor(Math.random()*3)], type: 'wood', size: 4 + Math.random()*5, rot: Math.random()*Math.PI*2, rotV: (Math.random()-0.5)*0.8 });
  },
  emitDust: (x, y, color='rgba(255,255,255,0.4)') => {
    if (GameJuice.particles.length > 500 || Math.random() > 0.4) return; 
    GameJuice.particles.push({ x, y: y+10, vx: (Math.random()-0.5)*2, vy: -Math.random()*2, vz: 0, life: 1.0, maxLife: 0.2 + Math.random()*0.2, color, type: 'dust', size: 2+Math.random()*3 });
  },
  emitSmoke: (x, y, color='#444') => {
     if (GameJuice.particles.length > 500) return;
     for(let i=0; i<2; i++) GameJuice.particles.push({ x: x + (Math.random()-0.5)*15, y: y + (Math.random()-0.5)*15, vx: (Math.random()-0.5)*3, vy: -5 - Math.random()*10, vz: 0, life: 1.0, maxLife: 0.3 + Math.random()*0.3, color, type: 'smoke', size: 6 + Math.random()*6 });
  },
  emitSparks: (x, y, color) => {
     if (GameJuice.particles.length > 500) return;
     for(let i=0; i<10; i++) GameJuice.particles.push({ x, y, vx: (Math.random()-0.5)*20, vy: (Math.random()-0.5)*20, vz: 5 + Math.random()*8, life: 1.0, maxLife: 0.3 + Math.random()*0.3, color, type: 'spark', size: 2 + Math.random()*3 });
  },
  emitText: (x, y, text, color='#FFD700') => { GameJuice.particles.push({ x, y, vx: 0, vy: -30, vz: 0, life: 1.5, maxLife: 1.5, text, type: 'text', color }); },
  emitShockwave: (x, y, color) => { GameJuice.shockwaves.push({ x, y, radius: 10, maxRadius: TILE_SIZE * 1.5, life: 1.0, color }); },
  update: (dt) => {
    if (GameJuice.shakeIntensity > 0) GameJuice.shakeIntensity *= 0.85;
    for (let i = GameJuice.shockwaves.length - 1; i >= 0; i--) { let sw = GameJuice.shockwaves[i]; sw.life -= (dt/400); sw.radius += 100 * (dt/1000); if (sw.life <= 0) GameJuice.shockwaves.splice(i, 1); }
    for (let i = GameJuice.particles.length - 1; i >= 0; i--) {
      let p = GameJuice.particles[i]; p.life -= (dt/1000);
      if (p.life <= 0) { GameJuice.particles.splice(i, 1); continue; }
      p.x += p.vx * (dt/16); p.y += p.vy * (dt/16);
      if (p.type === 'wood' || p.type === 'spark') {
          if (p.vz !== undefined) { p.y -= p.vz * (dt/16); p.vz -= 1.2 * (dt/16); if (p.vz < 0 && p.y > p.y + p.vz) { p.vz *= -0.5; p.vx *= 0.7; p.vy *= 0.7; } }
          if (p.type === 'wood') p.rot += p.rotV;
          if (p.type === 'spark') { p.vx *= 0.90; p.vy *= 0.90; }
      } else if (p.type === 'smoke' || p.type === 'dust') { p.size += 15 * (dt/1000); p.vx *= 0.95; p.vy *= 0.95; }
    }
  }
};
const BotAI = {
  getWalkable: (c, r, s, bot, ignoreBombC, ignoreBombR) => {
    if (c < 0 || c >= s.cols || r < 0 || r >= s.rows) return false;
    if (s.board[r*s.cols + c] === 1) return false;
    if (!bot.isGhost && s.board[r*s.cols + c] === 2) return false;
    if (s.bombs.some(b => b.c === c && b.r === r && b.dx === 0 && b.dy === 0 && !b.isFlying && !b.carriedBy && !(c === ignoreBombC && r === ignoreBombR))) return false;
    if (s.boss && s.boss.active) { const bc = Math.floor(s.boss.x/TILE_SIZE); const br = Math.floor(s.boss.y/TILE_SIZE); if (c >= bc && c <= bc+1 && r >= br && r <= br+1) return false; }
    return true;
  },
  buildDangerMap: (s, additionalBombs = []) => {
    let map = Array(s.cols * s.rows).fill(0); 
    const allBombs = [...s.bombs.filter(b=>!b.carriedBy && !b.isFlying), ...additionalBombs];
    s.explosions.forEach(e => { if(e.c >= 0 && e.c < s.cols && e.r >= 0 && e.r < s.rows) map[e.r*s.cols + e.c] = 2; });
    if (s.boss && s.boss.active && s.boss.state === 'charge_laser') {
        for(let c=0; c<s.cols; c++) map[Math.floor(s.boss.y/TILE_SIZE) * s.cols + c] = 2;
        for(let r=0; r<s.rows; r++) map[r * s.cols + Math.floor(s.boss.x/TILE_SIZE)] = 2;
    }
    allBombs.forEach(b => {
        const threatLevel = b.timer < 800 ? 2 : 1; 
        if(b.c >= 0 && b.c < s.cols && b.r >= 0 && b.r < s.rows) map[b.r*s.cols + b.c] = Math.max(map[b.r*s.cols + b.c], threatLevel); 
        if (b.isDirty || b.isMega) {
            const rRad = b.isDirty ? Math.min(6, 3 + Math.floor(b.range / 2)) : Math.min(4, b.range); 
            for(let r = -rRad; r <= rRad; r++) for(let c = -rRad; c <= rRad; c++) {
               const nc = b.c+c, nr = b.r+r; if(nc>0 && nc<s.cols-1 && nr>0 && nr<s.rows-1 && s.board[nr*s.cols + nc] !== 1) map[nr*s.cols + nc] = Math.max(map[nr*s.cols + nc], threatLevel);
            }
        } else {
            [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}].forEach(d => {
                for(let i=1; i<=b.range; i++) {
                   let nc = b.c + d.x*i, nr = b.r + d.y*i;
                   if(nc<=0 || nc>=s.cols-1 || nr<=0 || nr>=s.rows-1 || s.board[nr*s.cols + nc] === 1) break; 
                   map[nr*s.cols + nc] = Math.max(map[nr*s.cols + nc], threatLevel); if(s.board[nr*s.cols + nc] === 2) break; 
                }
            });
        }
    });
    return map;
  },
  bfsFindPath: (startC, startR, targetCond, dangerMap, s, bot, maxDepth = 40, ignoreDanger = false) => {
    if (targetCond(startC, startR)) return []; 
    let queue = [{c: startC, r: startR, path: []}]; let visited = new Set([`${startC},${startR}`]);
    const dirs = [[0,-1],[0,1],[-1,0],[1,0]].sort(() => Math.random() - 0.5);
    while (queue.length > 0) {
      let curr = queue.shift(); if (curr.path.length >= maxDepth) continue;
      for (const [dc, dr] of dirs) {
        const nc = curr.c + dc; const nr = curr.r + dr;
        if (BotAI.getWalkable(nc, nr, s, bot, startC, startR) && !visited.has(`${nc},${nr}`)) {
          if (!ignoreDanger && dangerMap[nr * s.cols + nc] > 0) continue;
          if (ignoreDanger && dangerMap[nr * s.cols + nc] === 2) continue; 
          visited.add(`${nc},${nr}`); const newPath = [...curr.path, {c: nc, r: nr}];
          if (targetCond(nc, nr)) return newPath; queue.push({c: nc, r: nr, path: newPath});
        }
      }
    }
    return null; 
  },
  isSafeToDropBombAt: (myC, myR, bot, s) => {
      const activeCount = s.bombs.filter(b => b.owner === bot.id && !b.exploded).length;
      const testBomb = { c: myC, r: myR, range: bot.range, isDirty: bot.hasDirty && activeCount===0, isMega: bot.hasMega && activeCount===0 && !bot.hasDirty, dx: 0, dy: 0, timer: 3000 };
      const futureDangerMap = BotAI.buildDangerMap(s, [testBomb]);
      if (s.mode.isTeam) {
          const teammates = s.players.filter(p => p.team === bot.team && p.id !== bot.id && p.alive);
          for (let tm of teammates) { const tmC = Math.floor(tm.x/TILE_SIZE); const tmR = Math.floor(tm.y/TILE_SIZE); if (futureDangerMap[tmR*s.cols + tmC] > 0) return false; }
      }
      let queue = [{c: myC, r: myR, dist: 0}]; let visited = new Set([`${myC},${myR}`]);
      const dirs = [[0,-1],[0,1],[-1,0],[1,0]];
      while (queue.length > 0) {
          let {c, r, dist} = queue.shift();
          if (futureDangerMap[r * s.cols + c] === 0) return true; 
          if (dist > 6) continue; 
          for (const [dc, dr] of dirs) {
              const nc = c + dc; const nr = r + dr;
              if (BotAI.getWalkable(nc, nr, s, bot, myC, myR) && !visited.has(`${nc},${nr}`)) {
                  if (futureDangerMap[nr * s.cols + nc] !== 2) { visited.add(`${nc},${nr}`); queue.push({c: nc, r: nr, dist: dist + 1}); }
              }
          }
      }
      return false; 
  },
  isSafeToDropBomb: (bot, s) => BotAI.isSafeToDropBombAt(Math.floor(bot.x/TILE_SIZE), Math.floor(bot.y/TILE_SIZE), bot, s)
};
const Renderer = {
  drawItemBox: (ctx, type, cx, cy, z, frame) => {
    const time = Date.now() / 1000; const hover = Math.sin(time * 3 + cx) * 5; const drawY = cy - z + hover;
    ctx.fillStyle = `rgba(0,0,0,${Math.max(0.1, 0.4 - (z || 0)/100)})`; ctx.beginPath(); ctx.ellipse(cx, cy+18, 14, 5, 0, 0, Math.PI*2); ctx.fill();
    const glow = ctx.createRadialGradient(cx, cy+10, 0, cx, cy+10, 25); glow.addColorStop(0, getRgba(type.bg, 0.5)); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(cx-25, cy-15, 50, 50);
    ctx.save(); ctx.translate(cx, drawY); ctx.scale(.82 + .18 * Math.sin(time*2.5 + cx), 1); 
    ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#94A3B8'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI); ctx.fill(); 
    const gemGrad = ctx.createRadialGradient(-5, -5, 0, 0, 0, 14); gemGrad.addColorStop(0, '#FFF'); gemGrad.addColorStop(1, type.bg);
    ctx.fillStyle = gemGrad; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#111'; ctx.font = 'bold 18px Arial'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(type.icon, 0, 1); ctx.textBaseline='alphabetic';
    ctx.restore();
  },
  drawGlove: (ctx, type, color, x, y, isRight) => {
      ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
      if (type === 1) { // Boxing
          ctx.beginPath(); ctx.roundRect(-7, -7, 14, 14, 4); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#FFF'; ctx.fillRect(isRight ? -4 : 2, -4, 2, 8);
      } else if (type === 2) { // Claws
          ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#E2E8F0';
          ctx.beginPath(); ctx.moveTo(isRight?5:-5, -3); ctx.lineTo(isRight?12:-12, -4); ctx.lineTo(isRight?4:-4, 0); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(isRight?5:-5, 3); ctx.lineTo(isRight?12:-12, 4); ctx.lineTo(isRight?4:-4, 0); ctx.fill(); ctx.stroke();
      } else if (type === 3) { // Robot
          ctx.fillStyle = '#94A3B8'; ctx.fillRect(-6, -5, 12, 10); ctx.strokeRect(-6, -5, 12, 10);
          ctx.fillStyle = color; ctx.fillRect(-4, -3, 8, 6);
      } else if (type === 4) { // Wraps
          ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#E2E8F0'; ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(6, 2); ctx.moveTo(-6, 2); ctx.lineTo(6, -2); ctx.stroke();
      } else if (type === 5) { // Spiked
          ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#111'; ctx.fillRect(-2, -8, 4, 4); ctx.fillRect(-2, 4, 4, 4); ctx.fillRect(isRight?4:-8, -2, 4, 4);
      } else if (type === 6) { // Energy
          ctx.fillStyle = '#06B6D4'; 
          ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI*2); ctx.fill(); 
          ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI*2); ctx.fill();
      } else if (type === 7) { // Hooks
          ctx.fillStyle = '#475569'; ctx.fillRect(-4, -4, 8, 8); ctx.strokeRect(-4, -4, 8, 8);
          ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(isRight?8:-8, -12, 0, -16); ctx.stroke(); ctx.lineWidth = 1.5;
      } else if (type === 8) { // Flaming
          ctx.fillStyle = '#EA580C'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#FDE047'; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(0, -10); ctx.lineTo(4, 0); ctx.fill();
          ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(isRight?6:-6, -8); ctx.lineTo(2, 0); ctx.fill();
      } else if (type === 9) { // Shielded
          ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(-6, -6, 12, 12, 3); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      } else { // Standard
          ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
  },
  drawShoe: (ctx, type, color, x, y, isRight) => {
      ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
      if (type === 1) { // Heavy Boots
          ctx.beginPath(); ctx.roundRect(-6, -4, 12, 10, 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#333'; ctx.fillRect(-7, 4, 14, 3);
      } else if (type === 2) { // Hover Jets
          ctx.beginPath(); ctx.ellipse(0, 0, 7, 5, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#06B6D4'; ctx.beginPath(); ctx.ellipse(0, 4, 4, 2, 0, 0, Math.PI*2); ctx.fill();
          ctx.fillRect(-2, 4, 4, 4);
      } else if (type === 3) { // Tabi
          ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#111'; ctx.fillRect(isRight?-1:-1, 2, 2, 4);
      } else if (type === 4) { // Beast Claws
          ctx.beginPath(); ctx.ellipse(0, 0, 6, 4, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.moveTo(-4, 3); ctx.lineTo(-4, 8); ctx.lineTo(-2, 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, 9); ctx.lineTo(2, 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(4, 3); ctx.lineTo(4, 8); ctx.lineTo(2, 4); ctx.fill();
      } else if (type === 5) { // Springs
          ctx.beginPath(); ctx.arc(0, -2, 5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#94A3B8'; ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(4, 4); ctx.lineTo(-4, 6); ctx.lineTo(4, 8); ctx.stroke();
      } else if (type === 6) { // Wheels
          ctx.beginPath(); ctx.roundRect(-6, -2, 12, 6, 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-3, 6, 3, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(3, 6, 3, 0, Math.PI*2); ctx.fill();
      } else if (type === 7) { // Ninja Socks
          ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(0, 1, 5, 6, Math.PI/2, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#FFF'; ctx.beginPath(); ctx.moveTo(isRight?2:-2, -4); ctx.lineTo(isRight?2:-2, 6); ctx.stroke();
      } else if (type === 8) { // Cleats
          ctx.beginPath(); ctx.ellipse(0, 1, 6, 5, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(-3, 9); ctx.lineTo(-2, 6); ctx.fill(); ctx.beginPath(); ctx.moveTo(2, 6); ctx.lineTo(3, 9); ctx.lineTo(4, 6); ctx.fill();
      } else if (type === 9) { // Magnetic
          ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.roundRect(-7, -2, 14, 8, 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#E2E8F0'; ctx.fillRect(-7, 6, 4, 3); ctx.fillRect(3, 6, 4, 3); ctx.strokeRect(-7, 6, 4, 3); ctx.strokeRect(3, 6, 4, 3);
      } else { // Sneakers
          ctx.beginPath(); ctx.ellipse(0, 1, 5, 6, Math.PI/2, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#FFF'; ctx.fillRect(isRight?3:-5, -2, 2, 6);
      }
      ctx.restore();
  },
  drawPlayer: (ctx, p, frame) => {
    if (!p.alive) return;
    ctx.save();
    if (p.iFrames > 0) { if (Math.floor(Date.now() / 150) % 2 === 0) ctx.globalAlpha = 0.3; } 
    else if (p.isGhost) { ctx.globalAlpha = 0.6; }
    const bounce = p.moving && p.mount !== 19 ? Math.abs(Math.sin(frame * 0.3)) * 6 : 0;
    const waddle = p.moving && p.mount !== 19 ? Math.sin(frame * 0.3) * 0.1 : 0;
    const drawY = p.y - bounce - (p.z || 0);
    if (p.isDiving > 0) {
        ctx.fillStyle = '#0284C7'; 
        ctx.beginPath(); ctx.moveTo(p.x, p.y + 10); ctx.quadraticCurveTo(p.x - 10, p.y + 15, p.x - 15, p.y); 
        ctx.quadraticCurveTo(p.x, p.y - 25, p.x + 15, p.y); ctx.quadraticCurveTo(p.x + 10, p.y + 15, p.x, p.y + 10); ctx.fill();
        GameJuice.emitDust(p.x, p.y, 'rgba(125, 211, 252, 0.6)'); 
        ctx.restore(); return; 
    }
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; 
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, p.mount ? 22 : 14, p.mount ? 12 : 7, 0, 0, Math.PI*2); ctx.fill();
    ctx.translate(p.x, drawY); ctx.rotate(waddle);
    if (p.mount) {
        if (p.mount === 16) { 
            const dGrad = ctx.createLinearGradient(0, -10, 0, 15); dGrad.addColorStop(0, '#4ADE80'); dGrad.addColorStop(1, '#14532D');
            ctx.fillStyle = dGrad; ctx.beginPath(); ctx.roundRect(-14, -5, 28, 22, 8); ctx.fill(); 
            ctx.fillStyle = '#FDE047'; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-10, -6); ctx.lineTo(-6, 0); ctx.fill(); ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(10, -6); ctx.lineTo(14, 0); ctx.fill();
            ctx.fillStyle = '#22C55E'; ctx.beginPath(); ctx.roundRect(6, -18, 16, 18, 6); ctx.fill();
            ctx.fillStyle = '#DC2626'; ctx.fillRect(16, -12, 4, 2); ctx.fillStyle = '#FFF'; ctx.fillRect(18, -4, 4, 4); 
            ctx.fillStyle = dGrad; ctx.beginPath(); ctx.moveTo(-12, 10); ctx.lineTo(-28, 15); ctx.lineTo(-12, 18); ctx.fill();
            ctx.fillStyle = '#064E3B'; ctx.fillRect(-8, 15, 6, 12); ctx.fillRect(6, 15, 6, 12); 
        } else if (p.mount === 17) { 
            const mGrad = ctx.createLinearGradient(0, -10, 0, 20); mGrad.addColorStop(0, '#94A3B8'); mGrad.addColorStop(1, '#475569');
            ctx.fillStyle = mGrad; ctx.beginPath(); ctx.roundRect(-22, -10, 44, 28, 4); ctx.fill(); ctx.fillStyle = '#1E293B'; ctx.fillRect(-12, 0, 24, 10); 
            ctx.fillStyle = '#94A3B8'; ctx.beginPath(); ctx.roundRect(-30, -10, 10, 16, 2); ctx.fill(); ctx.beginPath(); ctx.roundRect(20, -10, 10, 16, 2); ctx.fill();
            ctx.fillStyle = '#334155'; ctx.fillRect(-14, 18, 10, 12); ctx.fillRect(4, 18, 10, 12); 
            ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(0, -5, 6, 0, Math.PI*2); ctx.fill(); 
        } else if (p.mount === 18) {
            const hGrad = ctx.createLinearGradient(0, -5, 0, 11); hGrad.addColorStop(0, '#B45309'); hGrad.addColorStop(1, '#78350F');
            ctx.fillStyle = hGrad; ctx.beginPath(); ctx.roundRect(-16, -5, 32, 16, 4); ctx.fill(); ctx.beginPath(); ctx.roundRect(8, -20, 12, 20, 4); ctx.fill(); 
            ctx.fillStyle = '#000'; ctx.fillRect(16, -16, 3, 3); ctx.fillStyle = '#111'; ctx.fillRect(4, -20, 4, 16); 
            ctx.fillStyle = '#451A03'; ctx.fillRect(-12, 11, 4, 14); ctx.fillRect(8, 11, 4, 14); ctx.fillStyle = '#F59E0B'; ctx.fillRect(-8, -6, 16, 4); 
        } else if (p.mount === 19) {
            const aquaGrad = ctx.createLinearGradient(0, -10, 0, 10); aquaGrad.addColorStop(0, '#38BDF8'); aquaGrad.addColorStop(1, '#0369A1');
            ctx.fillStyle = aquaGrad; ctx.beginPath(); ctx.ellipse(0, 5, 22, 14, 0, 0, Math.PI*2); ctx.fill(); 
            ctx.beginPath(); ctx.moveTo(-20, 5); ctx.lineTo(-35, -5); ctx.lineTo(-30, 15); ctx.fill(); 
            ctx.fillStyle = '#0284C7'; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(-8, -18); ctx.lineTo(8, -5); ctx.fill(); 
            ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.ellipse(0, 12, 18, 6, 0, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(12, 0, 3, 3); 
        }
        ctx.translate(0, -22); ctx.scale(0.65, 0.65); 
    }
    const isUp = p.dir === 'up'; const isDown = p.dir === 'down'; const isSide = p.dir === 'left' || p.dir === 'right';
    if (p.helmet === 11) {
       ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -38, 14, 4, 0, Math.PI, Math.PI*2); ctx.stroke();
    }
    if (p.hasShield) {
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.8)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, -6, 26, 0, Math.PI*2); ctx.stroke();
    }
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#111'; ctx.lineJoin = 'round';
    const bGrad = ctx.createLinearGradient(0, -20, 0, 10);
    bGrad.addColorStop(0, p.body); bGrad.addColorStop(1, shade(p.body, .62));
    ctx.fillStyle = bGrad; const bw = isSide ? 22 : 30; 
    const legWalk = isSide ? Math.sin(frame * 0.4) * 8 : 0;
    if (isDown || isUp) {
        Renderer.drawShoe(ctx, p.shoe, p.limb, -8, 16 + (p.moving?Math.abs(Math.sin(frame*0.4))*4:0), false);
        Renderer.drawShoe(ctx, p.shoe, p.limb, 8, 16 + (p.moving?Math.abs(Math.cos(frame*0.4))*4:0), true);
    } else {
        Renderer.drawShoe(ctx, p.shoe, p.limb, -4 + legWalk, 16, false);
        Renderer.drawShoe(ctx, p.shoe, p.limb, 4 - legWalk, 16, true);
    }
    
    ctx.beginPath(); ctx.roundRect(-bw/2, -10, bw, 24, 6); ctx.fill(); ctx.stroke();
    
    const armSwing = p.moving ? Math.sin(frame * 0.4) * 10 : 0;
    if (isDown || isUp) {
        Renderer.drawGlove(ctx, p.glove, p.gloveColor || p.limb, -16, 6 + armSwing, false);
        Renderer.drawGlove(ctx, p.glove, p.gloveColor || p.limb, 16, 6 - armSwing, true);
    } else {
        Renderer.drawGlove(ctx, p.glove, p.gloveColor || p.limb, p.dir==='left'?-14:14, 6, isSide);
    }
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, -18, 16, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    if (!isUp) {
        const visorWidth = isSide ? 14 : 20; const vxOffset = isSide ? (p.dir === 'left' ? -12 : -2) : -10;
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.roundRect(vxOffset, -24, visorWidth, 6, 2); ctx.fill();
        ctx.fillStyle = p.visor || '#00FFFF';
        ctx.beginPath(); ctx.roundRect(vxOffset + 2, -22, visorWidth - 4, 2, 1); ctx.fill(); 
    }
    if (p.helmet === 1) { // Knight
        ctx.fillStyle = '#94A3B8'; ctx.beginPath(); ctx.arc(0, -20, 17, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillRect(-17, -20, 34, 14); ctx.strokeRect(-17, -20, 34, 14); ctx.fillStyle = '#111'; ctx.fillRect(-8, -16, 16, 4); 
    } else if (p.helmet === 2) { // Ninja
        ctx.fillStyle = p.body; ctx.beginPath(); ctx.arc(0, -18, 16.5, 0, Math.PI*2); ctx.fill(); 
        ctx.fillStyle = '#FFE4C4'; ctx.fillRect(-10, -26, 20, 10); ctx.fillStyle = '#111'; ctx.fillRect(-6, -24, 4, 4); ctx.fillRect(2, -24, 4, 4); 
        ctx.fillStyle = '#DC2626'; ctx.fillRect(-16, -20, 32, 4);
    } else if (p.helmet === 3) { // Crown
        ctx.fillStyle = '#FBBF24'; ctx.beginPath(); ctx.moveTo(-14, -26); ctx.lineTo(-18, -40); ctx.lineTo(-8, -32); ctx.lineTo(0, -42); ctx.lineTo(8, -32); ctx.lineTo(18, -40); ctx.lineTo(14, -26); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(0, -32, 3, 0, Math.PI*2); ctx.fill();
    } else if (p.helmet === 4) { // Astro
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'; ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -18, 20, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    } else if (p.helmet === 5) { // Cyber
        ctx.fillStyle = '#1E293B'; ctx.beginPath(); ctx.arc(0, -22, 17, Math.PI, 0); ctx.fill(); ctx.fillStyle = p.visor; ctx.fillRect(-17, -22, 34, 8); 
    } else if (p.helmet === 6) { // Wizard
        ctx.fillStyle = '#312E81'; ctx.beginPath(); ctx.moveTo(-16, -24); ctx.lineTo(16, -24); ctx.lineTo(0, -50); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, -24, 24, 6, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FBBF24'; ctx.fillRect(-4, -28, 8, 6);
    } else if (p.helmet === 7) { // Samurai
        ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(0, -20, 18, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#DC2626'; ctx.fillRect(-22, -22, 44, 4); ctx.fillStyle = '#FBBF24'; ctx.beginPath(); ctx.arc(0, -32, 10, 0, Math.PI, true); ctx.fill();
    } else if (p.helmet === 8) { // Spartan
        ctx.fillStyle = '#B45309'; ctx.beginPath(); ctx.arc(0, -18, 17, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillRect(-4, -24, 8, 12); ctx.strokeRect(-4, -24, 8, 12); ctx.fillStyle = '#DC2626'; ctx.beginPath(); ctx.moveTo(-10, -36); ctx.lineTo(10, -36); ctx.lineTo(14, -24); ctx.lineTo(-14, -24); ctx.fill();
    } else if (p.helmet === 9) { // Viking
        ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(0, -18, 17, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F3F4F6'; ctx.beginPath(); ctx.moveTo(-14, -24); ctx.quadraticCurveTo(-24, -35, -28, -30); ctx.quadraticCurveTo(-20, -16, -14, -18); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(14, -24); ctx.quadraticCurveTo(24, -35, 28, -30); ctx.quadraticCurveTo(20, -16, 14, -18); ctx.fill(); ctx.stroke();
    } else if (p.helmet === 10) { // Neko
        ctx.fillStyle = p.body; ctx.beginPath(); ctx.moveTo(-12, -26); ctx.lineTo(-18, -42); ctx.lineTo(-4, -32); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(12, -26); ctx.lineTo(18, -42); ctx.lineTo(4, -32); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F472B6'; ctx.beginPath(); ctx.moveTo(-12, -28); ctx.lineTo(-15, -36); ctx.lineTo(-7, -31); ctx.fill(); ctx.beginPath(); ctx.moveTo(12, -28); ctx.lineTo(15, -36); ctx.lineTo(7, -31); ctx.fill();
    } else if (p.helmet === 11) { // Halo Front
        ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -38, 14, 4, 0, 0, Math.PI); ctx.stroke();
    } else if (p.helmet === 12) { // Pirate
       ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(-20, -22); ctx.lineTo(20, -22); ctx.lineTo(10, -40); ctx.lineTo(-10, -40); ctx.fill(); ctx.stroke();
       ctx.fillStyle = '#FFF'; ctx.font = '10px Arial'; ctx.fillText('☠', 0, -26);
    } else if (p.helmet === 13) { // Alien
       ctx.fillStyle = '#84CC16'; ctx.beginPath(); ctx.arc(0, -18, 16.5, 0, Math.PI*2); ctx.fill(); 
       ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(-6, -20, 4, 6, -Math.PI/6, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.ellipse(6, -20, 4, 6, Math.PI/6, 0, Math.PI*2); ctx.fill();
    } else if (p.helmet === 14) { // Pumpkin
       ctx.fillStyle = '#EA580C'; ctx.beginPath(); ctx.arc(0, -18, 17, 0, Math.PI*2); ctx.fill(); ctx.stroke();
       ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(-8, -24); ctx.lineTo(-2, -20); ctx.lineTo(-8, -16); ctx.fill(); ctx.beginPath(); ctx.moveTo(8, -24); ctx.lineTo(2, -20); ctx.lineTo(8, -16); ctx.fill();
       ctx.fillStyle = '#166534'; ctx.fillRect(-2, -40, 4, 6);
    } else if (p.helmet === 15) { // Horns
       ctx.fillStyle = '#DC2626'; ctx.beginPath(); ctx.moveTo(-10, -26); ctx.quadraticCurveTo(-20, -35, -15, -45); ctx.quadraticCurveTo(-5, -35, -6, -26); ctx.fill(); ctx.stroke();
       ctx.beginPath(); ctx.moveTo(10, -26); ctx.quadraticCurveTo(20, -35, 15, -45); ctx.quadraticCurveTo(5, -35, 6, -26); ctx.fill(); ctx.stroke();
    } else if (p.helmet === 16) { // Demon
       ctx.fillStyle = '#7F1D1D'; ctx.beginPath(); ctx.arc(0, -18, 17, 0, Math.PI*2); ctx.fill(); ctx.stroke();
       ctx.fillStyle = '#000'; ctx.fillRect(-8, -24, 16, 6);
       ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(-10, -28); ctx.quadraticCurveTo(-25, -45, -15, -55); ctx.quadraticCurveTo(-5, -45, -6, -28); ctx.fill(); ctx.stroke();
       ctx.beginPath(); ctx.moveTo(10, -28); ctx.quadraticCurveTo(25, -45, 15, -55); ctx.quadraticCurveTo(5, -45, 6, -28); ctx.fill(); ctx.stroke();
    } else if (p.helmet === 17) { // Angel
       ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(0, -18, 16, 0, Math.PI*2); ctx.fill(); ctx.stroke();
       ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -42, 12, 3, 0, 0, Math.PI*2); ctx.stroke(); ctx.lineWidth = 1.5;
       ctx.fillStyle = '#E0F2FE'; ctx.beginPath(); ctx.ellipse(-20, -18, 10, 5, -Math.PI/6, 0, Math.PI*2); ctx.fill(); ctx.stroke();
       ctx.beginPath(); ctx.ellipse(20, -18, 10, 5, Math.PI/6, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    } else if (p.helmet === 18) { // Diver
       ctx.fillStyle = '#B45309'; ctx.beginPath(); ctx.arc(0, -18, 19, 0, Math.PI*2); ctx.fill(); ctx.stroke();
       ctx.fillStyle = '#78350F'; ctx.fillRect(-20, -18, 40, 10);
       ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(0, -22, 8, 0, Math.PI*2); ctx.fill(); ctx.stroke();
       ctx.strokeStyle = '#FCD34D'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -22, 8, 0, Math.PI*2); ctx.stroke(); ctx.lineWidth = 1.5;
    } else if (p.helmet === 19) { // Plague
       ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(0, -18, 17, 0, Math.PI*2); ctx.fill(); ctx.stroke();
       ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(-6, -20); ctx.lineTo(6, -20); ctx.lineTo(0, 10); ctx.fill(); ctx.stroke();
       ctx.fillStyle = '#DC2626'; ctx.beginPath(); ctx.arc(-8, -22, 4, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(8, -22, 4, 0, Math.PI*2); ctx.fill();
    } else if (p.helmet === 20) { // Mushroom
       ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(0, -22, 22, Math.PI, 0); ctx.fill(); ctx.stroke();
       ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(0, -32, 4, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(-12, -26, 4, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(12, -26, 4, 0, Math.PI*2); ctx.fill();
       ctx.fillStyle = '#FCA5A5'; ctx.fillRect(-22, -22, 44, 4);
    }
    ctx.rotate(-waddle); 
    if (p.skullTimer > 0) { ctx.fillStyle='#A0A'; ctx.font='bold 20px Arial'; ctx.fillText('☠', -25, -25); }
    if (p.hasDirty) { ctx.fillStyle='#10B981'; ctx.font='bold 16px Arial'; ctx.fillText('☣', 25, -25); }
    else if (p.hasMega) { ctx.fillStyle='#D946EF'; ctx.font='bold 16px Arial'; ctx.fillText('☢', 25, -25); }
    ctx.fillStyle = '#FFF'; ctx.font = 'italic 800 13px RG,sans-serif'; ctx.textAlign='center';
    ctx.lineWidth = 3; ctx.strokeStyle = '#000'; 
    const textY = p.mount ? -90 : -52;
    ctx.strokeText(p.name, 0, textY); ctx.fillText(p.name, 0, textY);
    if (!p.isBot) {
       ctx.fillStyle = p.humanIdx === 0 ? '#38BDF8' : p.humanIdx === 1 ? '#EF4444' : p.humanIdx === 2 ? '#4ADE80' : '#FACC15';
       ctx.beginPath(); ctx.moveTo(-4, textY - 8); ctx.lineTo(4, textY - 8); ctx.lineTo(0, textY - 3); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  },
  drawBoss: (ctx, boss, frame) => {
     if (!boss || !boss.active) return;
     ctx.save();
     const bounce = Math.abs(Math.sin(frame * 0.1)) * 4; ctx.translate(boss.x, boss.y - bounce);
     ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.beginPath(); ctx.ellipse(0, 40 + bounce, 45, 15, 0, 0, Math.PI*2); ctx.fill();
     const bGrad = ctx.createLinearGradient(0, -40, 0, 40); bGrad.addColorStop(0, '#475569'); bGrad.addColorStop(1, '#0F172A');
     ctx.fillStyle = bGrad; ctx.beginPath(); ctx.roundRect(-40, -40, 80, 80, 16); ctx.fill();
     ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.fillStyle = '#334155'; ctx.fillRect(-30, -30, 60, 20);
     const eyeColor = boss.state === 'charge_laser' ? '#FFF' : '#EF4444'; const eyeGlow = boss.state === 'charge_laser' ? '#38BDF8' : '#DC2626';
     ctx.fillStyle = eyeColor; ctx.beginPath(); ctx.roundRect(-20, 0, 40, 15, 4); ctx.fill(); 
     if (boss.state === 'charge_laser') { ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 7, 20 + Math.random()*15, 0, Math.PI*2); ctx.stroke(); }
     const hpRatio = boss.hp / boss.maxHp; ctx.fillStyle = '#000'; ctx.fillRect(-40, -60, 80, 10);
     ctx.fillStyle = hpRatio > 0.5 ? '#10B981' : (hpRatio > 0.2 ? '#F59E0B' : '#EF4444'); ctx.fillRect(-38, -58, 76 * hpRatio, 6);
     ctx.restore();
  },
  drawBomb: (ctx, b) => {
      const isCritical = b.timer < 500 && !b.isFlying;
      const pulseSpeed = isCritical ? 20 : (b.timer < 1500 ? 50 : 150);
      const scale = 1 + Math.sin(Date.now() / pulseSpeed) * (isCritical ? 0.2 : 0.1);
      const bx = Math.round(b.px); const by = Math.round(b.py) - (b.z || 0); 
      if (!b.carriedBy) { ctx.fillStyle = `rgba(0,0,0,${Math.max(0.1, 0.4 - (b.z || 0)/100)})`; ctx.beginPath(); ctx.ellipse(bx, Math.round(b.py) + 14, 16, 5, 0, 0, Math.PI*2); ctx.fill(); }
      const timeMs = Date.now();
      let shellColor = b.isDirty ? '#064E3B' : (b.isMega ? '#4A044E' : '#1E293B'); let highColor = b.isDirty ? '#10B981' : (b.isMega ? '#D946EF' : '#475569');
      if (isCritical && Math.floor(timeMs / 50) % 2 === 0) { shellColor = '#EF4444'; highColor = '#FCA5A5'; }
      if (isCritical && Math.floor(timeMs / 25) % 2 === 0) { shellColor = '#FFF'; highColor = '#FFF'; }
      const grad = ctx.createRadialGradient(bx-5, by-5, 0, bx, by, 20); grad.addColorStop(0, highColor); grad.addColorStop(1, shellColor);
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(bx, by, 20 * scale, 0, Math.PI*2); ctx.fill(); ctx.lineWidth=2; ctx.strokeStyle= '#000'; ctx.stroke();
      if (b.isDirty) { ctx.fillStyle = '#10B981'; ctx.font='bold 20px Arial'; ctx.textAlign='center'; ctx.fillText('☣', bx, by+6); }
      else if (b.isMega) { ctx.fillStyle = '#D946EF'; ctx.font='bold 20px Arial'; ctx.textAlign='center'; ctx.fillText('☢', bx, by+6); }
      else { 
         ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(bx-6, by-6, 6 * scale, 0, Math.PI*2); ctx.fill(); 
         ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx, by-18); ctx.quadraticCurveTo(bx+8, by-28, bx+14, by-22); ctx.stroke();
         const isSparking = Math.floor(timeMs / 50) % 2 === 0; ctx.fillStyle = isSparking ? '#FFF' : '#EF4444'; ctx.beginPath(); ctx.arc(bx+14, by-22, 5+Math.random()*4, 0, Math.PI*2); ctx.fill(); 
      }
  }
};
const initGame = (mode, mapKey, themeKey) => {
    try {
        Sfx.updateFuseSound(0);
        const mapDef = MAP_SIZES[mapKey];
        const cols = mapDef.cols; const rows = mapDef.rows; const theme = MAP_THEMES[themeKey];
        GameJuice.particles = []; GameJuice.shockwaves = []; GameJuice.shakeIntensity = 0;
        let board = new Array(rows * cols).fill(0);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1 || (r % 2 === 0 && c % 2 === 0)) board[r * cols + c] = 1;
        const startPos = [ {c:1,r:1}, {c:cols-2,r:rows-2}, {c:1,r:rows-2}, {c:cols-2,r:1}, {c:Math.floor(cols/2),r:1}, {c:Math.floor(cols/2),r:rows-2}, {c:1,r:Math.floor(rows/2)}, {c:cols-2,r:Math.floor(rows/2)} ];
        const safeZones = []; startPos.forEach(pos => safeZones.push([pos.c, pos.r], [pos.c+1, pos.r], [pos.c-1, pos.r], [pos.c, pos.r+1], [pos.c, pos.r-1]));
        for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) {
            if (board[r * cols + c] === 1) continue;
            if (!safeZones.some(z => z[0] === c && z[1] === r) && Math.random() < 0.85) board[r * cols + c] = 2; 
        }
        const crateIndices = []; for(let i=0; i<board.length; i++) if (board[i] === 2) crateIndices.push(i);
        crateIndices.sort(() => Math.random() - 0.5);
        const hiddenItems = {}; const pool = []; const add = (pu, qty) => { if(mode.id !== 'custom' || G.drops[pu.id]) { for(let i=0; i<qty; i++) pool.push(pu); } }
        if (mode.id === 'mayhem') {
            add(POWERUPS.MEGA, 5); add(POWERUPS.DIRTY, 5); add(POWERUPS.GHOST, 5); add(POWERUPS.GLOVE, 5); add(POWERUPS.DINO, 6); add(POWERUPS.HORSE, 6); add(POWERUPS.MECH, 6); add(POWERUPS.DOLPHIN, 6);
        } else if (mode.id === 'crazy') {
            add(POWERUPS.BOMB, 10); add(POWERUPS.FIRE, 10); add(POWERUPS.SPEED, 10); add(POWERUPS.DINO, 5); add(POWERUPS.MECH, 5); add(POWERUPS.HORSE, 5); add(POWERUPS.DOLPHIN, 5); add(POWERUPS.MEGA, 3);
        } else if (mode.id === 'sniper') {
            add(POWERUPS.BOMB, 2); add(POWERUPS.SPEED, 10); add(POWERUPS.KICK, 5); add(POWERUPS.SHIELD, 3); add(POWERUPS.HORSE, 2);
        } else {
            add(POWERUPS.BOMB, 16); add(POWERUPS.FIRE, 14); add(POWERUPS.SPEED, 10);
            add(POWERUPS.KICK, 2); add(POWERUPS.PUNCH, 1); add(POWERUPS.GLOVE, 2); 
            add(POWERUPS.MEGA, 2); add(POWERUPS.DIRTY, 2); add(POWERUPS.SHIELD, 2);
            add(POWERUPS.GHOST, 1); add(POWERUPS.SKULL, 3); add(POWERUPS.HEART, 1); 
            add(POWERUPS.DINO, 3); add(POWERUPS.MECH, 2); add(POWERUPS.HORSE, 2); add(POWERUPS.DOLPHIN, 2);
        }
        pool.sort(() => Math.random() - 0.5); pool.forEach(item => { if (crateIndices.length > 0) hiddenItems[crateIndices.pop()] = item; });
        let spiral = []; let top = 1, bottom = rows-2, left = 1, right = cols-2;
        while (top <= bottom && left <= right) {
            for (let c = left; c <= right; c++) spiral.push({c, r: top}); top++;
            for (let r = top; r <= bottom; r++) spiral.push({c: right, r}); right--;
            if (top <= bottom) { for (let c = right; c >= left; c--) spiral.push({c, r: bottom}); bottom--; }
            if (left <= right) { for (let r = bottom; r >= top; r--) spiral.push({c: left, r}); left++; }
        }
        const createPlayer = (id, isBot, idx, name, team, humanIdx = -1) => {
          let bColor = G.cust.body; let lColor = G.cust.limb; let vColor = G.cust.visor;
          let pHelmet = G.cust.helmet; let pGlove = G.cust.glove; let pShoe = G.cust.shoe; let gColor = G.cust.gloveColor;
          if (mode.isTeam) {
              if (team === 1) { bColor = '#3B82F6'; lColor = '#93C5FD'; } else { bColor = '#EF4444'; lColor = '#FCA5A5'; pHelmet = 3; }
          } else if (isBot) {
              const pColor = BOT_COLORS[idx % BOT_COLORS.length];
              bColor = pColor.body; lColor = pColor.shoe; vColor = pColor.visor; gColor = pColor.glove;
              pHelmet = HELMETS[Math.floor(Math.random()*HELMETS.length)].id; pGlove = GLOVES[Math.floor(Math.random()*GLOVES.length)].id; pShoe = SHOES[Math.floor(Math.random()*SHOES.length)].id;
          }
          const sPos = startPos[idx] || { c: 1 + Math.floor(Math.random()*(cols-2)), r: 1 + Math.floor(Math.random()*(rows-2)) };
          return {
            id, isBot, humanIdx, colorIdx: idx, alive: true, lives: mode.startLives, iFrames: 0,
            x: sPos.c*TILE_SIZE+TILE_SIZE/2, y: sPos.r*TILE_SIZE+TILE_SIZE/2, z: 0, vz: 0, isDiving: 0, team, 
            helmet: pHelmet, body: bColor, limb: lColor, visor: vColor, glove: pGlove, shoe: pShoe, gloveColor: gColor,
            speed: mode.id === 'sniper' ? 6.0 : (isBot ? 4.2 * mode.botSpeed * G.skill.speed : 4.8), maxBombs: 1, range: mode.id === 'sniper' ? 15 : 1, mount: null,
            hasDirty: false, hasMega: false, hasKick: false, hasPunch: false, hasGlove: false, hasShield: false, isGhost: false,
            carriedBombId: null, skullTimer: 0, moving: false, dir: 'down', name, target: null, 
            botAggro: isBot ? (0.4 + Math.random() * 0.6) * G.skill.aggro : 0, ko: 0, botTimer: isBot ? Math.random() * 100 : 0,
            botPersonality: isBot ? ['aggressive','tactical','erratic'][Math.floor(Math.random()*3)] : null
          };
        };
        const players = [];
        let pIndex = 0;
        for (let i = 0; i < G.humans; i++) {
            const team = mode.id === 'boss' ? 1 : (mode.isTeam ? (i%2)+1 : null);
            players.push(createPlayer(`p${i+1}`, false, pIndex, G.humans > 1 ? `P${i+1}` : 'YOU', team, i));
            pIndex++;
        }
        for (let i = 0; i < G.bots; i++) {
            const team = mode.id === 'boss' ? 1 : (mode.isTeam ? (pIndex%2)+1 : null);
            players.push(createPlayer(`b${i+1}`, true, pIndex, G.names[i % G.names.length], team));
            pIndex++;
        }
        let boss = null;
        if (mode.id === 'boss') boss = { active: true, x: (cols/2)*TILE_SIZE, y: (rows/2)*TILE_SIZE, vx: 0, vy: 0, hp: 50, maxHp: 50, state: 'chase', stateTimer: 0, speed: 2.0, targetId: null };
                G.s = {
          mode, cols, rows, width: cols * TILE_SIZE, height: rows * TILE_SIZE, theme, time: 0, clock: 0,
          board, players, bombs: [], explosions: [], powerups: [], hiddenItems, dropCounts: {},
          timer: mode.timer, winner: null, winTimer: 0, frame: 0, freezeTimer: 0, hurryUpSpiral: spiral, hurryUpIndex: 0, fallingBlocks: [], lastBombCount: 0, bgNeedsRedraw: true, boss
        };
        G.stop = 0;
    } catch(e) { console.error("Init Error:", e); }
  };
  const processDeath = (p, by) => {
      const s = G.s; if (s.winner) return;
      if (p.mount) { p.mount = null; p.iFrames = 2000; p.hasPunch = false; p.hasKick = false; p.isDiving = 0; p.z = 0; GameJuice.emitText(p.x, p.y, "MOUNT DESTROYED!", "#F00"); Sfx.playShieldBreak(); return; }
      p.lives--; Sfx.playDeath(); if (!p.isBot) G.buzz([200, 100, 200]); 
      if (p.carriedBombId) { const b = s.bombs.find(bomb => bomb.id === p.carriedBombId); if (b) { b.carriedBy = null; b.z = 0; } p.carriedBombId = null; }
      const scatter = [];
      if (p.maxBombs > 1) scatter.push(POWERUPS.BOMB); if (p.range > 1 && s.mode.id !== 'sniper') scatter.push(POWERUPS.FIRE);
      if (p.speed > 5.0) scatter.push(POWERUPS.SPEED); if (p.hasMega) scatter.push(POWERUPS.MEGA); if (p.hasDirty) scatter.push(POWERUPS.DIRTY);
      scatter.slice(0, 10).forEach(type => {
          const angle = Math.random() * Math.PI * 2; const spd = 3 + Math.random() * 5;
          s.powerups.push({ id: `pu_${Math.random()}`, c: Math.floor(p.x/TILE_SIZE), r: Math.floor(p.y/TILE_SIZE), type, px: p.x, py: p.y, z: 20 + Math.random()*20, vx: Math.cos(angle)*spd, vy: Math.sin(angle)*spd, vz: 8 + Math.random()*6, isFlying: true });
      });
      if (by && by !== p.id) { const k = s.players.find(q => q.id === by); if (k) k.ko++; }
      if (p.lives <= 0) { p.alive = false; G.out(p, by); GameJuice.emitSparks(p.x, p.y, '#F00'); GameJuice.emitSmoke(p.x, p.y); GameJuice.emitText(p.x, p.y, "ELIMINATED!", "#F00"); } 
      else {
          p.x = Math.max(TILE_SIZE*1.5, Math.min(s.width-TILE_SIZE*1.5, p.x)); p.y = Math.max(TILE_SIZE*1.5, Math.min(s.height-TILE_SIZE*1.5, p.y));
          p.iFrames = 2000; p.z = 0; p.isDiving = 0; p.maxBombs = Math.max(1, p.maxBombs - 1); p.range = s.mode.id === 'sniper' ? 15 : Math.max(1, p.range - 1);
          p.speed = Math.max(p.isBot ? (4.2 * s.mode.botSpeed) : 4.8, p.speed - 0.6); p.hasMega = false; p.hasDirty = false; p.isGhost = false; p.hasShield = false; GameJuice.emitText(p.x, p.y, "RESPAWNED!", "#FFF");
      }
  };
  const triggerExplosion = (bomb) => {
    if (bomb.exploded) return; bomb.exploded = true; 
    const s = G.s; Sfx.playExplosion(bomb.isDirty, bomb.isMega, bomb.range);
    if (s.players[0].alive) { G.buzz(bomb.isDirty ? [80, 50, 80] : (bomb.isMega ? [100, 50, 100] : 50)); }
    GameJuice.triggerShake(bomb.isDirty ? 35 : (bomb.isMega ? 20 : 8));
    if (bomb.carriedBy) { const carrier = s.players.find(p => p.id === bomb.carriedBy); if (carrier) carrier.carriedBombId = null; }
    const isWalkableOrSoft = (c, r) => c > 0 && c < s.cols-1 && r > 0 && r < s.rows-1 && s.board[r * s.cols + c] !== 1;
    const expandExplosion = (c, r, timer, isDirty, isMega) => {
        if (!isWalkableOrSoft(c, r)) return;
        if (s.boss && s.boss.active) {
            const bc = Math.floor(s.boss.x/TILE_SIZE); const br = Math.floor(s.boss.y/TILE_SIZE);
            if (c >= bc-1 && c <= bc+1 && r >= br-1 && r <= br+1) { s.boss.hp -= (isMega ? 5 : (isDirty ? 3 : 1)); GameJuice.emitSparks(s.boss.x, s.boss.y, '#FFF'); if (s.boss.hp <= 0) s.boss.active = false; }
        }
        s.explosions.push({ c, r, timer, maxTimer: timer, isDirty, isMega, owner: bomb.owner });
        const puIndex = s.powerups.findIndex(p => p.c === c && p.r === r && !p.isFlying);
        if (puIndex !== -1) { s.powerups.splice(puIndex, 1); GameJuice.emitSparks(c*TILE_SIZE+TILE_SIZE/2, r*TILE_SIZE+TILE_SIZE/2, '#FFF'); }
        if (s.board[r * s.cols + c] === 2) { 
            s.board[r * s.cols + c] = 0; s.bgNeedsRedraw = true; GameJuice.emitDebris(c, r, s.theme.id); GameJuice.emitSmoke(c*TILE_SIZE+TILE_SIZE/2, r*TILE_SIZE+TILE_SIZE/2, '#8B4513');
            const dropType = s.hiddenItems[r * s.cols + c];
            if (dropType) { s.powerups.push({ id:`pu_${Math.random()}`, c, r, type: dropType, px: c*TILE_SIZE+TILE_SIZE/2, py: r*TILE_SIZE+TILE_SIZE/2, z:0, isFlying:false }); delete s.hiddenItems[r * s.cols + c]; }
        }
        const hitBomb = s.bombs.find(b => b.c === c && b.r === r && !b.isFlying && !b.carriedBy); if (hitBomb && !hitBomb.exploded) triggerExplosion(hitBomb); 
    };
    GameJuice.emitShockwave(bomb.px, bomb.py, bomb.isDirty ? '#10B981' : (bomb.isMega ? '#D946EF' : '#F59E0B'));
    if (bomb.isDirty) { const rRad = Math.min(6, 3 + Math.floor(bomb.range / 2)); for(let r = -rRad; r <= rRad; r++) for(let c = -rRad; c <= rRad; c++) expandExplosion(bomb.c+c, bomb.r+r, 1200, true, false); } 
    else if (bomb.isMega) { const rRad = Math.min(4, bomb.range); for(let r = -rRad; r <= rRad; r++) for(let c = -rRad; c <= rRad; c++) expandExplosion(bomb.c+c, bomb.r+r, 800, false, true); } 
    else {
        expandExplosion(bomb.c, bomb.r, 500, false, false); const dirs = [{x:1, y:0}, {x:-1, y:0}, {x:0, y:1}, {x:0, y:-1}];
        dirs.forEach(dir => { for (let i = 1; i <= bomb.range; i++) { const nc = bomb.c + dir.x * i; const nr = bomb.r + dir.y * i; const was = s.board[nr * s.cols + nc]; if (was === 1) break; expandExplosion(nc, nr, 500, false, false); if (was === 2) break; } });
    }
  };
  const handleBombDrop = (p) => {
    const s = G.s;
    if (!p.alive || p.iFrames > 0 || p.carriedBombId || p.z > 0 || p.isDiving > 0) return;
    if (p.skullTimer > 0 && Math.random() < 0.3) return; 
    const activeBombsCount = s.bombs.filter(b => b.owner === p.id && !b.exploded).length; if (activeBombsCount >= p.maxBombs) return;
    const myC = Math.floor(p.x / TILE_SIZE); const myR = Math.floor(p.y / TILE_SIZE);
    if (s.bombs.some(b => b.c === myC && b.r === myR && !b.isFlying && !b.carriedBy)) return; 
    const isFirstBomb = activeBombsCount === 0; const isDirty = p.hasDirty && isFirstBomb; const isMega = p.hasMega && isFirstBomb && !isDirty;
    s.bombs.push({ id: `b_${Math.random()}`, c: myC, r: myR, px: myC*TILE_SIZE + TILE_SIZE/2, py: myR*TILE_SIZE + TILE_SIZE/2, range: p.range, owner: p.id, timer: 3000, dx: 0, dy: 0, isDirty: isDirty, isMega: isMega, isFlying: false, carriedBy: null, z: 0, ignoredBy: [p.id], exploded: false });
    Sfx.playDrop(); if (!p.isBot) G.buzz(30); 
  };
  const handleSecondaryAction = (p) => {
      const s = G.s;
      if (!p.alive || p.iFrames > 0 || p.isDiving > 0 || p.z > 0) return;
      if (p.mount === 16) { 
          Sfx.playRoar(); if (!p.isBot) G.buzz(50); let dx = 0, dy = 0;
          if (p.dir === 'up') dy = -1; else if (p.dir === 'down') dy = 1; else if (p.dir === 'left') dx = -1; else if (p.dir === 'right') dx = 1;
          const myC = Math.floor(p.x / TILE_SIZE); const myR = Math.floor(p.y / TILE_SIZE);
          for(let i=1; i<=3; i++) {
              const nc = myC + dx*i; const nr = myR + dy*i; if (nc<=0 || nc>=s.cols-1 || nr<=0 || nr>=s.rows-1 || s.board[nr*s.cols+nc] === 1) break;
              s.explosions.push({ c: nc, r: nr, timer: 400, maxTimer: 400, isDirty: false, isMega: false, owner: p.id });
              if (s.board[nr*s.cols+nc] === 2) {
                  s.board[nr*s.cols+nc] = 0; s.bgNeedsRedraw = true; GameJuice.emitDebris(nc, nr, s.theme.id);
                  const dropType = s.hiddenItems[nr*s.cols+nc]; if(dropType) { s.powerups.push({ id:`pu_${Math.random()}`, c:nc, r:nr, type: dropType, px: nc*TILE_SIZE+TILE_SIZE/2, py: nr*TILE_SIZE+TILE_SIZE/2, z:0, isFlying:false }); delete s.hiddenItems[nr*s.cols+nc]; } break;
              }
          } return;
      } else if (p.mount === 18) { 
          Sfx.playNeigh(); if (!p.isBot) G.buzz(40); p.vz = 25; p.isFlying = true; p.flyDistance = 0; p.flyTargetDist = 6;
          let dx = 0, dy = 0; if (p.dir === 'up') dy = -1; else if (p.dir === 'down') dy = 1; else if (p.dir === 'left') dx = -1; else if (p.dir === 'right') dx = 1;
          p.flyDx = dx; p.flyDy = dy; return;
      } else if (p.mount === 19) { 
          Sfx.playSplash(); if (!p.isBot) G.buzz(40); p.isDiving = 2500; GameJuice.emitText(p.x, p.y-20, "DIVE!", "#0284C7"); return;
      }
      if (p.carriedBombId) {
          const bomb = s.bombs.find(b => b.id === p.carriedBombId);
          if (bomb) {
              p.carriedBombId = null; bomb.carriedBy = null; bomb.isFlying = true; let dx = 0, dy = 0;
              if (p.dir === 'up') dy = -1; else if (p.dir === 'down') dy = 1; else if (p.dir === 'left') dx = -1; else if (p.dir === 'right') dx = 1;
              bomb.dx = dx; bomb.dy = dy; bomb.px = p.x; bomb.py = p.y; bomb.c = Math.floor(p.x/TILE_SIZE); bomb.r = Math.floor(p.y/TILE_SIZE); bomb.flyDistance = 0; bomb.flyTargetDist = 8; Sfx.playDrop(); if (!p.isBot) G.buzz(30);
          } return;
      }
      const myC = Math.floor(p.x / TILE_SIZE); const myR = Math.floor(p.y / TILE_SIZE);
      const bombUnderMe = s.bombs.find(b => b.c === myC && b.r === myR && b.dx === 0 && b.dy === 0 && !b.isFlying && !b.carriedBy);
      if (p.hasGlove && bombUnderMe) { bombUnderMe.carriedBy = p.id; p.carriedBombId = bombUnderMe.id; if (!p.isBot) G.buzz(20); return; }
      if (p.hasPunch || p.mount === 17) {
         let tc = myC, tr = myR; let dx = 0, dy = 0;
         if (p.dir === 'up') { tr--; dy = -1; } else if (p.dir === 'down') { tr++; dy = 1; } else if (p.dir === 'left') { tc--; dx = -1; } else if (p.dir === 'right') { tc++; dx = 1; }
         const bomb = s.bombs.find(b => b.c === tc && b.r === tr && b.dx === 0 && b.dy === 0 && !b.isFlying && !b.carriedBy);
         if (bomb) { bomb.dx = dx; bomb.dy = dy; bomb.isFlying = true; bomb.flyDistance = 0; bomb.flyTargetDist = 8; Sfx.playDrop(); if (!p.isBot) G.buzz(30); }
      }
  }
  const updateEntities = (dt) => {
    const s = G.s;
    s.time += dt; s.clock += dt;
    if (s.clock >= 1000) { s.clock -= 1000; if (s.timer > 0) {
        s.timer--; const triggerTime = s.mode.id === 'blitz' ? 30 : 60; 
        if (s.mode.suddenDeath && s.timer <= triggerTime && s.timer % 2 === 0 && s.hurryUpIndex < s.hurryUpSpiral.length) {
            const tile = s.hurryUpSpiral[s.hurryUpIndex]; s.fallingBlocks.push({ c: tile.c, r: tile.r, y: -400, timer: 30 }); s.hurryUpIndex++; if (s.hurryUpIndex === 1) G.hurry();
        }
    } }
    if (s.freezeTimer > 0) s.freezeTimer -= dt;
    s.players.forEach(p => { 
        if (p.iFrames > 0) p.iFrames -= dt; if (p.isDiving > 0) p.isDiving -= dt;
        if (p.z > 0 || p.isFlying) {
            const speed = 25 * (dt/16); p.x += p.flyDx * speed; p.y += p.flyDy * speed; p.flyDistance += speed;
            if (p.x < 0) p.x += s.cols * TILE_SIZE; if (p.x >= s.cols * TILE_SIZE) p.x -= s.cols * TILE_SIZE;
            if (p.y < 0) p.y += s.rows * TILE_SIZE; if (p.y >= s.rows * TILE_SIZE) p.y -= s.rows * TILE_SIZE;
            const distRatio = p.flyDistance / (p.flyTargetDist * TILE_SIZE); p.z = Math.sin(Math.PI * Math.min(1, distRatio)) * 50; 
            if (p.flyDistance >= p.flyTargetDist * TILE_SIZE) {
                let landC = Math.floor(p.x / TILE_SIZE); let landR = Math.floor(p.y / TILE_SIZE); landC = (landC + s.cols) % s.cols; landR = (landR + s.rows) % s.rows; let found = false;
                for (let rad = 0; rad < 3 && !found; rad++) {
                    for(let dr = -rad; dr <= rad; dr++) {
                        for(let dc = -rad; dc <= rad; dc++) { let c = landC + dc; let r = landR + dr; if (c>0 && c<s.cols-1 && r>0 && r<s.rows-1 && s.board[r*s.cols+c] === 0) { p.x = c*TILE_SIZE + TILE_SIZE/2; p.y = r*TILE_SIZE + TILE_SIZE/2; found = true; break; } }
                        if(found) break;
                    }
                }
                p.flyDx *= -1; p.flyDy *= -1; p.flyTargetDist = 1; p.flyDistance = 0; if (found) { p.isFlying = false; p.z = 0; Sfx.playDrop(); }
            }
        }
    });
    if (s.boss && s.boss.active) {
        let b = s.boss; b.stateTimer -= dt; const bc = Math.floor(b.x/TILE_SIZE); const br = Math.floor(b.y/TILE_SIZE);
        [[0,0],[1,0],[0,1],[1,1]].forEach(([dc,dr]) => { const idx = (br+dr)*s.cols + (bc+dc); if (s.board[idx] === 2) { s.board[idx] = 0; s.bgNeedsRedraw = true; GameJuice.emitDebris(bc+dc, br+dr, s.theme.id); Sfx.playDrop(); } });
        if (b.state === 'chase') {
            if (!b.targetId || Math.random() < 0.05) { const alive = s.players.filter(p=>p.alive); if (alive.length > 0) b.targetId = alive[Math.floor(Math.random()*alive.length)].id; }
            const targetP = s.players.find(p=>p.id===b.targetId && p.alive);
            if (targetP) { const dx = targetP.x - b.x; const dy = targetP.y - b.y; const mag = Math.hypot(dx, dy); if (mag > 0) { const nx = b.x + (dx/mag)*b.speed*(dt/16); const ny = b.y + (dy/mag)*b.speed*(dt/16); const nC = Math.floor(nx/TILE_SIZE); const nR = Math.floor(ny/TILE_SIZE); if (s.board[nR*s.cols+nC] !== 1 && s.board[(nR+1)*s.cols+(nC+1)] !== 1) { b.x = nx; b.y = ny; } } }
            if (b.stateTimer <= 0) { b.state = 'charge_laser'; b.stateTimer = 2000; Sfx.playBossWarn(); GameJuice.triggerShake(5); }
        } else if (b.state === 'charge_laser') {
            if (b.stateTimer <= 0) {
                b.state = 'laser'; b.stateTimer = 500; Sfx.playExplosion(false, true, 15); GameJuice.triggerShake(20); G.buzz([100, 100, 100]);
                for(let c=1; c<s.cols-1; c++) { if (s.board[br*s.cols+c]!==1) s.explosions.push({c, r:br, timer:500, maxTimer:500, isDirty:false, isMega:true}); }
                for(let r=1; r<s.rows-1; r++) { if (s.board[r*s.cols+bc]!==1) s.explosions.push({c:bc, r, timer:500, maxTimer:500, isDirty:false, isMega:true}); }
            }
        } else if (b.state === 'laser') { if (b.stateTimer <= 0) { b.state = 'chase'; b.stateTimer = 5000 + Math.random()*3000; } }
        s.players.forEach(p => { if (p.alive && p.iFrames <= 0 && p.isDiving <= 0 && p.z <= 0 && Math.abs(p.x - b.x) < 40 && Math.abs(p.y - b.y) < 40) processDeath(p); });
    }
    s.powerups.forEach(pu => {
        if (pu.isFlying) {
            pu.px += pu.vx * (dt/16); pu.py += pu.vy * (dt/16); pu.z += pu.vz * (dt/16); pu.vz -= 0.8 * (dt/16); 
            if (pu.z <= 0) {
                pu.z = 0; pu.vz *= -0.5; pu.vx *= 0.6; pu.vy *= 0.6;
                if (Math.abs(pu.vz) < 1 && Math.abs(pu.vx) < 1 && Math.abs(pu.vy) < 1) {
                    pu.isFlying = false; let c = Math.max(1, Math.min(s.cols-2, Math.round(pu.px / TILE_SIZE))); let r = Math.max(1, Math.min(s.rows-2, Math.round(pu.py / TILE_SIZE))); let found = false;
                    for (let radius = 0; radius < 5 && !found; radius++) {
                        for (let dr = -radius; dr <= radius; dr++) {
                            for (let dc = -radius; dc <= radius; dc++) { let tc = c + dc; let tr = r + dr; if (tc > 0 && tc < s.cols-1 && tr > 0 && tr < s.rows-1) { if (s.board[tr * s.cols + tc] === 0) { c = tc; r = tr; found = true; break; } } }
                            if(found) break;
                        }
                    }
                    pu.c = c; pu.r = r; pu.px = c * TILE_SIZE + TILE_SIZE/2; pu.py = r * TILE_SIZE + TILE_SIZE/2;
                }
            }
        }
    });
    for (let i=s.fallingBlocks.length-1; i>=0; i--) {
        let b = s.fallingBlocks[i]; b.timer -= dt/16; b.y += 18;
        if (b.y >= 0) {
            s.board[b.r * s.cols + b.c] = 1; s.bgNeedsRedraw = true; GameJuice.emitDebris(b.c, b.r, s.theme.id); GameJuice.emitSmoke(b.c*TILE_SIZE+TILE_SIZE/2, b.r*TILE_SIZE+TILE_SIZE/2);
            Sfx.playDrop(); G.buzz(60); s.players.forEach(p => { if (p.alive && Math.floor(p.x/TILE_SIZE)===b.c && Math.floor(p.y/TILE_SIZE)===b.r) processDeath(p); });
            s.bombs.filter(bm=>bm.c===b.c && bm.r===b.r).forEach(bm => triggerExplosion(bm)); GameJuice.triggerShake(15); s.fallingBlocks.splice(i,1);
        }
    }
    for (let i = s.bombs.length - 1; i >= 0; i--) {
      const b = s.bombs[i]; 
      if (b.ignoredBy && b.ignoredBy.length > 0) {
          b.ignoredBy = b.ignoredBy.filter(pid => { const p = s.players.find(pl => pl.id === pid); if (!p || !p.alive) return false;
              const pLeft = p.x - 12; const pRight = p.x + 12; const pTop = p.y - 12; const pBottom = p.y + 12;
              const bLeft = b.c*TILE_SIZE; const bRight = bLeft+TILE_SIZE; const bTop = b.r*TILE_SIZE; const bBottom = bTop+TILE_SIZE; return !(pLeft >= bRight || pRight <= bLeft || pTop >= bBottom || pBottom <= bTop);
          });
      }
      if (b.carriedBy) { const carrier = s.players.find(p => p.id === b.carriedBy); if (carrier && carrier.alive) { b.px = carrier.x; b.py = carrier.y; b.z = 36; b.c = Math.floor(b.px / TILE_SIZE); b.r = Math.floor(b.py / TILE_SIZE); continue; } else { b.carriedBy = null; b.z = 0; } }
      b.timer -= dt;
      if (b.dx !== 0 || b.dy !== 0) {
          const speed = 18 * (dt/16);
          if (b.isFlying) {
              b.px += b.dx * speed; b.py += b.dy * speed; b.flyDistance += speed;
              if (b.px < 0) b.px += s.cols * TILE_SIZE; if (b.px >= s.cols * TILE_SIZE) b.px -= s.cols * TILE_SIZE;
              if (b.py < 0) b.py += s.rows * TILE_SIZE; if (b.py >= s.rows * TILE_SIZE) b.py -= s.rows * TILE_SIZE;
              const distRatio = b.flyDistance / (b.flyTargetDist * TILE_SIZE); b.z = Math.sin(Math.PI * Math.min(1, distRatio)) * 40; 
              if (b.flyDistance >= b.flyTargetDist * TILE_SIZE) {
                  let landC = Math.floor(b.px / TILE_SIZE); let landR = Math.floor(b.py / TILE_SIZE); landC = (landC + s.cols) % s.cols; landR = (landR + s.rows) % s.rows;
                  b.px = landC * TILE_SIZE + TILE_SIZE/2; b.py = landR * TILE_SIZE + TILE_SIZE/2; b.c = landC; b.r = landR;
                  const isWall = s.board[landR * s.cols + landC] !== 0; const hasBomb = s.bombs.some(ob => ob.id !== b.id && ob.c === landC && ob.r === landR && !ob.carriedBy);
                  if (isWall || hasBomb) { b.flyTargetDist = 1; b.flyDistance = 0; } else { b.isFlying = false; b.dx = 0; b.dy = 0; b.z = 0; }
              }
          } else {
              let nx = b.px + b.dx * speed; let ny = b.py + b.dy * speed; b.z = 0; const margin = 12; const left = nx - margin, right = nx + margin, top = ny - margin, bottom = ny + margin; let blocked = false;
              for (let r = Math.floor(top/TILE_SIZE); r <= Math.floor(bottom/TILE_SIZE); r++) {
                 for (let c = Math.floor(left/TILE_SIZE); c <= Math.floor(right/TILE_SIZE); c++) {
                     if (s.board[r * s.cols + c] !== 0) blocked = true;
                     if (s.bombs.some(ob => ob.id !== b.id && ob.c === c && ob.r === r && !ob.isFlying && !ob.carriedBy)) blocked = true;
                     if (s.players.some(p => p.alive && p.z <= 0 && Math.abs(p.x - nx)<30 && Math.abs(p.y - ny)<30 && Math.abs(p.x - b.px) >= 30)) blocked = true;
                 }
              }
              if (blocked) { b.dx = 0; b.dy = 0; b.px = b.c * TILE_SIZE + TILE_SIZE/2; b.py = b.r * TILE_SIZE + TILE_SIZE/2; } 
              else { b.px = nx; b.py = ny; b.c = Math.floor(b.px / TILE_SIZE); b.r = Math.floor(b.py / TILE_SIZE); }
          }
      }
      if (b.timer <= 0 && !b.exploded) triggerExplosion(b);
    }
    s.bombs = s.bombs.filter(b => !b.exploded);
    const activeBombsCount = s.bombs.filter(b => b.timer > 0 && !b.isFlying).length;
    if (activeBombsCount !== s.lastBombCount) { Sfx.updateFuseSound(activeBombsCount); s.lastBombCount = activeBombsCount; }
    for (let i = s.explosions.length - 1; i >= 0; i--) {
      const e = s.explosions[i]; e.timer -= dt;
      if (e.timer <= 0) { s.explosions.splice(i, 1); } 
      else {
          const ex = e.c * TILE_SIZE + TILE_SIZE/2; const ey = e.r * TILE_SIZE + TILE_SIZE/2;
          s.players.forEach(p => {
              if (!p.alive || p.iFrames > 0 || p.isDiving > 0 || p.z > 0) return; 
              if (Math.abs(p.x - ex) < TILE_SIZE * 0.65 && Math.abs(p.y - ey) < TILE_SIZE * 0.65) {
                  if (p.hasShield) { p.hasShield = false; p.iFrames = 1000; Sfx.playShieldBreak(); GameJuice.emitText(p.x, p.y, "SHIELD BROKEN!", "#00FFFF"); } 
                  else { processDeath(p, e.owner); G.stop = 80; }
              }
          });
          if (Math.random() > 0.96) { GameJuice.emitSmoke(ex, ey, e.isDirty ? '#064E3B' : '#444'); }
      }
    }
  };
  const updateBots = (dt) => {
    const s = G.s; if (s.freezeTimer > 0) return; 
    const dangerMap = BotAI.buildDangerMap(s);
    s.players.filter(p => p.isBot && p.alive && p.iFrames <= 0 && p.z <= 0 && p.isDiving <= 0).forEach(bot => {
        if (bot.skullTimer > 0) { bot.skullTimer -= dt; if (Math.random() < 0.1) bot.dir = ['up','down','left','right'][Math.floor(Math.random()*4)]; }
        if (bot.mount && Math.random() < 0.02) { handleSecondaryAction(bot); return; }
        if (bot.carriedBombId) { handleSecondaryAction(bot); return; }
        const myC = Math.floor(bot.x / TILE_SIZE); const myR = Math.floor(bot.y / TILE_SIZE);
        const inDanger = dangerMap[myR * s.cols + myC] > 0;
        if (inDanger) {
             const escapePath = BotAI.bfsFindPath(myC, myR, (c,r) => dangerMap[r*s.cols+c] === 0, dangerMap, s, bot, 40, true);
             if (escapePath && escapePath.length > 0) { bot.target = escapePath[0]; movePlayerTowards(bot, bot.target.c, bot.target.r, dt); } 
             else { bot.target = null; bot.moving = false; } return;
        }
        bot.botTimer = (bot.botTimer || 0) - dt; 
        if (bot.botTimer > 0) { if (bot.target && dangerMap[bot.target.r * s.cols + bot.target.c] === 0) { movePlayerTowards(bot, bot.target.c, bot.target.r, dt); return; } else { bot.botTimer = 0; } }
        bot.botTimer = (60 + Math.random() * 60) * G.skill.think; 
        let aliveEnemies = s.players.filter(p => p.alive && p.id !== bot.id && (!s.mode.isTeam || p.team !== bot.team));
        if (bot.botPersonality === 'aggressive') aliveEnemies.sort((a,b) => Math.hypot(a.x-bot.x, a.y-bot.y) - Math.hypot(b.x-bot.x, b.y-bot.y));
        else if (bot.botPersonality === 'erratic') aliveEnemies.sort(() => Math.random() - 0.5);
        const enemyVeryNear = aliveEnemies.some(p => Math.abs(Math.floor(p.x/TILE_SIZE)-myC) + Math.abs(Math.floor(p.y/TILE_SIZE)-myR) <= 2);
        if (enemyVeryNear && Math.random() < 0.2 && bot.botPersonality !== 'aggressive') {
             const dirs = [{c:0,r:1},{c:0,r:-1},{c:1,r:0},{c:-1,r:0}].sort(() => Math.random() - 0.5);
             for(let d of dirs) { if (BotAI.getWalkable(myC+d.c, myR+d.r, s, bot, myC, myR) && dangerMap[(myR+d.r)*s.cols+(myC+d.c)] === 0) { bot.target = {c: myC+d.c, r: myR+d.r}; return; } }
        }
        const isAdjacentToSoft = [[0,1],[0,-1],[1,0],[-1,0]].some(([dc,dr]) => { const tC = myC+dc, tR = myR+dr; return tC>0 && tC<s.cols && tR>0 && tR<s.rows && s.board[tR*s.cols+tC] === 2; });
        const enemyInBlast = aliveEnemies.some(p => {
            const eC = Math.floor(p.x/TILE_SIZE); const eR = Math.floor(p.y/TILE_SIZE); if (myC !== eC && myR !== eR) return false; 
            const dist = Math.abs(myC - eC) + Math.abs(myR - eR); if (dist > bot.range) return false;
            const dx = Math.sign(eC - myC); const dy = Math.sign(eR - myR);
            for (let i = 1; i < dist; i++) { if (s.board[(myR + dy*i)*s.cols + (myC + dx*i)] !== 0) return false; } return true;
        });
        if (s.boss && s.boss.active && Math.random() < 0.5) {
             const bC = Math.floor(s.boss.x/TILE_SIZE); const bR = Math.floor(s.boss.y/TILE_SIZE);
             if (Math.abs(myC - bC) < 3 && Math.abs(myR - bR) < 3) { if (BotAI.isSafeToDropBomb(bot, s)) { handleBombDrop(bot); bot.target = null; bot.botTimer = 0; return; } }
        }
        if ((isAdjacentToSoft || enemyInBlast || (enemyVeryNear && Math.random() < 0.4)) && Math.random() < bot.botAggro) { if (BotAI.isSafeToDropBomb(bot, s)) { handleBombDrop(bot); bot.target = null; bot.botTimer = 0; return; } }
        let path = BotAI.bfsFindPath(myC, myR, (c,r) => {
            if (s.powerups.some(pu => pu.c === c && pu.r === r && !pu.isFlying)) return true;
            const hasLosToEnemy = aliveEnemies.some(p => {
                const eC = Math.floor(p.x/TILE_SIZE); const eR = Math.floor(p.y/TILE_SIZE); if (c !== eC && r !== eR) return false;
                const dist = Math.abs(c - eC) + Math.abs(r - eR); if (dist > bot.range) return false;
                const dx = Math.sign(eC - c); const dy = Math.sign(eR - r);
                for (let i = 1; i <= dist; i++) { const checkC = c + dx*i; const checkR = r + dy*i; if (checkC === eC && checkR === eR) return true; if (s.board[checkR*s.cols + checkC] !== 0) return false; } return true;
            });
            return hasLosToEnemy && BotAI.isSafeToDropBombAt(c, r, bot, s);
        }, dangerMap, s, bot, 60);
        if (!path) {
            path = BotAI.bfsFindPath(myC, myR, (c,r) => { const isAdj = [[0,1],[0,-1],[1,0],[-1,0]].some(([dc,dr]) => { const tC = c+dc, tR = r+dr; return tC>0 && tC<s.cols && tR>0 && tR<s.rows && s.board[tR*s.cols+tC] === 2; }); return isAdj && BotAI.isSafeToDropBombAt(c, r, bot, s); }, dangerMap, s, bot, 40);
            if (!path) path = BotAI.bfsFindPath(myC, myR, (c,r) => { return [[0,1],[0,-1],[1,0],[-1,0]].some(([dc,dr]) => { const tC = c+dc, tR = r+dr; return tC>0 && tC<s.cols && tR>0 && tR<s.rows && s.board[tR*s.cols+tC] === 2; }); }, dangerMap, s, bot, 30);
        }
        if (path && path.length > 0) { bot.target = path[0]; movePlayerTowards(bot, bot.target.c, bot.target.r, dt); } 
        else { bot.target = null; const targetX = myC * TILE_SIZE + TILE_SIZE/2; const targetY = myR * TILE_SIZE + TILE_SIZE/2;
            if (Math.abs(bot.x - targetX) > 1 || Math.abs(bot.y - targetY) > 1) { bot.moving = true; bot.x += (targetX - bot.x) * 0.3; bot.y += (targetY - bot.y) * 0.3; } else { bot.moving = false; bot.x = targetX; bot.y = targetY; } }
    });
  };
  const movePlayerTowards = (p, tc, tr, dt) => {
      if (p.z > 0 || p.isFlying) return;
      const targetX = tc * TILE_SIZE + TILE_SIZE/2; const targetY = tr * TILE_SIZE + TILE_SIZE/2;
      let dx = targetX - p.x; let dy = targetY - p.y;
      const speedMod = (p.skullTimer > 0 ? (Math.random() > 0.5 ? 0.4 : 1.6) : 1.0) * (p.isDiving > 0 ? 2.0 : 1.0);
      const moveAmt = (p.speed * speedMod) * (dt/16);
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          p.moving = true;
          if (Math.abs(dx) > moveAmt) p.x += Math.sign(dx) * moveAmt; else p.x = targetX;
          if (Math.abs(dy) > moveAmt) p.y += Math.sign(dy) * moveAmt; else p.y = targetY;
          p.dir = Math.abs(dx)>Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'down':'up');
          if (p.isDiving <= 0) GameJuice.emitDust(p.x, p.y);
          if (p.hasKick || p.mount === 17) {
             const s = G.s; const myC = Math.floor(p.x/TILE_SIZE); const myR = Math.floor(p.y/TILE_SIZE);
             const hitBomb = s.bombs.find(b => b.c===myC && b.r===myR && b.dx===0 && b.dy===0 && !b.isFlying && !b.carriedBy && !b.ignoredBy?.includes(p.id));
             if (hitBomb) {
                 if (Math.abs(dx) > Math.abs(dy)) { hitBomb.dx = dx > 0 ? 1 : -1; hitBomb.dy = 0; } else { hitBomb.dy = dy > 0 ? 1 : -1; hitBomb.dx = 0; }
                 Sfx.playDrop(); if (!p.isBot) G.buzz(20);
             }
          }
      } else { p.moving = false; p.x = targetX; p.y = targetY; }
  };
  const handlePlayerInput = (dt) => {
    const s = G.s; 
    if (s.freezeTimer > 0) return;
        s.players.filter(p => !p.isBot && p.alive && !p.isFlying && p.z <= 0).forEach(p => {
        if (p.skullTimer > 0) p.skullTimer -= dt;
        let kx = 0, ky = 0; let reqBomb = false; let reqAction = false;
        const o = G.os.in.get(p.humanIdx); kx = o.x; ky = o.y; if (Math.abs(kx) > Math.abs(ky) * 2.2) ky = 0; else if (Math.abs(ky) > Math.abs(kx) * 2.2) kx = 0; reqBomb = !!o.hit[0]; reqAction = !!(o.hit[1] || o.hit[2]);
        if (p.skullTimer > 0 && Math.floor(p.skullTimer / 1000) % 2 === 0) { kx = -kx; ky = -ky; }
        if (kx !== 0 && ky === 0) { const targetY = Math.floor(p.y / TILE_SIZE) * TILE_SIZE + TILE_SIZE/2; p.y += (targetY - p.y) * 0.2; }
        if (ky !== 0 && kx === 0) { const targetX = Math.floor(p.x / TILE_SIZE) * TILE_SIZE + TILE_SIZE/2; p.x += (targetX - p.x) * 0.2; }
        
        const speedMod = (p.skullTimer > 0 ? 0.6 : 1.0) * (p.isDiving > 0 ? 2.0 : 1.0);
        const moveX = kx * (p.speed * speedMod) * (dt/16); const moveY = ky * (p.speed * speedMod) * (dt/16);
        p.moving = (Math.abs(kx) > 0.1 || Math.abs(ky) > 0.1);
        if (Math.abs(ky) > Math.abs(kx)) { p.dir = ky < 0 ? 'up' : 'down'; } else if (Math.abs(kx) > 0.1) { p.dir = kx < 0 ? 'left' : 'right'; }
        if (p.moving && p.isDiving <= 0) GameJuice.emitDust(p.x, p.y);
        const pSize = 24; let newX = p.x + moveX; let newY = p.y + moveY;
        const checkCollision = (nx, ny) => {
          const left = nx - pSize/2, right = nx + pSize/2, top = ny - pSize/2, bottom = ny + pSize/2;
          for (let r = Math.floor(top/TILE_SIZE); r <= Math.floor(bottom/TILE_SIZE); r++) {
            for (let c = Math.floor(left/TILE_SIZE); c <= Math.floor(right/TILE_SIZE); c++) {
              if (s.board[r * s.cols + c] === 1) return true;
              if (!p.isGhost && p.isDiving <= 0 && s.board[r * s.cols + c] === 2) return true;
              if (s.boss && s.boss.active) { const bC = Math.floor(s.boss.x/TILE_SIZE); const bR = Math.floor(s.boss.y/TILE_SIZE); if (c >= bC && c <= bC+1 && r >= bR && r <= bR+1) return true; }
              const solidBomb = s.bombs.find(ob => ob.c === c && ob.r === r && !ob.isFlying && !ob.carriedBy);
              if (solidBomb && p.isDiving <= 0) {
                 if (solidBomb.ignoredBy?.includes(p.id)) continue; 
                 if ((p.hasKick || p.mount === 17) && p.moving && solidBomb.dx===0 && solidBomb.dy===0) {
                    if (Math.abs(kx) > 0 && Math.abs(ny - solidBomb.py) < 15) { solidBomb.dx = kx > 0 ? 1 : -1; solidBomb.dy = 0; Sfx.playDrop(); G.buzz(20); }
                    else if (Math.abs(ky) > 0 && Math.abs(nx - solidBomb.px) < 15) { solidBomb.dy = ky > 0 ? 1 : -1; solidBomb.dx = 0; Sfx.playDrop(); G.buzz(20); }
                 } return true; 
              }
            }
          } return false;
        };
        const slideOff = 18; 
        if (moveX !== 0) {
          if (!checkCollision(newX, p.y)) p.x = newX;
          else if (!checkCollision(newX, p.y - slideOff)) p.y -= (p.speed*speedMod)*(dt/16);
          else if (!checkCollision(newX, p.y + slideOff)) p.y += (p.speed*speedMod)*(dt/16);
        }
        if (moveY !== 0) {
          if (!checkCollision(p.x, newY)) p.y = newY;
          else if (!checkCollision(p.x - slideOff, newY)) p.x -= (p.speed*speedMod)*(dt/16);
          else if (!checkCollision(p.x + slideOff, newY)) p.x += (p.speed*speedMod)*(dt/16);
        }
        p.x = Math.max(pSize/2, Math.min(s.width - pSize/2, p.x)); p.y = Math.max(pSize/2, Math.min(s.height - pSize/2, p.y));
        if (reqBomb) handleBombDrop(p);
        if (reqAction) handleSecondaryAction(p);
            });
  };
  const handleItemCollection = () => {
     const s = G.s;
     s.players.forEach(p => {
         if(!p.alive || p.iFrames > 0 || p.z > 0) return;
         for (let i = s.powerups.length - 1; i >= 0; i--) {
            const pu = s.powerups[i];
            if (!pu.isFlying && Math.hypot(p.x - pu.px, p.y - pu.py) < 30) { 
                let effect = pu.type; if (effect.id === 15) effect = Object.values(POWERUPS)[Math.floor(Math.random()*16)];
                let audioIntensity = 1;
                switch(effect.id) {
                  case 1: p.maxBombs = Math.min(10, p.maxBombs + 1); audioIntensity = p.maxBombs; break;
                  case 2: p.range = Math.min(12, p.range + 1); audioIntensity = p.range; break;
                  case 3: p.speed = Math.min(9.0, p.speed + 0.6); audioIntensity = p.speed; break;
                  case 4: p.hasKick = true; break; case 5: p.hasPunch = true; break;
                  case 6: p.hasMega = true; p.hasDirty = false; break; case 7: p.hasDirty = true; p.hasMega = false; break;
                  case 8: p.skullTimer = 8000; break; case 9: p.hasShield = true; break; case 10: p.isGhost = true; break; case 11: p.hasGlove = true; break; 
                  case 12: p.range = 15; audioIntensity = 15; break; case 13: p.lives++; break;
                  case 14: s.players.forEach(op => { if(op.id !== p.id && (!s.mode.isTeam || op.team !== p.team)) op.freezeTimer = 4000; }); break;
                  case 16: p.mount = 16; break; case 17: p.mount = 17; p.hasPunch = true; p.hasKick = true; break; case 18: p.mount = 18; break; case 19: p.mount = 19; break; 
                }
                Sfx.playPowerup(effect.id, audioIntensity); if (!p.isBot) G.got(effect.id, p); if (!p.isBot) G.buzz(40);
                GameJuice.emitText(p.x, p.y-20, effect.text, effect.bg); s.powerups.splice(i, 1);
            }
         }
     });
  };
  // ---- the arena: blocks with a height of their own, a crowd round it, one picture per row of blocks ----
const HB=18,RR=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r)};
const LOOK={
 CLASSIC:{a:'#5fbf4a',b:'#54b142',line:'#2f7d2a',amb:'#0d2416',stand:['#1d3a5f','#16304f'],lamp:'#fff3c4',ink:'#8be36b'},
 NIGHT:{a:'#0a1026',b:'#0c142e',line:'#1e3a6e',amb:'#050714',stand:['#1a1040','#120b30'],lamp:'#7df3ff',ink:'#4fe6ff'},
 RETRO:{a:'#1b1b22',b:'#202028',line:'#30303c',amb:'#08080c',stand:['#3a1512','#2b0f0d'],lamp:'#ffd9a0',ink:'#ff8b5e'},
 SILO:{a:'#767a74',b:'#6e726c',line:'#565a54',amb:'#0b0d0b',stand:['#2f342c','#262a24'],lamp:'#ffe9a8',ink:'#ffc43d'},
 BEACH:{a:'#ecd6a0',b:'#e4cb91',line:'#cbb078',amb:'#0a2a3c',stand:['#1b6a8a','#155974'],lamp:'#fff6d8',ink:'#ffd36b'}};
const PAL=['#e4574f','#4f8fe4','#f0c548','#5fc07a','#c874d8','#f08c4a','#e8e4da','#59c9cf'],SKIN=['#f2c9a4','#d9a377','#a8714a','#6f4630','#f5d7bd'];
function face3(c,x,y,top,front,edge){c.fillStyle='rgba(0,0,0,.3)';RR(c,x+3,y+6,TILE_SIZE+6,TILE_SIZE-2,6);c.fill();c.fillStyle=front;c.fillRect(x,y+TILE_SIZE-HB,TILE_SIZE,HB);const g=c.createLinearGradient(0,y+TILE_SIZE-HB,0,y+TILE_SIZE);g.addColorStop(0,'rgba(0,0,0,.12)');g.addColorStop(1,'rgba(0,0,0,.45)');c.fillStyle=g;c.fillRect(x,y+TILE_SIZE-HB,TILE_SIZE,HB);const t=c.createLinearGradient(x,y-HB,x+TILE_SIZE*.6,y+TILE_SIZE-HB);t.addColorStop(0,top[0]);t.addColorStop(1,top[1]);c.fillStyle=t;c.fillRect(x,y-HB,TILE_SIZE,TILE_SIZE);c.fillStyle=edge||'rgba(255,255,255,.35)';c.fillRect(x,y-HB,TILE_SIZE,2);c.fillRect(x,y-HB,2,TILE_SIZE);c.fillStyle='rgba(0,0,0,.28)';c.fillRect(x+TILE_SIZE-2,y-HB,2,TILE_SIZE);c.fillRect(x,y+TILE_SIZE-HB-1,TILE_SIZE,2)}
function hard(c,x,y,th,rim,q){const T=TILE_SIZE,Y=y-HB,id=th.id;
 if(id==='CLASSIC'){face3(c,x,y,rim?['#c9d0d6','#98a3ad']:['#dfe4e8','#aab4bd'],'#6d7883');c.strokeStyle='rgba(60,72,84,.5)';c.lineWidth=1.4;RR(c,x+7,Y+7,T-14,T-14,5);c.stroke();c.fillStyle='rgba(255,255,255,.28)';RR(c,x+8.5,Y+8.5,T-17,10,4);c.fill();c.fillStyle='rgba(60,72,84,.35)';for(let i=0;i<5;i++)c.fillRect(x+6+q()*34,Y+6+q()*34,1.5+q()*2.5,1.5);if(rim||q()<.35){c.fillStyle='#5a9c46';for(let i=0;i<4;i++){c.beginPath();c.ellipse(x+q()*T,y+T-HB+q()*4,3+q()*5,2+q()*3,0,0,TAU);c.fill()}}}
 else if(id==='NIGHT'){face3(c,x,y,['#1a2348','#0e1430'],'#0a0f24','rgba(90,220,255,.2)');c.save();c.shadowColor='#28d7ff';c.shadowBlur=9;c.strokeStyle=rim?'#7a5cff':'#36dcff';if(rim)c.shadowColor='#7a5cff';c.lineWidth=2.2;RR(c,x+6,Y+6,T-12,T-12,6);c.stroke();c.restore();c.fillStyle=rim?'#7a5cff':'#36dcff';c.globalAlpha=.8;c.fillRect(x+8,y+T-7,T-16,2);c.globalAlpha=1}
 else if(id==='RETRO'){face3(c,x,y,['#c9c9c9','#a7a7a7'],'#6f6f6f');c.fillStyle='#e9e9e9';c.fillRect(x+6,Y+6,T-12,3);c.fillRect(x+6,Y+6,3,T-12);c.fillStyle='#7c7c7c';c.fillRect(x+6,Y+T-9,T-12,3);c.fillRect(x+T-9,Y+6,3,T-12)}
 else if(id==='SILO'){face3(c,x,y,rim?['#5f655c','#474c44']:['#8d938a','#6d736a'],'#3a3e37');c.fillStyle='#2b2e29';for(const[a,b]of[[7,7],[T-7,7],[7,T-7],[T-7,T-7]]){c.beginPath();c.arc(x+a,Y+b,2.4,0,TAU);c.fill();c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x+a-1.4,Y+b-1.6,1.3,1.3);c.fillStyle='#2b2e29'}if(!rim){c.save();c.beginPath();c.rect(x,y+T-HB+4,T,9);c.clip();c.fillStyle='#e2ad22';c.fillRect(x,y+T-HB+4,T,9);c.fillStyle='#1c1c18';for(let i=-1;i<6;i++){c.beginPath();c.moveTo(x+i*11,y+T-HB+13);c.lineTo(x+i*11+9,y+T-HB+4);c.lineTo(x+i*11+14.5,y+T-HB+4);c.lineTo(x+i*11+5.5,y+T-HB+13);c.fill()}c.restore()}c.strokeStyle='rgba(20,24,18,.35)';c.lineWidth=1.2;c.strokeRect(x+12,Y+12,T-24,T-24)}
 else{face3(c,x,y,['#f0ddb0','#cfb47c'],'#a5874f');c.strokeStyle='rgba(120,90,40,.35)';c.lineWidth=1.3;c.beginPath();c.moveTo(x+2,Y+16+q()*4);c.lineTo(x+T-2,Y+14+q()*6);c.moveTo(x+2,Y+32+q()*4);c.lineTo(x+T-2,Y+30+q()*5);c.stroke();c.fillStyle='rgba(255,255,255,.3)';for(let i=0;i<5;i++)c.fillRect(x+5+q()*36,Y+5+q()*36,2,2)}}
function soft(c,x,y,th,q){const T=TILE_SIZE,Y=y-HB,id=th.id;
 if(id==='NIGHT'){face3(c,x+2,y,['#34143c','#1e0b26'],'#17081d','rgba(255,120,250,.25)');c.save();c.strokeStyle='#ff58e6';c.shadowColor='#ff3fe0';c.shadowBlur=8;c.lineWidth=2;RR(c,x+7,Y+7,T-12,T-14,3);c.stroke();c.beginPath();c.moveTo(x+9,Y+9);c.lineTo(x+T-7,Y+T-9);c.moveTo(x+T-7,Y+9);c.lineTo(x+9,Y+T-9);c.stroke();c.restore();return}
 if(id==='RETRO'){face3(c,x,y,['#d8492b','#b2371d'],'#7c2412');c.fillStyle='#2a0d06';for(let r=0;r<3;r++){c.fillRect(x,Y+15+r*16,T,2);for(let k=0;k<2;k++)c.fillRect(x+(r%2?12:0)+k*24+11,Y+r*16,2,16)}c.fillRect(x+10,y+T-HB,2,HB);c.fillRect(x+34,y+T-HB,2,HB);c.fillStyle='rgba(255,190,140,.4)';c.fillRect(x,Y+2,T,2);return}
 const W=id==='SILO'?['#7d8451','#5d6339','#454a2a','#363a20']:id==='BEACH'?['#4fa3cf','#2f7ca8','#2a6a92','#1d4e6c']:['#d08b45','#a9672b','#8a5220','#643814'],v=q();
 face3(c,x+1,y,[W[0],W[1]],W[2]);const px=x+1;c.fillStyle='rgba(0,0,0,.2)';for(let i=1;i<4;i++)c.fillRect(px,Y+i*12-1,T,1.6);c.fillStyle='rgba(255,255,255,.1)';for(let i=0;i<4;i++)c.fillRect(px,Y+i*12+1,T,1.4);
 c.fillStyle=W[2];c.fillRect(px,Y,6,T);c.fillRect(px+T-6,Y,6,T);c.fillRect(px,Y,T,6);c.fillRect(px,Y+T-6,T,6);c.strokeStyle=W[3];c.lineWidth=1.2;c.strokeRect(px+6,Y+6,T-12,T-12);
 if(id==='SILO'){c.fillStyle='rgba(236,232,210,.85)';c.font='800 9px GCSans,sans-serif';c.textAlign='center';c.fillText(v<.33?'7·62':v<.66?'RATIONS':'W↑D',px+T/2,Y+22);c.fillText(v<.33?'BALL':v<.66?'1961':'0 5 0',px+T/2,Y+33);c.fillStyle='#22251a';c.fillRect(px+18,y+T-HB+6,12,4)}
 else if(id==='BEACH'){c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.arc(px+T/2,Y+T/2,10,0,TAU);c.stroke();c.strokeStyle='#e4574f';for(let i=0;i<4;i++){c.beginPath();c.arc(px+T/2,Y+T/2,10,i*TAU/4,i*TAU/4+.75);c.stroke()}}
 else{c.save();c.beginPath();c.rect(px+6,Y+6,T-12,T-12);c.clip();c.strokeStyle=W[2];c.lineWidth=7;c.beginPath();if(v<.5){c.moveTo(px+4,Y+4);c.lineTo(px+T-4,Y+T-4)}else{c.moveTo(px+T-4,Y+4);c.lineTo(px+4,Y+T-4)}c.stroke();c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=1;c.stroke();c.restore()}
 c.fillStyle='rgba(30,16,4,.65)';for(const[a,b]of[[3,3],[T-3,3],[3,T-3],[T-3,T-3]]){c.beginPath();c.arc(px+a,Y+b,1.3,0,TAU);c.fill()}c.fillStyle='rgba(0,0,0,.25)';c.fillRect(px+15,y+T-HB+2,1.5,HB-3);c.fillRect(px+32,y+T-HB+2,1.5,HB-3)}
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);return c};
class Arena{
 constructor(s,W,H){this.s=s;this.W=W;this.H=H;const k=this.k=W/TW;const bw=s.width,bh=s.height+HB,top=66;this.z=Math.min((TH-top-10)/bh,1236/bw)*k;this.x=(W-bw*this.z)/2;this.y=(top+(TH-top-10-bh*this.z/k)/2)*k+HB*this.z;this.rows=[];this.sig=[];this.fl=mk(bw*this.z,bh*this.z);this.lk=LOOK[s.theme.id];this.floor();this.surround();this.flame()}
 floor(){const s=this.s,c=this.fl.getContext('2d'),q=seeded(9),L=this.lk,T=TILE_SIZE;c.scale(this.z,this.z);
  for(let r=0;r<s.rows;r++)for(let k=0;k<s.cols;k++){const x=k*T,y=r*T;c.fillStyle=(r+k)%2?L.a:L.b;c.fillRect(x,y,T+.5,T+.5);const id=s.theme.id;
   if(id==='CLASSIC'){c.fillStyle='rgba(20,70,20,.22)';for(let i=0;i<4;i++){const a=x+q()*44,b=y+6+q()*40;c.beginPath();c.moveTo(a,b);c.lineTo(a+1.6,b-6);c.lineTo(a+3.4,b);c.fill()}if(q()<.13){const a=x+8+q()*32,b=y+8+q()*32;c.fillStyle=pick(['#fff','#ffe06b','#ffb3cf']);for(let i=0;i<5;i++){c.beginPath();c.arc(a+Math.cos(i*1.257)*2.6,b+Math.sin(i*1.257)*2.6,1.7,0,TAU);c.fill()}c.fillStyle='#f2a93b';c.beginPath();c.arc(a,b,1.6,0,TAU);c.fill()}}
   else if(id==='NIGHT'){c.strokeStyle=L.line;c.lineWidth=1;c.strokeRect(x+.5,y+.5,T-1,T-1);if(q()<.12){c.fillStyle='rgba(60,220,255,.13)';c.fillRect(x+3,y+3,T-6,T-6)}}
   else if(id==='RETRO'){c.fillStyle='rgba(255,255,255,.035)';for(let i=0;i<5;i++)c.fillRect(x+(q()*11|0)*4,y+(q()*11|0)*4,4,4)}
   else if(id==='SILO'){c.strokeStyle='rgba(20,24,18,.25)';c.lineWidth=1;c.strokeRect(x+.5,y+.5,T-1,T-1);c.fillStyle='rgba(20,22,18,.1)';for(let i=0;i<5;i++)c.fillRect(x+q()*46,y+q()*46,1+q()*3,1+q()*2);if(q()<.1){c.fillStyle='rgba(20,20,16,.16)';c.beginPath();c.ellipse(x+24,y+24,9+q()*12,6+q()*10,q()*3,0,TAU);c.fill()}}
   else{c.strokeStyle='rgba(150,112,50,.2)';c.lineWidth=1.3;for(let i=0;i<3;i++){const b=y+8+i*15+q()*5;c.beginPath();c.moveTo(x+3,b);c.quadraticCurveTo(x+14,b-4,x+24,b);c.quadraticCurveTo(x+34,b+4,x+45,b);c.stroke()}if(q()<.09){c.fillStyle='#f4efe4';c.beginPath();c.arc(x+q()*40+4,y+q()*40+4,2.4,0,TAU);c.fill()}}}}
 // the stands: rows of people, boards with adverts, floodlights
 surround(){const c=(this.bg=mk(this.W,this.H)).getContext('2d'),L=this.lk,q=seeded(this.s.cols*7+this.s.rows),k=this.k;c.scale(k,k);const g=c.createLinearGradient(0,0,0,TH);g.addColorStop(0,L.stand[1]);g.addColorStop(1,L.amb);c.fillStyle=g;c.fillRect(0,0,TW,TH);
  const bx=this.x/k,by=this.y/k-HB*this.z/k,bw=this.s.width*this.z/k,bh=(this.s.height+HB)*this.z/k,m=20;
  for(let y=52,r=0;y<TH+20;y+=17,r++){c.fillStyle=r%2?L.stand[0]:L.stand[1];c.fillRect(0,y,TW,17);c.fillStyle='rgba(0,0,0,.28)';c.fillRect(0,y+14,TW,3);for(let x=(r%2)*7-4;x<TW+8;x+=14){if(x>bx-m&&x<bx+bw+m&&y>by-m+8&&y<by+bh+m+12||q()<.13)continue;const j=q()*3,w=q();c.fillStyle=PAL[q()*PAL.length|0];c.globalAlpha=.86;c.beginPath();c.ellipse(x,y+13+j,5.4,6.5,0,Math.PI,TAU);c.fill();if(w<.2){c.fillRect(x-6.5,y-1+j,2.2,8);c.fillRect(x+4.3,y-1+j,2.2,8)}c.fillStyle=SKIN[q()*5|0];c.beginPath();c.arc(x,y+4+j,3.5,0,TAU);c.fill();c.fillStyle=['#2a1a10','#6b4423','#d9b35c','#111','#8b8b8b'][q()*5|0];c.beginPath();c.arc(x,y+3+j,3.6,Math.PI,TAU);c.fill();c.globalAlpha=1}}
  // boards round the pitch
  const ads=['TECHZONE','SLEAZYJET','MORBO KEBABS','PUI HOLIDAYS','THE UNITED ROAD','WOODLEY TYRES','NAN PAT\'S PIES','COUNTY RADIO'];c.fillStyle='#0c0e12';RR(c,bx-m,by-m,bw+2*m,bh+2*m,8);c.fill();c.font='italic 800 12px RG,sans-serif';c.textAlign='center';c.textBaseline='middle';
  for(const y of[by-m/2,by+bh+m/2])for(let i=0,n=Math.floor(bw/150);i<n;i++){const w=bw/n,x=bx+i*w;c.fillStyle=PAL[(i*3+(y>by?2:0))%8];c.fillRect(x+2,y-7,w-4,14);c.fillStyle='#0c0e12';c.fillText(ads[(i+(y>by?3:0))%8],x+w/2,y+.5)}
  for(const x of[bx-m/2,bx+bw+m/2])for(let i=0,n=Math.floor(bh/150);i<n;i++){const h=bh/n;c.save();c.translate(x,by+(i+.5)*h);c.rotate(x<bx?-Math.PI/2:Math.PI/2);c.fillStyle=PAL[(i*2+(x>bx?1:5))%8];c.fillRect(-h/2+2,-7,h-4,14);c.fillStyle='#0c0e12';c.fillText(ads[(i*2+(x>bx?1:4))%8],0,.5);c.restore()}
  c.globalCompositeOperation='lighter';for(const[x,a]of[[40,.5],[TW-40,Math.PI-.5]]){const r=c.createRadialGradient(x,58,0,x,58,560);r.addColorStop(0,L.lamp+'55');r.addColorStop(1,L.lamp+'00');c.fillStyle=r;c.beginPath();c.moveTo(x,58);c.arc(x,58,560,a-.42,a+.42);c.fill();const b=c.createRadialGradient(x,58,0,x,58,34);b.addColorStop(0,'#fff');b.addColorStop(.3,L.lamp+'cc');b.addColorStop(1,L.lamp+'00');c.fillStyle=b;c.fillRect(x-34,24,68,68)}c.globalCompositeOperation='source-over';
  const v=c.createRadialGradient(TW/2,TH/2,TH*.45,TW/2,TH/2,TW*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.62)');c.fillStyle=v;c.fillRect(0,0,TW,TH)}
 flame(){this.fire={};for(const[k,a]of Object.entries({n:['#fff','#ffe27a','#ff8a1f','#e2380a'],d:['#f2fff0','#8dffb0','#17c56c','#05603a'],m:['#fff','#ffb8fb','#d93cf0','#5f14a0']})){const c=mk(128,128),x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,a[0]);g.addColorStop(.28,a[1]);g.addColorStop(.6,a[2]+'cc');g.addColorStop(1,a[3]+'00');x.fillStyle=g;x.fillRect(0,0,128,128);this.fire[k]=c}}
 scorch(c,r,kind){const x=this.fl.getContext('2d'),X=(c+.5)*TILE_SIZE,Y=(r+.5)*TILE_SIZE,g=x.createRadialGradient(X,Y,2,X,Y,26);const a=kind==='d'?'6,70,40':'16,12,8';g.addColorStop(0,`rgba(${a},.3)`);g.addColorStop(1,`rgba(${a},0)`);x.fillStyle=g;x.fillRect(X-26,Y-26,52,52)}
 row(r){const s=this.s,sg=s.board.slice(r*s.cols,(r+1)*s.cols).join('');if(this.sig[r]!==sg){this.sig[r]=sg;const cv=this.rows[r]||=mk((s.width+10)*this.z,(TILE_SIZE+HB+8)*this.z),c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.setTransform(this.z,0,0,this.z,0,HB*this.z);for(let k=0;k<s.cols;k++){const t=s.board[r*s.cols+k],q=seeded(r*97+k*13+5);if(t===1)hard(c,k*TILE_SIZE,0,s.theme,k===0||r===0||k===s.cols-1||r===s.rows-1,q);else if(t===2)soft(c,k*TILE_SIZE,0,s.theme,q)}}return this.rows[r]}
 draw(c,G){const s=this.s,z=this.z,T=TILE_SIZE;c.setTransform(1,0,0,1,0,0);c.drawImage(this.bg,0,0);if(Math.random()<.2){c.fillStyle='#fff';const x=Math.random()<.5?rnd(this.x*.8):this.W-rnd(this.x*.8);c.globalAlpha=.8;c.beginPath();c.arc(x,rnd(this.H,this.H*.1),rnd(3.4,1.2)*this.k,0,TAU);c.fill();c.globalAlpha=1}
  const sh=GameJuice.shakeIntensity*.35*this.k,ox=this.x+(Math.random()-.5)*sh,oy=this.y+(Math.random()-.5)*sh;c.drawImage(this.fl,ox,oy);
  c.setTransform(z,0,0,z,ox,oy);const F=s.frame,by=(L,y)=>L.filter(o=>Math.floor(y(o)/T)===0);
  for(const e of s.explosions)if(!e.sc){e.sc=1;this.scorch(e.c,e.r,e.isDirty?'d':'n')}
  // a warning on the ground where the next blocks come down
  for(const b of s.fallingBlocks){c.fillStyle=`rgba(255,40,30,${.25+.2*Math.sin(F*.5)})`;c.fillRect(b.c*T+3,b.r*T+3,T-6,T-6)}
  for(let r=0;r<s.rows;r++){const im=this.row(r);c.setTransform(1,0,0,1,0,0);c.drawImage(im,ox,oy+(r*T-HB)*z);c.setTransform(z,0,0,z,ox,oy);
   for(const p of s.powerups)if(Math.floor(p.py/T)===r)Renderer.drawItemBox(c,p.type,p.px,p.py,p.z,F);
   const E=s.explosions.filter(e=>e.r===r);if(E.length){c.globalCompositeOperation='lighter';for(const e of E){const m=Math.sin(clamp(e.timer/e.maxTimer,0,1)*Math.PI);if(m<=0)continue;const im=this.fire[e.isDirty?'d':e.isMega?'m':'n'],w=T*(1.1+.75*m)+rnd(7),x=(e.c+.5)*T+rnd(4,-4),y=(e.r+.5)*T-4+rnd(4,-4);c.globalAlpha=Math.min(1,m*1.5);c.drawImage(im,x-w/2,y-w/2,w,w);c.globalAlpha=Math.min(1,m)*.7;c.drawImage(im,x-w*.3,y-w*.62-m*8,w*.6,w*.9)}c.globalAlpha=1;c.globalCompositeOperation='source-over'}
   for(const b of s.bombs)if(!b.carriedBy&&Math.floor(b.py/T)===r)Renderer.drawBomb(c,b);
   for(const p of s.players)if(Math.floor(p.y/T)===r)Renderer.drawPlayer(c,p,F)}
  for(const b of s.bombs)if(b.carriedBy)Renderer.drawBomb(c,b);if(s.boss)Renderer.drawBoss(c,s.boss,F);
  if(s.boss?.active&&s.boss.state==='charge_laser'){const bc=Math.floor(s.boss.x/T),br=Math.floor(s.boss.y/T);c.fillStyle=`rgba(80,200,255,${.12+.12*Math.sin(F*.6)})`;c.fillRect(T,br*T,s.width-2*T,T);c.fillRect(bc*T,T,T,s.height-2*T)}
  for(const b of s.fallingBlocks){c.save();c.translate(b.c*T,b.r*T+Math.min(0,b.y));hard(c,0,0,s.theme,false,seeded(3));c.restore()}
  for(const w of GameJuice.shockwaves){c.beginPath();c.arc(w.x,w.y,w.radius,0,TAU);c.lineWidth=5*w.life;c.strokeStyle=w.color;c.globalAlpha=w.life;c.stroke();c.globalAlpha=1}
  for(const p of GameJuice.particles){if(p.text)continue;if(p.type==='wood'){c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.fillStyle=p.color;c.fillRect(-p.size/2,-p.size/2,p.size,p.size*.6);c.restore()}else{c.fillStyle=p.color;c.globalAlpha=Math.max(0,p.life/p.maxLife)*(p.type==='smoke'||p.type==='dust'?.32:1);c.beginPath();c.arc(p.x,p.y,p.size||4,0,TAU);c.fill();c.globalAlpha=1}}
  c.textAlign='center';for(const p of GameJuice.particles)if(p.text){c.globalAlpha=Math.min(1,p.life*2);c.font='italic 800 17px RG,sans-serif';c.lineWidth=4;c.strokeStyle='#000c';c.strokeText(p.text,p.x,p.y);c.fillStyle=p.color;c.fillText(p.text,p.x,p.y);c.globalAlpha=1}
  if(s.players.some(p=>p.freezeTimer>0)){c.fillStyle='rgba(0,220,255,.1)';c.fillRect(0,0,s.width,s.height)}c.setTransform(1,0,0,1,0,0)}
 at(p){return[this.x+p.x*this.z,this.y+p.y*this.z]}
}
const SKILL={easy:{n:'Easy',aggro:.55,speed:.86,think:2.4},normal:{n:'Normal',aggro:1,speed:1,think:1},hard:{n:'Hard',aggro:1.35,speed:1.12,think:.45}};
const PC=['#38bdf8','#f0555a','#5fd97a','#facc15'],MN={16:'🦖',17:'🤖',18:'🐎',19:'🐬'};
const LOOK0={body:'#FFFFFF',limb:'#FF0055',visor:'#00FFFF',helmet:0,glove:0,shoe:0,gloveColor:'#FF0055'};
class Lms72{
 constructor(os){this.os=os;G=this;this.id='lms';const b=this.book=os.book('lms');this.cust={...LOOK0,...(b.look||{})};this.opt={mode:'CLASSIC',size:'MEDIUM',theme:'CLASSIC',bots:3,skill:'normal',need:2,...(b.opt||{})};this.drops={};for(const p of Object.values(POWERUPS))this.drops[p.id]=!(b.off||[]).includes(p.id);this.names=['Dazza','Big Tone','Shaz','Kez','Nan Pat','Gaz','Moany Mick','Lil Trev'];this.humans=1;this.stop=0;this.view='title'}
 start(){this.demo();this.title()}
 buzz(v){if(this.mute)return;const ms=Array.isArray(v)?v.reduce((a,b)=>a+b,0):v;this.os.in.rumble(0,Math.min(1,ms/220+.2),ms)}
 // people play each other behind the menus
 demo(){this.mute=true;this.humans=0;this.bots=6;this.skill=SKILL.normal;initGame(GAME_MODES.CRAZY,'MEDIUM',pick(Object.keys(MAP_THEMES)));this.mk();this.view='demo';this.os.touch(null);this.os.snd.play(TUNES.lms,{v:.7})}
 mk(){this.ar=new Arena(this.s,this.os.W,this.os.H);this.hudT=0;this.count=0;this.end=0;this.won=null;this.conf=[]}
 size(){if(this.s){this.ar=new Arena(this.s,this.os.W,this.os.H);this.hud9=null}}
 title(){const o=this.os,b=this.book;this.view=this.view==='play'?'demo':this.view;o.clear();o.page(`<div class="lmsL"><small>THE UNITED ROAD GAMES</small><h1>LAST MAN<br><b>STANDING</b></h1><p>Drop bombs, grab a dinosaur, be the last one alive.</p></div><nav class="col72"><button class="big72" data-k="play">Play</button><button data-k="boss">Boss raid</button><button data-k="lock">Locker room</button><button data-k="how">How to play</button><button data-k="quit">Leave the game</button></nav><footer class="ft72">${b.wins|0} rounds won · ${b.kos|0} knocked out · best run ${b.best|0}</footer>`,{cls:'lms ttl72',on:{play:()=>this.setup(),boss:()=>{this.opt.mode='BOSS';this.setup()},lock:()=>this.locker(),how:()=>this.how(),quit:()=>o.quit()},back:()=>o.quit()})}
 save(){this.book.opt=this.opt;this.book.look=this.cust;this.book.off=Object.entries(this.drops).filter(e=>!e[1]).map(e=>+e[0]);Book.save()}
 setup(){const o=this.os,I=o.in,K=Object.keys;if(!this.join)this.join=[null];const list=()=>this.join;
  const draw=()=>{const p=this.opt,M=GAME_MODES[p.mode],S=MAP_SIZES[p.size];p.bots=clamp(p.bots,this.join.length>1&&p.mode!=='BOSS'?0:p.mode==='BOSS'?0:1,S.max-this.join.length);const row=(k,t,v,s='')=>`<div class="opt72" tabindex="0" data-k="${k}"><span>${t}</span><i data-d="-1">‹</i><b>${v}</b><i data-d="1">›</i>${s?`<small>${s}</small>`:''}</div>`;
   const desc={CLASSIC:'Everyone for themselves. After two minutes the walls come down.',TEAM_3V3:'Blue against red.',BOSS:'Everybody against the machine in the middle.',CRAZY:'Crates full of dinosaurs, robots, horses and dolphins.',HARDCORE:'Fast rivals and no clock.',CUSTOM:'You decide what is in the crates.'};
   return`<h2>Set up the match</h2><div class="two72"><div>${row('mode','Mode',M.name,desc[p.mode])}${row('size','Arena',S.name)}${row('theme','Place',MAP_THEMES[p.theme].name)}${row('bots','Rivals',p.bots+(p.bots===1?' bot':' bots'))}${row('skill','Rivals play',SKILL[p.skill].n)}${row('need','Match',p.need===1?'One round':'First to '+p.need)}</div>
   <div class="join72"><h3>On the sofa</h3>${[0,1,2,3].map(i=>{const d=this.join[i];return i<this.join.length?`<div class="pl72" style="--c:${PC[i]}"><b>P${i+1}</b><span>${i===0&&this.join.length===1?'You · touch or any controller':o.devName(d)}</span>${i?`<button data-k="out" data-i="${i}">Out</button>`:''}</div>`:i===this.join.length?`<div class="pl72 no"><b>P${i+1}</b><span>Press ${o.key(0)} on another controller to join</span></div>`:''}).join('')}</div></div>
   <div class="bar72">${p.mode==='CUSTOM'?'<button data-k="drops">What is in the crates</button>':''}<button data-k="back">Back</button><button class="big72" data-k="go">Start</button></div>`};
  const adj=(k,d)=>{const p=this.opt,cyc=(L,v)=>L[(L.indexOf(v)+d+L.length)%L.length];if(k==='mode')p.mode=cyc(K(GAME_MODES),p.mode);else if(k==='size')p.size=cyc(K(MAP_SIZES),p.size);else if(k==='theme')p.theme=cyc(K(MAP_THEMES),p.theme);else if(k==='bots')p.bots=p.bots+d;else if(k==='skill')p.skill=cyc(K(SKILL),p.skill);else if(k==='need')p.need=cyc([1,2,3,5],p.need);else return;this.save();pg.set(draw())};
  const pg=o.page(draw(),{cls:'lms',adj,first:'[data-k=go]',on:{go:()=>this.match(),back:()=>this.title(),drops:()=>this.crates(),out:(e)=>{this.join.splice(+e.dataset.i,1);if(this.join.length===1)this.join=[null];pg.set(draw())}},back:()=>this.title(),
   // a second pair of hands: any controller that is not the one in charge joins with the first button
   hands:(dev,b)=>{if(b!==0&&b!==1)return false;const me=this.join[0]||pg.lead;const at=this.join.indexOf(dev);if(dev===me||dev==='t'&&me!=='t'&&this.join.length===1)return false;if(b===1){if(at>0){this.join.splice(at,1);if(this.join.length===1)this.join=[null];pg.set(draw());o.snd.ui('back')}return at>0}
    if(at>=0||this.join.length>=4||this.join.length>=MAP_SIZES[this.opt.size].max)return at>=0;this.join[0]=me;this.join.push(dev);o.snd.ui('ok');pg.set(draw());return true}})}
 crates(){const o=this.os,h=()=>`<h2>What is in the crates</h2><div class="grid72 g4">${Object.values(POWERUPS).map(p=>`<button data-k="t" data-i="${p.id}" class="pu72 ${this.drops[p.id]?'on':''}"><i style="background:${p.bg}">${p.icon}</i>${p.text}</button>`).join('')}</div><div class="bar72"><button class="big72" data-k="back">Done</button></div>`;const pg=o.page(h(),{cls:'lms',on:{t:e=>{this.drops[e.dataset.i]=!this.drops[e.dataset.i];this.save();pg.set(h())},back:()=>this.setup()},back:()=>this.setup()})}
 how(){const o=this.os,P=POWERUPS,L=[[P.BOMB,'One more bomb at a time'],[P.FIRE,'A longer blast'],[P.SPEED,'Quicker feet'],[P.KICK,'Walk into a bomb to kick it'],[P.PUNCH,'Punch a bomb over the walls'],[P.GLOVE,'Pick a bomb up and throw it'],[P.MEGA,'Your first bomb clears a square'],[P.DIRTY,'Green cloud, very wide'],[P.SHIELD,'Takes one hit for you'],[P.GHOST,'Walk through crates'],[P.HEART,'An extra life'],[P.SKULL,'Cursed: legs with a mind of their own'],[P.DINO,'Breathes fire'],[P.MECH,'Kicks and punches bombs'],[P.HORSE,'Jumps six squares'],[P.DOLPHIN,'Dives under everything']];
  o.page(`<h2>How to play</h2><p class="lead72">${o.key(0)} drops a bomb · ${o.key(1)} uses your special: throw, punch, or what your mount can do. Bombs go off after three seconds, crosswise. Crates stop the blast, and hide things.</p><div class="grid72 g4">${L.map(([p,t])=>`<div class="pu72 on"><i style="background:${p.bg}">${p.icon}</i><span><b>${p.text}</b>${t}</span></div>`).join('')}</div><div class="bar72"><button class="big72" data-k="back">Back</button></div>`,{cls:'lms',on:{back:()=>this.title()},back:()=>this.title()})}
 locker(){const o=this.os,c=this.cust,T={suit:'Suit',head:'Head',hands:'Hands',feet:'Feet'};let tab=this.tab||'suit';const cols=k=>`<div class="sw72">${CUSTOM_COLORS.map(h=>`<button data-k="col" data-f="${k}" data-c="${h}" class="${c[k]===h?'on':''}" style="--c:${h}" aria-label="colour"></button>`).join('')}</div>`,grid=(L,k)=>`<div class="grid72 g5">${L.map(h=>`<button data-k="pick" data-f="${k}" data-i="${h.id}" class="lk72 ${c[k]===h.id?'on':''}"><canvas width="120" height="104" data-m="${k}" data-i="${h.id}"></canvas>${h.name}</button>`).join('')}</div>`;
  const h=()=>`<h2>Locker room</h2><div class="lock72"><div class="stage72"><canvas class="me72" width="560" height="620"></canvas></div><div class="wr72"><div class="tabs72">${Object.entries(T).map(([k,n])=>`<button data-k="tab" data-t="${k}" class="${tab===k?'on':''}">${n}</button>`).join('')}</div><div class="scr72">${tab==='suit'?'<h3>Suit</h3>'+cols('body')+'<h3>Visor</h3>'+cols('visor'):tab==='head'?grid(HELMETS,'helmet'):tab==='hands'?grid(GLOVES,'glove')+'<h3>Colour</h3>'+cols('gloveColor'):grid(SHOES,'shoe')+'<h3>Colour</h3>'+cols('limb')}</div></div></div><div class="bar72"><button data-k="mix">Surprise me</button><button class="big72" data-k="back">Done</button></div>`;
  const thumbs=()=>{for(const cv of pg.el.querySelectorAll('canvas[data-m]')){const x=cv.getContext('2d');x.clearRect(0,0,120,104);x.save();x.translate(60,cv.dataset.m==='helmet'?92:62);x.scale(1.75,1.75);if(cv.dataset.m==='helmet')Renderer.drawPlayer(x,this.doll({helmet:+cv.dataset.i}),0);else if(cv.dataset.m==='glove'){x.scale(2.4,2.4);Renderer.drawGlove(x,+cv.dataset.i,c.gloveColor,0,-1,true)}else{x.scale(2.4,2.4);Renderer.drawShoe(x,+cv.dataset.i,c.limb,0,-2,true)}x.restore()}};
  const re=()=>{this.save();const s=pg.el.querySelector('.scr72')?.scrollTop;pg.set(h());thumbs();const q=pg.el.querySelector('.scr72');if(q)q.scrollTop=s||0};
  const pg=o.page(h(),{cls:'lms',first:'.tabs72 .on',on:{tab:e=>{this.tab=tab=e.dataset.t;re()},col:e=>{c[e.dataset.f]=e.dataset.c;re()},pick:e=>{c[e.dataset.f]=+e.dataset.i;re()},mix:()=>{for(const k of['body','limb','visor','gloveColor'])c[k]=pick(CUSTOM_COLORS);c.helmet=pick(HELMETS).id;c.glove=pick(GLOVES).id;c.shoe=pick(SHOES).id;re()},back:()=>this.title()},back:()=>this.title(),
   tick:t=>{const cv=pg.el.querySelector('.me72');if(!cv)return;const x=cv.getContext('2d');x.clearRect(0,0,560,620);const g=x.createRadialGradient(280,470,10,280,470,230);g.addColorStop(0,(c.visor||'#0ff')+'66');g.addColorStop(1,(c.visor||'#0ff')+'00');x.fillStyle=g;x.fillRect(0,240,560,380);x.save();x.translate(280,430);x.scale(6.4,6.4);Renderer.drawPlayer(x,this.doll({moving:true,dir:['down','left','up','right'][Math.floor(t/1.6)%4]}),t*52);x.restore()}});thumbs()}
 doll(o={}){return{alive:true,iFrames:0,isDiving:0,x:0,y:0,z:0,moving:false,dir:'down',humanIdx:0,isBot:true,name:'',...this.cust,...o}}
 match(){const o=this.os;this.save();this.wins={};this.round=0;this.mute=false;o.in.players=this.join.length>1?this.join.map(d=>[d]):[['t','p0','p1','p2','p3']];o.clear();this.next()}
 next(){const o=this.os,p=this.opt;this.round++;this.humans=this.join.length;this.bots=p.bots;this.skill=SKILL[p.skill];const M=GAME_MODES[p.mode];initGame(M,p.size,p.theme);this.mk();for(const q of this.s.players)if(!q.isBot&&q.humanIdx>0&&!M.isTeam){q.body=['#fff','#EF4444','#10B981','#EAB308'][q.humanIdx];q.limb=PC[q.humanIdx];q.gloveColor=PC[q.humanIdx];q.helmet=[0,9,10,12][q.humanIdx]}this.view='play';this.count=3.4;this.last=4;this.tally={};o.snd.play(TUNES.lms);o.clear();
  o.touch({stick:true,b:[{b:0,s:'💣',t:'Bomb',c:'#ff9d3c',big:1},{b:1,s:'✋',t:'Special',c:'#4fc3f7'}]})}
 hurry(){this.say('HURRY UP!','#ff5148',2);this.os.snd.play(TUNES.lmsHot);this.os.snd.tone(520,'square',.18,.09,0,0);this.os.snd.tone(520,'square',.18,.09,0,.25)}
 say(t,c,d=1.4){this.ban={t,c,d,a:0}}
 got(id,p){if(id>=16){const m=this.book.m||={};m[id]=1;if(m[16]&&m[17]&&m[18]&&m[19])this.os.trophy('lms','zoo');Book.save()}}
 out(p,by){const s=this.s;if(this.mute)return;const k=s.players.find(q=>q.id===by);this.os.snd.noise(.9,.05,'bandpass',900,600,.5);if(k&&!k.isBot&&k!==p){this.book.kos=(this.book.kos|0)+1;if(k.ko>=4)this.os.trophy('lms','four');Book.save()}}
 pause(on){this.held=on}
 menu(){return[['again','Restart the match',()=>{this.wins={};this.round=0;this.next()}],['set','Change the match',()=>{this.demo();this.os.in.all();this.setup()}],['leave','Main menu',()=>{this.demo();this.os.in.all();this.title()}]]}
 get playing(){return this.view==='play'&&!this.done}
 frame(dt){const s=this.s,ms=Math.min(30,dt*1000);if(!this.held&&s){
   if(this.count>0){this.count-=dt;const n=Math.ceil(this.count-.4);if(n!==this.last&&n>=0){this.last=n;this.os.snd.tone(n>0?440:880,'square',n>0?.12:.4,.09)}}
   else if(this.stop>0)this.stop-=ms;else{s.frame+=ms/16.7;const slow=s.winner&&this.end<1.2?.35:1;
    if(!s.winner||this.end<1.6){if(!s.winner)handlePlayerInput(ms);if(!s.winner)updateBots(ms);updateEntities(ms*slow);if(!s.winner)handleItemCollection();GameJuice.update(ms*slow)}
    if(!s.winner&&s.time>4000)this.judge(ms)}
   if(s.winner){this.end+=dt;if(this.view==='demo'&&this.end>2.5)this.demo();else if(this.view==='play'&&this.end>2.9&&!this.done){this.done=true;this.table()}}}
  if(s)this.paint(dt)}
 // when is a round over
 judge(ms){const s=this.s,A=s.players.filter(p=>p.alive);if(s.mode.id==='boss'){if(s.boss&&!s.boss.active)return(s.winTimer+=ms)>900&&this.over('boss',A);if(!A.length||s.timer===0)return this.over('none',[]);if(!A.some(p=>!p.isBot)&&this.view==='play'&&(s.winTimer+=ms)>6000)return this.over('none',[]);return}
  if(s.mode.isTeam){const t=new Set(A.map(p=>p.team));if(t.size<=1){if((s.winTimer+=ms)>900)this.over(t.size?'team':'none',A)}else s.winTimer=0;return}
  if(A.length<=1){if((s.winTimer+=ms)>900)this.over(A.length?'one':'none',A)}else s.winTimer=0;
  // nobody left on the sofa: the bots do not keep you waiting
  if(this.view==='play'&&!A.some(p=>!p.isBot)&&(this.idle=(this.idle||0)+ms)>9000){s.timer=Math.min(s.timer,20);s.fallingBlocks.length<3&&s.hurryUpIndex<s.hurryUpSpiral.length&&s.fallingBlocks.push({...s.hurryUpSpiral[s.hurryUpIndex++],y:-400,timer:30})}}
 over(kind,A){const s=this.s;this.idle=0;s.winner=kind;this.won=A;this.end=0;if(this.view!=='play')return;Sfx.updateFuseSound(0);const S=this.os.snd,me=A.some(p=>!p.isBot),b=this.book;S.stop(.3);if(kind!=='none')[0,4,7,12].forEach((n,i)=>S.tone(523*Math.pow(2,n/12),'square',i===3?.6:.16,.08,0,i*.13,{wet:.3}));else S.tone(220,'sawtooth',.8,.1,110);if(me)S.noise(2.2,.16,'bandpass',1100,700,.5,.1,{a:.4});
  for(const p of kind==='team'||kind==='boss'?A.slice(0,1):A){const k=kind==='team'?'t'+p.team:kind==='boss'?'boss':p.id;this.wins[k]=(this.wins[k]||0)+1}
  b.rounds=(b.rounds|0)+1;if(me){b.wins=(b.wins|0)+1;b.run=(b.run|0)+1;b.best=Math.max(b.best|0,b.run);this.os.trophy('lms','first');if(kind==='boss')this.os.trophy('lms','boss');if(s.mode.id==='hardcore')this.os.trophy('lms','expert');if(kind==='team')this.os.trophy('lms','team');if(b.run>=5)this.os.trophy('lms','five')}else b.run=0;Book.save();
  for(let i=0;i<(me?130:50);i++)this.conf.push({x:rnd(TW),y:rnd(-20,-300),v:rnd(260,120),w:rnd(9,-9),c:pick(PAL),r:rnd(6),s:rnd(11,5)})}
 table(){const o=this.os,s=this.s,M=s.mode,need=this.opt.need,K=M.isTeam?[['t1','Blue team'],['t2','Red team']]:s.players.map(p=>[p.id,p.name,p]),W=k=>this.wins[k]||0;let title,champ=null;
  if(M.id==='boss'){const win=s.winner==='boss';title=win?'The machine is beaten':'The machine wins';champ=win;K.length=0}else{K.sort((a,b)=>W(b[0])-W(a[0]));champ=W(K[0][0])>=need?K[0]:null;title=champ?`${champ[1]===`YOU`?'You win':champ[1]+(M.isTeam?' wins':' wins')} the match`:s.winner==='none'?'Nobody left: no point':s.winner==='team'?`${this.won[0].team===1?'Blue':'Red'} takes round ${this.round}`:`${this.won[0].name==='YOU'?'You take':this.won[0].name+' takes'} round ${this.round}`}
  if(champ&&champ[2]&&!champ[2].isBot&&need>=3)o.trophy('lms','match');const fin=champ||M.id==='boss';
  const pg=o.page(`<h2>${esc(title)}</h2>${M.id==='boss'?`<p class="lead72">${champ?'Scrap metal. Well played.':'It is still standing in the middle of the arena, looking pleased.'}</p>`:`<ol class="tab72">${K.map(([k,n,p])=>`<li class="${p&&!p.isBot?'me':''}">${p?'<canvas width="96" height="96" data-p="'+k+'"></canvas>':''}<b>${esc(n)}</b><span>${'★'.repeat(W(k))}<u>${'★'.repeat(Math.max(0,need-W(k)))}</u></span>${p?`<em>${p.ko} out</em>`:''}</li>`).join('')}</ol>`}<div class="bar72"><button data-k="menu">Main menu</button><button data-k="set">Change the match</button><button class="big72" data-k="go">${fin?'Play again':'Next round'}</button></div>`,{cls:'lms res72',first:'[data-k=go]',on:{go:()=>{this.done=false;if(fin){this.wins={};this.round=0}this.next()},set:()=>{this.done=false;this.demo();o.in.all();this.setup()},menu:()=>{this.done=false;this.demo();o.in.all();this.title()}},back:()=>{this.done=false;this.demo();o.in.all();this.title()}});
  for(const cv of pg.el.querySelectorAll('canvas[data-p]')){const p=s.players.find(q=>q.id===cv.dataset.p),x=cv.getContext('2d');x.translate(48,78);x.scale(1.75,1.75);Renderer.drawPlayer(x,{...p,alive:true,x:0,y:0,z:0,iFrames:0,isDiving:0,mount:null,moving:false,dir:'down',name:'',isBot:true,skullTimer:0,hasDirty:false,hasMega:false,isGhost:false,hasShield:false},0)}o.touch(null)}
 paint(dt){const o=this.os,c=o.g2,k=o.k,s=this.s;this.ar.draw(c,this);if(this.view!=='play'){c.fillStyle='rgba(6,8,16,.55)';c.fillRect(0,0,o.W,o.H);return}
  c.setTransform(k,0,0,k,0,0);if((this.hudT-=dt)<=0||!this.hud9){this.hudT=.12;this.hud()}c.drawImage(this.hud9,0,0,TW,62);
  if(s.winner&&this.won){const p=this.won[0];if(p&&s.winner!=='boss'){const[x,y]=this.ar.at(p),r=lerp(900,120,smooth(0,.7,this.end))*1;c.fillStyle='rgba(4,5,10,.72)';c.beginPath();c.rect(0,0,TW,TH);c.arc(x/k,y/k-10,r,0,TAU,true);c.fill()}else{c.fillStyle=`rgba(4,5,10,${.6*smooth(0,.6,this.end)})`;c.fillRect(0,0,TW,TH)}
   const t=s.winner==='none'?'NOBODY LEFT':s.winner==='boss'?'BOSS DEFEATED':s.winner==='team'?(p.team===1?'BLUE TEAM':'RED TEAM')+' WINS':p.name==='YOU'?'LAST MAN STANDING':p.name.toUpperCase()+' WINS';this.big(c,t,s.winner==='none'?'#cfd6e4':'#ffd34d',TW/2,p&&this.ar.at(p)[1]/k<TH/2?TH*.74:TH*.3,82*Math.min(1,.5+this.end*2))}
  for(const f of this.conf){f.y+=f.v*dt;f.r+=f.w*dt;c.save();c.translate(f.x+Math.sin(f.y*.02+f.s)*18,f.y);c.rotate(f.r);c.scale(1,Math.cos(f.r*1.7));c.fillStyle=f.c;c.fillRect(-f.s/2,-f.s/3,f.s,f.s*.66);c.restore()}
  if(this.count>0){const n=Math.ceil(this.count-.4),q=1-((this.count-.4)%1+1)%1;c.fillStyle='rgba(4,5,10,.35)';c.fillRect(0,0,TW,TH);if(this.round>0)this.big(c,'ROUND '+this.round,'#fff',TW/2,TH*.3,44);this.big(c,n>0?String(n):'GO!',n>0?'#fff':'#8dff5a',TW/2,TH*.52,150*(1.25-.35*smooth(0,.35,q)))}
  if(this.ban){const b=this.ban;b.a+=dt;if(b.a>b.d)this.ban=null;else this.big(c,b.t,b.c,TW/2,TH*.24,76*(1+.06*Math.sin(b.a*14)))}c.setTransform(1,0,0,1,0,0)}
 big(c,t,col,x,y,s){c.font=`italic 800 ${s}px RG,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=s*.16;c.strokeStyle='#07080dee';c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y);c.textBaseline='alphabetic'}
 // the players along the top, the clock between them
 hud(){const s=this.s,k=this.os.k,cv=this.hud9||=mk(TW*k,62*k),c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.setTransform(k,0,0,k,0,0);const P=s.players,w=126,h=48,need=this.opt.need;
  P.forEach((p,i)=>{const L=i<4,x=L?14+i*(w+8):TW-14-(P.length-i)*(w+8)+8,col=p.isBot?shade(p.body,1):PC[p.humanIdx]||p.body;c.globalAlpha=p.alive?1:.5;c.fillStyle='#0b0d14e6';RR(c,x,7,w,h,8);c.fill();c.fillStyle=s.mode.isTeam?(p.team===1?'#3b82f6':'#ef4444'):col;c.fillRect(x,7,4,h);if(!p.isBot){c.strokeStyle=col;c.lineWidth=2;RR(c,x+1,8,w-2,h-2,7);c.stroke()}
   c.save();c.beginPath();c.rect(x+5,8,40,h-2);c.clip();c.translate(x+25,52);c.scale(1.04,1.04);Renderer.drawPlayer(c,{...p,alive:true,x:0,y:0,z:0,iFrames:0,isDiving:0,mount:null,moving:false,dir:'down',name:'',isBot:true,skullTimer:0,hasDirty:false,hasMega:false,isGhost:false,hasShield:false},0);c.restore();c.globalAlpha=p.alive?1:.5;
   c.textAlign='left';c.fillStyle='#fff';c.font='italic 800 13px RG,sans-serif';c.fillText(p.name.slice(0,11),x+48,21);if(!p.alive){c.fillStyle='#ff6b62';c.font='italic 800 15px RG,sans-serif';c.fillText('OUT',x+48,41)}else{c.font='600 11px GCSans,sans-serif';c.fillStyle='#dfe5f2';c.fillText(`💣${p.maxBombs} 🔥${p.range}`,x+47,36);let e='';if(p.lives>1)e+='❤'+p.lives+' ';if(p.mount)e+=MN[p.mount];if(p.hasShield)e+='🛡';if(p.hasKick&&p.mount!==17)e+='🥾';if(p.hasPunch&&p.mount!==17)e+='🥊';if(p.hasGlove)e+='🧤';if(p.isGhost)e+='👻';c.font='11px GCSans,sans-serif';c.fillText(e,x+47,50)}
   const n=this.wins[s.mode.isTeam?'t'+p.team:p.id]||0;if(need>1)for(let j=0;j<need;j++){c.fillStyle=j<n?'#ffd34d':'#ffffff2e';c.beginPath();c.arc(x+w-8-j*9,16,3.2,0,TAU);c.fill()}c.globalAlpha=1});
  const hot=s.timer>=0&&s.timer<=60;c.fillStyle=hot?'#c4231cf0':'#0b0d14f0';RR(c,TW/2-62,5,124,52,10);c.fill();c.textAlign='center';c.fillStyle='#fff';c.font='italic 800 34px RG,sans-serif';c.fillText(s.timer<0?'∞':`${Math.floor(s.timer/60)}:${String(s.timer%60).padStart(2,'0')}`,TW/2,43);if(s.boss){c.fillStyle='#0b0d14e6';RR(c,TW/2+72,14,300,30,8);c.fill();c.fillStyle='#ff4a43';RR(c,TW/2+76,18,292*Math.max(0,s.boss.hp/s.boss.maxHp),22,5);c.fill();c.fillStyle='#fff';c.font='italic 800 14px RG,sans-serif';c.fillText('THE MACHINE',TW/2+222,34)}}
 bye(){this.fuse?.stop();this.fuse=null;if(G===this)G=null}
}
return Lms72})();
const RACE72=(()=>{
// REDLINE COUNTY: arcade racing. Four roads, six cars, sideways is faster.
const W2=6.6,WALL=W2+6.2,AD=['TECHZONE','SLEAZYJET','MORBO KEBABS','PUI HOLIDAYS','COUNTY RADIO','WOODLEY TYRES','NAN PAT\'S PIES','REDLINE'];
const ROAD=[
 {id:'thames',n:'Thames Loop',s:'Berkshire, a summer afternoon',tt:87,laps:3,P:[[0,0,0],[180,0,0],[330,30,2],[420,130,6],[400,250,10],[285,290,8],[200,235,4],[100,240,3],[40,330,6],[-90,360,8],[-200,290,5],[-230,150,2],[-160,40,0]],
  env:{sun:[.55,.62,.42],sunC:'#fff1d2',sunK:3.1,hz:'#c4dcee',zn:'#3f86d6',gr:'#5d6b3c',fog:.0011,cloud:.52,ex:.82},hill:14,low:-7,g:['#5d8a37','#738f41','#958a4c'],water:-2.2,kind:'green'},
 {id:'docks',n:'Docklands',s:'The city, after rain',tt:100,laps:3,P:[[0,0,0],[260,0,0],[330,60,0],[330,200,1],[260,262,4],[150,250,6],[108,330,5],[150,420,2],[90,500,0],[-60,500,0],[-130,430,0],[-118,300,1],[-200,220,1],[-210,80,0],[-130,2,0]],
  env:{sun:[-.4,.5,-.5],sunC:'#8fa8ff',sunK:.42,hz:'#31305f',zn:'#070b22',gr:'#33335a',fog:.0021,cloud:.35,night:1,ex:1.95,glow:2.3,wet:.95},hill:0,low:0,g:['#2c2f3b','#31343f','#2a2c36'],water:-1.6,kind:'city'},
 {id:'cheddar',n:'Cheddar Pass',s:'Up the gorge at sunset',tt:118,laps:3,P:[[0,0,0],[200,-20,4],[340,60,14],[300,180,24],[400,280,34],[360,420,40],[200,440,34],[120,340,26],[0,330,22],[-60,440,28],[-220,440,34],[-300,300,24],[-200,200,14],[-260,70,6],[-140,-10,0]],
  env:{sun:[-.72,.2,.35],sunC:'#ffb067',sunK:3.7,hz:'#f0b48c',zn:'#4a5a9a',gr:'#6a5340',fog:.0015,cloud:.6,ex:.88},hill:46,low:0,g:['#8c8b45','#a88a55','#9d9384'],kind:'rock'},
 {id:'frost',n:'Frost Moor',s:'The north, two below',tt:119,laps:3,P:[[0,0,0],[240,20,3],[420,-40,8],[560,60,12],[520,220,6],[360,260,2],[300,380,6],[140,400,10],[60,280,8],[-80,260,4],[-200,360,8],[-340,280,12],[-320,110,6],[-180,20,1]],
  env:{sun:[.5,.36,-.6],sunC:'#fff3e4',sunK:2.3,hz:'#dfe8f0',zn:'#7fa3c9',gr:'#8b97a5',fog:.0021,cloud:.7,ex:.8},hill:26,low:-3,g:['#e9eff5','#dbe5ee','#c9d3dc'],water:-1.4,kind:'snow'}];
const CAR=[
 {n:'Nippy RS',s:'Hot hatch',top:.93,acc:1.12,grip:1.12,L:3.95,W:1.78,H:1.42,k:'hatch'},{n:'Kestrel GT',s:'Supercar',top:1.05,acc:1.06,grip:1,L:4.5,W:1.98,H:1.14,k:'super'},{n:'Bulldog V8',s:'Muscle car',top:1.06,acc:1.02,grip:.9,L:4.85,W:1.92,H:1.34,k:'muscle'},
 {n:'Regent',s:'Fast saloon',top:1.01,acc:.98,grip:1.03,L:4.85,W:1.88,H:1.42,k:'saloon'},{n:'Lancet',s:'Track special',top:1.02,acc:1.1,grip:1.1,L:4.3,W:1.92,H:1.08,k:'track'},{n:'Lord Rover',s:'Off-roader',top:.95,acc:1,grip:1,mud:1,L:4.7,W:1.98,H:1.78,k:'suv'}];
const PAINT=['#d3202a','#1f5fd6','#f2b51b','#1d9a57','#e8ebef','#17191f','#f06a1a','#7a3fd0'],WHO=['Dazza','Kez Turner','Shaz','Big Tone','Moany Mick','Ollie','Nan Pat'],PTS=[10,8,6,5,4,3,2,1];
const noise=(()=>{const q=seeded(77),T=Float32Array.from({length:65536},()=>q()*2-1),v=(x,z)=>T[(x&255)+((z&255)<<8)];return(x,z)=>{const a=Math.floor(x),b=Math.floor(z),u=smooth(0,1,x-a),w=smooth(0,1,z-b);return lerp(lerp(v(a,b),v(a+1,b),u),lerp(v(a,b+1),v(a+1,b+1),u),w)}})();
const hills=(x,z)=>noise(x*.006,z*.006)*.6+noise(x*.017+9,z*.017)*.28+noise(x*.05,z*.05+5)*.12;
// ---- the cars: a skin over cross sections, then glass, lights, arches and wheels ----
const WR=k=>({suv:1.2,super:.92,track:.9,muscle:1.06})[k]||1.03;
function carMesh(d){const b=new Mb,L=d.L/2,W=d.W/2,k=d.k,cl='#ffffff',dk='#121318';const Q={hatch:[.16,.62,.86,-.62,.36,-.98,1.06],super:[.12,.5,.72,-.62,.62,-1.05,1.05],muscle:[.16,.6,.82,-.55,.22,-.98,1.24],saloon:[.17,.6,.84,-.62,.42,-.96,1.24],track:[.1,.46,.68,-.5,.55,-1.02,1],suv:[.34,.84,1.08,-.74,.5,-1.02,1.16]}[k],[sill,mid,belt]=Q;
 // stations from the nose to the tail: x, half width, height of the bonnet line, crown
 const S={hatch:[[1,.62,.5],[.985,.8,.6],[.9,.93,.68],[.66,1,.8],[.42,1,.88],[0,1,.9],[-.5,1,.92],[-.86,.98,.94],[-.97,.92,.9],[-1,.84,.74]],super:[[1,.6,.36],[.98,.8,.44],[.88,.94,.54],[.62,1,.745],[.36,.97,.73],[0,.95,.7],[-.4,1,.82],[-.8,1,.86],[-.96,.95,.82],[-1,.86,.66]],muscle:[[1,.8,.56],[.985,.9,.7],[.9,.96,.78],[.6,1,.84],[.24,.99,.88],[-.1,.98,.88],[-.5,1,.92],[-.84,1,.94],[-.975,.95,.9],[-1,.88,.7]],saloon:[[1,.7,.52],[.985,.85,.64],[.9,.94,.74],[.62,1,.83],[.34,1,.88],[0,1,.9],[-.5,1,.92],[-.86,.98,.94],[-.975,.93,.9],[-1,.85,.72]],track:[[1,.5,.3],[.97,.78,.36],[.86,.95,.46],[.62,1,.7],[.36,.9,.65],[0,.9,.64],[-.42,.98,.74],[-.8,1,.78],[-.96,.96,.74],[-1,.9,.6]],suv:[[1,.84,.74],[.99,.92,.92],[.93,.97,1.04],[.66,1,1.1],[.42,1,1.12],[0,1,1.12],[-.5,1,1.12],[-.9,1,1.12],[-.985,.97,1.08],[-1,.93,.8]]}[k];
 const ring=(x,w,h)=>{const w1=W*w,lo=sill+(Math.abs(x)>.93?.06:0),m=Math.min(mid,h-.1);return[[lo,-w1*.9],[lo+.08,-w1*.985],[m,-w1],[h-.05,-w1*.955],[h,-w1*.86],[h+.035,0],[h,w1*.86],[h-.05,w1*.955],[m,w1],[lo+.08,w1*.985],[lo,w1*.9]]};
 const R=S.map(([x,w,h])=>[x*L,ring(x,w,h)]);b.loft(R,(i,j)=>j===0||j===9?dk:cl,MA.paint,1,1,{cap:'#1a1b21'});for(const q of b.c)if(q[0]===18)q[3]=MA.matte,q[4]=0;
 b.quad([L*.95,sill,-W*.8],[-L*.95,sill,-W*.8],[-L*.95,sill,W*.8],[L*.95,sill,W*.8],dk);
 // the cabin: glass all round, painted roof
 const[,,,wa,wb,ra,rb]=Q,H=d.H,G={hatch:[[.5,-.02],[.16,1],[-.62,.97],[-.93,.05]],super:[[.46,-.02],[.02,1],[-.3,.98],[-.82,.12]],muscle:[[.24,-.02],[-.08,1],[-.46,.96],[-.8,.02]],saloon:[[.42,-.02],[.06,1],[-.48,.98],[-.82,.02]],track:[[.4,-.02],[.04,1],[-.24,.96],[-.6,.1]],suv:[[.46,-.02],[.24,1],[-.84,1],[-.96,.05]]}[k];
 const at=x=>{for(let i=0;i<S.length-1;i++)if(x<=S[i][0]&&x>=S[i+1][0]){const t=(S[i][0]-x)/(S[i][0]-S[i+1][0]);return[lerp(S[i][1],S[i+1][1],t),lerp(S[i][2],S[i+1][2],t)]}return[S[0][1],S[0][2]]};const C=G.map(([x,t])=>{const[w,h]=at(x),y=lerp(h+.02,H,Math.max(0,t)),n=lerp(.9,k==='suv'?.8:.7,Math.max(0,t))*W*w;return[x*L,y,n,h]});
 const cr=C.map(([x,y,n,h],i)=>{const lo=Math.min(h,y)-.03,w0=W*at(x/L)[0]*.88;return[x,[[lo,-w0],[lerp(lo,y,.9),-lerp(w0,n,.9)],[y,-n*.93],[y+.03,0],[y,n*.93],[lerp(lo,y,.9),lerp(w0,n,.9)],[lo,w0]]]});
 b.loft(cr,(i,j)=>{const side=j===0||j===5,roof=j===2||j===3||j===1||j===4;if(i===1&&roof)return cl;if(side&&i===1)return['#0d1218',MA.glass,0];if(side)return k==='suv'||k==='hatch'?['#0d1218',MA.glass,0]:cl;return roof&&(j===1||j===4)?cl:['#0d1218',MA.glass,0]},MA.paint,1,1);
 for(const z of[-1,1]){const m=C[1],p=(C[1][0]+C[2][0])/2,wz=(m[2]*.96+W*.88)/2;b.push(p,(m[1]+m[3])/2,z*wz*1.0,0,0,z*.35);b.box(0,0,0,.07,(m[1]-m[3])*.96,.03,dk);b.pop()}
 // face and tail
 const nose=R[1][0],ny=S[2][2];for(const z of[-1,1]){{const lx=S[1][0]*L,ly=S[1][2],lz=z*W*S[1][1]*.72;if(k==='suv'||k==='muscle')for(const o of k==='muscle'?[-.13,.13]:[0]){b.push(lx-.03,ly-(k==='suv'?.13:.1),lz+o,0,-Math.PI/2);b.cyl(0,0,0,k==='suv'?.115:.075,k==='suv'?.115:.075,.09,14,'#fff6dd',MA.glow,0,{flat:1});b.cyl(0,-.01,0,k==='suv'?.145:.1,k==='suv'?.145:.1,.075,14,'#d6dbe1',MA.metal,0,{flat:1});b.pop()}else{b.box(lx-.1,ly-.045,lz,.27,k==='hatch'||k==='saloon'?.1:.055,W*.36,'#fff6dd',MA.glow,0);b.box(lx-.13,ly-.06,lz,.27,k==='hatch'||k==='saloon'?.14:.1,W*.41,'#14161c')}}b.box(-L*.985,belt-.12,z*W*.6,.09,k==='super'?.06:.12,W*.42,'#d21420',MA.glow);b.box(-L*.985,belt-.2,z*W*.6,.085,.03,W*.4,'#2a0509');
  b.push(-L-.02,sill+.12,z*W*.45,0,Math.PI/2);b.cyl(0,-.08,0,.055,.055,.14,10,'#9aa0a8',MA.metal);b.pop();
  // mirrors
  b.box(C[0][0]-.18,C[0][3]+.13,z*(W*.98),.12,.1,.17,cl,MA.paint,1);b.box(C[0][0]-.245,C[0][3]+.13,z*(W*.98),.01,.075,.14,'#aab4c0',MA.metal);
  // the arches
  for(const x of[.62,-.6]){const wr=WR(k)*.345,r=wr+.045,[aw,ah]=at(x),zo=z*(W*aw+.006),top=ah-.055,n=22,P=i=>{const a=i/n*TAU;return[x*L+Math.cos(a)*r,Math.min(top,wr+Math.sin(a)*r),zo]};for(let i=0;i<n;i++)z>0?b.tri([x*L,wr*.8,zo],P(i),P(i+1),'#07080a'):b.tri([x*L,wr*.8,zo],P(i+1),P(i),'#07080a')}}
 b.box(nose+.0,lerp(sill,ny,.42),0,.12,(ny-sill)*.34,W*1.05,'#0a0b0e');b.box(nose+.02,sill+.06,0,.14,.05,W*1.6,'#0e0f13');if(k==='muscle'){b.box(L*.45,.9,0,.9,.07,.55,cl,MA.paint,1,{top:.8});}
 b.box(-L*.99,sill+.1,0,.1,.12,W*1.5,'#0e0f13');b.box(-L*1.0,belt-.3,0,.05,.11,.46,'#d8b52c');
 if(k==='super'||k==='track'){const y=k==='track'?1.02:1.0;b.box(-L*.9,y,0,.34,.035,W*1.9,k==='track'?'#15161b':cl,k==='track'?0:MA.paint,k==='track'?0:1);for(const z of[-.6,.6])b.box(-L*.88,y-.1,z*W,.14,.2,.04,dk)}else if(k==='hatch')b.box(-L*.9,H+.0,0,.3,.05,W*1.4,cl,MA.paint,1);if(k==='suv'){for(const z of[-1,1])b.box(-L*.2,H+.07,z*W*.66,L*1.1,.03,.04,'#8d949d',MA.metal);b.push(-L-.1,.98,0,0,Math.PI/2);b.cyl(0,-.0,0,.36,.36,.16,18,'#17181c');b.pop()}
 // stripes make them look quick
 if(k==='muscle'||k==='track')for(const z of[-.2,.2])for(let i=2;i<R.length-2;i++){const A=R[i],B2=R[i+1],y=q=>S[q][2]+.045;if(A[0]<C[0][0]&&A[0]>C[3][0])continue;b.quad([A[0],y(i),z-.1],[A[0],y(i),z+.1],[B2[0],y(i+1),z+.1],[B2[0],y(i+1),z-.1],'#f4f4f4',MA.paint)}
 return b}
function wheelMesh(){const b=new Mb;b.push(0,0,0,0,0,Math.PI/2);b.cyl(0,-.13,0,.34,.34,.26,20,'#141519',0,0,{cap:0});b.pop();for(const z of[-1,1]){b.push(0,0,z*.13,0,0,z*Math.PI/2);b.cyl(0,-.02,0,.34,.25,.02,20,'#141519',0,0,{cap:0});b.cyl(0,-.05,0,.25,.24,.05,20,'#c6ccd3',MA.metal,0,{lid:'#22252b'});for(let i=0;i<5;i++){b.push(0,.012,0,i*TAU/5);b.box(.12,0,0,.2,.03,.055,'#d6dbe1',MA.metal);b.pop()}b.cyl(0,.0,0,.05,.04,.04,8,'#8f969e',MA.metal);b.pop()}return b}
class Track{
 constructor(G,def){this.G=G;this.d=def;const P=def.P,n=P.length,raw=[];const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);for(let i=0;i<n;i++)for(let k=0;k<40;k++){const q=[0,1,2].map(j=>cr(P[(i+n-1)%n][j],P[i][j],P[(i+1)%n][j],P[(i+2)%n][j],k/40));raw.push(q)}
  // equal steps of about four metres
  const D=[0];for(let i=0;i<raw.length;i++){const a=raw[i],b=raw[(i+1)%raw.length];D.push(D[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}this.len=D.at(-1);const N=this.N=Math.round(this.len/4);this.st=this.len/N;const S=this.S=[];let j=0;for(let i=0;i<N;i++){const s=i*this.st;while(D[j+1]<s)j++;const t=(s-D[j])/(D[j+1]-D[j]),a=raw[j],b=raw[(j+1)%raw.length];S.push({x:lerp(a[0],b[0],t),z:lerp(a[1],b[1],t),y:lerp(a[2],b[2],t)})}
  for(let i=0;i<N;i++){const a=S[(i+N-1)%N],b=S[(i+1)%N];S[i].h=Math.atan2(b.z-a.z,b.x-a.x)}const k0=S.map((s,i)=>{let d=S[(i+2)%N].h-S[(i+N-2)%N].h;d=Math.atan2(Math.sin(d),Math.cos(d));return d/(4*this.st)});for(let i=0;i<N;i++){let k=0;for(let q=-3;q<=3;q++)k+=k0[(i+q+N)%N]/7;S[i].k=k;S[i].c=Math.cos(S[i].h);S[i].s=Math.sin(S[i].h)}
  // the quick way round: inside at the corner, wide before and after it
  let L=S.map(s=>clamp(s.k*170,-1,1)*(W2-2));for(let r=0;r<26;r++)L=L.map((v,i)=>(L[(i+N-1)%N]+v*2+L[(i+1)%N])/4);for(let i=0;i<N;i++){let w=0;for(const q of[14,18,22])w+=S[(i+q)%N].k+S[(i+N-q)%N].k;S[i].l=clamp(L[i]-clamp(w*30,-1.6,1.6),-W2+1.6,W2-1.6);S[i].v=Math.min(80,Math.sqrt(40/Math.max(.0008,Math.abs(S[i].k))))}
  this.build()}
 near(x,z,i=-1){const S=this.S,N=this.N;let b=0,bd=1e18;if(i<0){for(let j=0;j<N;j+=3){const d=(S[j].x-x)**2+(S[j].z-z)**2;if(d<bd){bd=d;b=j}}i=b;bd=1e18}for(let q=-7;q<=7;q++){const j=(i+q+N)%N,d=(S[j].x-x)**2+(S[j].z-z)**2;if(d<bd){bd=d;b=j}}return b}
 // how far along, how far off the middle, how high
 rel(x,z,i,o={}){const s=this.S[i],dx=x-s.x,dz=z-s.z,a=dx*s.c+dz*s.s;o.i=i;o.d=-dx*s.s+dz*s.c;o.s=((i+a/this.st)*this.st+this.len)%this.len;const n=this.S[(i+(a>=0?1:this.N-1))%this.N];const t=Math.abs(a)/this.st;o.y=lerp(s.y,n.y,clamp(t,0,1));o.h=s.h;o.k=s.k;return o}
 build(){const G=this.G,d=this.d,S=this.S,N=this.N,q=seeded(d.id.length*31+7),kind=d.kind,R=new Mb,road=kind==='snow'?'#77808a':kind==='city'?'#3a3d47':'#57595c';
  const pt=(i,o,u=0)=>{const s=S[(i+N)%N];return[s.x-s.s*o,s.y+u,s.z+s.c*o]};
  const band=(i,a,b,u,c,m,v=u)=>R.quad(pt(i,a,u),pt(i,b,v),pt(i+1,b,v),pt(i+1,a,u),c,m,0,1);
  for(let i=0;i<N;i++){band(i,-W2,W2,.02,road,MA.road);const sh=mix3(d.g[0],'#7a7058',kind==='snow'?.1:kind==='city'?.0:.25);band(i,-W2-7.4,-W2,-.34,sh,kind==='green'||kind==='rock'?MA.grass:MA.earth,.0);band(i,W2,W2+7.4,.0,sh,kind==='green'||kind==='rock'?MA.grass:MA.earth,-.34);
   for(const z of[-1,1])band(i,z>0?W2-.34:-W2+.2,z>0?W2-.2:-W2+.34,.035,'#eef0f2',MA.matte);if(i%4<2)band(i,-.09,.09,.035,'#eef0f2',MA.matte);
   const k=S[i].k;if(Math.abs(k)>.006)for(const z of[-1,1]){const c=i%2?'#e9ebee':'#cf2630';R.quad(pt(i,z>0?W2:-W2-.75,z>0?.03:.09),pt(i,z>0?W2+.75:-W2,z>0?.09:.03),pt(i+1,z>0?W2+.75:-W2,z>0?.09:.03),pt(i+1,z>0?W2:-W2-.75,z>0?.03:.09),c,MA.matte)}
   // rails: steel in the country, concrete in the city
   for(const z of[-1,1]){const o=z*WALL;if(kind==='city'){const c=(i>>1)%2?'#c9ccd3':'#8f939c';R.quad(pt(i,o,-.4),pt(i,o,.85),pt(i+1,o,.85),pt(i+1,o,-.4),c,MA.matte);R.quad(pt(i+1,o,-.4),pt(i+1,o,.85),pt(i,o,.85),pt(i,o,-.4),c,MA.matte);const o2=z*(WALL+.32);R.quad(pt(i,Math.min(o,o2),.85),pt(i,Math.max(o,o2),.85),pt(i+1,Math.max(o,o2),.85),pt(i+1,Math.min(o,o2),.85),'#dadde2',MA.matte)}
    else if(Math.abs(k)>.0045||kind==='rock'){for(const f of[0,1]){const A=pt(i,o,.35),B1=pt(i,o,.68),C=pt(i+1,o,.68),D=pt(i+1,o,.35);f?R.quad(A,B1,C,D,'#b8bfc7',MA.metal):R.quad(D,C,B1,A,'#b8bfc7',MA.metal)}if(i%2===0){const p=pt(i,o+z*.08,.1);R.box(p[0],p[1],p[2],.1,1,.1,'#7d848c',MA.matte)}}}}
  // chequered line and the gantry
  for(let a=0;a<14;a++)for(let b=0;b<3;b++){const w=2*W2/14,s=S[0],c=(a+b)%2?'#111318':'#f2f3f5',P=(u,o)=>[s.x+s.c*u-s.s*o,s.y+.045,s.z+s.s*u+s.c*o];R.quad(P(b*.7,-W2+a*w),P(b*.7,-W2+a*w+w),P(b*.7+.7,-W2+a*w+w),P(b*.7+.7,-W2+a*w),c)}
  {const s=S[2];R.push(s.x,s.y,s.z,s.h);for(const z of[-1,1]){R.box(0,3.4,z*(W2+1.6),.5,6.8,.5,'#23262e',MA.paint);R.box(0,.3,z*(W2+1.6),1.4,.6,1.4,'#ff4b5c')}R.box(0,6.6,0,.6,1.7,2*W2+3.7,'#15171d',MA.paint);const y0=5.85,y1=7.35,z1=W2+1.6;R.pic([-.32,y0,-z1],[-.32,y0,z1],[-.32,y1,z1],[-.32,y1,-z1],[0,0,1,.24],11);R.pic([.32,y0,z1],[.32,y0,-z1],[.32,y1,-z1],[.32,y1,z1],[0,0,1,.24],11);R.pop()}
  this.meshR=G.mesh(R,1,{still:1,sh:true,cr:.3});
  // the land
  const T=new Mb;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const s of S){x0=Math.min(x0,s.x);x1=Math.max(x1,s.x);z0=Math.min(z0,s.z);z1=Math.max(z1,s.z)}const M=kind==='city'?170:330,C=kind==='city'?24:12;x0-=M;x1+=M;z0-=M;z1+=M;const nx=Math.ceil((x1-x0)/C),nz=Math.ceil((z1-z0)/C),H=new Float32Array((nx+1)*(nz+1)),DD=new Float32Array((nx+1)*(nz+1));
  const land=this.land=(x,z)=>{const e=this.edge(x,z),f=smooth(W2+7,W2+(kind==='rock'?48:75),e.d),far=hills(x,z);let h=far*d.hill*(far>0?1.25:1)+(d.low||0)*smooth(-.05,-.5,far)*1.2;if(kind==='rock')h+=e.y+Math.pow(smooth(0,1,(e.d-20)/120),1.1)*58*(.55+.45*noise(x*.02,z*.02));else h+=lerp(e.y*.6,0,smooth(60,220,e.d));return[lerp(e.y-.36,h,f),e.d]};
  for(let i=0;i<=nx;i++)for(let k=0;k<=nz;k++){const[h,e]=land(x0+i*C,z0+k*C);H[i*(nz+1)+k]=h;DD[i*(nz+1)+k]=e}
  this.grid={x0,z0,C,nx,nz,H};const V=(i,k)=>[x0+i*C,H[i*(nz+1)+k],z0+k*C];for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const a=V(i,k),b=V(i,k+1),c=V(i+1,k+1),e=V(i+1,k);for(const t of[[a,b,c],[a,c,e]]){const sl=nrm(crs([t[1][0]-t[0][0],t[1][1]-t[0][1],t[1][2]-t[0][2]],[t[2][0]-t[0][0],t[2][1]-t[0][1],t[2][2]-t[0][2]]))[1],r=noise(t[0][0]*.03,t[0][2]*.03)*.5+.5;let col=mix3(d.g[0],d.g[1],r),m=kind==='green'||kind==='rock'?MA.grass:MA.earth;if(kind==='rock'&&sl<.82){col=mix3('#a08c74','#c4a98a',r);m=MA.earth}else if(kind==='snow'&&sl<.86){col=mix3('#8a949f','#aab4be',r)}else if(kind==='green'&&t[0][1]<(d.water??-99)+1){col='#8d7f56';m=MA.earth}T.tri(t[0],t[1],t[2],col,m,0,1)}}
  G.mesh(T,1,{still:1,sh:kind==='rock'||kind==='green',cr:.2});if(d.water!=null&&kind!=='city'){const w=new Mb;w.quad([x0,d.water,z0],[x0,d.water,z1],[x1,d.water,z1],[x1,d.water,z0],kind==='snow'?'#9fc3d6':'#2c5f73',kind==='snow'?MA.glass:MA.water);G.mesh(w,1,{still:1,sh:false})}
  this.dress(q)}
 edge(x,z){const S=this.S;let b=0,bd=1e18;for(let j=0;j<this.N;j+=2){const d=(S[j].x-x)**2+(S[j].z-z)**2;if(d<bd){bd=d;b=j}}return{d:Math.sqrt(bd),y:S[b].y,i:b}}
 ground(x,z){const g=this.grid,u=clamp((x-g.x0)/g.C,0,g.nx-.001),v=clamp((z-g.z0)/g.C,0,g.nz-.001),i=u|0,k=v|0,a=u-i,b=v-k,H=(p,q)=>g.H[p*(g.nz+1)+q];return b>a?H(i,k)+(H(i,k+1)-H(i,k))*b+(H(i+1,k+1)-H(i,k+1))*a:H(i,k)+(H(i+1,k)-H(i,k))*a+(H(i+1,k+1)-H(i+1,k))*b}
 // everything beside the road
 dress(q){const G=this.G,d=this.d,S=this.S,N=this.N,kind=d.kind,mesh=(b,m,o)=>G.mesh(b,m,{one:false,still:1,...o});const spot=(a,b)=>{const i=q()*N|0,s=S[i],z=(q()<.5?-1:1)*lerp(a,b,q()**1.4),x=s.x-s.s*z,y=s.z+s.c*z;return this.edge(x,y).d<a-1?null:[x,y,s,z]};const put=(m,n,a,b,f)=>{for(let i=0,t=0;i<n&&t<n*6;t++){const p=spot(a,b);if(!p)continue;const y=this.ground(p[0],p[1]);if(d.water!=null&&y<d.water+.6)continue;f(p,y);i++}};
  if(kind!=='city'){const tr=[];for(let v=0;v<3;v++){const b=new Mb;if(kind==='snow'||kind==='rock'&&v<2){b.cyl(0,-.4,0,.24,.14,2.2,6,'#5a4432');const c=kind==='snow'?'#2f5a45':'#3f5a34';for(let i=0;i<4;i++){b.cyl(0,1.2+i*1.5,0,2.1-i*.44,0,2.5,9,mix3(c,'#ffffff',i*.03),0,1,{lid:'#22382b'});if(kind==='snow')b.cyl(0,1.9+i*1.5,0,1.36-i*.3,0,1.9,9,'#f2f7fb')}}else{b.cyl(0,-.4,0,.3,.18,3,7,'#6a5140');const c=['#4f8a34','#5f9a3a','#6f8f3a'][v];b.ball(0,4.6,0,2.3,2,2.2,9,c,MA.cloth,1,{j:.28,flat:1});b.ball(1.3,3.7,.6,1.5,1.3,1.5,8,mix3(c,'#1d3a14',.25),MA.cloth,1,{j:.25,flat:1});b.ball(-1.1,4,-.9,1.6,1.3,1.6,8,mix3(c,'#dfe88a',.14),MA.cloth,1,{j:.25,flat:1})}tr.push(mesh(b,260))}
   put({},kind==='rock'?330:480,W2+10,150,(p,y)=>{const s=.75+q()*.8,v=q()*3|0,c=kind==='rock'?[.9+q()*.4,.75+q()*.3,.6,1]:[.85+q()*.4,.85+q()*.3,.8+q()*.3,1];G.put(tr[v],M4.trs(p[0],y-.1,p[1],q()*6,0,0,s,s*(.85+q()*.35),s),c)});
   const bu=new Mb;bu.ball(0,.5,0,1,.75,1,7,kind==='snow'?'#eef4f9':'#5b8436',MA.cloth,1,{j:.3,flat:1});const bs=mesh(bu,420);put({},400,W2+8,60,(p,y)=>{const s=.6+q()*1.1;G.put(bs,M4.trs(p[0],y-.1,p[1],q()*6,0,0,s),[.8+q()*.4,.8+q()*.3,.8,1])});
   const ro=new Mb;ro.ball(0,.3,0,1.3,1,1.1,7,kind==='rock'?'#ab967c':'#8f9499',MA.earth,0,{j:.4,flat:1});const rm=mesh(ro,160);put({},kind==='green'?40:150,W2+9,120,(p,y)=>{const s=.5+q()**3*(kind==='rock'?7:3);G.put(rm,M4.trs(p[0],y,p[1],q()*6,0,0,s))})}
  // houses with real windows and chimneys
  if(kind==='green'||kind==='snow'){const ho=[];for(let v=0;v<3;v++){const b=new Mb,w=8+v*3,D=7,h=v===2?6:5.2,wall=['#b5654a','#e9e2d2','#c9b28e'][v],roof=kind==='snow'?'#f1f6fa':['#6b4a3e','#5c5f66','#7a4b38'][v];b.box(0,h/2-1,0,w,h+2,D,wall,MA.matte,0);for(const s of[-1,1]){b.quad([-w/2-.4,h,s*(D/2+.5)],s>0?[w/2+.4,h,s*(D/2+.5)]:[-w/2-.4,h+3,0],s>0?[w/2+.4,h+3,0]:[w/2+.4,h+3,0],s>0?[-w/2-.4,h+3,0]:[w/2+.4,h,s*(D/2+.5)],roof,MA.cloth);b.tri([s*w/2,h,-s*D/2],[s*w/2,h+3,0],[s*w/2,h,s*D/2],wall);for(let i=0;i<v+2;i++)for(const y of[1.4,3.9]){const x=-w/2+w*(i+.5)/(v+2);b.box(x,y,s*(D/2+.02),1.25,1.35,.1,'#f4f4f0');b.box(x,y,s*(D/2+.06),1.02,1.12,.1,'#25303c',MA.glass)}}b.box(w*.32,h+2.9,.6,.8,2,.8,'#8d4f3c');b.box(0,1,D/2+.05,1.05,2.1,.14,['#1f4d8f','#b0222a','#1c5a3c'][v]);ho.push(mesh(b,14))}put({},24,W2+20,75,(p,y)=>{const s=p[2];G.put(ho[q()*3|0],M4.trs(p[0],y,p[1],s.h+(p[3]>0?Math.PI:0),0,0,1))})}
  if(kind==='green'){const c=new Mb;c.box(0,.75,0,1.5,.72,.62,'#efe9de');c.box(.2,.8,.02,.6,.5,.66,'#23201d');c.box(.95,1.05,0,.5,.42,.36,'#23201d');for(const x of[-.55,.55])for(const z of[-.2,.2])c.box(x,.2,z,.14,.5,.14,'#d9d2c6');const cm=mesh(c,40);put({},36,W2+18,90,(p,y)=>G.put(cm,M4.trs(p[0],y,p[1],q()*6)))
   const w=new Mb;w.cyl(0,-1,0,2.6,1.9,11,12,'#efe8da');w.cyl(0,10,0,2.2,0,2.4,12,'#3d4149');w.push(2.3,9.6,0);for(let i=0;i<4;i++){w.push(0,0,0,0,0,i*Math.PI/2+.4);w.box(.1,3.4,0,.12,6,.9,'#f6f2ea');w.pop()}w.pop();const wm=mesh(w,2);put({},2,45,85,(p,y)=>G.put(wm,M4.trs(p[0],y,p[1],p[2].h+1)))}
  if(kind==='city'){const tw=[];for(let v=0;v<5;v++){const b=new Mb,w=11+v*2,h=[18,30,46,24,64][v],c=['#3c414e','#2c3344','#454a55','#5a4a45','#232a3a'][v];b.box(0,h/2-1,0,w,h+2,w,c,MA.matte);b.box(0,h+.6,0,w*.5,1.8,w*.5,'#23262f');const nf=Math.floor(h/3.3),nw=Math.floor(w/2.4);for(let f=0;f<nf;f++)for(let i=0;i<nw;i++)for(let s=0;s<4;s++){if(q()<.36)continue;const lit=q()<.42,col=lit?pick(['#ffd993','#ffe9bd','#a9cbff','#ffc07a']):'#151b28',x=(i+.5)/nw*w-w/2,y=2+f*3.3;b.push(0,0,0,s*Math.PI/2);const z=w/2+.03;b.quad([x-.75,y,z],[x+.75,y,z],[x+.75,y+1.9,z],[x-.75,y+1.9,z],col,lit?MA.glow:MA.glass);b.pop()}b.box(0,h+.02,0,w+.3,.3,w+.3,pick(['#ff4bd0','#35d6ff','#ffb03a','#5dff9a']),MA.glow);tw.push(mesh(b,40))}
   const used=[];for(let i=0;i<N;i+=5)for(const z of[-1,1]){const s=S[i],o=z*(W2+20+q()*14),x=s.x-s.s*o,y=s.z+s.c*o;if(this.edge(x,y).d<W2+17||used.some(u=>(u[0]-x)**2+(u[1]-y)**2<380))continue;used.push([x,y]);G.put(tw[[0,0,1,3,3,2][q()*6|0]],M4.trs(x,-.3,y,s.h,0,0,1),[1,1,1,1])}for(let t=0;t<900&&used.length<230;t++){const p=spot(48,150);if(!p||used.some(u=>(u[0]-p[0])**2+(u[1]-p[1])**2<520))continue;used.push(p);G.put(tw[[1,2,2,4,4][q()*5|0]],M4.trs(p[0],-.3,p[1],(q()*4|0)*Math.PI/2,0,0,1,.8+q()*.6,1))}
   const w=new Mb;w.quad([-900,-1.2,-900],[-900,-1.2,900],[900,-1.2,900],[900,-1.2,-900],'#101a30',MA.water);G.mesh(w,1,{still:1,sh:false})}
  // lamps over the road, in the city everywhere
  this.lamps=[];const lp=new Mb;lp.cyl(0,-.5,0,.13,.08,8,8,'#4a4f59',MA.metal);lp.box(1.2,7.5,0,2.5,.09,.09,'#4a4f59',MA.metal);lp.box(2.3,7.42,0,.9,.1,.3,kind==='city'?'#ffe2b0':'#dcdcd6',kind==='city'?MA.glow:0);const lm=mesh(lp,90);if(kind==='city')for(let i=0;i<N;i+=9){const z=(i/9|0)%2?1:-1,s=S[i],o=z*(WALL-1.2);G.put(lm,M4.trs(s.x-s.s*o,s.y,s.z+s.c*o,s.h-z*Math.PI/2));const k=z*(WALL-3.6);this.lamps.push([s.x-s.s*k,s.y+7.3,s.z+s.c*k,s.x-s.s*z*2,s.y+.05,s.z+s.c*z*2])}
  if(kind==='city'){const pl=new Mb;const n=20;for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU;pl.tri([0,0,0],[Math.cos(b),0,Math.sin(b)],[Math.cos(a),0,Math.sin(a)],'#ffcf8a',MA.glow)}const pm=mesh(pl,300,{blend:1});for(const l of this.lamps)for(const[r,a]of[[7.5,.05],[5.2,.07],[3,.09]])G.put(pm,M4.trs(l[3],l[4]+.03,l[5],0,0,0,r,1,r),[1,1,1,a])}
  // boards with adverts, arrows before the corners
  const bd=AD.map((t,i)=>{const b=new Mb,u=(i%2)*.5,v=.25+(i>>1)*.1875;for(const z of[-2.4,2.4])b.box(0,.9,z,.16,2.6,.16,'#3a3d45');b.box(-.09,2.6,0,.1,2.1,6.4,'#2a2d34');b.pic([0,1.6,3.2],[0,1.6,-3.2],[0,3.6,-3.2],[0,3.6,3.2],[u,v,u+.5,v+.1875],kind==='city'?11:10);return mesh(b,8)});for(let i=14,n=0;i<N;i+=23,n++){const z=n%2?1:-1,s=S[i],o=z*(WALL+2.4),x=s.x-s.s*o,y=s.z+s.c*o;if(this.edge(x,y).d<WALL+1)continue;G.put(bd[n%8],M4.trs(x,Math.min(s.y-.1,this.ground(x,y)),y,s.h+Math.PI-z*.5))}
  const ar=[-1,1].map(z=>{const b=new Mb;b.box(-.06,1.05,0,.08,.95,1.9,'#1b1d22');b.box(-.1,.35,0,.1,.9,.1,'#444');b.pic([0,.6,.92],[0,.6,-.92],[0,1.5,-.92],[0,1.5,.92],z>0?[.5,0,1,.0]:[.5,0,1,0]);b.c.length-=2;b.p.length-=6;for(let i=0;i<3;i++){const c=(i-1)*.58,k=-z;b.quad([.0,1.05,c-.2*k],[0,1.44,c+.02*k],[0,1.44,c+.24*k],[0,1.05,c+.02*k],'#ffd22e',MA.glow).quad([0,.66,c+.02*k],[0,1.05,c-.2*k],[0,1.05,c+.02*k],[0,.66,c+.24*k],'#ffd22e',MA.glow).quad([0,1.05,c+.02*k],[0,1.44,c+.24*k],[0,1.44,c+.02*k],[0,1.05,c-.2*k],'#ffd22e',MA.glow).quad([0,.66,c+.24*k],[0,1.05,c+.02*k],[0,1.05,c-.2*k],[0,.66,c+.02*k],'#ffd22e',MA.glow)}return mesh(b,90)});for(let i=0;i<N;i+=3){const k=S[i].k;if(Math.abs(k)<.0105)continue;const z=k>0?-1:1,s=S[i],o=z*(WALL+.7);G.put(ar[k>0?1:0],M4.trs(s.x-s.s*o,s.y,s.z+s.c*o,s.h+Math.PI+z*.35))}
  // the stand by the line, full of people
  const gs=new Mb;for(let r=0;r<6;r++)gs.box(0,.5+r*.62,-r*1.05,46,1+r*1.24,1.05,r%2?'#5a606c':'#6a707c');gs.box(0,8.4,-2.7,47,.25,8,'#d8dce3',MA.metal);for(let i=-2;i<=2;i++)gs.box(i*11,4.2,-5.9,.3,8.4,.3,'#8d939e');const gm=mesh(gs,1),pe=new Mb;pe.box(0,.36,0,.34,.6,.42,'#ffffff',MA.cloth,1);pe.ball(0,.84,0,.15,.17,.15,7,'#e8bd97');this.crowd=G.mesh(pe,270,{one:false});const s0=S[N-6],o=-(WALL+3.5),X=s0.x-s0.s*o,Z=s0.z+s0.c*o,yb=s0.y-.3;G.put(gm,M4.trs(X,yb,Z,s0.h));this.fans=[];for(let r=0;r<6;r++)for(let i=0;i<44;i++){if(q()<.14)continue;const a=(i-21.5)*1.02,b=-r*1.05;this.fans.push([X+s0.c*a-s0.s*b,yb+1+r*1.24,Z+s0.s*a+s0.c*b,s0.h+Math.PI/2,q()*6,linc(pick(PAINT)).map(v=>Math.pow(v,1/2.2)),q()])}}
 cheer(t,k=1){const G=this.G,m=this.crowd;m.c=0;for(const f of this.fans){const j=Math.max(0,Math.sin(t*(5+f[6]*3)+f[4]))*.24*k;G.put(m,M4.trs(f[0],f[1]+j,f[2],f[3]),[...f[5],1])}}
}
function sheet(){const c=document.createElement('canvas');c.width=1024;c.height=1024;const x=c.getContext('2d');x.fillStyle='#12141b';x.fillRect(0,0,1024,1024);x.fillStyle='#ff4b5c';x.fillRect(0,0,1024,16);x.fillRect(0,230,1024,16);for(let i=0;i<32;i++){x.fillStyle=i%2?'#fff':'#12141b';x.fillRect(i*32,18,32,12);x.fillRect(i*32,216,32,12)}x.textAlign='center';x.textBaseline='middle';x.font='italic 800 150px RG,sans-serif';x.fillStyle='#fff';x.fillText('REDLINE COUNTY',512,126);const K=[['#0f62d6','#fff'],['#ff7a1a','#fff'],['#a11623','#ffd34d'],['#19b7c9','#fff'],['#17191f','#7dffb0'],['#f2c21c','#17191f'],['#6d3bbd','#fff'],['#ff4b5c','#fff']];AD.forEach((t,i)=>{const u=(i%2)*512,v=256+(i>>1)*192;x.fillStyle=K[i][0];x.fillRect(u,v,512,192);x.fillStyle='rgba(255,255,255,.13)';x.beginPath();x.moveTo(u+360,v);x.lineTo(u+512,v);x.lineTo(u+512,v+192);x.lineTo(u+250,v+192);x.fill();x.fillStyle=K[i][1];x.font='italic 800 78px RG,sans-serif';let s=78;while(x.measureText(t).width>470)x.font=`italic 800 ${--s}px RG,sans-serif`;x.fillText(t,u+256,v+100)});return c}
class Racer{
 constructor(R,i,car,col,o){Object.assign(this,{R,i,car,d:CAR[car],col,v:0,yaw:0,sl:0,st:0,boost:.35,lap:0,cp:0,time:0,best:0,fin:0,hit:0,air:0,wh:0,thr:0,brk:0,dr:0,drT:0,rel:{},smoke:0,...o});this.tint=[...linc(col).map(v=>Math.pow(v,1/2.2)),1]}
 place(s,d){const T=this.R.T,i=((s/T.st|0)+T.N)%T.N,q=T.S[i];this.x=q.x-q.s*d;this.z=q.z+q.c*d;this.h=q.h;this.ix=i;this.y=q.y;T.rel(this.x,this.z,i,this.rel);this.ls=this.rel.s;this.dist=this.rel.s-T.len}
 // u = {steer, gas, brake, drift, boost}
 step(dt,u){const d=this.d,T=this.R.T,r=this.rel,off=Math.abs(r.d)>W2+.5,vm=(68*d.top)*(1+(this.bo?.2:0)+(this.tow||0)*.07+(this.rub||0)),k=this.v/68;
  this.st+=(u.steer-this.st)*Math.min(1,dt*(this.dr?7:9));this.thr=u.gas;this.brk=u.brake;
  if(this.v<vm)this.v+=u.gas*(this.bo?34:23)*d.acc*(1-Math.pow(Math.max(0,this.v)/vm,2.1))*dt;else this.v-=(this.v-vm)*1.2*dt;this.v-=(u.brake*42+(u.gas?0:4.5)+(off&&!this.bo?(d.mud?5:13)*Math.min(1,k*1.8):0))*dt;const min=u.brake&&this.v<1?-9:0;this.v=Math.max(min,this.v);
  // sideways: hold drift and turn; the longer the slide the more boost
  if(!this.dr&&u.drift&&Math.abs(this.st)>.25&&this.v>19){this.dr=Math.sign(this.st);this.drT=0;this.hop=.18}if(this.dr&&(!u.drift||this.v<14||off&&this.v<25)){if(this.drT>.7){this.kick=Math.min(1.1,this.drT*.42)}this.dr=0}
  if(this.dr){this.drT+=dt;this.boost=Math.min(1,this.boost+dt*.17);this.drMax=Math.max(this.drMax||0,this.drT)}if(this.kick>0){this.kick-=dt;this.v+=dt*13}
  const wt=1.55-.62*Math.min(1,Math.abs(k)),g=d.grip,turn=this.dr?this.dr*(.62+.68*clamp(this.st*this.dr*.5+.5,0,1))*1.02*g:this.st*wt*g*Math.min(1,Math.abs(this.v)/9)*(this.v<0?-1:1);this.h+=turn*dt;this.v-=Math.abs(turn)*this.v*(this.dr?.055:.075)*dt;
  this.sl+=((this.dr?this.dr*(.42+.2*this.st*this.dr):this.st*.05*Math.min(1,k*2))-this.sl)*Math.min(1,dt*6);
  this.bo=u.boost&&this.boost>.02&&this.v>6?1:0;if(this.bo)this.boost=Math.max(0,this.boost-dt*.36);
  const mv=this.h-this.sl*.12;this.x+=Math.cos(mv)*this.v*dt+(this.px||0)*dt;this.z+=Math.sin(mv)*this.v*dt+(this.pz||0)*dt;this.px=(this.px||0)*Math.exp(-dt*5);this.pz=(this.pz||0)*Math.exp(-dt*5);
  this.ix=T.near(this.x,this.z,this.ix);T.rel(this.x,this.z,this.ix,r);
  // the rail
  const lim=WALL-this.d.W/2-.15;if(Math.abs(r.d)>lim){const s=T.S[this.ix],e=Math.abs(r.d)-lim,z=Math.sign(r.d);this.x+=s.s*z*e;this.z-=s.c*z*e;let a=this.h-s.h;a=Math.atan2(Math.sin(a),Math.cos(a));const into=Math.sin(a)*z;if(into>0){const hard=into*this.v;this.h=s.h+a*(1-.75*Math.min(1,.2+into));this.v*=1-Math.min(.55,into*.95);if(hard>3){this.hit=Math.min(1,hard/22);this.R.bang(this,hard,z)}}T.rel(this.x,this.z,this.ix,r);this.dr=0}
  // height, slope and body movement
  const s=T.S[this.ix],n=T.S[(this.ix+1)%T.N],gr=(n.y-s.y)/T.st;this.y=r.y+(off?-.12*Math.min(1,(Math.abs(r.d)-W2)/4):0);this.pit=(this.pit||0)+(Math.atan(gr)*Math.cos(this.h-s.h)-(this.pit||0))*Math.min(1,dt*10);const a=(this.v-(this.v0??this.v))/Math.max(dt,.001);this.v0=this.v;this.sq=(this.sq||0)+(clamp(a*.0016,-.045,.03)-(this.sq||0))*Math.min(1,dt*7);this.ro=(this.ro||0)+(clamp(turn*k*.075,-.075,.075)-(this.ro||0))*Math.min(1,dt*7);this.hop=Math.max(0,(this.hop||0)-dt);this.bmp=off?Math.sin(this.wh*2.3)*.03*Math.min(1,k*2):0;this.hit=Math.max(0,this.hit-dt*2);this.wh+=this.v/.34*dt;
  // laps: the line must be crossed forwards after the far side
  let ds=r.s-this.ls;if(ds<-T.len/2)ds+=T.len;if(ds>T.len/2)ds-=T.len;this.ls=r.s;this.dist+=ds;if(this.dist>=(this.lap)*T.len&&!this.fin){if(this.lap>0){const t=this.time-(this.l0||0);this.best=this.best?Math.min(this.best,t):t;this.last=t;this.l0=this.time;this.R.lapped(this)}else this.l0=this.time;this.lap++}this.wrong=(this.wrong||0)+(ds<-.02?dt:-dt*3);this.wrong=clamp(this.wrong,0,2)}
 // the rivals: aim at the quick line, brake for what is coming, go round what is in the way
 mind(dt){const R=this.R,T=R.T,N=T.N,sk=this.sk,la=3+this.v*.095|0,q=T.S[(this.ix+la)%N];let o=q.l*this.ln+this.wob*Math.sin(R.t*.31+this.i*2);let near=99;for(const c of R.C){if(c===this)continue;let g=c.dist-this.dist;if(g>0&&g<20&&Math.abs(c.rel.d-this.rel.d)<2.5&&c.v<this.v+4){const s=c.rel.d>0?-1:1;o=c.rel.d+s*3.1;near=Math.min(near,g)}}o=clamp(o,-W2+1.3,W2-1.3);const x=q.x-q.s*o,z=q.z+q.c*o;let a=Math.atan2(z-this.z,x-this.x)-this.h;a=Math.atan2(Math.sin(a),Math.cos(a));let vt=99;for(let j=2;j<26;j+=2){const s=T.S[(this.ix+j)%N],v=s.v*sk*this.d.grip,dd=j*T.st;vt=Math.min(vt,Math.sqrt(v*v+2*26*Math.max(0,dd-6)))}const sharp=Math.abs(T.S[(this.ix+4)%N].k)>.0135&&this.v>30;const me=R.C.find(c=>c.pl===0);let gap=me?this.dist-me.dist:0;this.rub=R.tt?0:clamp(-gap*.00055,-.075,.06)*R.rubber;if(near<5&&this.v>24)vt=Math.min(vt,this.v-2);
  const ld=Math.hypot(x-this.x,z-this.z)||1,rt=this.v*2*Math.sin(a)/ld,wt=1.55-.62*Math.min(1,this.v/68),stt=this.dr?((rt*this.dr/(1.02*this.d.grip)-.62)/.68-.5)*2*this.dr:rt/(wt*this.d.grip*Math.max(.15,Math.min(1,this.v/9)));return{steer:clamp(stt,-1,1),gas:this.v<vt?1:0,brake:this.v>vt+3?Math.min(1,(this.v-vt)/12):0,drift:sharp&&this.dfn&&Math.abs(a)>.09,boost:this.boost>.55&&Math.abs(T.S[(this.ix+10)%N].k)<.004&&Math.abs(this.rel.k)<.004||this.bo&&this.boost>.1}}
}
const tm=t=>!t?'–:––.––':`${Math.floor(t/60)}:${(t%60).toFixed(2).padStart(5,'0')}`,ord=n=>n+(['th','st','nd','rd'][n%100>10&&n%100<14?0:Math.min(n%10,4)%4]||'th');
class Game{
 constructor(os){this.os=os;this.id='race';this.CARS=CAR;this.b=os.book('race');this.o={car:0,col:0,road:0,skill:1,mode:'race',...(this.b.opt||{})};this.G=os.gl();this.G.sheet(sheet());this.t=0;this.parts=[];this.glow=[];this.C=[];this.P=1}
 start(){this.load(this.o.road);this.show();this.title();this.os.snd.play(TUNES.race,{v:.8})}
 load(i){if(this.ri===i&&this.T)return;const G=this.G;G.clear();this.ri=i;this.cm=CAR.map(d=>G.mesh(carMesh(d),10,{one:false,cr:.74}));this.wm=G.mesh(wheelMesh(),44,{one:false});this.gl9={};const sh=new Mb;sh.quad([-1,0,-1],[-1,0,1],[1,0,1],[1,0,-1],'#000000');this.skm=G.mesh(new Mb().quad([-.5,0,-.5],[-.5,0,.5],[.5,0,.5],[.5,0,-.5],'#08080a'),700,{one:false,blend:1});this.skN=0;const bl=new Mb;bl.box(0,0,0,.1,.1,1,'#ff2230',MA.glow);this.blm=G.mesh(bl,24,{one:false,sh:false});this.T=new Track(G,ROAD[i]);G.env(ROAD[i].env)}
 save(){this.b.opt=this.o;Book.save()}
 // ---- menus: the car stands on the road and turns ----
 show(){this.mode='show';this.os.touch(null);this.snap=null;this.eng?.forEach(e=>e.stop());this.eng=null}
 title(){const o=this.os,b=this.b;this.mode='show';this.cam9='car';o.clear();o.page(`<div class="rcL"><small>BISCUITTOWN STUDIOS</small><h1>REDLINE<br><b>COUNTY</b></h1></div><nav class="col72"><button class="big72" data-k="race">Quick race</button><button data-k="cup">County cup</button><button data-k="tt">Time trial</button><button data-k="two">Two on the sofa</button><button data-k="quit">Leave the game</button></nav><footer class="ft72">${b.wins|0} races won · ${b.cups|0} cups</footer>`,{cls:'rc ttl72',on:{race:()=>this.pick('race'),cup:()=>this.pick('cup'),tt:()=>this.pick('tt'),two:()=>this.pick('two'),quit:()=>o.quit()},back:()=>o.quit()})}
 bar(v){return`<u><i style="width:${v*100}%"></i></u>`}
 pick(m){const o=this.os,p=this.o;p.mode=m;this.cam9='car';let who=0;this.p2??={car:1,col:1};const Q=()=>who?this.p2:p;const row=(k,t,v,s='')=>`<div class="opt72" tabindex="0" data-k="${k}"><span>${t}</span><i data-d="-1">‹</i><b>${v}</b><i data-d="1">›</i>${s?`<small>${s}</small>`:''}</div>`;
  const h=()=>{const d=CAR[Q().car],r=ROAD[p.road];return`<h2>${{race:'Quick race',cup:'County cup',tt:'Time trial',two:'Two on the sofa'}[m]}</h2><div class="rcP">${m==='two'?`<div class="tabs72"><button data-k="w" data-i="0" class="${who?'':'on'}">Player 1</button><button data-k="w" data-i="1" class="${who?'on':''}">Player 2</button></div>`:''}${row('car','Car',d.n,d.s)}${row('col','Paint',`<em class="dot72" style="background:${PAINT[Q().col]}"></em>`)}<div class="stt72"><span>Top speed${this.bar((d.top-.85)/.23)}</span><span>Pull${this.bar((d.acc-.85)/.29)}</span><span>Grip${this.bar((d.grip-.8)/.34)}</span></div>${m==='cup'?'<p>Four roads, points for every place. Most points takes it.</p>':row('road','Road',r.n,r.s+(this.b.best?.[r.id]?' · your best lap '+tm(this.b.best[r.id]):''))}${m==='tt'?`<p>Three laps alone. Studio time ${tm(r.tt)}${this.b.tt?.[r.id]?' · yours '+tm(this.b.tt[r.id].t):''}</p>`:row('skill','Rivals',['Easy','Fair','Quick'][p.skill])}</div><div class="bar72 l"><button data-k="back">Back</button><button class="big72" data-k="go">Start</button></div>`};
  const adj=(k,d)=>{const c=(v,n)=>(v+d+n)%n;if(k==='car')Q().car=c(Q().car,CAR.length);else if(k==='col')Q().col=c(Q().col,PAINT.length);else if(k==='road'){p.road=c(p.road,ROAD.length);this.load(p.road)}else if(k==='skill')p.skill=c(p.skill,3);this.sel=Q();this.save();pg.set(h())};this.sel=p;
  const pg=o.page(h(),{cls:'rc',adj,first:'[data-k=go]',on:{go:()=>{if(m==='cup'){this.cup={n:0,p:{}};p.road=0}this.go()},back:()=>{this.sel=null;this.title()},w:e=>{who=+e.dataset.i;this.sel=Q();pg.set(h())}},back:()=>{this.sel=null;this.title()}})}
 // ---- on the grid ----
 go(){const p=this.o,o=this.os;o.clear();this.sel=null;this.load(this.cup?this.cup.n:p.road);const m=p.mode;this.tt=m==='tt';this.P=m==='two'?2:1;this.L=ROAD[this.ri].laps;this.C=[];this.parts=[];this.skm.c=0;this.skN=0;this.t=0;this.rubber=[1.25,1,.55][p.skill];const n=this.tt?1:8,sk=[.84,.93,1.02][p.skill];const pl=[p,this.p2],own=[];
  for(let i=0;i<n;i++){const me=n-1-i<this.P?n-1-i:-1,slot=i;let c;if(me>=0){const q=pl[me];c=new Racer(this,i,q.car,PAINT[q.col],{pl:me,name:this.P>1?'Player '+(me+1):o.host.name||'You'})}else c=new Racer(this,i,(i*5+2)%CAR.length,PAINT[(i*3+1)%PAINT.length],{pl:-1,name:WHO[i],sk:sk*(1.02-i*.012),ln:.7+.3*((i*7%5)/4),wob:.5+(i%3)*.4,dfn:i%2});c.place(this.T.len-9-slot*7.5,this.tt?0:(slot%2?-2.7:2.7));this.C.push(c);if(me>=0)own[me]=c}this.me=own;
  o.in.players=this.P>1?this.sides():[['t','p0','p1','p2','p3']];this.mode='race';this.cd=5.2;this.cn=9;this.end=0;this.tab=null;this.cams=own.map(()=>({x:0,z:0,y:0,h:0,first:1,sh:0}));this.rec=[];this.gh=this.tt&&this.b.tt?.[ROAD[this.ri].id]||null;const S=o.snd;S.play(TUNES.race);this.eng=own.map((c,i)=>S.loop([['sawtooth',1,.5],['square',.5,.35],['sawtooth',1.51,.16]],{f:700,q:1.4}));this.sq9=S.loop('noise',{type:'bandpass',f:1500,q:5});this.wind=S.loop('noise',{type:'bandpass',f:700,q:.5});
  o.touch({stick:true,b:[{b:0,s:'▲',t:'Gas',c:'#5dff9a',big:1},{b:2,s:'▼',t:'Brake',c:'#ff6b6b'},{b:1,s:'»',t:'Boost',c:'#4fc3ff'},{b:3,s:'↷',t:'Drift',c:'#ffd34d'}]});this.pos()}
 // who drives with what: the first two controllers, or the glass and one controller
 sides(){const L=this.os.in.pads.length;return L>=2?[['t','p0','p2'],['p1','p3']]:[['t'],['p0','p1','p2','p3']]}
 menu(){return[['again','Restart the race',()=>{this.cupBack();this.go()}],['leave','Main menu',()=>{this.cup=null;this.quiet();this.show();this.title();this.C=[]}]]}
 cupBack(){}
 quiet(){this.eng?.forEach(e=>e.stop());this.eng=null;this.sq9?.stop();this.wind?.stop();this.sq9=this.wind=null;this.os.in.all()}
 pause(on){this.held=on;if(on){this.eng?.forEach(e=>e.set(0));this.sq9?.set(0);this.wind?.set(0)}}
 get playing(){return this.mode==='race'&&!this.tab}
 bang(c,v,z){if(c.pl>=0){this.os.snd.noise(.22,Math.min(.4,v*.016),'lowpass',900,180);this.os.snd.tone(90,'square',.1,Math.min(.2,v*.008),50);this.os.in.rumble(c.pl,Math.min(1,v/20),140);this.cams[c.pl].sh=Math.min(1,v/18);c.dirty=1}for(let i=0;i<Math.min(14,v);i++)this.parts.push({k:1,x:c.x-Math.sin(c.rel.h)*z*1,y:c.y+.4,z:c.z+Math.cos(c.rel.h)*z*1,vx:rnd(6,-6)+Math.cos(c.h)*c.v*.5,vy:rnd(5,1),vz:rnd(6,-6)+Math.sin(c.h)*c.v*.5,l:rnd(.5,.2),m:.5,s:.1,c:[1,.7,.25]})}
 lapped(c){if(c.pl>=0){this.os.snd.tone(880,'square',.08,.07);this.os.snd.tone(1320,'square',.2,.07,0,.09);const id=ROAD[this.ri].id,B2=this.b.best||={};if(!B2[id]||c.last<B2[id]){B2[id]=+c.last.toFixed(3);if(c.lap>1)this.say(c,'Best lap '+tm(c.last));Book.save()}else this.say(c,tm(c.last));if(c.lap===this.L-1&&this.L>1)this.last9=2.4}}
 say(c,t){c.msg={t,a:2.2}}
 pos(){const L=[...this.C].sort((a,b)=>a.fin&&b.fin?a.fin-b.fin:a.fin?-1:b.fin?1:b.dist-a.dist);L.forEach((c,i)=>c.pos=i+1);this.ord=L}
 input(c){const i=this.os.in.get(c.pl);const g=Math.max(i.b[0]?1:0,i.r2||0),b=Math.max(i.b[2]?1:0,i.l2||0);let s=i.x;s=Math.sign(s)*Math.pow(Math.abs(s),1.35);if(i.hit[11]||i.hit[17])this.cams[c.pl].m=((this.cams[c.pl].m||0)+1)%3;return{steer:s,gas:g,brake:b,drift:!!(i.b[3]||i.b[5]),boost:!!(i.b[1]||i.b[4])}}
 frame(dt){this.t+=dt;if(this.held)dt=0;this.G.puff=[];this.G.add=[];if(this.mode==='show')this.stage(dt);else this.race(dt)}
 race(dt){const T=this.T,S=this.os.snd;if(this.cd>-1&&this.cd<=0)this.cd-=dt;if(this.cd>0){this.cd-=dt;const n=Math.ceil(this.cd);if(n!==this.cn&&n<=3&&n>=0){this.cn=n;S.tone(n?392:784,'square',n?.16:.6,.1,0,0,{wet:.3})}}const run=this.cd<=0;
  const sub=dt>.02?2:1,h=dt/sub;for(let k=0;k<sub&&dt>0;k++){for(const c of this.C){let u;if(!run)u={steer:0,gas:0,brake:1,drift:0,boost:0};else if(c.pl>=0&&!c.fin)u=this.input(c);else{c.sk||=.8;c.ln??=.8;c.wob??=.4;u=c.mind(h);if(c.fin&&c.pl>=0)u.gas*=.6}if(c.pl>=0&&!run){const i=this.os.in.get(c.pl);c.rev=Math.max(i.b[0]?1:0,i.r2||0)}if(!c.fin&&run)c.time+=h;if(!run)c.v=0;c.step(h,u);if(!run)c.v=0;if(c.lap>this.L&&!c.fin)this.finish(c)}this.touchCars(h)}
  if(dt>0){this.pos();for(const c of this.C)this.trail(c,dt)}if(this.tt&&run&&!this.me[0].fin&&dt>0&&(this.rt=(this.rt||0)-dt)<=0){this.rt=.1;const c=this.me[0];this.rec.push(+c.x.toFixed(1),+c.z.toFixed(1),+c.y.toFixed(2),+(c.h+c.sl).toFixed(2))}
  this.sound(dt);this.draw(dt);if(this.tab){const c=this.os.g2;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,this.os.W,this.os.H)}else this.hud(dt);if(this.me.every(c=>c.fin)&&!this.tab){this.end+=dt;if(this.end>2.6)this.result()}}
 finish(c){c.fin=c.time+(this.C.filter(q=>q.fin).length)*1e-4;const me=c.pl>=0;if(!me)return;this.pos();const S=this.os.snd;(c.pos===1?[523,659,784,1047]:[392,494,587]).forEach((f,i)=>S.tone(f,'square',i>1?.5:.15,.08,0,i*.13,{wet:.4}));S.noise(2.5,.14,'bandpass',1100,700,.5,0,{a:.5});const b=this.b,id=ROAD[this.ri].id;b.runs=(b.runs|0)+1;if(this.P>1)this.os.trophy('race','two');if(this.tt){if(c.fin<ROAD[this.ri].tt)this.os.trophy('race','tt');const t=b.tt||={};if(!t[id]||c.fin<t[id].t){t[id]={t:+c.fin.toFixed(3),g:this.rec.slice(0,7000),c:c.car,k:PAINT.indexOf(c.col)};this.newT=1}}else if(c.pos===1&&this.P===1){b.wins=(b.wins|0)+1;(b.won||={})[id]=1;this.os.trophy('race','win');if(ROAD.every(r=>b.won[r.id]))this.os.trophy('race','all');if(!c.dirty)this.os.trophy('race','clean');if(c.was8)this.os.trophy('race','last')}if((c.drMax||0)>=4)this.os.trophy('race','drift');Book.save()}
 touchCars(dt){const C=this.C;for(const c of C)c.tow=0;for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a=C[i],b=C[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>26)continue;const fa=Math.cos(a.h)*dx+Math.sin(a.h)*dz,sa=-Math.sin(a.h)*dx+Math.cos(a.h)*dz;for(const[q,f,s]of[[a,fa,sa],[b,-fa,sa]])if(f>4&&f<22&&Math.abs(s)<2&&q.v>30){q.tow=1;q.boost=Math.min(1,q.boost+dt*.07)}
    const L=(a.d.L+b.d.L)/2*.93,W=(a.d.W+b.d.W)/2*.97;if(Math.abs(fa)<L&&Math.abs(sa)<W){const ex=L-Math.abs(fa),ey=W-Math.abs(sa),c=Math.cos(a.h),s=Math.sin(a.h);if(ey<ex){const k=Math.sign(sa)||1,m=ey/2;a.x+=s*k*m;a.z-=c*k*m;b.x-=s*k*m;b.z+=c*k*m;const p=3.4;a.px=(a.px||0)+s*k*p;a.pz=(a.pz||0)-c*k*p;b.px=(b.px||0)-s*k*p;b.pz=(b.pz||0)+c*k*p;if(!(a.tc>this.t)){a.tc=this.t+.35;for(const q of[a,b])if(q.pl>=0){this.os.snd.noise(.14,.16,'lowpass',1300,300);this.os.in.rumble(q.pl,.4,90);q.dirty=1}}}else{const k=Math.sign(fa)||1,m=ex/2;a.x-=c*k*m;a.z-=s*k*m;b.x+=c*k*m;b.z+=s*k*m;const r=k>0?a:b,f=k>0?b:a;if(r.v>f.v){const dv=r.v-f.v;r.v-=dv*.75;f.v+=dv*.5;for(const q of[a,b])if(q.pl>=0&&dv>3){this.os.snd.noise(.18,.24,'lowpass',900,200);this.os.in.rumble(q.pl,.6,120);q.dirty=1}}}}}
  const m=this.me[0];if(m&&m.pos===8&&this.t>6&&!m.fin&&m.lap>=1&&m.time>12)m.was8=1}
 trail(c,dt){const off=Math.abs(c.rel.d)>W2+.6,ch=Math.cos(c.h+c.sl),sh=Math.sin(c.h+c.sl),k=ROAD[this.ri].kind,D=this.parts;const rear=(o,z)=>[c.x+ch*o-sh*z,c.z+sh*o+ch*z];if((c.dr||c.brk>.6&&c.v>22)&&!off)for(const z of[-1,1]){const p=rear(-c.d.L*.3,z*c.d.W*.42);const l=c['k'+z];if(l){const dx=p[0]-l[0],dz=p[1]-l[1],n=Math.hypot(dx,dz);if(n>.7){const M=M4.trs((p[0]+l[0])/2,c.y+.05,(p[1]+l[1])/2,Math.atan2(dz,dx),(c.pit||0),0,n*1.05,1,.24);const m=this.skm;if(m.c<m.max)this.G.put(m,M,[1,1,1,.42]);else{const s=m.c;m.c=this.skN=(this.skN+1)%m.max;this.G.put(m,M,[1,1,1,.42]);m.c=s}c['k'+z]=p}}else c['k'+z]=p}else c.k1=c['k-1']=null;
  if(D.length<520&&c.v>8&&(c.dr||off||c.brk>.8&&c.v>25)&&Math.random()<(c.dr?.9:.55)){for(const z of[-1,1]){const p=rear(-c.d.L*.34,z*c.d.W*.42),dust=off?(k==='snow'?[.95,.97,1]:k==='city'?[.4,.4,.44]:[.55,.46,.32]):[.86,.87,.9];D.push({k:0,x:p[0],y:c.y+.2,z:p[1],vx:rnd(1.4,-1.4)+ch*c.v*.14,vy:rnd(1.7,.4),vz:rnd(1.4,-1.4)+sh*c.v*.14,l:rnd(1,.5),m:1,s:rnd(.8,.45),g:2.6,c:dust,a:off?.5:.36})}}
  if(ROAD[this.ri].env.wet&&c.v>20&&Math.random()<.5&&D.length<520){const p=rear(-c.d.L*.45,rnd(.8,-.8));D.push({k:0,x:p[0],y:c.y+.25,z:p[1],vx:ch*c.v*.3,vy:rnd(1.6,.6),vz:sh*c.v*.3,l:.5,m:.5,s:.5,g:3,c:[.62,.66,.8],a:.16})}
  if(c.bo||c.kick>0)for(const z of[-1,1]){const p=rear(-c.d.L*.53,z*c.d.W*.225),y=c.y+Math.max(.22,(c.d.k==='suv'?.44:.26));this.G.add.push([p[0],y,p[1],.34+rnd(.14),.35,.75,1.9,.9],[p[0]-ch*.35,y,p[1]-sh*.35,.26,.25,.5,1.8,.7],[p[0],y,p[1],.14,1.6,1.7,2,1])}}
 sound(dt){if(!this.eng||!this.os.snd.ok||dt===0)return;let sq=0,wi=0;this.me.forEach((c,i)=>{const G=[0,15,27,41,56,99];let g=1;while(c.v>G[g]&&g<5)g++;if(g!==c.g){c.g=g;c.sh=.12}c.sh=Math.max(0,(c.sh||0)-dt);const lo=G[g-1]*.72,r=this.cd>0?.25+.6*(c.rev||0):clamp((c.v-lo)/(G[g]-lo),0,1);c.rp=(c.rp||0)+(r-(c.rp||0))*Math.min(1,dt*11);const f=(c.d.k==='muscle'||c.d.k==='suv'?48:c.d.k==='hatch'?74:64)*(1+c.rp*1.75);this.eng[i].set((.035+.05*(this.cd>0?c.rev||0:c.thr)+.02*c.rp)*(this.P>1?.7:1)*(c.sh>0?.3:1),f,500+1500*c.rp+(c.thr?900:0));if(c.dr)sq=Math.max(sq,.05);if(c.brk>.7&&c.v>25)sq=Math.max(sq,.03);wi=Math.max(wi,c.v/68*.05+(c.bo?.09:0))});this.sq9.set(sq,0,1250+260*Math.sin(this.t*9));this.wind.set(wi,0,500+wi*7000)}
 // ---- picture ----
 cars(L){const G=this.G;for(const m of this.cm)m.c=0;this.wm.c=0;this.blm.c=0;for(const c of L){const d=c.d,ya=c.h+c.sl,y=c.y+(c.hop>0?Math.sin(c.hop/.18*Math.PI)*.16:0),M=M4.trs(c.x,y+.02+(c.bmp||0),c.z,ya,(c.pit||0)+(c.sq||0),(c.ro||0)),t=c.gh?[...c.tint.slice(0,3),1]:c.tint;G.put(this.cm[c.car],M,t);const R=WR(d.k);for(const[x,z]of[[.62,-1],[.62,1],[-.6,-1],[-.6,1]]){const W=M4.trs(x*d.L/2,.345*R,z*(d.W/2-.12),x>0?-(c.st||0)*.42*(c.dr?-.8:1):0,0,0,1),q=M4.mul(M4.mul(M4.trs(c.x,y+.02,c.z,ya,(c.pit||0),0),W),M4.trs(0,0,0,0,-c.wh,0,R));G.put(this.wm,q)}if(c.brk>.1||this.cd>0&&c.R){for(const z of[-1,1]){G.put(this.blm,M4.mul(M,M4.trs(-d.L*.497,{suv:.96,hatch:.74,super:.6,muscle:.7,saloon:.72,track:.56}[d.k],z*d.W*.3,0,0,0,1,1.2,d.W*.21)));const p=M4.mul(M,M4.trs(-d.L*.52,{suv:.96,hatch:.74,super:.6,muscle:.7,saloon:.72,track:.56}[d.k],z*d.W*.3));G.add.push([p[12],p[13],p[14],.55,.9,.06,.06,.55])}}
   if(ROAD[this.ri].env.night){for(const z of[-1,1]){const f=M4.mul(M,M4.trs(d.L*.5,d.k==='suv'?.92:.6,z*d.W*.31)),b=M4.mul(M,M4.trs(-d.L*.51,d.k==='suv'?.96:.7,z*d.W*.3));G.add.push([f[12],f[13],f[14],.5,1,.93,.75,.75],[b[12],b[13],b[14],.34,.8,.05,.06,.5])}}}}
 fx(dt){const D=this.parts,G=this.G;for(let i=D.length-1;i>=0;i--){const p=D[i];p.l-=dt;if(p.l<=0){D[i]=D[D.length-1];D.pop();continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.k){p.vy-=14*dt;G.add.push([p.x,p.y,p.z,p.s,p.c[0]*2,p.c[1]*2,p.c[2]*2,p.l/p.m])}else{p.vx*=1-dt*2;p.vz*=1-dt*2;p.s+=p.g*dt;G.puff.push([p.x,p.y,p.z,p.s,p.c[0],p.c[1],p.c[2],p.a*Math.min(1,p.l/p.m*1.4)])}}
  if(ROAD[this.ri].env.night)for(const l of this.T.lamps)G.add.push([l[0],l[1],l[2],1.5,.9,.7,.42,.5]);if(ROAD[this.ri].kind==='snow'){const e=this.eye||[0,0,0];for(let i=0;i<170;i++){const a=i*127.1%1*60,x=((i*37.7+this.t*1.4)%34)-17,y=14-((i*7.31+this.t*(2.2+i%5*.4))%16),z=((i*91.3+this.t*.8)%34)-17;G.puff.push([e[0]+x,e[1]+y-5,e[2]+z,.055,1,1,1,.9])}}
  G.puff.sort((a,b)=>0)}
 camOf(c,i,dt){const k=this.cams[i],m=k.m||0,ah=c.h+c.sl*.35;if(this.cd>3){const f=smooth(5.2,3,this.cd),a=ah+2.4-f*2.4,r=lerp(13,6.2,f);k.first=1;return{e:[c.x-Math.cos(a)*r,c.y+lerp(4.6,2.1,f),c.z-Math.sin(a)*r],t:[c.x+Math.cos(ah)*lerp(0,6,f),c.y+.9,c.z+Math.sin(ah)*lerp(0,6,f)],fov:55}}
  if(c.fin){const a=this.t*.4+i;return{e:[c.x+Math.cos(a)*7.5,c.y+2.2,c.z+Math.sin(a)*7.5],t:[c.x,c.y+.7,c.z],fov:52}}
  if(k.first){k.h=ah;k.d=6.4;k.y=c.y;k.first=0}let d=ah-k.h;d=Math.atan2(Math.sin(d),Math.cos(d));k.h+=d*Math.min(1,dt*(c.dr?4.2:7.5));k.sh=Math.max(0,k.sh-dt*2.6);const sp=c.v/68,j=k.sh*.22+(c.bo?.035:0),nx=rnd(j,-j),ny=rnd(j,-j);k.f=lerp(k.f||62,62+sp*13+(c.bo?9:0),Math.min(1,dt*5));k.d=lerp(k.d,6+sp*1.1+(c.bo?1:0),Math.min(1,dt*3));k.y=k.y===undefined||Math.abs(k.y-c.y)>8?c.y:lerp(k.y,c.y,Math.min(1,dt*11));
  if(m===1){const hh=c.h+c.sl;return{e:[c.x+Math.cos(hh)*.55,c.y+c.d.H+.02+ny,c.z+Math.sin(hh)*.55],t:[c.x+Math.cos(hh)*12,c.y+c.d.H*.72+(c.pit||0)*12,c.z+Math.sin(hh)*12],fov:k.f+5}}const D=m===2?k.d+3.4:k.d,H=m===2?3.6:2.25;return{e:[c.x-Math.cos(k.h)*D+nx,k.y+H+ny-(c.pit||0)*3,c.z-Math.sin(k.h)*D+nx],t:[c.x+Math.cos(k.h)*7,k.y+.85+(c.pit||0)*7,c.z+Math.sin(k.h)*7],fov:k.f}}
 draw(dt){const G=this.G,T=this.T,L=[...this.C];if(this.gh&&this.cd<=0){const g=this.gh.g,q=this.me[0].time/.1,i=(q|0)*4;if(i+7<g.length){const f=q%1;L.push({gh:1,car:this.gh.c,d:CAR[this.gh.c],tint:[.75,.9,1,1],x:lerp(g[i],g[i+4],f),z:lerp(g[i+1],g[i+5],f),y:lerp(g[i+2],g[i+6],f),h:g[i+3],sl:0,wh:q*6,brk:0});for(let a=0;a<1;a++)G.add.push([L.at(-1).x,L.at(-1).y+1,L.at(-1).z,2.2,.1,.3,.5,.4])}}
  this.cars(L);T.cheer(this.t,this.cd>0?.6:1);const vs=this.me.map((c,i)=>this.camOf(c,i,dt||.0001));this.eye=vs[0].e;this.fx(dt);
  const lampsOn=ROAD[this.ri].env.night;for(let i=0;i<4;i++)G.lamp(i,[0,0,0],[1,0,0],0,0);if(lampsOn)[...this.me,...this.C.filter(c=>c.pl<0).sort((a,b)=>Math.abs(a.dist-this.me[0].dist)-Math.abs(b.dist-this.me[0].dist))].slice(0,4).forEach((c,i)=>{const h=c.h+c.sl;G.lamp(i,[c.x+Math.cos(h)*1.6,c.y+.8,c.z+Math.sin(h)*1.6],[Math.cos(h),-.09+(c.pit||0),Math.sin(h)],c.pl>=0?2.3:1.2,.86)});
  const n=this.P;vs.forEach((v,i)=>{const c=this.me[i];G.shadow(c.x+Math.cos(c.h)*26,c.y,c.z+Math.sin(c.h)*26,n>1?40:46);G.view(v,n>1?[0,i?0:.5,1,.5]:[0,0,1,1],this.t)})}
 stage(dt){const T=this.T,s=T.S[T.N-8],q=this.sel||this.o,c={car:q.car,d:CAR[q.car],tint:[...linc(PAINT[q.col]).map(v=>Math.pow(v,1/2.2)),1],x:s.x+s.s*2,z:s.z-s.c*2,y:s.y,h:s.h,sl:0,wh:0,brk:0,st:.35};this.cd=0;this.cars([c]);T.cheer(this.t,.5);this.eye=[c.x,c.y,c.z];this.fx(dt);for(let i=0;i<4;i++)this.G.lamp(i,[0,0,0],[1,0,0],0,0);if(ROAD[this.ri].env.night)this.G.lamp(0,[c.x+Math.cos(c.h)*1.6,c.y+.8,c.z+Math.sin(c.h)*1.6],[Math.cos(c.h),-.1,Math.sin(c.h)],2.2,.86);const a=c.h+.62+Math.sin(this.t*.22)*.5,r=6.6,e=[c.x+Math.cos(a)*r,c.y+1.45+Math.sin(this.t*.17)*.3,c.z+Math.sin(a)*r],R=nrm(crs([c.x-e[0],0,c.z-e[2]],[0,1,0])),off=this.sel?-1.75:0;this.G.shadow(c.x,c.y,c.z,26);this.G.view({e,t:[c.x+R[0]*off,c.y+(this.sel?.62:.9),c.z+R[2]*off],fov:44},[0,0,1,1],this.t);const g=this.os.g2;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,this.os.W,this.os.H)}
 // ---- what the driver reads ----
 hud(dt){const o=this.os,c=o.g2,k=o.k;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,o.W,o.H);c.setTransform(k,0,0,k,0,0);const T=(t,x,y,s,col='#fff',al='left',w=.14)=>{c.font=`italic 800 ${s}px RG,sans-serif`;c.textAlign=al;c.lineJoin='round';c.lineWidth=s*w;c.strokeStyle='#06070cd0';c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y)};
  this.me.forEach((m,i)=>{const n=this.P,H=TH/n,y0=n>1?i*H:0,s=n>1?.78:1,B0=y0+H;if(!this.tt){T(String(m.pos),40,y0+92*s,96*s,m.pos===1?'#ffd34d':'#fff');const w=c.measureText(String(m.pos)).width;T(ord(m.pos).slice(-2),46+w,y0+54*s,32*s);T('/ '+this.C.length,48+w,y0+90*s,30*s,'#c6cede')}
   T(`LAP ${clamp(m.lap,1,this.L)}/${this.L}`,TW-36,y0+52*s,38*s,'#fff','right');T(tm(m.fin||m.time),TW-36,y0+90*s,32*s,'#dfe6f4','right');if(m.best)T('BEST '+tm(m.best),TW-36,y0+118*s,21*s,'#9fe6ff','right');
   // dial
   const X=TW/2+150*s,Y=B0-100*s,R=88*s,a0=Math.PI*.78,a1=Math.PI*2.12,f=clamp(m.v/82,0,1);c.lineCap='butt';c.strokeStyle='#06070ca8';c.lineWidth=22*s;c.beginPath();c.arc(X,Y,R,a0,a1);c.stroke();c.strokeStyle=m.bo?'#4fc3ff':f>.86?'#ff4b5c':'#fff';c.lineWidth=12*s;c.beginPath();c.arc(X,Y,R,a0,lerp(a0,a1,f));c.stroke();c.strokeStyle='#06070c80';c.lineWidth=3;for(let j=1;j<9;j++){const a=lerp(a0,a1,j/9);c.beginPath();c.moveTo(X+Math.cos(a)*(R-8*s),Y+Math.sin(a)*(R-8*s));c.lineTo(X+Math.cos(a)*(R+8*s),Y+Math.sin(a)*(R+8*s));c.stroke()}T(String(Math.max(0,Math.round(Math.abs(m.v)*2.237))),X,Y+18*s,66*s,'#fff','center');T('MPH',X,Y+44*s,20*s,'#c6cede','center');T(m.v<-.3?'R':String(m.g||1),X,Y-38*s,28*s,'#ffd34d','center');
   // boost
   const bw=250*s,bx=X-R-bw-36*s,by=B0-52*s;c.fillStyle='#06070cb0';c.beginPath();c.roundRect(bx-6,by-6,bw+12,28*s+6,8);c.fill();const bg=c.createLinearGradient(bx,0,bx+bw,0);bg.addColorStop(0,'#2b7bff');bg.addColorStop(1,'#7df3ff');c.fillStyle=m.boost>.98&&this.t%.4<.2?'#fff':bg;c.beginPath();c.roundRect(bx,by,Math.max(2,bw*m.boost),22*s,5);c.fill();T('BOOST',bx,by-12*s,20*s,'#bfe9ff');if(m.dr)T('DRIFT +'+Math.round(m.drT*100),TW/2,y0+H*.72,40*s,'#ffd34d','center');if(m.tow)T('SLIPSTREAM',TW/2,y0+H*.79,24*s,'#9fe6ff','center');
   if(m.wrong>1.2&&this.t%.6<.4)T('WRONG WAY',TW/2,y0+H*.42,76*s,'#ff4b5c','center');if(m.msg){m.msg.a-=dt;T(m.msg.t,TW/2,y0+H*.24,40*s,'#9fe6ff','center');if(m.msg.a<=0)m.msg=null}if(m.fin)T(this.tt?tm(m.fin):m.pos===1?'YOU WIN':ord(m.pos).toUpperCase(),TW/2,y0+H*.46,120*s,m.pos===1?'#ffd34d':'#fff','center')});
  if(this.last9>0){this.last9-=dt;T('LAST LAP',TW/2,TH*.3,70,'#ff4b5c','center')}if(this.cd>0&&this.cd<=3)T(String(Math.ceil(this.cd)),TW/2,TH*.5,190*(1+.35*(this.cd%1)),'#fff','center');else if(this.cd<=0&&this.cd>-.9){T('GO!',TW/2,TH*.5,200,'#5dff9a','center')}else if(this.cd>3){T(ROAD[this.ri].n.toUpperCase(),TW/2,TH*.8,84,'#fff','center');T(this.cup?`Road ${this.cup.n+1} of 4`:ROAD[this.ri].s,TW/2,TH*.86,30,'#ffd34d','center')}
  // the map
  if(this.P===1){const Tk=this.T;this.mb||={};let m=this.mb[this.ri];if(!m){let a=1e9,b=-1e9,e=1e9,f=-1e9;for(const s of Tk.S){a=Math.min(a,s.x);b=Math.max(b,s.x);e=Math.min(e,s.z);f=Math.max(f,s.z)}const z=Math.min(190/(b-a),150/(f-e)),p=new Path2D;Tk.S.forEach((s,i)=>i?p.lineTo((s.x-a)*z,(s.z-e)*z):p.moveTo((s.x-a)*z,(s.z-e)*z));p.closePath();m=this.mb[this.ri]={a,e,z,p,h:(f-e)*z}}c.save();c.translate(44,150);c.lineJoin='round';c.strokeStyle='#06070cb8';c.lineWidth=13;c.stroke(m.p);c.strokeStyle='#eef2fb';c.lineWidth=5.5;c.stroke(m.p);for(const q of[...this.C].reverse()){c.beginPath();c.arc((q.x-m.a)*m.z,(q.z-m.e)*m.z,q.pl>=0?8:5.5,0,TAU);c.fillStyle=q.col;c.fill();c.lineWidth=2;c.strokeStyle=q.pl>=0?'#fff':'#06070c';c.stroke()}c.restore()}
  if(this.me.some(m=>m.bo)){c.strokeStyle='#dff3ff';for(let i=0;i<16;i++){const a=rnd(TAU),r=rnd(760,470);c.globalAlpha=rnd(.35,.1);c.lineWidth=rnd(3,1);c.beginPath();c.moveTo(TW/2+Math.cos(a)*r,TH/2+Math.sin(a)*r*.7);c.lineTo(TW/2+Math.cos(a)*(r+rnd(190,80)),TH/2+Math.sin(a)*(r+rnd(190,80))*.7);c.stroke()}c.globalAlpha=1}c.setTransform(1,0,0,1,0,0)}
 result(){const o=this.os;this.pos();for(const c of this.C)if(!c.fin){c.est=c.time+(this.L*this.T.len-c.dist)/Math.max(30,this.T.len*this.L/Math.max(1,this.ord[0].fin||this.ord[0].time))}this.tab=true;this.eng?.forEach(e=>e.set(0));this.sq9?.set(0);this.wind?.set(0);o.touch(null);const me=this.me[0],cup=this.cup;let foot='',title=this.tt?(this.newT?'Your best time':'Finished'):this.P>1?(this.me[0].pos<this.me[1].pos?'Player 1':'Player 2')+' wins':me.pos===1?'You win':`You finish ${ord(me.pos)}`;this.newT=0;
  let rows=this.ord.map((c,i)=>[c.name,tm(c.fin||c.est),c,cup?'+'+PTS[i]:'']);if(cup){this.ord.forEach((c,i)=>{const k=c.pl>=0?'me':c.name;cup.p[k]=(cup.p[k]||0)+PTS[i]});foot=`Points: ${Object.entries(cup.p).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>`${k==='me'?'You':esc(k)} ${v}`).join(' · ')}`}
  const last=cup&&cup.n>=3;if(last){const w=Object.entries(cup.p).sort((a,b)=>b[1]-a[1]);const p=w.findIndex(e=>e[0]==='me')+1;title=p===1?'Champion of the county':`${ord(p)} in the cup`;if(p===1){this.b.cups=(this.b.cups|0)+1;o.trophy('race','cup');Book.save()}rows=w.map(([k,v])=>[k==='me'?o.host.name||'You':k,v+' points',{pl:k==='me'?0:-1},''])}
  const pg=o.page(`<h2>${esc(title)}</h2>${foot?`<p class="lead72">${foot}</p>`:''}${this.tt?`<div class="bigt72"><b>${tm(me.fin)}</b><span>Studio time ${tm(ROAD[this.ri].tt)}</span><span>Best lap ${tm(me.best)}</span></div>`:`<ol class="tab72 num">${rows.map(([n,t,c,x],i)=>`<li class="${c.pl>=0?'me':''}"><u>${i+1}</u><b>${esc(n)}</b><em>${x}</em><span>${t}</span></li>`).join('')}</ol>`}<div class="bar72"><button data-k="menu">Main menu</button>${cup?'':'<button data-k="ch">Change car or road</button>'}<button class="big72" data-k="go">${cup?(last?'Done':'Next road'):'Race again'}</button></div>`,{cls:'rc res72',first:'[data-k=go]',on:{go:()=>{if(cup&&last){this.cup=null;return this.out()}if(cup)cup.n++;this.quiet();this.go()},ch:()=>{this.quiet();this.show();this.C=[];this.pick(this.o.mode)},menu:()=>this.out()},back:()=>this.out()})}
 out(){this.cup=null;this.quiet();this.show();this.C=[];this.title()}
 bye(){this.quiet();this.G.clear()}
}
return Game})();
const FOOT72=(()=>{
// CAGE KINGS 5s: five a side in a cage. The walls are part of the game.
const HX=20,HZ=12,GW=2.5,GH=2.1,GD=1.35,BR=.13,TEAM=[
 {n:'Woodley Wanderers',s:'WOO',a:'#1f8f4d',b:'#f4f6f8',c:'#1f8f4d',st:.62},{n:'Mersey Rovers',s:'MER',a:'#c8202c',b:'#c8202c',c:'#c8202c',st:.8},{n:'Salford Steel',s:'SAL',a:'#d9471f',b:'#15171c',c:'#15171c',st:.82},{n:'Bristol Balloons',s:'BRI',a:'#7a3fd0',b:'#ffd34d',c:'#7a3fd0',st:.66},
 {n:'London Pigeons',s:'LON',a:'#8f9aa8',b:'#24324a',c:'#8f9aa8',st:.78},{n:'Bracknell Roundabouts',s:'BRA',a:'#f2b51b',b:'#1d2530',c:'#f2b51b',st:.55},{n:'Reading Biscuits',s:'REA',a:'#2463c9',b:'#f4f6f8',c:'#2463c9',st:.7},{n:'Heathrow Late Arrivals',s:'HEA',a:'#10b3b8',b:'#0d3c4a',c:'#10b3b8',st:.6}];
const NAMES='Okafor,Hughes,Dazza,Singh,Mendes,Tully,Baptiste,Kowalski,Reid,Farouk,Penn,Osei,Doyle,Marsh,Ahmed,Costa,Bell,Nolan,Haque,Finch,Adeyemi,Lunn,Price,Sato'.split(','),SKIN=['#f0c7a4','#d9a57c','#b87d52','#8a5636','#5f3a25'],HAIR=['#1b1512','#3a261a','#6b4526','#b9854a','#15151a','#8f2f1c'];
const VEN=[{n:'Palmer Park',s:'Saturday, two o\'clock',k:'park',p:['#4f8f3b','#5b9c43'],env:{sun:[-.42,.7,.55],sunC:'#fff3d8',sunK:3,hz:'#c9dff0',zn:'#4a8edb',gr:'#5b6a42',fog:.0022,cloud:.5,ex:.85}},
 {n:'The Rooftop',s:'City lights, floodlit',k:'roof',p:['#23408f','#294aa3'],env:{sun:[.35,.85,.5],sunC:'#dfe8ff',sunK:1.75,hz:'#3a2f66',zn:'#0a0d26',gr:'#3a3f66',fog:.003,cloud:.3,night:1,ex:1.25,glow:2.4}},
 {n:'Royal Docks',s:'Sun going down',k:'dock',p:['#a8543a','#b35d41'],env:{sun:[-.75,.34,.4],sunC:'#ffc184',sunK:3.4,hz:'#f2bf98',zn:'#5a6bb0',gr:'#6a5648',fog:.0026,cloud:.55,ex:.9}}];
const SLOT=[[-18.6,0],[-10,0],[-1.5,-7],[-1.5,7],[7.5,0]],tri9=t=>Math.sin(t);
const seg2=(px,pz,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1,t=clamp(((px-ax)*dx+(pz-az)*dz)/l,0,1);return Math.hypot(px-ax-dx*t,pz-az-dz*t)};
function parts(G){const M={},mk=(k,f,n)=>{const b=new Mb;f(b);M[k]=G.mesh(b,n,{one:false,cr:.35})},W='#ffffff',B='#15161a';const lim=(b,r0,r1,l,c,t,mat=9)=>{b.cyl(0,-l,0,r1,r0,l,9,c,mat,t);b.ball(0,0,0,r0,r0,r0,8,c,mat,t);b.ball(0,-l,0,r1,r1,r1,8,c,mat,t)};
 mk('torso',b=>{b.push(0,0,0,0,0,0,.8,1,1.24);b.cyl(0,.0,0,.155,.195,.42,12,W,9,1);b.ball(0,.42,0,.195,.1,.195,12,W,9,1);b.pop();b.box(0,.5,0,.15,.05,.17,'#f3f4f6',9);b.box(.155,.3,.09,.02,.07,.07,'#f3f4f6',9);b.box(-.158,.27,0,.02,.2,.15,'#f3f4f6',9)},14);
 mk('hips',b=>{b.push(0,0,0,0,0,0,.82,1,1.2);b.cyl(0,-.13,0,.17,.158,.2,12,W,9,1);b.pop()},14);mk('sleg',b=>{b.cyl(0,-.27,0,.112,.1,.3,10,W,9,1)},28);mk('thigh',b=>lim(b,.088,.062,.43,W,1),28);
 mk('shin',b=>{lim(b,.062,.046,.4,W,1);b.box(.05,-.445,0,.28,.075,.1,B,0,0,{top:.8});b.box(.05,-.49,0,.27,.02,.095,'#e8eaee')},28);mk('slv',b=>{b.cyl(0,-.17,0,.074,.066,.19,9,W,9,1);b.ball(0,.01,0,.07,.07,.07,8,W,9,1)},28);mk('arm',b=>lim(b,.046,.04,.27,W,1),28);mk('fore',b=>{lim(b,.04,.032,.23,W,1);b.ball(.01,-.28,0,.045,.055,.035,7,W,9,1)},28);
 mk('glove',b=>b.ball(.01,-.28,0,.075,.08,.055,8,'#f4f05a',9),6);mk('head',b=>{b.cyl(0,-.1,0,.055,.055,.12,8,W,9,1);b.ball(0,.1,0,.105,.13,.095,12,W,9,1);b.box(.105,.085,0,.03,.035,.03,W,9,1);for(const z of[-.04,.04])b.box(.094,.12,z,.02,.018,.022,'#1a1614');b.ball(-.005,.09,.097,.02,.03,.012,6,W,9,1);b.ball(-.005,.09,-.097,.02,.03,.012,6,W,9,1)},14);
 mk('hair0',b=>{b.ball(-.018,.135,0,.112,.115,.106,10,W,9,1)},14);mk('hair1',b=>{b.ball(-.02,.16,0,.13,.13,.13,10,W,9,1,{j:.18,flat:1})},14);mk('hair2',b=>{b.ball(-.018,.13,0,.108,.115,.102,10,W,9,1);b.ball(-.13,.16,0,.05,.05,.05,7,W,9,1)},14);
 mk('ball',b=>{b.ball(0,0,0,BR,BR,BR,14,'#f6f7f9',1);for(let i=0;i<12;i++){const y=1-2*(i+.5)/12,a=i*2.399,r=Math.sqrt(1-y*y);b.ball(Math.cos(a)*r*.099,y*.099,Math.sin(a)*r*.099,.036,.036,.036,6,'#14161c',1)}},3);
 {const b=new Mb,n=26;for(let i=0;i<n;i++){const a=i/n*TAU,c=(i+1)/n*TAU,P=(t,r)=>[Math.cos(t)*r,0,Math.sin(t)*r];b.quad(P(a,.52),P(c,.52),P(c,.68),P(a,.68),'#ffffff',3,1)}M.ring=G.mesh(b,5,{one:false,blend:1})}return M}
class Man{constructor(g,t,i,q){Object.assign(this,{g,t,i,x:0,z:0,y:0,vx:0,vz:0,h:t?Math.PI:0,ph:q()*6,sp:0,ki:0,sl:0,dv:0,dd:1,dn:0,ce:0,cd:0,tk:0,st:1,hu:-1,th:q()*.2,tx:0,tz:0,spd:1,name:'',sk:pick(SKIN),hr:pick(HAIR),hs:q()*3|0,gl:0,hold:0,react:0});this.skc=tin(this.sk);this.hrc=tin(this.hr);this.tall=.97+q()*.07}
 get ks(){return this.i===0}}
const tin=h=>[...hex(h).map(v=>v/255),1],LEAN=.16;
class Game{
 constructor(os){this.os=os;this.id='foot';this.b=os.book('foot');this.o={home:0,away:1,ven:0,min:2,skill:1,mode:'match',...(this.b.opt||{})};this.G=os.gl();this.G.sheet(boards());this.t=0;this.men=[];this.fxp=[];this.ready=false;this.side={}}
 start(){this.load(this.o.ven);this.ready=true;this.demo();this.title();this.os.snd.play(TUNES.foot,{v:.8})}
 save(){this.b.opt=this.o;Book.save()}
 load(i){if(this.vi===i&&this.M)return;const G=this.G;G.clear();this.vi=i;this.M=parts(G);this.stadium(VEN[i]);G.env(VEN[i].env)}
 // ---- the ground ----
 stadium(v){const G=this.G,q=seeded(v.k.length*77+5),b=new Mb,L='#f1f4f6';for(let i=0;i<10;i++)b.quad([-HX+i*4,0,-HZ],[-HX+i*4,0,HZ],[-HX+i*4+4,0,HZ],[-HX+i*4+4,0,-HZ],v.p[i%2],v.k==='park'?MA.grass:MA.cloth);const ln=(x,z,w,d)=>b.quad([x-w/2,.012,z-d/2],[x-w/2,.012,z+d/2],[x+w/2,.012,z+d/2],[x+w/2,.012,z-d/2],L);ln(0,0,.1,HZ*2);for(const s of[-1,1]){ln(0,s*(HZ-.12),HX*2-.1,.1);ln(s*(HX-.12),0,.1,HZ*2-.2)}const arc=(cx,cz,r,a0,a1,n)=>{for(let i=0;i<n;i++){const a=lerp(a0,a1,i/n),c=lerp(a0,a1,(i+1)/n),P=(t,k)=>[cx+Math.cos(t)*(r+k),.013,cz+Math.sin(t)*(r+k)];b.quad(P(a,-.05),P(c,-.05),P(c,.05),P(a,.05),L)}};arc(0,0,3,0,TAU,40);arc(0,0,.16,0,TAU,12);arc(-HX,0,5.4,-Math.PI/2,Math.PI/2,28);arc(HX,0,5.4,Math.PI/2,Math.PI*1.5,28);
  // boards with adverts; the cage above them
  const by=1.1;for(const s of[-1,1]){for(let i=0;i<8;i++){const x0=-HX+i*5,x1=x0+5,k=(i+(s>0?3:0))%8,U=[(k%2)*.5,(k>>1)*.25,(k%2)*.5+.5,(k>>1)*.25+.25],z=s*HZ;if(s<0)b.pic([x0,0,z],[x1,0,z],[x1,by,z],[x0,by,z],U);else{b.quad([x1,0,z],[x0,0,z],[x0,by,z],[x1,by,z],'#e9ecf1',MA.paint);b.pic([x0,0,z+.12],[x1,0,z+.12],[x1,by,z+.12],[x0,by,z+.12],U)}}b.box(0,by+.03,s*(HZ+.06),HX*2+.4,.08,.2,'#dfe3ea',MA.metal);b.box(0,by/2,s*(HZ+.06),HX*2+.3,by,.1,'#2b3038');
   for(const z of[-1,1]){const w=HZ-GW,c=z*(GW+w/2);b.box(s*(HX+.06),by/2,c,.12,by,w,'#e9ecf1',MA.paint);b.box(s*(HX+.06),by+.03,c,.2,.08,w,'#dfe3ea',MA.metal)}
   for(const z of[-GW,GW])b.cyl(s*HX,0,z,.06,.06,GH,10,'#ffffff',MA.paint);b.push(s*HX,GH,0,0,0,Math.PI/2);b.cyl(0,-GW-.06,0,.06,.06,GW*2+.12,10,'#ffffff',MA.paint);b.pop()}
  const post=(x,z)=>b.cyl(x,0,z,.05,.05,5.2,8,'#59616e',MA.metal);for(let x=-HX;x<=HX;x+=5)post(x,-HZ-.1);for(const s of[-1,1])for(const z of[-HZ,-7,7,HZ])post(s*(HX+.1),z);for(const y of[5.2]){b.box(0,y,-HZ-.1,HX*2+.2,.07,.07,'#59616e',MA.metal);for(const s of[-1,1])b.box(s*(HX+.1),y,0,.07,.07,HZ*2,'#59616e',MA.metal)}
  // apron and stands
  b.box(0,-.32,0,HX*2+17,.6,HZ*2+19,v.k==='roof'?'#2b2f3c':v.k==='dock'?'#6f6a66':'#8d8a80',MA.earth);const St=(x,z,ya,n,rows)=>{b.push(x,0,z,ya);for(let r=0;r<rows;r++)b.box(0,.25+r*.28,-r*.95,n,.5+r*.56,.95,r%2?'#4a505d':'#575e6c');b.pop();for(let r=0;r<rows;r++)for(let i=0;i<n/.72;i++){if(q()<.16)continue;const a=(i+.5)*.72-n/2,o=-r*.95,c=Math.cos(ya),s=Math.sin(ya);this.fans.push([x+c*a-s*o,.5+r*.56,z+s*a+c*o,ya+Math.PI/2,q()*6,pick([0,0,1,2]),q(),[q(),q(),q()]])}};this.fans=[];St(0,-HZ-2.4,0,38,5);St(-HX-4.4,0,-Math.PI/2,20,4);St(HX+4.4,0,Math.PI/2,20,4);
  this.base=G.mesh(b,1,{still:1,cr:.4});
  // nets, see-through
  const N=new Mb,net=(a,b2,c,d,nu,nv,w=.012,col='#dfe5ee')=>{const P=(u,v)=>[0,1,2].map(k=>lerp(lerp(a[k],b2[k],u),lerp(d[k],c[k],u),v));for(let i=0;i<=nu;i++){const u=i/nu,e=w/Math.hypot(b2[0]-a[0],b2[1]-a[1],b2[2]-a[2]);N.quad(P(u-e,0),P(u+e,0),P(u+e,1),P(u-e,1),col);N.quad(P(u+e,0),P(u-e,0),P(u-e,1),P(u+e,1),col)}for(let i=0;i<=nv;i++){const v=i/nv,e=w/Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]);N.quad(P(0,v-e),P(1,v-e),P(1,v+e),P(0,v+e),col);N.quad(P(0,v+e),P(1,v+e),P(1,v-e),P(0,v-e),col)}};
  net([-HX,1.15,-HZ-.1],[HX,1.15,-HZ-.1],[HX,5.2,-HZ-.1],[-HX,5.2,-HZ-.1],80,9,.009,'#8e97a6');for(const s of[-1,1]){net([s*(HX+.1),1.15,-HZ],[s*(HX+.1),1.15,-GW],[s*(HX+.1),5.2,-GW],[s*(HX+.1),5.2,-HZ],20,9,.009,'#8e97a6');net([s*(HX+.1),1.15,GW],[s*(HX+.1),1.15,HZ],[s*(HX+.1),5.2,HZ],[s*(HX+.1),5.2,GW],20,9,.009,'#8e97a6');net([s*(HX+.1),GH+.05,-GW],[s*(HX+.1),GH+.05,GW],[s*(HX+.1),5.2,GW],[s*(HX+.1),5.2,-GW],9,7,.009,'#8e97a6');const X=s*HX,Y=s*(HX+GD);net([Y,0,-GW],[Y,0,GW],[Y,GH*.8,GW],[Y,GH*.8,-GW],22,9);net([X,GH,-GW],[X,GH,GW],[Y,GH*.8,GW],[Y,GH*.8,-GW],22,7);for(const z of[-GW,GW])net([X,0,z],[Y,0,z],[Y,GH*.8,z],[X,GH,z],7,9)}G.mesh(N,1,{still:1,sh:false});
  const pe=new Mb;pe.box(0,.36,0,.34,.6,.42,'#ffffff',9,1);pe.ball(0,.84,0,.14,.17,.14,7,'#e2b48c',9);this.crowd=G.mesh(pe,this.fans.length,{one:false,sh:false});
  // round about
  const w=new Mb,far=(f,n,r0,r1)=>{for(let i=0;i<n;i++){const a=q()*TAU,r=lerp(r0,r1,q()),x=Math.cos(a)*r,z=Math.sin(a)*r;if(z>14&&Math.abs(x)<60&&z<80)continue;f(x,z)}};if(v.k==='park'){w.quad([-300,-.6,-300],[-300,-.6,300],[300,-.6,300],[300,-.6,-300],'#6f9a45',MA.grass);far((x,z)=>{const h=2.6+q()*1.6,c=pick(['#4f8a34','#5f9a3a','#6f8f3a','#3f7a30']);w.cyl(x,-.6,z,.3,.2,h,7,'#6a5140');w.ball(x,h+1.6,z,2.6,2.3,2.5,9,c,9,0,{j:.28,flat:1});w.ball(x+1.3,h+.7,z+.7,1.7,1.5,1.7,8,mix3(c,'#1d3a14',.25),9,0,{j:.25,flat:1})},90,38,120);for(let i=0;i<14;i++){const x=-98+i*15,c=['#b5654a','#c9b28e','#e4dccb'][i%3];w.box(x,2.2,-92,13,6,8,c);w.box(x,6.4,-92,13.4,2.6,8.6,'#5c4a44',9,0,{top:.1,tx:1});for(const u of[-3.5,0,3.5])for(const y of[.9,3.6])w.box(x+u,y,-87.9,1.5,1.4,.1,'#26313d',2)}}
  else if(v.k==='roof'){far((x,z)=>{const s=12+q()*8,h=-30+q()*44,c=pick(['#2f3446','#262b3d','#3a3f52']);w.box(x,h/2-20,z,s,h+40,s,c);for(let f=0;f<(h+16)/3.4;f++)for(let k=0;k<5;k++)for(let e=0;e<4;e++)if(q()<.36){w.push(x,0,z,0+e*Math.PI/2);const u=(k-2)*s/5.4,y=h-2-f*3.4,d=s/2+.04;w.quad([u-.7,y,d],[u+.7,y,d],[u+.7,y+1.7,d],[u-.7,y+1.7,d],pick(['#ffd993','#ffe9bd','#a9cbff']),MA.glow);w.pop()}if(q()<.6)w.box(x,h+.1,z,s+.3,.3,s+.3,pick(['#ff4bd0','#35d6ff','#ffb03a','#5dff9a']),MA.glow)},85,48,170);for(const s of[-1,1])w.box(0,.5,s*(HZ+9.5),HX*2+17,1.2,.4,'#50566a')}
  else{w.quad([-400,-1.6,-400],[-400,-1.6,400],[400,-1.6,400],[400,-1.6,-400],'#2a4a66',MA.water);w.box(0,-1,-46,150,1.4,54,'#77716b',MA.earth);const C=['#b5432f','#2f6fa3','#d39b2a','#3f7d53','#8a8f97'];for(let i=0;i<26;i++){const x=-62+(i%13)*10,z=-34-(i/13|0)*9,h=1+q()*3|0;for(let k=0;k<h;k++){const c=pick(C);w.box(x,1+k*2.6,z,6.1,2.55,2.45,c);for(let u=-2.6;u<=2.6;u+=.65)w.box(x+u,1+k*2.6,z+1.24,.12,2.3,.08,mix3(c,'#000000',.25))}}for(const x of[-45,38]){const c='#e06a2a';for(const u of[-6,6])for(const z of[-58,-50]){w.box(x+u,12,z,.9,28,.9,c)}w.box(x,25,-54,14,1.6,9,c);w.box(x,27,-34,1.6,1.6,62,c);w.box(x,34,-54,1,18,1,c);w.box(x,23,-26,4,1.4,3,'#e8eaee')}}
  // floodlights
  for(const x of[-24,24])for(const z of[-HZ-8.4,HZ+7]){w.cyl(x,-.4,z,.2,.13,13,8,'#59616e',MA.metal);w.box(x,13,z,2.6,1.3,.4,'#3a3f4a');const s=z<0?1:-1;for(const u of[-.85,0,.85])for(const y of[12.75,13.3])w.box(x+u,y,z+s*.24,.62,.42,.08,'#fff6e0',v.k==='park'?0:MA.glow)}G.mesh(w,1,{still:1,cr:.3});this.lamps=v.k==='park'?[]:[-24,24].flatMap(x=>[-HZ-8.4].map(z=>[x,13,z+.5]))}
 // ---- pages ----
 demo(){this.mode='demo';this.os.touch(null);this.hum=[];this.kick0([TEAM[this.o.home],TEAM[this.o.away]]);this.clock=1e9;this.stopS()}
 title(){const o=this.os,b=this.b;o.clear();o.page(`<div class="ckL"><small>BISCUITTOWN STUDIOS</small><h1>CAGE<br><b>KINGS</b></h1><p>Five a side</p></div><nav class="col72"><button class="big72" data-k="match">Kick off</button><button data-k="cup">The cup</button><button data-k="how">How to play</button><button data-k="quit">Leave the game</button></nav><footer class="ft72">${b.w|0} won · ${b.d|0} drawn · ${b.l|0} lost · ${b.cups|0} cups</footer>`,{cls:'ck ttl72',on:{match:()=>this.setup('match'),cup:()=>this.setup('cup'),how:()=>this.how(),quit:()=>o.quit()},back:()=>o.quit()})}
 how(){const o=this.os,pg=o.page(`<h2>How to play</h2><div class="two72"><div><h3>With the ball</h3><p><kbd>✕</kbd> pass &nbsp; <kbd>□</kbd> hold for power, let go to shoot</p><p><kbd>○</kbd> chip it over them &nbsp; <kbd>△</kbd> quick turn</p><p><kbd>R1</kbd> or <kbd>R2</kbd> sprint</p></div><div><h3>Without it</h3><p><kbd>✕</kbd> change player &nbsp; <kbd>□</kbd> tackle</p><p><kbd>○</kbd> slide in</p></div></div><p class="lead72">Point the stick where the shot should go. The ball never goes out: use the walls.</p><div class="bar72"><button class="big72" data-k="back">Back</button></div>`,{cls:'ck sheet72',on:{back:()=>pg.close()},back:()=>pg.close()})}
 setup(m){const o=this.os,p=this.o;p.mode=m;this.side={};const T=i=>TEAM[i];const kit=i=>`<em class="kit72" style="--a:${T(i).a};--b:${T(i).b}"></em>`,star=s=>'★'.repeat(Math.round(s*5))+`<s>${'★'.repeat(5-Math.round(s*5))}</s>`;const row=(k,t,v,s='')=>`<div class="opt72" tabindex="0" data-k="${k}"><span>${t}</span><i data-d="-1">‹</i><b>${v}</b><i data-d="1">›</i>${s?`<small>${s}</small>`:''}</div>`;
  const L=()=>o.in.pads,lead=()=>pg?.lead||o.lead||'t',cl=()=>{const D=Object.keys(this.side);return D.map(d=>`<div class="pl72" style="--c:${this.side[d]?T(p.away).a:T(p.home).a}"><b>${this.side[d]?T(p.away).s:T(p.home).s}</b><span>${esc(o.devName(d))}</span>${m==='cup'?'':`<button data-k="sd" data-i="${d}">Swap side</button>`}</div>`).join('')};
  const h=()=>`<h2>${m==='cup'?'The cup':'Kick off'}</h2><div class="two72"><div>${row('home',m==='cup'?'Your team':'Home',kit(p.home)+T(p.home).n,star(T(p.home).st))}${m==='cup'?'':row('away','Away',kit(p.away)+T(p.away).n,star(T(p.away).st))}${m==='cup'?'':row('ven','Ground',VEN[p.ven].n,VEN[p.ven].s)}${row('min','Match',p.min+' minutes')}${row('skill','Rivals',['Easy','Fair','Tough'][p.skill])}</div><div class="join72"><h3>On the sofa</h3>${cl()}<div class="pl72 no"><span>${m==='cup'?'A second controller can play on your team: press ✕ on it':'Press ✕ on another controller to join'}</span></div></div></div><div class="bar72"><button data-k="back">Back</button><button class="big72" data-k="go">${m==='cup'?'First round':'Kick off'}</button></div>`;
  let pg;const adj=(k,d)=>{const c=(v,n)=>(v+d+n)%n;if(k==='home'){p.home=c(p.home,8);if(p.home===p.away)p.home=c(p.home,8)}else if(k==='away'){p.away=c(p.away,8);if(p.home===p.away)p.away=c(p.away,8)}else if(k==='ven'){p.ven=c(p.ven,3);this.load(p.ven);this.demo()}else if(k==='min')p.min=[1,2,3,5][c([1,2,3,5].indexOf(p.min),4)];else if(k==='skill')p.skill=c(p.skill,3);if(k==='home'||k==='away')this.kits();this.save();pg.set(h())};
  this.side[o.lead||'t']=0;pg=o.page(h(),{cls:'ck',adj,first:'[data-k=go]',hands:(d,i)=>{if(this.side[d]!==undefined)return false;if(Object.keys(this.side).length>=4)return true;this.side[d]=m==='cup'?0:1;o.snd.ui('tick');pg.set(h());return true},on:{go:()=>{if(m==='cup')this.cup={n:0,L:this.draw16()};this.go()},back:()=>this.title(),sd:e=>{this.side[e.dataset.i]^=1;pg.set(h())}},back:()=>this.title()})}
 draw16(){const L=TEAM.map((t,i)=>i).filter(i=>i!==this.o.home).sort(()=>Math.random()-.5);return L.slice(0,3).sort((a,b)=>TEAM[a].st-TEAM[b].st)}
 kits(){this.tm=[TEAM[this.o.home],TEAM[this.o.away]];this.tint()}
 tint(){const d=(a,b)=>{a=hex(a);b=hex(b);return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])};const[a,b]=this.tm;const cl=d(a.a,b.a)<90;this.kt=[[a.a,a.b,a.c],cl?['#f4f6f8','#1a1d25','#f4f6f8']:[b.a,b.b,b.c]].map(k=>k.map(tin));this.kt.push([tin('#f06ab0'),tin('#1c1d24'),tin('#f06ab0')],[tin('#36c5f0'),tin('#1c1d24'),tin('#36c5f0')])}
 go(){const o=this.os,p=this.o;o.clear();if(this.cup){p.away=this.cup.L[this.cup.n];p.ven=this.cup.n%3}this.load(p.ven);this.stopS();this.mode='match';const D=Object.keys(this.side);if(!D.length)D.push(o.lead||'t');this.hum=D.slice(0,4).map((d,n)=>({n,d,t:this.side[d]|0,m:null,pw:0,hq:new Uint8Array(18),c:['#5dff9a','#4fc3ff','#ffd34d','#ff7ad0'][n]}));o.in.players=this.hum.length===1?[['t','p0','p1','p2','p3']]:this.hum.map(h=>[h.d]);this.kick0([TEAM[p.home],TEAM[p.away]]);this.clock=p.min*60;this.score=[0,0];this.goals=[];this.shots=[0,0];this.poss=[0,0];this.gold=0;this.tab=0;this.over=0;this.cm=this.hum[0].t;
  o.snd.play(TUNES.foot,{v:.28});this.roar=o.snd.loop('noise',{type:'bandpass',f:620,q:.45});this.rv=.05;o.touch({stick:true,b:[{b:2,s:'◎',t:'Shoot',c:'#ff7ab8',big:1},{b:0,s:'→',t:'Pass',c:'#7db7ff'},{b:7,s:'»',t:'Sprint',c:'#5dff9a'},{b:1,s:'⌒',t:'Chip',c:'#ffb060'}]})}
 stopS(){this.roar?.stop();this.roar=null}
 menu(){return[['again','Start again',()=>this.go()],['leave','Main menu',()=>{this.cup=null;this.demo();this.title()}]]}
 pause(on){this.held=on;if(on)this.roar?.set(0)}
 get playing(){return this.mode==='match'&&!this.tab}
 // ---- set the teams out ----
 kick0(tm){const q=Math.random;this.tm=tm;this.tint();const nm=[...NAMES].sort(()=>q()-.5);this.men=[];for(const t of[0,1])for(let i=0;i<5;i++){const m=new Man(this,t,i,q);m.name=nm[t*5+i];this.men.push(m)}this.ball={x:0,y:BR,z:0,vx:0,vy:0,vz:0,own:null,last:null,to:null,cd:0,wall:0,rx:0,rz:0,cu:0};this.score=[0,0];this.rec=[];this.fxp=[];this.place(0)}
 place(t){this.st='wait';this.sT=1.5;const B=this.ball;Object.assign(B,{x:0,y:BR,z:0,vx:0,vy:0,vz:0,own:null,to:null,last:null,wall:0,cu:0,cd:0});for(const m of this.men){const s=m.t?-1:1,p=SLOT[m.i];m.x=s*Math.min(-1.6,p[0]*(m.i===4?1:.8)-(m.i===4?9.2:1));m.z=p[1]*.8*s;if(m.t===t&&m.i===4){m.x=-s*.6*1;m.z=0}m.vx=m.vz=0;m.h=s>0?0:Math.PI;m.sl=m.dv=m.dn=m.ki=m.ce=m.y=0;m.hold=0;m.cd=0;m.tx=m.x;m.tz=m.z}this.ko=t;for(const h of this.hum)this.give(h,this.men.find(m=>m.t===h.t&&m.i===(4-(h.n%4))&&m.hu<0)||this.near(h.t,0,0))}
 give(h,m){if(!m||m.ks)return;if(m.hu>=0&&m.hu!==h.n)return;if(h.m)h.m.hu=-1;h.m=m;m.hu=h.n;h.pw=0;h.sw=.25}
 near(t,x,z,f){let b=null,bd=1e9;for(const m of this.men){if(m.t!==t||m.ks||m.dn>0||f&&!f(m))continue;const d=Math.hypot(m.x-x,m.z-z);if(d<bd){bd=d;b=m}}return b}
 // ---- one step of the match ----
 step(dt){const B=this.ball,S=this.os.snd;this.t+=dt;if(this.st==='wait'){this.sT-=dt;if(this.sT<=0){this.st='play';if(this.mode==='match'){S.tone(2300,'square',.12,.045,2200);S.tone(2300,'square',.28,.045,2150,.17)}const k=this.men.find(m=>m.t===this.ko&&m.i===4);B.own=k;B.last=k}for(const m of this.men)this.anim(m,dt);return}
  if(this.st==='goal'){this.sT-=dt;this.roll(dt);for(const m of this.men){if(m.t===this.gt){const a=this.t*1.6+m.i,s=this.gs,x=m===s?s.x:s.x+Math.cos(a)*1.7,z=m===s?s.z:s.z+Math.sin(a)*1.7;if(m===s){m.tx=Math.sign(B.x||1)*15.5;m.tz=(s.z>0?1:-1)*8.5}else{m.tx=x;m.tz=z}this.walk(m,dt,.85);if(Math.hypot(m.tx-m.x,m.tz-m.z)<2||m!==s)m.ce=1}else{m.tx=SLOT[m.i][0]*(m.t?-1:1)*.6;m.tz=SLOT[m.i][1]*.6;this.walk(m,dt,.3)}this.anim(m,dt)}if(this.sT<=0)this.replay();return}
  if(this.st==='end'){this.sT-=dt;this.roll(dt);for(const m of this.men){m.vx*=.9;m.vz*=.9;m.ce=this.score[m.t]>this.score[1-m.t]?1:0;this.anim(m,dt)}if(this.sT<=0&&!this.tab)this.result();return}
  if(this.mode==='match'){this.clock-=dt;if(B.own)this.poss[B.own.t]+=dt;if(this.clock<=0&&!this.gold){if(this.cup&&this.score[0]===this.score[1]){this.gold=1;this.clock=0;this.say='NEXT GOAL WINS';this.sayT=2.4}else return this.end()}}
  this.who(dt);for(const m of this.men){if(m.hu>=0&&this.mode==='match')this.play(m,this.hum[m.hu],dt);else this.think(m,dt);this.act(m,dt);this.anim(m,dt)}this.apart();this.carry(dt)}
 end(){this.st='end';this.sT=2.6;this.over=1;const S=this.os.snd;for(let i=0;i<3;i++)S.tone(2300,'square',i>1?.6:.16,.05,2150,i*.26);const h=this.cm,w=this.score[h]-this.score[1-h],b=this.b,T=k=>this.os.trophy('foot',k);b[w>0?'w':w<0?'l':'d']=(b[w>0?'w':w<0?'l':'d']|0)+1;if(this.hum.every(q=>q.t===h)){if(w>0){T('win');if(!this.score[1-h])T('clean');if(w>=5)T('big');const l=this.goals.at(-1);if(l&&l.t===h&&l.c<=10&&w===1&&!this.gold)T('late')}}else if(w)T('win');Book.save();if(this.cup&&w>0&&this.cup.n===2){b.cups=(b.cups|0)+1;T('cup');Book.save()}this.rv=.35}
 // who is chasing, who receives
 who(dt){const B=this.ball;for(const h of this.hum){h.sw=Math.max(0,(h.sw||0)-dt);if(!h.m){this.give(h,this.near(h.t,B.x,B.z,m=>m.hu<0))}if(B.own&&B.own.t===h.t&&!B.own.ks&&B.own.hu<0){const mates=this.hum.filter(q=>q.t===h.t);const bst=mates.sort((a,b)=>Math.hypot(a.m.x-B.x,a.m.z-B.z)-Math.hypot(b.m.x-B.x,b.m.z-B.z))[0];if(bst===h)this.give(h,B.own)}else if(B.to&&B.to.t===h.t&&!B.to.ks&&B.to.hu<0&&B.last===h.m&&h.sw<=0)this.give(h,B.to);else if(!B.to&&h.sw<=0&&(!B.own||B.own.t!==h.t)){const n=this.near(h.t,B.x,B.z,m=>m.hu<0);if(n&&h.m!==B.own){const a=Math.hypot(h.m.x-B.x,h.m.z-B.z),b=Math.hypot(n.x-B.x,n.z-B.z);if(a>b+5.5)this.give(h,n)}}}
  for(const t of[0,1]){let b=null,bd=1e9;const lead=B.own?.15:.32;for(const m of this.men){if(m.t!==t||m.ks||m.dn>0)continue;const d=Math.hypot(m.x-B.x-B.vx*lead,m.z-B.z-B.vz*lead)-(m===this['c'+t]?.8:0)-(m.hu>=0?-1.2:0);if(d<bd){bd=d;b=m}}this['c'+t]=b}}
 // a person decides
 play(m,h,dt){const i=this.os.in.get(h.n),H=h.hq,B=this.ball,own=B.own===m;const l=Math.hypot(i.x,i.y);let x=i.x,z=i.y;m.run=(i.b[5]||i.b[7]||i.r2>.3)&&l>.2&&m.st>.02;if(m.sl>0||m.dn>0)return;const sp=(m.run?7.6:5.8)*(own?.97:1);if(l>.14){m.ax=x/Math.max(1,l)*sp;m.az=z/Math.max(1,l)*sp}else m.ax=m.az=0;m.aim=l>.25?Math.atan2(z,x):m.h;
  // help a little to run on to a pass
  if(!own&&B.to===m&&l<.3){const g=this.meet(m);const dx=g[0]-m.x,dz=g[1]-m.z,d=Math.hypot(dx,dz)||1;m.ax=dx/d*Math.min(5.8,d*5);m.az=dz/d*Math.min(5.8,d*5)}
  const bl=Math.hypot(B.x-m.x,B.z-m.z),fr=!B.own&&bl<1.25&&B.y<2;if(own||fr){if(i.b[2]||h.arm){if(i.b[2]){h.arm=1;h.pw=Math.min(1,h.pw+dt*1.35)}else if(h.arm){h.arm=0;this.shoot(m,.18+h.pw*.82,Math.abs(z)>.25?Math.sign(z):0,l>.25?m.aim:null);h.pw=0}}if(H[0])this.pass(m,m.aim);else if(H[1])this.chip(m,m.aim);else if(H[3]&&own&&m.cd<=0){m.h=m.aim+0;m.vx=Math.cos(m.aim)*8.6;m.vz=Math.sin(m.aim)*8.6;m.cd=.7;m.spin=.4;m.safe=.42;this.os.snd.noise(.12,.05,'highpass',2500)}}
  else{if(h.arm&&!i.b[2]){h.arm=0;h.pw=0}if(H[0]&&(!B.to||B.to.t!==m.t)){const n=this.near(m.t,B.x,B.z,q=>q.hu<0);if(n){this.give(h,n);h.sw=.6}}if(H[2]){if(B.to===m||!B.own&&bl<4){h.arm=1;h.pw=.25}else this.tackle(m)}if(H[1])this.slide(m,m.aim)}}
 // ---- the computer decides ----
 think(m,dt){const B=this.ball,s=m.t?-1:1,gx=s*HX,D=[.72,.9,1.06][this.mode==='demo'?1:this.hum.some(h=>h.t===m.t)?1:this.o.skill]*(.9+this.tm[m.t].st*.16);m.D=D;if(m.sl>0||m.dn>0||m.dv>0)return;m.th-=dt;if(m.ks)return this.keeper(m,dt,D);const own=B.own,mine=own&&own.t===m.t;let tx=m.tx,tz=m.tz,k=.8;
  if(own===m){if(m.th<=0){m.th=rnd(.2,.1)/D;const dg=Math.hypot(gx-m.x,m.z),pr=this.press(m),lane=this.lane(m.x,m.z,gx,clamp(m.z*.3,-1.4,1.4),m.t);
    if(dg<6.5||dg<10.5&&lane>.5&&Math.random()<.6*D||dg<14&&lane>.6&&Math.random()<.36*D){return this.shoot(m,clamp(.4+dg*.03+rnd(.15,-.1),.35,.95),Math.random()<.5?1:-1,null,.5+.5*(1.1-D))}
    if(pr<1.8&&Math.random()<.5*D||Math.random()<.07){const r=this.mate(m,null);if(r&&r.s>(pr<1.4?-9:.4))return Math.random()<.14&&r.d>8?this.chip(m,Math.atan2(r.m.z-m.z,r.m.x-m.x)):this.pass(m,Math.atan2(r.m.z-m.z,r.m.x-m.x),r.m)}
    // round the nearest man, towards goal
    let ax=gx-m.x,az=-m.z*.55;const l=Math.hypot(ax,az)||1;ax/=l;az/=l;for(const q of this.men)if(q.t!==m.t){const dx=m.x-q.x,dz=m.z-q.z,d=Math.hypot(dx,dz);if(d<4.2){const w=(4.2-d)/4.2*1.35;ax+=dx/d*w*.55;az+=dz/d*w+(dz>=0?1:-1)*w*.35}}if(Math.abs(m.z)>HZ-1.6)az-=Math.sign(m.z)*.9;const n=Math.hypot(ax,az)||1;m.tx=m.x+ax/n*5;m.tz=m.z+az/n*5}tx=m.tx;tz=m.tz;k=this.press(m)<3&&m.st>.3?1.22:.95}
  else if(!own&&(B.to===m||this['c'+m.t]===m&&(!B.to||B.to.t!==m.t))){const g=this.meet(m);tx=g[0];tz=g[1];k=1.2}
  else if(own&&!mine&&this['c'+m.t]===m){const gd=Math.hypot(-gx-B.x,B.z),lx=(-gx-B.x)/gd,lz=-B.z/gd,d=Math.hypot(m.x-B.x,m.z-B.z),r=d>2.4?.9:.1;tx=B.x+lx*r+own.vx*.12;tz=B.z+lz*r+own.vz*.12;k=d>1.6?1.2:1;if(d<1.15&&m.cd<=0&&Math.random()<dt*2.1*D)this.tackle(m);else if(d<2.6&&d>1.4&&m.cd<=0&&Math.random()<dt*.22*D)this.slide(m,Math.atan2(B.z+own.vz*.25-m.z,B.x+own.vx*.25-m.x))}
  else if(mine||B.to&&B.to.t===m.t){if(m.th<=0){m.th=rnd(.7,.4);const p=SLOT[m.i],bx=clamp(p[0]*s+B.x*.62+s*2.2,-HX+3,HX-2.6),bz=clamp(p[1]+B.z*.1,-HZ+1.6,HZ-1.6);let best=-1e9;for(let i=0;i<6;i++){const x=clamp(bx+rnd(4,-4),-HX+2.5,HX-2.5),z=clamp(bz+rnd(3.4,-3.4),-HZ+1.3,HZ-1.3);let o=9;for(const q of this.men)if(q!==m&&!q.ks)o=Math.min(o,Math.hypot(q.x-x,q.z-z)*(q.t===m.t?1.15:1));const c=Math.min(3,o)*1.1+Math.min(1.5,this.lane(B.x,B.z,x,z,m.t))*1.5+x*s*.05-Math.hypot(x-bx,z-bz)*.13;if(c>best){best=c;m.tx=x;m.tz=z}}}tx=m.tx;tz=m.tz;k=Math.hypot(tx-m.x,tz-m.z)>5?1.1:.72}
  else{const p=SLOT[m.i];let q=null,bd=99;for(const e of this.men)if(e.t!==m.t&&!e.ks&&e!==own){const d=Math.hypot(e.x-(p[0]*s*.8+B.x*.45),e.z-p[1]);if(d<bd){bd=d;q=e}}const bx=clamp(p[0]*s*.72+B.x*.55-s*2.5,-HX+3,HX-5);if(q&&bd<8){tx=lerp(bx,q.x-s*1.5,.6);tz=lerp(p[1]*.6+B.z*.35,q.z*.86+B.z*.1,.7)}else{tx=bx;tz=p[1]*.6+B.z*.35}k=Math.hypot(tx-m.x,tz-m.z)>4?1.12:.8}
  m.tx=tx;m.tz=tz;const dx=tx-m.x,dz=tz-m.z,d=Math.hypot(dx,dz);const v=Math.min(5.9*k*(.93+.07*D)*(own===m?1.04:own&&!mine?.95:1),d*4.2);m.run=k>1.05&&m.st>.05;const w=m.run||k<=1.05?v:Math.min(v,5.4);m.ax=d>.12?dx/d*w:0;m.az=d>.12?dz/d*w:0;m.aim=d>.4?Math.atan2(dz,dx):Math.atan2(B.z-m.z,B.x-m.x)}
 keeper(m,dt,D){if(this.mode==='match'&&!this.hum.some(h=>h.t===m.t))D*=[.62,.8,1][this.o.skill];const B=this.ball,s=m.t?-1:1,gx=-s*HX;if(m.hold>0){m.hold-=dt;m.ax=m.az=0;m.aim=s>0?0:Math.PI;const h=this.hum.find(q=>q.t===m.t),i=h&&this.os.in.get(h.n);if(h&&h.hq[0]&&m.hold<1.1)m.hold=0;if(m.hold<=0){const a=h&&Math.hypot(i.x,i.y)>.3?Math.atan2(i.y,i.x):null,r=this.mate(m,a);const g=r?r.m:this.near(m.t,0,0);this.pass(m,Math.atan2(g.z-m.z,g.x-m.x),g)}return}
  if(B.own===m){m.hold=.7;return}const d=Math.hypot(B.x-gx,B.z)||1,out=clamp(1.1+(d<8?(8-d)*.25:0),.8,2.6);let tx=gx+(B.x-gx)/d*out,tz=clamp(B.z/d*out*1.1,-GW+.2,GW-.2),k=.85;const sp=Math.hypot(B.vx,B.vz);
  if(!B.own&&B.vx*-s>5){const t=(gx-B.x+s*.5)/B.vx,z=B.z+B.vz*t,y=B.y+B.vy*t-4.9*t*t;if(t>0&&t<.62&&Math.abs(z)<GW+.7&&y<GH+.5){m.rt=(m.rt||0)+dt;tz=z;k=1.25;if(m.rt>.25-.09*D&&t<.42){const n=z-m.z;if(Math.abs(n)>.5||y>1.75){m.dv=.75;m.dd=n>=0?1:-1;m.dy=clamp(y,.3,2);const v=clamp(Math.abs(n)/Math.max(.16,t),0,3.7*(.62+.38*D));m.vz=m.dd*v;m.vx*=.3;m.h=s>0?0:Math.PI;m.rt=0;return}}}else m.rt=0}else m.rt=0;
  if(!B.own&&d<5.5&&sp<6&&!(this.men.some(q=>q.t!==m.t&&Math.hypot(q.x-B.x,q.z-B.z)<Math.hypot(m.x-B.x,m.z-B.z)-.6))){tx=B.x;tz=B.z;k=1.15}else if(B.own&&B.own.t!==m.t&&d<4.6){tx=B.x-(B.x-gx)*.25;tz=B.z*.8;k=1.1}
  const dx=tx-m.x,dz=tz-m.z,l=Math.hypot(dx,dz),v=Math.min(5.6*k,l*7);m.ax=l>.05?dx/l*v:0;m.az=l>.05?dz/l*v:0;m.aim=Math.atan2(B.z-m.z,B.x-m.x)}
 press(m){let d=99;for(const q of this.men)if(q.t!==m.t&&!q.ks&&q.dn<=0)d=Math.min(d,Math.hypot(q.x-m.x,q.z-m.z));return d}
 lane(ax,az,bx,bz,t){let d=9;for(const q of this.men)if(q.t!==t&&!q.ks&&q.dn<=0&&Math.hypot(q.x-ax,q.z-az)>.7)d=Math.min(d,seg2(q.x,q.z,ax,az,bx,bz));return d}
 meet(m){const B=this.ball;let x=B.x,z=B.z,vx=B.vx,vz=B.vz;for(let t=0;t<1.6;t+=.1){const d=Math.hypot(x-m.x,z-m.z);if(d<6.6*t+.4&&(B.y<1.2||t>.3))break;x+=vx*.1;z+=vz*.1;vx*=.93;vz*=.93;if(Math.abs(z)>HZ){z=clamp(z,-HZ,HZ);vz*=-.75}if(Math.abs(x)>HX){x=clamp(x,-HX,HX);vx*=-.75}}return[clamp(x,-HX+.4,HX-.4),clamp(z,-HZ+.4,HZ-.4)]}
 mate(m,a){let b=null,s=m.t?-1:1;for(const q of this.men){if(q===m||q.t!==m.t||q.ks||q.dn>0)continue;const dx=q.x-m.x,dz=q.z-m.z,d=Math.hypot(dx,dz);if(d<1.6)continue;let da=0;if(a!==null){da=Math.atan2(dz,dx)-a;da=Math.abs(Math.atan2(Math.sin(da),Math.cos(da)))}const ln=Math.min(1.6,this.lane(m.x,m.z,q.x,q.z,m.t));let op=9;for(const e of this.men)if(e.t!==m.t)op=Math.min(op,Math.hypot(e.x-q.x,e.z-q.z));const c=(a!==null?-da*3.2:dx*s*.14)+ln*(a!==null?.5:1.1)+Math.min(3,op)*(a!==null?.1:.4)-Math.abs(d-8)*.05-(a===null?1.4:0);if(!b||c>b.s)b={m:q,s:c,d}}return b}
 // ---- what a player can do to the ball ----
 hit(m,vx,vy,vz,k){const B=this.ball;B.own=null;B.last=m;B.cd=.16;m.cd=Math.max(m.cd,.3);m.ki=.32;m.hold=0;B.vx=vx;B.vy=vy;B.vz=vz;B.wall=0;const S=this.os.snd;if(this.mode==='match'){S.noise(.07,.1+k*.2,'lowpass',900+k*900,260);S.tone(150+k*40,'sine',.09,.12+k*.2,60)}}
 pass(m,a,to){const r=to?{m:to,d:Math.hypot(to.x-m.x,to.z-m.z)}:this.mate(m,a),B=this.ball;if(!r||!to&&r.s<-6.5){this.hit(m,Math.cos(a)*13,.4,Math.sin(a)*13,.4);B.to=null;m.h=a;return}const q=r.m,v=clamp(7.5+r.d*.8,9,19),t=r.d/v*1.12,x=clamp(q.x+q.vx*t*.8,-HX+.6,HX-.6),z=clamp(q.z+q.vz*t*.8,-HZ+.6,HZ-.6),b=Math.atan2(z-B.z,x-B.x)+(m.hu<0&&!m.ks?rnd(.05,-.05):0);m.h=b;this.hit(m,Math.cos(b)*v,.25,Math.sin(b)*v,.35);B.to=q;B.tt=1.8}
 chip(m,a){const r=this.mate(m,a),B=this.ball,d=r&&r.s>-6?clamp(r.d+1.2,5,20):11;if(r&&r.s>-6)a=Math.atan2(r.m.z+r.m.vz*.7-m.z,r.m.x+r.m.vx*.7-m.x);const vy=4.4+d*.13,T=2*vy/9.8,v=d/T*.86;m.h=a;this.hit(m,Math.cos(a)*v,vy,Math.sin(a)*v,.45);B.to=r&&r.s>-6?r.m:null;B.tt=2.2}
 shoot(m,p,side,aim,err=.35){const B=this.ball,s=m.t?-1:1,gx=s*(HX+.1);let tz=side?side*(GW-.45):clamp(m.z*.12,-1,1)*(m.z>0?-1:1);const d=Math.hypot(gx-B.x,tz-B.z);let a=Math.atan2(tz-B.z,gx-B.x);if(aim!==null){let q=aim-a;q=Math.atan2(Math.sin(q),Math.cos(q));if(Math.abs(q)>1.25)a=aim}const v=17+17*p,t=d/v,hy=clamp(.25+p*1.75+(p>.86?(p-.86)*8:0),.2,3.2),wob=err*.07*(1+Math.max(0,2-this.press(m))*.5)*(.6+p);a+=rnd(wob,-wob);const vy=Math.max(0,(hy-B.y+4.9*t*t)/t*.92);m.h=a;this.hit(m,Math.cos(a)*v,vy,Math.sin(a)*v,p);B.to=null;B.shot=m;B.cu=side*(p>.4?1.6:0)*s*-1*0;if(d<17)this.shots[m.t]++;this.rv=Math.max(this.rv||0,.16)}
 tackle(m){if(m.cd>0)return;m.cd=.55;m.tk=.26;m.ki=.24}
 slide(m,a){if(m.cd>0)return;m.cd=1.15;m.sl=.62;m.h=a;m.vx=Math.cos(a)*9.2;m.vz=Math.sin(a)*9.2;if(this.mode==='match')this.os.snd.noise(.4,.09,'bandpass',1500,500,.7)}
 act(m,dt){const B=this.ball;m.cd=Math.max(0,m.cd-dt);m.lost=Math.max(0,(m.lost||0)-dt);m.ki=Math.max(0,m.ki-dt);m.tk=Math.max(0,m.tk-dt);m.safe=Math.max(0,(m.safe||0)-dt);m.dn=Math.max(0,m.dn-dt);if(m.dv>0){m.dv-=dt;m.vz*=1-dt*1.4;const u=1-m.dv/.75;m.y=Math.max(0,Math.sin(Math.min(1,u*1.5)*Math.PI)*Math.max(0,m.dy-.7)*.9);if(m.dv<=0){m.y=0;m.cd=.2}}else if(m.sl>0){m.sl-=dt;const f=1-dt*2.6;m.vx*=f;m.vz*=f}else if(m.dn>0){m.vx*=1-dt*7;m.vz*=1-dt*7}else{const g=B.own===m?19:25,dx=(m.ax||0)-m.vx,dz=(m.az||0)-m.vz,l=Math.hypot(dx,dz),k=Math.min(1,g*dt/(l||1));m.vx+=dx*k;m.vz+=dz*k;const sp=Math.hypot(m.vx,m.vz);const a=sp>.7&&!m.ks?Math.atan2(m.vz,m.vx):(m.aim??m.h);let q=a-m.h;q=Math.atan2(Math.sin(q),Math.cos(q));m.h+=q*Math.min(1,dt*(B.own===m?13:11));m.st=clamp(m.st+(m.run?-dt*.2:dt*.13),0,1)}
  if(m.spin>0){m.spin-=dt}m.x+=m.vx*dt;m.z+=m.vz*dt;const w=.42;m.z=clamp(m.z,-HZ+w,HZ-w);if(!(m.ks&&Math.abs(m.z)<GW-.2))m.x=clamp(m.x,-HX+w,HX-w);else m.x=clamp(m.x,-HX-.1,HX+.1);
  // slides and tackles reach the ball
  const o=B.own;if(o&&o.t!==m.t&&!(o.ks&&o.hold>0)&&!(o.safe>0)){const d=Math.hypot(B.x-m.x,B.z-m.z);if(m.sl>.1&&d<.95){this.lose(o,m,1)}else if(m.tk>0&&d<1.12){const f=Math.cos(Math.atan2(B.z-m.z,B.x-m.x)-m.h);if(Math.random()<dt*(m.hu>=0?7+f*5:3+f*3)*(m.D||1)){m.tk=0;this.lose(o,m,0)}}}
  if(m.sl>.1)for(const q of this.men)if(q.t!==m.t&&q.dn<=0&&!q.ks&&Math.hypot(q.x-m.x-Math.cos(m.h)*.6,q.z-m.z-Math.sin(m.h)*.6)<.62&&!(q.safe>0)){q.dn=.95;q.fa=m.h;q.vx+=m.vx*.35;q.vz+=m.vz*.35;if(B.own===q)this.lose(q,m,1);this.bump(q)}}
 bump(q){if(this.mode==='match'){this.os.snd.noise(.12,.13,'lowpass',500,120);if(q.hu>=0)this.os.in.rumble(q.hu,.6,140)}}
 lose(o,m,hard){const B=this.ball;B.own=null;B.last=m;B.to=null;o.cd=.45;o.lost=.55;B.cd=hard?.12:.02;const a=m.h+rnd(.6,-.6),v=hard?rnd(7,4):rnd(2.6,1.4);B.vx=Math.cos(a)*v+m.vx*.3;B.vz=Math.sin(a)*v+m.vz*.3;B.vy=hard?1:0;if(this.mode==='match'){this.os.snd.noise(.05,.14,'lowpass',1100,300);if(o.hu>=0)this.os.in.rumble(o.hu,.45,90)}}
 apart(){const M=this.men;for(let i=0;i<10;i++)for(let j=i+1;j<10;j++){const a=M[i],b=M[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.01,r=.62;if(d<r&&a.dv<=0&&b.dv<=0&&a.sl<=0&&b.sl<=0){const k=(r-d)/2/d;a.x-=dx*k;a.z-=dz*k;b.x+=dx*k;b.z+=dz*k}}}
 // the ball: carried, or free
 carry(dt){const B=this.ball;B.cd=Math.max(0,B.cd-dt);if(B.to){B.tt-=dt;if(B.tt<=0)B.to=null}const o=B.own;if(o){if(o.dn>0||o.sl>0){B.own=null;return}if(o.ks){B.x=o.x+Math.cos(o.h)*.32;B.z=o.z+Math.sin(o.h)*.32;B.y=1.05;B.vx=B.vy=B.vz=0;return}const sp=Math.hypot(o.vx,o.vz),f=.5+sp*.055+Math.max(0,Math.sin(o.ph*1))*sp*.045,sd=o.spin>0?Math.sin(o.spin*16)*.3:.08,x=clamp(o.x+Math.cos(o.h)*f-Math.sin(o.h)*sd,-HX+BR,HX-BR),z=clamp(o.z+Math.sin(o.h)*f+Math.cos(o.h)*sd,-HZ+BR,HZ-BR),k=Math.min(1,dt*16),nx=lerp(B.x,x,k),nz=lerp(B.z,z,k);B.vx=o.vx;B.vz=o.vz;B.vy=0;this.spin(nx-B.x,nz-B.z);B.x=nx;B.z=nz;B.y=lerp(B.y,BR,Math.min(1,dt*14));return}
  this.roll(dt);if(this.st!=='play')return;
  // somebody gets to it
  let g=null,gd=1e9;const v=Math.hypot(B.vx,B.vz,B.vy);for(const m of this.men){if(m.dn>0||m.lost>0||m===B.last&&B.cd>0||m.cd>.32&&m===B.last)continue;const d=Math.hypot(m.x-B.x,m.z-B.z);if(m.ks&&Math.abs(m.x)>HX-6){const r=m.dv>0?.58:.6,zz=m.dv>0?Math.abs(B.z-(m.z+m.dd*Math.min(.75,(.75-m.dv)*3.4))):Math.abs(B.z-m.z),xx=Math.abs(B.x-m.x);if(xx<.75&&zz<r&&B.y<(m.dv>0?Math.max(1.2,m.dy+.75):2.15)&&!(B.last&&B.last.t===m.t&&!B.shot)){this.save(m,v);return}continue}const op=B.last&&B.last.t!==m.t,r=(B.to===m?1.05:op?v>12?.36:v>8?.48:.62:.7)+(m.sl>0?.25:0);if(d<r&&B.y<1.15&&d<gd){gd=d;g=m}}
  if(g){if(v>16&&B.to!==g&&g.sl<=0){const nx=B.x-g.x,nz=B.z-g.z,l=Math.hypot(nx,nz)||1,k=(B.vx*nx+B.vz*nz)/l;if(k<0){B.vx=(B.vx-1.5*k*nx/l)*.45;B.vz=(B.vz-1.5*k*nz/l)*.45;B.vy=Math.abs(B.vy)*.4+1.2;B.last=g;B.cd=.1;this.os.snd.noise(.06,.1,'lowpass',800,240)}return}if(g.sl>0){this.lose(g,g,1);return}B.own=g;B.last=g;B.to=null;B.shot=null;g.safe=Math.max(g.safe||0,.3);if(g.hu>=0){this.hum[g.hu].arm&&(this.hum[g.hu].pw=Math.max(.25,this.hum[g.hu].pw))}}}
 save(m,v){const B=this.ball,hold=v<13+rnd(9)*(m.D||1);this.rv=.3;if(this.mode==='match')this.os.snd.noise(.09,.2,'lowpass',700,200);if(hold){B.own=m;B.last=m;B.to=null;m.hold=1.25;if(this.mode==='match'&&v>12){this.say='SAVED';this.sayT=1}}else{const s=m.t?-1:1;B.vx=s*rnd(8,4);B.vz=(B.z>m.z?1:-1)*rnd(8,3);B.vy=rnd(4,1.5);B.last=m;B.cd=.25;m.cd=.4;if(this.mode==='match'){this.say='WHAT A SAVE';this.sayT=1.2}}B.shot=null}
 spin(dx,dz){const B=this.ball;B.rx+=dx/BR;B.rz+=dz/BR}
 roll(dt){const B=this.ball,n=Math.max(1,Math.ceil(Math.hypot(B.vx,B.vz)*dt/.18)),h=dt/n;for(let i=0;i<n;i++){B.x+=B.vx*h;B.y+=B.vy*h;B.z+=B.vz*h;this.spin(B.vx*h,B.vz*h);if(B.y<=BR){B.y=BR;if(B.vy<-1.2){if(this.mode==='match'&&B.vy<-2.5)this.os.snd.tone(170,'sine',.05,Math.min(.14,-B.vy*.02),80);B.vy*=-.6;B.vx*=.94;B.vz*=.94}else B.vy=0;const f=Math.exp(-h*.82);B.vx*=f;B.vz*=f}else B.vy-=9.8*h;
   const inG=Math.abs(B.x)>HX;if(inG&&this.st!=='play'||inG&&Math.abs(B.z)<GW){const X=HX+GD-.1;if(Math.abs(B.x)>X){B.x=Math.sign(B.x)*X;B.vx*=-.12;B.vz*=.4}if(Math.abs(B.z)>GW-.12){B.z=Math.sign(B.z)*(GW-.12);B.vz*=-.2}if(B.y>GH-.2){B.y=GH-.2;B.vy=-Math.abs(B.vy)*.2}if(this.st==='play'&&Math.abs(B.x)>HX+BR)return this.goal();continue}
   if(Math.abs(B.z)>HZ-BR){B.z=Math.sign(B.z)*(HZ-BR);this.clank(Math.abs(B.vz),B.y);B.vz*=B.y<1.2?-.8:-.38;B.wall=1}
   if(Math.abs(B.x)>HX-BR){const s=Math.sign(B.x),w=Math.abs(B.z),y=B.y;if(w<GW-.07&&y<GH-.07)continue;const post=w<GW+.18&&y<GH+.18&&(w>GW-.12||y>GH-.12);B.x=s*(HX-BR);this.clank(Math.abs(B.vx)*(post?1.6:1),post?0:y,post);if(post&&this.mode==='match'&&Math.abs(B.vx)>7){this.say=w>GW-.12?'OFF THE POST':'OFF THE BAR';this.sayT=1.1;this.rv=.35}B.vx*=post?-.62:y<1.2?-.76:-.35;if(post)B.vz+=rnd(3,-3);B.wall=1}
   if(B.y>5.1){B.y=5.1;B.vy*=-.2}}}
 clank(v,y,post){if(this.mode!=='match'||v<2)return;const S=this.os.snd,k=Math.min(1,v/22);if(post){S.tone(880,'triangle',.5,.18*k+.05,860);S.tone(1333,'sine',.6,.1*k+.03)}else if(y<1.2){S.noise(.12,.2*k+.03,'lowpass',620,170);S.tone(110,'square',.05,.06*k,70)}else{S.noise(.2,.12*k,'highpass',3000,1800);S.tone(2100,'triangle',.12,.02*k)}}
 goal(){const B=this.ball,t=B.x>0?0:1;let m=B.last&&B.last.t===t?B.last:null;if(!m&&B.shot&&B.shot.t===t)m=B.shot;const og=!m;if(!m)m=this.near(t,B.x,B.z);this.st='goal';this.sT=2.7;this.gt=t;this.gs=m;B.own=null;B.to=null;for(const q of this.men)q.hold=0;if(this.mode!=='match'){this.sT=1.6;this.score[t]++;return}this.score[t]++;m.gl+=og?0:1;this.goals.push({t,n:m.name,c:this.clock,og});this.say='GOAL';this.sub=og?'Own goal':m.name+(m.gl>1?` · ${m.gl===2?'his second'.replace('his','a'):m.gl+' now'}`:'');this.sayT=2.6;this.big=1;this.rv=1;const S=this.os.snd;S.noise(.25,.16,'highpass',2600,1500);S.noise(2.4,.3,'bandpass',900,620,.5,0,{a:.12});[392,523,659].forEach((f,i)=>S.tone(f,'square',.16,.05,0,.1+i*.11,{wet:.4}));this.os.glow(this.tm[t].a);const h=this.cm;if(m.hu>=0||t===h&&this.hum.every(q=>q.t===h)&&!og){this.os.trophy('foot','goal');if(B.wall)this.os.trophy('foot','wall');if(m.gl>=3)this.os.trophy('foot','hat')}for(const q of this.hum)this.os.in.rumble(q.n,q.t===t?.9:.35,q.t===t?420:160)}
 replay(){this.big=0;if(this.mode==='match'&&this.rec.length>60&&!this.skipR){this.st='replay';this.rp=Math.max(0,this.rec.length-150);this.rq=1;return}this.next()}
 next(){this.st='wait';if(this.gold)return this.end();this.rec=[];if(this.clock<=0&&this.mode==='match'&&!this.gold)return this.end();this.place(1-this.gt)}
 walk(m,dt,k){const dx=m.tx-m.x,dz=m.tz-m.z,d=Math.hypot(dx,dz)||1,v=Math.min(6.4*k,d*3);m.vx=lerp(m.vx,dx/d*v,Math.min(1,dt*6));m.vz=lerp(m.vz,dz/d*v,Math.min(1,dt*6));m.x+=m.vx*dt;m.z+=m.vz*dt;if(v>.6){let q=Math.atan2(m.vz,m.vx)-m.h;m.h+=Math.atan2(Math.sin(q),Math.cos(q))*Math.min(1,dt*9)}m.sl=m.dv=m.dn=m.y=0;m.z=clamp(m.z,-HZ+.4,HZ-.4);m.x=clamp(m.x,-HX+.4,HX-.4)}
 anim(m,dt){const s=Math.hypot(m.vx,m.vz);m.sp+=(s-m.sp)*Math.min(1,dt*10);m.ph+=dt*(3.2+m.sp*2.05)*(m.sp>.4?1:.4)}
 // ---- pictures ----
 body(m){const G=this.G,M=this.M,K=this.kt[m.ks?m.t+2:m.t],sh=K[0],so=K[1],sc=K[2],r=Math.min(1,m.sp/7),mv=smooth(.3,1.6,m.sp),p=m.ph,S=Math.sin(p),C=Math.cos(p),T=this.t;let hy=.9*m.tall,lean=-r*.2,roll=0,ya=m.h,x=m.x,z=m.z,y=m.y||0,L=[0,0],Kn=[.1,.1],A=[0,0],E=[.45,.45],Ab=[.1,.1],tw=0;
  L=[S*(.22+.62*r)*mv+.02,-S*(.22+.62*r)*mv+.02];Kn=[.12+Math.max(0,-C)*(0.35+1.25*r)*mv,.12+Math.max(0,C)*(.35+1.25*r)*mv];A=[-S*(.2+.7*r)*mv,S*(.2+.7*r)*mv];E=[.35+1.05*r,.35+1.05*r];hy+=Math.abs(C)*.05*r*mv-.03*r;tw=S*.14*r;if(mv<.5){hy-=.03+Math.sin(T*2.4+m.i)*.008;Kn=[.22,.22];L=[.1,.1];Ab=[.18,.18]}
  if(m.ks&&m.hold<=0&&mv<.8){Ab=[.5,.5];A=[.35,.35];E=[.8,.8];hy-=.1;L=[.32,.32];Kn=[.55,.55];lean=-.28}if(this.ball.own===m&&m.ks){A=[.95,.95];E=[.95,.95];Ab=[-.12,-.12]}
  if(m.ki>0){const u=1-m.ki/.32,k=u<.3?-lerp(0,.9,u/.3):lerp(-.9,1.25,Math.min(1,(u-.3)/.35))*(u>.75?1-(u-.75)*2.4:1);L[1]=k;Kn[1]=u<.35?1.35:.12;L[0]=.05;Kn[0]=.25;lean=-.05+k*.12;A=[.7,-.6];Ab=[.45,.45];tw=-.25}
  if(m.sl>0||m.dn>0&&m.dn>.35&&m.sl<=0&&!m.fa){const k=smooth(0,.12,.62-m.sl)*smooth(0,.14,m.sl);hy=lerp(hy,.24,k);lean=lerp(lean,.95,k);L[1]=lerp(L[1],1.5,k);Kn[1]=lerp(Kn[1],.05,k);L[0]=lerp(L[0],1.1,k);Kn[0]=lerp(Kn[0],1.5,k);A=[lerp(A[0],-1.1,k),lerp(A[1],-.5,k)]}
  if(m.dn>0&&m.fa!==undefined){const k=smooth(.95,.72,m.dn)*smooth(0,.3,m.dn);hy=lerp(hy,.2,k);lean=lerp(lean,-1.45,k);A=[lerp(A[0],1.9,k),lerp(A[1],2.3,k)];L=[lerp(L[0],-.1,k),lerp(L[1],.12,k)]}else if(m.dn<=0)m.fa=undefined;
  if(m.dv>0){const u=1-m.dv/.75,k=smooth(0,.22,u)*smooth(1,.86,u);roll=m.dd*1.35*k*(Math.cos(m.h)>=0?1:-1);hy=lerp(hy,.55+(m.y||0),k)-(m.y||0)*k*0;hy=lerp(hy,Math.max(.2,hy-u*.28),k);A=[lerp(A[0],2.9,k),lerp(A[1],2.9,k)];Ab=[.15,.15];E=[.1,.1];L=[lerp(L[0],.35,k),lerp(L[1],-.15,k)];Kn=[.9*k,.2]}
  if(m.ce){const j=Math.abs(Math.sin(T*6+m.i*1.7));y+=j*.32;A=[2.7,2.7];Ab=[.35,.35];E=[.2+j*.3,.2+j*.3];lean=.05;if(m.sp<1){L=[.1+j*.2,.1+j*.2];Kn=[.3+j*.6,.3+j*.6]}}
  const c=m.tall,B=M4.trs(x,y+hy,z,ya,lean*.35,roll,c),B2=M4.mul(B,M4.trs(0,.05,0,tw,lean*.65));G.put(M.hips,B,so);G.put(M.torso,B2,sh);G.put(M.head,M4.mul(B2,M4.trs(.01,.6,0,-tw*.6,-lean*.6)),m.skc);G.put(M['hair'+m.hs],M4.mul(B2,M4.trs(.01,.6,0,-tw*.6,-lean*.6)),m.hrc);
  for(const s of[0,1]){const q=s?1:-1,TH=M4.mul(B,M4.trs(0,-.06,q*.095,0,L[s]-lean*.2));G.put(M.sleg,TH,so);G.put(M.thigh,TH,m.skc);G.put(M.shin,M4.mul(TH,M4.trs(0,-.43,0,0,-Kn[s])),sc);const AR=M4.mul(B2,M4.trs(0,.44,q*.235,0,A[s],q*-Ab[s]*-1));G.put(M.slv,AR,sh);G.put(M.arm,AR,m.skc);const F=M4.mul(AR,M4.trs(0,-.27,0,0,E[s]));G.put(M.fore,F,m.skc);if(m.ks)G.put(M.glove,F)}}
 snap(){const a=[];for(const m of this.men)a.push(m.x,m.z,m.h,m.ph,m.sp,m.ki,m.sl,m.dv,m.dd,m.dn,m.y,m.ce,m.hold);const B=this.ball;a.push(B.x,B.y,B.z,B.rx,B.rz);return Float32Array.from(a)}
 pose(f){let k=0;for(const m of this.men){for(const n of['x','z','h','ph','sp','ki','sl','dv','dd','dn','y','ce','hold'])m[n]=f[k++]}const B=this.ball;B.x=f[k++];B.y=f[k++];B.z=f[k++];B.rx=f[k++];B.rz=f[k++]}
 frame(dt){this.t+=this.st==='replay'?dt:0;const live=!this.held&&!this.tab;this.rv=lerp(this.rv||0,this.st==='play'?.05+.06*smooth(8,18,Math.abs(this.ball.x)):.08,Math.min(1,dt*.8));if(live)this.roar?.set(this.rv*.42,0,560+this.rv*500);
  if(live&&this.st==='replay'){this.rq-=0;const f=this.rec[Math.min(this.rec.length-1,this.rp|0)];if(f)this.pose(f);const nr=this.rec.length-this.rp;this.rp+=dt*60*(nr<115&&nr>62?.36:.8);const sk=this.hum.some(h=>{const i=this.os.in.get(h.n);return i.hit[0]||i.hit[2]||i.hit[9]});if(this.rp>=this.rec.length-1||sk){this.next()}}
  else if(live){for(const h of this.hum){const i=this.os.in.get(h.n);for(let b=0;b<18;b++)if(i.hit[b])h.hq[b]=1}this.acc=(this.acc||0)+Math.min(.05,dt);let n=0;const H=1/60;while(this.acc>=H&&n<3){this.acc-=H;n++;this.step(H);if(this.mode==='match'&&(this.st==='play'||this.st==='goal'&&this.sT>1.7)){this.rec.push(this.snap());if(this.rec.length>300)this.rec.shift()}for(const h of this.hum)h.hq.fill(0)}}
  this.draw(dt);this.hud(dt)}
 draw(dt){const G=this.G,M=this.M,B=this.ball;for(const k in M)M[k].c=0;for(const m of this.men)this.body(m);{const R=M4.mul(M4.trs(B.x,B.y,B.z,0,-B.rx),M4.trs(0,0,0,0,0,B.rz));G.put(M.ball,R)}
  if(this.mode==='match'&&this.st!=='replay')for(const h of this.hum)if(h.m){const c=tin(h.c);G.put(M.ring,M4.trs(h.m.x,.03,h.m.z,0,0,0,1),[c[0],c[1],c[2],.95])}const m=this.crowd,T=this.t;m.c=0;const up=this.st==='goal'?1:clamp((this.rv||0)*1.1,.06,.5),col=[this.kt[0][0],this.kt[1][0]];for(const f of this.fans){const j=Math.max(0,Math.sin(T*(4+f[6]*3)+f[4]))*(this.st==='goal'&&f[5]<2&&f[5]!==this.gt?.03:.42*up);G.put(m,M4.trs(f[0],f[1]+j,f[2],f[3]),f[5]<2?col[f[5]]:[f[7][0],f[7][1],f[7][2],1])}
  G.add=[];G.puff=[];for(const l of this.lamps)G.add.push([l[0],l[1],l[2],3.4,1,.93,.8,.55],[l[0],l[1],l[2],1.2,1.4,1.3,1.1,.8]);
  let cam;const cx=this.cx=lerp(this.cx??B.x,clamp(B.x*.86,-12.5,12.5),Math.min(1,(dt||.016)*3.2)),cz=this.cz=lerp(this.cz??B.z,clamp(B.z*.35,-3,3),Math.min(1,(dt||.016)*2.6));if(this.st==='replay'){const s=Math.sign(this.rec.at(-1)[130])||1,u=this.rp/this.rec.length;cam=this.score.reduce((a,b)=>a+b)%2?{e:[s*(HX+4.6),3.3,4.6],t:[lerp(B.x,s*HX,.35),.9,B.z*.6],fov:46}:{e:[B.x-s*7.5,2.5,B.z*.5+5.4],t:[lerp(B.x,s*HX,.4),1,B.z*.7],fov:48}}else if(this.st==='goal'&&this.mode==='match'&&this.sT<2){const g=this.gs;cam={e:[g.x-Math.sign(g.x)*5.5,1.9,g.z+(g.z>7?-1:1)*4.4],t:[g.x,1.1,g.z],fov:44}}else if(this.mode==='demo'){const a=.55+Math.sin(T*.06)*.4;cam={e:[Math.sin(a)*21,6.4,Math.cos(a)*20.5],t:[cx*.4,.6,-1],fov:42}}else cam={e:[cx*.92,11.2,HZ+10+cz*.4],t:[cx,.2,cz*.8-.5],fov:37};
  if(cam.e[2]<HZ+1&&Math.abs(cam.e[0])<HX+1)cam.e[2]=clamp(cam.e[2],-HZ+.6,HZ+9);this.G.shadow(cx,0,cz-1,this.mode==='demo'||this.st==='replay'?24:21);for(let i=0;i<4;i++)G.lamp(i,[0,0,0],[1,0,0],0,0);G.view(cam,[0,0,1,1],T)}
 hud(dt){const o=this.os,c=o.g2,k=o.k;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,o.W,o.H);if(this.mode!=='match'||this.tab)return;c.setTransform(k,0,0,k,0,0);c.lineJoin='round';const T=(t,x,y,s,col='#fff',al='center',w=.14)=>{c.font=`italic 800 ${s}px RG,sans-serif`;c.textAlign=al;c.lineWidth=s*w;c.strokeStyle='#06070cd8';if(w)c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y)},box=(x,y,w,h,f,r=6)=>{c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
  // the score
  const X=TW/2,W=[...this.score];box(X-216,24,432,58,'#0a0d14e0',12);for(const t of[0,1]){const s=t?1:-1;box(X+s*208-(t?10:0),32,10,42,this.tm[t].a,4);T(this.tm[t].s,X+s*145,66,38,'#fff','center',0);T(String(W[t]),X+s*76,67,44,'#ffd34d','center',0)}const cl=Math.max(0,Math.ceil(this.clock));T(this.gold?'+':`${cl/60|0}:${String(cl%60).padStart(2,'0')}`,X,65,32,this.clock<10.5&&!this.gold&&this.t%.6<.3?'#ff5d6c':'#fff','center',0);
  if(this.st==='replay'){T('REPLAY',74,TH-60,46,'#fff','left');T('✕ skip',74,TH-28,22,'#c6cede','left');return}
  for(const h of this.hum){const m=h.m;if(!m)continue;const p=this.G.at([m.x,2.02,m.z]);if(!p)continue;const[x,y]=p;c.fillStyle=h.c;c.strokeStyle='#06070cd8';c.lineWidth=4;c.beginPath();c.moveTo(x-11,y-12);c.lineTo(x+11,y-12);c.lineTo(x,y+2);c.closePath();c.stroke();c.fill();T((this.hum.length>1?`P${h.n+1} `:'')+m.name,x,y-20,20,'#fff');if(h.arm){box(x-46,y-60,92,14,'#06070cd0',5);const q=clamp(h.pw,0,1);box(x-43,y-57,86*q,8,q>.86?'#ff4b5c':q>.55?'#ffd34d':'#5dff9a',3)}else if(m.run||m.st<.95){box(x-26,y-46,52,7,'#06070cb0',3);box(x-25,y-45,50*m.st,5,'#9fe6ff',2)}}
  // radar
  {const w=196,h=w*HZ/HX,x=X-w/2,y=TH-h-22,B=this.ball;box(x-6,y-6,w+12,h+12,'#0a0d1488',10);c.strokeStyle='#ffffff66';c.lineWidth=1.5;c.strokeRect(x,y,w,h);c.beginPath();c.moveTo(X,y);c.lineTo(X,y+h);c.stroke();const P=(a,b)=>[X+a/HX*w/2,y+h/2+b/HZ*h/2];for(const m of this.men){const[a,b]=P(m.x,m.z);c.beginPath();c.arc(a,b,m.hu>=0?6.5:4.6,0,TAU);const k=this.kt[m.t][0];c.fillStyle=`rgb(${k[0]*255|0},${k[1]*255|0},${k[2]*255|0})`;c.fill();c.lineWidth=m.hu>=0?2.5:1;c.strokeStyle=m.hu>=0?'#fff':'#06070c';c.stroke()}const[a,b]=P(B.x,B.z);c.beginPath();c.arc(a,b,3.6,0,TAU);c.fillStyle='#fff';c.fill()}
  if(this.sayT>0){this.sayT-=dt;const u=clamp(this.sayT*3,0,1);c.globalAlpha=u;if(this.big){T(this.say,X,TH*.45,210,'#fff','center',.1);T(this.sub,X,TH*.56,54,'#ffd34d')}else T(this.say,X,TH*.26,64,'#fff');c.globalAlpha=1}
  if(this.st==='wait'&&this.sT>.2&&!this.goals.length)T(this.cup?['ROUND ONE','SEMI-FINAL','THE FINAL'][this.cup.n]:VEN[this.vi].n.toUpperCase(),X,TH*.36,86);if(this.st==='end')T('FULL TIME',X,TH*.42,130);c.setTransform(1,0,0,1,0,0)}
 result(){this.tab=1;this.roar?.set(0);const o=this.os,h=this.cm,w=this.score[h]-this.score[1-h],cup=this.cup,duo=!this.hum.every(q=>q.t===h);o.touch(null);const pc=Math.round(100*this.poss[0]/Math.max(1,this.poss[0]+this.poss[1])),gl=t=>this.goals.filter(g=>g.t===t).map(g=>{const m=Math.floor((this.o.min*60-g.c)/60)+1;return`<li>${esc(g.og?'Own goal':g.n)} <u>${this.gold&&g===this.goals.at(-1)?'extra':m+"'"}</u></li>`}).join('');const last=cup&&(w<=0||cup.n===2),t=cup?w<=0?'Out of the cup':cup.n===2?'Kings of the cage':'Through to the next round':duo?w?TEAM[[this.o.home,this.o.away][w>0?h:1-h]].n+' win':'All square':w>0?'You win':w<0?'You lose':'All square';o.snd.play(TUNES.foot,{v:.7});
  o.page(`<h2>${esc(t)}</h2><div class="sc72">${[0,1].map(i=>`<div style="--a:${this.tm[i].a}"><b>${esc(this.tm[i].n)}</b><strong>${this.score[i]}</strong><ul>${gl(i)}</ul></div>`).join('')}</div><div class="cmp72"><span>${this.shots[0]}</span><em>Shots</em><span>${this.shots[1]}</span><span>${pc}%</span><em>On the ball</em><span>${100-pc}%</span></div><div class="bar72"><button data-k="menu">Main menu</button><button class="big72" data-k="go">${cup?last?'Done':cup.n===0?'Semi-final':'The final':'Play again'}</button></div>`,{cls:'ck res72',first:'[data-k=go]',on:{go:()=>{if(cup){if(last)return this.out();cup.n++}this.go()},menu:()=>this.out()},back:()=>this.out()})}
 out(){this.cup=null;this.demo();this.title();this.os.snd.play(TUNES.foot,{v:.8})}
 bye(){this.stopS();this.G.clear()}
}
function boards(){const c=document.createElement('canvas');c.width=1024;c.height=1024;const x=c.getContext('2d'),A=[['TECHZONE','#0f62d6','#fff'],['MORBO KEBABS','#a11623','#ffd34d'],['PUI HOLIDAYS','#12a5b8','#fff'],['CAGE KINGS','#10151f','#5dff9a'],['SLEAZYJET','#ff7a1a','#fff'],['WOODLEY TYRES','#f2c21c','#17191f'],['COUNTY RADIO','#6d3bbd','#fff'],["NAN PAT'S PIES",'#f4f4ef','#a11623']];A.forEach(([t,b,f],i)=>{const u=(i%2)*512,v=(i>>1)*256;x.fillStyle=b;x.fillRect(u,v,512,256);x.fillStyle='rgba(255,255,255,.12)';x.beginPath();x.moveTo(u+380,v);x.lineTo(u+512,v);x.lineTo(u+512,v+256);x.lineTo(u+250,v+256);x.fill();x.save();x.translate(u+256,v+134);x.scale(1,2.2);x.fillStyle=f;x.textAlign='center';x.textBaseline='middle';let s=74;do{x.font=`italic 800 ${s}px RG,sans-serif`;s-=2}while(x.measureText(t).width>460);x.fillText(t,0,0);x.restore()});return c}
return Game})();
// ---------------------------------------------------------------- PlayStack 5: the console under the telly
const GR={b:'#c98350',s:'#b9c4d2',g:'#f1c84b',p:'#8fd6ff'};
const LIB=[
 {id:'lms',n:'Last Man Standing',s:'THE UNITED ROAD GAMES',d:'Bombs, crates, dinosaurs. One arena, one winner.',pl:'1–4 players',c:'#ff9d3c',at:'34% 50%',make:o=>new LMS72(o),t:[['first','b','Still here','Win a round'],['four','s','Clear the room','Knock out four in one round'],['zoo','s','Zoo keeper','Ride the dinosaur, the robot, the horse and the dolphin'],['team','b','Better together','Win a team battle'],['boss','g','Scrap metal','Beat the machine'],['expert','g','Expert','Win a round on Expert'],['match','s','Match winner','Win a match of three or more'],['five','g','Untouchable','Win five rounds in a row']]},
 {id:'race',n:'Redline County',s:'BISCUITTOWN STUDIOS',d:'Six cars, four roads, no speed cameras.',pl:'1–2 players',c:'#ff4b5c',at:'60% 60%',make:o=>new RACE72(o),t:[['win','b','First past the post','Win a race'],['all','s','Tourist','Win on every road'],['cup','g','Champion of the county','Win the cup'],['drift','b','Sideways','Hold one drift for four seconds'],['clean','s','Not a scratch','Win without touching anything'],['tt','s','Against the clock','Beat the studio time on any road'],['last','g','From last to first','Win after being last'],['two','b','Sofa rivals','Finish a race for two']]},
 {id:'foot',n:'Cage Kings 5s',s:'BISCUITTOWN STUDIOS',d:'Five a side, walls all round, nobody offside.',pl:'1–4 players',c:'#4fd06a',at:'50% 50%',make:o=>new FOOT72(o),t:[['goal','b','Off the mark','Score a goal'],['win','b','Three points','Win a match'],['hat','s','Hat-trick','Three goals in one match'],['clean','s','Clean sheet','Win without letting one in'],['wall','b','Off the wall','Score after a rebound'],['big','g','A thumping','Win by five'],['cup','g','Kings of the cage','Win the cup'],['late','s','At the death','Score the winner in the last ten seconds']]},
 {id:'narco',n:'Narco Lord',s:'HOME CLASSICS',d:'Build the business, keep your nerve.',pl:'1 player',c:'#48c6a8',at:'50% 40%',web:'narco'},
 {id:'results',n:'The Results Business',s:'HOME CLASSICS',d:'You manage. The table does not lie.',pl:'1 player',c:'#6d8bff',at:'50% 40%',web:'results'}];
class Page72{
 constructor(os,html,o){this.os=os;this.o=o;this.lead=os.lead||'t';const e=this.el=document.createElement('section');e.className='pg72 '+(o.cls||'');e.innerHTML=html;e.addEventListener('click',v=>this.tap(v));
  e.addEventListener('input',v=>{const k=v.target.dataset?.k;k&&o.slide?.(k,+v.target.value)});os.ui.append(e);os.pages.push(this);requestAnimationFrame(()=>e.classList.add('in'));this.first()}
 first(){const q=this.o.first&&this.el.querySelector(this.o.first)||this.list()[0];q?.focus({preventScroll:true})}
 list(){return[...this.el.querySelectorAll('button,[tabindex="0"],input')].filter(e=>e.offsetWidth&&!e.disabled)}
 set(html){const a=document.activeElement,m=a&&this.el.contains(a)?[a.dataset.k,a.dataset.i,a.dataset.f,a.dataset.c,a.dataset.t]:null;this.el.innerHTML=html;if(m){const q=this.list().find(e=>e.dataset.k===m[0]&&e.dataset.i===m[1]&&e.dataset.f===m[2]&&e.dataset.c===m[3]&&e.dataset.t===m[4]);(q||this.list()[0])?.focus({preventScroll:true})}}
 tap(v){v.stopPropagation();const op=v.target.closest('.opt72');if(op){const d=v.target.closest('[data-d]');this.o.adj?.(op.dataset.k,d?+d.dataset.d:1);this.os.snd.ui('move');return}const b=v.target.closest('[data-k]');if(!b||b.tagName==='INPUT')return;this.press(b)}
 press(b){if(b.classList.contains('opt72')){this.o.adj?.(b.dataset.k,1);this.os.snd.ui('move');return}const f=this.o.on?.[b.dataset.k];if(!f)return;this.os.snd.ui(b.dataset.k==='back'?'back':'ok');f(b)}
 move(dx,dy){const L=this.list();if(!L.length)return;const a=this.el.contains(document.activeElement)?document.activeElement:null;if(!a||!L.includes(a)){this.first();return}
  if(dx&&a.classList.contains('opt72')){this.o.adj?.(a.dataset.k,dx);this.os.snd.ui('move');return}
  if(dx&&a.tagName==='INPUT'){a.value=+a.value+dx*(+a.step||1);a.dispatchEvent(new Event('input',{bubbles:true}));this.os.snd.ui('tick');return}
  const r=a.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;let best=null,bs=1e9;for(const e of L){if(e===a)continue;const q=e.getBoundingClientRect(),ex=clamp(x,q.left,q.right),ey=clamp(y,q.top,q.bottom),cx=q.left+q.width/2,cy=q.top+q.height/2,al=dx?(cx-x)*dx:(cy-y)*dy;if(al<=2)continue;const gap=dx?Math.max(0,dx>0?q.left-r.right:r.left-q.right):Math.max(0,dy>0?q.top-r.bottom:r.top-q.bottom),off=dx?Math.abs(ey-y):Math.abs(ex-x),s=gap+off*2.6+Math.abs(dx?cy-y:cx-x)*.12;if(s<bs){bs=s;best=e}}
  if(best){best.focus({preventScroll:true});best.scrollIntoView({block:'nearest',inline:'nearest'});this.os.snd.ui('move')}}
 close(){const L=this.os.pages,i=L.indexOf(this);if(i>=0)L.splice(i,1);this.el.remove();const t=L.at(-1);if(t&&!this.os.wipe){t.el.classList.remove('under72');if(!t.el.contains(document.activeElement))t.first()}}
}
class Stack72{
 // host: audio, name, time(), rect(r) = where the picture is, leave() = switched off
 constructor(host){this.host=host;Book.load();this.in=new Input72;this.snd=new Sound72(host.audio);this.pages=[];this.pops=[];this.rep={};this.k=1;this.t0=performance.now();
  const e=this.el=document.createElement('section');e.id='stack72';e.dataset.pad='game';e.setAttribute('aria-label','PlayStack 5');e.innerHTML='<div class="gl72"></div><div class="tv72"><canvas class="c2"></canvas><div class="ui72"></div><div class="pop72" hidden></div><div class="scan72"></div></div><div class="tc72"></div><button class="sys72 a" data-s="home" aria-label="Console home">'+ICO.home+'</button><button class="sys72 b" data-s="pause" aria-label="Pause">'+ICO.pause+'</button>';
  this.tv=e.querySelector('.tv72');this.cv=e.querySelector('.c2');this.g2=this.cv.getContext('2d');this.ui=e.querySelector('.ui72');this.pop=e.querySelector('.pop72');this.tc=e.querySelector('.tc72');this.gl0=e.querySelector('.gl72');
  for(const n of['pointerdown','pointerup','pointermove','touchstart','touchmove','mousedown','wheel','click'])e.addEventListener(n,v=>v.stopPropagation());e.addEventListener('contextmenu',v=>v.preventDefault());
  e.addEventListener('pointerdown',v=>{if(v.pointerType!=='mouse'||!this.in.kb){this.in.last='t';this.in.at=performance.now()}this.in.kb=v.pointerType==='mouse'?this.in.kb:false;this.lead='t'},true);
  for(const b of e.querySelectorAll('.sys72'))b.addEventListener('click',()=>b.dataset.s==='home'?this.home1():this.pause());
  document.body.append(e);this.rs=()=>this.fit();addEventListener('resize',this.rs);this.vis=()=>{if(document.hidden&&this.game?.playing)this.pause()};document.addEventListener('visibilitychange',this.vis);this.in.on();this.hands();this.fit();this.loop=t=>{this.raf=requestAnimationFrame(this.loop);this.tick(t)};this.raf=requestAnimationFrame(this.loop)}
 book(id){return Book.of(id)}
 get W(){return this.cv.width}get H(){return this.cv.height}
 key(i){const n=this.in.padNow&&typeof pad89!=='undefined'?pad89.name(i):null;return'<kbd>'+(n||['✕','○','□','△','L1','R1','L2','R2','Share','Options'][i])+'</kbd>'}
 devName(d){if(d==='t'||!d)return'Touch';const p=this.in.pads[+d[1]];const k=/054c|sony|dual|playstation|wireless controller/i.test(p?.id||'')?'DualShock':/xbox|045e|xinput/i.test(p?.id||'')?'Xbox controller':'Controller';return k+' '+(+d[1]+1)}
 // ---- where the picture is ----
 fit(){const w=innerWidth,h=innerHeight,web=!!this.web,full=Book.set.full||web,side=full?0:clamp(w*.15,72,170);let th=Math.min(h*(full?1:.9),(w-2*side)*9/16),tw=th*16/9;if(web){tw=w;th=h}const r=this.r={x:(w-tw)/2,y:(h-th)/2,w:tw,h:th};const s=this.tv.style;s.left=r.x+'px';s.top=r.y+'px';s.width=r.w+'px';s.height=r.h+'px';this.gl0.style.cssText=`left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;--g:${this.glowC||'#2a5bd0'}`;this.ui.style.transform=`scale(${r.w/TW},${r.h/TH})`;
  const px=Math.min(TW,Math.round(r.w*Math.min(3,devicePixelRatio||1))),W=Math.max(480,px)&~1,H=Math.round(W*9/16);if(this.cv.width!==W||this.cv.height!==H){this.cv.width=W;this.cv.height=H;this.k=W/TW;this.gx?.size(W,H);this.game?.size?.()}this.el.classList.toggle('full72',!!full);this.host.rect?.(web?null:r);this.place()}
 glow(c){if(c!==this.glowC){this.glowC=c;this.gl0.style.setProperty('--g',c)}}
 // the picture made of real 3D, only for the games that ask for it
 gl(){if(!this.gx){const c=this.cg=document.createElement('canvas');c.className='cg';this.tv.insertBefore(c,this.cv);this.gx=new Gl72(c);this.gx.size(this.W,this.H)}this.cg.hidden=false;return this.gx}
 noGl(){if(this.gx){this.gx.bye();this.cg.remove();this.gx=this.cg=null}}
 // ---- hands on the glass: a stick on the left, buttons on the right ----
 hands(){const T=this.tc,I=this.in.touch,P=new Map;this.ptr=P;const at=e=>{const s=this.st;if(!s)return;const dx=e.clientX-s.x,dy=e.clientY-s.y,m=Math.hypot(dx,dy),R=s.R;const k=m>R?R/m:1;s.n.style.transform=`translate(${dx*k}px,${dy*k}px)`;const d=m/R;if(d<.18){I.x=I.y=0}else{const q=Math.min(1,(d-.12)/.75);I.x=dx/m*q;I.y=dy/m*q}};
  const hit=e=>{let q=null,bd=1e9;for(const b of T.querySelectorAll('[data-b]')){const r=b.getBoundingClientRect(),d=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)-r.width/2;if(d<16&&d<bd){bd=d;q=b}}return q};
  const down=(e,b)=>{P.set(e.pointerId,b);I.b[+b.dataset.b]=I.l[+b.dataset.b]=1;b.classList.add('on')},up=id=>{const b=P.get(id);P.delete(id);if(b&&b!=='s'){let still=false;for(const v of P.values())still||=v===b;if(!still){I.b[+b.dataset.b]=0;b.classList.remove('on')}}};
  T.addEventListener('pointerdown',e=>{e.preventDefault();try{T.setPointerCapture(e.pointerId)}catch{}const b=hit(e);if(b){down(e,b);return}if(this.lay?.stick&&e.clientX<innerWidth*.42&&![...P.values()].includes('s')){P.set(e.pointerId,'s');const s=this.st;s.x=clamp(e.clientX,s.R*.9,innerWidth*.4);s.y=clamp(e.clientY,s.R,innerHeight-s.R*.8);s.el.style.left=s.x+'px';s.el.style.top=s.y+'px';s.el.classList.add('on');at(e)}});
  T.addEventListener('pointermove',e=>{const v=P.get(e.pointerId);if(v==='s')at(e);else if(v){const b=hit(e);if(b&&b!==v){up(e.pointerId);down(e,b)}}});
  const end=e=>{const v=P.get(e.pointerId);if(v==='s'){P.delete(e.pointerId);I.x=I.y=0;this.st.el.classList.remove('on');this.st.n.style.transform='';this.place()}else up(e.pointerId)};T.addEventListener('pointerup',end);T.addEventListener('pointercancel',end)}
 touch(l){this.lay=l;const T=this.tc;T.replaceChildren();this.st=null;this.in.touch.b.fill(0);this.in.touch.x=this.in.touch.y=0;this.ptr?.clear();this.el.classList.toggle('play72',!!l);if(!l)return;if(l.stick){const s=document.createElement('div');s.className='st72';s.innerHTML='<i></i>';T.append(s);this.st={el:s,n:s.firstChild}}for(const b of l.b||[]){const e=document.createElement('div');e.className='tb72'+(b.big?' big':'');e.dataset.b=b.b;e.style.setProperty('--c',b.c||'#fff');e.innerHTML=`<b>${b.s}</b><small>${b.t||''}</small>`;T.append(e)}this.place()}
 place(){const l=this.lay;if(!l)return;const w=innerWidth,h=innerHeight,u=clamp(h*.15,46,74),sd=clamp(w*.075,46,92);if(this.st){const R=this.st.R=clamp(h*.17,48,86);const s=this.st;s.el.style.setProperty('--r',R+'px');s.x=Math.max(sd+6,R*.98);s.y=h-R*1.35;s.el.style.left=s.x+'px';s.el.style.top=s.y+'px'}
  const cx=w-Math.max(sd+8,u*1.5),cy=h-u*1.95,D={0:[0,.92],1:[.92,0],2:[-.92,0],3:[0,-.92],5:[.55,-2.05],7:[-.75,-2.05],6:[-.75,-2.05],4:[.55,-2.05]},one=(l.b||[]).length<3;for(const e of this.tc.querySelectorAll('.tb72')){const b=+e.dataset.b,p=one?(b===0?[.12,.55]:[-.35,-.95]):D[b]||[0,0],big=e.classList.contains('big')?1.25:1;let x=cx+p[0]*u,y=cy+p[1]*u;if(b===4||b===6){x=w-cx+(b===6?-.2:.9)*u*.6;y=cy-1.6*u}e.style.cssText+=`;left:${x}px;top:${y}px;--u:${u*big}px`}}
 // ---- pages ----
 page(h,o={}){this.pages.length&&this.pages.at(-1).el.classList.add('under72');return new Page72(this,h,o)}
 clear(){this.wipe=1;for(const p of[...this.pages])p.close();this.wipe=0}
 // ---- every picture ----
 tick(t){const e=t-(this.lt||t-16);if(e<13.2)return;this.lt=t;const dt=Math.min(.05,e/1000);this.dt=dt;const I=this.in;I.poll();if(this.boot9){this.boot2(dt);if(I.any(0)||I.any(9))this.boot9.a=99;return}
  if(this.off9)return;const p=this.pages.at(-1);if(this.web){this.webPad(dt);return}
  if(p&&!p.wait)this.nav(p,dt);else if(this.game?.playing){for(const k in I.dev)if(I.dev[k].hit[B.OP]||I.dev[k].hit[B.PS]||I.dev[k].hit[B.SH]){this.lead=k;this.pause();break}}
  this.pages.at(-1)?.o.tick?.(t/1000,dt);if(this.game){try{this.game.frame(dt)}catch(x){console.error('console game',x);this.bad=(this.bad||0)+1;if(this.bad>20){this.bad=0;this.toast('The game stopped');this.quit()}}}
  this.gov(e);document.body.classList.toggle('pad72',!!I.padNow||!!I.kb);if(this.pops.length&&!this.popT)this.popUp()}
 // a phone that cannot keep up gets a slightly softer 3D picture
 gov(ms){if(!this.gx||!this.game?.playing)return;this.ema=lerp(this.ema||16,ms,.04);if((this.gt=(this.gt||0)+1)>150){if(this.ema>21&&this.gx.sc>.6){this.gx.sc=Math.max(.6,this.gx.sc-.13);this.gx.size(this.W,this.H);this.gt=0}else this.gt=100}}
 nav(p,dt){const I=this.in;for(const k in I.dev){const d=I.dev[k];if(!d.on)continue;let used=false;for(let b=0;b<18;b++)if(d.hit[b]){if(p.o.hands?.(k,b)){used=true;continue}if(b===0){this.lead=p.lead=k;const a=document.activeElement;if(a&&p.el.contains(a)&&a.dataset.k)p.press(a);else p.first()}else if(b===1){this.lead=k;if(p.o.back){this.snd.ui('back');p.o.back()}}else if(b===4||b===5)p.o.tab?.(b===4?-1:1);else if((b===9||b===16)&&p.o.resume)p.o.resume();else if(b===16&&this.game)this.home1();if(p!==this.pages.at(-1))return}
   const R=this.rep[k]||={t:0,x:0,y:0},x=Math.abs(d.x)>.55&&Math.abs(d.x)>=Math.abs(d.y)?Math.sign(d.x):0,y=!x&&Math.abs(d.y)>.55?Math.sign(d.y):0;if(x||y){if(x!==R.x||y!==R.y){R.x=x;R.y=y;R.t=.38;p.lead=this.lead=k;p.move(x,y)}else if((R.t-=dt)<0){R.t=.11;p.move(x,y)}}else R.x=R.y=0;
   if(Math.abs(d.ry)>.3){const s=p.el.querySelector('.scr72')||p.el;s.scrollTop+=d.ry*dt*900}}}
 // ---- switched on ----
 on(){this.el.classList.add('on72');if(Book.set.film===false)return this.home();const cv=this.cv;this.boot9={a:0,p:Array.from({length:90},()=>({a:rnd(TAU),r:rnd(1.2,.15),s:rnd(.9,.3),z:rnd(3.4,1),h:rnd(230,190)}))};const S=this.snd;S.noise(.5,.05,'lowpass',500,2200);setTimeout(()=>{if(!this.boot9)return;[146.8,220,293.7,440].forEach((f,i)=>S.tone(f,'triangle',2.6,.1,0,i*.05,{a:.35,wet:.8}));S.tone(73.4,'sine',2.8,.32,0,0,{a:.3})},650);setTimeout(()=>this.boot9&&[880,1318.5,1760].forEach((f,i)=>S.tone(f,'sine',1.5,.05,0,i*.11,{a:.02,wet:1})),1900)}
 boot2(dt){const b=this.boot9;b.a+=dt;const a=b.a,c=this.g2,k=this.k;c.setTransform(k,0,0,k,0,0);const g=c.createRadialGradient(TW/2,TH/2,20,TW/2,TH/2,760);g.addColorStop(0,`rgba(28,64,150,${.9*smooth(.3,1.4,a)})`);g.addColorStop(1,'#03040a');c.fillStyle='#03040a';c.fillRect(0,0,TW,TH);c.fillStyle=g;c.fillRect(0,0,TW,TH);
  c.globalCompositeOperation='lighter';for(let j=0;j<3;j++){c.beginPath();for(let x=0;x<=TW;x+=24){const y=TH*(.56+j*.05)+Math.sin(x*.004+a*1.3+j*1.7)*70*smooth(.4,1.6,a)+Math.sin(x*.011-a*.9+j)*26;x?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=['#2f7bff','#6ad4ff','#8b6bff'][j];c.globalAlpha=.32*smooth(.3,1.3,a);c.lineWidth=2.2;c.stroke();c.lineTo(TW,TH);c.lineTo(0,TH);c.globalAlpha*=.16;c.fillStyle=c.strokeStyle;c.fill()}
  for(const p of b.p){const q=smooth(.2,1.5,a),r=(1.4-q)*620*p.r+q*190*p.r+20,x=TW/2+Math.cos(p.a+a*p.s)*r*1.5,y=TH*.44+Math.sin(p.a+a*p.s)*r*.62;c.globalAlpha=.6*smooth(.1,.8,a);c.fillStyle=`hsl(${p.h} 100% 76%)`;c.beginPath();c.arc(x,y,p.z,0,TAU);c.fill()}c.globalCompositeOperation='source-over';
  const l=smooth(.8,1.5,a),o=1-smooth(2.9,3.35,a);c.globalAlpha=l*o;logo72(c,TW/2,TH*.41,96*(.86+.14*smooth(.8,1.9,a)));c.fillStyle='#fff';c.textAlign='center';c.font='600 46px GCDisplay,sans-serif';if('letterSpacing'in c)c.letterSpacing=lerp(26,9,smooth(.9,2.1,a))+'px';c.fillText('PlayStack',TW/2+5,TH*.655);if('letterSpacing'in c)c.letterSpacing='0px';c.globalAlpha=1;if(a>3.4){this.boot9=null;c.setTransform(1,0,0,1,0,0);c.fillStyle='#03040a';c.fillRect(0,0,this.W,this.H);this.home()}}
 // ---- home: the library ----
 prog(g){const T=this.tro(g.id),n=g.t?.length||0;return[n?Object.keys(T).filter(k=>k!=='all').length:0,n]}
 tro(id){return Book.load().tro[id]||={}}
 home(){if(this.game){const own=this.pages.filter(p=>!p.el.matches('.pause72,.home72'));if(own.length){this.stash=own;for(const p of own){this.pages.splice(this.pages.indexOf(p),1);p.el.remove()}}else if(!this.stash)this.lay0??=this.lay}this.clear();this.touch(null);this.in.all();this.glow('#2a5bd0');this.snd.play(TUNES.home);const S=Book.set;let cur=LIB.find(g=>g.id===S.last)||LIB[0];const time=()=>this.host.time?.()||new Date().toTimeString().slice(0,5);
  const info=g=>{const b=Book.of(g.id),[a,n]=this.prog(g),h=(b.sec||0)/3600,run=this.game&&this.now===g;return`<small>${g.s}</small><h1 style="--c:${g.c}">${esc(g.n)}</h1><p>${esc(g.d)}</p><div class="act72"><button class="big72" data-k="play" data-i="${g.id}">${run?'Carry on':'Play'}</button>${run?'<button data-k="shut">Close the game</button>':''}<span>${g.pl}</span></div><div class="cards72">${n?`<div><small>Trophies</small><b>${a} / ${n}</b><u><i style="width:${n?a/n*100:0}%"></i></u></div>`:''}<div><small>Played</small><b>${!b.sec?'Not yet':h<1?Math.max(1,Math.round(b.sec/60))+' min':h.toFixed(1)+' h'}</b></div>${b.at?`<div><small>Last time</small><b>${this.ago(b.at)}</b></div>`:''}</div>`};
  const pg=this.page(`<div class="hero72 a"></div><div class="hero72 b"></div><div class="fade72"></div><header><nav class="row72">${LIB.map(g=>`<button class="gm72" data-k="play" data-i="${g.id}" style="--c:${g.c};--p:${g.at};background-image:url(${this.art(g)})" aria-label="${esc(g.n)}"><span>${esc(g.n)}</span></button>`).join('')}</nav><div class="top72"><button data-k="tro" aria-label="Trophies">${ICO.cup}</button><button data-k="set" aria-label="Settings">${ICO.gear}</button><button data-k="off" aria-label="Switch off">${ICO.off}</button><div class="me9"><b>${esc((this.host.name||'You')[0])}</b><span>${esc(this.host.name||'You')}</span></div><time>${time()}</time></div></header><main></main>`,{cls:'home72',first:`.gm72[data-i=${cur.id}]`,back:()=>{if(this.game)this.carry()},resume:()=>this.game&&this.carry(),on:{play:e=>{const g=LIB.find(x=>x.id===e.dataset.i);if(this.game&&this.now===g)this.carry();else this.launch(g)},shut:()=>{this.quit()},tro:()=>this.trophies(),set:()=>this.settings(),off:()=>this.off()},tick:t=>{if((this.clk||0)<t){this.clk=t+5;const e=pg.el.querySelector('time');if(e)e.textContent=time()}}});
  const H=[...pg.el.querySelectorAll('.hero72')],M=pg.el.querySelector('main');let fl=0;const show=g=>{cur=g;S.last=g.id;const im=H[fl^=1];im.style.backgroundImage=`url(${this.art(g)})`;H[0].classList.toggle('on',fl===0);H[1].classList.toggle('on',fl===1);M.innerHTML=info(g);M.classList.remove('in');void M.offsetWidth;M.classList.add('in');this.glow(g.c);for(const b of pg.el.querySelectorAll('.gm72'))b.classList.toggle('sel',b.dataset.i===g.id)};show(cur);
  pg.el.addEventListener('focusin',e=>{const b=e.target.closest('.gm72');if(b&&b.dataset.i!==cur.id)show(LIB.find(x=>x.id===b.dataset.i))});
  // on the glass: the first tap picks, the second starts
  pg.el.addEventListener('click',e=>{const b=e.target.closest('.gm72');if(b&&b.dataset.i!==cur.id&&!this.in.padNow){e.stopPropagation();this.snd.ui('move');show(LIB.find(x=>x.id===b.dataset.i))}},true);
  pg.el.addEventListener('pointerdown',e=>{if(e.target.closest('.gm72'))e.preventDefault()},true)}
 art(g){return(this.host.base||'')+'tv72/'+g.id+'.webp'}
 ago(t){const m=(Date.now()-t)/6e4;return m<60?'Just now':m<1440?'Today':m<2880?'Yesterday':Math.round(m/1440)+' days ago'}
 home1(){if(this.boot9||this.off9)return;if(this.web){this.quit();return}if(this.game){this.held(true)}if(!this.pages.at(-1)?.el.classList.contains('home72'))this.home();else this.off()}
 launch(g){this.quit(true);this.clear();this.now=g;const b=Book.of(g.id);b.at=Date.now();Book.set.last=g.id;Book.save();this.snd.stop(.3);const pg=this.page(`<div class="hero72 on" style="background-image:url(${this.art(g)})"></div><div class="fade72"></div><div class="ld72"><small>${g.s}</small><h1 style="--c:${g.c}">${esc(g.n)}</h1><i></i></div>`,{cls:'load72'});pg.wait=true;this.glow(g.c);const S=this.snd;S.tone(196,'triangle',1.2,.1,0,0,{a:.1,wet:.6});S.tone(294,'triangle',1.2,.08,0,.12,{a:.1,wet:.6});S.tone(587,'sine',1,.05,0,.3,{wet:.9});
  const n=this.gen=(this.gen||0)+1;setTimeout(()=>{if(this.gen!==n||this.off9)return;if(g.web)return this.web1(g,pg);try{this.game=g.make(this);this.bad=0;this.game.start()}catch(e){console.error(e);this.game=null;this.toast('This game did not start');this.home();return}this.since=performance.now()},950)}
 // the two older games are web pages of their own: they get the whole screen
 async web1(g,pg){if(this.host.web){this.host.web(g.web);return}const n=this.gen;try{const s=await fetch((this.host.base||'')+'assets/home/'+g.web+'.html.gz');if(!s.ok)throw Error(s.status);const i=new Uint8Array(await s.arrayBuffer()),h=i[0]===31&&i[1]===139?await new Response(new Blob([i]).stream().pipeThrough(new DecompressionStream('gzip'))).text():new TextDecoder().decode(i);if(this.gen!==n||this.off9)return;const f=document.createElement('iframe');f.title=g.n;f.dataset.pad='game';f.srcdoc=h;this.web=f;this.fit();this.tv.append(f);this.since=performance.now();f.onload=()=>{pg.close();f.focus()}}catch(e){console.warn(e);if(this.gen===n){this.toast('This game did not start');this.home()}}}
 webPad(dt){const I=this.in,f=this.web;for(const k in I.dev)if(k!=='t'&&(I.dev[k].hit[16]||I.dev[k].hit[8]))return this.quit();const d=I.padNow?I.dev[I.last]:null;this.host.pointer?.(dt,d,f)}
 held(on){this.game?.pause?.(on);this.snd.duck(on?.35:1)}
 carry(){this.clear();this.held(false);this.touch(this.lay0||null);this.lay0=null;this.glow(this.now.c);this.in.eat=2;const s=this.stash;this.stash=null;if(s){for(const p of s){this.ui.append(p.el);this.pages.push(p)}s.at(-1).first()}else this.game.resume?.()}
 pause(){if(!this.game?.playing||this.pages.length)return;this.lay0=this.lay;this.held(true);this.touch(null);this.snd.ui('back');const g=this.now,S=Book.set,M=this.game.menu?.()||[];const h=()=>`<div class="pz72"><small>${esc(g.n)}</small><h2>Paused</h2><nav class="col72"><button class="big72" data-k="go">Carry on</button>${M.map((m,i)=>`<button data-k="m" data-i="${i}">${m[1]}</button>`).join('')}<button data-k="home">Console home</button></nav></div><div class="vl72"><label>Effects<input type="range" min="0" max="1" step=".1" value="${S.fx??.8}" data-k="fx"></label><label>Music<input type="range" min="0" max="1" step=".1" value="${S.music??.6}" data-k="music"></label></div>`;
  const go=()=>{this.carry()};this.page(h(),{cls:'pause72',back:go,resume:go,slide:(k,v)=>{S[k]=v;this.snd.levels();Book.save()},on:{go,m:e=>{this.clear();this.held(false);this.lay0=null;M[+e.dataset.i][2]()},home:()=>this.home()}})}
 quit(quiet){this.stamp();this.stash=null;this.gen=(this.gen||0)+1;if(this.web){this.web.remove();this.web=null;this.host.pointer?.(0,null,null);this.fit()}if(this.game){try{this.game.bye?.()}catch(e){console.warn(e)}this.game=null}this.noGl();this.now=null;this.lay0=null;this.touch(null);this.in.all();const c=this.g2;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,this.W,this.H);if(!quiet)this.home()}
 stamp(){if(this.now&&this.since){const b=Book.of(this.now.id);b.sec=(b.sec||0)+Math.min(36e3,(performance.now()-this.since)/1000)|0;Book.save()}this.since=0}
 // ---- trophies ----
 trophy(gm,id){const g=LIB.find(x=>x.id===gm),t=g?.t?.find(x=>x[0]===id),T=this.tro(gm);if(!t||T[id])return;T[id]=Date.now();Book.save();this.pops.push([t[1],t[2],t[3]]);if(g.t.every(x=>T[x[0]])&&!T.all){T.all=Date.now();Book.save();this.pops.push(['p','Everything','Every trophy in '+g.n])}}
 toast(t){this.pops.push([null,t,''])}
 popUp(){const[g,n,d]=this.pops.shift(),e=this.pop;e.innerHTML=(g?`<i style="--c:${GR[g]}">${ICO.cup}</i>`:'')+`<div><b>${esc(n)}</b><span>${g?'Trophy · '+esc(d):''}</span></div>`;e.hidden=false;e.classList.remove('in');void e.offsetWidth;e.classList.add('in');if(g)this.snd.ui('trophy');this.popT=setTimeout(()=>{e.hidden=true;this.popT=0},3900)}
 trophies(){const L=LIB.filter(g=>g.t);let c={b:0,s:0,g:0,p:0};for(const g of L){const T=this.tro(g.id);for(const t of g.t)if(T[t[0]])c[t[1]]++;if(T.all)c.p++}const pg=this.page(`<h2>Trophies</h2><div class="cnt72">${['p','g','s','b'].map(k=>`<span style="--c:${GR[k]}">${ICO.cup}<b>${c[k]}</b></span>`).join('')}</div><div class="scr72 tros72">${L.map(g=>{const T=this.tro(g.id);return`<h3 style="--c:${g.c}">${esc(g.n)}</h3><div class="grid72 g4">${g.t.map(t=>`<div class="tr72 ${T[t[0]]?'on':''}" tabindex="0" style="--c:${GR[t[1]]}">${ICO.cup}<span><b>${t[2]}</b>${t[3]}</span></div>`).join('')}</div>`}).join('')}</div><div class="bar72"><button class="big72" data-k="back">Back</button></div>`,{cls:'sheet72',on:{back:()=>pg.close()},back:()=>pg.close(),first:'[data-k=back]'})}
 settings(){const S=Book.set,row=(k,t,v,s='')=>`<div class="opt72" tabindex="0" data-k="${k}"><span>${t}</span><i data-d="-1">‹</i><b>${v}</b><i data-d="1">›</i>${s?`<small>${s}</small>`:''}</div>`,vol=v=>'●'.repeat(Math.round(v*5))+'<u>'+'●'.repeat(5-Math.round(v*5))+'</u>';
  const h=()=>`<h2>Settings</h2><div class="two72"><div>${row('fx','Effects',vol(S.fx??.8))}${row('music','Music',vol(S.music??.6))}${row('full','Picture',S.full?'Whole screen':'On the telly',S.full?'The picture fills the phone.':'You see the living room round it.')}${row('shake','Vibration',S.shake===false?'Off':'On')}${row('film','Start-up film',S.film===false?'Off':'On')}</div><div class="join72"><h3>Controllers</h3>${this.in.pads.length?this.in.pads.map((p,i)=>`<div class="pl72" style="--c:#6ad4ff"><b>${i+1}</b><span>${esc(this.devName('p'+i))}</span></div>`).join(''):'<div class="pl72 no"><span>None connected. Pair one in the phone\'s Bluetooth settings and press any button. Up to four work at once.</span></div>'}</div></div><div class="bar72"><button class="big72" data-k="back">Back</button></div>`;
  const adj=(k,d)=>{if(k==='fx'||k==='music'){S[k]=clamp(Math.round(((S[k]??(k==='fx'?.8:.6))+d*.2)*5)/5,0,1);this.snd.levels()}else if(k==='full'){S.full=!S.full;this.fit()}else if(k==='shake'){S.shake=S.shake===false;if(S.shake)this.in.rumble(0,.6,160)}else if(k==='film')S.film=S.film===false;Book.save();pg.set(h())};const pg=this.page(h(),{cls:'sheet72',adj,on:{back:()=>pg.close()},back:()=>pg.close()})}
 // ---- switched off ----
 off(){if(this.off9)return;this.quit(true);this.off9=true;this.clear();this.snd.tone(520,'sine',.5,.09,110,0,{wet:.4});this.snd.stop(.3);this.el.classList.add('off72');Book.save();setTimeout(()=>this.host.leave?.(),520)}
 bye(){this.off9=true;this.stamp();cancelAnimationFrame(this.raf);clearTimeout(this.popT);removeEventListener('resize',this.rs);document.removeEventListener('visibilitychange',this.vis);this.in.off();try{this.game?.bye?.()}catch{}this.noGl();this.snd.bye();this.el.remove();document.body.classList.remove('pad72')}
}
function logo72(c,x,y,s){c.save();c.translate(x,y);c.scale(s/100,s/100);c.lineJoin='round';const L=[['#ff5b6b',34],['#ffd257',10],['#4fd38a',-14],['#4fa8ff',-38]];for(const[k,y]of L){c.fillStyle=k;c.beginPath();c.moveTo(0,y-22);c.lineTo(62,y);c.lineTo(0,y+22);c.lineTo(-62,y);c.closePath();c.fill();c.strokeStyle='#05060c';c.lineWidth=5;c.stroke()}c.fillStyle='#fff';c.beginPath();c.moveTo(-11,-52);c.lineTo(22,-38);c.lineTo(-11,-24);c.closePath();c.fill();c.restore()}
const sv=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICO={home:sv('<path d="M3 11l9-8 9 8M5.5 9.5V20h13V9.5M10 20v-6h4v6"/>'),pause:sv('<path d="M8 5v14M16 5v14" stroke-width="3.4"/>'),cup:sv('<path d="M7 4h10v5a5 5 0 0 1-10 0V4zM7 5H3.5c0 4 1.5 5.5 4 6M17 5h3.5c0 4-1.5 5.5-4 6M12 14v4M8 21h8M9.5 18h5v3h-5z"/>'),gear:sv('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>'),off:sv('<path d="M12 3v9M6.5 6.8a8 8 0 1 0 11 0"/>')};
class Seat72{}
return{Stack72,Seat72}})();
