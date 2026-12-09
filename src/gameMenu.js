import { fullscreenButton } from './fullscreen.js';
import { AIM_DEFAULTS, AIM_SLIDERS, AIM_CURVES, aimFrom } from './aimSettings.js';
import { exportSave, importSave, listBackups, restoreBackup } from './saveBackup.js';
import { errors, errorReport, shareReport, clearErrors } from './errorLog.js';
const key='green-county-interface-v1';
const choices={
  orientation:['Minimap orientation','Heading up','North up'],
  size:['Minimap size','Standard','Compact','Large'],
  colour:['Route colour','Mint','Amber','Blue'],
  steering:['Steering (touch)','Steering wheel','Buttons','Tilt'],
  handling:['Handling','Easy (assists on)','Realistic (fewer assists)'],
  // green floor guidance chevrons leading to any map waypoint (navArrows.js)
  waypointArrows:['Waypoint arrows','On','Off'],
  // the racing line's arrows on the road in a race (raceFx.js): all the way round, only the corners and braking zones, or none
  raceLine:['Racing line','Full (all the way round)','Corners (braking and turns)','Off'],
  wildlife:['Wildlife','Plenty','Realistic'],
  buttons:['Touch button size','Standard','Large','Compact'],
  // (v1.5.5) L3 first: the default, as the console shooters do it (click the left stick to sprint; Cross then crouches,
  // and slides at a run). The other: hold Cross to sprint, L3 crouches
  sprint:['Controller sprint','L3 (click while moving)','A / Cross (hold)'],
  rumble:['Controller vibration','On','Off'],
  // (v1.6.1) how the planes fly: arcade (the nose points where you go, easy take-offs and landings) or the full flight model
  flightModel:['Plane handling','Arcade','Realistic'],
  // free aim: the rounds go where the crosshair is; lock-on: aiming locks on to people (combat.js targeting)
  aim:['Aiming','Free aim','Lock-on (auto aim)'],
  // calibrated audio sub-mix levels (audio.js + radio.js)
  volMaster:['Master volume','85%','100%','70%','50%','30%','Mute'],
  volEngine:['Engine & cars','85%','100%','70%','50%','30%','Mute'],
  volSfx:['Effects & world','80%','100%','60%','40%','20%','Mute'],
  volRadio:['Radio & music','75%','100%','50%','30%','15%','Mute'],
  // (v0.93) the ambient beds and the voices have their own levels too
  volAmb:['Ambience (rain, wind, street)','75%','100%','50%','30%','15%','Mute'],
  volVoice:['Voices & dialogue','100%','85%','70%','50%','Mute']
};
// (v1.4.1) the controller's layout (DualShock / DualSense names; an Xbox pad's are in brackets where they differ)
const PAD_MAP=[
  ['On foot',[['Left stick','Move · click (L3) to sprint (Settings: or hold ✕)'],['Right stick','Camera · click (R3): look behind'],['✕ Cross (A)','Crouch · at a sprint, slide (Settings: or hold to sprint)'],['□ Square (X)','Jump, vault, climb'],['△ Triangle (Y)','Use · in Shipment: swap weapon or use bomb objective'],['○ Circle (B)','Reload · melee with no gun'],['R2 (RT)','Fire / attack'],['L2 (LT)','Aim'],['L1 (LB)','Weapon wheel (hold)'],['R1 (RB) or D-pad →','Pick up · grab. Aim + R1 (RB): change fire mode'],['D-pad ↑','Phone'],['D-pad ↓','Start a race at a start line'],['D-pad ←','Swing the camera'],['L3 + R3','Special: Dead Eye (aiming)'],['Touchpad (View)','Map'],['Options (Menu)','Pause']]],
  ['Driving',[['R2 (RT)','Accelerate'],['L2 (LT)','Brake / reverse'],['R1 (RB) or ✕','Handbrake'],['Left stick','Steer'],['Right stick','Look round · hold R3: look behind'],['L3','Horn'],['□ Square (X)','Focus Drive slow-mo (or L3 + R3)'],['△ Triangle (Y)','Get out'],['○ Circle (B)','Nitro (races)'],['D-pad ←','Radio: tap next station, hold the wheel'],['D-pad →','Headlights / full beam · hold: neon'],['D-pad ↑','Phone'],['D-pad ↓','Start a race · in a race, reset'],['Touchpad (View)','Camera view'],['Options (Menu)','Pause']]],
  ['Flying (planes and the helicopter)',[['Left stick','Pitch and roll · the helicopter: tilt the way to go (let go: it hovers)'],['R2 (RT)','Throttle, as far as it\'s pressed (the jet, all the way: afterburner) · helicopter: climb'],['L2 (LT)','Brakes on the ground, air brake in the air · helicopter: descend'],['L1 / R1 (LB / RB)','Rudder left / right (the tail rotor)'],['L3','Landing gear up / down (the jet)'],['Right stick','Look round · hold R3: look behind'],['✕ Cross (A)','Wheel brakes'],['□ Square (X)','Engine on / off'],['△ Triangle (Y)','Get out · up high: bail out'],['Touchpad (View)','Camera view: Chase, Far chase, High, Cockpit, Cinematic'],['Share','Map'],['Options (Menu)','Pause']]],
  ['Dirt bike (as driving, plus)',[['Left stick ↑ ↓','Lean: pull back on a jump face and let go at the lip to pop · in the air, pitch · all the way: backflip / front flip'],['Left stick ← → in the air','Whip'],['□ ○ ✕ R1 L1 in the air','Superman · Heel Clicker · Can-Can · Nac-Nac · No-Hander (hold)']]],
];
const parseVol = (s, def) => s === 'Mute' ? 0 : (s && s.endsWith('%')) ? Math.max(0, Math.min(1, parseInt(s, 10) / 100)) : def;
export class GameMenu {
  constructor(hud) {
    this.hud=hud;
    try { this.settings=JSON.parse(localStorage.getItem(key)) || {}; } catch { this.settings={}; }
    // (the steering options' old names)
    this.settings.steering=({'Drag wheel':'Steering wheel','Arrow buttons':'Buttons'})[this.settings.steering]||this.settings.steering;
    const menu=this.el=document.createElement('section');
    menu.id='countyMenu';menu.setAttribute('aria-label','Run the County menu');
    menu.innerHTML=`<div class="menuContent"><small>BERKSHIRE · ENGLAND</small><h1>Run the<br>County</h1><nav><button data-go="play">Enter free roam ↗</button><button data-go="atlas">Explore map</button><button data-go="shops">Nearest shop</button><button data-go="houses">Nearest house</button><button data-go="settings">Settings</button><button data-go="controls">Controls</button><button data-fs>Full screen</button></nav><section class="preferences" hidden><h2>Settings</h2></section><section class="padMap" hidden><h2 tabindex="0">Controls</h2></section></div>`;
    // (v1.3.4) the title screen: the project owner's artwork, whole (fitted inside the screen, the space round it filled
    // with a blurred copy of it), and its START, CONTINUE and SETTINGS buttons under the logo, placed in the artwork's own
    // pixels (ART) so they stay under it at any screen shape. Shown until the game is first entered; after that the
    // menu is the pause menu below it
    const ART={w:1672,h:941,btns:[1040,405,1520]};   // (the buttons' column: left, top, right)
    const hasSave=!!hud.G.save?.data;
    const title=this.title=document.createElement('div');
    title.className='titleArt';
    title.innerHTML=`<div class="titleBlur"></div><div class="titleBox"><img src="menu/home.webp" alt="Run the County" draggable="false">
      <div class="titleBtns"><button class="tBtn go" data-t="start">Start</button><button class="tBtn" data-t="cont"${hasSave?'':' disabled'}>Continue</button><button class="tBtn" data-t="set">Settings</button><button class="tBtn" data-t="fs">Full screen</button></div>
      <div class="titleAsk" hidden><b>Start a new game?</b><span>Your saved progress will be replaced.</span><div><button data-t="new">New game</button><button data-t="cancel">Cancel</button></div></div></div>`;
    const box=title.querySelector('.titleBox'), col=title.querySelector('.titleBtns');
    Object.assign(col.style,{left:ART.btns[0]/ART.w*100+'%',top:ART.btns[1]/ART.h*100+'%',width:(ART.btns[2]-ART.btns[0])/ART.w*100+'%'});
    menu.prepend(title);menu.classList.add('titling');
    // ((v1.7.5) full screen, in a browser: on the title and in the pause menu; fullscreen.js hides them where it can't)
    fullscreenButton(title.querySelector('[data-t="fs"]'),'text');fullscreenButton(menu.querySelector('[data-fs]'),'text');
    this.fit=()=>{const W=innerWidth,H=innerHeight,s=Math.min(W/ART.w,H/ART.h),w=ART.w*s,h=ART.h*s;   // (contain: none of it cut off)
      Object.assign(box.style,{width:w+'px',height:h+'px',left:(W-w)/2+'px',top:(H-h)/2+'px'});box.style.setProperty('--s',s);};
    addEventListener('resize',this.fit);this.fit();
    const ask=title.querySelector('.titleAsk');
    title.onclick=e=>{
      const t=e.target.closest('button')?.dataset.t;
      if(t==='start'){if(hasSave){ask.hidden=false;ask.querySelector('button').focus();}else this.close();}
      else if(t==='cont')this.close();
      else if(t==='set')page(true);
      else if(t==='cancel')ask.hidden=true;
      else if(t==='new'){hud.G.save?.wipe?.();location.reload();}
    };
    document.body.append(menu);
    const prefs=menu.querySelector('.preferences');
    for(const [id,[label,...values]] of Object.entries(choices)){
      const field=document.createElement('label'), select=document.createElement('select');
      field.append(label,select);prefs.append(field);
      values.forEach(v=>select.add(new Option(v,v)));
      select.value=values.includes(this.settings[id])?this.settings[id]:values[0];
      select.onchange=()=>{this.settings[id]=select.value;this.apply();try{localStorage.setItem(key,JSON.stringify(this.settings));}catch{}};
    }
    // (v1.5.4) Aim & look: sliders as a console shooter's (aimSettings.js), the response curve, invert, and a reset
    const aimHead=document.createElement('h3'); aimHead.textContent='Aim & look'; aimHead.className='prefHead'; prefs.append(aimHead);
    const save=()=>{this.apply();try{localStorage.setItem(key,JSON.stringify(this.settings));}catch{}};
    const sliders=[];
    for(const [id,label,min,max,step,fmt] of AIM_SLIDERS){
      const field=document.createElement('label'); field.className='prefSlider';
      const r=document.createElement('input'); r.type='range'; r.min=min; r.max=max; r.step=step;
      const out=document.createElement('output');
      const set=v=>{r.value=v;out.textContent=fmt(+v);};
      set(this.settings[id]??AIM_DEFAULTS[id]);
      r.oninput=()=>{out.textContent=fmt(+r.value);this.settings[id]=+r.value;save();};
      const box=document.createElement('span'); box.append(r,out); field.append(label,box); prefs.append(field);
      sliders.push([id,set]);
    }
    const pick=(id,label,values,from,to)=>{const field=document.createElement('label'), sel=document.createElement('select');
      values.forEach(v=>sel.add(new Option(v,v))); sel.value=from(); sel.onchange=()=>{to(sel.value);save();}; field.append(label,sel); prefs.append(field); return sel;};
    const curveSel=pick('curve','Stick response curve',AIM_CURVES,()=>this.settings.curve||AIM_DEFAULTS.curve,v=>this.settings.curve=v);
    const invSel=pick('invert','Invert look (vertical)',['Off','On'],()=>this.settings.invert==='On'?'On':'Off',v=>this.settings.invert=v);
    const reset=document.createElement('button'); reset.textContent='Reset aim & look to defaults';
    reset.onclick=()=>{for(const [id,set] of sliders){delete this.settings[id];set(AIM_DEFAULTS[id]);} delete this.settings.curve; delete this.settings.invert; curveSel.value=AIM_DEFAULTS.curve; invSel.value='Off'; save();};
    prefs.append(reset);
    const credits = document.createElement('a');
    credits.textContent = 'Sound recording credits';
    credits.href = 'sfx/CREDITS.txt';
    credits.target = '_blank';
    credits.rel = 'noopener';
    credits.style.color = 'inherit';
    prefs.append(credits);
    // DualSense adaptive triggers (and lightbar) need the pad picked once in a desktop Chrome / Edge (haptics.js)
    if (navigator.hid) { const ds=document.createElement('button'); ds.textContent='DualSense triggers'; ds.onclick=()=>this.hud.G.haptics?.connectDualSense(); prefs.append(ds); }
    // (v1.7.14) Save & backups (saveBackup.js) and the error log (errorLog.js)
    {
      const h=document.createElement('h3'); h.textContent='Save & backups'; prefs.append(h);
      const msg=document.createElement('p'); msg.className='prefNote';
      const btn=(t,fn)=>{const b=document.createElement('button'); b.textContent=t; b.onclick=fn; prefs.append(b); return b;};
      btn('Export save to a file',async()=>{try{const where=await exportSave(this.hud.G); msg.textContent='Saved to '+where;}catch(e){msg.textContent='Export failed: '+(e?.message||e);}});
      btn('Import a save file',async()=>{try{const n=await importSave(); msg.textContent='Loaded '+n+'. Restarting…'; setTimeout(()=>location.reload(),900);}catch(e){msg.textContent=e?.message||String(e);}});
      const list=document.createElement('div'); list.className='prefList'; list.hidden=true;
      btn('Restore a backup…',async()=>{
        list.hidden=!list.hidden; if(list.hidden)return; list.textContent='';
        const all=await listBackups();
        if(!all.length){list.textContent='No backups yet: one is kept every few minutes while you play.';return;}
        for(const b of all){const r=document.createElement('button'); r.textContent=`${new Date(b.at).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}${b.cash!=null?' · £'+Math.round(b.cash).toLocaleString('en-GB'):''}`;
          r.onclick=async()=>{if(!confirm('Go back to this save? What you have now will be replaced.'))return; try{this.hud.G.save.wiped=true; await restoreBackup(b.at); location.reload();}catch(e){this.hud.G.save.wiped=false; msg.textContent=e?.message||String(e);}};
          list.append(r);}
      });
      prefs.append(list,msg);
      const h2=document.createElement('h3'); h2.textContent='Error log'; prefs.append(h2);
      const log=document.createElement('div'); log.className='errLog'; log.hidden=true;
      log.innerHTML='<pre></pre><div class="errBtns"><button data-e="share">Send report</button><button data-e="clear">Clear</button><button data-e="close">Close</button></div><p class="prefNote"></p>';
      const view=btn('View error log',()=>{log.hidden=!log.hidden; if(!log.hidden)log.querySelector('pre').textContent=errors().length?errorReport():'No errors logged. If something goes wrong, it shows up here.';});
      const count=()=>{const n=errors().length; view.textContent=n?`View error log (${n})`:'View error log';};
      count(); setInterval(count,5000);
      log.onclick=async e=>{const w=e.target.dataset?.e; const note=log.querySelector('.prefNote');
        if(w==='share'){const r=await shareReport(); note.textContent=r==='copied'?'Copied: paste it into a message.':r==='shared'?'':'Couldn\'t share it here.';}
        else if(w==='clear'){clearErrors(); log.querySelector('pre').textContent='Cleared.'; count();}
        else if(w==='close')log.hidden=true;};
      prefs.append(log);
    }
    const back=document.createElement('button'); back.textContent='Back'; back.className='menuBack'; prefs.append(back);
    // (v1.4.1) the controller's layout, as GTA V's (controller.js): a page of its own, like GTA's Settings › Controls
    const pads=menu.querySelector('.padMap');
    pads.insertAdjacentHTML('beforeend', PAD_MAP.map(([h,rows])=>`<h3>${h}</h3><dl>${rows.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`).join('')
      +'<p>Keyboard: WASD move, Space jump / handbrake, Shift sprint, F or Enter use · get in / out, J attack, K aim, R reload, Y change fire mode, X weapon wheel, Z crouch, N phone, M map, G race, L lights, H horn, B nitro, C camera, Q special, Esc pause. Touch: the on-screen buttons.</p>');
    const back2=document.createElement('button'); back2.textContent='Back'; back2.className='menuBack'; pads.append(back2);
    const page=which=>{const w=which===true?'settings':which||null;prefs.hidden=w!=='settings';pads.hidden=w!=='controls';menu.querySelector('nav').hidden=!!w;menu.classList.toggle('titlePrefs',!!w);};
    back.onclick=()=>page(false); back2.onclick=()=>page(false);
    menu.querySelector('nav').onclick=e=>{
      const action=e.target.dataset.go;
      if(action==='settings'||action==='controls'){page(action);return;}
      if(!action)return;
      this.close();
      if (['atlas','shops','houses'].includes(action)) {
        hud.toggleMap(true);
        if (action !== 'atlas') {
          hud.selectPlaces(action === 'shops' ? 'Shops' : 'Houses');
        }
      }
    };
    hud.el('bMenu').onclick=()=>this.open();
    addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!e.repeat){
        if(!menu.hidden && (!prefs.hidden||!pads.hidden))page(false);
        else if(!hud.el('map').hidden)hud.toggleMap(false);
        else if(menu.hidden)this.open();else this.close();
      }
    });
    this.apply();this.open();
  }
  apply(){
    { const G=this.hud.G; G.aim=aimFrom(this.settings); if(G.input)G.input.aim=G.aim; }   // (v1.5.4: Aim & look)
    this.hud.nav.colour=({Amber:'#ffbd4a',Blue:'#79bdff'})[this.settings.colour] || '#5df4c2';
    document.documentElement.style.setProperty('--mini-size',({Compact:'112px',Large:'174px'})[this.settings.size] || '150px');
    document.documentElement.style.setProperty('--u',({Large:'1.18',Compact:'.84'})[this.settings.buttons] || '1');
    if(this.settings.steering==='Tilt'){try{this.hud.G.input.calibrateTilt();}catch{}}
    if(this.hud.G.haptics)this.hud.G.haptics.on=this.settings.rumble!=='Off';
    this.hud.G.stickSprint=(this.settings.sprint||choices.sprint[1])==='L3 (click while moving)';
    this.hud.G.aimAssist=this.settings.aim==='Lock-on (auto aim)';
    this.hud.G.waypointArrows=this.settings.waypointArrows!=='Off';
    this.hud.G.raceLine=/^Off/.test(this.settings.raceLine||'')?'off':/^Corners/.test(this.settings.raceLine||'')?'corners':'full';
    const A = this.hud.G.audio;
    if (A?.setMix) {
      A.setMix('master', parseVol(this.settings.volMaster, 0.85));
      A.setMix('engine', parseVol(this.settings.volEngine, 0.85));
      A.setMix('sfx',    parseVol(this.settings.volSfx,    0.80));
      A.setMix('radio',  parseVol(this.settings.volRadio,  0.75));
      A.setMix('amb',    parseVol(this.settings.volAmb,    0.75));
      A.setMix('voice',  parseVol(this.settings.volVoice,  1));
    }
  }
  resetInput(){const i=this.hud.G.input;i.release();i.keys.clear();i.pressed.clear();i.held.clear();}
  open(){this.resetInput();this.el.hidden=false;(this.el.classList.contains('titling')?this.title.querySelector('.tBtn:not([disabled])'):this.el.querySelector('nav button')).focus();}
  close(){this.resetInput();this.el.hidden=true;this.el.querySelector('[data-go="play"]').textContent='Resume free roam ↗';
    if(this.el.classList.contains('titling')){this.el.classList.remove('titling','titlePrefs');this.title.remove();removeEventListener('resize',this.fit);}}
}
