// (dev-67) controllers. Every pad the phone or the browser knows comes out of here as one and the same standard pad, whatever make it is:
//  - the pad that was used last counts (not simply the first one that is plugged in)
//  - pads that report their buttons in another order are put right, by known layouts or by the set-up (press what is asked)
//  - buttons can be changed, sticks and shoulders swapped, and the names on screen fit the pad (PlayStation, Xbox, Nintendo)
//  - Share / View: tap for the next camera, hold for a list of every button there is on the touch screen right now
//  - Options / Menu: tap to pause, hold for the map
const N89={ps:["✕","○","□","△","L1","R1","L2","R2","Share","Options","L3","R3","D-pad ↑","D-pad ↓","D-pad ←","D-pad →","PS","Touchpad"],
 xb:["A","B","X","Y","LB","RB","LT","RT","View","Menu","LS click","RS click","D-pad ↑","D-pad ↓","D-pad ←","D-pad →","Xbox","Pad"],
 nin:["B","A","Y","X","L","R","ZL","ZR","−","+","Left stick click","Right stick click","D-pad ↑","D-pad ↓","D-pad ←","D-pad →","Home","Capture"]};
N89.gen=N89.xb.map((n,i)=>i<4?N89.ps[i]+" / "+n:i<8?N89.ps[i]+" / "+n:i===8?"Share / Select":i===9?"Options / Start":i<12?N89.ps[i]:n);
const kind89=id=>/054c|sony|dualshock|dualsense|playstation|ps[345]|wireless controller/i.test(id)&&!/xbox/i.test(id)?"ps":/057e|nintendo|switch|joy-?con|pro controller/i.test(id)?"nin":/045e|xbox|xinput|x-?box|microsoft/i.test(id)?"xb":"gen";
class Pads89{
 constructor(){this.key="rtc.pads89";let d=null;try{d=JSON.parse(localStorage.getItem(this.key))}catch{}this.d=d&&typeof d==="object"&&!Array.isArray(d)?d:{};if(!this.d.pads||typeof this.d.pads!=="object")this.d.pads={};
  this.seen=new Map;this.cur=null;this.raw=null;this.tp=false;this.top=null;
  this.out={id:"",index:0,connected:true,mapping:"standard",timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,touched:false,value:0}))};this.mouse()}
 save(){try{localStorage.setItem(this.key,JSON.stringify(this.d))}catch{}}
 of(id=this.raw?.id){return id==null?null:this.d.pads[id]||null}
 edit(){const id=this.raw?.id;return id==null?{}:this.d.pads[id]||={}}
 get kind(){return this.d.names&&N89[this.d.names]?this.d.names:kind89(this.raw?.id||"")}
 name(i){return N89[this.kind][i]}
 // Android hands the DualShock's touchpad to games as a mouse: a click on it in the open game is the touchpad button
 mouse(){if(typeof window==="undefined"||!/Android/i.test(navigator.userAgent||""))return;let id=null,till=0;
  const mine=e=>e.pointerType==="mouse"&&this.raw&&kind89(this.raw.id)==="ps"&&performance.now()-(this.at||-1e9)<12e4&&!e.target?.closest?.("button,input,select,a,iframe,[data-pad],[role=dialog]");
  const stop=e=>{e.stopImmediatePropagation();e.cancelable&&e.preventDefault()};
  window.addEventListener("pointerdown",e=>{if(!mine(e))return;stop(e);id=e.pointerId;this.tp=true;till=performance.now()+700},true);
  for(const n of["pointerup","pointercancel"])window.addEventListener(n,e=>{if(id===null||e.pointerId!==id)return;stop(e);id=null;this.tp=false;till=performance.now()+400},true);
  for(const n of["mousedown","mouseup","click"])window.addEventListener(n,e=>{if(performance.now()<till&&!e.target?.closest?.("button,input,select,a"))stop(e)},true)}
 list(){let L=[];try{L=[...navigator.getGamepads?.()||[]]}catch{}return L.filter(p=>p&&p.connected&&p.buttons.length>=4&&(p.mapping==="standard"||p.axes.length>=2))}
 // which one is in somebody's hands
 pick(){const L=this.list();let live=null;for(const p of L){const k=p.index+"|"+p.id;let s=this.seen.get(k);if(!s){s={ax:[...p.axes],b:"",at:-1};this.seen.set(k,s)}
   let on=false;const b=p.buttons.map(v=>v.pressed?1:0).join("");if(b!==s.b){if(s.b&&b.includes("1"))on=true;s.b=b}
   for(let i=0;i<p.axes.length&&!on;i++)if(Math.abs(p.axes[i]-(s.ax[i]??0))>.5&&Math.abs(p.axes[i])<=1.01)on=true;
   if(on){s.at=performance.now();for(let i=0;i<p.axes.length;i++)if(Math.abs(p.axes[i]-(s.ax[i]??0))>.5&&s.moved!==true)s.moved=true}
   if(on&&(!live||s.at>live.at))live={p,at:s.at}}
  const now=L.find(p=>p.index===this.cur?.index&&p.id===this.cur?.id);
  if(live&&(!now||live.p===now||!now.buttons.some(b=>b.pressed)))return this.take(live.p);if(now)return this.take(now);
  return this.take(L.find(p=>p.mapping==="standard")||L.find(p=>p.buttons.length>=12)||L.find(p=>this.d.pads[p.id]?.b)||null)}
 take(p){if(p&&(this.cur?.index!==p.index||this.cur?.id!==p.id)){this.cur={index:p.index,id:p.id};this.lay=null;this.raw=p;this.skin()}else if(!p)this.cur=null;this.raw=p;return p}
 // where everything sits on a pad that is not in the standard order: b = 18 buttons, a = 4 stick directions. [kind, number, sign or hat value, rest]
 layout(p){const own=this.of(p.id);if(own?.b)return own;if(p.mapping==="standard"||/Android/i.test(navigator.userAgent||""))return null;
  const B=(...n)=>n.map(i=>i==null?null:["b",i]),hat=(i)=>[["h",i,-1],["h",i,.142857],["h",i,.714286],["h",i,-.428571]],n=p.buttons.length,a=p.axes.length;
  if(a>=8&&a<10&&n>=11&&n<=12)return{b:[...B(0,1,2,3,4,5),["a",2,1,-1],["a",5,1,-1],...B(6,7,9,10),["a",7,-1,0],["a",7,1,0],["a",6,-1,0],["a",6,1,0],...B(8,null)],a:[[0,1],[1,1],[3,1],[4,1]]};
  if(a>=8&&a<10&&n>=13)return{b:[...B(0,1,3,2,4,5),["a",2,1,-1],["a",5,1,-1],...B(8,9,11,12),["a",7,-1,0],["a",7,1,0],["a",6,-1,0],["a",6,1,0],...B(10,13)],a:[[0,1],[1,1],[3,1],[4,1]]};
  if(a>=10)return{b:[...B(1,2,0,3,4,5,6,7,8,9,10,11),...hat(9),...B(12,13)],a:[[0,1],[1,1],[2,1],[5,1]]};return null}
 val(p,s){if(!s)return 0;const[k,i,v,r]=s;if(k==="b"){const b=p.buttons[i];return b?b.value||(b.pressed?1:0):0}
  const a=p.axes[i];if(a==null)return 0;if(k==="h"){if(Math.abs(a)>1.05)return 0;const d=Math.abs(a-v),w=Math.min(d,2.285714-d);return w<.32?1:0}
  if(r===-1&&a===0&&!(this.trig||={})[p.index+":"+i])return 0;if(r===-1)(this.trig||={})[p.index+":"+i]=1;return Math.max(0,Math.min(1,(a-(r||0))*v/(1-(r||0)*v)))}
 read(){const p=this.pick();if(!p){this.on=false;return null}this.on=true;const o=this.out,L=this.lay??=this.layout(p)||0,own=this.of(p.id),d=own||{};o.id=p.id;o.index=p.index;o.timestamp=p.timestamp;
  const B=this.vals||=new Float32Array(18),P=this.prs||=new Uint8Array(18);for(let i=0;i<18;i++){if(L&&L.b){B[i]=this.val(p,L.b[i]);P[i]=B[i]>.35?1:0}else{const b=p.buttons[i];B[i]=b?b.value||(b.pressed?1:0):0;P[i]=b&&(b.pressed||b.value>.35)?1:0}}
  if(this.tp){B[17]=1;P[17]=1}
  // the press that shut a window is not also a press in the game
  if(this.mute&&!this.top){if(P.some(Boolean)){B.fill(0);P.fill(0)}else this.mute=false}
  // changes of the player's own: a button acts as another
  const M=d.map;for(let i=0;i<18;i++){const b=o.buttons[i];b.value=0;b.pressed=false}
  for(let i=0;i<18;i++){let t=M&&M[i]!=null?M[i]:i;if(d.sho)t=t===4?6:t===6?4:t===5?7:t===7?5:t;if(d.abx)t=t===0?1:t===1?0:t===2?3:t===3?2:t;const b=o.buttons[t];if(B[i]>b.value)b.value=B[i];if(P[i])b.pressed=true;b.touched=b.pressed}
  const A=o.axes;for(let i=0;i<4;i++){let v;if(L&&L.a){const s=L.a[i];v=s?(p.axes[s[0]]||0)*s[1]:0}else v=p.axes[i]||0;A[i]=Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0}
  if(d.stk){let x=A[0],y=A[1];A[0]=A[2];A[1]=A[3];A[2]=x;A[3]=y}
  if(P.some(Boolean)||A.some(v=>Math.abs(v)>.35))this.at=performance.now();return o}
 // ---- Share and Options -----
 // called first thing every frame: takes Share out of the buttons and says what was meant with it
 share(c,t,r){const G=c.G;if(this.busy){this.s8=0;this.s8d=!!r[8];this.o9=0;return}if(r[8]){this.s8=(this.s8||0)+t;if(this.s8>.36&&!this.s8d){this.s8d=true;this.sheet(G)}}else{if(this.s8&&!this.s8d)this.cam(G,c,r);this.s8=0;this.s8d=false}
  if(this.s8||r[8])r[8]=false;
  if(r[9]&&this.o9){this.o9+=t;if(this.o9>.5){this.o9=0;const m=G.hud?.menu;if(m&&!m.el.hidden&&!this.top){m.close();G.hud.toggleMap(true);G.haptics?.select?.()}}}else if(!r[9])this.o9=0}
 cam(G,c,r){const H=G.hud;if(this.top){this.top.shut?.();return}if(H.menu&&!H.menu.el.hidden)return;if(!H.el("map").hidden){H.atlasUI?.toggleLegend?.();return}
  if(G.garage?.open){G.garage._cycleCamPreset?.();return}if(G.dealers?.open||document.getElementById("gamePanel")||document.querySelector("#homeTV.playing iframe")||c.panel())return;
  if(G.stadium?.active){G.stadium.action?.("camera");return}if(G.garden?.active){G.garden.command?.("camera");return}
  if(G.flight?.active){G.flightHud.taps.view=true;return}if(G.shipment?.streaks?.cam)return;if(G.drone?.active){G.droneHud.act("view");return}
  if(G.fishing?.active){H.toggleMap(true);return}G.input.pressed.add("camera")}
 // D-pad down: the race at a start line (or back on the track), else a bite of the takeaway, else the map
 down(G,drive){if(G.shipment?.active&&!drive){G.shipment.cycleClass?.();return}const q=document.getElementById("raceBtn"),c=document.getElementById("takeChip");
  if(G.racing?.race||q&&!q.hidden){G.input.pressed.add("race");return}if(!drive&&c&&!c.hidden){c.click();return}G.hud.toggleMap(true)}
 heal(G,drive){const R=G.royale;if(drive||!R?.active||!R.me?.medkits||(G.brothers.me.hp??100)>=99)return false;R.heal();return true}
 fuel(G){const b=document.getElementById("fuelBtn"),v=G.traffic?.byId?.get(G.brothers.me.vehicle);if(!b||b.hidden||!v||Math.abs(v.sp||0)>1.5)return false;b.click();return true}
 boom(G){const b=document.getElementById("bDetonate");if(!b||b.hidden)return false;G.combat?.detonateSticky?.();return true}
 hello(){const n=N89[this.kind==="gen"?"xb":this.kind];return`Controller connected · ${n[8]}: camera · hold ${n[8]}: all buttons · hold ${n[9]}: map`}
 // names on screen for pads that are not PlayStation pads: the signs in the game's hints are put into that pad's own letters
 skin(){const b=typeof document==="undefined"?null:document.body;if(!b)return;const k=this.raw?this.kind==="gen"?"xb":this.kind:"ps";b.classList.toggle("padXb",k==="xb");b.classList.toggle("padNin",k==="nin");if(k===this._sk)return;this._sk=k;
  this.eye?.disconnect();this.eye=null;for(const[n,a,z]of this.done||[])if(n.isConnected&&n.data===z)n.data=a;this.done=[];if(k==="ps")return;
  const R=/[□△]|✕.|.✕|○ |\[○|\b[LR][123]\b|\bTouchpad\b/,one=n=>{const a=n.data;if(!R.test(a)||n.parentElement?.closest("script,style,.pad89,textarea,#works58 .crt"))return;const z=this.words(a);if(z===a)return;n.data=z;if(this.done.length<600)this.done.push([n,a,z])};
  const all=e=>{if(e.nodeType===3)return one(e);if(e.nodeType!==1)return;const w=document.createTreeWalker(e,4),L=[];while(w.nextNode())L.push(w.currentNode);L.forEach(one)};all(b);
  this.eye=new MutationObserver(L=>{for(const m of L)if(m.type==="characterData")one(m.target);else for(const n of m.addedNodes)all(n);this.eye?.takeRecords()});this.eye.observe(b,{subtree:true,childList:true,characterData:true})}
 keep(c,e,h,d){const i=h.indexOf(d);c.lp=e;c.li=i;c.lk=this.mark(d)}
 mark(d){if(!d)return"";const s=d.dataset;return(s.act||s.k||s.data||"")+"|"+(s.arg||s.a||"")+"|"+(s.act||s.k?"":d.textContent.slice(0,24))}
 again(c,e,h){if(c.lp!==e||!c.lk||c.lk==="||")return h[0];const o=h[c.li];if(o&&this.mark(o)===c.lk)return o;return h.find(q=>this.mark(q)===c.lk)||h[0]}
 leave(g,e,h){if(g.phone?.open&&e===g.phone.el){g.phone.back();return true}
  const T=b=>b.textContent.trim(),N=b=>(b.getAttribute("aria-label")||b.title||"").trim(),C=/^(Back|TV menu|Return to console|Leave|Close|Cancel)$/i;
  const b=h.find(b=>b.dataset.x63!=null)||h.find(b=>C.test(T(b)))||h.find(b=>b.dataset.close!=null)||h.find(b=>/^(Back|Close|Cancel|Leave)\b/i.test(N(b)))||h.find(b=>/^[✕×✖]$/.test(T(b)))||h.find(b=>/^(Not now|No thanks|Keep playing|Keep going|Stay|Carry on|Continue|Resume|Done|Exit|Leave|Quit)\b/i.test(T(b)))||h.find(b=>/^(Stand up|Turn TV off)$/i.test(T(b)));
  b?.click();return!!b}
 // ---- windows of its own ----
 win(id,html,shut){this.top?.shut?.();const e=document.createElement("section");e.id=id;e.className="pad89";e.dataset.pad="menu";e.setAttribute("role","dialog");e.innerHTML=html;for(const n of["pointerdown","pointerup","touchstart","mousedown","wheel"])e.addEventListener(n,v=>v.stopPropagation());
  (document.getElementById("hud")?.parentNode||document.body).append(e);e.shut=()=>{if(this.top===e)this.top=null;this.mute=true;e.remove();shut?.()};e.addEventListener("click",v=>{if(v.target===e||v.target.closest?.("[data-x63]"))e.shut()});this.top=e;P.input?.release?.();return e}
 // everything a thumb could press now, for a pad. The touch layout is looked at as if there were no pad
 finds(){const b=document.body,pm=b.classList.contains("padMode"),km=b.classList.contains("keyMode");b.classList.remove("padMode","keyMode");const L=[],S=new Set,map=document.getElementById("map"),inMap=map&&!map.hidden;
  const skip="#countyMenu,#phone,#dev,.pad89,#wpnWheel,#homeTV,#gamePanel,[data-pad]"+(inMap?"":",#map");
  const add=(e,t)=>{t=(t||"").replace(/[\u{E000}-\u{F8FF}]/gu,"").replace(/\s*[·]?\s*(D-pad [←-↓]|\[[A-Z0-9]\]|\([0-9]\))\s*$/u,m=>/\(/.test(m)?m:"").replace(/\s+/g," ").trim();if(!t||t.length>54)return;if(t===t.toUpperCase()&&!/^(NOS|TV|GPS|FRAG)\b/.test(t)&&/[A-Z]{2}/.test(t))t=t[0]+t.slice(1).toLowerCase();const k=t.toLowerCase();if(S.has(k))return;S.add(k);L.push([e,t])};
  try{for(const e of document.querySelectorAll("button,#ammo,.scZoomBtn")){if(inMap&&!map.contains(e)&&!e.closest("#raceEd"))continue;if(e.disabled||e.closest(skip)||["mClose","bFull","bDev"].includes(e.id)||!e.getClientRects().length)continue;const c=getComputedStyle(e);if(c.visibility==="hidden"||+c.opacity===0)continue;const q=e.getBoundingClientRect();if(q.right<0||q.left>innerWidth||q.bottom<0||q.top>innerHeight)continue;
    const tx=e.innerText?.trim()||"",al=e.getAttribute("aria-label")||e.title||"";add(e,e.id==="ammo"?"Change fire mode":al&&(!tx||tx.length<3)?al:tx||al)}}
  finally{if(pm)b.classList.add("padMode");if(km)b.classList.add("keyMode")}
  const D=P.duty34;if(D?.btn&&D.car&&P.brothers.me.vehicle===D.car.id||D?.runner)for(const e of D.btn||[])add(e,"Patrol: "+e.textContent);return L}
 // what a finger does: down, up, click
 tap(e){if(!e?.isConnected)return;const q=e.getBoundingClientRect(),o={bubbles:true,cancelable:true,composed:true,clientX:q.left+q.width/2,clientY:q.top+q.height/2,pointerId:89,pointerType:"touch",isPrimary:true,button:0,buttons:1};
  const lt=P.hud?.lastTouch;e.dispatchEvent(new PointerEvent("pointerdown",o));setTimeout(()=>{if(!e.isConnected)return;e.dispatchEvent(new PointerEvent("pointerup",{...o,buttons:0}));e.dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true,clientX:o.clientX,clientY:o.clientY}));if(lt!==undefined)P.hud.lastTouch=lt},90);if(lt!==undefined)P.hud.lastTouch=lt}
 mode(){const g=P,m=g.brothers.me,v=m.vehicle&&g.traffic?.byId?.get(m.vehicle);return g.flight?.active?"Flying (planes and the helicopter)":g.drone?.active?"Drone":g.fishing?.active?"Fishing":g.stadium?.active||g.garden?.active?"Football":g.boat?.driving?"Boats and boards":g.boards?.riding?"Boats and boards":v?v.model==="dirtbike"?"Dirt bike (as driving, plus)":"Driving":m.swimming?"Swimming":g.shipment?.active?"Shipment":"On foot"}
 sheet(G){if(this.top){this.top.shut();return}const H=G.hud;if(!H||G._title||H.menu&&!H.menu.el.hidden||document.querySelector("#homeTV.playing iframe")||document.getElementById("gamePanel"))return;const map=!H.el("map").hidden;if(!map&&(G.garage?.open||G.dealers?.open||G.controller.panel()))return;
  const L=this.finds(),M=this.mode(),T=map?null:zYt.find(s=>s[0]===M);
  const X=[];if(!map){X.push(["Map",()=>H.toggleMap(true)],["Phone",()=>G.phone?.toggle(true)],["Next camera",()=>this.cam(G,G.controller,[])]);if(!G.flight?.active)X.push(["Radio",()=>G.radio?.toggle?.()])}
  const have=new Set(X.map(x=>x[0].toLowerCase()).concat("camera","♫ radio","menu"));const B=[...L.filter(l=>!have.has(l[1].toLowerCase())).map(l=>[l[1],()=>this.tap(l[0])]),...X,["Pause menu",()=>H.menu.open()],["Controller settings",()=>this.page()]];
  const e=this.win("list89",`<div class="card64 c89"><header><b class="title64">All buttons</b><small>${this.name(0)} press · ${this.name(1)} back</small><button data-x63 aria-label="Close">✕</button></header><div class="two89"><div class="grid89">${B.map((b,i)=>`<button data-n="${i}">${Hi(b[0])}</button>`).join("")}</div>${T?`<div class="now89"><b>${Hi(M.replace(/ \(.*/,""))}: on the controller</b><dl>${T[1].map(([a,b])=>`<dt>${Hi(this.words(a))}</dt><dd>${Hi(this.words(b))}</dd>`).join("")}</dl></div>`:""}</div></div>`);
  e.querySelector(".grid89").onclick=v=>{const n=v.target.closest("button")?.dataset.n;if(n==null)return;v.stopPropagation();e.shut();const f=B[n][1];requestAnimationFrame(()=>f())};G.haptics?.select?.();G.controller.focus(e.querySelector(".grid89 button"))}
 // PlayStation signs in a text → the names on the pad in use
 words(t){const k=this.kind==="gen"?"xb":this.kind;if(k==="ps")return String(t).replace(/ ?\((A|B|X|Y|LT|RT|LB|RB|LB \/ RB|View|Menu)\)/g,"").replace(/(✕|□|△|○) (Cross|Square|Triangle|Circle)/g,"$1");const n=N89[k];
  return String(t).replace(/(✕|□|△|○) (Cross|Square|Triangle|Circle)/g,"$1").replace(/ ?\((A|B|X|Y|LT|RT|LB|RB|LB \/ RB|View|Menu)\)/g,"").replace(/✕|○|□|△|\b[LR][123]\b|\bShare\b|\bOptions\b|\bTouchpad\b/g,m=>{const i=N89.ps.indexOf(m);return i<0?m:m==="Touchpad"?"hold "+n[9]:n[i]})}
 // ---- the settings ----
 page(){const p=this.pick();const d=p?this.of(p.id)||{}:{},n=i=>N89[this.kind][i],row=(l,k,v,o)=>`<label><span>${l}</span><select data-k="${k}">${o.map(([a,b])=>`<option value="${a}"${String(a)===String(v)?" selected":""}>${b}</option>`).join("")}</select></label>`,oo=[["","Off"],["1","On"]];
  const all=Array.from({length:18},(_,i)=>[i,n(i)]);
  const e=this.win("set89",`<div class="card64 c89"><header><b class="title64">Controller</b><small class="who89"></small><button data-x63 aria-label="Close">✕</button></header><div class="body89">
   <div class="see89" aria-live="polite"></div>
   ${row("Button names","names",this.d.names||"",[["","Automatic"],["ps","PlayStation"],["xb","Xbox"],["nin","Nintendo"]])}
   ${p?row("Swap the sticks","stk",d.stk?1:"",oo)+row(`Swap ${n(4)} ${n(5)} with ${n(6)} ${n(7)}`,"sho",d.sho?1:"",oo)+row(`Swap ${n(0)} with ${n(1)} and ${n(2)} with ${n(3)}`,"abx",d.abx?1:"",oo):""}
   ${p?`<button data-do="wiz">Buttons do the wrong thing? Set up this controller</button><h3>Change buttons</h3>${[...Array(18).keys()].map(i=>row(n(i)+" acts as","m"+i,d.map?.[i]??i,all)).join("")}<button data-do="reset">Back to standard</button>`:'<p>No controller found. Connect it by Bluetooth or cable, then press any button on it.</p>'}
   <h3>Every mode</h3>${zYt.map(([h,L])=>`<details><summary tabindex="0">${Hi(h)}</summary><dl>${L.map(([a,b])=>`<dt>${Hi(this.words(a))}</dt><dd>${Hi(this.words(b))}</dd>`).join("")}</dl></details>`).join("")}</div></div>`,()=>clearInterval(T));
  const T=setInterval(()=>{const q=this.raw,w=e.querySelector(".who89"),s=e.querySelector(".see89");w.textContent=q?q.id.replace(/\s*\((STANDARD GAMEPAD\s*)?(Vendor:.*)?\)\s*$/i,"").slice(0,48)+" · connected":"Not connected";const o=this.on?this.out:null,L=o?o.buttons.map((b,i)=>b.pressed?n(i):0).filter(Boolean):[];s.innerHTML=o?`<i style="--x:${o.axes[0].toFixed(2)};--y:${o.axes[1].toFixed(2)}"></i><b>${L.length?L.map(Hi).join("  "):"Press a button to test it"}</b><i style="--x:${o.axes[2].toFixed(2)};--y:${o.axes[3].toFixed(2)}"></i>`:""; if(!!q!==!!p){this.page()}},90);
  e.addEventListener("change",v=>{const k=v.target.dataset?.k,x=v.target.value;if(!k)return;if(k==="names"){this.d.names=x||undefined;this.skin()}else{const o=this.edit();if(k[0]==="m"){const i=+k.slice(1),t=+x,M=o.map||=Array.from({length:18},(_,j)=>j),was=M[i],j=M.indexOf(t);M[i]=t;if(j>=0&&j!==i)M[j]=was;if(M.every((a,b)=>a===b))delete o.map}else if(x)o[k]=1;else delete o[k]}
   this.save();const y=e.querySelector(".body89").scrollTop;this.page();const f=this.top.querySelector(`[data-k="${k}"]`);this.top.querySelector(".body89").scrollTop=y;if(f)P.controller.focus(f)},true);
  e.addEventListener("click",v=>{const a=v.target.dataset?.do;if(a==="wiz")this.wizard();else if(a==="reset"){delete this.d.pads[this.raw?.id];this.lay=null;this.save();this.page()}});
  P.controller?.focus(e.querySelector("select"))}
 // ---- set up a pad by pressing what is asked: for pads nobody knows ----
 wizard(){const p=this.pick();if(!p)return;const W=[[0,"the bottom button (✕ / A)"],[1,"the right button (○ / B)"],[2,"the left button (□ / X)"],[3,"the top button (△ / Y)"],[4,"the left shoulder (L1 / LB)"],[5,"the right shoulder (R1 / RB)"],[6,"the left trigger (L2 / LT)"],[7,"the right trigger (R2 / RT)"],[8,"Share / View / Select (left of the middle)"],[9,"Options / Menu / Start (right of the middle)"],[10,"the left stick itself (click it)"],[11,"the right stick itself (click it)"],[12,"D-pad up"],[13,"D-pad down"],[14,"D-pad left"],[15,"D-pad right"],["x0","the left stick to the right"],["x1","the left stick down"],["x2","the right stick to the right"],["x3","the right stick down"]];
  const b=Array(18).fill(null),a=[null,null,null,null];let i=0,quiet=0,t0=performance.now(),rest=null,raf=0;
  const e=this.win("wiz89",`<div class="card64 c89 w89"><header><b class="title64">Set up</b><small></small><button data-x63 aria-label="Close">✕</button></header><p>Press</p><h2></h2><p class="sm89">Is it missing? Wait a moment, it goes on by itself.</p><div class="grid89"><button data-s>This one is missing: skip</button></div></div>`,()=>{cancelAnimationFrame(raf);this.busy=false});this.busy=true;
  const show=()=>{e.querySelector("small").textContent=(i+1)+" of "+W.length;const s=typeof W[i][0]==="string";e.querySelector("p").textContent=s?"Push and hold":"Press";e.querySelector("h2").textContent=W[i][1];quiet=0;t0=performance.now()};
  const used=s=>[...b.filter(Boolean).map(v=>v.join()),...a.filter(Boolean).map(v=>"a,"+v[0])].some(v=>v===s||s.startsWith("a,")&&v.startsWith("a,"+s.split(",")[1]+",")&&v.split(",")[2]===s.split(",")[2]);
  const next=()=>{if(++i>=W.length){const o=this.edit();o.b=b;o.a=a;delete o.map;delete o.abx;delete o.sho;delete o.stk;this.lay=null;this.save();e.shut();P.hud?.toast?.("Controller set up",2);this.page();return}show()};e.querySelector("[data-s]").onclick=next;show();
  const step=()=>{raf=requestAnimationFrame(step);const q=this.list().find(v=>v.id===p.id&&v.index===p.index);if(!q)return;const now=performance.now();
   const B=q.buttons.map(v=>v.pressed||v.value>.5),still=!B.some(Boolean)&&(!rest||q.axes.every((v,k)=>Math.abs(v-rest[k])<.2||Math.abs(rest[k])>1.05&&Math.abs(v)>1.05));
   if(!rest){if(now-t0>250&&!B.some(Boolean))rest=[...q.axes];return}if(still){quiet||=now;}else if(!quiet||now-quiet<120)return;
   if(!still){const k=W[i][0];if(typeof k==="string"){const c=q.axes.findIndex((v,j)=>Math.abs(v-rest[j])>.6&&Math.abs(rest[j])<.5&&Math.abs(v)<=1.05);if(c<0)return;a[+k[1]]=[c,Math.sign(q.axes[c]-rest[c])]}
     else{let s=null;const c=B.findIndex((v,j)=>v&&!used("b,"+j));if(c>=0)s=["b",c];else{const x=q.axes.findIndex((v,j)=>Math.abs(v-rest[j])>.6);if(x<0)return;if(Math.abs(rest[x])>1.05)s=["h",x,+q.axes[x].toFixed(3)];else{const r=Math.abs(rest[x])>.8?Math.sign(rest[x]):0;s=["a",x,Math.sign(q.axes[x]-rest[x]),r]}if(used(s.join()))return}b[k]=s}
     this.G?.haptics?.tick?.();next()}
   if(now-t0>14e3)next()};raf=requestAnimationFrame(step)}
 // ---- letters and figures without a keyboard ----
 keys(inp){const num=inp.inputMode==="numeric"||inp.type==="number",back=this.top,up0=inp.maxLength>0&&inp.maxLength<=8;let up=true;const R=num?["123","456","789","0"]:["1234567890","QWERTYUIOP","ASDFGHJKL'","ZXCVBNM-.!"];
  const put=v=>{const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set;s.call(inp,v);inp.dispatchEvent(new Event("input",{bubbles:true}))};this.top=null;
  const e=this.win("kb89",`<div class="card64 c89 k89"><header><output></output><button data-x63 aria-label="Close">✕</button></header>${R.map(r=>`<div>${[...r].map(c=>`<button data-c="${c}">${c}</button>`).join("")}</div>`).join("")}<div><button data-c="caps">abc</button><button data-c=" " class="sp89">Space</button><button data-c="del">⌫</button><button data-c="ok" class="primary64">OK</button></div></div>`,()=>{if(back?.isConnected)this.top=back;if(inp.isConnected)P.controller.focus(inp)});
  const o=e.querySelector("output"),sh=()=>{o.textContent=inp.value||inp.placeholder||"";o.style.opacity=inp.value?1:.5;for(const b of e.querySelectorAll("[data-c]"))if(b.dataset.c.length===1&&/[A-Z]/i.test(b.dataset.c))b.textContent=up||up0?b.dataset.c.toUpperCase():b.dataset.c.toLowerCase()};sh();
  e.addEventListener("click",v=>{const c=v.target.dataset?.c;if(!c)return;if(c==="ok"){inp.dispatchEvent(new Event("change",{bubbles:true}));e.shut();const en=k=>inp.dispatchEvent(new KeyboardEvent(k,{key:"Enter",code:"Enter",keyCode:13,bubbles:true}));en("keydown");en("keyup");return}
   if(c==="caps")up=!up;else if(c==="del")put(inp.value.slice(0,-1));else if(!(inp.maxLength>0&&inp.value.length>=inp.maxLength)){put(inp.value+(c===" "?" ":up||up0?c.toUpperCase():c.toLowerCase()));if(up&&!up0&&c!==" ")up=false}sh()});
  P.controller.focus(e.querySelector('[data-c="G"]')||e.querySelector("[data-c]"))}
 // left and right on a slider; ✕ on a line to type in
 slide(d,s){const st=+d.step||1,n=Math.max(1,Math.round((+d.max-+d.min)/st/20)),v=Math.max(+d.min,Math.min(+d.max,+d.value+s*st*n));if(v===+d.value)return;d.value=v;d.dispatchEvent(new Event("input",{bubbles:true}));d.dispatchEvent(new Event("change",{bubbles:true}))}
 typed(d){return d?.tagName==="TEXTAREA"||d?.tagName==="INPUT"&&!/^(range|checkbox|radio|button|submit|color|file)$/.test(d.type)}
}
const pad89=new Pads89;
// a mark for the pad in use: △ on a PlayStation pad, Y on an Xbox pad
function mark89(i){return N89[pad89.kind==="gen"?"xb":pad89.kind][i]}
