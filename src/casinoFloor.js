import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import * as SFX from './casinoAudio.js';
import {CasinoSession,GAMES,RED,label,STAKE,STAKES,total} from './casinoGames.js';

const $=id=>document.getElementById(id), canvas=document.querySelector('canvas'), panel=$('panel'), games=$('games');
const session=new CasinoSession(), held=new Set(),camera=new THREE.PerspectiveCamera(62,1,.08,140);
const scene=new THREE.Scene();
let renderer,layout,station=null,playing=null,view=null,bet='Red',stake=STAKE,reveal=true,yaw=0,last=0,drag=null,lastButtons=[],shown=500;
// (v1.5.8) where Cal stands (his feet), how the camera looks (pitch), first or third person (from the game: ?view=tp),
// and Cal himself for the third-person view (www/characters/cal.glb, his own idle, walk, run, sprint)
const me=new THREE.Vector3(0,0,17.6),Q=new URLSearchParams(location.search);
// (v1.6.3) embed=table: the game walks you round the floor itself now (casino.js); this page is only the seat, its game
// opened by the game's message ({kilnPlay: the station, your cash}), and what's left handed back as you get up
const TABLE=Q.get('embed')==='table';
const savedView=(()=>{try{return localStorage.getItem('kilnView');}catch(e){return null;}})();
let pitch=0,third=(savedView||'tp')==='tp',sprint=false,cal=null,mixer=null,acts={},curAct=null,facing=Math.PI,speedNow=0,camPos=null,navT=0,padSeen=false;
const history=[],seen=new Set();
const SLOTS=['prism','corsair','lunar','orchard'],CABS=[...SLOTS,'draw'];
const rules={roulette:'Single zero. Red, black, odd and even pay evens; a single number pays 35 to 1.',
 blackjack:'Beat the dealer without going over 21. Dealer stands on 17. Blackjack pays 3 to 2.',
 baccarat:'Back the Player, the Banker or a Tie. Banker pays 0.95 to 1, a Tie 8 to 1.',
 poker:'Ante, see three cards, then Play (a second ante) or Fold. Dealer qualifies with queen high.',
 draw:'Jacks or Better. Hold any cards, then draw once.',
 prism:'Three Rainbows pay 25×. Three different gems with a Rainbow return the stake.',
 corsair:'Three Chests pay 25×. The Compass is wild in a pair: a matching set pays 5×.',
 lunar:'Three Vaults pay 25×. A matching left pair re-spins the last reel once.',
 orchard:'Three Sevens pay 25×. A Cherry on the first reel returns the stake.'};
const KIND={roulette:'Table game',blackjack:'Table game',baccarat:'Table game',poker:'Table game',draw:'Video poker',prism:'Video slot',corsair:'Video slot',lunar:'Video slot',orchard:'Video slot'};
const TAG={roulette:'Single zero · 35 to 1 straight up',blackjack:'Blackjack pays 3 to 2',baccarat:'Player · Banker · Tie',poker:'Ante & Play · queen qualifies',draw:'Jacks or Better · royal 250×',
 prism:'Three reels · rainbow scatter',corsair:'Three reels · wild compass',lunar:'Three reels · orbit re-spin',orchard:'Three reels · cherry return'};
const SYM={Amber:'🟠',Jade:'🟢',Opal:'⚪',Ruby:'🔴',Rainbow:'🌈',Anchor:'⚓',Compass:'🧭',Sail:'⛵',Map:'🗺️',Chest:'💰',Moon:'🌙',Orbit:'🪐',Comet:'☄️',Nova:'✨',Vault:'🔐',Cherry:'🍒',Plum:'🍇',Lemon:'🍋',Bell:'🔔',Seven:'7️⃣'};
const REELS={prism:['Amber','Jade','Opal','Ruby','Rainbow'],corsair:['Anchor','Compass','Sail','Map','Chest'],lunar:['Moon','Orbit','Comet','Nova','Vault'],orchard:['Cherry','Plum','Lemon','Bell','Seven']};
const PAY=[['Royal flush',250],['Straight flush',50],['Four of a kind',25],['Full house',9],['Flush',6],['Straight',4],['Three of a kind',3],['Two pair',2],['Jacks or better',1]];
const wheelOrder=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const fmt=v=>(Math.round(v*10)/10).toLocaleString('en-GB');

function node(tag,content,cls,parent=games){const el=document.createElement(tag);if(content!=null)el.textContent=content;if(cls)el.className=cls;parent.append(el);return el;}
function button(text,action,parent=games,cls=''){const b=node('button',text,cls,parent);b.onclick=action;return b;}
// the purse: counts towards the balance, glowing on a win
function purse(value,force){
  const el=$('credits'),from=shown,to=value;shown=to;
  const box=el.parentElement;box.classList.remove('up','down');void box.offsetWidth;
  if(!force&&to!==from)box.classList.add(to>from?'up':'down');
  const t0=performance.now(),run=t=>{const k=Math.min(1,(t-t0)/600);const v=from+(to-from)*(1-(1-k)**3);el.textContent=fmt(v);for(const p of games.querySelectorAll('.purse b'))p.textContent=fmt(v);if(k<1)requestAnimationFrame(run);};
  requestAnimationFrame(run);
}
function leave(){if(playing){closeTable();return;}if(window.parent!==window)window.parent.postMessage('kiln-exit',location.origin);else{me.set(0,0,18.5);yaw=0;}}
$('exit').onclick=leave;
function closeTable(){SFX.click();if(session.round){session.finish(0,'Left table');}playing=null;view=null;reveal=true;panel.close();camPos=null;held.clear();purse(session.credits);
  if(TABLE&&window.parent!==window)window.parent.postMessage({kilnDone:session.credits},location.origin);}
panel.addEventListener('cancel',e=>{e.preventDefault();closeTable();});

// --- cards ------------------------------------------------------------------------------------------------------------
function card(c,parent,{back=false,hold=null,idx=0}={}){
  const fresh=!seen.has(c+(back?'b':''));seen.add(c+(back?'b':''));
  const el=node(hold?'button':'div',null,'card'+(back?' back':'')+(fresh?' deal':''),parent);
  el.style.animationDelay=(fresh?idx*.09:0)+'s';
  if(back){el.setAttribute('aria-label','Face-down card');return el;}
  const t=label(c),rank=t.slice(0,-1),suit=t.slice(-1);if(/[♦♥]/.test(suit))el.classList.add('red');
  el.setAttribute('aria-label',rank+suit);
  for(const pos of ['tl','br']){const k=node('span',null,'c '+pos,el);node('b',rank,null,k);node('i',suit,null,k);}
  node('span',suit,'pip',el);
  if(hold){const on=view.held.includes(idx);el.classList.toggle('held',on);el.setAttribute('aria-pressed',String(on));el.onclick=()=>act(idx);}
  return el;
}
function hand(title,list,{hide=[],totalText=null,hold=false}={}){
  const h=node('div',null,'hand'),t=node('small',title,null,h);if(totalText!=null)node('span',totalText,'total',t);
  const row=node('div',null,'cards',h);list.forEach((c,i)=>card(c,row,{back:hide.includes(i),hold:hold?true:null,idx:i}));
  return h;
}
const bjTotal=cs=>total(cs),bacVal=c=>{const r=c%13+2;return r===14?1:Math.min(r,10)%10;},bacTotal=cs=>cs.reduce((s,c)=>s+bacVal(c),0)%10;
function act(a){SFX.click();const before=view?.player?.length||0;view=session.action(a);if((view?.player?.length||0)>before)SFX.card();if(view?.done){purse(session.credits);outcome(view);}draw();}
// (v1.6.1) how a round ended: a sound, and on the slots a shower of coins and a banner for a big one
function outcome(r){if(!r)return;const m=r.payout/(r.stake||1);if(r.payout>r.stake){SFX.win(m);if(SLOTS.includes(playing)||playing==='draw')setTimeout(()=>coins(m),60);}else if(r.payout>0)SFX.push();else SFX.lose();}
function coins(m){const box=document.createElement('div');box.className='coins';const n=m>=20?70:m>=5?40:18;
  for(let i=0;i<n;i++){const c=document.createElement('i');c.style.left=(Math.random()*100)+'%';c.style.animationDelay=(Math.random()*(m>=5?1.4:.8))+'s';c.style.setProperty('--dx',(Math.random()*80-40)+'px');c.style.setProperty('--r',(Math.random()*720-360)+'deg');box.append(c);}
  if(m>=5){const b=document.createElement('b');b.className='bigwin'+(m>=20?' mega':'');b.textContent=m>=20?'MEGA WIN':'BIG WIN';box.append(b);}
  panel.append(box);setTimeout(()=>box.remove(),3200);}

// --- roulette -----------------------------------------------------------------------------------------------------------
function rouletteWheel(parent,number,spin){
  const dial=node('div',null,'roulette-dial'+(spin?' spin':''),parent),step=360/37;
  const rotor=node('div',null,'rotor',dial);
  rotor.style.background='conic-gradient(from '+(-step/2)+'deg,'+wheelOrder.map((n,i)=>(n===0?'#1f7a4b':RED.includes(n)?'#a52e38':'#1d1d1f')+' '+(i*step)+'deg '+((i+1)*step)+'deg').join(',')+')';
  wheelOrder.forEach((n,i)=>{const l=node('span',String(n),'pocket',rotor);l.style.setProperty('--angle',i*step+'deg');});
  const hub=node('div',null,'wheel-hub',dial);node('b','K&C',null,hub);
  if(number!==null){const track=node('div',null,'ball-track',dial);track.style.setProperty('--stop',(wheelOrder.indexOf(number)*step)+'deg');node('i',null,'ball',track);}
}
function rouletteBoard(parent,result){
  const board=node('div',null,'board',parent),busy=!!session.round||!reveal;
  const cell=(v,txt,cls)=>{const b=button(txt,()=>{bet=v;draw();},board,cls);b.setAttribute('aria-pressed',String(bet===v));b.disabled=busy;if(result!==null&&v===result)b.classList.add('hit');return b;};
  cell(0,'0','z');
  for(const row of [3,2,1])for(let col=0;col<12;col++){const n=col*3+row;cell(n,String(n),RED.includes(n)?'r':'b');}
  ['Red','Black','Odd','Even'].forEach((v,i)=>{const b=cell(v,v.toUpperCase(),'out'+(v==='Red'?' r':v==='Black'?' b':''));if(!i)b.style.gridColumn='2 / span 3';});
}

// --- slots ----------------------------------------------------------------------------------------------------------------
function reels(parent,kind,picks,spin){
  // (v1.6.1) a window of three rows on each reel, the middle row on the payline; spinning, a blurred strip that runs
  // long and settles with a little bounce, the reels stopping left to right
  const box=node('div',null,'reels payline',parent),syms=REELS[kind],L=syms.length;
  picks.forEach((p,i)=>{
    const reel=node('div',null,'reel'+(spin?' spin':''),box),strip=node('div',null,'strip',reel);
    const at=Math.max(0,syms.indexOf(p)),above=syms[(at+L-1)%L],below=syms[(at+1)%L];
    const list=spin?[...Array.from({length:18+i*7},(_,k)=>syms[(k*3+i*7+p.length)%L]),above,p,below]:[above,p,below];
    list.forEach((s,k)=>{const sy=node('div',null,'sym'+(k===list.length-2?' mid':''),strip);node('i',SYM[s]||s,null,sy);node('small',s,null,sy);});
    strip.style.setProperty('--n',list.length);
    if(spin){strip.style.setProperty('--end',-(list.length-3)/list.length*100+'%');strip.style.setProperty('--t',(1.0+i*.32)+'s');}
  });
  return box;
}
// --- the panel ------------------------------------------------------------------------------------------------------------
function draw(){
  games.replaceChildren();
  const top=node('div',null,'top'),pb=node('div',null,'purse',top);node('span',null,'chip-icon',pb);
  node('b',fmt(reveal?session.credits:shown),null,pb);node('small','chips',null,pb);
  button(session.round?'Forfeit & stand up':'Stand up',closeTable,top);
  const title=node('div',null,'title');node('h1',GAMES[playing],null,title);node('p',rules[playing],null,title);
  const done=view?.done&&reveal;
  const felt=node('div',null,'felt '+(SLOTS.includes(playing)?'slot':playing));
  if(playing==='roulette'){
    const result=view?.done?Number(view.message.split(' ')[0]):null;
    const w=node('div',null,'rwrap',felt);rouletteWheel(w,result,view?.done&&!reveal);
    const side=node('div',null,null,w);side.style.flex='1';
    node('p',history.length?'Last numbers':'Pick a bet on the board, then spin.','hint',side);
    const hs=node('div',null,'history',side);for(const n of history.slice(0,12))node('span',String(n),n===0?'g':RED.includes(n)?'r':'',hs);
    node('p','Your bet: '+(typeof bet==='number'?'number '+bet:bet)+' · pays '+(typeof bet==='number'?'35 to 1':'evens'),'hint',side).style.marginTop='8px';
    rouletteBoard(felt,done?result:null);
  }else if(playing==='baccarat'){
    const bets=node('div',null,'bets',felt);
    for(const [v,p] of [['Player','1 to 1'],['Banker','0.95 to 1'],['Tie','8 to 1']]){
      const b=button(null,()=>{bet=v;draw();},bets);node('span',v.toUpperCase(),null,b);node('small',p,null,b);b.setAttribute('aria-pressed',String(bet===v));
    }
    if(view?.player?.length){const vs=node('div',null,'vs',felt);vs.style.marginTop='10px';
      vs.append(hand('Player',view.player,{totalText:bacTotal(view.player)}),hand('Banker',view.dealer,{totalText:bacTotal(view.dealer)}));}
  }else if(playing==='blackjack'){
    const d=view?.dealer||[],pl=view?.player||[];
    felt.append(hand('Dealer',d,{hide:d.length&&!view.done?[1]:[],totalText:d.length?(view.done?bjTotal(d):bjTotal([d[0]])):null}));
    felt.append(hand('You',pl,{totalText:pl.length?bjTotal(pl):null}));
  }else if(playing==='poker'){
    const d=view?.dealer||[],pl=view?.player||[];
    felt.append(hand('Dealer',d,{hide:view?.done?[]:[0,1,2]}));felt.append(hand('You',pl));
  }else if(playing==='draw'){
    felt.append(hand(view?.done?'Final hand':view?'Hold the cards to keep':'Your hand',view?.player||[],{hold:!!view&&!view.done}));
    const pt=node('div',null,'paytable');const won=done&&view.payout?view.payout/view.stake:0;
    for(const [n,m] of PAY){node('span',n,won===m?'on':null,pt);node('span',m+'×',null,pt);}
    games.insertBefore(pt,felt.nextSibling);
  }else{
    const cab=node('div',null,'cab',felt),img=node('img',null,null,cab);img.src='assets/casino/'+playing+'.png';img.alt='';
    const right=node('div',null,null,cab);right.style.flex='1';
    const picks=view?.done?view.message.split('   ·   '):REELS[playing].slice(0,3).reverse();
    const box=reels(right,playing,picks,view?.done&&!reveal);if(done&&view.payout)box.classList.add('win');
    if(done&&view.feature)node('p','★ '+view.feature,'hint',right).style.marginTop='6px';
  }
  if(done){
    const r=node('div',null,'result '+(view.payout>view.stake?'win':view.payout>0?'push':'lose'));
    const msg=rules[playing]&&!SLOTS.includes(playing)?view.message.replace(/\s+/g,' '):view.payout?'Winning spin':'No win this time';
    node('span',msg,null,r);node('b',view.payout>view.stake?'+'+fmt(view.payout-view.stake):view.payout>0?'Stake back':'−'+fmt(view.stake),null,r);
  }
  if(!session.round&&reveal){
    const st=node('div',null,'stakes');node('small','Stake',null,st);
    for(const v of STAKES){const c=button(String(v),()=>{stake=v;SFX.chip(2);draw();},st,'chip');c.dataset.v=v;c.setAttribute('aria-pressed',String(stake===v));c.disabled=v>session.credits;c.setAttribute('aria-label',v+' chips');}
  }
  const line=node('div',null,'buttons');
  if(!reveal){button(playing==='roulette'?'No more bets…':'Spinning…',null,line).disabled=true;}
  else if(session.round){
    if(playing==='blackjack'){button('Hit',()=>act('Hit'),line,'primary');button('Stand',()=>act('Stand'),line);}
    if(playing==='poker'){button('Play · '+view.ante,()=>act('Play'),line,'primary').disabled=session.credits<view.ante;button('Fold',()=>act('Fold'),line);}
    if(playing==='draw')button('Draw',()=>act('Draw'),line,'primary');
  }else{
    if(stake>session.credits)stake=STAKES.filter(v=>v<=session.credits).pop()||STAKES[0];
    const verb=playing==='roulette'||SLOTS.includes(playing)?'Spin':'Deal';
    const play=button(verb+' · '+stake+' chips',start,line,'primary');play.disabled=session.credits<stake;
    if(session.credits<STAKES[0])button('Refill practice chips',()=>{session.credits=500;view=null;purse(500);draw();},line);
  }
  if(document.body.classList.contains('pad'))node('p','✕ select · △ / R2 '+(playing==='roulette'||SLOTS.includes(playing)?'spin':'deal')+(playing==='blackjack'?' · □ stand':playing==='poker'?' · □ fold':'')+' · L1 / R1 stake · D-pad move · ○ stand up','hint').style.cssText='margin-top:10px;opacity:.8;font-size:12px';
  (games.querySelector('.buttons .primary:not(:disabled)')||games.querySelector('.buttons button'))?.focus({preventScroll:true});
}
function start(){
  const before=session.credits,r=session.start(playing,bet,stake);if(!r)return;
  seen.clear();view=r;purse(before-stake);SFX.chip(Math.ceil(stake/20));
  if(SLOTS.includes(playing))SFX.reelSpin([1.0,1.32,1.64]);else if(playing==='roulette')SFX.roulette(3.0);else{SFX.card();setTimeout(SFX.card,140);setTimeout(SFX.card,280);}
  if(playing==='roulette'||SLOTS.includes(playing)){
    reveal=false;draw();
    if(playing==='roulette'){const w=nearestWheel();if(w)spinning={wheel:w,at:performance.now()};}
    setTimeout(()=>{if(view!==r)return;reveal=true;if(playing==='roulette')history.unshift(Number(r.message.split(' ')[0]));purse(session.credits);draw();outcome(r);},playing==='roulette'?3100:1800);
  }else{if(r.done){purse(session.credits);outcome(r);}draw();}
}
// seated: above your stool, looking at the felt (or the screen), the table framed in the room left by the panel
function seat(st){
  const cab=CABS.includes(st.kind),portrait=innerHeight>innerWidth;let c,t;
  if(cab){const zc=st.z-1.85;c=[st.x,1.47,zc+1.05];t=[st.x,1.52,zc];}
  else{const zt=st.z-2.45,rou=st.kind==='roulette';c=[st.x+(rou?.45:0),1.64,zt+1.62];t=[st.x-(rou?.75:0),.97,zt-.05];}
  camera.position.set(...c);
  let yw=Math.atan2(-(t[0]-c[0]),-(t[2]-c[2])),pt=Math.atan2(t[1]-c[1],Math.hypot(t[0]-c[0],t[2]-c[2]));
  const r=panel.getBoundingClientRect(),tv=Math.tan(camera.fov*Math.PI/360);
  if(portrait)pt-=Math.atan(r.height/innerHeight*tv);else yw-=Math.atan(r.width/innerWidth*tv*camera.aspect);
  yaw=yw;camera.rotation.set(pt,yw,0,'YXZ');
}
function nearestWheel(){let best=null,d=1e9;const v=new THREE.Vector3();for(const w of wheels){w.getWorldPosition(v);const k=v.distanceTo(camera.position);if(k<d){d=k;best=w;}}return best;}
function use(){if(!station||playing)return;SFX.click();
  if(station.kind==='exit'){leave();return;}
  playing=station.kind;bet=playing==='baccarat'?'Player':'Red';view=null;reveal=true;held.clear();seen.clear();
  panel.showModal();draw();seat(station);
}
$('use').onclick=use;
if(TABLE){
  const st=document.createElement('style');st.textContent='#exit,#pad,#prompt,#viewBtn,#joy,#reticle{display:none!important}';document.head.append(st);
  const sm=document.querySelector('.purse small');if(sm)sm.textContent='your cash';
  let want=null;
  const go=()=>{if(!want||!layout)return;const m=want;want=null;
    const list=layout.stations.filter(s=>s.kind===m.kind);station=list.reduce((b,s)=>!b||Math.hypot(s.x-m.x,s.z-m.z)<Math.hypot(b.x-m.x,b.z-m.z)?s:b,null);if(!station)return;
    me.set(station.x,0,station.z);session.credits=Math.max(0,m.cash|0);purse(session.credits,true);playing=null;use();};
  window.addEventListener('message',e=>{if(e.origin!==location.origin||!e.data?.kilnPlay)return;want=e.data.kilnPlay;go();});
  (function wait(){if(layout)go();else setTimeout(wait,200);})();
  setInterval(go,300);
}
for(const b of document.querySelectorAll('[data-m]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.add(b.dataset.m);};b.onlostpointercapture=()=>held.delete(b.dataset.m);
}
// (v1.6.1) touch: the left third of the screen is a stick that appears where the thumb lands, the rest drags the view
const joy={id:null,ox:0,oy:0,x:0,y:0},joyEl=document.createElement('div');joyEl.id='joy';joyEl.innerHTML='<i></i>';joyEl.hidden=true;document.body.append(joyEl);
canvas.onpointerdown=e=>{
  if(!playing&&e.pointerType!=='mouse'&&e.clientX<innerWidth*.38&&joy.id===null){canvas.setPointerCapture(e.pointerId);joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.x=joy.y=0;joyEl.hidden=false;joyEl.style.left=e.clientX+'px';joyEl.style.top=e.clientY+'px';joyEl.firstChild.style.transform='';return;}
  canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.pointerId];};
canvas.addEventListener('pointermove',e=>{if(e.pointerId!==joy.id)return;let dx=e.clientX-joy.ox,dy=e.clientY-joy.oy;const r=Math.hypot(dx,dy),R=56;if(r>R){dx*=R/r;dy*=R/r;}joy.x=dx/R;joy.y=dy/R;joyEl.firstChild.style.transform=`translate(${dx}px,${dy}px)`;});
canvas.addEventListener('lostpointercapture',e=>{if(e.pointerId===joy.id){joy.id=null;joy.x=joy.y=0;joyEl.hidden=true;}});
canvas.onpointermove=e=>{if(e.pointerId===joy.id)return;if(drag!==null){yaw-=(e.clientX-drag[0])*.006;pitch=Math.max(-1.1,Math.min(1.1,pitch-(e.clientY-drag[1])*.005));drag=[e.clientX,e.clientY,e.pointerId];}};
canvas.onlostpointercapture=e=>{if(drag&&(drag[2]===undefined||drag[2]===e.pointerId))drag=null;};
// (v1.6.1) the view button: first or third person, on screen for touch
const vb=document.createElement('button');vb.id='viewBtn';document.querySelector('header .right').prepend(vb);vb.onclick=()=>toggleView();
function viewBtn(){vb.textContent=third?'👁 First person':'👁 Third person';}viewBtn();
for(const ev of ['pointerdown','keydown','touchstart'])window.addEventListener(ev,()=>SFX.unlock(),{capture:true,passive:true});
const keys={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',KeyD:'right',ArrowLeft:'turnLeft',ArrowRight:'turnRight',ShiftLeft:'run',ShiftRight:'run'};
window.onkeydown=e=>{if(playing)return;if(keys[e.code]){e.preventDefault();held.add(keys[e.code]);}
  if(!e.repeat&&(e.code==='KeyE'||e.code==='Enter')){e.preventDefault();use();}if(!e.repeat&&(e.code==='KeyV'||e.code==='KeyC'))toggleView();if(e.code==='Escape')leave();};
window.onkeyup=e=>held.delete(keys[e.code]);window.onblur=()=>held.clear();
function walkable(x,z){return Math.abs(x)<30.4 && Math.abs(z)<20.35 && !layout.obstacles.some(([a,b,hw,hd])=>Math.abs(x-a)<hw+.29&&Math.abs(z-b)<hd+.29);}
// (v1.5.8) the pad: inside the game's frame on Android the page's own navigator.getGamepads() comes back empty or
// stale, so read the game's first (the same origin), the same pad the rest of the game is played with
function readPad(){
  const pick=list=>{let any=null;for(const p of list||[])if(p&&p.connected){if(p.mapping==='standard')return p;if(!any&&p.buttons.length>=12)any=p;}return any;};
  let gp=null;if(window.parent!==window){try{gp=pick(window.parent.navigator.getGamepads?.());}catch(e){}}
  if(!gp){try{gp=pick(navigator.getGamepads?.());}catch(e){}}
  return gp;
}
function toggleView(){third=!third;try{localStorage.setItem('kilnView',third?'tp':'fp');}catch(e){}viewBtn();if(cal)cal.visible=third&&!playing;try{window.parent.postMessage({kilnView:third?'tp':'fp'},location.origin);}catch(e){}prompt(station);}
// at a table: the stick or the D-pad moves between the buttons on the panel, the nearest one that way
function nav(dx,dy){
  const items=[...games.querySelectorAll('button:not(:disabled)')];if(!items.length)return;
  const cur=document.activeElement&&items.includes(document.activeElement)?document.activeElement:null;
  if(!cur){items[0].focus();return;}
  const a=cur.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2;let best=null,bs=1e9;
  for(const b of items){if(b===cur)continue;const r=b.getBoundingClientRect(),x=r.left+r.width/2-ax,y=r.top+r.height/2-ay;
    const along=x*dx+y*dy,across=Math.abs(x*dy-y*dx);if(along<=4)continue;const sc=along+across*2.2;if(sc<bs){bs=sc;best=b;}}
  (best||cur).focus();best?.scrollIntoView?.({block:'nearest'});
}
function stakeStep(d){const chips=[...games.querySelectorAll('.stakes button.chip:not(:disabled)')];if(!chips.length)return;const vs=chips.map(c=>+c.dataset.v);let i=vs.indexOf(stake);i=Math.max(0,Math.min(vs.length-1,(i<0?0:i)+d));stake=vs[i];draw();}
let lastStation;
function frame(t){
  const dt=Math.min(.05,(t-last)/1000);last=t;
  const gp=readPad(),dz=v=>Math.abs(v)>.17?Math.sign(v)*(Math.abs(v)-.17)/.83:0,axis=i=>dz(gp?.axes[i]||0);
  const buttons=gp?gp.buttons.map(b=>b.pressed):[],tap=i=>buttons[i]&&!lastButtons[i];
  if(gp&&buttons.some(Boolean))SFX.unlock();
  if(gp&&!padSeen&&(buttons.some(Boolean)||gp.axes.some(a=>Math.abs(a)>.4))){padSeen=true;document.body.classList.add('pad');prompt(station);}
  if(TABLE&&!playing){lastButtons=buttons;return;}   // (up from the seat: hidden, and nothing to draw)
  if(playing){
    // Cross presses, Circle / Options stand up, Triangle / R2 spin or deal (the main button), Square the other one
    // (Stand, Fold), L1 / R1 the stake, the D-pad or the left stick move between the buttons
    if(tap(1)||tap(9))closeTable();
    else if(tap(3)||tap(7))(games.querySelector('.buttons .primary:not(:disabled)'))?.click();
    else if(tap(2)){const bs=[...games.querySelectorAll('.buttons button:not(:disabled)')];(bs.find(b=>!b.classList.contains('primary')))?.click();}
    else if(tap(4)||tap(5))stakeStep(tap(5)?1:-1);
    else if(tap(0))document.activeElement?.click();
    else{
      const sx=axis(0),sy=axis(1),dir=tap(12)?[0,-1]:tap(13)?[0,1]:tap(14)?[-1,0]:tap(15)?[1,0]:null;
      if(dir){nav(...dir);navT=.35;}
      else if(Math.hypot(sx,sy)>.6){navT-=dt;if(navT<=0){nav(...(Math.abs(sx)>Math.abs(sy)?[Math.sign(sx),0]:[0,Math.sign(sy)]));navT=navT<-1?.16:.3;}}
      else navT=0;
      const ry=axis(3);if(Math.abs(ry)>.2)games.scrollBy?.(0,ry*dt*600);
    }
    if(cal)cal.visible=false;
  }else{
    // the left stick walks (pushed right over, a run; L3 or Shift, a sprint), the right stick looks, Cross sits down,
    // the touchpad (or Share, V) swaps first and third person, Options leaves
    if(tap(10))sprint=!sprint;
    if(tap(17)||tap(8)||tap(11)||tap(3)||tap(13))toggleView();
    if(tap(9)){leave();lastButtons=buttons;return;}
    let ahead=Number(held.has('forward'))-Number(held.has('back'))-axis(1)-joy.y,right=Number(held.has('right'))-Number(held.has('left'))+axis(0)+joy.x;
    const mag=Math.min(1,Math.hypot(ahead,right));
    if(mag<.1)sprint=false;
    yaw+=dt*2.25*(Number(held.has('turnLeft'))-Number(held.has('turnRight')));
    const lx=axis(2),ly=axis(3),curve=v=>Math.sign(v)*v*v;
    yaw-=curve(lx)*dt*3.2;pitch=Math.max(-1.1,Math.min(1.1,pitch-curve(ly)*dt*2.2));
    const run=held.has('run')||sprint,want=mag<.1?0:run?5.4:mag>.82?4.0:1.9*Math.max(.45,mag/.82);
    speedNow+=(want-speedNow)*Math.min(1,dt*9);
    const k=dt*speedNow/Math.max(.001,Math.hypot(ahead,right)),cs=Math.cos(yaw),sn=Math.sin(yaw);
    const mx=k*(right*cs-ahead*sn),mz=k*(-ahead*cs-right*sn),x=me.x+mx,z=me.z+mz;
    if(walkable(x,me.z))me.x=x;if(walkable(me.x,z))me.z=z;
    if(mag>.1){const f=Math.atan2(mx,mz);facing+=Math.atan2(Math.sin(f-facing),Math.cos(f-facing))*Math.min(1,dt*10);}
    place(dt,mag>.1);
    if(mag>.1){stepT-=dt*speedNow;if(stepT<=0){stepT=.78;SFX.footstep();}}
    let best=1.85;station=null;
    for(const s of layout.stations){const d=Math.hypot(s.x-me.x,s.z-me.z);if(d<best){best=d;station=s;}}
    if(station!==lastStation){lastStation=station;prompt(station);}
    if(tap(0))use();
  }
  if(mixer)mixer.update(dt);
  updateGuests(dt);
  lastButtons=buttons;animate(t,dt);composer.render();
}
// the camera: at his eyes (first person, a gentle step bob) or behind and above his shoulder (third person, pulled
// in short of the walls and the tables)
function place(dt,moving){
  bob+=moving?dt*(speedNow>3?11:8.5):0;
  if(cal){cal.visible=third;cal.position.set(me.x,0,me.z);cal.rotation.y=facing;animCal();}
  if(!third){
    camera.position.set(me.x,1.65+(moving?Math.sin(bob)*(speedNow>3?.035:.025):0),me.z);
    camera.rotation.set(pitch,yaw,0,'YXZ');return;
  }
  const cp=Math.cos(pitch*.8),dist=2.7,look=new THREE.Vector3(me.x,1.45,me.z);
  const back=new THREE.Vector3(Math.sin(yaw)*cp,-Math.sin(pitch*.8)+.18,Math.cos(yaw)*cp).normalize();
  let d=dist;for(;d>.6;d-=.15){const q=look.clone().addScaledVector(back,d);if(walkable(q.x,q.z)&&q.y>.3&&q.y<4.2)break;}
  const want=look.clone().addScaledVector(back,d).add(new THREE.Vector3(Math.cos(yaw)*.35,0,-Math.sin(yaw)*.35));
  camPos=camPos?camPos.lerp(want,Math.min(1,dt*12)):want;
  camera.position.copy(camPos);camera.lookAt(look.x+Math.cos(yaw)*.35,look.y,look.z-Math.sin(yaw)*.35);
}
function animCal(){
  if(!mixer)return;
  const name=speedNow<.25?'standing_relax':speedNow<2.8?'walk':speedNow<4.7?'run_a':'sprint',a=acts[name]||acts.walk;
  if(!a)return;
  a.timeScale=name==='walk'?speedNow/1.35:name==='run_a'?speedNow/3.8:name==='sprint'?speedNow/5.2:1;
  if(curAct!==a){a.reset().play();if(curAct)curAct.crossFadeTo(a,.22,false);curAct=a;}
}
async function loadCal(){
  try{
    const g=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('characters/cal.glb');
    cal=g.scene;cal.traverse(o=>{if(o.isMesh){o.frustumCulled=false;if(o.material){o.material.envMapIntensity=.6;}}});
    // (his height: the game's Cal is 1.8 m)
    const box=new THREE.Box3().setFromObject(cal),h=box.max.y-box.min.y||1.8;cal.scale.setScalar(1.8/h);
    mixer=new THREE.AnimationMixer(cal);
    for(const c of g.animations)if(/^(standing_relax|walk|run_a|sprint)$/.test(c.name)){
      // (in place: the walk's forward travel comes off the root, the stick moves him)
      for(const tr of c.tracks)if(/\.position$/.test(tr.name)&&/hips|root|pelvis/i.test(tr.name)){const v=tr.values;for(let i=0;i<v.length;i+=3){v[i]=v[0];v[i+2]=v[2];}}
      acts[c.name]=mixer.clipAction(c);
    }
    cal.visible=third&&!playing;scene.add(cal);
  }catch(e){console.warn('Cal for the third-person view',e);}
}
let bob=0,stepT=0;
// ---------------------------------------------------------------------------------------------------------------------
// (v1.6.1) guests: people on the floor. Some stand at the slots and the tables playing (they step away when you come
// to that seat), the rest stroll between them. Three of the game's townsfolk, cloned, each at their own height.
const guests=[];
function lineClear(ax,az,bx,bz){const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.4);for(let i=1;i<=n;i++){const k=i/n;if(!walkable(ax+(bx-ax)*k,az+(bz-az)*k))return false;}return true;}
function faceStation(s){let best=null,bd=9;for(const [a,b,hw,hd] of layout.obstacles){const dx=Math.max(Math.abs(s.x-a)-hw,0),dz=Math.max(Math.abs(s.z-b)-hd,0),d=Math.hypot(dx,dz);if(d<bd){bd=d;best=[a,b,hw,hd];}}
  if(!best)return 0;const [a,b,hw,hd]=best,px=Math.max(a-hw,Math.min(a+hw,s.x)),pz=Math.max(b-hd,Math.min(b+hd,s.z));return Math.atan2(px-s.x,pz-s.z);}
function freeStation(){const list=layout.stations.filter(s=>s.kind!=='exit'&&!guests.some(g=>g.st===s)&&Math.hypot(s.x-me.x,s.z-me.z)>3);return list[Math.floor(Math.random()*list.length)];}
function walkTo(g,x,z){g.tx=x;g.tz=z;g.mode='walk';}
function wander(g){
  for(let i=0;i<14;i++){
    if(Math.random()<.5){const s=freeStation();if(s&&lineClear(g.x,g.z,s.x,s.z)){g.st=s;walkTo(g,s.x,s.z);return;}}
    const x=(Math.random()*2-1)*28,z=(Math.random()*2-1)*18;if(walkable(x,z)&&lineClear(g.x,g.z,x,z)&&Math.hypot(x-g.x,z-g.z)>4){g.st=null;walkTo(g,x,z);return;}
  }
  g.mode='idle';g.t=2;
}
async function loadGuests(){
  try{
    const L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const src=(await Promise.all(['casual','woman','sophia','lace'].map(n=>L.loadAsync('characters/'+n+'.glb').then(g=>(g.own=n==='sophia'||n==='lace',g)).catch(()=>null)))).filter(Boolean);
    if(!src.length)return;
    for(const g of src)for(const c of g.animations)if(c.name==='walk')for(const tr of c.tracks)if(/\.position$/.test(tr.name)&&/hips|root|pelvis/i.test(tr.name)){const v=tr.values;for(let i=0;i<v.length;i+=3){v[i]=v[0];v[i+2]=v[2];}}
    const N=matchMedia('(pointer:coarse)').matches?12:16;
    for(let i=0;i<N;i++){
      const S=src[i%src.length],o=SkeletonUtils.clone(S.scene);
      o.traverse(m=>{if(m.isMesh){m.frustumCulled=false;if(m.material)m.material.envMapIntensity=.6;}});
      // the townsfolk are coloured from an 8 x 1 palette (skin, hair, top, trousers, shoes, eyes, trim): dressed for a night out
      // (Sophia and the woman in lace come in their own clothes)
      if(!S.own){const SK=[0xf1c6a8,0xd9a07c,0xb47a56,0x8a5636,0x5e3a24],HA=[0x1a1410,0x3b2618,0x7a5230,0xc9a36a,0x6b6b6b],TOP=[0x1c1c22,0x7a1222,0xe8e2d6,0x1e2c4c,0x2e4a3a,0x5a2a5e,0xb08a3c],LEG=[0x15151a,0x24242c,0x2b2b38,0x3a2c22];
        const pk=a=>a[Math.floor(Math.random()*a.length)],cols=[pk(SK),pk(HA),pk(TOP),pk(LEG),pk([0x111111,0x2a1a12,0xdddddd]),0x2a1c12,0xc9a35a,0x808080],d=new Uint8Array(32);
        cols.forEach((c,k)=>{d[k*4]=c>>16&255;d[k*4+1]=c>>8&255;d[k*4+2]=c&255;d[k*4+3]=255;});
        const t=new THREE.DataTexture(d,8,1,THREE.RGBAFormat);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=t.minFilter=THREE.NearestFilter;t.needsUpdate=true;
        o.traverse(m=>{if(m.isMesh&&m.material?.map){m.material=m.material.clone();m.material.map=t;}});}
      const box=new THREE.Box3().setFromObject(o),h=box.max.y-box.min.y||1.75;o.scale.setScalar((1.66+Math.random()*.2)/h);
      const mixer=new THREE.AnimationMixer(o),acts={};
      for(const c of S.animations)if(/^(idle|walk|guard)$/.test(c.name))acts[c.name]=mixer.clipAction(c);
      const g={o,mixer,acts,cur:null,x:0,z:0,face:0,mode:'idle',t:Math.random()*3,st:null,tx:0,tz:0,sp:1.15+Math.random()*.3};
      // half of them start at a game, the rest somewhere on the carpet
      const s=i%2===0?freeStation():null;
      if(s){g.st=s;g.x=s.x;g.z=s.z;g.mode='play';g.t=8+Math.random()*25;g.face=faceStation(s);}
      else{for(let k=0;k<30;k++){const x=(Math.random()*2-1)*27,z=(Math.random()*2-1)*16;if(walkable(x,z)){g.x=x;g.z=z;break;}}g.face=Math.random()*6.28;}
      mixer.timeScale=.9+Math.random()*.2;mixer.update(Math.random()*4);
      scene.add(o);guests.push(g);
    }
  }catch(e){console.warn('Casino guests',e);}
}
function guestAct(g,name){const a=g.acts[name]||g.acts.idle;if(!a||g.cur===a)return;a.reset().play();if(g.cur)g.cur.crossFadeTo(a,.3,false);g.cur=a;}
function updateGuests(dt){
  for(const g of guests){
    const dMe=Math.hypot(g.x-me.x,g.z-me.z);
    if(g.mode==='play'||g.mode==='idle'){
      g.t-=dt;
      // you've come for this seat: they pick up their chips and go
      if(g.mode==='play'&&(dMe<1.1||(playing&&station===g.st)))g.t=0;
      if(g.t<=0)wander(g);
      guestAct(g,'idle');
    }else{
      const dx=g.tx-g.x,dz=g.tz-g.z,d=Math.hypot(dx,dz);
      if(d<.12){if(g.st){g.mode='play';g.t=10+Math.random()*30;}else{g.mode='idle';g.t=1.5+Math.random()*4;}}
      else{
        // wait for you to pass rather than walk through you
        const block=dMe<.85&&((me.x-g.x)*dx+(me.z-g.z)*dz)>0;
        if(block){guestAct(g,'idle');}
        else{const k=Math.min(d,g.sp*dt)/d;g.x+=dx*k;g.z+=dz*k;g.face+=Math.atan2(Math.sin(Math.atan2(dx,dz)-g.face),Math.cos(Math.atan2(dx,dz)-g.face))*Math.min(1,dt*7);guestAct(g,'walk');if(g.acts.walk)g.acts.walk.timeScale=g.sp/1.2;}
      }
    }
    if(g.mode==='play'&&g.st){const f=faceStation(g.st);g.face+=Math.atan2(Math.sin(f-g.face),Math.cos(f-g.face))*Math.min(1,dt*5);}
    g.o.position.set(g.x,0,g.z);g.o.rotation.y=g.face;g.mixer.update(dt);
  }
}
function prompt(s){
  const exit=s?.kind==='exit';
  $('use').hidden=!s;$('use').innerHTML=exit?'<kbd>E</kbd> Leave':'<kbd>E</kbd> Sit &amp; play';
  $('kind').textContent=s?(exit?'Exit':KIND[s.kind]):'Gaming floor';
  $('title').textContent=s?(exit?'Rose Kiln Lane':GAMES[s.kind]):'Walk to a seat';
  const pad=document.body.classList.contains('pad');
  $('sub').textContent=s?(exit?'Back out to the street':TAG[s.kind]+' · stakes 5–100')+(pad?' · ✕ '+(exit?'leave':'sit down'):''):pad?'Left stick walk · right stick look · L3 sprint · △ '+(third?'first':'third')+' person · Options leaves':'Left thumb walks · drag to look · WASD and V on a keyboard';
  $('prompt').classList.toggle('near',!!s);
}
// --- the room ---------------------------------------------------------------------------------------------------------
// The hall's light is baked in Blender (tools/casino/model.py): each vertex carries the light that reaches it, scaled by
// layout.light. Matte surfaces draw that light times their colour, unlit; polished ones (brass, marble, lacquer, glass)
// add reflections of the room itself, captured once at the door. Lit glass, bulbs and screens glow through a bloom.
// how bright each lit surface draws (1 = white; over 1 blooms)
const GLOW={goldlight:1.9,downlight:2.6,tealglow:.9,redglow:1.8,mirrorglow:.32,diffuser:1.6,amber:.95,daylight:1.3,bulb:2.4,prism:1,corsair:1,lunar:1,orchard:1,draw:1};
const SHINY=/^(brass|bronze|copper|chrome|mirror|marble|nero|lacquer|glass|crystal|ivory|leather|bottle|spirit|wheel)$/;
const TUNE=Object.fromEntries(['k:1.5','exp:1.1','bloom:.35','thr:1.0'].map(s=>{const [k,v]=s.split(':');return [k,+(new URLSearchParams(location.search).get(k)??v)];}));
const wheels=[],screens=[];let composer=null,bloom=null,spinning=null;
function dress(root){
  const K=TUNE.k, amb=new THREE.AmbientLight(0xffffff,K*Math.PI*.82);scene.add(amb);
  const swap=new Map();
  root.traverse(o=>{
    if(o.name.startsWith('kiln_wheel_'))wheels.push(o);
    if(!o.isMesh)return;
    const m=o.material,name=m.name.replace(/\.\d+$/,'');let n=swap.get(m);
    if(!n){
      if(GLOW[name]!==undefined&&name!=='crystal'){
        const e=m.emissive.clone(),mx=Math.max(e.r,e.g,e.b)||1;e.multiplyScalar(GLOW[name]/mx);
        n=new THREE.MeshBasicMaterial({name,map:m.emissiveMap||m.map||null,color:m.emissiveMap||m.map?new THREE.Color(1,1,1).multiplyScalar(GLOW[name]):e});
        if(/^(prism|corsair|lunar|orchard|draw)$/.test(name))screens.push(n);
      }else if(SHINY.test(name)){
        n=m;n.vertexColors=true;n.envMapIntensity=name==='marble'?.55:name==='glass'||name==='crystal'?1.4:.9;
        if(name==='glass'||name==='crystal'){n.transparent=true;n.depthWrite=false;n.opacity=name==='glass'?.24:.62;n.side=THREE.DoubleSide;n.color.multiplyScalar(1.2);}
        if(name==='crystal'){n.emissive.setRGB(1,.86,.66);n.emissiveIntensity=.22;}
      }else{
        n=new THREE.MeshBasicMaterial({name,map:m.map||null,color:m.map?new THREE.Color(K,K,K):m.color.clone().multiplyScalar(K),vertexColors:true});
        if(name==='leaf')n.side=THREE.DoubleSide;
      }
      swap.set(m,n);
    }
    o.material=n;
    o.matrixAutoUpdate=o.name.startsWith('kiln_wheel_');o.updateMatrix();
  });
  for(const t of [...swap.values()].map(m=>m.map).filter(Boolean))t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
}
async function boot(){
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  const dpr=Math.min(devicePixelRatio,1.5);renderer.setPixelRatio(dpr);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=TUNE.exp;
  scene.background=new THREE.Color(0x120c10);scene.fog=new THREE.Fog(0x1a1012,40,140);
  const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
  const bar=$('bar');
  const [model,data]=await Promise.all([loader.loadAsync('assets/casino/hall.glb',e=>{if(bar&&e.total)bar.style.width=(100*e.loaded/e.total).toFixed(0)+'%';}),fetch('assets/casino/floor.json').then(r=>{if(!r.ok)throw Error('Missing floor layout');return r.json();})]);
  layout=data;layout.stations.push({kind:'exit',x:0,z:19.8});
  dress(model.scene);scene.add(model.scene);
  // reflections: the room seen from the middle of the floor, prefiltered for every roughness
  const pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(scene,0,.1,90,{size:256,position:new THREE.Vector3(0,2.4,2)}).texture;pmrem.dispose();
  composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
  bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),TUNE.bloom,.4,TUNE.thr);composer.addPass(bloom);composer.addPass(new OutputPass());
  const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);composer.setSize(innerWidth,innerHeight);composer.setPixelRatio(dpr);bloom.resolution.set(innerWidth*dpr/2,innerHeight*dpr/2);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();};
  resize();window.addEventListener('resize',resize);
  me.set(0,0,17.6);yaw=0;facing=Math.PI;
  $('loading').hidden=true;renderer.setAnimationLoop(frame);loadCal().then(loadGuests);
  window.kilnView={camera,look:(x,z,y,p=0)=>{me.set(x,0,z);yaw=y;pitch=p;},view:v=>{if((v==='tp')!==third)toggleView();},state:()=>({third,cal:!!cal,acts:Object.keys(acts),me:me.toArray(),playing,station:station?.kind})};   // test hook: stand somewhere and look
}
// the roulette rotors turn slowly all night; the one at your table spins up with the ball and settles with it
function animate(t,dt){
  for(const w of wheels){const k=spinning&&spinning.wheel===w?Math.max(.25,7*Math.exp(-(t-spinning.at)/700)):.35;w.rotation.y+=k*dt;}
  const p=.92+.08*Math.sin(t*.0021);for(const m of screens)m.color.setScalar(p*1.0);
}
boot().catch(e=>{$('loading').querySelector('output').textContent='Casino floor could not load. Use Leave casino to return.';console.error(e);});
