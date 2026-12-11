// Cal's phone: D-pad up on a controller (as in GTA V), N on a keyboard, or the phone button on screen.
// Apps: Kerb (book a ride: taxis.js), the Road Atlas, the radio when there's one to hand, and your money.
// The screens are plain buttons, so the controller moves between them like any other panel (data-pad="menu"):
// the D-pad or stick to move, Cross to choose, Circle Back.
import { raceOptions, setRaceOption } from './racing.js';
import { cash } from './food.js';
import { CRAFT_NAMES, PAINT_PRICE, paintName } from './craftPaint.js';
import { distanceLabel } from './navigation.js';
import { CONTACTS } from './calls.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const money = n => '£' + (+n || 0).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// the kinds of place Kerb offers, from the Road Atlas's directory (hud.js), in this order
const KINDS = ['Pubs', 'Food', 'Shops', 'Stations', 'Petrol stations', 'Districts', 'Landmarks', 'Houses', 'Buildings'];
const ICONS = {
  kerb: '<svg viewBox="0 0 24 24"><path d="M4 15l1.6-5A2 2 0 017.5 8.6h9a2 2 0 011.9 1.4L20 15v4h-2.4v-2H6.4v2H4z"/><circle cx="7.5" cy="14.5" r="1.3" fill="#0d1f17"/><circle cx="16.5" cy="14.5" r="1.3" fill="#0d1f17"/></svg>',
  map: '<svg viewBox="0 0 24 24"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="1.6"/></svg>',
  race: '<svg viewBox="0 0 24 24"><path d="M6 21V4M6 5h12v8H6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M6 5h4v4H6zM14 5h4v4h-4zM10 9h4v4h-4z" fill="currentColor"/></svg>',
  angler: '<svg viewBox="0 0 24 24"><path d="M3 12c3-4 8-5 12-2l4-3v10l-4-3c-4 3-9 2-12-2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="7.5" cy="11" r="1" fill="currentColor"/></svg>',
  radio: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 8l9-4" stroke="currentColor" stroke-width="1.6"/><circle cx="15.5" cy="14" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 12h4M6 15h4" stroke="currentColor" stroke-width="1.6"/></svg>',
  paint: '<svg viewBox="0 0 24 24"><path d="M18 4V3a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6h1v4H9v11a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-9h8V4z"/></svg>',
  bank: '<svg viewBox="0 0 24 24"><path d="M3 9l9-5 9 5zM5 10h2v7H5zm4 0h2v7H9zm4 0h2v7h-2zm4 0h2v7h-2zM3 18h18v2H3z"/></svg>',
  drone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="5" cy="5" r="3"/><circle cx="19" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/><path d="M7 7l3 3M17 7l-3 3M7 17l3-3M17 17l-3-3"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/></svg>',
  contacts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.5 20c1.2-4 4-5.6 7.5-5.6s6.3 1.6 7.5 5.6"/></svg>',
  messages: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  call: '<svg viewBox="0 0 24 24"><path d="M6.6 3.5l2.6 3.1-1.6 2.3a11 11 0 006 6l2.3-1.6 3.1 2.6-1.4 3a3 3 0 01-3 1.4C9.4 19.5 4.5 14.6 3.7 9.4a3 3 0 011.4-3z"/></svg>',
  estate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 11l9-6 9 6"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/><path d="M2 20h20"/></svg>',
  orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M4 15l1.6-5A2 2 0 017.5 8.6h9a2 2 0 011.9 1.4L20 15v4h-2.4v-2H6.4v2H4z"/><path d="M9 4.5h6M12 2.5v4"/></svg>',
  royale: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M4 10a8 6 0 0116 0z"/><path d="M4 10l8 9 8-9M9 10l3 9 3-9"/><circle cx="12" cy="20.2" r="1.3" fill="currentColor"/></svg>',   // (v1.7.22: Drop Zone, a parachute)
  secrets: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><ellipse cx="12" cy="10" rx="9" ry="3.2"/><path d="M7.5 8.6C8 5.8 9.8 4.5 12 4.5s4 1.3 4.5 4.1"/><path d="M9 13.2l-2 6M15 13.2l2 6M12 13.4v6" opacity=".7"/></svg>',
  garagekey: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 10l9-6 9 6v10H3z"/><path d="M6.5 20v-7h11v7M6.5 15.5h11M6.5 18h11"/></svg>',
  tech: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 9h16l-1.2 10.2a1.5 1.5 0 01-1.5 1.3H6.7a1.5 1.5 0 01-1.5-1.3z"/><path d="M8.5 9V7a3.5 3.5 0 017 0v2"/><path d="M10 14l2 2 3-4"/></svg>',
};
// the phone itself: Cal carries an Honor Magic7 Pro (flagship, MagicOS)
const PHONE_MODEL = 'HONOR Magic7 Pro';
const NAV = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 4L3 11l7 2.5L12.5 21z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
};
// which app a screen belongs to (its colour: the accent of the app, as each app has its own)
const RACE_CARS = [['orange_super', 'Orange'], ['hyperw16', 'W16'], ['lux_tourer', 'GT'], ['audir8', 'R9'], ['f40', 'F44'], ['lambo', 'Kontash'], ['porsche911', '191'], ['audittrs', 'TT-X'], ['jaguargt2', 'GT2'], ['gclass', 'G6'], ['bmwm3', 'M30']];
// the little badge by each race: what kind of race it is
const RACE_BADGE = { circuit: '⟳', sprint: '➜', p2p: 'A·B', drag: '¼', timeattack: '⏱', kart: 'K', mx: 'MX', mine: '★', gp: 'F1' };
const CALL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/></svg>';
const APP_OF = s => /^kerb/.test(s) ? 'kerb' : /^race/.test(s) ? 'races' : s;

export class Phone {
  constructor(G) {
    this.G = G; this.screen = 'home'; this.stack = []; this.quoteFor = null; this.places = []; this.kind = null; this.last = '';
    const el = this.el = document.createElement('div');
    el.id = 'phone'; el.hidden = true; el.dataset.pad = 'menu'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Phone');
    el.classList.add('magic', 'os');
    // (v1.7.9) dressed like a phone of now: a status bar round the camera hole, large-title app screens, grouped lists,
    // and the gesture bar along the bottom (back · home · close), as MagicOS and iOS have it
    el.innerHTML = '<div class="phFrame"><div class="phPunch"></div><div class="phStatus"><b class="phTime"></b><span class="phSig">5G <i></i><i></i><i></i><i></i><em class="phBatt"><u></u></em></span></div><div class="phScreen"></div>'
      + `<div class="phNav"><button data-act="back" aria-label="Back">${NAV.back}</button><button class="phHomeBar" data-act="home" aria-label="Home"><i></i></button><button data-act="close" aria-label="Close">${NAV.close}</button></div></div>`;
    (document.getElementById('hud') || document.body).appendChild(el);
    this.body = el.querySelector('.phScreen');
    el.addEventListener('click', e => { const b = e.target.closest('button[data-act]'); if (b && !b.disabled) { e.stopPropagation(); this.act(b.dataset.act, b.dataset.arg); } });
    // touches on the phone are the phone's, not the game's (no swinging the camera round while you tap)
    for (const t of ['pointerdown', 'pointermove', 'touchstart', 'touchmove']) el.addEventListener(t, e => e.stopPropagation(), { passive: true });
    // the search boxes: what's typed there is the phone's, not Cal's feet (Escape leaves the box)
    el.addEventListener('input', e => { if (e.target.matches?.('.phSearch input')) { this.q = e.target.value; this.filter(); } });
    for (const t of ['keydown', 'keyup']) el.addEventListener(t, e => { if (e.target.tagName === 'INPUT') { if (e.code === 'Escape') e.target.blur(); e.stopPropagation(); } });
    // the large title folds up into the bar as you scroll, as it does on a phone
    this.body.addEventListener('scroll', () => this.el.classList.toggle('scrolled', this.body.scrollTop > 34), { passive: true });
  }
  get open() { return !this.el.hidden; }
  toggle(on = !this.open, screen = null) {
    if (on === this.open && !screen) return;
    this.el.hidden = !on;
    this.G.haptics?.tick?.();
    if (on) { this.shown = null; this.go(screen || (this.G.taxis?.job ? 'kerbRide' : 'home'), true); }
  }
  go(screen, reset = false) {
    if (reset) this.stack = []; else if (screen !== this.screen) this.stack.push(this.screen);
    this.screen = screen; this.render(true);
  }
  back() { if (this.stack.length) { this.screen = this.stack.pop(); this.render(true); } else this.toggle(false); }
  act(a, arg) {
    const G = this.G, T = G.taxis;
    switch (a) {
      case 'localStart': return G.localJobs.start(arg);
      case 'localRoute': G.localJobs.route(); return this.toggle(false);
      case 'localCancel': G.localJobs.finish(false); return this.render(true);
      case 'back': return this.back();
      case 'home': return this.go('home', true);
      case 'close': return this.toggle(false);
      case 'app':
        if (arg === 'map') { this.toggle(false); return G.hud.toggleMap(true); }
        if (arg === 'radio') { this.toggle(false); return G.radio?.toggle?.(); }
        if (arg === 'fly') { this.toggle(false); return G.drone?.deploy(); }
        return this.go(arg === 'kerb' ? (T.job ? 'kerbRide' : 'kerbWhere') : arg);
      case 'kind': this.kind = arg; this.places = T.destinations(arg); return this.go('kerbPlaces');
      case 'place': {
        const p = arg === 'pin' ? G.hud.nav?.pin && { ...G.hud.nav.pin } : arg === 'home' ? this.home() : this.places[+arg];
        if (!p) return;
        // already in a hailed cab with no destination: tell the driver
        if (T.job?.stage === 'riding' && !T.job.dest) { T.setDest(p); return this.go('kerbRide', true); }
        this.quoteFor = T.quote(p); this.pick = p; return this.go('kerbQuote');
      }
      case 'request': {
        const r = T.book(this.quoteFor);
        if (r === 'ok') return this.go('kerbRide', true);
        this.note = { wanted: 'No driver will pick you up with the police after you.', busy: 'You already have a ride booked.', place: 'Book from the street, not from a car or a building.', cash: 'Not enough cash for this ride.', road: 'There\'s no road here for a car to pull up on. Walk to a street.', none: 'No drivers nearby right now. Try again in a moment.' }[r] || 'Couldn\'t book that.';
        return this.render(true);
      }
      case 'cancel': T.cancel('Kerb ride cancelled'); return this.go('home', true);
      case 'skip': T.skip(); if (this.screen !== 'kerbDone') this.toggle(false); return;   // (the receipt comes up when you're there)
      case 'stop': T.stopHere(); return this.render(true);
      case 'done': this.receipt = null; return this.go('home', true);
      case 'dmode': if (G.drone) { G.drone.mode = arg; G.drone.yawWant = G.drone.yaw; } return this.render(true);
      case 'dcam': if (G.drone) G.drone.cam = arg; return this.render(true);
      case 'lake': { const L = (G.fishing?.index || []).find(l => l.id === arg); if (L) { const x = L.peg1?.x ?? L.x, z = L.peg1?.z ?? L.z; G.hud.nav.set({ x, z, name: L.name }); G.hud.toast?.(`Route set: ${L.name}, ${L.place}`); this.toggle(false); } return; }
      case 'race': { const v = G.racing?.find?.(arg); if (v) { const x = v.X[v.start], z = v.Z[v.start]; G.hud.nav.set({ x, z, name: v.name + ' (start)' }); G.hud.toast?.(`Route set: ${v.name} · ${distanceLabel(Math.hypot(x - G.brothers.me.x, z - G.brothers.me.z))}`); this.toggle(false); } return; }
      // the Races app (racing.js): straight to a race's grid; your own race set out on the atlas; the car you're given on foot
      case 'droneRace': this.toggle(false); G.droneRace?.start(arg); return;
      case 'raceGo': this.toggle(false); G.racing?.quickStart(arg, this.raceCar); return;
      case 'raceNew': this.toggle(false); G.racing?.openEditor(); return;
      // (v0.98) karting (karting.js): straight into a kart, or the way there
      case 'kartGo': this.toggle(false); G.karting?.quick(arg); return;
      // (v1.7.16) the Grand Prix: straight onto the grid in an F1 car, or the way to the circuit's gate on Forest Road
      case 'gpGo': this.toggle(false); G.circuit?.quick(); return;
      case 'gpNav': { const c = G.circuit; if (c) { G.hud.nav.set({ x: c.gate.x, z: c.gate.z, name: 'Silverstone Circuit' }); G.hud.toast?.(`Route set: Silverstone Circuit · ${distanceLabel(Math.hypot(c.gate.x - G.brothers.me.x, c.gate.z - G.brothers.me.z))}`, 2.5); } this.toggle(false); return; }
      case 'kartNav': { const k = G.karting?.byId.get(arg); if (k) { G.hud.nav.set({ x: k.doorX, z: k.doorZ, name: 'Apex Karting · ' + k.name }); G.hud.toast?.(`Route set: Apex Karting · ${k.name} · ${distanceLabel(Math.hypot(k.doorX - G.brothers.me.x, k.doorZ - G.brothers.me.z))}`); this.toggle(false); } return; }
      case 'raceDel': G.racing?.deleteCustom(arg); return this.render(true);
      case 'raceCar': this.raceCar = arg; return this.render(true);
      case 'raceTab': this.raceTab = arg; return this.render(true);
      // (v1.4.3) what's left on the streets in a race: traffic and people, off or light (racing.js raceOptions)
      case 'raceOpt': { const [k, v] = String(arg).split(':'); setRaceOption(k, v); return this.render(true); }
      case 'craftPaint': this.toggle(false); G.craftPaint?.open(arg); return;
      case 'estate': G.estate?.phoneAct(arg); if (this.open) this.render(true); return;   // (v1.6.8: Sonning House: the gate, the garage door, buying it)
      case 'homes': G.buyableHomes?.phoneAct(arg); if (this.open) this.render(true); return;   // (v1.8.1: 28 Berkshire & Coastal buyable homes)
      case 'garagekey': G.houseGarages?.phoneAct(arg); if (this.open) this.render(true); return;   // (v1.7.15: the Garages app, the fobs you've got: houseGarages.js)
      case 'call': this.toggle(false); (arg === 'mick' ? G.mick : arg === 'trevor' ? G.trevor : null)?.dial?.(); return;   // (v1.7.15: ring someone: calls.js)
      case 'orders': G.carOrders?.phoneAct(arg); if (this.open) this.render(true); return;
      case 'royale': G.royale?.phoneAct(arg); if (this.open) this.render(true); return;   // (v1.7.22: Drop Zone: royale.js)   // (v1.7.14: Dex's orders: carOrders.js)
      case 'deposit': {
        const me = G.brothers.me, amt = Math.min(Math.max(0, +arg || 0), Math.floor(cash(me)));
        if (amt > 0 && !(G.wanted?.level > 0) && !G.heist?.active) { me.cash = Math.round((cash(me) - amt) * 100) / 100; me.bank = Math.round(((me.bank || 0) + amt) * 100) / 100; G.save?.now?.(); G.haptics?.tick?.(); this.note = `Paid in ${money(amt)}`; return this.render(true); }
        return;
      }
      case 'route': { const t = G.techShop?.nearest?.(); if (t) { G.hud.nav.set({ x: t.x, z: t.z, name: t.name }); G.hud.toast?.(`Route set: ${t.name} · ${distanceLabel(t.d)}`); this.toggle(false); } return; }
    }
  }
  home() { const h = (this.G.interiors?.sites || []).find(s => s.brothersHome); return h && { x: h.dx ?? h.x, z: h.dz ?? h.z, name: 'Home (' + (h.title || h.name || 'Woodley') + ')' }; }
  // a ride finished (taxis.js): the receipt
  arrived(J, paid) { this.receipt = { to: J.dest?.name || 'your stop', paid, driver: J.driver, kind: J.kind }; if (this.open || J.kind === 'kerb') { this.el.hidden = false; this.go('kerbDone', true); } }
  // ---------------------------------------------------------------- screens
  render(force = false) {
    let html = this['s_' + this.screen]?.() ?? this.s_home();
    if (!force && html === this.last) return;
    this.last = html;
    const focused = document.activeElement && this.el.contains(document.activeElement) ? document.activeElement.dataset.act + '|' + document.activeElement.dataset.arg : null;
    // (v1.7.9) every app screen has the bar along the top: back, and the title once the large one's scrolled away
    const home = this.screen === 'home', title = (html.match(/class="phApp-head[^"]*"><b>([^<]*)/) || [])[1] || '';
    if (!home) html = `<div class="phTop"><button class="phBack" data-act="back">${NAV.back}<span>${this.stack.length ? 'Back' : 'Close'}</span></button><b>${title}</b></div>` + html;
    const fresh = this.shown !== this.screen; this.shown = this.screen;
    this.body.dataset.app = APP_OF(this.screen);
    this.el.classList.toggle('onHome', home);
    this.body.innerHTML = html;
    if (fresh) { this.body.scrollTop = 0; this.el.classList.remove('scrolled'); this.body.classList.remove('phIn'); void this.body.offsetWidth; this.body.classList.add('phIn'); }
    // keep the controller's place (or start on the first button of a new screen)
    const again = focused && [...this.body.querySelectorAll('button')].find(b => b.dataset.act + '|' + b.dataset.arg === focused);
    if (again) again.focus({ preventScroll: true });
    if (this.screen === 'races') this.filter();
    if (force) this.note = null;
  }
  // the races search: rows hidden as you type, not the screen drawn again (the box keeps its place and the keyboard)
  filter() {
    const q = (this.q || '').trim().toLowerCase(), B = this.body;
    let any = false;
    for (const sec of B.querySelectorAll('.phSec')) {
      let n = 0;
      for (const c of sec.querySelectorAll('[data-name]')) { const on = !q || c.dataset.name.includes(q); c.hidden = !on; if (on) n++; }
      sec.hidden = !n; if (n) any = true;
    }
    const e = B.querySelector('.phEmpty'); if (e) { e.hidden = any; const sp = e.querySelector('span'); if (sp) sp.textContent = q; }
  }
  s_local(){ return this.G.localJobs.screen(); }
  s_home() {
    const G = this.G, me = G.brothers.me, job = G.taxis?.job, radio = !!G.radio?.device?.(), h = G.world.hours();
    const time = String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0');
    const W = G.world, wx = { clear: 'Sunny', broken: 'Partly cloudy', overcast: 'Cloudy', drizzle: 'Drizzle', rain: 'Rain', mist: 'Mist', clearing: 'Clearing', storm: 'Thunderstorms', snow: 'Snow', fog: 'Fog' }[W.stateName?.()] || 'Fair';
    // (snow falling or lying holds it near freezing)
    const cold = Math.max(W.cur?.snow || 0, W.s?.snowCover || 0);
    const temp = Math.round((9 + Math.max(0, W.sunIntensity || 0.5) * 9 - (W.cur?.rain || 0) * 3) * (1 - cold) + cold * (W.cur?.snow > 0.3 ? 0 : 2));
    const app = (k, arg, ico, label, dock) => `<button class="phApp ${k}" data-act="app" data-arg="${arg}"><i>${ico}</i>${dock ? (/ride/.test(label) ? '<b class="phBadgeN">1</b>' : '') : `<span>${label}</span>`}</button>`;
    // (v1.7.9) the home screen of a phone now: a weather widget and a wallet one, the apps in a grid of four with names,
    // and the four you use most along the dock
    return `<div class="phHome"><div class="phWidgets"><div class="phWidget wx"><small>${esc(G.districtName?.(me.x, me.z) || 'Berkshire')}</small><b>${temp}°</b><span>${wx}</span></div>
      <div class="phWidget wal"><small>${esc(me.short || 'Wallet')}</small><b>${money(cash(me))}</b><span>${me.bank ? 'Bank ' + money(me.bank) : esc(PHONE_MODEL)}</span></div></div>
      <div class="phApps">
        ${app('local','local','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V4h8v3M3 12h18M12 11v4"/></svg>',G.localJobs.job?'On job':'Local Jobs')}
        ${app('drone', 'drone', ICONS.drone, 'Drone')}${app('estate', 'estate', ICONS.estate, G.estate?.owned ? 'Home' : 'Sonning')}${app('homes', 'estate', ICONS.estate, 'Homes')}
        ${app('tech', 'tech', ICONS.tech, 'TechZone')}${app('angler', 'angler', ICONS.angler, 'Angler')}
        ${G.calls?.contacts?.().length ? app('contacts', 'contacts', ICONS.contacts, 'Contacts') : ''}${Object.keys(me.garageFobs || {}).length || G.carOrders?.active?.kind === 'garage' ? app('garagekey', 'garagekey', ICONS.garagekey, 'Garages') : ''}${app('orders', 'orders', ICONS.orders, 'Orders')}${app('royale', 'royale', ICONS.royale, 'Drop Zone')}${G.secrets?.count?.() || G.secrets?.S?.texts?.length || G.secrets?.S?.gnomes?.length ? app('secrets', 'secrets', ICONS.secrets, 'Secrets') : ''}
        ${app('paint', 'paint', ICONS.paint, 'Respray')}${radio ? app('radio', 'radio', ICONS.radio, 'Radio') : ''}
      </div>
      <div class="phDots"><i class="on"></i><i></i></div>
      <div class="phDock">${app('kerb', 'kerb', ICONS.kerb, job ? 'Kerb · your ride' : 'Kerb', 1)}${app('atlas', 'map', ICONS.map, 'Road Atlas', 1)}${app('races', 'races', ICONS.race, 'Races', 1)}${app('bank', 'bank', ICONS.bank, 'Bank', 1)}</div></div>`;
  }
  // the drone: fly it from here (the phone becomes its screen and sticks), its state, its settings
  s_drone() {
    const G = this.G, me = G.brothers.me, D = G.drone, k = D?.kit?.(me);
    if (!k) return `<div class="phApp-head drone"><b>Kestrel Fly</b><span>No drone paired</span></div>
      <div class="phQuote"><strong>Kestrel T3</strong><p class="phLine">A camera drone with a thermal camera: 4K and infrared, 31 minutes in the air, 15 km of video link. On sale at TechZone, in every town.</p>
      <button class="phGo" data-act="route">Directions to TechZone</button></div>`;
    const why = D.canDeploy(), up = Object.keys(k.upgrades || {});
    const NAMES = { battery: 'High-capacity battery', guards: 'Propeller guards', range: 'Range extender' };
    return `<div class="phApp-head drone"><b>Kestrel Fly</b><span>Kestrel T3 · paired</span></div>
      <div class="phQuote"><div class="phFacts"><span>Battery 100%</span><span>Spare props ${Math.max(0, k.props ?? 0)}</span></div>
      ${up.length ? `<p class="phLine">${up.map(u => NAMES[u] || u).join(' · ')}</p>` : ''}
      <small>Flight mode</small><div class="phSeg">${['CINE', 'NORMAL', 'SPORT', 'MANUAL'].map(m => `<button data-act="dmode" data-arg="${m}" class="${D.mode === m ? 'on' : ''}">${m[0] + m.slice(1).toLowerCase()}</button>`).join('')}</div>
      <small>Camera</small><div class="phSeg">${[['normal', 'Visible'], ['thermal', 'Thermal'], ['ironbow', 'Ironbow']].map(([c, n]) => `<button data-act="dcam" data-arg="${c}" class="${D.cam === c ? 'on' : ''}">${n}</button>`).join('')}</div>
      ${why ? `<p class="phNote warn">${esc(why)}</p>` : ''}
      <button class="phGo" data-act="app" data-arg="fly" ${why ? 'disabled' : ''}>Fly</button>
      <small>Drone races · you against four AI drones, gates in the sky through the streets</small>
      ${(G.droneRace?.courses() || []).map(c => { const b = (me.droneRaces || {})[c.id]?.best; return `<div class="phRace"><b>${esc(c.name)}</b><span>${c.kind === 'circuit' ? c.laps + ' laps' : 'Sprint to ' + esc(c.to || '')}${b ? ' · best ' + Math.floor(b / 60) + ':' + String((b % 60).toFixed(1)).padStart(4, '0') : ''}</span><button class="phGo make" data-act="droneRace" data-arg="${c.id}" ${why && why !== 'Already flying' ? 'disabled' : ''}>Race</button></div>`; }).join('')}
      <p class="phNote">Left thumb: climb and turn. Right thumb: fly. Pad: left stick climb / turn, right stick fly, Cross take off / land, Square camera, Circle home, L1 / R1 mode.</p></div>`;
  }
  // (v1.7.14) Dex's orders (carOrders.js) and (v1.7.15) the Garages app, your fobs (houseGarages.js)
  s_royale() { return this.G.royale?.phone() ?? '<div class="phApp-head royale"><b>Drop Zone</b><span>Not available</span></div>'; }   // (v1.7.22: the battle royale, royale.js)
  s_orders() { return this.G.carOrders?.phone() ?? '<div class="phApp-head orders"><b>Orders</b><span>Not available</span></div>'; }
  s_secrets() { return this.G.secrets?.phone() ?? '<div class="phApp-head secrets"><b>Secrets</b><span>Not available</span></div>'; }
  s_garagekey() { return this.G.houseGarages?.phone() ?? '<div class="phApp-head garagekey"><b>Garages</b><span>Not available</span></div>'; }
  // (v1.7.15) the people you work for (calls.js): ring them from here
  s_contacts() {
    const G = this.G, C = G.calls, list = C?.contacts?.() || [];
    const what = { mick: G.mick?.job?.() ? 'You’ve his car to deliver' : 'Garage jobs · ask if he’s got one today', trevor: G.trevor?.status?.() || 'Container jobs · ask if one’s ready today' };
    return `<div class="phApp-head contacts"><b>Contacts</b><span>${list.length} contact${list.length === 1 ? '' : 's'}</span></div>
      ${list.length ? `<div class="phList">${list.map(k => { const P = CONTACTS[k]; return `<button class="phRow" data-act="call" data-arg="${k}"><span>${esc(P.name)}<small>${esc(what[k] || P.sub)}</small></span><em>${CALL_ICON}</em></button>`; }).join('')}</div>` : '<p class="phNote">Nobody yet. People who want work doing will ring you.</p>'}
      <p class="phNote">Tap a name to ring them.</p>`;
  }
  // (v1.6.8) Sonning House (sonning.js): the gate and the garage door from here, or buying it
  s_estate() { return this.G.estate?.ready ? this.G.estate.phone() : '<div class="phApp-head estate"><b>Sonning House</b><span>Loading…</span></div>'; }
  s_homes() { return this.G.buyableHomes ? this.G.buyableHomes.phone() : '<div class="phApp-head estate"><b>Homes</b><span>Loading…</span></div>'; }
  s_tech() {
    const G = this.G, t = G.techShop?.nearest?.();
    return `<div class="phApp-head tech"><b>TechZone</b><span>Gadgets · accessories · drones</span></div>
      <div class="phQuote">${t ? `<small>Nearest store</small><strong>${esc(t.name)}</strong><div class="phFacts"><span>${distanceLabel(t.d)}</span><span>open 9–8</span></div>
      <button class="phGo" data-act="route">Get directions</button>` : '<p class="phNote">No store found.</p>'}
      <p class="phLine">Drones, spare batteries and props, guards, range extenders and more, in every town.</p></div>`;
  }
  // the angler's app: your best fish of each kind, the latest catches, what's in the tackle box, and the lakes
  s_angler() {
    const G = this.G, me = G.brothers.me, k = me.items?.fishing, lakes = G.fishing?.index || [];
    const NAMES = { roach: 'Roach', rudd: 'Rudd', perch: 'Perch', bream: 'Bream', tench: 'Tench', common: 'Common carp', mirror: 'Mirror carp', pike: 'Pike' };
    const lb = w => { let p = Math.floor(w), o = Math.round((w - p) * 16); if (o === 16) { p++; o = 0; } return p ? `${p} lb ${o} oz` : `${o} oz`; };
    const LAKE = Object.fromEntries(lakes.map(l => [l.id, l.name]));
    const pbs = k ? Object.entries(k.pb || {}).sort((a, b) => b[1] - a[1]) : [];
    const rods = k ? Object.keys(k.rods || {}).map(r => ({ float: 'Float rod', carp: 'Carp rod', lure: 'Lure rod' }[r])).join(' · ') : '';
    return `<div class="phApp-head angler"><b>Angler</b><span>${k?.stats ? `${k.stats.fish} fish · ${lb(k.stats.weight)} in all` : 'Your catches'}</span></div>
      <div class="phQuote">${!k || !rods ? '<p class="phLine">No rod yet: TechZone sells float, carp and lure rods, rigged and ready, with bait, hooks, floats and nets.</p>' : `<p class="phLine">${esc(rods)}${k.net ? ' · landing net' : ''}${k.mat ? ' · mat' : ''}${k.catapult ? ' · catapult' : ''}</p>
      <div class="phFacts"><span>Hooks ${k.tackle?.hooks || 0} · floats ${k.tackle?.floats || 0}</span><span>Hair rigs ${k.tackle?.hairrigs || 0} · leads ${k.tackle?.leads || 0}</span></div>
      <div class="phFacts"><span>Maggots ${k.bait?.maggots || 0} · corn ${k.bait?.corn || 0}</span><span>Boilies ${k.bait?.boilies || 0} · worms ${k.bait?.worms || 0}</span></div>`}
      ${pbs.length ? `<small>Personal bests</small><div class="phList">${pbs.map(([s, w]) => `<div class="phRow"><span>${esc(NAMES[s] || s)}</span><b>${lb(w)}</b></div>`).join('')}</div>` : ''}
      ${k?.log?.length ? `<small>Latest catches</small><div class="phList">${k.log.slice(0, 8).map(c => `<div class="phRow dim"><span>${esc(NAMES[c.s] || c.s)} · ${esc(LAKE[c.lake] || c.lake)} peg ${c.peg}</span><b>${lb(c.lb)}</b></div>`).join('')}</div>` : ''}
      </div>
      <h4 class="phH">Fishing lakes</h4><div class="phList">${lakes.map(l => `<button class="phRow" data-act="lake" data-arg="${l.id}"><span>${esc(l.name)}<small>${esc(l.place)}</small></span><em>${NAV.pin}</em></button>`).join('')}</div>`;
  }
  // the street races (racing.js): each venue's length, prize and your record there, and the way to its start.
  // (v1.7.9) a search box and a row of filters along the top, the settings a screen of their own
  s_races() {
    const G = this.G, me = G.brothers.me, RC = G.racing, V = RC?.venues || [], C = RC?.custom || [], rec = me.races || {};
    const t = s => { if (s == null) return '—'; const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`; };
    const wins = Object.values(rec).reduce((a, r) => a + (r.wins || 0), 0), inCar = !!G.brothers.vehicleOf(me);
    const tab = this.raceTab || 'all', O = raceOptions();
    const key = v => G.racing?.key ? G.racing.key(v) : v.id;
    const card = (v, kind, own) => {
      const r = rec[v.id];
      const meta = `${v.loop ? v.laps + ' laps · ' : ''}${v.type === 'drag' ? '402 m' : v.type === 'p2p' ? (v.crow / 1000).toFixed(1) + ' km away' : (v.total / 1000).toFixed(1) + ' km'}${v.medals ? ` · gold ${t(v.medals.gold)}` : v.prize ? ` · £${v.prize.toLocaleString()}` : ''}`;
      return `<div class="phCard" data-name="${esc((v.name + ' ' + (v.town || '') + ' ' + kind).toLowerCase())}"><i class="phBadge ${kind}">${RACE_BADGE[kind] || ''}</i>
        <div class="phCardT"><b>${esc(v.name)}</b><small>${meta}</small></div><em>${r?.best ? t(r.best) : ''}${r?.wins ? `<small>${r.wins} win${r.wins === 1 ? '' : 's'}</small>` : ''}</em>
        <div class="phCardA"><button class="phPill" data-act="raceGo" data-arg="${key(v)}">${NAV.play}Race</button>${own ? `<button class="phPill tint" data-act="raceDel" data-arg="${v.id}">Delete</button>` : `<button class="phPill tint" data-act="race" data-arg="${key(v)}">${NAV.pin}Route</button>`}</div></div>`;
    };
    const SECS = [];
    if (C.length) SECS.push(['mine', 'Your races', C.map(v => card(v, 'mine', true))]);
    for (const [k, title] of [['circuit', 'Circuits'], ['sprint', 'Sprints'], ['p2p', 'A to B · any roads you like'], ['drag', 'Drag · the quarter mile'], ['timeattack', 'Time attack · against the clock']]) {
      const list = [...V, ...(RC?.events || [])].filter(v => RC.typeOf(v) === k);
      if (list.length) SECS.push([k, title, list.map(v => card(v, k))]);
    }
    if (G.karting) SECS.push(['kart', 'Karting · Apex Karting', G.karting.list().map(k => { const r = rec['kart-' + k.id]; return `<div class="phCard" data-name="${esc((k.name + ' ' + k.town + ' karting kart').toLowerCase())}"><i class="phBadge kart">${RACE_BADGE.kart}</i>
        <div class="phCardT"><b>${esc(k.name)}</b><small>${k.indoor ? 'Indoor' : 'Outdoor'} · ${esc(k.town)} · ${Math.round(k.length)} m · £${k.price}</small></div><em>${r?.lap ? r.lap.toFixed(2) + 's' : ''}</em>
        <div class="phCardA"><button class="phPill" data-act="kartGo" data-arg="${k.id}">${NAV.play}Race</button><button class="phPill tint" data-act="kartNav" data-arg="${k.id}">${NAV.pin}Route</button></div></div>`; })]);
    // (v1.7.16) the Grand Prix at Silverstone Circuit (circuit.js): five laps in F1 cars
    if (G.circuit) SECS.unshift(['gp', 'Grand Prix · Silverstone', G.circuit.list().map(k => { const r = rec[k.id]; return `<div class="phCard" data-name="${esc((k.name + ' silverstone grand prix f1 formula one').toLowerCase())}"><i class="phBadge gp">${RACE_BADGE.gp}</i>
        <div class="phCardT"><b>Silverstone Grand Prix</b><small>${k.laps} laps · ${(k.length / 1000).toFixed(2)} km a lap · F1 cars · £${k.prize.toLocaleString()} to win</small></div><em>${r?.best ? t(r.best) : ''}${r?.wins ? `<small>${r.wins} win${r.wins === 1 ? '' : 's'}</small>` : ''}</em>
        <div class="phCardA"><button class="phPill" data-act="gpGo" data-arg="${k.id}">${NAV.play}Race</button><button class="phPill tint" data-act="gpNav" data-arg="${k.id}">${NAV.pin}Route</button></div></div>`; })]);
    if ((G.motocross?.venues || []).length) SECS.push(['mx', 'Motocross · you\'re given a bike', G.motocross.venues.map(v => card(v, 'mx'))]);
    const TABS = [['all', 'All'], ...SECS.map(([k]) => [k, { mine: 'Yours', circuit: 'Circuits', sprint: 'Sprints', p2p: 'A to B', drag: 'Drag', timeattack: 'Time attack', kart: 'Karting', mx: 'Motocross', gp: 'Grand Prix' }[k]])];
    const shown = SECS.filter(([k]) => tab === 'all' || tab === k);
    const carName = (RACE_CARS.find(([k]) => k === this.raceCar) || [])[1] || '911';
    return `<div class="phApp-head races"><b>Races</b><span>${wins ? `${wins} win${wins === 1 ? '' : 's'}` : 'Street racing'}</span></div>
      <label class="phSearch">${NAV.search}<input type="search" placeholder="Search races and towns" value="${esc(this.q || '')}" enterkeyhint="search" autocomplete="off" spellcheck="false"></label>
      <div class="phChips">${TABS.map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-act="raceTab" data-arg="${k}">${n}</button>`).join('')}</div>
      <div class="phGroup"><button class="phRow" data-act="raceNew"><i class="phIco ac">${NAV.plus}</i><span>Create a race on the map</span><em>${NAV.chev}</em></button>
        <button class="phRow" data-act="app" data-arg="raceSettings"><i class="phIco grey">${NAV.gear}</i><span>Race settings<small>Traffic ${O.traffic === 'off' ? 'off' : 'light'} · people ${O.people === 'off' ? 'off' : 'a few'}${inCar ? '' : ' · on foot: ' + carName}</small></span><em>${NAV.chev}</em></button></div>
      ${shown.map(([k, title, cards]) => `<div class="phSec"><h4>${title}</h4><div class="phCards">${cards.join('')}</div></div>`).join('')}
      <p class="phEmpty" hidden>No races match “<span></span>”</p>
      <p class="phNote">Race now puts you on the grid${inCar ? ' in this car' : ''}. The streets are cleared while you race (the police too); everything's back when it's over.</p>`;
  }
  s_raceSettings() {
    const O = raceOptions(), inCar = !!this.G.brothers.vehicleOf(this.G.brothers.me);
    this.raceCar ||= 'porsche911';
    const seg = (k, label) => `<h4>${label}</h4><div class="phSeg">${[['off', 'None'], ['light', 'A few']].map(([v, n]) => `<button class="${O[k] === v ? 'on' : ''}" data-act="raceOpt" data-arg="${k}:${v}">${n}</button>`).join('')}</div>`;
    return `<div class="phApp-head races"><b>Race settings</b><span>For every race you start</span></div><div class="phQuote">
      ${seg('traffic', 'Traffic in street races')}${seg('people', 'People on the pavements')}
      <h4>On foot? You're given</h4><div class="phChips wrap">${RACE_CARS.map(([k, n]) => `<button class="${this.raceCar === k ? 'on' : ''}" data-act="raceCar" data-arg="${k}">${n}</button>`).join('')}</div>
      ${inCar ? '<p class="phNote">You\'re in a car: you race in this one.</p>' : ''}</div>`;
  }
  // (v1.5.5) Respray (craftPaint.js): every car colour, for your aircraft and the boats; a mobile sprayer comes to it
  s_paint() {
    const C = this.G.craftPaint; if (!C) return '';
    const sw = h => h == null ? '<i class="phSw fac"></i>' : `<i class="phSw" style="background:#${h.toString(16).padStart(6, '0')}"></i>`;
    return `<div class="phApp-head paint"><b>Respray</b><span>Aircraft and boats · mobile paint crew</span></div>
      <div class="phQuote">${C.list().map(k => `<div class="phRace">${sw(C.colour(k))}<b>${esc(CRAFT_NAMES[k])}</b><span>${esc(paintName(C.colour(k)))} · £${PAINT_PRICE[k].toLocaleString('en-GB')}</span><button class="phGo make" data-act="craftPaint" data-arg="${k}">Paint</button></div>`).join('')}
      <p class="phNote">Buy an aircraft at Loddon Vale Airfield and it's here too. The car colours are all here, the metals included.</p></div>`;
  }
  // (v1.7.8) County Bank: what's on you and what's in the bank, and paying cash in from anywhere (die with it on you and
  // half of it's gone: wanted.js respawn). Not with the police after you, nor in the middle of a bank job (heist.js);
  // drawing it out is at a cash machine or a bank's counter
  s_bank() {
    const G = this.G, a = G.brothers.me, rides = G.taxis?.history || [], c = Math.floor(cash(a)), b = a.bank || 0;
    const block = G.wanted?.level > 0 ? 'The app won’t take a deposit while the police are after you.' : G.heist?.active ? 'Not from inside a bank job.' : '';
    const btn = (amt, label) => `<button class="phGo${amt === c ? '' : ' ghost'}" data-act="deposit" data-arg="${amt}" ${block || amt <= 0 || amt > c ? 'disabled' : ''}>${label}</button>`;
    return `<div class="phApp-head bank"><b>County Bank</b><span>Pay in your cash</span></div>
      <div class="phBal"><small>Current account</small><b>${money(b)}</b><span>Cash on you · ${money(cash(a))}</span></div>
      <div class="phQuote">${this.note ? `<p class="phNote">${esc(this.note)}</p>` : ''}${block ? `<p class="phNote warn">${block}</p>` : ''}
      ${btn(c, `Pay in everything · ${money(c)}`)}${c >= 500 ? btn(500, 'Pay in £500') : ''}${c >= 1000 ? btn(1000, 'Pay in £1,000') : ''}${c >= 5000 ? btn(5000, 'Pay in £5,000') : ''}
      <p class="phNote">Cash in the bank is safe. Die with it on you and you lose half of it, and everything you’re carrying. Draw it out at a cash machine.</p></div>
      ${rides.length ? '<h4 class="phH">Recent</h4>' : ''}<div class="phList">${rides.slice(-4).reverse().map(r => `<div class="phRow dim"><span>Kerb · ${esc(r.to || 'ride')}</span><b>−${money(r.fare)}</b></div>`).join('')}</div>`;
  }
  // Kerb: where to?
  s_kerbWhere() {
    const G = this.G, pin = G.hud.nav?.pin, home = this.home(), job = G.taxis?.job;
    const title = job?.stage === 'riding' ? 'Where to? <small>tell the driver</small>' : 'Where to?';
    return `<div class="phApp-head kerb"><b>Kerb</b><span>${title}</span></div><div class="phList">
      ${pin ? `<button class="phRow" data-act="place" data-arg="pin"><span>📍 ${esc(pin.name)}</span><em>waypoint</em></button>` : ''}
      ${home ? `<button class="phRow" data-act="place" data-arg="home"><span>🏠 Home</span><em>Woodley</em></button>` : ''}
      ${KINDS.filter(k => G.hud.placeCategories?.[k]).map(k => `<button class="phRow" data-act="kind" data-arg="${esc(k)}"><span>${esc(k)}</span><em>›</em></button>`).join('')}</div>`;
  }
  s_kerbPlaces() {
    return `<div class="phApp-head kerb"><b>Kerb</b><span>${esc(this.kind)}</span></div><div class="phList">
      ${this.places.length ? this.places.map((p, i) => `<button class="phRow" data-act="place" data-arg="${i}"><span>${esc(p.name)}</span><em>${distanceLabel(p.distance)}</em></button>`).join('') : '<p class="phNote">Nothing of that kind nearby.</p>'}</div>`;
  }
  s_kerbQuote() {
    const G = this.G, q = this.quoteFor, me = G.brothers.me, have = cash(me);
    if (!q) return `<div class="phApp-head kerb"><b>Kerb</b><span>${esc(this.pick?.name)}</span></div><p class="phNote">Kerb can't get you there by road from here.</p>`;
    const short = have + 1e-6 < q.fare;
    return `<div class="phApp-head kerb"><b>Kerb</b><span>Your ride</span></div>
      <div class="phQuote"><small>To</small><strong>${esc(q.dest.name)}</strong><div class="phFacts"><span>${q.distance}</span><span>about ${q.mins} min</span></div>
      <div class="phFare">${money(q.fare)}<small>paid in cash at the end · you have ${money(have)}</small></div>
      ${this.note ? `<p class="phNote warn">${esc(this.note)}</p>` : ''}
      <button class="phGo" data-act="request" ${short ? 'disabled' : ''}>${short ? 'Not enough cash' : 'Request Kerb'}</button></div>`;
  }
  s_kerbRide() {
    const G = this.G, T = G.taxis, J = T.job, st = T.status();
    if (!J) return this.s_kerbDone();
    const who = J.kind === 'kerb' ? `<div class="phDriver"><b>${esc(J.driver)}</b><span>${esc(J.car)}</span><code>${esc(J.plate)}</code></div>` : '<div class="phDriver"><b>Taxi</b><span>hackney carriage</span></div>';
    let line, buttons;
    if (st.stage === 'coming') { line = `On the way to you · <b>${st.eta} min</b> · ${distanceLabel(st.metres)}`; buttons = '<button class="phGo ghost" data-act="cancel">Cancel ride</button>'; }
    else if (st.stage === 'waiting') { line = `<b>Here</b> · ${distanceLabel(st.metres)} away · get in the back`; buttons = '<button class="phGo ghost" data-act="cancel">Cancel ride</button>'; }
    else if (!J.dest) { line = 'Where to?'; buttons = '<button class="phGo" data-act="app" data-arg="kerbWhere">Choose a destination</button>'; }
    else { line = `To <b>${esc(J.dest.name)}</b> · ${st.eta} min · ${money(J.fare)}`; buttons = `<button class="phGo" data-act="skip">Skip the journey</button><button class="phGo ghost" data-act="stop">Stop here</button>`; }
    return `<div class="phApp-head kerb"><b>Kerb</b><span>${J.kind === 'kerb' ? 'Your ride' : 'Taxi'}</span></div><div class="phQuote">${who}<p class="phLine">${line}</p>${buttons}</div>`;
  }
  s_kerbDone() {
    const r = this.receipt;
    if (!r) return this.s_home();
    return `<div class="phApp-head kerb"><b>Kerb</b><span>Thanks for riding</span></div><div class="phQuote"><small>You've arrived at</small><strong>${esc(r.to)}</strong>
      <div class="phFare">${money(r.paid)}<small>paid${r.driver && r.kind === 'kerb' ? ' · your driver was ' + esc(r.driver) : ''}</small></div><div class="phStars">★★★★★</div>
      <button class="phGo" data-act="done">Done</button></div>`;
  }
  // per frame: the clock, and the ride screens kept up to date
  update(dt) {
    const G = this.G, I = G.input;
    if (I.consume('phone')) this.toggle();
    if (!this.open) return;
    if ((this._t = (this._t || 0) - dt) > 0) return;
    this._t = 0.5;
    const h = G.world.hours(), t = String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0');
    const tm = this.el.querySelector('.phTime'); if (tm.textContent !== t) tm.textContent = t;
    const bt = this.el.querySelector('.phBatt'); if (bt) bt.dataset.p = '87';
    if (this.screen === 'local' || this.screen === 'kerbRide' || this.screen === 'home' || this.screen === 'bank' || this.screen === 'drone') this.render();
  }
}
