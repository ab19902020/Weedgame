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
  rumble:['Controller vibration','On','Off'],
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
const parseVol = (s, def) => s === 'Mute' ? 0 : (s && s.endsWith('%')) ? Math.max(0, Math.min(1, parseInt(s, 10) / 100)) : def;
export class GameMenu {
  constructor(hud) {
    this.hud=hud;
    try { this.settings=JSON.parse(localStorage.getItem(key)) || {}; } catch { this.settings={}; }
    // (the steering options' old names)
    this.settings.steering=({'Drag wheel':'Steering wheel','Arrow buttons':'Buttons'})[this.settings.steering]||this.settings.steering;
    const menu=this.el=document.createElement('section');
    menu.id='countyMenu';menu.setAttribute('aria-label','Run the County menu');
    menu.innerHTML=`<div class="menuContent"><small>BERKSHIRE · ENGLAND</small><h1>Run the<br>County</h1><nav><button data-go="play">Enter free roam ↗</button><button data-go="atlas">Explore map</button><button data-go="shops">Nearest shop</button><button data-go="houses">Nearest house</button><button data-go="settings">Settings</button></nav><section class="preferences" hidden><h2>Settings</h2></section></div>`;
    // (v1.3.3) the title screen: the project owner's artwork, its START, CONTINUE and SETTINGS live buttons laid over
    // the ones drawn in it (placed in the artwork's own pixels, ART, as it's scaled to cover the screen: fit()). Shown
    // until the game is first entered; after that the menu is the pause menu below it
    const ART={w:1672,h:941,start:[1146,452,1632,548],cont:[1160,578,1630,662],set:[1158,692,1630,776]};
    const hasSave=!!hud.G.save?.data;
    const title=this.title=document.createElement('div');
    title.className='titleArt';
    title.innerHTML=`<img src="menu/run-the-county.webp" alt="Run the County" draggable="false"><button class="hot" data-t="start" aria-label="Start"></button><button class="hot" data-t="cont" aria-label="Continue"${hasSave?'':' disabled'}></button><button class="hot" data-t="set" aria-label="Settings"></button>
      <div class="titleAsk" hidden><b>Start a new game?</b><span>Your saved progress will be replaced.</span><div><button data-t="new">New game</button><button data-t="cancel">Cancel</button></div></div>`;
    for(const b of title.querySelectorAll('.hot')){const [x0,y0,x1,y1]=ART[b.dataset.t];Object.assign(b.style,{left:x0/ART.w*100+'%',top:y0/ART.h*100+'%',width:(x1-x0)/ART.w*100+'%',height:(y1-y0)/ART.h*100+'%'});}
    menu.prepend(title);menu.classList.add('titling');
    this.fit=()=>{const W=innerWidth,H=innerHeight,s=Math.max(W/ART.w,H/ART.h),w=ART.w*s,h=ART.h*s;   // (cover, kept to the right: the logo and buttons)
      Object.assign(title.style,{width:w+'px',height:h+'px',left:(W-w)*0.9+'px',top:(H-h)*0.4+'px'});};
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
    const credits = document.createElement('a');
    credits.textContent = 'Sound recording credits';
    credits.href = 'sfx/CREDITS.txt';
    credits.target = '_blank';
    credits.rel = 'noopener';
    credits.style.color = 'inherit';
    prefs.append(credits);
    // DualSense adaptive triggers (and lightbar) need the pad picked once in a desktop Chrome / Edge (haptics.js)
    if (navigator.hid) { const ds=document.createElement('button'); ds.textContent='DualSense triggers'; ds.onclick=()=>this.hud.G.haptics?.connectDualSense(); prefs.append(ds); }
    const back=document.createElement('button'); back.textContent='Back';prefs.append(back);
    const page=settings=>{prefs.hidden=!settings;menu.querySelector('nav').hidden=settings;menu.classList.toggle('titlePrefs',settings);};
    back.onclick=()=>page(false);
    menu.querySelector('nav').onclick=e=>{
      const action=e.target.dataset.go;
      if(action==='settings'){page(true);return;}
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
        if(!menu.hidden && !prefs.hidden)page(false);
        else if(!hud.el('map').hidden)hud.toggleMap(false);
        else if(menu.hidden)this.open();else this.close();
      }
    });
    this.apply();this.open();
  }
  apply(){
    this.hud.nav.colour=({Amber:'#ffbd4a',Blue:'#79bdff'})[this.settings.colour] || '#5df4c2';
    document.documentElement.style.setProperty('--mini-size',({Compact:'112px',Large:'174px'})[this.settings.size] || '150px');
    document.documentElement.style.setProperty('--u',({Large:'1.18',Compact:'.84'})[this.settings.buttons] || '1');
    if(this.settings.steering==='Tilt'){try{this.hud.G.input.calibrateTilt();}catch{}}
    if(this.hud.G.haptics)this.hud.G.haptics.on=this.settings.rumble!=='Off';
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
  open(){this.resetInput();this.el.hidden=false;(this.el.classList.contains('titling')?this.title.querySelector('.hot:not([disabled])'):this.el.querySelector('nav button')).focus();}
  close(){this.resetInput();this.el.hidden=true;this.el.querySelector('[data-go="play"]').textContent='Resume free roam ↗';
    if(this.el.classList.contains('titling')){this.el.classList.remove('titling','titlePrefs');this.title.remove();removeEventListener('resize',this.fit);}}
}
