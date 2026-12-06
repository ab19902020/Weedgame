import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CasinoSession,GAMES,RED,label,STAKE} from './casinoGames.js';

const $=id=>document.getElementById(id), canvas=document.querySelector('canvas'), panel=$('panel'), games=$('games');
const session=new CasinoSession(), held=new Set(),camera=new THREE.PerspectiveCamera(65,1,.08,95);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x231d28);
let renderer,layout,station,playing=null,view=null,bet='Red',yaw=0,last=0,drag=null,lastButtons=[];
const rules={roulette:'Single zero. Colours and odd/even pay 1:1. One number pays 35:1.',
 blackjack:'Hit or stand. Dealer stands on 17. A natural pays 3:2.',
 baccarat:'Player pays 1:1. Banker pays 0.95:1. Tie pays 8:1. Player and Banker bets push on a tie.',
 poker:'Ante 10. Play costs another 10. Dealer qualifies with queen high. No bonus bets.',
 draw:'Hold any cards, then draw once. Jacks or better pays. A royal flush returns 250×.'};
function node(tag,content,cls,parent=games){const el=document.createElement(tag);if(content!=null)el.textContent=content;if(cls)el.className=cls;parent.append(el);return el;}
function button(text,action,parent=games,cls=''){const b=node('button',text,cls,parent);b.onclick=action;return b;}
function leave(){if(playing){closeTable();return;}if(window.parent!==window)window.parent.postMessage('kiln-exit',location.origin);else{camera.position.set(0,1.65,18.5);yaw=0;$('prompt').firstElementChild.textContent='Rose Kiln Lane entrance';}}
$('exit').onclick=leave;
function closeTable(){if(session.round){session.finish(0,'Left table');}playing=null;view=null;panel.close();camera.position.y=1.65;held.clear();}
panel.addEventListener('cancel',e=>{e.preventDefault();closeTable();});
function cards(title,list,hidden=false,hold=false){
  node('small',title);const line=node('div',null,'cards');
  list.forEach((c,i)=>{const show=!hidden||i===0,word=show?label(c):'◆',sel=hold&&view.held.includes(i);
    const el=node(hold?'button':'span',word,'card'+(show&&/[♦♥]/.test(word)?' red':'')+(sel?' held':''),line);
    if(hold){el.setAttribute('aria-pressed',String(sel));el.onclick=()=>act(i);}
  });
}
function act(a){view=session.action(a);draw();}
const wheelOrder=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
function rouletteWheel(number){
  const dial=node('div',null,'roulette-dial'),step=360/37;
  const colours=wheelOrder.map((n,i)=>(n===0?'#29705c':RED.includes(n)?'#983d4b':'#26282c')+' '+(i*step)+'deg '+((i+1)*step)+'deg');
  dial.style.background='conic-gradient(from '+(-step/2)+'deg,'+colours.join(',')+')';
  wheelOrder.forEach((n,i)=>{const label=node('span',String(n),'pocket',dial);label.style.setProperty('--angle',i*step+'deg');});
  const hub=node('div',null,'wheel-hub',dial);node('b','K & C',null,hub);
  if(number!==null){const track=node('div',null,'ball-track',dial);
    track.style.setProperty('--stop',(wheelOrder.indexOf(number)*step)+'deg');node('i',null,'ball',track);}
}
function draw(){
  games.replaceChildren();const top=node('div',null,'top');node('strong',session.credits+' play chips',null,top);
  button(session.round?'Forfeit & stand up':'Stand up',closeTable,top);
  if (['prism','corsair','lunar','orchard','draw'].includes(playing)) {
    const art=node('img',null,'cabinet-art');art.src='assets/casino/'+playing+'.png';art.alt='';
  }
  node('h1',GAMES[playing]);node('p',rules[playing]||'Three alike return 10× (top symbol 25×). Left pair 2×. '+({prism:'Three different symbols including Rainbow return the stake.',corsair:'Compass wild completes a matching set for 5×.',lunar:'A matching left pair grants one automatic re-spin of the last reel.',orchard:'A single leading Cherry returns the stake.'}[playing]||''),'hint');
  if(view?.player?.length)cards('Your cards',view.player,false,playing==='draw'&&!view.done);
  if(view?.dealer?.length){
    if(playing==='poker'&&!view.done)node('p','Dealer hand face down','hint');
    else cards('Dealer',view.dealer,playing==='blackjack'&&!view.done);
  }
  if(playing==='roulette')rouletteWheel(view?.done?Number(view.message.split(' ')[0]):null);
  if(view?.done){
    if(!rules[playing]){const row=node('div',null,'reels');for(const sym of view.message.split('   ·   '))node('span',sym,'reel settle',row);}

    node('p',(rules[playing]?view.message+' · ':view.feature?view.feature+' · ':'')+(view.payout?'Returned '+view.payout+' chips':'No return'),'result');
  }
  const line=node('div',null,'buttons');
  if(session.round){
    if(playing==='blackjack'){button('Hit',()=>act('Hit'),line,'primary');button('Stand',()=>act('Stand'),line);}
    if(playing==='poker'){button('Play · 10 chips',()=>act('Play'),line,'primary').disabled=session.credits<10;button('Fold',()=>act('Fold'),line);}
    if(playing==='draw')button('Draw',()=>act('Draw'),line,'primary');
  }else{
    if(playing==='roulette'||playing==='baccarat'){
      const select=node('select',null,null,line);select.setAttribute('aria-label','Bet selection');
      const bets=playing==='roulette'?['Red','Black','Odd','Even',...Array.from({length:37},(_,i)=>i)]:['Player','Banker','Tie'];
      for(const b of bets){const o=node('option',String(b),null,select);o.selected=b===bet;}
      select.onchange=()=>{bet=bets[select.selectedIndex];};
    }
    const play=button((playing==='roulette'||!rules[playing]?'Spin':'Deal')+' · '+STAKE+' chips',()=>{view=session.start(playing,bet);draw();},line,'primary');
    play.disabled=session.credits<STAKE;
    if(play.disabled)button('Refill practice chips',()=>{session.credits=500;view=null;draw();},line);
  }
  games.querySelector('.primary:not(:disabled)')?.focus();
}
function use(){if(!station||playing)return;
  if(station.kind==='exit'){leave();return;}
  playing=station.kind;bet=playing==='baccarat'?'Player':'Red';view=null;held.clear();
  camera.position.set(station.x,1.34,station.z);yaw=0;camera.rotation.set(0,0,0);
  panel.showModal();draw();
}
$('use').onclick=use;
for(const b of document.querySelectorAll('[data-m]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.add(b.dataset.m);};b.onlostpointercapture=()=>held.delete(b.dataset.m);
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX;};
canvas.onpointermove=e=>{if(drag!==null){yaw+=(e.clientX-drag)*.006;drag=e.clientX;}};
canvas.onlostpointercapture=()=>{drag=null;};
const keys={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',KeyD:'right',ArrowLeft:'turnLeft',ArrowRight:'turnRight'};
window.onkeydown=e=>{if(playing)return;if(keys[e.code]){e.preventDefault();held.add(keys[e.code]);}
  if(!e.repeat&&(e.code==='KeyE'||e.code==='Enter')){e.preventDefault();use();}if(e.code==='Escape')leave();};
window.onkeyup=e=>held.delete(keys[e.code]);window.onblur=()=>held.clear();
function walkable(x,z){return Math.abs(x)<30.4 && Math.abs(z)<20.35 && !layout.obstacles.some(([a,b,hw,hd])=>Math.abs(x-a)<hw+.29&&Math.abs(z-b)<hd+.29);}
function frame(t){
  const dt=Math.min(.05,(t-last)/1000);last=t;
  const gp=Array.from(navigator.getGamepads?.()||[]).find(Boolean),axis=i=>Math.abs(gp?.axes[i]||0)>.17?gp.axes[i]:0;
  const buttons=gp?.buttons.map(b=>b.pressed)||[],tap=i=>buttons[i]&&!lastButtons[i];
  if(playing){
    if(tap(1))closeTable();
    else if(tap(12)||tap(13)||tap(14)||tap(15)){
      const items=[...games.querySelectorAll('button:not(:disabled),select')],d=tap(12)||tap(14)?-1:1;
      if(document.activeElement?.tagName==='SELECT'&&(tap(14)||tap(15))){const el=document.activeElement;el.selectedIndex=(el.selectedIndex+d+el.length)%el.length;el.onchange();}
      else items[(items.indexOf(document.activeElement)+d+items.length)%items.length]?.focus();
    }else if(tap(0))document.activeElement?.click();
  }else{
    let ahead=Number(held.has('forward'))-Number(held.has('back'))-axis(1),right=Number(held.has('right'))-Number(held.has('left'))+axis(0);
    yaw+=dt*2.25*(Number(held.has('turnLeft'))-Number(held.has('turnRight'))-axis(2));
    const k=dt*4.2/Math.max(1,Math.hypot(ahead,right)),p=camera.position,cs=Math.cos(yaw),sn=Math.sin(yaw);
    const x=p.x+k*(right*cs-ahead*sn),z=p.z+k*(-ahead*cs-right*sn);
    if(walkable(x,p.z))p.x=x;if(walkable(p.x,z))p.z=z;camera.rotation.y=yaw;
    let best=1.85;station=null;
    for(const s of layout.stations){const d=Math.hypot(s.x-p.x,s.z-p.z);if(d<best){best=d;station=s;}}
    $('use').hidden=!station;$('use').textContent=station?.kind==='exit'?'Leave casino':'Sit & play';
    $('prompt').firstElementChild.textContent=station?(GAMES[station.kind]||'Rose Kiln Lane exit'):'Walk to a chair · Drag to look';
    if(tap(0))use();
  }
  lastButtons=buttons;renderer.render(scene,camera);
}
async function boot(){
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();};resize();window.addEventListener('resize',resize);
  scene.add(new THREE.HemisphereLight(0xffecd2,0xba8594,2.4));
  const key=new THREE.DirectionalLight(0xffdbaf,2.25);key.position.set(6,10,12);scene.add(key);
  const [model,data]=await Promise.all([new GLTFLoader().loadAsync('assets/casino/hall.glb'),fetch('assets/casino/floor.json').then(r=>{if(!r.ok)throw Error('Missing floor layout');return r.json();})]);
  // One baked contact-shadow layer grounds all the furniture without shadow maps.
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=704;
  const ctx=sheet.getContext('2d');
  for(const [x,z,hw,hd] of data.obstacles){
    ctx.save();ctx.translate((x+31)*1024/62,(z+21)*704/42);ctx.scale((hw+.46)*1024/62,(hd+.44)*704/42);
    const g=ctx.createRadialGradient(0,0,.12,0,0,1.15);g.addColorStop(0,'rgba(15,7,9,.68)');g.addColorStop(.65,'rgba(18,8,10,.46)');g.addColorStop(1,'rgba(18,8,10,0)');
    ctx.fillStyle=g;ctx.fillRect(-1.15,-1.15,2.3,2.3);ctx.restore();
  }
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(62,42),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sheet),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;scene.add(shadow);
  layout=data;layout.stations.push({kind:'exit',x:0,z:19.8});scene.add(model.scene);camera.position.set(0,1.65,17.6);
  $('loading').hidden=true;renderer.setAnimationLoop(frame);
}
boot().catch(e=>{$('loading').textContent='Casino floor could not load. Use Leave casino to return.';console.error(e);});

