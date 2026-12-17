// HUD: minimap, full map, buttons, notices and performance overlay (the developer menu: devMenu.js).
import { fullscreenButton } from './fullscreen.js';
import { sightOf } from './optics.js';
import { GameMenu } from './gameMenu.js';
import { Navigation, distanceLabel } from './navigation.js';
import { MapView, siteIcon } from './mapView.js';
import { AtlasUI } from './atlasUI.js';
import { WEAPONS, BY_KEY } from './weaponsData.js';
import { DevMenu } from './devMenu.js';
import { drawRace } from './raceMap.js';
import { COASTAL_BEACHES } from './island.js';
import { TRICKS, TRICK_LIST } from './mxTricks.js';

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
  sticky: svg('<rect x="3" y="8" width="14" height="9" rx="1.5"/><path d="M7 8v9M13 8v9M17 11h2.5l1.5-2M17 14h3"/><circle cx="10" cy="5.5" r="1.4" fill="currentColor"/>'),
  grenade: svg('<path d="M10 4h4v2h1.5l1 2H15a5.5 5.5 0 1 1-6 0H7.5l1-2H10V4zm4.5 1.5l2.5 1.5-1 1.5-2-1.2z"/>'),
  rpg: svg('<path d="M1 10.5h3l1.5-1h10l3.5-2 3.5 3.5-3.5 3.5-3.5-2h-4l-1 3.5h-2l.6-3.5H5.5l-1.5-1H1z"/>'),
  knife: svg('<path d="M3 15l12-9c2-1.3 4.5-.5 5.5.5L8 16zM8 16l-3 3-2-2 2-2"/>'),
  target: svg('<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.6"/>'),
  next: svg('<path d="M4 8h12l-3-3M20 16H8l3 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'),
  fist: svg('<path d="M6 10V7.5a1.5 1.5 0 013 0V10M9 9.5V6.5a1.5 1.5 0 013 0V10M12 9.5V7a1.5 1.5 0 013 0v3M15 10V8.5a1.5 1.5 0 013 0V14c0 3.5-2.5 6-6 6H11c-3 0-5-2-5-5v-5z"/>'),
  trick: svg('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4l-5.3 3 1.2-6-4.5-4.1 6-.7z"/>'),
  leanF: svg('<path d="M5 15l7-7 7 7"/>'),
  leanB: svg('<path d="M5 9l7 7 7-7"/>'),
  run: svg('<circle cx="14" cy="4.5" r="2"/><path d="M5 12l3-4h5l2 4 3 1M11 8l-2 6 4 3-1 5M9 14l-3 6"/>'),
  crouch: svg('<circle cx="14" cy="5" r="2"/><path d="M13 8l-4 4 4 2-1 6M9 12l-3 1v5M13 9l3 3"/>'),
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
      <div id="mini"><canvas id="miniC" width="220" height="220"></canvas><div id="lawBar"><span id="hpBar" aria-label="Health"><i></i></span><span id="airBar" aria-label="Breath" hidden><i></i></span><span id="stars" aria-label="Wanted level"></span></div><div id="road"></div><div id="guidance" hidden><small></small><strong></strong></div></div>
      <div id="hurt"></div><div id="bigText" hidden></div>
      <div id="clock"></div>
      <div id="banner" hidden></div>
      <div id="toast" hidden></div>
      <div id="feed"></div>
      <div id="fade"></div>
      <div id="btns">
        <div class="top">
          <button id="bFull" aria-label="Full screen"></button><button id="bCam" data-act="camera" aria-label="Camera">${ICON.cam}<b>Camera</b></button><button id="bPhone" aria-label="Phone">${ICON.phone}<b>Phone</b></button><button id="bMap" aria-label="Map">${ICON.map}<b>Map</b></button><button id="bMenu" aria-label="Menu">${ICON.menu}<b>Menu</b></button><button id="bDev" aria-label="Developer">${ICON.dev}<b>Dev</b></button>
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
          <button id="bCrouch" class="mid" aria-label="Crouch">${ICON.crouch}<b>Crouch</b></button>
        </div>
        <div class="drive" hidden>
          <button id="bBeam" class="mid" aria-label="Headlights" aria-pressed="false">Lights</button><button id="bNeon" class="mid" aria-label="Neon" aria-pressed="false" hidden>Neon</button><button id="bHorn" class="mid" aria-label="Horn">${ICON.horn}<b>Horn</b></button>
          <button id="bHand" class="mid" aria-label="Handbrake">${ICON.handbrake}<b>Handbrake</b></button>
          <button id="bTrick" class="big" aria-label="Trick: hold for a Superman, slide up, left, right or down for another" hidden>${ICON.trick}<b>Trick</b><span class="tkRing" aria-hidden="true"><em class="u">Can-Can</em><em class="l">Heel</em><em class="r">Nac-Nac</em><em class="d">No-Hander</em></span></button>
          <button id="bLeanF" class="mid" aria-label="Lean forward" hidden>${ICON.leanF}<b>Lean fwd</b></button><button id="bLeanB" class="mid" aria-label="Lean back" hidden>${ICON.leanB}<b>Lean back</b></button>
          <div id="pBrake" class="pedal brake" role="button" aria-label="Brake"><span>BRAKE</span><em>R</em></div>
          <div id="pGas" class="pedal gas" role="button" aria-label="Accelerator"><span>GAS</span></div>
        </div>
        <div class="arrows" hidden><div id="sLeft" class="arrow" role="button" aria-label="Steer left">${ICON.left}</div><div id="sRight" class="arrow" role="button" aria-label="Steer right">${ICON.right}</div></div>
      </div>
      <div id="wpnWheel" hidden><div class="ring"><i class="wedge"></i><div class="hub"><small class="wSlot"></small><p class="wName"></p><span class="wHint"></span></div></div></div><button id="bDetonate" hidden>DETONATE <i></i></button>
      <div id="speedo" hidden><b>0</b><small>MPH</small><i></i></div>
      <div id="map" hidden><canvas id="mapC"></canvas><div class="maptools"><div class="atlasTitle">Berkshire <em>Road Atlas</em></div><button id="mClose">Close</button></div>
      <div class="atlasPlaces"><button id="mLegendBtn" aria-pressed="false">Legend</button><button id="mFit" hidden>Route</button><button id="mIsland">Island</button><button id="mMe">Locate</button><button id="mOut" aria-label="Zoom out">−</button><button id="mIn" aria-label="Zoom in">+</button></div>
      <aside class="mapLegend" id="mLegend" aria-label="Map legend" hidden></aside><section class="mapCard" id="mCard" aria-live="polite" hidden></section>
      <div class="atlasFooter"><span id="mInfo"></span><button id="mClear">Clear waypoint</button></div></div>
      <div id="dev" class="panel" role="dialog" aria-labelledby="devTitle" hidden></div>
      <div id="perf" hidden></div>`;
    this.mini = root.querySelector('#miniC').getContext('2d');
    this.el = id => root.querySelector('#' + id);
    const I = G.input;
    // a controller in use: the touch controls step aside (the top row stays); a touch brings them back
    this.lastTouch = 0;
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch') this.lastTouch = performance.now(); }, { capture: true, passive: true });
    for(const [id,action,hold] of [['bJump','jump',true],['bPickup','pickup',false],['bCrouch','crouch',true]])I.bindButton(this.el(id),action,hold);   // (v1.6.2: Jump and Crouch held too: swimming up and down, swim.js)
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
    I.bindButton(this.el('bBeam'),'beam'); I.bindButton(this.el('bNeon'),'neon'); I.bindButton(this.el('bHand'), 'brake', true);
    // (v1.3.5) the dirt bike: lean forward and back, and the trick button (input.js bindTrick: its label says the trick)
    I.bindButton(this.el('bLeanF'), 'leanF', true); I.bindButton(this.el('bLeanB'), 'leanB', true);
    { const lb = this.el('bTrick').querySelector('b'); I.bindTrick(this.el('bTrick'), b => { lb.textContent = b ? TRICKS[TRICK_LIST[31 - Math.clz32(b)]]?.name || 'Trick' : 'Trick'; }); }
    I.bindPedals(this.el('pGas'), this.el('pBrake')); I.bindArrows(this.el('sLeft'), this.el('sRight'));
    fullscreenButton(this.el('bFull'));   // ((v1.7.5) in a browser only: fullscreen.js)
    I.bindButton(this.el('bCam'), 'camera'); I.bindButton(this.el('bMap'), 'map'); I.bindButton(this.el('bPhone'), 'phone'); I.bindButton(this.el('bDev'), 'dev');
    this.el('ammo').onclick = () => this.G.combat?.toggleFireMode();
    this.el('mClose').onclick = () => this.toggleMap(false);
    this.el('mMe').onclick = () => this.atlasUI.locate();
    this.el('mIsland').onclick = () => this.atlasUI.glide(-2000, -1500, Math.max(0.018, Math.min((innerWidth - 48) / 28500, (innerHeight - 170) / 15500)));
    this.el('mLegendBtn').onclick = () => this.atlasUI.toggleLegend();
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
      'Custom Garages': () => G.garage?.sites || [], 'Car dealers': () => G.dealers?.list() || [],
      'Petrol stations': () => G.fuel?.stations || [], Stations: () => G.transit.stations.map(s => ({...s,name:s.name+' station'})),
      Buildings: () => sites(s => !homes.has(s.kind) && !['shop','mall','food','pub','gadget','hotel','restaurant'].includes(s.kind)),
      'Fishing lakes': () => (G.fishing?.index || []).map(l => ({ name: `${l.name}, ${l.place} (fishing)`, x: l.peg1?.x ?? l.x, z: l.peg1?.z ?? l.z })),
      Districts: () => G.manifest.districts, Landmarks: () => TESTSPOTS.slice(0,4).map(([name,x,z])=>({name,x,z}))
    };
    this.placeCategories = categories;   // (the phone's Kerb app offers the same places)
    // (the game menu's Shops and Houses: the atlas, at the nearest one)
    this.selectPlaces = key => { const cat = { Shops: 'shops', Houses: 'houses' }[key]; if (cat) { this.atlasUI.findIdx[cat] = -1; this.atlasUI.findNext(cat, 1); } };
    this.el('mClear').onclick=()=>{this.nav.set(null);this.atlasUI.select(null);this.drawMap(true);};
    this.el('mOut').onclick=()=>this.zoomMap(1/1.8);
    this.el('mIn').onclick=()=>this.zoomMap(1.8);
    this.el('miniC').onclick=()=>this.toggleMap(true);
    this.el('mFit').onclick=()=>{
      const points=[G.brothers.me,this.nav.pin,...(this.nav.route?.pts || [])].filter(Boolean);
      let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
      for(const p of points){left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.z);bottom=Math.max(bottom,p.z);}
      this.atlasUI.glide((left+right)/2,(top+bottom)/2,Math.max(.018,Math.min(2,(innerWidth-64)/Math.max(1,right-left),(innerHeight-160)/Math.max(1,bottom-top))));
    };
    this.atlas = new MapView(G);   // draws the Road Atlas and the minimap (mapView.js)
    this.atlas.blipStations = true;   // (stations and bus stops are among the atlas's icons)
    this.atlasUI = new AtlasUI(this);   // the atlas's controls, icons, legend and cards (atlasUI.js)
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
    { const dB = this.el('bDetonate'); if (dB && !dB._wired) { dB._wired = true; dB.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.G.combat?.detonateSticky?.(); }); } }
    // (v1.6.0) the weapon wheel: centred, a ring of slices with the weapon's icon on each, a lit wedge pointing at the
    // one you're on, its name in the hub
    const wh = this.el('wpnWheel'), ring = wh.querySelector('.ring'), G = this.G;
    const items = [{ key: null, name: 'Fists', icon: 'fist' }, ...WEAPONS.filter(w => G.royale?.owns?.(w.key) ?? true)], n = items.length;   // (v1.7.22: in Drop Zone only what you've found)
    ring.style.setProperty('--n', n); ring.style.setProperty('--slice', (360 / n) + 'deg');
    ring.querySelectorAll('button').forEach(b => b.remove());
    items.forEach((w, k) => {
      const deg = (k / n) * 360, a = deg * Math.PI / 180 - Math.PI / 2, r = 37.5;
      const b = document.createElement('button');
      b.dataset.k = w.key ?? ''; b.dataset.deg = deg; b.style.left = (50 + Math.cos(a) * r) + '%'; b.style.top = (50 + Math.sin(a) * r) + '%';
      b.innerHTML = `${ICON[w.icon] || ICON.gun}<em>${k}</em>`; b.dataset.name = w.name;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); G.combat?.select(b.dataset.k || null); this.toggleWheel(false); });
      b.addEventListener('pointerenter', () => this.wheelFocus(b));
      ring.append(b);
    });
    // a finger dragged round the ring picks by angle
    if (ring._wired) return; ring._wired = true;
    ring.addEventListener('pointermove', e => {
      const r = ring.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      if (Math.hypot(x, y) < r.width * 0.18) return;
      const bs = ring.querySelectorAll('button'), m = bs.length || 1;   // (v1.7.22: the count now, the wheel can be rebuilt with fewer)
      const deg = ((Math.atan2(y, x) * 180 / Math.PI + 90) % 360 + 360) % 360, k = Math.round(deg / (360 / m)) % m;
      this.wheelFocus(bs[k]);
    });
    wh.addEventListener('pointerdown', e => { if (e.target === wh) this.toggleWheel(false); });
  }
  wheelFocus(b) {
    if (!b || b === this._wFocus) return; this._wFocus = b;
    const wh = this.el('wpnWheel'), ring = wh.querySelector('.ring');
    ring.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    ring.style.setProperty('--at', b.dataset.deg + 'deg');
    const w = b.dataset.k ? BY_KEY[b.dataset.k] : null;
    wh.querySelector('.wName').textContent = b.dataset.name;
    wh.querySelector('.wSlot').textContent = !w ? 'Melee' : w.sticky ? 'Explosive · remote' : w.throwable ? 'Throwable' : w.launcher ? 'Heavy' : w.melee ? 'Melee' : w.automatic ? 'Automatic' : 'Firearm';
    wh.querySelector('.wHint').textContent = !w ? 'Tap to punch · hold for a heavy blow' : w.sticky ? 'Throw it on · Reload sets them all off' : w.melee ? 'Close quarters' : `${w.mag} per ${w.throwable ? 'carry' : 'mag'}${w.damage ? ' · dmg ' + w.damage : ''}`;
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
  toggleWheel(open = this.el('wpnWheel').hidden) {
    const el = this.el('wpnWheel'); if (this.G.brothers.me.vehicle) open = false;
    el.hidden = !open; this.wheelOpen = open; document.body.classList.toggle('wheel-open', open);
    if (open) { const k = this.G.brothers.me.weapon || ''; this._wFocus = null; this.wheelFocus([...el.querySelectorAll('.ring button')].find(b => b.dataset.k === k)); }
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
    const t = st ? (st.melee ? st.name : st.reloading ? 'Reloading…' : `${st.mode ? st.mode + ' · ' : ''}${st.mag} / ∞`) : '';
    if (t === this._ammo) return; this._ammo = t;
    el.hidden = !t; el.textContent = t; el.style.pointerEvents = st?.mode ? 'auto' : 'none'; el.title = st?.mode ? 'Change fire mode (Y or aim + RB/R1)' : ''; el.classList.toggle('empty', !!st && !st.melee && st.mag === 0);
  }
  // where the reticle goes this frame. Free aim: the middle of the view, red while it's over someone. Lock-on
  // aiming: on the locked person (brackets), on whoever the crosshair has snapped to (red), or the middle (white)
  updateReticle() {
    const G = this.G, C = G.combat, el = this.reticleEl; if (!C || !el) return;
    const i = G.brothers.active, s = C.s[i], w = C.weapon(i), me = G.brothers.me;
    const gun = !!w && !w.melee && (!me.vehicle || C.aiming(i)) && !this.wheelOpen && !G.drone?.active && !G.fishing?.active && !G.shipment?.streaks?.cam, aiming = gun && C.aiming(i);   // (not while flying the drone or fishing)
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
    // (v1.5.0) first person: aimed down a sight, the sight's own reticle is the crosshair (optics.js), and sprinting
    // the gun's down: just the hit markers (and a lock-on's brackets) are left
    if (G.brothers?.firstPerson && s.posed && ((s.fpAds || 0) > 0.45 && sightOf(w) || (s.fpSprint || 0) > 0.5)) cls += ' fpo';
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
    // (v1.6.2) his breath under the water (swim.js), blue by the health, while it's short of full
    const air = me.under || (me.air ?? 1) < 0.995 ? Math.round((me.air ?? 1) * 100) : -1;
    if (air !== this._air) { this._air = air; const b = this.el('airBar'); b.hidden = air < 0; if (air >= 0) { b.firstChild.style.width = air + '%'; b.classList.toggle('low', air < 25); } }
    const o = W.hitFlash.toFixed(2), hurt = this.el('hurt'); if (hurt._o !== o) { hurt._o = o; hurt.style.opacity = o; }
  }
  bigText(t, cls) { const e = this.el('bigText'); e.textContent = t; e.className = cls || ''; e.hidden = false; clearTimeout(this._bigT); this._bigT = setTimeout(() => { e.hidden = true; }, 4200); }
  // (v1.3.5) the first time on a dirt bike: how to ride its jumps, once, for the controls in hand
  mxTip() {
    let seen = true; try { seen = !!localStorage.getItem('greenCounty.mxTip2'); localStorage.setItem('greenCounty.mxTip2', '1'); /* (v1.4.8: the new pad controls, shown again once) */ } catch { /* storage blocked */ }
    if (seen) return;
    const touch = !this._pad && matchMedia('(pointer:coarse)').matches;
    setTimeout(() => this.toast(this._pad ? 'Dirt bike: left stick steers, right stick is your weight · pull it back up a jump, push at the lip to pop · R1 rear brake slides, L1 clutch launches · in the air ▢ ◯ ✕ R1 L1 are tricks'
      : touch ? 'Dirt bike: hold Lean back up a jump and let go at the lip to pop · in the air lean to pitch, steer to whip · hold Trick for a Superman, slide it for the others'
      : 'Dirt bike: hold Shift up a jump and let go at the lip to pop · in the air Shift and Ctrl pitch, steer to whip, 1 to 5 are tricks', 7), 1200);
  }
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
    const foot = this._foot ||= this.el('btns').querySelector('.foot'), driveEl = this._driveEl ||= this.el('btns').querySelector('.drive'), arrows = this._arrows ||= this.el('btns').querySelector('.arrows');
    if (!foot.hidden) this.updateAmmo();
    const G = this.G, me = G.brothers.me, I = G.input;
    if (I.consume('map')) this.toggleMap();
    if (I.consume('dev')) this.toggleDev();
    if (!this.el('dev').hidden && performance.now() >= (this.nextDevUpdate || 0)) { this.refreshDev(); this.nextDevUpdate = performance.now() + 1000; }
    const inCar = !!me.vehicle;
    // (v0.99.3) in a car that's on fire: the exit button says so, and pulses red
    const myCar = inCar ? G.brothers.vehicleOf(me) : null, burningCar = !!(myCar?.fire && !myCar.fire.out && !myCar.fire.exploded);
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
    const brd=!inCar?(G.flight?.prompt?.()||G.boat?.prompt?.()||G.boards?.prompt?.()||G.houseGarages?.prompt):null;   // (v1.5.4: or an aircraft, or the airfield's sales desk: flight.js)   // (v1.4.9: or a boat, boat.js)   // (v1.1.4) a skateboard or a surfboard (boards.js)
    const deal=!inCar&&!brd&&!door&&!!G.dealers?.claims?.(near);   // (v1.3.4) a car for sale in front of you (dealers.js)
    const useText=brd?brd.text:deal?'View car':cabRide?'Stop here':cabHere?(job.kind==='kerb'?'Get in (Kerb)':'Get in (taxi)'):hail?'Hail taxi':jack?jackText:giveUp?'Give up':G.transit.ride?(G.transit.currentStop()?'Alight':'Request stop'):door&&!near?door.text:fishAt?fishAt.text:boardable?'Board':waiting||(inCar?(burningCar?'Get out!':'Exit'):near&&(near.burning||near.burnt)?(near.burning?'On fire!':'Burnt out'):near?.owner?'Get in ('+near.owner+"'s)":near?'Get in':me.inside?'Indoors':'Get in');
    const use=this.el('bUse');
    if(use.lastChild.textContent!==useText){use.lastChild.textContent=useText;use.firstChild.innerHTML=inCar||G.transit.ride&&G.transit.currentStop()?ICON.exit:boardable||G.transit.ride?ICON.bus:ICON.door;}
    use.disabled=!!waiting&&!cabHere&&!hail&&!cabRide&&!jack&&!brd;
    const ready=brd||deal||giveUp||inCar||near||G.transit.ride||boardable||door||cabHere||hail||cabRide||jack||fishAt;
    use.classList.toggle('dim',!ready); use.classList.toggle('ready',!!(near||boardable||door||deal)&&!inCar);
    if (use._burn !== burningCar) { use._burn = burningCar; use.classList.toggle('burn', burningCar); }
    // on foot: stick and actions; driving: wheel (or arrows) and pedals; riding a bus or train: just the stop button
    const ride=!!G.transit.ride||cabRide, drive=(inCar&&!ride)||!!G.boat?.driving, steer=this.menu?.settings?.steering||'Steering wheel';
    I.driving=drive; I.steering=steer;
    // handling: Easy (traction and stability control, ABS, steering assist; the default) or Realistic (carPhysics.js)
    I.assists=/^Realistic/.test(this.menu?.settings?.handling||'')?0:1;
    // (v0.99: each written only when it changes: a write of the same value still costs the page a style pass)
    if (this._layoutKey !== (drive ? 1 : 0) + (ride ? 2 : 0) + steer) {
      this._layoutKey = (drive ? 1 : 0) + (ride ? 2 : 0) + steer;
      foot.classList.toggle('driving',drive||ride);
      driveEl.hidden=!drive;
      arrows.hidden=!(drive&&steer==='Buttons');
      I.wheelEl.hidden=!(drive&&steer==='Steering wheel');
      I.rest.hidden=drive||ride;
      for(const id of ['bJump','bHit','bPickup','bRun','bWeapon','bCrouch'])this.el(id).hidden=drive||ride;
    }
    { const st = this.G.combat?.status(), h = drive || ride || !!me.swimming || !(st && !st.melee), a = this.el('bAim'); if (a.hidden !== h) a.hidden = h; }
    // (v1.6.2) swimming: Jump swims up, Crouch dives, Run swims hard; no fists or guns in the water
    { const sw = !!me.swimming && !drive && !ride;
      if (sw !== this._swimUI) { this._swimUI = sw;
        const lab = (id, t) => { const b = this.el(id)?.querySelector('b'); if (b) b.textContent = t; };
        lab('bJump', sw ? 'Up' : 'Jump'); lab('bCrouch', sw ? 'Dive' : 'Crouch'); lab('bRun', sw ? 'Fast' : 'Run');
        for (const id of ['bHit', 'bPickup', 'bWeapon']) this.el(id)?.classList.toggle('swimHide', sw); } }
    if(drive||ride)this.el('ammo').hidden=true; else this.updateAmmo();
    { const nS=(!ride&&!G.drone?.active)?(G.combat?.stickies?.()||0):0, dB=this.el('bDetonate');   // (v1.6.0) sticky bombs out: the Detonate button
      if(dB._n!==nS){dB._n=nS;dB.hidden=!nS;dB.querySelector('i').textContent=nS;} }
    if(drive!==this._wasDriving){this._wasDriving=drive;if(drive&&steer==='Tilt')I.calibrateTilt();}
    if(drive){
      const v=G.traffic.byId.get(me.vehicle),c=I.driveControls(0);
      const beam=this.el('bBeam'), lm=v?.lightMode|0; if(beam._lm!==lm){ beam._lm=lm; beam.textContent=['Lights','On','Full'][lm]; beam.setAttribute('aria-pressed',String(lm>0)); beam.classList.toggle('activeBeam',lm>0); }
      // (v1.3.5) on a dirt bike: the lean and trick buttons; the handbrake moves down by the brake, where the horn was
      { const mx=v?.model==='dirtbike'; if(driveEl._mx!==mx){ driveEl._mx=mx; driveEl.classList.toggle('mx',mx); for(const id of ['bLeanF','bLeanB','bTrick'])this.el(id).hidden=!mx; this.el('bHorn').hidden=mx; if(mx)this.mxTip(); } }
      const nb=this.el('bNeon'), hasN=!!(v?.custom?.neon>0); if(nb.hidden!==!hasN) nb.hidden=!hasN; if(hasN){ const on=!v.neonOff; if(nb._on!==on){ nb._on=on; nb.setAttribute('aria-pressed',String(on)); nb.classList.toggle('activeBeam',on);} }
      // (v1.4.9: at a boat's helm, in knots)
      const bt=G.boat?.cur,mph=Math.round(bt?Math.hypot(bt.vx,bt.vz)*1.944:Math.abs(v?.sp||0)*2.237),sp=this.el('speedo');
      { const u=bt?'KNOTS':'MPH', sm=sp._sm ||= sp.querySelector('small'); if(sm.textContent!==u)sm.textContent=u; }sp.hidden=!!(v?.seat&&(G.cockpit?.cur?.grp.visible||G.cockpit?.f1?.grp?.visible));   // (in the cockpit the dials show it; in an F1 car, its wheel)
      if(sp.firstChild.textContent!==String(mph))sp.firstChild.textContent=mph;
      { const gi = sp._gi ||= sp.querySelector('i'), g = v?.ph?.gear<0?'R':v?.ph?(Math.abs(v.sp)<0.3&&!c.gas?'N':String(v.ph.gear)):''; if (gi.textContent !== g) gi.textContent = g; }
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
        { const m = Math.round(sp.meter * 100); if (this._spM !== m) { this._spM = m; this.specialBtn.style.setProperty('--sp', m + '%'); } }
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
    // (v0.99: the minimap at about 30 frames a second, not every frame: it was the HUD's biggest cost)
    if (!this.el('map').hidden) this.drawMap();
    else { const t = performance.now(); if (!(t - (this._miniAt || 0) < 30)) { this._miniAt = t; this.drawMini(); } }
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
    const ice = G.world.iceOn;
    const ground = ice ? ' · black ice' : sc > 0.08 ? ` · ${sc > 0.5 ? 'snow lying' : 'a dusting of snow'}` : G.world.s.wet > 0.05 ? ` · roads ${G.world.s.wet > 0.6 ? 'wet' : 'damp'}` : '';
    // (v1.7.14) the temperature, and a word when the roads turn treacherous under you: ice, standing water, the gusts
    const temp = G.world.temp != null ? ` · ${Math.round(G.world.temp)}°C` : '';
    this.el('clock').textContent = `${me.short} · ${hh}:${mm} · ${label}${temp}${ground}`;
    const car = G.brothers.vehicleOf(me), ph = car?.ph, now = G.time;
    if (ph && !G.racing?.race) {
      if (ph.ice && (car.sp || 0) > 6 && now - (this._iceT ?? -999) > 90) { this._iceT = now; this.toast('Black ice: go gently on the brakes and the wheel', 3); }
      if (ph.aqua > 0.12 && now - (this._aquaT ?? -999) > 45) { this._aquaT = now; this.toast('Aquaplaning! Ease off', 2); }
      if (Math.abs(G.world.gust || 0) > 3 && (car.sp || 0) > 15 && now - (this._gustT ?? -999) > 120) { this._gustT = now; this.toast('Strong gusts: hold it straight', 2.4); }
    }
  }
  drawMini() {
    const G = this.G, me = G.brothers.me, cv = this.el('miniC');
    // (the disc's size from a ResizeObserver, not read off the page every frame: a read after the race HUD's writes
    // forced the browser to lay the page out again there and then, every frame)
    if (this._miniS == null) { this._miniS = cv.clientWidth || 150; if (typeof ResizeObserver === 'function') new ResizeObserver(() => { this._miniS = cv.clientWidth || 150; }).observe(cv); }
    const S = this._miniS, dpr = Math.min(3, devicePixelRatio || 1), dev = Math.round(S * dpr);
    if (cv.width !== dev) { cv.width = cv.height = dev; }
    if (G.shipment?.active) { G.shipment.drawMini(this.mini, S, dpr); return; }   // (v1.5.3: the Shipment mini-game's own map)
    // (the zoom was tuned for a 220 px disc: keep the same reach at any size)
    // (v1.2.9) a quarter closer in than it was, on foot and driving (it still pulls out as you speed up)
    const scale = G.royale?.miniScale?.(S, me) || (me.vehicle ? Math.max(.44, 1.15 - (G.brothers.speedNow || 0) * .0225) : 2.0) * S / 220; // px per metre (v1.7.23: pulled out in a Drop Zone match, royale.js)
    const rot = this.menu.settings.orientation === 'North up' ? 0 : me.vehicle ? -me.heading-Math.PI/2 : -(G.brothers.cam.yaw + Math.PI / 2) - Math.PI; // map rotates with camera
    const c = this.mini, R = S / 2; this._miniRot = rot;
    this.atlas.minimap(c, S, dpr, me, scale, rot, c => {
      if (!G.racing?.race || G.racing.race.V.type === 'p2p') this.nav.draw(c, x => x, z => z, 1 / scale, -rot);   // (in a race the race's own route and checkpoints)
      this.atlasUI.mini(c, me, scale, (S / 2) / scale, rot);   // (v0.97) the atlas's places, never piled up (atlasUI.js)
      G.episodes?.drawMini?.(c, me, scale, (S / 2) / scale, rot);
      G.royale?.drawMini?.(c, me, scale, (S / 2) / scale);   // (v1.7.22: Drop Zone's ring, royale.js)   // (v1.7.6: Ollie's location, the kidnappers)
      // (v1.3.4: cash trucks aren't tracked on the maps any more)
      // racing (racing.js): the line ahead and its next checkpoint while racing, the starts otherwise
      const RC = G.racing;
      if (RC?.race) drawRace(c, RC.race, { px: 1 / scale, rot: -rot });   // (raceMap.js: the route, numbered checkpoints, the others)
      const W = G.wanted;
      if (W?.level && W.phase === 'search') {
        const f = Math.floor(performance.now() / 320) % 2; c.beginPath(); c.arc(W.last.x, W.last.z, W.searchR(), 0, 7);
        c.fillStyle = f ? 'rgba(255,45,45,0.14)' : 'rgba(45,95,255,0.14)'; c.fill(); c.lineWidth = 2 / scale; c.strokeStyle = f ? '#ff5050' : '#5080ff'; c.stroke();
      }
      const reach = R / scale, chasers = W?.level ? W.units : null;
      for (const v of G.traffic.list) {
        if (Math.abs(v.x - me.x) > reach || Math.abs(v.z - me.z) > reach) continue;
        // (v1.3.4) the police only when they're after you and close (300 m): no patrols tracked round the county
        const chasing = v.kind === 'police' && chasers?.includes(v);   // (v1.5.4: every car after you, however far)
        const kind = v.hidden ? null : v.kind === 'police' ? (chasing ? 'police' : null) : v.owner || v.free || v.kerb || (v === G.taxis?.job?.v) ? 'car' : null;   // (v1.3.1: the buses run but aren't shown)
        if (kind) siteIcon(c, v.x, v.z, kind, (v.kerb ? 9 : 7) / scale, -rot, v.siren && (Math.floor(performance.now()/350)%2) ? '#b44751' : v === G.taxis?.job?.v ? '#1fa36a' : undefined);
      }
      // (v1.5.4) the officers on foot after you (blinking red and blue; solid red with a gun on you), and the helicopter
      // with the pool of its searchlight
      if (W?.level) {
        const bl = Math.floor(performance.now() / 300) % 2;
        for (const o of W.foot) {
          if (o.dead || o.gone || Math.abs(o.x - me.x) > reach || Math.abs(o.z - me.z) > reach) continue;
          const aim = o.pose === 'aim';
          c.beginPath(); c.arc(o.x, o.z, (aim ? 4.6 : 3.6) / scale, 0, 7); c.fillStyle = aim ? '#ff2a1e' : bl ? '#ff4d4d' : '#4d7dff'; c.fill();
          c.lineWidth = 1.4 / scale; c.strokeStyle = '#0b1016'; c.stroke();
        }
        const H = G.heli;
        if (H?.up && H.mode === 'police') {
          const sees = H.sees?.(me.x, me.y + 1.5, me.z);
          c.beginPath(); c.arc(H.p.x, H.p.z, 22, 0, 7); c.fillStyle = sees ? 'rgba(255,240,170,.22)' : 'rgba(255,240,170,.1)'; c.fill();
          c.save(); c.translate(H.p.x, H.p.z); c.rotate(performance.now() / 90); c.strokeStyle = '#e8eef4'; c.lineWidth = 2.2 / scale;
          const r = 8 / scale; c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.stroke(); c.restore();
          c.beginPath(); c.arc(H.p.x, H.p.z, 3.4 / scale, 0, 7); c.fillStyle = bl ? '#ff4d4d' : '#4d7dff'; c.fill();
        }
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
    // (v0.97) the waypoint off the disc: pinned to the rim, which way it is
    const pin = this.nav.pin;
    if (pin && !G.racing?.race) {
      const dx = pin.x - me.x, dz = pin.z - me.z, d = Math.hypot(dx, dz);
      if (d * scale > R - 12) {
        const rx = dx * Math.cos(rot) - dz * Math.sin(rot), rz = dx * Math.sin(rot) + dz * Math.cos(rot), a = Math.atan2(rz, rx), px = R + Math.cos(a) * (R - 13), pz = R + Math.sin(a) * (R - 13);
        c.save(); c.translate(px, pz);
        c.beginPath(); c.moveTo(0, 2); c.bezierCurveTo(-1.5, -1, -7, -4.5, -7, -9); c.arc(0, -9, 7, Math.PI, 0); c.bezierCurveTo(7, -4.5, 1.5, -1, 0, 2);
        c.fillStyle = '#30414f'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = '#ffde88'; c.stroke();
        c.fillStyle = '#ffde88'; c.beginPath(); c.arc(0, -9, 2.6, 0, 7); c.fill();
        c.restore();
      }
    }
    const nx = R + Math.cos(rot - Math.PI / 2) * (R - 10), nz = R + Math.sin(rot - Math.PI / 2) * (R - 10);
    dot(c, nx, nz, 7.5, '#14211d', '#e8f3ec', 1.2);
    c.fillStyle = '#ff6b5a'; c.font = '800 9px GCSans,system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', nx, nz + 0.5);
    // (v1.5.4) the police after you beyond the disc: arrows on the rim, which way they are (the cars, the helicopter)
    const W = G.wanted;
    if (W?.level) {
      const bl = Math.floor(performance.now() / 300) % 2, rim = [];
      for (const v of W.units) if (!v.hidden && !v.dead) rim.push([v.x, v.z, 0]);
      for (const o of W.foot) if (!o.dead && !o.gone) rim.push([o.x, o.z, 2]);
      if (G.heli?.up && G.heli.mode === 'police') rim.push([G.heli.p.x, G.heli.p.z, 1]);
      for (const [x, z, k] of rim) {
        const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz);
        if (d * scale < R - 8 || d > 1500) continue;
        const rx = dx * Math.cos(rot) - dz * Math.sin(rot), rz = dx * Math.sin(rot) + dz * Math.cos(rot), a = Math.atan2(rz, rx);
        c.save(); c.translate(R + Math.cos(a) * (R - 7), R + Math.sin(a) * (R - 7)); c.rotate(a);
        const s = k === 2 ? 4.5 : 6.5;
        c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * 0.8, -s * 0.8); c.lineTo(-s * 0.8, s * 0.8); c.closePath();
        c.fillStyle = k === 1 ? '#f2f5f8' : bl ? '#ff4d4d' : '#4d7dff'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = '#0b1016'; c.stroke();
        c.restore();
      }
    }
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
  zoomMap(factor) { this.atlasUI.zoomAt(factor); }
  toggleMap(on) {
    const m = this.el('map'); on = on ?? m.hidden; m.hidden = !on;
    if (!on && this.G.racing?.editor) this.G.racing.editCancel();
    if (on) {
      const me = this.G.brothers.me;
      this.mapView = { x: me.x, z: me.z, s: 0.14 };
      this.atlasUI.open();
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
    const G = this.G, cv = this.el('mapC'), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, UI = this.atlasUI;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); force = true; }
    const now = performance.now(), dt = Math.min(0.1, (now - (this._mapFT || now)) / 1000); this._mapFT = now;
    UI.frame(dt);   // (gliding, flinging, held keys)
    // redrawn when the view or what's on it changes, and four times a second for the moving markers
    const V = this.mapView, nav = this.nav;
    const sig = `${V.x.toFixed(1)},${V.z.toFixed(1)},${V.s.toFixed(4)},${this.atlas.data.version},${nav.pin ? nav.pin.x.toFixed(1) + ',' + nav.pin.z.toFixed(1) + ',' + (nav.route ? 1 : 0) + ',' + (nav.progress | 0) : ''},${UI.sig()}`;
    if (!force && !this.atlas.pending && sig === this._mapSig && now - (this._mapT || 0) < 250) return;
    this._mapSig = sig; this._mapT = now;
    const c = cv.getContext('2d');
    // names keep clear of the controls, of your marker, and of the icons and their names
    const avoid = UI.avoid();
    for (const q of this.el('map').querySelectorAll('.maptools,.atlasPlaces,.atlasFooter,.mapLegend,.mapCard')) { if (q.hidden) continue; const r = q.getBoundingClientRect(); if (r.width) avoid.push([r.x + r.width / 2, r.y + r.height / 2, r.width + 8, r.height + 8]); }
    for (const b of G.brothers.b) avoid.push([(b.x - V.x) * V.s + W / 2, (b.z - V.z) * V.s + H / 2 - 8, 64, 58]);
    const leg = UI.legendOpen && !this.el('mLegend').hidden ? this.el('mLegend').getBoundingClientRect() : null;
    this.atlas.atlas(c, V, W, H, {
      dpr, avoid, ovTile: (i, j) => this.ovTile(i, j), left: leg && leg.bottom > H - 90 ? leg.right : 0,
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
            c.font = '800 11px GCSans,system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(first ? 'S' : last ? 'F' : String(i), x, z + 0.5);
          });
        }
        G.royale?.drawMap?.(c, X, Z, s);   // (v1.7.23) Drop Zone's ring, the next one and the way to it (royale.js)
        UI.draw(c, X, Z, s, W, H, now);   // every place, mission and vehicle (atlasUI.js, mapBlips.js)
        // you, as a needle
        G.brothers.b.forEach(b => {
          const x = X(b.x), z = Z(b.z);
          c.save(); c.translate(x, z);
          c.fillStyle = 'rgba(47,113,212,0.18)'; c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fill();
          c.rotate(b.heading); c.beginPath(); c.moveTo(13, 0); c.lineTo(-9, -9); c.lineTo(-4.5, 0); c.lineTo(-9, 9); c.closePath();
          c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#ffffff'; c.stroke(); c.fillStyle = b === G.brothers.me ? '#2f71d4' : '#6b8fb8'; c.fill();
          c.restore();
          c.font = '800 12px GCSans,system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
          c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3.5; c.strokeText(b.short, x, z - 22); c.fillStyle = '#16211c'; c.fillText(b.short, x, z - 22);
        });
      },
      top: (c, X, Z, s) => UI.drawTop(c, X, Z, s, W, H),   // the way to the waypoint and to you when off the map; the controller's cursor
    });
    const info = nav.pin ? nav.pin.name + ' · ' + (nav.route ? distanceLabel(nav.route.length - nav.progress) + ' remaining' : nav.instruction()) : UI.hint();
    if (this.el('mInfo').textContent !== info) this.el('mInfo').textContent = info;
    this.el('mClear').hidden = this.el('mFit').hidden = !nav.pin;
  }
  // ------------------------------------------------------------------ developer menu (devMenu.js)
  get devMenu() { return this._dev ||= new DevMenu(this, TESTSPOTS); }
  toggleDev(on) { this.devMenu.toggle(on); }
  refreshDev() { this._dev?.refresh(); }
}
function dot(c, x, z, r, col, edge, lw) { c.fillStyle = col; c.beginPath(); c.arc(x, z, r, 0, 7); c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = lw || 1.5; c.stroke(); } }
function esc(s) { return String(s).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[m]); }
