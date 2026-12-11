// The developer menu (the Dev button; P or ` on a keyboard; Options + L1/R1 on a pad). Tabs along the top, a search box
// that finds any button in any tab, and the last things you used at the top of Quick.
//   Quick      live readout, recently used, the everyday fixes (heal, repair, fuel, cash, wanted, unstuck)
//   Vehicles   every vehicle in the game (vehicles.js MODELS, so a new one turns up here on its own), grouped, by name:
//              tap one to be put straight in it, or have it parked beside you, in the paint you pick
//   Items      everything TechZone sells (techCatalogue.js): the drone and its kit, the fishing rods, tackle and bait,
//              given free; then use them (fly the drone, go to a lake, open the phone's apps); cash
//   Weapons    any weapon in Cal's hands, or none
//   Races      any race straight away, your own races, set one out on the map
//   Travel     home, the towns, the test spots, the lakes, TechZone, and markers on the map
//   World      time, clock speed, weather, wet or dry roads
//   Emergency  staged incidents, the police
//   Character  Cal's animations
//   Graphics   presets, the renderer, performance and the simulation
// Every button keeps a stable data-act id (the acceptance run taps by id: tools/test/acceptance.js), and
// reveal(act) brings a button's tab up so a test (or anything else) can reach one that isn't on screen.
import { MODELS, PACK } from './vehicles.js';
import { CATALOGUE, CATEGORIES } from './techCatalogue.js';
import { WEAPONS } from './weaponsData.js';
import { presets } from './graphics.js';
import { ROLES } from './riggedPeople.js';
import { STATES } from './weather.js';
import { isElectric } from './propulsion.js';
import { COASTAL_SITES, COASTAL_YARDS, COASTAL_BEACHES } from './island.js';
import { CASINO } from './casino.js';
import { ESTATE } from './sonning.js';
import { MOORINGS, LEONIDA_AT, YACHT_AT, RIVER_MOORINGS } from './boat.js';
import { WOOD } from './ufo.js';
import { GNOMES, CROP, HILL, RIVER } from './secretSites.js';

// every vehicle's name, and the group it's listed in (any model not named here still appears, under Other)
export const VEHICLE_NAMES = {
  audir8: 'Owdi R9', vwt1: 'VeeDub T1 camper', kart: 'Rental kart', bentley: 'Bentlay Mulsonne',
  f1: 'F1 car', f1b: 'F1 car (white)', hyperw16: 'W16 hypercar', lux_saloon: 'Luxury saloon', lux_tourer: 'Luxury grand tourer', orange_super: 'Orange supercar',
  porsche911: 'Porshay 191', audittrs: 'Owdi TT-X', maseratigt: 'Masarotti GranTourer', f40: 'Ferraro F44', lambo: 'Lambordini Kontash', renegade: 'Jeap Rebel', jaguargt2: 'Jagwire XKS GT2', gclass: 'Merzedes-GMA G6',
  bmwm3: 'BMV M30', sports: 'Sports car', sport2: 'Sports coupé', hothatch: 'Hot hatch', coupe: 'Coupé',
  bmwx3: 'BMV X30', volvos60: 'Volva S6', mercedeseqc: 'Merzedes EQ-E', rangerover: 'Range Roamer', evsaloon: 'Electric fastback', evsuv: 'Electric crossover',
  hatch: 'Hatchback', hatch2: 'Small hatchback', compact: 'City car', saloon: 'Saloon', sedan: 'Four-door saloon', estate: 'Estate', wagon: 'Sports estate',
  coupe2: 'Two-door coupé', suv: 'SUV', suv2: 'Family SUV', offroad: 'Off-roader', pickup: 'Pickup', minivan: 'People carrier',
  van: 'Van', police: 'Police car', ambulance: 'Ambulance', fire: 'Fire engine', bus: 'Double-decker bus', busS: 'Single-decker bus',
  motorcycle: 'Motorcycle', dirtbike: 'Dirt bike', moped: 'Moped', bicycle: 'Push bike', bmx: 'BMX', ebike: 'Electric bike', escooter: 'E-scooter',
};
export const VEHICLE_GROUPS = [
  ['Racing & sports cars', ['f1', 'f1b', 'orange_super', 'hyperw16', 'f40', 'lambo', 'audir8', 'porsche911', 'audittrs', 'jaguargt2', 'bmwm3', 'sport2', 'coupe2']],
  ['Premium & SUVs', ['rangerover', 'gclass', 'bentley', 'lux_saloon', 'lux_tourer', 'bmwx3', 'volvos60', 'mercedeseqc', 'renegade']],
  ['Everyday cars', ['hatch2', 'compact', 'sedan', 'wagon', 'suv2', 'offroad', 'pickup', 'minivan']],
  ['Vans, trucks & emergency', ['vwt1', 'cashtruck', 'fire', 'backhoe']],
  ['Bikes', ['dirtbike', 'bmx']],
];
// every model in a group (the ones no group names go under Other)
// (v1.3.1) only the vehicles with a real model (the supplied and bought car sets, the hand-made and Meshy models, the
// supplied backhoe and BMX); none of the ones built in code
const MODELLED = new Set(['dirtbike', 'bmx', 'backhoe']);
export const modelled = m => { const d = MODELS[m]; return !!d && !d.retired && (!!(d.pack || d.glb || d.prop) && m !== 'kart' || MODELLED.has(m)); };
export function vehicleGroups() {
  const named = new Set(VEHICLE_GROUPS.flatMap(g => g[1]));
  const groups = VEHICLE_GROUPS.map(([t, list]) => [t, list.filter(modelled)]).filter(g => g[1].length);
  const rest = Object.keys(MODELS).filter(m => !named.has(m) && modelled(m));
  if (rest.length) groups.push(['Other', rest]);
  return groups;
}
export const vehicleName = m => VEHICLE_NAMES[m] || m.replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
const SOURCE = { sportcars: 'sports car', supercars: 'supercar', realcars: 'real car', trucks: 'supplied' };
const PAINTS = [['red', 0xc8161d], ['yellow', 0xf2b705], ['blue', 0x1b5fd6], ['green', 0x0f8a4a], ['white', 0xf2f2f2], ['black', 0x15161a], ['orange', 0xff6a00], ['purple', 0x7a2bbf], ['teal', 0x00a6c7], ['silver', 0xc9c9c9]];
const STOCK = { orange_super: 0xd84d09, rangerover: 0x23382c, ambulance: 0xe9ee77, police: 0xe8e8e4, fire: 0xc8161d, bus: 0xc8161d, busS: 0x1b5fd6 };
const TABS = [['quick', '★ Quick'], ['vehicles', 'Vehicles'], ['airfield', 'Airfield'], ['items', 'Items'], ['weapons', 'Weapons'], ['races', 'Races'], ['travel', 'Travel'], ['world', 'World'],
  ['emergency', 'Emergency'], ['character', 'Character'], ['graphics', 'Graphics']];
const KEY = 'gc.dev';
export const slug = s => String(s).toLowerCase().replace(/[✓×★🔒]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const money = n => '£' + Math.round(n).toLocaleString('en-GB');
const lastBench = () => { try { return JSON.parse(localStorage.getItem('greenCounty.lastBench') || 'null'); } catch { return null; } };
const gpuFail = () => { try { return localStorage.getItem('greenCounty.gpuFail') || ''; } catch { return ''; } };

export class DevMenu {
  constructor(hud, spots = []) {
    this.hud = hud; this.G = hud.G; this.el = hud.el('dev'); this.spots = spots;
    let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* private window */ }
    this.tab = TABS.some(t => t[0] === s.tab) ? s.tab : 'quick';
    this.mode = s.mode === 'park' ? 'park' : 'drive';
    this.paint = s.paint || 'random';
    this.recent = Array.isArray(s.recent) ? s.recent.slice(0, 8) : [];
    this.q = '';
  }
  keep() { try { localStorage.setItem(KEY, JSON.stringify({ tab: this.tab, mode: this.mode, paint: this.paint, recent: this.recent })); } catch { /* storage blocked */ } }
  get open() { return !this.el.hidden; }
  toggle(on = !this.open) {
    const d = this.el;
    d.hidden = !on;
    if (!on) { this.hud.el('bDev').focus({ preventScroll: true }); return; }
    if (!d.childElementCount) this.build(); else { this.drawRaces?.(); }
    this.refresh(); this.show(this.tab);
    d.querySelector('.devTabs button.on')?.focus({ preventScroll: true });
  }
  // ------------------------------------------------------------------ navigation
  show(tab) {
    this.tab = tab; this.keep();
    for (const b of this.el.querySelectorAll('.devTabs button')) { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    this.filter();
    this.body.scrollTop = 0;
  }
  step(k) { const i = TABS.findIndex(t => t[0] === this.tab); this.show(TABS[(i + k + TABS.length) % TABS.length][0]); this.el.querySelector('.devTabs button.on')?.focus({ preventScroll: true }); }
  // the search: every word typed must be in a button's label (or its keywords); matches from every tab, under their
  // section headings
  filter() {
    const q = this.q.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean), searching = words.length > 0;
    this.el.classList.toggle('searching', searching);
    let any = false;
    for (const sec of this.body.children) {
      if (sec.classList.contains('devNone')) continue;
      if (!searching) { sec.hidden = sec.dataset.tab !== this.tab || (sec.classList.contains('recentSec') && !this.recentRow?.childElementCount); for (const e of sec.querySelectorAll('[data-find], .row, .cards, p')) e.hidden = false; continue; }
      let n = 0;
      for (const b of sec.querySelectorAll('button[data-find]')) { const hit = !b.closest('.recent') && words.every(w => b.dataset.find.includes(w)); b.hidden = !hit; if (hit) n++; }
      for (const r of sec.querySelectorAll('.row, .cards')) r.hidden = ![...r.querySelectorAll('button[data-find]')].some(b => !b.hidden);
      for (const p of sec.querySelectorAll(':scope > p')) p.hidden = true;
      sec.hidden = n === 0; any ||= n > 0;
    }
    this.none.hidden = !searching || any;
  }
  // a button by its data-act id (or its label), its tab brought up and the button scrolled to
  reveal(act) {
    const all = [...this.el.querySelectorAll('.devScroll button[data-act]')].filter(b => !b.closest('.recent'));
    const b = all.find(b => b.dataset.act === act) || all.find(b => b.textContent.trim() === act) || all.find(b => b.textContent.trim().startsWith(act));
    if (!b) return false;
    if (this.q) { this.q = ''; this.find.value = ''; }
    this.show(b.closest('section').dataset.tab);
    b.scrollIntoView({ block: 'nearest' });
    return true;
  }
  used(act) {
    if (!act || /^(tab|paint|mode)-/.test(act)) return;
    this.recent = [act, ...this.recent.filter(a => a !== act)].slice(0, 8); this.keep(); this.drawRecent();
  }
  drawRecent() {
    const box = this.recentRow; if (!box) return;
    box.replaceChildren();
    const all = [...this.body.querySelectorAll('button[data-act]')].filter(b => !b.closest('.recent'));
    for (const act of this.recent) {
      const src = all.find(b => b.dataset.act === act); if (!src) continue;
      const b = document.createElement('button'); b.textContent = (src.querySelector('b')?.textContent || src.textContent || src.getAttribute('aria-label') || '').replace(/ ?[✓🔒]$/u, ''); b.dataset.act = 'recent-' + act;
      b.onclick = () => src.click(); box.append(b);
    }
    this.filter();
  }
  // ------------------------------------------------------------------ building the panel
  build() {
    const G = this.G, H = this.hud, w = G.world, d = this.el;
    d.innerHTML = `<header><h3 id="devTitle">Developer</h3><span class="devWho"></span><button id="devX" aria-label="Close developer menu">Close</button></header>
      <input class="devFind" type="search" placeholder="Search: a car, an item, a place, a setting…" aria-label="Search the developer menu" autocomplete="off" spellcheck="false">
      <nav class="devTabs" role="tablist">${TABS.map(([id, t]) => `<button role="tab" data-tab="${id}" data-act="tab-${id}">${t}</button>`).join('')}</nav>
      <div class="devScroll"><p class="devNone" hidden>Nothing matches that. Try a shorter word.</p></div><output aria-live="polite">Ready</output>`;
    const body = this.body = d.querySelector('.devScroll'), status = d.querySelector('output');
    this.none = body.querySelector('.devNone'); this.find = d.querySelector('.devFind'); this.who = d.querySelector('.devWho');
    H.el('devX').onclick = () => this.toggle(false);
    for (const b of d.querySelectorAll('.devTabs button')) b.onclick = () => { if (this.q) { this.q = ''; this.find.value = ''; } this.show(b.dataset.tab); };
    this.find.oninput = () => { this.q = this.find.value; this.filter(); body.scrollTop = 0; };
    d.onkeydown = e => {
      const typing = e.target === this.find;
      if (e.code === 'Escape') { e.preventDefault(); if (typing && this.find.value) { this.find.value = ''; this.q = ''; this.filter(); } else this.toggle(false); }
      else if (!typing && ['KeyP', 'Backquote'].includes(e.code)) { e.preventDefault(); if (!e.repeat) this.toggle(false); }
      else if (!typing && (e.key === '/' || (e.key === 'f' && (e.ctrlKey || e.metaKey)))) { e.preventDefault(); this.find.focus(); }
      else if (!typing && (e.key === '[' || e.key === ']')) { e.preventDefault(); this.step(e.key === '[' ? -1 : 1); }
      else if (e.key === 'Tab') {
        const items = [...d.querySelectorAll('button,select,input')].filter(x => x.offsetWidth), first = items[0], last = items.at(-1);
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      e.stopPropagation();
    };
    const dynamic = this.dynamic = [];
    let group, tab;
    const section = (title, t = tab) => {
      tab = t; group = document.createElement('section'); group.dataset.tab = t;
      const h = document.createElement('h4'); h.tabIndex = -1; h.innerHTML = `${title}<small> · ${TABS.find(x => x[0] === t)[1].replace('★ ', '')}</small>`;
      group.append(h); body.append(group); return group;
    };
    // a button: its label (or a function for one that changes), what it does, its id, and words to find it by
    const btn = (label, fn, act, find = '') => {
      const b = document.createElement('button');
      if (typeof label === 'function') { const up = () => { b.textContent = label(); }; dynamic.push(up); up(); } else b.textContent = label;
      b.dataset.act = act || slug(b.textContent);
      b.dataset.find = (b.textContent + ' ' + find + ' ' + group.firstChild.firstChild.textContent).toLowerCase();
      b.onclick = () => { status.textContent = b.querySelector('b')?.textContent || b.textContent || b.getAttribute('aria-label'); this.used(b.dataset.act); fn(); this.refresh(); };
      return b;
    };
    const row = (title, items, cls = 'row') => {
      const r = document.createElement('div'); r.className = cls;
      if (title) { const l = document.createElement('b'); l.textContent = title; r.append(l); }
      r.append(...items); group.append(r); return r;
    };
    const note = t => { const p = document.createElement('p'); p.className = 'devNote'; p.textContent = t; group.append(p); return p; };
    const toast = (t, s) => H.toast(t, s);
    const me = () => G.brothers.me, car = () => G.brothers.vehicleOf(me());

    // ================================================================ Quick
    section('Live', 'quick');
    const readout = document.createElement('p'); group.append(readout);
    dynamic.push(() => {
      const b = me(), v = car(), animals = G.wildlife?.sim?.list || [];
      readout.textContent = [
        G.backend + ' · ' + G.quality + ' quality · ' + (G.perf.samples.at(-1)?.fps?.toFixed(1) ?? '…') + ' FPS',
        b.short + ' · ' + (v ? vehicleName(v.model) : 'on foot') + ' · X ' + Math.round(b.x) + ' / Z ' + Math.round(b.z) + ' · ' + money(b.cash ?? 0),
        G.traffic.list.length + ' vehicles · ' + G.peds.list.length + ' pedestrians · ' + animals.length + ' animals',
        'Weather ' + w.stateName() + ' · seed ' + w.s.seed + ' · police ' + G.police.player.state,
        // (WebGPU trouble: this session's last GPU error, or why the game last fell back to WebGL2)
        ...(window.__gpuLog?.length ? ['GPU error: ' + window.__gpuLog.at(-1).m] : []),
        ...(G.backend !== 'WebGPU' && gpuFail() ? ['WebGPU fell back: ' + gpuFail()] : []),
      ].join('\n');
      this.who.textContent = `${b.short} · ${v ? vehicleName(v.model) : 'on foot'}`;
    });
    // (graphics quality and the renderer on the first tab too, where they're found: the same as Graphics)
    section('Graphics quality', 'quick');
    row('Preset · saves and restarts', presets.map(q => btn(() => q[0].toUpperCase() + q.slice(1) + (G.choice === q ? ' ✓' : ''), () => { if (G.choice !== q) G.setQuality(q); }, 'quick-quality-' + q, 'graphics quality preset low medium high')));
    row('Renderer', [btn(() => G.backend === 'WebGPU' ? 'WebGPU ✓ · use WebGL2' : 'WebGL2 ✓ · try WebGPU', () => G.backend === 'WebGPU' ? G.useWebGL() : G.retryWebGPU(), 'quick-backend', 'webgpu webgl renderer')]);
    // the last race benchmark (Graphics → Race benchmark + GPU timing): its figures here, to read off or screenshot
    section('Last race benchmark', 'quick');
    const benchOut = document.createElement('p'); group.append(benchOut);
    row('', [btn('Race benchmark + GPU timing', () => { const u = new URL(location.href); u.searchParams.set('gputime', '1'); u.searchParams.set('bench', 'race'); location.href = u.toString(); }, 'quick-race-benchmark', 'benchmark race gpu')]);
    dynamic.push(() => {
      const L = G.raceBench?.last || lastBench();
      const t = !L ? 'Not run yet: tap below (about 1½ minutes; the game reloads first, then drives three passes on its own)' : [
        `v${L.version} · ${L.backend || G.backend} · ${L.quality || G.quality} · ${L.screen ? L.screen.join('×') : ''}`,
        ...L.passes.map(q => `${q.name}: ${q.frameMs.avg} ms avg (${q.fps.avg} fps) · 1% low ${q.fps.low1} fps · worst ${q.frameMs.worst} ms · cpu ${q.cpuMs.avg} ms${q.gpuMs ? ' · gpu ' + q.gpuMs.avg + ' ms' : ''} · ${q.drawCalls.avg} draws`),
        ...((L.passes.at(-1)?.gpuPassesMs || []).slice(0, 6).map(([k, v]) => `  gpu ${k}: ${v} ms`)),
      ].join('\n');
      if (benchOut.textContent !== t) benchOut.textContent = t;
    });
    section('Recently used', 'quick'); group.classList.add('recentSec');
    this.recentRow = row('', [], 'row recent');
    section('Fixes', 'quick');
    const fuel = amount => {
      const v = car(); if (!v) return toast('Get in a vehicle first');
      if (!G.fuel.hasTank(v)) return toast('This vehicle uses no stored energy');
      v.fuel = amount; G.save.markVehicle(v); toast((isElectric(v.model) ? 'Charge' : 'Fuel') + ' set to ' + Math.round(amount * 100) + '%');
    };
    const repair = () => { const v = car() || G.brothers.nearestVehicle(8); if (!v) return toast('No vehicle nearby'); v.dmg = [0, 0, 0, 0]; v.eng = 0; v.smoking = false; v.flat = null; v.engineK = null; v.engineDead = false; G.save.markVehicle(v); toast(vehicleName(v.model) + ' repaired'); };
    const cash = n => { const b = me(); b.cash = (b.cash ?? 1500) + n; G.save?.now?.(); toast(`${b.short} has ${money(b.cash)}`); };
    row('', [btn('Heal', () => { me().hp = 100; toast('Health restored'); }, 'heal', 'health hp'),
      btn('Repair vehicle', repair, 'repair', 'fix damage car'), btn('Fill the tank', () => fuel(1), 'fill-this-car', 'fuel petrol charge battery'),
      btn('Clear wanted', () => G.wanted.clear('Dev: wanted level cleared'), 'clear-wanted', 'police stars'),
      btn('Add £5,000', () => cash(5000), 'cash-5000', 'money'),
      btn('Unstick me', () => G.teleport(me().x, me().z, (car() || me()).heading), 'unstick', 'stuck road flip upright reset'),
      btn('Go home', () => { const h = G.interiors.sites.find(s => s.brothersHome); if (h) G.teleport(h.dx, h.dz); }, 'go-home', 'woodley front door house')]);
    note('Tip: type in the search box to find anything. [ and ] (or L1 / R1 on a pad) change tab.');

    // ================================================================ Vehicles
    section('Tap a vehicle to', 'vehicles');
    const modeBtn = (m, label) => { const b = btn(() => label + (this.mode === m ? ' ✓' : ''), () => { this.mode = m; this.keep(); }, 'mode-' + m, 'spawn'); return b; };
    row('', [modeBtn('drive', 'Get in and drive'), modeBtn('park', 'Park it beside me')]);
    const sw = [['random', null], ['stock', null], ...PAINTS].map(([name, hex]) => {
      const b = btn(name === 'random' ? 'Any' : name === 'stock' ? 'Stock' : '', () => { this.paint = name; this.keep(); }, 'paint-' + name, 'paint colour colour ' + name);
      if (hex != null) { b.className = 'swatch'; b.style.background = '#' + hex.toString(16).padStart(6, '0'); b.setAttribute('aria-label', name + ' paint'); }
      dynamic.push(() => b.classList.toggle('on', this.paint === name));
      return b;
    });
    row('Paint', sw, 'row paints');
    for (const [title, list] of vehicleGroups()) {
      section(title, 'vehicles');
      const cards = list.map(m => {
        const def = MODELS[m], b = btn(vehicleName(m), () => this.spawn(m), 'spawn-' + m,
          `${m} ${def.set ? SOURCE[def.set] : ''} ${def.wheels === 2 ? 'bike two wheels' : 'car'} ${CAT_WORDS[title] || ''}`);
        const kg = def.mass >= 1000 ? (def.mass / 1000).toFixed(1) + ' t' : def.mass + ' kg';
        const sub = () => def.pack && !PACK.loaded.has(m) ? 'loading…' : [def.set ? SOURCE[def.set] : def.glb ? 'hand-made' : def.pack ? 'car pack' : null, kg].filter(Boolean).join(' · ');
        b.innerHTML = `<b>${vehicleName(m)}</b><small>${sub()}</small>`;
        dynamic.push(() => { b.querySelector('small').textContent = sub(); b.classList.toggle('on', car()?.model === m); });
        return b;
      });
      // (v1.5.4) the police motorbike: a road motorcycle in its own model (glbBikes.js)
      if (title === 'Bikes') {
        const b = btn('Police motorbike', () => this.spawn('motorcycle', { skin: 'police_bike' }), 'spawn-police-bike', 'motorcycle police bike two wheels');
        b.innerHTML = '<b>Police motorbike</b><small>Meshy · 295 kg</small>';
        cards.push(b);
      }
      row('', cards, 'cards');
    }
    section('This vehicle', 'vehicles');
    row('', [btn('Repair', repair, 'repair-vehicle', 'fix damage'), btn('Fill the tank', () => fuel(1), 'fill', 'fuel charge'), btn('Nearly empty', () => fuel(0.02), 'empty-this-car', 'fuel'),
      btn('Put back on the road', () => G.teleport(me().x, me().z, (car() || me()).heading), 'vehicle-unstick', 'stuck flip upright'),
      btn('Get out', () => { if (car()) G.brothers.toggleVehicle(); }, 'get-out', 'exit leave'),
      btn('Clear the ones I spawned', () => { let n = 0; for (const v of [...G.traffic.list]) if (/^dev-/.test(v.id) && !v.player) { G.traffic.remove(v); n++; } toast(n ? `${n} cleared away` : 'None to clear'); }, 'clear-spawned', 'remove delete')]);

    // ================================================================ Items
    section('Your bag', 'items');
    row('', [btn('Give me everything', () => this.giveAll(), 'give-all', 'all items fishing drone rods bait tackle'),
      btn('Add £500', () => cash(500), 'add-500', 'money cash'), btn('Add £50,000', () => cash(50000), 'cash-50000', 'money'), btn('No cash', () => { me().cash = 0; toast('Pockets empty'); }, 'cash-0', 'money')]);
    // (v0.93) the rare hacking gadget for cash machines, and the way to a farm's backhoe (streetAtms.js, farms.js)
    // (v0.95) HMP Shinfield (prison.js)
    row('Prison', [btn('Take me to HMP Shinfield', () => { const P = G.prison; this.toggle(false); const s = P.site('prisongate'); if (s) G.teleport(s.dx, s.dz); toast('HMP Shinfield: visits are through the main entrance'); }, 'prison-go', 'jail gaol hmp visit'),
      btn('Get remanded (night in a cell)', () => { this.toggle(false); G.prison.remand(4); }, 'prison-remand', 'jail cell custody arrest'), btn('Get remanded (holding room)', () => { this.toggle(false); G.prison.remand(3); }, 'prison-holding', 'jail custody arrest')]);
    row('Street jobs', [btn(() => 'Flapper One (hacking gadget)' + (me().items?.flapper ? ' ✓' : ''), () => { const b = me(); (b.items ||= {}).flapper = !b.items.flapper; toast(b.items.flapper ? 'Flapper One in your pocket: hack a cash machine' : 'Flapper One taken away'); }, 'give-flapper', 'hack atm cash machine gadget rare'),
      btn('Take me to a farm (backhoe)', () => { const b = me(), f = G.farms?.nearest(b.x, b.z)?.farm; if (!f) return; this.toggle(false); G.teleport(f.rx, f.rz); toast(`${f.name}: the farmer's backhoe is in the field`); }, 'farm-backhoe', 'tractor digger backhoe ram raid atm')]);
    const owned = it => {
      const b = me(), k = G.drone?.kit(b), fk = b.items?.fishing;
      if (it.kind === 'drone') return !!k;
      if (it.kind === 'upgrade') return !!k?.upgrades?.[it.upgrade];
      if (it.kind === 'item') return (b.items?.gadgets || []).includes(it.id);
      if (it.kind === 'fishing') return it.fish.rod ? !!fk?.rods?.[it.fish.rod] : it.fish.gear ? !!fk?.[it.fish.gear] : false;
      return false;
    };
    const count = it => {
      const b = me(), fk = b.items?.fishing, k = G.drone?.kit(b);
      if (it.id === 'props' && k) return ` (${k.props ?? 0})`;
      if (it.kind !== 'fishing' || !fk) return '';
      return it.fish.tackle ? ` (${fk.tackle?.[it.fish.tackle] || 0})` : it.fish.bait ? ` (${fk.bait?.[it.fish.bait] || 0})` : '';
    };
    for (const cat of CATEGORIES) {
      section(cat, 'items');
      row('', CATALOGUE.filter(i => i.cat === cat).map(it => btn(() => it.name + count(it) + (owned(it) && !it.repeat ? ' ✓' : ''), () => G.techShop.give(it.id), 'give-' + it.id, it.blurb + ' ' + it.cat)));
    }
    section('Use them', 'items');
    row('Drone', [btn('Fly the drone', () => { if (!G.drone.kit()) G.techShop.give('drone'); this.toggle(false); G.drone.deploy(); }, 'fly-drone', 'kestrel'),
      btn('Drone app', () => this.app('drone'), 'app-drone', 'phone')]);
    const lakes = () => G.fishing?.index || [];
    const lakeRow = row('Fishing', [btn('Angler app', () => this.app('angler'), 'app-angler', 'phone fish'), btn('TechZone app', () => this.app('tech'), 'app-tech', 'phone shop')]);
    // the lakes load with the fishing index: their buttons are added when it arrives
    const addLakes = () => {
      if (!lakes().length) return setTimeout(addLakes, 1500);
      for (const L of lakes()) lakeRow.append(btn('Go to ' + L.name, () => { const x = L.peg1?.x ?? L.x, z = L.peg1?.z ?? L.z; G.teleport(x, z); toast(`${L.name}, ${L.place}: walk to a peg to fish`); }, 'lake-' + L.id, 'fishing lake peg ' + (L.place || '')));
      this.filter();
    };
    addLakes();

    // ================================================================ Weapons
    section('In Cal\'s hands', 'weapons');
    const wpn = (key, name) => btn(() => name + ((me().weapon || null) === key ? ' ✓' : ''), () => { G.combat.select(key); toast(key ? name + ' out' : 'Hands free'); }, 'weapon-' + (key || 'none'), 'gun weapon ' + (key || 'fists unarmed'));
    row('', [wpn(null, 'Fists'), ...WEAPONS.map(x => wpn(x.key, x.name))], 'cards');
    note('Ammo never runs out. The weapon wheel (hold the gun button, or L1 on a pad) picks them too.');

    // ================================================================ Races
    section('Race now', 'races');
    const raceRow = row('', []);
    const drawRaces = () => {
      const all = G.racing?.all?.() || [];
      if (!all.length) return setTimeout(drawRaces, 1500);
      raceRow.replaceChildren(...all.map(V => btn(`${V.name}${V.custom ? ' (yours)' : ''}`, () => { this.toggle(false); G.racing.quickStart(V); }, 'race-' + V.id, `race ${V.kind} ${V.custom ? 'custom own' : ''}`)));
      this.filter(); this.drawRecent();
    };
    drawRaces(); this.drawRaces = drawRaces;
    section('Drone races', 'races');
    row('', (G.droneRace?.courses() || []).map(c => btn(c.name, () => { if (!G.drone.kit()) G.techShop.give('drone', true); this.toggle(false); G.droneRace.start(c.id); }, 'drone-' + c.id, 'drone race sky gates ' + c.kind)), 'cards');
    section('Your own', 'races');
    row('', [btn('Set out a race on the map', () => { this.toggle(false); G.racing.openEditor(); }, 'race-new', 'create custom waypoint'),
      btn('Quit the race', () => { if (G.racing?.race) G.racing.end('abandoned'); else toast('Not in a race'); }, 'race-quit', 'end abandon'),
      btn('Races app', () => this.app('races'), 'app-races', 'phone')]);

    // ================================================================ Travel
    section('Go to', 'travel');
    row('Airfield', [btn('Loddon Vale Airfield · aircraft selection', () => this.show('airfield'), 'travel-airfield', 'fly helicopter plane runway')]);
    row('Home', [btn('Woodley front door', () => { const h = G.interiors.sites.find(s => s.brothersHome); if (h) { this.toggle(false); G.teleport(h.dx, h.dz); } }, 'woodley-front-door', 'home house')]);
    row('Coastal resorts & beaches', COASTAL_SITES.map(s => btn(`${s.name} (${s.biome === 'rocky' ? 'cliffs' : 'beach'})`, () => { this.toggle(false); G.teleport(s.cx, s.cz); toast(`${s.name} · ${s.district}`); }, 'coast-' + slug(s.name), `coast beach cliff island hotel restaurant resort ${s.biome} ${s.district} ${s.kind}`)));
    row('Harbour', COASTAL_YARDS.map(s => btn(s.name, () => { this.toggle(false); G.teleport(s.cx, s.cz + 30); toast(`${s.name} · ${s.district}`); }, 'port-' + slug(s.name), 'harbour port docks containers ship shipment coast')));
    row('Towns', G.manifest.districts.filter(di => !/hamlet|neighbourhood/.test(di.kind || '')).map(di => btn(di.name, () => G.teleport(di.x, di.z), 'goto-' + slug(di.name), 'town district teleport')));
    row('Test spots', this.spots.map(([n, x, z, h]) => btn(n, () => G.teleport(x, z, h), 'spot-' + slug(n), 'landmark teleport')));
    const nearest = list => { const b = me(); let best = null, bd = Infinity; for (const p of list) { const m = Math.hypot(p.x - b.x, p.z - b.z); if (m < bd) { best = p; bd = m; } } return best; };
    const goNear = (label, list, find) => btn(label, () => { const p = nearest(list()); if (!p) return toast('None found'); G.teleport(p.x, p.z); toast((p.name || p.title || label) + ''); }, 'near-' + slug(label), find);
    row('Nearest', [goNear('TechZone', () => G.techShop?.stores || [], 'shop drone fishing'),
      goNear('Custom Garage', () => G.garage?.sites || [], 'garage paint neon custom'),
      goNear('Car dealer', () => G.dealers?.list() || [], 'dealer showroom forecourt buy car ferrari'),
      goNear('Petrol station', () => G.fuel?.stations || [], 'fuel'),
      goNear('Train station', () => G.transit?.stations || [], 'rail'),
      goNear('Enterable building', () => (G.interiors.sites || []).map(s => ({ x: s.dx ?? s.x, z: s.dz ?? s.z, title: s.title })), 'interior door')]);
    // (v1.5.6) quick travel: the casino, the airfield, each aircraft on its stand and each boat at its mooring
    section('Quick travel', 'travel');
    const onFoot = () => { const v = G.brothers.vehicleOf(me()); if (v) { v.player = false; v.parked = true; v.sp = 0; v.v = 0; v.camInside = false; if (v.ph) { v.ph.vx = v.ph.vz = v.ph.w = 0; } me().vehicle = null; } if (G.boat?.cur) G.boat.leave(); if (G.flight?.active) G.flight.end(); };
    const place = (x, z, h) => { const b = me(); b.x = x; b.z = z; b.y = 0; b.heading = h; b.swimming = false; G.brothers.cam.yaw = h + Math.PI; G._needGround = true; };
    // wait (up to 40 s) for something to stream in, then act on it
    const when = (get, act, wait) => { if (wait) toast(wait, 3); let n = 0; const t = setInterval(() => { const r = get(); if (r) { clearInterval(t); act(r); } else if (++n > 160) { clearInterval(t); toast('It hasn\u2019t loaded yet: try again'); } }, 250); };
    const goCasino = () => { this.toggle(false); onFoot(); const a = Math.atan2(CASINO.x + 7845.9, CASINO.z + 1027.575), dx = Math.sin(a), dz = Math.cos(a); place(CASINO.x + dx * 2.5, CASINO.z + dz * 2.5, Math.atan2(-dz, -dx)); toast(CASINO.name + ': the doors are in front of you'); };
    const AIR = [['lightplane', 'Skylark 172 (plane)'], ['heli', 'Kingfisher H-5 (helicopter)'], ['jet', 'Kestrel F-9 (jet)']];
    const goAircraft = (t, name) => () => {
      this.toggle(false); onFoot(); G.flight.goAirfield();
      when(() => G.flight.spot(t), s => { const off = t === 'jet' ? 7 : t === 'heli' ? 6 : 5, x = s.x - Math.sin(s.h) * off, z = s.z + Math.cos(s.h) * off; place(x, z, Math.atan2(s.z - z, s.x - x)); toast(name + (G.flight.owned(t) ? ': press Use to fly it' : ': press Use to buy it (or Fly now, free)')); }, 'Going to the ' + name + '\u2026');
    };
    row('Places', [btn('Casino', goCasino, 'qt-casino', 'casino kiln crown gamble teleport quick travel'),
      btn('Airfield', () => { this.toggle(false); onFoot(); G.flight.goAirfield(); toast('Loddon Vale Airfield'); }, 'qt-airfield', 'airfield airport runway quick travel'),
      btn('Shipment terminal', () => { this.toggle(false); onFoot(); const [x, z] = G.shipment.termPos(); G.teleport(x, z, Math.PI / 2); }, 'qt-ship', 'port shipment quick travel'),
      // (v1.6.8) Sonning House: at its gate, on the lane (sonning.js)
      btn('Sonning House', () => { this.toggle(false); onFoot(); place(ESTATE.gateX + 8, ESTATE.gateZ + 3, Math.PI); toast(ESTATE.name + (G.estate?.owned ? ': open the gate from your phone' : ': for sale, the board by the gate')); }, 'qt-sonning', 'sonning house estate mansion home gate quick travel')]);
    row('Aircraft', AIR.map(([t, n]) => btn(n, goAircraft(t, n), 'qt-air-' + t, 'aircraft plane helicopter jet quick travel stand')));
    const HULL = { boat: 'Sports boat', leonida: 'Leonida', yacht: 'Azure Odyssey', jetski: 'Jet ski' };
    const goBoat = (kind, id) => () => {
      const beach = COASTAL_BEACHES.find(c => c.id === id); if (!beach) return;
      this.toggle(false); onFoot(); place(beach.x, beach.z, 0);
      when(() => G.boat.placed.has(id) && (G.boat.boats.find(b => b.id === kind + '-' + id) || 'none'), b => {
        if (b === 'none') return toast('No ' + HULL[kind] + ' moored here');
        const m = me(); m.x = b.x; m.z = b.z; m.y = b.y; m.heading = b.h; G.brothers.cam.yaw = b.h + Math.PI; G._needGround = false;
        G.boat.use(); toast(HULL[kind] + ' \u00b7 ' + beach.name);
      }, 'Going to ' + beach.name + '\u2026');
    };
    const bname = id => COASTAL_BEACHES.find(c => c.id === id)?.name || id;
    row('Sports boats', MOORINGS.map(id => btn(bname(id), goBoat('boat', id), 'qt-boat-' + id, 'boat speedboat quick travel sea')));
    row('Leonidas', LEONIDA_AT.map(id => btn(bname(id), goBoat('leonida', id), 'qt-leonida-' + id, 'boat leonida quick travel sea')));
    row('Yachts', YACHT_AT.map(id => btn(bname(id), goBoat('yacht', id), 'qt-yacht-' + id, 'boat yacht azure quick travel sea')));
    row('Jet skis', MOORINGS.map(id => btn(bname(id), goBoat('jetski', id), 'qt-jetski-' + id, 'jet ski boat quick travel sea')));
    // (v1.7.4) the Thames: a jet ski or a sports boat at each river mooring, run it up or down the river
    const RNAME = { 'thames-tilehurst': 'Tilehurst', 'thames-caversham': 'Caversham', 'thames-reading-bridge': 'Reading Bridge', 'thames-valley-park': 'Thames Valley Park', 'thames-sonning-reach': 'Sonning reach' };
    const goRiver = (kind, m) => () => {
      this.toggle(false); onFoot(); place(m.x, m.z, m.h);
      when(() => G.boat.placed.has(m.id) && (G.boat.boats.find(b => b.id === kind + '-' + m.id) || 'none'), b => {
        if (b === 'none') return toast('No ' + HULL[kind] + ' moored here');
        const p = me(); p.x = b.x; p.z = b.z; p.y = b.y; p.heading = b.h; G.brothers.cam.yaw = b.h + Math.PI; G._needGround = false;
        G.boat.use(); toast(HULL[kind] + ' \u00b7 the Thames at ' + RNAME[m.id]);
      }, 'Going to the Thames\u2026');
    };
    row('Thames: jet skis', RIVER_MOORINGS.map(m => btn(RNAME[m.id], goRiver('jetski', m), 'qt-rjet-' + m.id, 'jet ski river thames quick travel')));
    row('Thames: boats', RIVER_MOORINGS.map(m => btn(RNAME[m.id], goRiver('boat', m), 'qt-rboat-' + m.id, 'boat river thames quick travel')));
    section('Mark on the map', 'travel');
    const pin = (label, candidates) => {
      const b = me(); let near, dist = Infinity;
      for (const p of candidates) { const m = Math.hypot(p.x - b.x, p.z - b.z); if (m < dist) { near = p; dist = m; } }
      if (!near) return toast('No ' + label.toLowerCase() + ' currently available');
      const name = near.title || near.name || near.key || label;
      H.nav.set({ name, x: near.x, z: near.z }); toast(name + ' · ' + Math.round(dist) + ' m · waypoint set');
    };
    const locate = (name, list) => btn(name, () => pin(name, list()), slug(name), 'waypoint find mark');
    row('', [btn('Stage dog walker', () => {
      const b = me(), sim = G.wildlife.sim;
      const walkers = G.peds.near(b.x, b.z, 100).filter(p => p.id && !p.officer && !p.gone && p.mode === 'walk').sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z));
      const walker = walkers[0]; if (!walker) return toast('No walking pedestrian within 100 m');
      let dog = sim.dogs.get(walker.id);
      if (!dog || dog.gone) { if (sim.roam >= sim.max) return toast('Wildlife population is at capacity'); dog = sim.attachDog(walker, false, sim.rand()); }
      pin('Dog walker', [{ x: dog.x, z: dog.z, name: 'Dog walker' }]);
    }, 'stage-dog-walker', 'animal wildlife'),
    locate('Dog walker', () => G.wildlife.sim.list.filter(a => a.key === 'dog' && a.owner && !a.gone)),
    locate('Wild animal', () => G.wildlife.sim.list.filter(a => a.key !== 'dog' && !a.gone && !a.hidden)),
    locate('Train station', () => G.transit.stations),
    locate('Bus stop', () => G.net.busStops.map(([x, z, name]) => ({ x, z, name }))),
    locate('Building entrance', () => (G.interiors.sites || []).map(s => ({ x: s.dx ?? s.x, z: s.dz ?? s.z, title: s.title }))),
    locate('Custom Garage', () => G.garage?.sites || []),
    locate('Car dealer', () => G.dealers?.list() || []),
    locate('Petrol station', () => G.fuel.stations || [])]);

    // ================================================================ World
    section('Story', 'world');   // (v1.7.6: episodes.js)
    row('Episode One', [btn('Start', () => G.episodes.start(), 'ep1-start', 'story episode mission ollie hold tight'), btn('From the chase', () => { G.episodes.reset(); G.episodes.st = 'track'; G.episodes.flags = {}; G.episodes.load(); G.episodes.retry(); }, 'ep1-chase', 'story episode mission ollie chase')]);
    section('Time & weather', 'world');
    row('Time', [6, 8, 12, 16, 18.5, 21, 0].map(h => btn(String(h).replace('.5', ':30'), () => w.setHour(h), 'time-' + h, 'time hour clock')));
    row('Clock speed', [1, 30, 120, 600].map(s => btn(() => s + '×' + (w.s.scale === s ? ' ✓' : ''), () => w.s.scale = s, 'speed-' + s, 'time speed')));
    row('Weather', [btn(() => 'auto' + (!w.s.forced ? ' ✓' : ''), () => w.force('auto'), 'weather-auto', 'weather'), ...Object.keys(STATES).map(k => btn(() => k + (w.s.forced === k ? ' 🔒' : w.stateName() === k ? ' ✓' : ''), () => w.force(k), 'weather-' + k, 'weather'))]);
    row('Roads', [btn('Dry', () => { w.s.wet = 0; w.s.puddle = 0; w.s.ice = 0; }, 'dry', 'surface wet'), btn('Soak', () => { w.s.wet = 1; w.s.puddle = 0.9; }, 'soak', 'surface wet rain puddles'), btn('Black ice', () => { w.s.wet = Math.max(w.s.wet, 0.5); w.s.ice = 0.8; }, 'black-ice', 'surface ice frost winter grip')]);
    // (v1.7.14) the season: the date moved to the middle of that season's month (the clock and the weather go on from there)
    row('Season', [['Winter', 0], ['Spring', 3], ['Summer', 6], ['Autumn', 9]].map(([n, m]) => btn(() => n + (w.seasonName?.() === n.toLowerCase() ? ' ✓' : ''), () => { const d = new Date(w.s.t * 1000); d.setMonth(m, 15); const t = d.getTime() / 1000, sh = t - w.s.t; w.s.t = t; w.s.seg.start += sh; }, 'season-' + n.toLowerCase(), 'season month winter summer')));
    row('Snow lying', [btn('None', () => { w.s.snowCover = 0; }, 'snow-none', 'snow cover thaw'), btn('Dusting', () => { w.s.snowCover = 0.4; }, 'snow-dusting', 'snow cover'), btn('Deep', () => { w.s.snowCover = 1; }, 'snow-deep', 'snow cover winter')]);
    // (v1.7.14) the secrets (secrets.js, ufo.js)
    row('Secrets', [btn('Abduct me', () => { this.toggle(false); G.ufo?.abductMe(); }, 'abduct', 'ufo alien abduction secret easter egg'),
      btn('Next gnome', () => { const S = G.secrets?.S; const i = (G.secrets ? GNOMES : []).findIndex((g, k) => !S.gnomes.includes('g' + k)); if (i >= 0) { this.toggle(false); const g = GNOMES[i]; G.teleport(g.x, g.z); setTimeout(() => { const me = G.brothers.me; me.x = g.x + 2.5; me.z = g.z; }, 1500); } }, 'next-gnome', 'gnome secret easter egg'),
      btn('Stranger: next', () => { const S = G.secrets?.S; if (!S) return; if (!S.truth) G.secrets.abducted(); else { const p = S.truth === 1 ? CROP : HILL; this.toggle(false); G.teleport(p.x, p.z); } }, 'truth-next', 'stranger quest secret'),
      btn('Old Sonny', () => { this.toggle(false); G.world.setHour(20); const n = G.net.nearest(RIVER.x, RIVER.z, 600), me = G.brothers.me; if (n && !me.vehicle) { me.x = n.x; me.z = n.z; me.y += 40; G._needGround = true; } if (G.secrets) G.secrets.sonnyT = 2; }, 'old-sonny', 'thames monster secret easter egg')]);
    row('Sky', [btn('Lightning strike', () => { w._boltT = 0; if (!w.cur.bolt) { w.force('storm'); toast('Thunderstorm coming in'); } }, 'lightning', 'thunder storm bolt'), btn('Shooting star', () => { if (G.skyFx) G.skyFx._meteorT = 0; if (G.U.starVis.value * (1 - G.U.cover.value) < 0.12) toast('Needs a clear night sky'); }, 'shooting-star', 'meteor night stars')]);

    // ================================================================ Emergency
    section('Incidents', 'emergency');
    row('', [btn('Stage collision nearby', () => { const i = G.police.stageCollision(); toast(i ? 'Collision staged · watch for the response' : 'No suitable traffic nearby'); }, 'stage-collision-nearby', 'crash'),
      ...[['injury', 'Injury crash'], ['rescue', 'Trapped occupant']].map(([sev, label]) => btn(label, () => toast(G.police.stageCollision(sev) ? label + ' staged' : 'No suitable traffic nearby'), slug(label), 'crash ambulance fire')),
      btn('Vehicle fire', () => toast(G.emergency.startFire() ? 'Vehicle fire reported' : 'No available crew or suitable location'), 'vehicle-fire', 'fire brigade'),
      btn('Casualty nearby', () => {
        const b = me(), p = G.peds.near(b.x, b.z, 45).filter(p => !p.officer && !p.dead && !p.awaitingMedic && p.mode === 'walk').sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z))[0];
        if (!p) return toast('Nobody nearby'); G.peds.hurt(p, Math.atan2(p.z - b.z, p.x - b.x), 'down', 1000); toast('Someone is down · watch for the ambulance');
      }, 'casualty-nearby', 'ambulance injured'),
      btn('Stage breakdown nearby', () => toast(G.police.stageBreakdown() ? 'A car has broken down · watch for the patrol and recovery truck' : 'No suitable traffic nearby'), 'stage-breakdown-nearby', 'recovery')]);
    section('Police', 'emergency');
    row('', [btn('Wanted ★ +1', () => { const W = G.wanted; W.setLevel(W.level ? W.level + 1 : 2, 'Dev: police on to you'); W.spotted(me()); }, 'wanted-1', 'police stars chase'),
      btn('Clear wanted', () => G.wanted.clear('Dev: wanted level cleared'), 'police-clear', 'stars'), btn('Heal', () => { me().hp = 100; toast('Health restored'); }, 'police-heal', 'health')]);
    section('Aircraft', 'emergency');   // (v1.5.3) the Meshy aircraft (heli.js, flyovers.js)
    const fly = k => () => { const F = G.flyovers; F.load(k); const go = () => { if (!F.models[k]) return setTimeout(go, 300); F.plane = null; F.launch(k); toast(k === 'jet' ? 'Fighter jet inbound · low and fast' : k === 'f16' ? 'A pair of F-16s inbound' : k === 'lightplane' ? 'Light aircraft overhead' : 'Airliner overhead'); }; go(); };
    row('', [btn('Police helicopter (★★★★★)', () => { const W = G.wanted; W.setLevel(5, 'Dev: police on to you'); W.spotted(me()); }, 'heli-police', 'helicopter air support searchlight chopper'),
      btn('Air ambulance call-out', () => { const H = G.airAmb, me = G.brothers.me; toast(H?.callOut?.(me.x + 30, me.z, null, 'dev call-out') ? 'Air ambulance coming to land near you' : 'Air ambulance: nowhere open to land here (or already out)'); }, 'heli-ambient', 'helicopter air ambulance'),
      btn('Fighter jet pass', fly('jet'), 'fly-jet-pass', 'jet plane flyover aircraft'), btn('F-16 pair', fly('f16'), 'fly-f16-pass', 'jet f16 fighter plane flyover aircraft'), btn('UFO sighting', () => { if (G.ufo && G.ufo.near() > WOOD.see) { this.toggle(false); G.teleport(WOOD.x - 500, WOOD.z - 200); } G.ufo?.now(); toast(WOOD.name + ': look over the trees…'); }, 'fly-ufo', 'ufo alien saucer sky night barkham wood'), btn('Light aircraft', fly('lightplane'), 'fly-light', 'plane propeller flyover aircraft'), btn('Airliner', fly('airliner'), 'fly-airliner', 'plane flyover')]);

    section('Shipment 4v4', 'emergency');   // (v1.5.3) the mini-game at the container port (shipment.js)
    const ship = mode => () => { const S = G.shipment, me = G.brothers.me; S.useSite(S.nearestSite(me.x, me.z)); const P = S.portOf(S.site); if (!P?.footprints) { const [x, z] = S.termPos(); G.teleport(x, z, Math.PI / 2); toast('Going to the port… press again once it’s loaded'); return; } S.start({ ...S.opts, mode }); };
    row('', [btn('Team Deathmatch', ship('tdm'), 'ship-tdm', 'shipment mini game 4v4 soldiers'), btn('Search & Destroy', ship('snd'), 'ship-snd', 'shipment bomb mini game'),
      btn('Kill Confirmed', ship('kc'), 'ship-kc', 'shipment dog tags mini game'), btn('Go to the terminal', () => { const [x, z] = G.shipment.termPos(); G.teleport(x, z, Math.PI / 2); toast('Shipment terminal · North Bay Container Port'); }, 'ship-go', 'shipment teleport port'),
      btn('Leave match', () => G.shipment.end(), 'ship-end', 'shipment')]);
    // (v1.7.15) Trevor's container jobs (trevor.js)
    const trevJob = () => { const T = G.trevor, S = T.S; if (S.job) { T.fail('late'); T.packAway(); } const o = T.makeOffer(); if (!o) { toast('Trevor: no port ready (load the map first)'); return; } G.calls.meet('trevor'); T.take(o); const s = T.siteOf(o), [x, z] = [s.cx + s.ay[0] * -(s.D / 2 + 12), s.cz + s.ay[1] * -(s.D / 2 + 12)]; this.toggle(false); G.teleport(x, z); toast(`Job ${o.i + 1}: ${o.box.code} (${o.box.colour}) · ${o.what}`); };
    // (v1.7.22) Drop Zone, the battle royale (royale.js)
    row('Drop Zone', [btn('Solo', () => { this.toggle(false); G.royale?.start('solo'); }, 'royale-solo', 'battle royale drop zone solo plane ring'),
      btn('Duo', () => { this.toggle(false); G.royale?.start('duo'); }, 'royale-duo', 'battle royale drop zone duo pairs'),
      btn('Squad', () => { this.toggle(false); G.royale?.start('squad'); }, 'royale-squad', 'battle royale drop zone squad four'),
      btn('End the match', () => G.royale?.end(), 'royale-end', 'battle royale drop zone quit')]);
    row('Trevor', [btn('Ring me now', () => { const T = G.trevor; T.S.calls ||= 0; T.freeT = 1e9; T.S.next = 0; T.S.offer = null; if (!T.ringWithJob()) toast('Trevor: no job to offer'); }, 'trevor-ring', 'trevor phone call container job side quest'),
      btn('Start a job, at the gate', trevJob, 'trevor-job', 'trevor container guards dogs heist'),
      btn('Next job number', () => { const S = G.trevor.S; S.done = (S.done + 1) % 20; toast('Trevor: next job is number ' + (S.done + 1)); }, 'trevor-next', 'trevor job'),
      btn('Show the container', () => { const T = G.trevor, R = T.run; if (!R?.target) { toast('No job running at a port'); return; } const b = R.target, [x, z] = T.toWorld(b.u + b.du * (6.06 / 2 + 1.4), b.v + b.dv * (6.06 / 2 + 1.4)); this.toggle(false); G.teleport(x, z); }, 'trevor-box', 'trevor container teleport')]);

    // (v1.5.4) the aircraft you fly (flight.js): free, and straight into one
    section('Loddon Vale Airfield', 'airfield');
    const flyNow = t => () => { this.toggle(false); G.flight.devFly(t); };
    row('Fly now (free)', [btn('Light plane', flyNow('lightplane'), 'fly-plane', 'aircraft aeroplane cessna skylark fly free'), btn('Helicopter', flyNow('heli'), 'fly-heli', 'aircraft chopper kingfisher fly free'),
      btn('Fighter jet', flyNow('jet'), 'fly-jet', 'aircraft jet kestrel fly free afterburner')]);
    row('', [btn('Give all three', () => { for (const t of ['lightplane', 'heli', 'jet']) G.flight.give(t, me(), true); toast('Light plane, helicopter and fighter jet: all yours, on the apron at Loddon Vale Airfield'); }, 'fly-give', 'aircraft own free hangar'),
      btn('Go to the airfield', () => { this.toggle(false); G.flight.goAirfield(); toast('Loddon Vale Airfield · the sales desk is in the office'); }, 'fly-go', 'airfield airport runway teleport twyford'),
      btn('Land / get out', () => { if (G.flight.active) G.flight.exit(true); }, 'fly-out', 'aircraft exit')]);

    // ================================================================ Character
    section('Cal', 'character');
    const rigs = G.people.rigs;
    row('Preview', ['cal', 'off'].map(role => btn(role, () => { rigs.previewRole = role === 'off' ? null : role; if (ROLES[role]?.hero) rigs.previewClip = ROLES[role].idle; }, 'preview-' + role, 'character animation')));
    row('Animations', ROLES.cal.clips.map(clip => btn(clip.replace(/_0?(\d)$/, ' $1').replace(/_/g, ' '), () => { rigs.previewRole = 'cal'; rigs.previewClip = clip; }, 'cal-' + clip, 'animation clip')));

    // ================================================================ Graphics
    section('Graphics', 'graphics');
    const TARGET = { low: ' · 480p 120', medium: ' · 720p 60+', balanced: ' · 1080p 60+ (phone default)', high: ' · 1080p 60, everything' };
    row('Preset · saves and restarts the renderer', presets.map(q => btn(() => q[0].toUpperCase() + q.slice(1) + (TARGET[q] || '') + (G.choice === q ? ' ✓' : ''), () => { if (G.choice !== q) G.setQuality(q); }, 'quality-' + q, 'graphics quality preset')));
    const metrics = document.createElement('p'); group.append(metrics);
    dynamic.push(() => {
      const scale = G.post?.fsr ? G.post.scale : 1, sample = G.perf.samples.at(-1);
      metrics.textContent = [G.quality + ' · ' + G.backend + ' · ' + (G.device.chip || 'Chipset unavailable'), 'Android Game Mode: ' + G.device.mode + ' · target ' + G._fps + ' FPS',
        (sample?.fps ?? '…') + ' FPS · p95 ' + (sample?.p95 ?? '…') + ' ms', 'Scene ' + Math.round(innerWidth * G.renderer.getPixelRatio() * scale) + ' × ' + Math.round(innerHeight * G.renderer.getPixelRatio() * scale)].join('\n');
    });
    section('Performance & simulation', 'graphics');
    row('Renderer', [btn('Perf overlay', () => { H.perfOn = !H.perfOn; H.el('perf').hidden = !H.perfOn; }, 'perf-overlay', 'fps'), btn('Save perf log', () => G.perf.export(), 'save-perf-log'),
      btn(() => G.perf.fly.active ? 'Stop flythrough' : 'Perf flythrough', () => G.perf.fly.active ? G.perf.fly.finish(false) : G.perf.fly.start(), 'perf-flythrough', 'benchmark'),
      btn(() => G.raceBench?.running ? 'Race benchmark running…' : 'Race benchmark', () => { if (!G.raceBench?.running) G.raceBench.run(); }, 'race-benchmark', 'benchmark race speed frame time'),
      // (the same with the GPU's own timing: the game reloads with timestamp queries on, where the device offers them)
      btn(() => 'Race benchmark + GPU timing', () => { const u = new URL(location.href); u.searchParams.set('gputime', '1'); u.searchParams.set('bench', 'race'); location.href = u.toString(); }, 'race-benchmark-gpu', 'benchmark race gpu timestamp'),
      btn(G.backend === 'WebGPU' ? 'Use WebGL2' : 'Retry WebGPU', () => G.backend === 'WebGPU' ? G.useWebGL() : G.retryWebGPU(), 'backend', 'webgpu webgl')]);
    row('Sim', [1, 2, 4, 8].map(k => btn(() => '×' + k + (G.simSteps === k ? ' ✓' : ''), () => G.simSteps = k, 'sim-' + k, 'simulation steps')));
    // (v1.0) the graphics lab (gfxLab.js): a live frame breakdown, and each new image/performance feature on or off to
    // compare on the phone itself. The ones marked ↻ save and restart the renderer.
    section('Lab · compare on this phone', 'graphics');
    const LB = G.gfxLab, LS = G.lab || {}, tick = on => on ? ' ✓' : '';
    const labSw = (label, k, vals, names, act) => row(label, vals.map((v, i) => btn(() => names[i] + tick(LS[k] === v), () => { if (LS[k] !== v) LB.set(k, v); }, act + '-' + i, 'lab ' + label.toLowerCase())));
    row('Overlay', [btn(() => 'Frame breakdown' + tick(LB?.on), () => LB?.toggle(), 'lab-overlay', 'frame breakdown cpu gpu ms thermal'),
      btn(() => 'GPU timing' + tick(G.renderer.backend?.trackTimestamp), () => { const u = new URL(location.href); if (G.renderer.backend?.trackTimestamp) u.searchParams.delete('gputime'); else u.searchParams.set('gputime', '1'); u.searchParams.set('lab', '1'); G.save?.now?.(); location.href = u.toString(); }, 'lab-gputime', 'gpu timestamp')]);
    labSw('Upscaler ↻', 'upscaler', ['gsr', 'fsr1'], ['Snapdragon GSR (1 pass)', 'FSR 1 (2 passes)'], 'lab-upscaler');
    labSw('Sun shadows ↻', 'cascades', [true, false], ['Two levels', 'One'], 'lab-cascades');
    labSw('Contact AO', 'vao', [true, false], ['On', 'Off'], 'lab-vao');
    labSw('Sky reflections', 'iblSlice', [true, false], ['A step a frame', 'All in one frame'], 'lab-ibl');
    labSw('Resolution', 'dynres', ['fast', 'classic'], ['Fast controller', 'Classic'], 'lab-dynres');
    labSw('Thermal governor', 'thermal', [true, false], ['On', 'Off'], 'lab-thermal');

    this.drawRecent();
  }
  refresh() { for (const up of this.dynamic || []) up(); }
  app(name) { const P = this.G.phone; if (!P) return; this.toggle(false); P.toggle(true); P.go?.(name, true); }
  // ------------------------------------------------------------------ vehicles
  // a clear spot for a vehicle beside you (ahead, behind, then further out), on the ground and out of the buildings
  clearSpot(def, x0, z0, h, skip) {
    const G = this.G, c = Math.cos(h), s = Math.sin(h);
    for (const [a, b] of [[8, 0], [-8, 0], [0, 4.5], [0, -4.5], [14, 0], [-14, 0], [8, 4.5], [-8, 4.5], [8, -4.5], [-8, -4.5], [20, 0], [-20, 0]]) {
      const x = x0 + c * a - s * b, z = z0 + s * a + c * b, y = G.tiles.ground(x, z, (G.brothers.me.y || 0) + 1);
      if (y == null || G.tiles.insideBuilding(x, z, y)) continue;
      if (G.traffic.list.some(v => v !== skip && !v.hidden && Math.hypot(v.x - x, v.z - z) < (v.len + def.L) / 2 + 0.8)) continue;
      return { x, y, z };
    }
    return null;
  }
  paintFor(m) {
    const def = MODELS[m];
    if (def.livery || this.paint === 'stock') return STOCK[m] ?? (def.livery ? 0xe8e8e4 : 0xb5121b);
    if (this.paint === 'random') return STOCK[m] && (m === 'rangerover' || m === 'orange_super') ? STOCK[m] : PAINTS[Math.floor(Math.random() * PAINTS.length)][1];
    return (PAINTS.find(p => p[0] === this.paint) || PAINTS[0])[1];
  }
  spawn(m, extra) {
    const G = this.G, B = G.brothers, me = B.me, def = MODELS[m], name = extra?.skin === 'police_bike' ? 'Police motorbike' : vehicleName(m), toast = t => this.hud.toast(t);
    if (me.inside != null || G.transit?.ride) return toast('Go outside and leave public transport first');
    if (G.racing?.race) G.racing.end?.('abandoned');
    if (def.pack && !PACK.loaded.has(m)) {
      // (still loading on a slow phone: it's spawned as soon as it's in)
      toast(`Fetching the ${name}…`); const t0 = performance.now();
      const wait = () => PACK.loaded.has(m) ? this.spawn(m, extra) : performance.now() - t0 < 30000 ? setTimeout(wait, 250) : toast(`The ${name} couldn't be loaded`);
      return void setTimeout(wait, 250);
    }
    // each model is drawn from a fixed pool: make room by taking away one you spawned earlier (or a stranger's)
    const same = G.traffic.list.filter(v => v.model === m);
    if (same.length >= def.max) {
      const old = same.find(v => /^dev-/.test(v.id) && !v.player) || same.find(v => !v.player && !v.owner && !v.free && !v.racer && !v.persistent);
      if (!old) return toast(`No more ${name}s: clear some away first`);
      G.traffic.remove(old);
    }
    const cur = B.vehicleOf(me), h = cur ? cur.heading : me.heading || 0;
    let at = this.clearSpot(def, cur ? cur.x : me.x, cur ? cur.z : me.z, h, cur);
    // (nowhere clear: where you're standing, or in place of the car you're in)
    if (!at) at = { x: cur ? cur.x : me.x, y: cur ? cur.y : me.y, z: cur ? cur.z : me.z };
    const v = G.traffic.add({ id: 'dev-' + m + '-' + Date.now(), kind: 'parked', model: m, paint: this.paintFor(m), x: at.x, y: at.y, z: at.z, heading: h, parked: true, free: true, ...extra });
    if (this.mode === 'park') return toast(name + ' parked beside you');
    // in: the car you were in is parked where it is (taken away if it was one of these)
    if (cur) {
      cur.sp = 0; cur.v = 0; cur.player = false; cur.parked = true; cur.camInside = false; cur.brake = false; cur.lights = false;
      if (cur.ph) { cur.ph.vx = cur.ph.vz = cur.ph.w = 0; }
      if (/^dev-/.test(cur.id)) G.traffic.remove(cur); else G.save.markVehicle(cur);
    }
    v.parked = false; v.player = true; v.free = true; v.hidden = false; v.sp = 0;
    me.vehicle = v.id; me.x = v.x; me.z = v.z; me.y = v.y;
    G.carDyn.loose.delete(v); const ph = G.carDyn.ph(v); if (ph) { ph.vx = ph.vz = ph.w = 0; ph.gear = 1; ph.rpm = 900; }
    if (def.wheels !== 2) G.audio?.play?.('Car_Door_Close', v.x, v.y, v.z);
    G.audio?.engineStart?.(v);
    G.save.markVehicle(v); B.cam.lastUser = -10; B.cam.yaw = h + Math.PI;
    this.toggle(false);
    toast(`${name}: yours`);
  }
  // ------------------------------------------------------------------ items
  giveAll() {
    const G = this.G;
    for (const it of CATALOGUE) G.techShop.give(it.id, true);
    // (v1.6.8) and Sonning House, with ten cars in its garage (sonning.js)
    G.estate?.grant(true);
    G.buyableHomes?.grantAll?.();
    // (v1.6.8) and the aircraft: the helicopter waits on Sonning House's helipad
    for (const t of ['lightplane', 'heli', 'jet']) G.flight?.give?.(t, G.brothers.me, true);
    G.save?.now?.(); this.hud.toast('Everything from TechZone is in your bag, and Sonning House is yours: ten cars in its garage, the gate on your phone, your helicopter on its helipad', 5);
  }
}
const CAT_WORDS = { 'Racing & sports cars': 'race fast supercar', 'Premium & electric': 'ev luxury', 'Vans, buses & emergency': 'service 999', 'Bikes & scooters': 'motorbike' };
