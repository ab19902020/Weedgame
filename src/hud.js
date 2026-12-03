// HUD: minimap, full map, buttons, notices and performance overlay (the developer menu: devMenu.js).
import { GameMenu } from './gameMenu.js';
import { Navigation, distanceLabel } from './navigation.js';
import { MapView, siteIcon } from './mapView.js';
import { WEAPONS, BY_KEY } from './weaponsData.js';
import { DevMenu } from './devMenu.js';
import { drawRace } from './raceMap.js';
import { COASTAL_BEACHES, COASTAL_SITES } from './island.js';

const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const TESTSPOTS = [
  ['Woodley precinct', -2869, -2192], ['Woodley signal crossing', -2790, -2318], ['Cemetery Junction arch', -5890, -2190, 0],
  ['Reading Town Hall (from The Forbury)', -7240, -2600, 3.14], ['Suttons Park Ave (A3290 flyover)', -5372, -2681, 0], ['M4 over Reading Road', -289, 790],
];
// line icons for the touch buttons (24-unit grid, stroked with currentColor)
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  cam: svg('<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>'),
  map: svg('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>'),
  phone: svg('<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M10.5 18.5h3"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  dev: svg('<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>'),
  door: svg('<path d="M5 20V5l9-2v18zM14 5h5v15h-5M11 12h.5"/>'),
  exit: svg('<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>'),
  bus: svg('<rect x="5" y="3" width="14" height="15" rx="2"/><path d="M5 11h14M8 21v-3M16 21v-3"/><circle cx="8.5" cy="14.5" r=".6"/><circle cx="15.5" cy="14.5" r=".6"/>'),
  hand: svg('<path d="M7 12V6.5a1.5 1.5 0 013 0V11M10 10V4.5a1.5 1.5 0 013 0V11M13 10V5.5a1.5 1.5 0 013 0V12M16 11V8.5a1.5 1.5 0 013 0V14c0 4-3 7-7 7-3 0-5-2-6.5-4L3 13.5a1.5 1.5 0 012.4-1.8L7 14"/>'),
  gun: svg('<path d="M3 8h15l1 2h2v2h-6l-1 1h-3l-1 6H6l1-6H3z"/>'),
  pistol: svg('<path d="M3 8h15l1 2h2v2h-6l-1 1h-3l-1 6H6l1-6H3z"/>'),
  smg: svg('<path d="M2 9h17v3h-5l-1 2v4h-2l-1-4H8l-1 4H5l1-5H2zM19 10.5h3"/>'),
  rifle: svg('<path d="M1 10h4l1-2h12v2h5v2H17l-2 1v3h-2l-1-3H8l-2 3H3l1-3H1z"/>'),
  shotgun: svg('<path d="M1 10h5l1-1h15v2.5H8l-1 1.5H4l-1 3H1zM9 11.5v2.5h6"/>'),
  sniper: svg('<path d="M1 11h4l1-2h12v2h5v1.5H17l-2 1v3h-2l-1-3H8l-2 3H3l1-3H1zM8 5h8v3H8z"/>'),
  grenade: svg('<path d="M10 4h4v2h1.5l1 2H15a5.5 5.5 0 1 1-6 0H7.5l1-2H10V4zm4.5 1.5l2.5 1.5-1 1.5-2-1.2z"/>'),
  rpg: svg('<path d="M1 10.5h3l1.5-1h10l3.5-2 3.5 3.5-3.5 3.5-3.5-2h-4l-1 3.5h-2l.6-3.5H5.5l-1.5-1H1z"/>'),
  knife: svg('<path d="M3 15l12-9c2-1.3 4.5-.5 5.5.5L8 16zM8 16l-3 3-2-2 2-2"/>'),
  target: svg('<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.6"/>'),
  next: svg('<path d="M4 8h12l-3-3M20 16H8l3 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'),
  fist: svg('<path d="M6 10V7.5a1.5 1.5 0 013 0V10M9 9.5V6.5a1.5 1.5 0 013 0V10M12 9.5V7a1.5 1.5 0 013 0v3M15 10V8.5a1.5 1.5 0 013 0V14c0 3.5-2.5 6-6 6H11c-3 0-5-2-5-5v-5z"/>'),
  run: svg('<circle cx="14" cy="4.5" r="2"/><path d="M5 12l3-4h5l2 4 3 1M11 8l-2 6 4 3-1 5M9 14l-3 6"/>'),
  jump: svg('<circle cx="12" cy="4" r="2"/><path d="M12 7v7M8 10l4-2 4 2M9 21l3-7 3 7M4 17h3M17 17h3"/>'),
  horn: svg('<path d="M3 10v4h4l6 4V6L7 10z"/><path d="M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11"/>'),
  handbrake: svg('<circle cx="12" cy="12" r="8"/><path d="M12 7v6M12 16v.5"/><path d="M2.5 8a11 11 0 000 8M21.5 8a11 11 0 010 8"/>'),
  left: svg('<path d="M15 5l-7 7 7 7"/>'),
  right: svg('<path d="M9 5l7 7-7 7"/>'),
};
export class Hud {
  constructor(G) {
    this.G = G;
    const root = document.getElementById('hud');
    root.innerHTML = `
      <div id="mini"><canvas id="miniC" width="220" height="220"></canvas><div id="lawBar"><span id="hpBar" aria-label="Health"><i></i></span><span id="stars" aria-label="Wanted level"></span></div><div id="road"></div><div id="guidance" hidden><small></small><strong></strong></div></div>
      <div id="hurt"></div><div id="bigText" hidden></div>
      <div id="clock"></div>
      <div id="banner" hidden></div>
      <div id="toast" hidden></div>
      <div id="feed"></div>
      <div id="fade"></div>
      <div id="btns">
        <div class="top">
          <button id="bCam" data-act="camera" aria-label="Camera">${ICON.cam}<b>Camera</b></button><button id="bPhone" aria-label="Phone">${ICON.phone}<b>Phone</b></button><button id="bMap" aria-label="Map">${ICON.map}<b>Map</b></button><button id="bMenu" aria-label="Menu">${ICON.menu}<b>Menu</b></button><button id="bDev" aria-label="Developer">${ICON.dev}<b>Dev</b></button>
        </div>
        <div class="foot">
          <button id="bUse" class="ctx"><i>${ICON.door}</i><span>Enter</span></button>
          <button id="bPickup" class="mid" aria-label="Pick up">${ICON.hand}<b>Pick up</b></button>
          <button id="bHit" class="mid" aria-label="Hit">${ICON.fist}<b>Hit</b></button>
          <button id="bAim" class="mid" aria-label="Aim" hidden>${ICON.target}<b>Aim</b></button>
          <button id="bNext" class="mid" aria-label="Next target" hidden>${ICON.next}<b>Next</b></button>
          <button id="bWeapon" class="mid" aria-label="Weapons">${ICON.gun}<b>Weapons</b></button>
          <div id="ammo" hidden></div>
          <button id="bRun" class="big" aria-label="Run">${ICON.run}<b>Run</b></button>
          <button id="bJump" class="big" aria-label="Jump">${ICON.jump}<b>Jump</b></button>
        </div>
        <div class="drive" hidden>
          <button id="bBeam" class="mid" aria-label="Full beam" aria-pressed="false">Beam</button><button id="bNeon" class="mid" aria-label="Neon" aria-pressed="false" hidden>Neon</button><button id="bHorn" class="mid" aria-label="Horn">${ICON.horn}<b>Horn</b></button>
          <button id="bHand" class="mid" aria-label="Handbrake">${ICON.handbrake}<b>Handbrake</b></button>
          <div id="pBrake" class="pedal brake" role="button" aria-label="Brake"><span>BRAKE</span><em>R</em></div>
          <div id="pGas" class="pedal gas" role="button" aria-label="Accelerator"><span>GAS</span></div>
        </div>
        <div class="arrows" hidden><div id="sLeft" class="arrow" role="button" aria-label="Steer left">${ICON.left}</div><div id="sRight" class="arrow" role="button" aria-label="Steer right">${ICON.right}</div></div>
      </div>
      <div id="wheel" hidden><div class="ring"></div><p class="wName"></p></div>
      <div id="speedo" hidden><b>0</b><small>MPH</small><i></i></div>
      <div id="map" hidden><canvas id="mapC"></canvas><div class="maptools"><div class="atlasTitle">Green County <em>Road Atlas</em></div><button id="mClose">Close</button></div>
      <div class="atlasPlaces"><button id="mFit" hidden>Route</button><button id="mIsland">Island</button><button id="mMe">Locate</button><button id="mOut" aria-label="Zoom out">−</button><button id="mIn" aria-label="Zoom in">+</button></div>
      <section class="mapDirectory" aria-label="Find a destination"><nav id="mKinds" aria-label="Location categories"></nav>
      <div class="placeDetail"><button id="mPrev" aria-label="Previous location">‹</button><div aria-live="polite"><small id="mDistance"></small><strong id="mName"></strong></div><button id="mNext" aria-label="Next location">›</button><button id="mGo">Set waypoint</button></div></section><div class="atlasFooter"><span id="mInfo"></span><button id="mClear">Clear waypoint</button></div></div>
      <div id="dev" class="panel" role="dialog" aria-labelledby="devTitle" hidden></div>
      <div id="perf" hidden></div>`;
    this.mini = root.querySelector('#miniC').getContext('2d');
    this.el = id => root.querySelector('#' + id);
    const I = G.input;
    // a controller in use: the touch controls step aside (the top row stays); a touch brings them back
    this.lastTouch = 0;
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch') this.lastTouch = performance.now(); }, { capture: true, passive: true });
    for(const [id,action] of [['bJump','jump'],['bPickup','pickup']])I.bindButton(this.el(id),action);
    I.bindButton(this.el('bHit'), 'hit', true, true);   // held: an automatic keeps firing; dragged: aims as you fire
    I.bindAim(this.el('bAim'));                         // held, or tapped to stay up (combat.js targeting)
    I.bindButton(this.el('bNext'), 'nextTarget');
    // the reticle: per-weapon custom sight (pistol, smg, shotgun ring, rifle holo dot), dynamic bloom, hitmarker
    this.reticleEl = document.createElement('div'); this.reticleEl.id = 'reticle'; this.reticleEl.hidden = true;
    this.reticleEl.innerHTML = '<i class="c"></i><i class="t n"></i><i class="t s"></i><i class="t e"></i><i class="t w"></i><i class="sgRing"></i><i class="b tl"></i><i class="b tr"></i><i class="b bl"></i><i class="b br"></i><i class="hm a"></i><i class="hm b"></i><i class="op">'
      // (v0.89) red dot (pistols), holographic ring (SMGs), ACOG chevron with bullet-drop stadia (rifles), range ladder (RPG)
      + '<svg class="rd" width="14" height="14" viewBox="-7 -7 14 14"><circle r="2.2" fill="#ff3324"/><circle r="4.5" fill="none" stroke="rgba(255,60,40,.35)" stroke-width="1"/></svg>'
      + '<svg class="holo" width="64" height="64" viewBox="-32 -32 64 64"><circle r="24" fill="none" stroke="#ff3a2e" stroke-width="1.6"/><circle r="1.8" fill="#ff3a2e"/><path d="M0-24v-5M0 24v5M-24 0h-5M24 0h5" stroke="#ff3a2e" stroke-width="1.6"/></svg>'
      + '<svg class="acog" width="60" height="70" viewBox="-30 -20 60 70"><path d="M-7 7L0 0L7 7" fill="none" stroke="#ffb020" stroke-width="2.2" stroke-linejoin="round"/><path d="M0 0v34" stroke="rgba(20,20,20,.9)" stroke-width="1.2"/><path d="M-6 14h12M-5 21h10M-4 28h8M-3 34h6" stroke="rgba(20,20,20,.9)" stroke-width="1.2"/><circle r="15" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1"/></svg>'
      + '<svg class="ladder" width="70" height="80" viewBox="-35 -10 70 80"><path d="M0-6v6M-10 0h20" stroke="#ffb347" stroke-width="2"/><path d="M-14 16h28M-12 32h24M-10 48h20" stroke="#ffb347" stroke-width="1.4"/><text x="18" y="20" fill="#ffb347" font-size="8" font-weight="800" font-family="monospace">50</text><text x="16" y="36" fill="#ffb347" font-size="8" font-weight="800" font-family="monospace">100</text><text x="14" y="52" fill="#ffb347" font-size="8" font-weight="800" font-family="monospace">150</text></svg>'
      + '</i>';
    document.body.appendChild(this.reticleEl);
    // full-screen optical sniper scope overlay (v0.79) with mil-dot crosshairs, rangefinder & 4x/8x zoom toggle
    const sc = this.scopeEl = document.createElement('div'); sc.id = 'sniperScope'; sc.hidden = true;
    sc.innerHTML = `<div class="scLens"><div class="scLine h"></div><div class="scLine v"></div><div class="scDot"></div><div class="scTicks h"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="scTicks v"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="scHud"><span class="scDist">--- m</span><span class="scMag">4×</span></div></div><div class="scShade"></div><div class="scGlare"></div><div class="scBreath"><i></i></div><button class="scZoomBtn" type="button" aria-label="Toggle scope zoom">ZOOM 4× / 8×</button><button class="scBreathBtn" type="button" aria-label="Hold breath">HOLD BREATH</button>`;
    sc.querySelector('.scZoomBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.G.combat?.toggleScopeZoom?.(); });
    { const bb = sc.querySelector('.scBreathBtn'), I0 = this.G.input;
      bb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); I0.held.add('breath'); });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) bb.addEventListener(ev, () => I0.held.delete('breath')); }
    document.body.appendChild(sc);
    // ADS optical sights for non-sniper guns (v0.80): Reflex Red-Dot (pistols), EOTech Holo (SMGs), 2x ACOG (rifles)
    const op = this.opticEl = document.createElement('div'); op.id = 'opticOverlay'; op.hidden = true;
    op.innerHTML = `<div class="opFrame"><div class="opRing"></div><div class="opDot"></div><div class="opTick n"></div><div class="opTick s"></div><div class="opTick e"></div><div class="opTick w"></div><span class="opTag"></span></div>`;
    document.body.appendChild(op);
    // Special Ability (v0.83): RDR2 Dead Eye (slow-mo shooting) & GTA V Focus Drive (slow-mo driving)
    const sfx = this.specialFx = document.createElement('div'); sfx.id = 'specialFx'; sfx.hidden = true;
    // (v0.90) cinema bars, the heartbeat ring, focus streaks, and Dead Eye's marks on the people in front of you
    sfx.innerHTML = '<i class="sfBar t"></i><i class="sfBar b"></i><i class="sfBeat"></i><i class="sfRush"></i><div class="sfMarks">' + '<b></b>'.repeat(8) + '</div><span class="sfTag"></span>';
    document.body.appendChild(sfx);
    const spb = this.specialBtn = document.createElement('button'); spb.id = 'bSpecial'; spb.type = 'button'; spb.hidden = true;
    spb.setAttribute('aria-label', 'Special slow motion');
    spb.innerHTML = `<i class="spFill"></i><span class="spLbl">DEAD EYE</span>`;
    spb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.G.input.pressed.add('special'); });
    document.body.appendChild(spb);
    addEventListener('keydown', e => { if ((e.key === 'z' || e.key === 'Z') && this.G.brothers?.scopeActive) this.G.combat?.toggleScopeZoom?.(); });
    this.el('bWeapon').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.toggleWheel(); });
    this.buildWheel();
    I.bindButton(this.el('bUse'), 'use'); I.bindButton(this.el('bRun'), 'run', true); I.bindButton(this.el('bHorn'), 'horn', true);
    I.bindButton(this.el('bBeam'),'beam'); I.bindButton(this.el('bNeon'),'neon'); I.bindButton(this.el('bHand'), 'brake', true); I.bindPedals(this.el('pGas'), this.el('pBrake')); I.bindArrows(this.el('sLeft'), this.el('sRight'));
    I.bindButton(this.el('bCam'), 'camera'); I.bindButton(this.el('bMap'), 'map'); I.bindButton(this.el('bPhone'), 'phone'); I.bindButton(this.el('bDev'), 'dev');
    this.el('mClose').onclick = () => this.toggleMap(false);
    this.el('mMe').onclick = () => { const me = G.brothers.me; this.mapView.x = me.x; this.mapView.z = me.z; this.mapView.s = 1.0; };
    this.el('mIsland').onclick = () => {
      this.mapView = { x: -2000, z: -1500, s: Math.max(0.018, Math.min((innerWidth - 48) / 28500, (innerHeight - 170) / 15500)) };
    };
    this.mapView = { x: 0, z: 0, s: 0.25 };
    this.nav = new Navigation(G.net);
    const homes = new Set(['nice','trap','terrace','semi','detached','bungalow','cottage']);
    const sites = predicate => (G.interiors?.sites || []).filter(predicate);
    const categories = {
      Beaches: () => COASTAL_BEACHES,
      'Coastal hotels': () => sites(s => s.kind === 'hotel'), 'Seaside dining': () => sites(s => s.kind === 'restaurant'),
      Houses: () => sites(s => homes.has(s.kind) || s.brothersHome), 'Brothers’ home': () => sites(s => s.brothersHome),
      Shops: () => sites(s => s.kind==='shop' || s.kind==='mall' || s.kind==='gadget'), TechZone: () => sites(s => s.kind==='gadget' || s.kind==='mall'),
      Food: () => sites(s => s.kind==='food'), Pubs: () => sites(s => s.kind==='pub'),
      'Custom Garages': () => G.garage?.sites || [],
      'Petrol stations': () => G.fuel?.stations || [], Stations: () => G.transit.stations.map(s => ({...s,name:s.name+' station'})),
      Buildings: () => sites(s => !homes.has(s.kind) && !['shop','mall','food','pub','gadget','hotel','restaurant'].includes(s.kind)),
      'Fishing lakes': () => (G.fishing?.index || []).map(l => ({ name: `${l.name}, ${l.place} (fishing)`, x: l.peg1?.x ?? l.x, z: l.peg1?.z ?? l.z })),
      Districts: () => G.manifest.districts, Landmarks: () => TESTSPOTS.slice(0,4).map(([name,x,z])=>({name,x,z}))
    };
    this.placeCategories = categories;   // (the phone's Kerb app offers the same places)
    let results=[], index=0, category='Beaches';
    const showPlace = (pan = true) => {
      const p=this.mapPlace=results[index];
      this.el('mName').textContent=p?.name || 'No locations available';
      this.el('mDistance').textContent=p ? [index+1+' / '+results.length, distanceLabel(p.distance)+' away', p.district].filter(Boolean).join(' · ') : category;
      this.el('mGo').disabled=!p;
      this.el('mPrev').disabled=this.el('mNext').disabled=results.length<2;
      if(p && pan) Object.assign(this.mapView,{x:p.x,z:p.z,s:Math.max(0.45,this.mapView.s)});
    };
    this.selectPlaces = (key=category, pan=true) => {
      category=key; index=0;
      const me=G.brothers.me;
      results=categories[key]().map(s=>{
        const x=s.dx??s.x, z=s.dz??s.z;
        return {x,z,name:s.title||s.name,district:s.district,distance:Math.hypot(x-me.x,z-me.z)};
      }).filter(s=>Number.isFinite(s.distance)).sort((a,b)=>a.distance-b.distance);
      for(const button of this.el('mKinds').children) button.setAttribute('aria-pressed',String(button.textContent===key));
      showPlace(pan);
    };
    const categoryIcons = { Beaches:'beach', 'Custom Garages':'garage', Houses:'home', 'Brothers’ home':'nice', 'Coastal hotels':'hotel', 'Seaside dining':'restaurant', Shops:'shop', TechZone:'shop', Food:'food', Pubs:'pub', 'Petrol stations':'fuel', Stations:'rail', Buildings:'office', 'Fishing lakes':'landmark', Districts:'district', Landmarks:'landmark' };
    for(const key of Object.keys(categories)){
      const button=document.createElement('button'); button.textContent=key;
      const badge=document.createElement('canvas'); badge.width=badge.height=48; badge.setAttribute('aria-hidden','true');
      siteIcon(badge.getContext('2d'),24,24,categoryIcons[key],21); button.prepend(badge);
      button.onclick=()=>{this.selectPlaces(key, true);this.el('mGo').focus({preventScroll:true});}; this.el('mKinds').append(button);
    }
    const cycle=step=>{if(results.length){index=(index+step+results.length)%results.length;showPlace(true);}};
    this.el('mPrev').onclick=()=>cycle(-1); this.el('mNext').onclick=()=>cycle(1);
    this.el('map').addEventListener('keydown', e=>{
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); e.stopPropagation(); cycle(e.key === 'ArrowLeft' ? -1 : 1);
    });
    this.el('mGo').onclick=()=>{if(this.mapPlace){this.nav.set({...this.mapPlace});this.nav.update(G.brothers.me);this.drawMap(true);}};
    G.events?.on('interiors',()=>{if(!this.el('map').hidden)this.selectPlaces(category, false);});
    this.el('mClear').onclick=()=>{this.nav.set(null);this.drawMap(true);};
    this.el('mOut').onclick=()=>this.zoomMap(.65);
    this.el('mIn').onclick=()=>this.zoomMap(1.5);
    this.el('miniC').onclick=()=>this.toggleMap(true);
    this.el('mFit').onclick=()=>{
      const points=[G.brothers.me,this.nav.pin,...(this.nav.route?.pts || [])].filter(Boolean);
      let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
      for(const p of points){left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.z);bottom=Math.max(bottom,p.z);}
      this.mapView={x:(left+right)/2,z:(top+bottom)/2,s:Math.max(.018,Math.min(2,(innerWidth-64)/Math.max(1,right-left),(innerHeight-160)/Math.max(1,bottom-top)))};
    };
    this.setupMap();
    this.atlas = new MapView(G);   // draws the Road Atlas and the minimap (mapView.js)
    this.menu=new GameMenu(this);
    this.overview = new Map();
    this.feedItems = [];
    this.perfOn = G.Q.has('perf');
    this.el('perf').hidden = !this.perfOn;
  }
  toast(t, secs = 3) { const panel = this.el('dev'); if (!panel.hidden && panel.querySelector('output')) panel.querySelector('output').textContent = t; const e = this.el('toast'); e.textContent = t; e.hidden = false; clearTimeout(this._tt); this._tt = setTimeout(() => e.hidden = true, secs * 1000); }
  banner(t, kind, secs) { const e = this.el('banner'); e.textContent = t; e.className = kind || ''; e.hidden = false; clearTimeout(this._bt); if (secs || kind === 'clear') this._bt = setTimeout(() => e.hidden = true, (secs || 4) * 1000); }
  feed(t) { this.feedItems.unshift({ t, at: performance.now() }); this.feedItems = this.feedItems.slice(0, 4); this.renderFeed(); }
  renderFeed() { const now = performance.now(); this.feedItems = this.feedItems.filter(f => now - f.at < 14000); this.el('feed').innerHTML = this.feedItems.map(f => `<div>${esc(f.t)}</div>`).join(''); }
  fade(text) { const f = this.el('fade'); f.textContent = text || ''; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  // ------------------------------------------------------------------ per frame
  // ---------------------------------------------------------------- weapon wheel (combat.js)
  buildWheel() {
    const ring = this.el('wheel').querySelector('.ring'), G = this.G;
    {
      const items = [{ key: null, name: 'Fists', icon: 'fist' }, ...WEAPONS];
      ring.innerHTML = items.map((w, k) => {
        const a = (k / items.length) * Math.PI * 2 - Math.PI / 2, r = 41;
        return `<button data-k="${w.key ?? ''}" style="left:${50 + Math.cos(a) * r}%;top:${50 + Math.sin(a) * r}%">${ICON[w.icon] || ICON.gun}<b>${w.name}</b><em>${k}</em></button>`;
      }).join('');
      ring.querySelectorAll('button').forEach(b => {
        b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); G.combat?.select(b.dataset.k || null); this.toggleWheel(false); });
        b.addEventListener('pointerenter', () => { this.el('wheel').querySelector('.wName').textContent = b.querySelector('b').textContent; });
      });
    }
    this.el('wheel').addEventListener('pointerdown', e => { if (e.target.id === 'wheel') this.toggleWheel(false); });
  }
  // (v0.90) Dead Eye: a red mark on the head of each person in front of you (the nearest eight within 60 m, in view)
  deadEyeMarks(on) {
    const box = this._dmBox || (this._dmBox = this.specialFx?.querySelector('.sfMarks')); if (!box) return;
    const marks = this._dm || (this._dm = [...box.children]); let n = 0;
    if (on) {
      const G = this.G, cam = G.camera, cp = cam.position, v = this._dv || (this._dv = cam.position.clone()), W = innerWidth, H = innerHeight;
      const near = [];
      for (const p of G.peds?.list || []) {
        if (p.dead || p.gone || p.hidden) continue; const d2 = (p.x - cp.x) ** 2 + (p.z - cp.z) ** 2; if (d2 > 3600) continue;
        near.push([d2, p]);
      }
      near.sort((a, b) => a[0] - b[0]);
      for (const [d2, p] of near) {
        if (n >= marks.length) break;
        v.set(p.x, (p.y || 0) + 1.62, p.z).project(cam); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue;
        const m = marks[n++], k = Math.max(0.55, Math.min(1.25, 14 / Math.sqrt(d2 + 1)));
        m.style.transform = `translate(${((v.x * 0.5 + 0.5) * W).toFixed(0)}px, ${((0.5 - v.y * 0.5) * H).toFixed(0)}px) translate(-50%, -50%) scale(${k.toFixed(2)})`;
        if (m.hidden) m.hidden = false;
      }
    }
    for (let i = n; i < marks.length; i++) if (!marks[i].hidden) marks[i].hidden = true;
  }
  toggleWheel(open = this.el('wheel').hidden) {
    const el = this.el('wheel'); if (this.G.brothers.me.vehicle) open = false;
    el.hidden = !open; this.wheelOpen = open;
    if (open) { const k = this.G.brothers.me.weapon || ''; el.querySelectorAll('.ring button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); el.querySelector('.wName').textContent = this.G.combat?.status()?.name || 'Fists'; }
  }
  weaponChanged() {
    const st = this.G.combat?.status(), hit = this.el('bHit');
    hit.innerHTML = st && !st.melee ? `${ICON.gun}<b>Fire</b>` : st ? `${ICON.knife}<b>Slash</b>` : `${ICON.fist}<b>Hit</b>`;
    hit.classList.toggle('fire', !!st && !st.melee);
    this.el('bAim').hidden = !(st && !st.melee) || this.G.brothers.me.vehicle;
    this.el('bWeapon').innerHTML = `${st ? ICON[BY_KEY[st.key].icon] || ICON.gun : ICON.gun}<b>${st ? st.name.split(' ').pop() : 'Weapons'}</b>`;
    this._ammo = null; this.updateAmmo();
    if (st) this.toast(st.name + (st.melee ? '' : ' · unlimited ammo'), 1.5);
    // the first gun out since aiming changed (v0.38): how it works now, once
    if (st && !st.melee) {
      let seen = true; try { seen = !!localStorage.getItem('greenCounty.freeAimTip'); localStorage.setItem('greenCounty.freeAimTip', '1'); } catch { /* storage blocked */ }
      if (!seen) setTimeout(() => this.toast(this.G.aimAssist ? 'Lock-on aiming: hold Aim to lock on to someone · Settings → Aiming for free aim'
        : this.G.padActive ? 'Free aim: hold L2, put the crosshair on them with the right stick, R2 to fire · lock-on is in Settings → Aiming'
        : 'Free aim: tap or hold Aim, drag to put the crosshair on them, then Fire · lock-on is in Settings → Aiming', 6), 1600);
    }
  }
  updateAmmo() {
    const st = this.G.combat?.status(), el = this.el('ammo');
    const t = st ? (st.melee ? st.name : st.reloading ? 'Reloading…' : `${st.mag} / ∞`) : '';
    if (t === this._ammo) return; this._ammo = t;
    el.hidden = !t; el.textContent = t; el.classList.toggle('empty', !!st && !st.melee && st.mag === 0);
  }
  // where the reticle goes this frame. Free aim: the middle of the view, red while it's over someone. Lock-on
  // aiming: on the locked person (brackets), on whoever the crosshair has snapped to (red), or the middle (white)
  updateReticle() {
    const G = this.G, C = G.combat, el = this.reticleEl; if (!C || !el) return;
    const i = G.brothers.active, s = C.s[i], w = C.weapon(i), me = G.brothers.me;
    const gun = !!w && !w.melee && !me.vehicle && !this.wheelOpen && !G.drone?.active && !G.fishing?.active, aiming = gun && C.aiming(i);   // (not while flying the drone or fishing)
    const R = gun && C.reticle(i);
    // the Aim button stays lit while a tapped aim is on (input.js bindAim)
    const ab = this.el('bAim'), lit = !!(G.input.aimLatch || G.input.held.has('aim')); if (ab && ab.classList.contains('on') !== lit) ab.classList.toggle('on', lit);
    // whenever the gun is up (Aim held, or firing): per-weapon custom reticle + hitmarker + optical sniper scope
    const scopeOn = !!(gun && G.brothers?.scopeActive);
    if (this.scopeEl) {
      this.scopeEl.hidden = !scopeOn;
      if (scopeOn) {
        const distTxt = R?.dist != null ? `${Math.round(R.dist)} m` : '--- m';
        const magTxt = C.scopeZoom === 2 ? '8×' : '4×';
        const dEl = this.scopeEl.querySelector('.scDist'), mEl = this.scopeEl.querySelector('.scMag');
        if (dEl && dEl.textContent !== distTxt) dEl.textContent = distTxt;
        if (mEl && mEl.textContent !== magTxt) mEl.textContent = magTxt;
        this.scopeEl.classList.toggle('on', !!R?.on);
        // (v0.89) the scope's shadow follows the sway (the eye off the scope's axis); the breath meter
        const sw = G.brothers.scopeSway || [0, 0], k = innerHeight * 6;
        this.scopeEl.style.setProperty('--sx', (-sw[0] * k).toFixed(1) + 'px'); this.scopeEl.style.setProperty('--sy', (sw[1] * k).toFixed(1) + 'px');
        const Bq = C.breath, left = Bq ? (Bq.tired > 0 ? 0 : 1 - Bq.hold / 4) : 1;
        const bm = this.scopeEl.querySelector('.scBreath i'); if (bm) { bm.style.width = (left * 100).toFixed(0) + '%'; bm.style.background = Bq?.tired > 0 ? '#ff5a4a' : Bq?.held ? '#7cf0ff' : '#8ff5c6'; }
      }
    }
    const show = !scopeOn && (aiming || (gun && s.aim > 0.2) || (gun && G.brothers?.firstPerson));
    const style = w?.aimProfile?.reticle || 'pistol';
    // v0.84: never block the screen with a big ring overlay on pistols/SMGs/rifles — use a clean GTA 6 pinpoint reticle
    if (this.opticEl && !this.opticEl.hidden) this.opticEl.hidden = true;
    let x = innerWidth / 2, y = innerHeight / 2, cls = 'free w-' + style + (aiming ? ' ads' : '');
    if (R?.center) cls = (R.on ? 'on' : 'free') + ' w-' + style + (aiming ? ' ads' : '');
    else if (R) {
      const v = (this._rv ||= new G.THREE.Vector3()).set(R.x, R.y, R.z).project(G.camera);
      if (v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2) { x = (v.x + 1) / 2 * innerWidth; y = (1 - v.y) / 2 * innerHeight; cls = (R.lock ? 'lock' + (R.head ? ' head' : '') : 'on') + ' w-' + style + (aiming ? ' ads' : ''); }
    }
    if (C.hitMarkerT > 0) cls += C.hitMarkerCrit ? ' hit crit' : ' hit';
    el.hidden = !show;
    if (!show) { this.el('bNext').hidden = true; return; }
    if (el.className !== cls) el.className = cls;
    const bloomPx = Math.round(((s.bloom || 0) * 260) + (aiming ? 0 : 3));
    el.style.setProperty('--bloom', bloomPx + 'px');
    el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    this.el('bNext').hidden = !s.lock;
  }
  // wanted stars (flashing while they search), health, the red edge when you're hit (wanted.js)
  updateLaw() {
    const W = this.G.wanted, me = this.G.brothers.me; if (!W) return;
    const lv = W.level, key = lv + W.phase;
    if (key !== this._lawKey) { this._lawKey = key; const st = this.el('stars'); st.innerHTML = lv ? '<b>★</b>'.repeat(lv) + '<s>★</s>'.repeat(5 - lv) : ''; st.classList.toggle('flash', W.phase === 'search'); }
    const hp = Math.round(me.hp ?? 100);
    if (hp !== this._hp) { this._hp = hp; const b = this.el('hpBar'); b.firstChild.style.width = hp + '%'; b.classList.toggle('low', hp < 30); }
    const o = W.hitFlash.toFixed(2), hurt = this.el('hurt'); if (hurt._o !== o) { hurt._o = o; hurt.style.opacity = o; }
  }
  bigText(t, cls) { const e = this.el('bigText'); e.textContent = t; e.className = cls || ''; e.hidden = false; clearTimeout(this._bigT); this._bigT = setTimeout(() => { e.hidden = true; }, 4200); }
  padMode() {
    const on = !!this.G.padActive && (this.G.padInputT || 0) >= this.lastTouch;
    if (on === this._pad) return;
    this._pad = on; document.body.classList.toggle('padMode', on);
    if (on && !this._padSaid) { this._padSaid = true; this.toast('Controller connected: touch controls hidden. Touch the screen to bring them back', 4); }
  }
  update(dt) {
    this.padMode();
    this.updateReticle();
    this.updateLaw();
    if (!this.el('btns').querySelector('.foot').hidden) this.updateAmmo();
    const G = this.G, me = G.brothers.me, I = G.input;
    if (I.consume('map')) this.toggleMap();
    if (I.consume('dev')) this.toggleDev();
    if (!this.el('dev').hidden && performance.now() >= (this.nextDevUpdate || 0)) { this.refreshDev(); this.nextDevUpdate = performance.now() + 1000; }
    const inCar = !!me.vehicle;
    const near = !inCar && G.brothers.nearestVehicle();
    const door=!inCar&&!G.transit.ride?G.interiors?.prompt:null;   // a building's front door (interiors.js)
    const boardable=!door&&!me.inside&&G.transit.nearby(me);
    const waiting=!inCar && !near && !boardable && !door && !me.inside && !G.transit.ride && (G.transit.platform(me)?'Awaiting train':G.transit.busStop(me)?'Awaiting bus':'');
    const giveUp=!inCar&&!near&&!!G.wanted?.canGiveUp();
    const fishAt=!inCar&&!near&&!door&&!me.inside?G.fishing?.prompt?.():null;   // a fishing peg (fishing.js)
    // taxis (taxis.js): waving one down, getting in the one that's waiting for you, asking to be let out
    const TX=G.taxis, job=TX?.job, cabRide=!!TX?.riding, cabHere=!inCar&&job?.stage==='waiting'&&Math.hypot(job.v.x-me.x,job.v.z-me.z)<job.v.def.W/2+3.2, hail=!inCar&&!near&&!door&&!boardable&&TX?.hailCab;
    // someone's car or bike to take (carjack.js)
    const jack=!inCar&&!near&&!door&&!boardable&&!hail&&!cabHere&&G.carjack?.near, jackText=jack?({escooter:'Take scooter',moped:'Take moped',bicycle:'Take bike',bmx:'Take BMX',ebike:'Take bike',motorcycle:'Take motorbike',dirtbike:'Take motorbike'}[jack.model]||'Steal car'):'';
    const useText=cabRide?'Stop here':cabHere?(job.kind==='kerb'?'Get in (Kerb)':'Get in (taxi)'):hail?'Hail taxi':jack?jackText:giveUp?'Give up':G.transit.ride?(G.transit.currentStop()?'Alight':'Request stop'):door&&!near?door.text:fishAt?fishAt.text:boardable?'Board':waiting||(inCar?'Exit':near?.owner?'Get in ('+near.owner+"'s)":near?'Get in':me.inside?'Indoors':'Get in');
    const use=this.el('bUse');
    if(use.lastChild.textContent!==useText){use.lastChild.textContent=useText;use.firstChild.innerHTML=inCar||G.transit.ride&&G.transit.currentStop()?ICON.exit:boardable||G.transit.ride?ICON.bus:ICON.door;}
    use.disabled=!!waiting&&!cabHere&&!hail&&!cabRide&&!jack;
    const ready=giveUp||inCar||near||G.transit.ride||boardable||door||cabHere||hail||cabRide||jack||fishAt;
    use.classList.toggle('dim',!ready); use.classList.toggle('ready',!!(near||boardable||door)&&!inCar);
    // on foot: stick and actions; driving: wheel (or arrows) and pedals; riding a bus or train: just the stop button
    const ride=!!G.transit.ride||cabRide, drive=inCar&&!ride, steer=this.menu?.settings?.steering||'Steering wheel';
    I.driving=drive; I.steering=steer;
    // handling: Easy (traction and stability control, ABS, steering assist; the default) or Realistic (carPhysics.js)
    I.assists=/^Realistic/.test(this.menu?.settings?.handling||'')?0:1;
    this.el('btns').querySelector('.foot').classList.toggle('driving',drive||ride);
    this.el('btns').querySelector('.drive').hidden=!drive;
    this.el('btns').querySelector('.arrows').hidden=!(drive&&steer==='Buttons');
    I.wheelEl.hidden=!(drive&&steer==='Steering wheel');
    I.rest.hidden=drive||ride;
    for(const id of ['bJump','bHit','bPickup','bRun','bWeapon'])this.el(id).hidden=drive||ride;
    { const st = this.G.combat?.status(); this.el('bAim').hidden = drive || ride || !(st && !st.melee); }
    if(drive||ride)this.el('ammo').hidden=true; else this.updateAmmo();
    if(drive!==this._wasDriving){this._wasDriving=drive;if(drive&&steer==='Tilt')I.calibrateTilt();}
    if(drive){
      const v=G.traffic.byId.get(me.vehicle),c=I.driveControls(0);
      const beam=this.el('bBeam'); beam.setAttribute('aria-pressed',String(!!v?.fullBeam)); beam.classList.toggle('activeBeam',!!v?.fullBeam);
      const nb=this.el('bNeon'), hasN=!!(v?.custom?.neon>0); if(nb.hidden!==!hasN) nb.hidden=!hasN; if(hasN){ const on=!v.neonOff; if(nb._on!==on){ nb._on=on; nb.setAttribute('aria-pressed',String(on)); nb.classList.toggle('activeBeam',on);} }
      const mph=Math.round(Math.abs(v?.sp||0)*2.237),sp=this.el('speedo');sp.hidden=!!(v?.seat&&G.cockpit?.cur?.grp.visible);   // (in the cockpit the dials show it)
      if(sp.firstChild.textContent!==String(mph))sp.firstChild.textContent=mph;
      sp.querySelector('i').textContent=v?.ph?.gear<0?'R':v?.ph?(Math.abs(v.sp)<0.3&&!c.gas?'N':String(v.ph.gear)):'';
      const st=(c.steer*110).toFixed(1)+'deg';if(I.wheelEl._st!==st){I.wheelEl._st=st;I.wheelEl.style.setProperty('--steer',st);}   // (only when it turns)
      this.el('pBrake').classList.toggle('rev',!!(v?.ph?.gear<0&&c.brake>0));
    } else this.el('speedo').hidden=true;
    // Special Ability HUD button & full-screen slow-mo vignette (v0.83: RDR2 Dead Eye / GTA V Focus Drive)
    const sp = G.special;
    if (sp && this.specialBtn && this.specialFx) {
      const elig = sp.eligible(G), mapOpen = !this.el('map').hidden, showBtn = !!elig && !mapOpen && !G.garage?.open;
      if (this.specialBtn.hidden !== !showBtn) this.specialBtn.hidden = !showBtn;
      if (showBtn) {
        const lbl = elig === 'deadeye' ? 'DEAD EYE' : 'FOCUS';
        const lblEl = this.specialBtn.querySelector('.spLbl');
        if (lblEl && lblEl.textContent !== lbl) lblEl.textContent = lbl;
        this.specialBtn.classList.toggle('deadeye', elig === 'deadeye');
        this.specialBtn.classList.toggle('focus', elig === 'focus');
        this.specialBtn.classList.toggle('on', sp.active);
        this.specialBtn.classList.toggle('dim', !sp.active && sp.meter < 0.22);
        this.specialBtn.style.setProperty('--sp', `${Math.round(sp.meter * 100)}%`);
      }
      const fxShow = sp.active && !mapOpen;
      if (this.specialFx.hidden !== !fxShow) this.specialFx.hidden = !fxShow;
      const cls = (sp.deadeye ? 'deadeye' : sp.focusDrive ? 'focus' : '') + (G.post ? ' post' : '');
      if (this.specialFx.className !== cls) { this.specialFx.className = cls; const tg = this.specialFx.querySelector('.sfTag'); if (tg) tg.textContent = sp.deadeye ? 'DEAD EYE' : sp.focusDrive ? 'FOCUS' : ''; }
      if (fxShow) this.specialFx.style.setProperty('--m', sp.meter.toFixed(3));
      this.deadEyeMarks(fxShow && sp.deadeye);
    }
    this._acc = (this._acc || 0) + dt;
    if (this._acc > 0.1) { this._acc = 0; const notice=this.nav.update(me); if(notice && !G.racing?.race) this.toast(notice); this.miniText(); this.renderFeed(); this.drawClock(); }
    // the maps draw every frame (the minimap turns smoothly; the atlas redraws only when its view or contents change)
    if (!this.el('map').hidden) this.drawMap(); else this.drawMini();
    if(cabRide){const st=TX.status();this.el('guidance').hidden=false;this.el('guidance').firstChild.textContent=job.kind==='kerb'?'KERB':'TAXI';this.el('guidance').lastChild.textContent=job.dest?job.dest.name+(st?.eta?' · '+st.eta+' min':'')+(job.fare?' · £'+job.fare.toFixed(2):''):'Where to? Use your phone';}
    else if(job&&!inCar&&(job.stage==='coming'||job.stage==='waiting')){this.el('guidance').hidden=false;this.el('guidance').firstChild.textContent=job.kind==='kerb'?'KERB · '+job.plate:'TAXI';this.el('guidance').lastChild.textContent=job.stage==='waiting'?'Your ride is here':(job.kind==='kerb'?job.driver+' is ':'')+'on the way · '+(TX.status()?.eta||1)+' min';}
    if(G.transit.ride){this.el('guidance').hidden=false;this.el('guidance').firstChild.textContent=G.transit.ride===G.transit?'RAIL':'BUS '+G.transit.ride.ref;this.el('guidance').lastChild.textContent='Next: '+G.transit.nextName()+(G.transit.request?' · Stop requested':'');}
    if (this.perfOn) this.el('perf').textContent = G.perf.text();
  }
  drawClock() {
    const G = this.G, h = G.world.hours();
    const hh = String(Math.floor(h)).padStart(2, '0'), mm = String(Math.floor((h % 1) * 60)).padStart(2, '0');
    const st = G.world.stateName();
    const label = { clear: 'Clear', broken: 'Broken cloud', overcast: 'Overcast', drizzle: 'Drizzle', rain: 'Heavy rain', mist: 'Mist', clearing: 'Clearing', storm: 'Thunderstorm', snow: 'Snow', fog: 'Fog' }[st] || st;
    const me = G.brothers.me, sc = G.world.s.snowCover || 0;
    const ground = sc > 0.08 ? ` · ${sc > 0.5 ? 'snow lying' : 'a dusting of snow'}` : G.world.s.wet > 0.05 ? ` · roads ${G.world.s.wet > 0.6 ? 'wet' : 'damp'}` : '';
    this.el('clock').textContent = `${me.short} · ${hh}:${mm} · ${label}${ground}`;
  }
  drawMini() {
    const G = this.G, me = G.brothers.me, cv = this.el('miniC');
    // (the disc's size from a ResizeObserver, not read off the page every frame: a read after the race HUD's writes
    // forced the browser to lay the page out again there and then, every frame)
    if (this._miniS == null) { this._miniS = cv.clientWidth || 150; if (typeof ResizeObserver === 'function') new ResizeObserver(() => { this._miniS = cv.clientWidth || 150; }).observe(cv); }
    const S = this._miniS, dpr = Math.min(3, devicePixelRatio || 1), dev = Math.round(S * dpr);
    if (cv.width !== dev) { cv.width = cv.height = dev; }
    // (the zoom was tuned for a 220 px disc: keep the same reach at any size)
    const scale = (me.vehicle ? Math.max(.35, .92 - (G.brothers.speedNow || 0) * .018) : 1.6) * S / 220; // px per metre
    const rot = this.menu.settings.orientation === 'North up' ? 0 : me.vehicle ? -me.heading-Math.PI/2 : -(G.brothers.cam.yaw + Math.PI / 2) - Math.PI; // map rotates with camera
    const c = this.mini, R = S / 2;
    this.atlas.minimap(c, S, dpr, me, scale, rot, c => {
      if (!G.racing?.race || G.racing.race.V.type === 'p2p') this.nav.draw(c, x => x, z => z, 1 / scale, -rot);   // (in a race the race's own route and checkpoints)
      { const reach = (S / 2) / scale; for (const b of COASTAL_BEACHES) { if (Math.abs(b.x - me.x) > reach || Math.abs(b.z - me.z) > reach) continue; siteIcon(c, b.x, b.z, 'beach', 8.5 / scale, -rot); } }
      if (G.interiors?.ready) { const reach = (S / 2) / scale; for (const site of G.interiors.sites) { if (site.kiosk || Math.abs(site.dx - me.x) > reach || Math.abs(site.dz - me.z) > reach) continue; siteIcon(c, site.dx, site.dz, site.kind, 8 / scale, -rot); } }
      if (G.fuel?.ready) { const reach = (S / 2) / scale; for (const st of G.fuel.stations) { if (Math.abs(st.x - me.x) > reach || Math.abs(st.z - me.z) > reach) continue; siteIcon(c, st.x, st.z, 'fuel', 8 / scale, -rot); } }
      if (G.garage?.sites) { const reach = (S / 2) / scale; for (const g of G.garage.sites) { if (Math.abs(g.x - me.x) > reach || Math.abs(g.z - me.z) > reach) continue; siteIcon(c, g.x, g.z, 'garage', 8.5 / scale, -rot); } }
      // mission start markers (story/markers.js): the main story's and the side quests', pinned to the rim when off it
      G.story?.markers?.drawMini(c, me, scale, (S / 2) / scale, -rot);
      G.cashVans?.drawMini(c, me, scale, (S / 2) / scale, -rot);   // (v0.95) a cash truck on its rounds: the yellow £
      // racing (racing.js): the line ahead and its next checkpoint while racing, the starts otherwise
      const RC = G.racing;
      if (RC?.race) drawRace(c, RC.race, { px: 1 / scale, rot: -rot });   // (raceMap.js: the route, numbered checkpoints, the others)
      else if (RC?.ready) { const reach = (S / 2) / scale; for (const st of RC.starts()) { if (Math.abs(st.x - me.x) > reach || Math.abs(st.z - me.z) > reach) continue; siteIcon(c, st.x, st.z, 'race', 9 / scale, -rot); } }
      const W = G.wanted;
      if (W?.level && W.phase === 'search') {
        const f = Math.floor(performance.now() / 320) % 2; c.beginPath(); c.arc(W.last.x, W.last.z, W.searchR(), 0, 7);
        c.fillStyle = f ? 'rgba(255,45,45,0.14)' : 'rgba(45,95,255,0.14)'; c.fill(); c.lineWidth = 2 / scale; c.strokeStyle = f ? '#ff5050' : '#5080ff'; c.stroke();
      }
      const reach = R / scale;
      for (const v of G.traffic.list) {
        if (Math.abs(v.x - me.x) > reach || Math.abs(v.z - me.z) > reach) continue;
        const kind = v.hidden ? null : v.kind === 'police' ? 'police' : v.owner || v.free || v.kerb || (v === G.taxis?.job?.v) ? 'car' : v.kind === 'bus' ? 'bus' : null;
        if (kind) siteIcon(c, v.x, v.z, kind, (v.kerb ? 9 : 7) / scale, -rot, v.siren && (Math.floor(performance.now()/350)%2) ? '#b44751' : v === G.taxis?.job?.v ? '#1fa36a' : undefined);
      }
    });
    // screen space: the needle, north
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.save(); c.translate(R, R);
    c.rotate(me.heading + rot);
    const sweep=c.createRadialGradient(0,0,3,0,0,32);
    sweep.addColorStop(0,'#71e5ff80'); sweep.addColorStop(1,'#71e5ff00');
    c.fillStyle=sweep; c.beginPath(); c.moveTo(0,0); c.arc(0,0,32,-0.52,0.52); c.closePath(); c.fill();
    c.fillStyle = 'rgba(47,140,255,0.25)'; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill();
    c.beginPath(); c.moveTo(11, 0); c.lineTo(-7.5, -7.5); c.lineTo(-3.5, 0); c.lineTo(-7.5, 7.5); c.closePath();
    c.lineJoin = 'round'; c.lineWidth = 4.5; c.strokeStyle = 'rgba(8,14,22,0.55)'; c.stroke();
    c.lineWidth = 2.4; c.strokeStyle = '#ffffff'; c.stroke(); c.fillStyle = '#2f8cff'; c.fill();
    c.restore();
    const nx = R + Math.cos(rot - Math.PI / 2) * (R - 10), nz = R + Math.sin(rot - Math.PI / 2) * (R - 10);
    dot(c, nx, nz, 7.5, '#14211d', '#e8f3ec', 1.2);
    c.fillStyle = '#ff6b5a'; c.font = '800 9px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', nx, nz + 0.5);
  }
  // the guidance panel and the road you're on (ten times a second)
  miniText() {
    const G = this.G, me = G.brothers.me;
    const guide=this.el('guidance');
    guide.hidden=!this.nav.pin;
    if(this.nav.pin){
      guide.firstChild.textContent=(me.vehicle?'SAT NAV':'ON FOOT')+(this.nav.route?'   ·   '+distanceLabel(this.nav.route.length-this.nav.progress):'');
      guide.lastChild.textContent=this.nav.instruction();
    }
    // road name + heading
    const brg = ((Math.atan2(Math.cos(me.heading), -Math.sin(me.heading)) * 180 / Math.PI) + 360) % 360;
    const hdg = DIRS[Math.round(brg / 45) % 8];
    const name = G.roadName(me.x, me.z);
    this.el('road').textContent = `${name || G.districtName(me.x, me.z)} · ${hdg}`;
  }
  // ------------------------------------------------------------------ full map
  zoomMap(factor) { this.mapView.s=Math.max(.018,Math.min(3,this.mapView.s*factor)); }
  setupMap() {
    const cv=this.el('mapC'), pointers=new Map();
    let tap=null;
    cv.onpointerdown=e=>{
      cv.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,[e.clientX,e.clientY]);
      tap=pointers.size===1 ? [e.clientX,e.clientY] : null;
    };
    cv.onpointermove=e=>{
      const prev=pointers.get(e.pointerId); if(!prev)return;
      const x=e.clientX,z=e.clientY,v=this.mapView;
      if(tap && Math.hypot(x-tap[0],z-tap[1])>12)tap=null;
      if(pointers.size===2){
        const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1];
        const d=Math.hypot(prev[0]-other[0],prev[1]-other[1]);
        if(d>1)this.zoomMap(Math.hypot(x-other[0],z-other[1])/d);
      } else if(!tap){v.x-=(x-prev[0])/v.s; v.z-=(z-prev[1])/v.s;}
      pointers.set(e.pointerId,[x,z]);
    };
    cv.onpointerup=e=>{
      if(tap && pointers.size===1){
        const rect=cv.getBoundingClientRect(), v=this.mapView;
        const x=v.x+(e.clientX-rect.left-rect.width/2)/v.s,z=v.z+(e.clientY-rect.top-rect.height/2)/v.s;
        // (setting out your own race: the tap is its next point, racing.js)
        if(this.G.racing?.editor){this.G.racing.editTap(x,z);this.raceEditor(true);this.drawMap(true);}
        else if(this.G.story?.pickDropAt?.(x,z,Math.max(22,30/v.s))){this.drawMap(true);}
        else {
          const nearBeach = COASTAL_BEACHES.find(b => Math.hypot(x - b.x, z - b.z) < 240);
          const nearResort = COASTAL_SITES.find(s => Math.hypot(x - s.cx, z - s.cz) < 160);
          this.nav.set({x,z,name:nearResort?.name||nearBeach?.name||this.G.roadName(x,z)||this.G.districtName(x,z)||'Dropped pin'});
          this.nav.update(this.G.brothers.me);
          this.drawMap(true);
        }
      }
      tap=null; pointers.delete(e.pointerId);
    };
    cv.onpointercancel=e=>{tap=null;pointers.delete(e.pointerId);};
    cv.onwheel=e=>{e.preventDefault();this.zoomMap(e.deltaY<0?1.15:.87);};
  }
  toggleMap(on) {
    const m = this.el('map'); on = on ?? m.hidden; m.hidden = !on;
    if (!on && this.G.racing?.editor) this.G.racing.editCancel();
    if (on) {
      const me = this.G.brothers.me, drops = this.G.story?.activeDrops || [];
      this.mapView = { x: me.x, z: me.z, s: 0.14 };
      this.selectPlaces(undefined, false); this.el('mKinds').querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      if (drops.length) {
        let l = me.x, r = me.x, t = me.z, b = me.z;
        for (const d of drops) { l = Math.min(l, d.x); r = Math.max(r, d.x); t = Math.min(t, d.z); b = Math.max(b, d.z); }
        const w = Math.max(400, (r - l) * 1.24), h = Math.max(400, (b - t) * 1.36);
        this.mapView = { x: (l + r) / 2, z: (t + b) / 2, s: Math.max(0.08, Math.min(0.42, (innerWidth - 110) / w, (innerHeight - 170) / h)) };
      }
    }
  }
  // the bar over the atlas while you set out your own race (racing.js editor)
  raceEditor(on) {
    const R = this.G.racing; let bar = this._raceEd;
    if (!bar) {
      bar = this._raceEd = document.createElement('div'); bar.id = 'raceEd';
      bar.innerHTML = `<b class="reTitle">New race</b><div class="reMsg"></div><div class="reBtns"><button data-a="undo">Undo</button><button data-a="loop" class="reLoop">Circuit: off</button><button data-a="p2p" class="reP2P">A to B: off</button>
        <span class="reLapBox"><button data-a="lapsDown" aria-label="Fewer laps">−</button><span class="reLaps"></span><button data-a="lapsUp" aria-label="More laps">+</button></span>
        <button data-a="cancel">Cancel</button><button data-a="save">Save</button><button data-a="race" class="go">Save &amp; race</button></div>`;
      this.el('map').append(bar);
      bar.addEventListener('pointerdown', e => e.stopPropagation());
      bar.onclick = e => {
        const a = e.target.closest('button')?.dataset.a; if (!a || !R) return;
        if (a === 'undo') R.editUndo(); else if (a === 'loop') R.editLoop(); else if (a === 'p2p') R.editP2P(); else if (a === 'lapsDown') R.editLaps(-1); else if (a === 'lapsUp') R.editLaps(1);
        else if (a === 'cancel') { R.editCancel(); return; } else if (a === 'save') { R.editSave(false); return; } else if (a === 'race') { R.editSave(true); return; }
        this.raceEditor(true); this.drawMap(true);
      };
    }
    bar.hidden = !on;
    const E = R?.editor; if (!on || !E) return;
    bar.querySelector('.reMsg').textContent = E.msg;
    bar.querySelector('.reLoop').textContent = 'Circuit: ' + (E.loop ? 'on' : 'off');
    bar.querySelector('.reP2P').textContent = 'A to B: ' + (E.p2p ? 'on' : 'off');
    bar.querySelector('.reLapBox').hidden = !E.loop;
    bar.querySelector('.reLaps').textContent = E.laps + (E.laps === 1 ? ' lap' : ' laps');
    for (const b of bar.querySelectorAll('[data-a="save"],[data-a="race"]')) b.disabled = !E.preview;
  }
  ovTile(i, j) {
    const k = i + '_' + j; if (this.overview.has(k)) return this.overview.get(k);
    const img = new Image(); img.src = `world/overview/${k}.png`; this.overview.set(k, img); return img;
  }
  drawMap(force = false) {
    const G = this.G, cv = this.el('mapC'), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); force = true; }
    // redrawn when the view or what's on it changes, and four times a second for the moving markers
    const V = this.mapView, nav = this.nav, now = performance.now();
    const sig = `${V.x.toFixed(1)},${V.z.toFixed(1)},${V.s.toFixed(4)},${this.atlas.data.version},${nav.pin ? nav.pin.x.toFixed(1) + ',' + nav.pin.z.toFixed(1) + ',' + (nav.route ? 1 : 0) + ',' + (nav.progress | 0) : ''},${G.story?.dropSig?.() || ''}`;
    if (!force && !this.atlas.pending && sig === this._mapSig && now - (this._mapT || 0) < 250) return;
    this._mapSig = sig; this._mapT = now;
    const c = cv.getContext('2d');
    // names keep clear of the controls and of your marker
    const avoid = [];
    for (const q of this.el('map').querySelectorAll('.maptools,.atlasPlaces,.atlasFooter,.mapDirectory')) { const r = q.getBoundingClientRect(); if (r.width) avoid.push([r.x + r.width / 2, r.y + r.height / 2, r.width + 8, r.height + 8]); }
    for (const b of G.brothers.b) avoid.push([(b.x - V.x) * V.s + W / 2, (b.z - V.z) * V.s + H / 2 - 8, 64, 58]);
    for (const b of COASTAL_BEACHES) {
      const bx = (b.x - V.x) * V.s + W / 2, bz = (b.z - V.z) * V.s + H / 2;
      if (bx < -200 || bx > W + 200 || bz < -60 || bz > H + 60) continue;
      const bw = b.name.length * 7; avoid.push([bx, bz, 22, 22], [bx + 13 + bw / 2, bz, bw + 6, 18]);
    }
    // and of the buildings you can go into (their marker, and the name beside the main ones)
    if (G.interiors?.ready) for (const site of G.interiors.sites) {
      const x = (site.dx - V.x) * V.s + W / 2, z = (site.dz - V.z) * V.s + H / 2; if (x < -200 || x > W + 200 || z < -60 || z > H + 60) continue;
      const key = site.kind === 'trap' || site.kind === 'nice' || site.kind === 'mall' || site.kind === 'hotel' || site.kind === 'restaurant';
      avoid.push([x, z, 22, 22]);
      if (site === G.interiors.sites[0] && G.fuel?.ready) for (const st of G.fuel.stations) { const fx = (st.x - V.x) * V.s + W / 2, fz = (st.z - V.z) * V.s + H / 2; avoid.push([fx, fz, 22, 22]); if (V.s >= 0.12) avoid.push([fx + 13 + st.title.length * 3.3, fz, st.title.length * 6.6 + 6, 18]); }
      if (V.s >= 0.22 || (key && V.s >= 0.04)) { const w = site.title.length * (key ? 7.4 : 6.6); avoid.push([x + 13 + w / 2, z, w + 6, 18]); }
    }
    this.atlas.atlas(c, V, W, H, {
      dpr, avoid, ovTile: (i, j) => this.ovTile(i, j),
      over: (c, X, Z, s) => {
        if (G.racing?.race) { if (G.racing.race.V.type === 'p2p') nav.draw(c, X, Z); drawRace(c, G.racing.race, { P: (x, z) => [X(x), Z(z)], whole: true }); } else nav.draw(c, X, Z);
        // your race being set out (racing.js editor): the route along the roads, and the points you've tapped
        const RE = G.racing?.editor;
        if (RE) {
          const P = RE.preview?.line;
          if (P) {
            c.save(); c.beginPath(); P.forEach((p, i) => i ? c.lineTo(X(p[0]), Z(p[2])) : c.moveTo(X(p[0]), Z(p[2]))); if (RE.preview.loop) c.closePath();
            c.lineJoin = c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = 'rgba(40,16,4,0.55)'; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#ff7a1e'; c.stroke(); c.restore();
          }
          RE.wp.forEach(([wx, wz], i) => {
            const x = X(wx), z = Z(wz), first = i === 0, last = i === RE.wp.length - 1 && !RE.loop && i > 0;
            c.beginPath(); c.arc(x, z, 11, 0, 7); c.fillStyle = first ? '#1faa59' : last ? '#111' : '#ff7a1e'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
            c.font = '800 11px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(first ? 'S' : last ? 'F' : String(i), x, z + 0.5);
          });
        }
        // sandy beaches & coastal coves — visible at every zoom so players always know where beaches are
        for (const b of COASTAL_BEACHES) {
          const x = X(b.x), z = Z(b.z); if (x < -30 || x > W + 30 || z < -30 || z > H + 30) continue;
          siteIcon(c, x, z, 'beach', s < 0.04 ? 8.5 : 10);
          if (z > 62 && z < H - 78) {
            c.font = `italic 800 ${s < 0.04 ? 11 : 12}px system-ui`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round';
            c.strokeStyle = 'rgba(255,252,238,0.96)'; c.lineWidth = 3.5; c.strokeText(b.name, x + 13, z);
            c.fillStyle = '#6e4208'; c.fillText(b.name, x + 13, z);
          }
        }
        // race starts (racing.js), named when zoomed in
        if (G.racing?.ready) for (const st of G.racing.starts()) {
          const x = X(st.x), z = Z(st.z); if (x < -30 || x > W + 30 || z < -30 || z > H + 30) continue;
          siteIcon(c, x, z, 'race', s < 0.05 ? 8 : 10);
          if (s >= 0.03 && z > 70 && z < H - 82) { c.font = '800 12px system-ui'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3.5; c.strokeText(st.name, x + 13, z); c.fillStyle = '#3a1d08'; c.fillText(st.name, x + 13, z); }
        }
        if (G.fuel?.ready) for (const st of G.fuel.stations) {
          const x = X(st.x), z = Z(st.z); if (x < -30 || x > W + 30 || z < -30 || z > H + 30) continue;
          siteIcon(c, x, z, 'fuel', s < 0.05 ? 6 : 8.5);
          if (s >= 0.12 && z > 70 && z < H - 82) { c.font = '700 11px system-ui'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3.5; c.strokeText(st.title, x + 13, z); c.fillStyle = '#1d2420'; c.fillText(st.title, x + 13, z); }
        }
        if (G.garage?.sites) for (const g of G.garage.sites) {
          const x = X(g.x), z = Z(g.z); if (x < -30 || x > W + 30 || z < -30 || z > H + 30) continue;
          siteIcon(c, x, z, 'garage', s < 0.05 ? 7.5 : 9.5);
          if (s >= 0.04 && z > 70 && z < H - 82) { c.font = '800 11.5px system-ui'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3.5; c.strokeText(g.name, x + 13, z); c.fillStyle = '#073c52'; c.fillText(g.name, x + 13, z); }
        }
        if (G.interiors?.ready) for (const site of G.interiors.sites) {
          if (site.kiosk) continue;   // a petrol station's shop: the station's pump marker stands for it
          const x = X(site.dx), z = Z(site.dz); if (x < -30 || x > W + 30 || z < -30 || z > H + 30) continue;
          const key = site.kind === 'trap' || site.kind === 'nice' || site.kind === 'mall' || site.kind === 'hotel' || site.kind === 'restaurant';
          siteIcon(c, x, z, site.kind, s < 0.05 && !key ? 5.5 : key ? 10 : 8);
          if ((s >= 0.22 || (key && s >= 0.04)) && z > 70 && z < H - 82) { c.font = `${key ? 800 : 700} ${key ? 12 : 11}px system-ui`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3.5; const t = key && s < 0.22 ? site.title.replace(/, .*/, '') : site.title; c.strokeText(t, x + 13, z); c.fillStyle = '#1d2420'; c.fillText(t, x + 13, z); }
        }
        G.story?.markers?.drawMap(c, X, Z, s, W, H);   // mission start markers (story/markers.js)
        if(this.mapPlace){
          c.save(); c.beginPath(); c.arc(X(this.mapPlace.x),Z(this.mapPlace.z),15,0,Math.PI*2);
          c.strokeStyle='#162d29'; c.lineWidth=5; c.stroke(); c.strokeStyle='#f5d772'; c.lineWidth=3; c.stroke(); c.restore();
        }
        // your cars and the police
        for (const v of G.traffic.list) {
          const x = X(v.x), z = Z(v.z); if (x < -10 || x > W + 10 || z < -10 || z > H + 10) continue;
          const kind = v.hidden ? null : v.kind === 'police' ? 'police' : v.owner || v.free ? 'car' : v.kind === 'bus' ? 'bus' : null;
          if (kind) siteIcon(c, x, z, kind, s < 0.1 ? 5 : 8, 0, v.siren && (Math.floor(now/350)%2) ? '#b44751' : undefined);
        }
        // you, as a needle
        G.brothers.b.forEach(b => {
          const x = X(b.x), z = Z(b.z);
          {
            c.save(); c.translate(x, z);
            c.fillStyle = 'rgba(47,113,212,0.18)'; c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fill();
            c.rotate(b.heading); c.beginPath(); c.moveTo(13, 0); c.lineTo(-9, -9); c.lineTo(-4.5, 0); c.lineTo(-9, 9); c.closePath();
            c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#ffffff'; c.stroke(); c.fillStyle = '#2f71d4'; c.fill();
            c.restore();
          }
          c.font = '800 12px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
          c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3.5; c.strokeText(b.short, x, z - 22); c.fillStyle = '#16211c'; c.fillText(b.short, x, z - 22);
        });
      },
    });
    this.el('mInfo').textContent=nav.pin ? nav.pin.name+' · '+(nav.route ? distanceLabel(nav.route.length-nav.progress)+' remaining' : nav.instruction()) : 'Tap anywhere on the map to set a waypoint · drag to explore · pinch to zoom';
    this.el('mClear').hidden=this.el('mFit').hidden=!nav.pin;
  }
  // ------------------------------------------------------------------ developer menu (devMenu.js)
  get devMenu() { return this._dev ||= new DevMenu(this, TESTSPOTS); }
  toggleDev(on) { this.devMenu.toggle(on); }
  refreshDev() { this._dev?.refresh(); }
}
function dot(c, x, z, r, col, edge, lw) { c.fillStyle = col; c.beginPath(); c.arc(x, z, r, 0, 7); c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = lw || 1.5; c.stroke(); } }
function esc(s) { return String(s).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[m]); }
