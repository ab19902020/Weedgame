// (v0.97) The Road Atlas's controls (hud.js draws the map with mapView.js; this is how you drive it):
//  * Moving about: drag, with a fling that glides to a stop; pinch to zoom about your fingers (and pan with them);
//    the mouse wheel and double-tap zoom about the point under them, smoothly; the zoom buttons, Locate, Island and
//    finding a place glide there rather than jump.
//  * Picking things: every place the game has (mapBlips.js) is on the map as an icon, never piled on top of another
//    (the more important wins and shows how many it hides; tap it to zoom in on them). Tap or click an icon for its
//    card: what it is, where, how far, and what you can do there (set a waypoint, start the race, fly the drone race).
//    Tap the ground for a card about that spot. Press and hold (or right-click) to drop a waypoint straight away.
//  * A controller drives a cursor (left stick) that slows and pulls onto icons as it passes, with the card coming up
//    for whatever it's on; Cross sets or removes the waypoint, Square does the place's action, L2/R2 zoom about the
//    cursor, the right stick pans, the D-pad walks the legend (up/down) and its places (left/right, nearest first),
//    Triangle finds you, R3 shows or hides the category, the touchpad opens and closes the legend.
//  * The keyboard: arrows or WASD move, + and - zoom, Enter sets the waypoint, F the action, [ and ] the legend's
//    places, L the legend, C finds you, Esc closes.
//  * The legend: every category with its icon and how many there are, each one shown or hidden (remembered), and a
//    tap on its name to go to the nearest one, then the next.
import { CATS, CAT, staticBlips, liveBlips, declutter, zoomAbout, pick } from './mapBlips.js';
import { siteIcon } from './mapView.js';
import { distanceLabel } from './navigation.js';

const B = { X: 0, O: 1, SQ: 2, TRI: 3, L1: 4, R1: 5, L2: 6, R2: 7, SHARE: 8, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15, PAD: 17 };
const HID = 'greenCounty.mapHidden', LEG = 'greenCounty.mapLegend';
const load = k => { try { const v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };
const esc = s => String(s ?? '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
// the county's extent (the view's centre is kept within it, with a margin)
const BOUNDS = { x0: -17500, x1: 13500, z0: -10500, z1: 7500 };
const MIN_S = 0.018, MAX_S = 3;
const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 5.6A10 10 0 0 1 12 5.5c6.4 0 10 6.5 10 6.5a17 17 0 0 1-3 3.7M6.6 6.6C3.8 8.4 2 12 2 12s3.6 6.5 10 6.5a9.6 9.6 0 0 0 4.5-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
const HINT = {
  touch: 'Tap a place for details · press and hold to set a waypoint · pinch to zoom',
  mouse: 'Click a place for details · right-click to set a waypoint · scroll to zoom · drag to move',
  pad: 'Left stick: cursor · ✕ waypoint · ▢ action · L2/R2 zoom · D-pad: legend · △ find me',
  keys: 'Arrows/WASD move · +/− zoom · Enter waypoint · F action · [ ] next place · L legend · C find me',
};

const MINI_NEAR = 28;   // (how close a place has to be to come up on the minimap, metres)
export class AtlasUI {
  constructor(hud) {
    this.H = hud; this.G = hud.G;
    this.hidden = new Set(load(HID) ?? ['bus']);
    this.legendOpen = load(LEG) ?? (typeof innerWidth === 'number' && innerWidth >= 1000);
    this.cache = []; this.cacheT = -1e9; this.drawn = []; this.labelBoxes = [];
    this.sel = null; this.hover = null; this.cursor = null; this.mode = 'touch';
    this.goal = null; this.fling = null; this.keys = new Set(); this.findIdx = {}; this.legCat = 'races'; this.hiddenVer = 0;
    this.map = hud.el('map'); this.cv = hud.el('mapC');
    this.legend = hud.el('mLegend'); this.card = hud.el('mCard');
    this.buildLegend(); this.gestures(); this.keyboard();
    this.card.addEventListener('pointerdown', e => e.stopPropagation());
    this.card.onclick = e => {
      const a = e.target.closest('button')?.dataset.c, b = this.shown(); if (!a) return;
      if (a === 'x') this.select(null);
      else if (a === 'wp' && b) this.primary(b);
      else if (a === 'act' && b?.act) b.act.run();
      else if (a === 'zoom' && b) this.glide(b.x, b.z, Math.max(this.H.mapView.s * 2.5, 0.5));
    };
  }
  get V() { return this.H.mapView; }
  // ------------------------------------------------------------ the blips
  refresh(force = false) {
    const now = performance.now();
    if (!force && now - this.cacheT < 3000) return;
    this.cacheT = now; this.cache = staticBlips(this.G);
    // (the drone courses are worked out once, the first time they're wanted, after the atlas has opened)
    const DR = this.G.droneRace;
    if (DR && !DR.list && this.G.net && !this._droneQ) { this._droneQ = true; setTimeout(() => { try { DR.courses(); } catch (e) { console.warn('drone courses', e); } this.refresh(true); }, 350); }
    this.counts();
  }
  blips() { return this.cache.concat(liveBlips(this.G)); }
  counts() {
    const n = {}; for (const b of this.blips()) n[b.cat] = (n[b.cat] || 0) + 1;
    for (const row of this.legend.querySelectorAll('.lgRow')) { const k = row.dataset.cat, em = row.querySelector('em'), t = String(n[k] || 0); if (em.textContent !== t) em.textContent = t; row.classList.toggle('empty', !n[k]); }
  }
  isHidden(cat) { return this.hidden.has(cat); }
  setHidden(cat, h) {
    if (h) this.hidden.add(cat); else this.hidden.delete(cat);
    save(HID, [...this.hidden]); this.hiddenVer++; this.syncLegend();
  }
  // ------------------------------------------------------------ the legend
  buildLegend() {
    const L = this.legend;
    L.innerHTML = `<header><b>Legend</b><button data-l="all">Show all</button><button data-l="none">Hide all</button><button data-l="close" aria-label="Hide the legend">×</button></header><div class="lgRows">${CATS.map(c =>
      `<div class="lgRow" data-cat="${c.key}"><button class="lgEye" data-eye="${c.key}" aria-label="Show ${esc(c.label)}"></button><button class="lgFind" data-find="${c.key}"><canvas width="44" height="44" aria-hidden="true"></canvas><span>${esc(c.label)}</span><em>0</em></button></div>`).join('')}</div>`;
    for (const row of L.querySelectorAll('.lgRow')) {
      const k = row.dataset.cat, cv = row.querySelector('canvas'), c = cv.getContext('2d');
      if (k === 'story') { c.beginPath(); c.arc(22, 22, 18, 0, 7); c.fillStyle = '#0d1014'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#f5c518'; c.stroke(); c.fillStyle = '#f5c518'; c.font = '900 22px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 22, 23); }
      else siteIcon(c, 22, 22, CAT[k].icon, 19);
    }
    L.addEventListener('pointerdown', e => e.stopPropagation());
    L.onclick = e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.eye) this.setHidden(t.dataset.eye, !this.isHidden(t.dataset.eye));
      else if (t.dataset.find) { this.legCat = t.dataset.find; this.findNext(t.dataset.find, 1); }
      else if (t.dataset.l === 'all') { this.hidden.clear(); save(HID, []); this.hiddenVer++; this.syncLegend(); }
      else if (t.dataset.l === 'none') { for (const c of CATS) if (c.key !== 'story') this.hidden.add(c.key); save(HID, [...this.hidden]); this.hiddenVer++; this.syncLegend(); }
      else if (t.dataset.l === 'close') this.toggleLegend(false);
    };
    this.syncLegend();
  }
  syncLegend() {
    this.legend.hidden = !this.legendOpen;
    this.map.classList.toggle('legendOpen', !!this.legendOpen);
    this.H.el('mLegendBtn')?.setAttribute('aria-pressed', String(!!this.legendOpen));
    for (const row of this.legend.querySelectorAll('.lgRow')) {
      const k = row.dataset.cat, off = this.isHidden(k), eye = row.querySelector('.lgEye');
      row.classList.toggle('off', off); row.classList.toggle('cur', k === this.legCat);
      eye.innerHTML = off ? EYE_OFF : EYE; eye.setAttribute('aria-pressed', String(!off));
    }
  }
  toggleLegend(on = !this.legendOpen) { this.legendOpen = on; save(LEG, on); this.syncLegend(); }
  // go to the nearest place of a kind (then the next nearest, and so on), and pick it
  findNext(cat, step) {
    const me = this.G.brothers.me, list = this.blips().filter(b => b.cat === cat).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
    this.legCat = cat; this.syncLegend();
    if (!list.length) { this.H.toast(`No ${CAT[cat].label.toLowerCase()} on the map yet`, 2); return; }
    if (this.isHidden(cat)) this.setHidden(cat, false);
    const i = this.findIdx[cat] = (((this.findIdx[cat] ?? -1) + step) % list.length + list.length) % list.length, b = list[i];
    this.found = { cat, i, n: list.length };
    this.glide(b.x, b.z, Math.max(this.V.s, Math.min(1, Math.max(CAT[cat].minS * 1.6, 0.32))));
    this.select(b, true);
    if (this.cursor) { this.cursor.x = innerWidth / 2; this.cursor.y = innerHeight / 2; }
  }
  // ------------------------------------------------------------ choosing, and what you can do
  select(b, found = false) {
    if (!found) this.found = null;
    this.sel = b; this._cardKey = null; this.renderCard();
  }
  shown() { return this.sel || (this.mode === 'pad' || this.mode === 'keys' || this.mode === 'mouse' ? this.hover : null); }
  ground(x, z) {
    const G = this.G, road = G.roadName?.(x, z), place = G.districtName?.(x, z);
    return { id: 'ground', cat: null, icon: 'district', x, z, name: road || place || 'Open country', sub: road ? place : 'Off road', ground: true };
  }
  pinned(b) { const p = this.H.nav.pin; return !!(p && b && Math.hypot(p.x - b.x, p.z - b.z) < 3); }
  // the main thing to do with it: set the waypoint there (or take it off again)
  primary(b) {
    const H = this.H, G = this.G;
    if (b.primary) { b.primary(); this.select(null); return; }
    if (this.pinned(b)) { H.nav.set(null); H.toast('Waypoint removed', 1.5); }
    else { H.nav.set({ x: b.x, z: b.z, name: b.name }); H.nav.update(G.brothers.me); G.haptics?.select?.(); }
    this._cardKey = null; this.renderCard(); H.drawMap(true);
  }
  waypointAt(sx, sy) {
    const V = this.V, W = innerWidth, Hh = innerHeight, x = V.x + (sx - W / 2) / V.s, z = V.z + (sy - Hh / 2) / V.s;
    const hit = pick(this.drawn, sx, sy, 16), b = hit && !hit.hid ? hit.b : this.ground(x, z);
    if (this.pinned(b)) return this.primary(b);
    this.primary(b); this.select(b);
  }
  renderCard() {
    const b = this.shown(), el = this.card;
    if (!b) { if (!el.hidden) el.hidden = true; this._cardKey = null; return; }
    const H = this.H, me = this.G.brothers.me, pin = this.pinned(b), nav = H.nav;
    const dist = pin && nav.route ? distanceLabel(Math.max(0, nav.route.length - nav.progress)) + ' by road' : distanceLabel(Math.hypot(b.x - me.x, b.z - me.z)) + ' away';
    const key = b.id + '|' + pin + '|' + this.mode + '|' + (b === this.sel) + '|' + (this.found ? this.found.i : '');
    if (key !== this._cardKey) {
      this._cardKey = key;
      const cat = b.cat ? CAT[b.cat] : null, pad = this.mode === 'pad', kb = this.mode === 'keys';
      const wpLabel = b.primary ? 'Go here' : pin ? 'Remove waypoint' : 'Set waypoint';
      el.innerHTML = `<canvas width="72" height="72" aria-hidden="true"></canvas><div class="mcText"><small>${esc(cat ? cat.label : 'Map location')}${this.found ? ` · ${this.found.i + 1} of ${this.found.n}, nearest first` : ''}</small><strong>${esc(b.name)}</strong>${b.sub ? `<span>${esc(b.sub)}</span>` : ''}<span class="mcDist"></span></div>
        <div class="mcBtns">${pad ? `<span class="mcHint"><kbd>✕</kbd> ${wpLabel}${b.act ? ` <kbd>▢</kbd> ${esc(b.act.label)}` : ''}</span>` : kb ? `<span class="mcHint"><kbd>Enter</kbd> ${wpLabel}${b.act ? ` <kbd>F</kbd> ${esc(b.act.label)}` : ''}</span>` : ''}
        <button data-c="wp" class="${pin ? '' : 'go'}">${wpLabel}</button>${b.act ? `<button data-c="act" class="act">${esc(b.act.label)}</button>` : ''}${b === this.sel ? '<button data-c="x" aria-label="Close">×</button>' : ''}</div>`;
      const c = el.querySelector('canvas').getContext('2d');
      if (b.cat === 'story') { c.beginPath(); c.arc(36, 36, 28, 0, 7); c.fillStyle = '#0d1014'; c.fill(); c.lineWidth = 5; c.strokeStyle = b.colour || '#f5c518'; c.stroke(); c.fillStyle = b.colour || '#f5c518'; c.font = '900 32px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 36, 38); }
      else siteIcon(c, 36, 36, b.icon, 29, 0, b.accent);
      el.classList.toggle('peek', b !== this.sel);
    }
    const d = el.querySelector('.mcDist'); if (d && d.textContent !== dist) d.textContent = dist;
    if (el.hidden) el.hidden = false;
  }
  // ------------------------------------------------------------ moving the view
  clamp(V) { V.x = Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, V.x)); V.z = Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, V.z)); V.s = Math.max(MIN_S, Math.min(MAX_S, V.s)); return V; }
  glide(x, z, s = this.V.s) { this.fling = null; this.goal = { x, z, s: Math.max(MIN_S, Math.min(MAX_S, s)) }; }
  // zoom by f about a screen point, smoothly (wheel turns and button presses add up)
  zoomAt(f, sx = innerWidth / 2, sy = innerHeight / 2) {
    this.fling = null;
    const V = this.V, g = this.goal?.anchor && Math.hypot(this.goal.ax - sx, this.goal.ay - sy) < 40 ? this.goal : null;
    const s = Math.max(MIN_S, Math.min(MAX_S, (g ? g.s : V.s) * f));
    this.goal = { anchor: true, ax: sx, ay: sy, wx: g ? g.wx : V.x + (sx - innerWidth / 2) / V.s, wz: g ? g.wz : V.z + (sy - innerHeight / 2) / V.s, s };
  }
  // every frame the atlas is open
  frame(dt) {
    const V = this.V, W = innerWidth, Hh = innerHeight;
    const g = this.goal;
    if (g) {
      const k = 1 - Math.exp(-dt * 11), ls = Math.log(V.s), lg = Math.log(g.s);
      V.s = Math.exp(ls + (lg - ls) * k);
      if (g.anchor) { V.x = g.wx - (g.ax - W / 2) / V.s; V.z = g.wz - (g.ay - Hh / 2) / V.s; }
      else { V.x += (g.x - V.x) * k; V.z += (g.z - V.z) * k; }
      if (Math.abs(lg - Math.log(V.s)) < 0.004 && (g.anchor || Math.hypot(g.x - V.x, g.z - V.z) * V.s < 0.6)) {
        V.s = g.s; if (g.anchor) { V.x = g.wx - (g.ax - W / 2) / V.s; V.z = g.wz - (g.ay - Hh / 2) / V.s; } else { V.x = g.x; V.z = g.z; }
        this.goal = null;
      }
    }
    if (this.fling) {
      const f = this.fling; V.x -= f.vx * dt / V.s; V.z -= f.vy * dt / V.s;
      const d = Math.exp(-dt * 4.2); f.vx *= d; f.vy *= d; if (Math.hypot(f.vx, f.vy) < 12) this.fling = null;
    }
    // held keys: pan (the cursor stays in the middle)
    if (this.keys.size) {
      let dx = 0, dy = 0; const K = this.keys;
      if (K.has('ArrowLeft') || K.has('KeyA')) dx--; if (K.has('ArrowRight') || K.has('KeyD')) dx++;
      if (K.has('ArrowUp') || K.has('KeyW')) dy--; if (K.has('ArrowDown') || K.has('KeyS')) dy++;
      if (dx || dy) { this.goal = null; this.fling = null; const sp = 620 * dt / V.s; V.x += dx * sp; V.z += dy * sp; }
    }
    this.clamp(V);
    if (this.mode === 'keys') { this.cursor = { x: W / 2, y: Hh / 2 }; this.hoverAt(this.cursor.x, this.cursor.y, 10); }
    if (performance.now() - (this._cardT || 0) > 250) {
      this._cardT = performance.now();
      if (this.sel && !this.sel.ground) { const f = this.blips().find(b => b.id === this.sel.id); if (f) this.sel = f; }
      this.renderCard(); if (performance.now() - this.cacheT > 3000) this.refresh(); else if (!this._cntT || performance.now() - this._cntT > 1000) { this._cntT = performance.now(); this.counts(); } }
  }
  hoverAt(sx, sy, tol) {
    const h = pick(this.drawn, sx, sy, tol), b = h ? h.b : null;
    if (b?.id !== this.hover?.id) { this.hover = b; if (b && (this.mode === 'pad')) this.G.haptics?.tick?.(); if (!this.sel) this.renderCard(); }
    return h;
  }
  setMode(m) {
    if (m === this.mode) return;
    this.mode = m; this._cardKey = null;
    if (m === 'touch' || m === 'mouse') { this.cursor = null; if (m === 'touch') this.hover = null; }
    else if (!this.cursor) this.cursor = { x: innerWidth / 2, y: innerHeight / 2 };
    this.map.classList.toggle('padCursor', m === 'pad' || m === 'keys');
    this.renderCard();
  }
  sig() { const c = this.cursor; return `${this.sel?.id || ''}|${this.hover?.id || ''}|${c ? (c.x | 0) + ',' + (c.y | 0) : ''}|${this.hiddenVer}|${this.legendOpen}|${this.mode}`; }
  // ------------------------------------------------------------ touch, mouse
  gestures() {
    const cv = this.cv, P = new Map();
    let tap = null, press = null, pinch = null, vel = { x: 0, y: 0, t: 0 }, lastTap = null;
    const H = this.H;
    const endPress = () => { clearTimeout(press); press = null; };
    cv.onpointerdown = e => {
      try { cv.setPointerCapture(e.pointerId); } catch { /* a pointer that's already gone */ }
      this.setMode(e.pointerType === 'mouse' ? 'mouse' : 'touch');
      this.goal = null; this.fling = null;
      P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (P.size === 1) {
        tap = { x: e.clientX, y: e.clientY, t: e.timeStamp, type: e.pointerType, held: false };
        vel = { x: 0, y: 0, t: e.timeStamp };
        if (e.pointerType !== 'mouse') { endPress(); press = setTimeout(() => { if (tap && !this.G.racing?.editor) { tap.held = true; this.waypointAt(tap.x, tap.y); this.G.haptics?.select?.(); } }, 480); }
      } else { tap = null; endPress(); }
      if (P.size === 2) {
        const [a, b] = [...P.values()];
        pinch = { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, V: { ...this.V } };
      }
    };
    cv.onpointermove = e => {
      const p = P.get(e.pointerId);
      if (!p) { if (e.pointerType === 'mouse') { this.setMode('mouse'); const h = this.hoverAt(e.clientX, e.clientY, 4); cv.style.cursor = h ? 'pointer' : ''; } return; }
      const x = e.clientX, y = e.clientY, V = this.V;
      if (tap && Math.hypot(x - tap.x, y - tap.y) > 9) { tap = null; endPress(); }
      if (P.size >= 2 && pinch) {
        p.x = x; p.y = y;
        const [a, b] = [...P.values()], d = Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const Z = zoomAbout(pinch.V, d / pinch.d, pinch.mx, pinch.my, innerWidth, innerHeight, MIN_S, MAX_S);
        V.s = Z.s; V.x = Z.x - (mx - pinch.mx) / Z.s; V.z = Z.z - (my - pinch.my) / Z.s;
        return;
      }
      if (!tap) {
        const dx = x - p.x, dy = y - p.y; V.x -= dx / V.s; V.z -= dy / V.s;
        const now = e.timeStamp, dtv = Math.max(1, now - vel.t) / 1000, a = Math.min(1, dtv * 18);
        vel.x += (dx / dtv - vel.x) * a; vel.y += (dy / dtv - vel.y) * a; vel.t = now;
      }
      p.x = x; p.y = y;
    };
    const up = e => {
      const p = P.get(e.pointerId); if (!p) return;
      endPress();
      // (held long enough, though the timer hasn't had its turn yet: a busy frame)
      if (tap && P.size === 1 && !tap.held && e.type === 'pointerup' && tap.type !== 'mouse' && e.timeStamp - tap.t >= 480 && !this.G.racing?.editor) { tap.held = true; this.waypointAt(tap.x, tap.y); }
      if (tap && P.size === 1 && !tap.held && e.type === 'pointerup') {
        const now = e.timeStamp;
        if (lastTap && now - lastTap.t < 320 && Math.hypot(lastTap.x - tap.x, lastTap.y - tap.y) < 34 && !this.G.racing?.editor) { this.zoomAt(2.2, tap.x, tap.y); lastTap = null; }
        else { this.tapAt(tap.x, tap.y, tap.type); lastTap = { x: tap.x, y: tap.y, t: now }; }
      } else if (!tap && P.size === 1 && !pinch && e.timeStamp - vel.t < 90 && Math.hypot(vel.x, vel.y) > 260) {
        const sp = Math.hypot(vel.x, vel.y), k = Math.min(1, 4200 / sp); this.fling = { vx: vel.x * k, vy: vel.y * k };
      }
      tap = null; P.delete(e.pointerId);
      if (P.size < 2) pinch = null;
      // (one finger left after a pinch: it carries on dragging from where it is)
    };
    cv.onpointerup = up; cv.onpointercancel = up;
    cv.oncontextmenu = e => { e.preventDefault(); if (!this.G.racing?.editor) this.waypointAt(e.clientX, e.clientY); };
    cv.onwheel = e => { e.preventDefault(); this.setMode('mouse'); const f = Math.exp(-Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0024); this.zoomAt(f, e.clientX, e.clientY); };
    cv.onpointerleave = e => { if (e.pointerType === 'mouse' && !P.size) { this.hover = null; if (!this.sel) this.renderCard(); } };
  }
  tapAt(sx, sy, type) {
    const G = this.G, H = this.H, V = this.V, W = innerWidth, Hh = innerHeight, x = V.x + (sx - W / 2) / V.s, z = V.z + (sy - Hh / 2) / V.s;
    if (G.racing?.editor) { G.racing.editTap(x, z); H.raceEditor(true); H.drawMap(true); return; }
    const hit = pick(this.drawn, sx, sy, type === 'mouse' ? 4 : 18);
    if (hit?.hid && V.s < 0.9) { this.zoomAt(Math.min(3, 0.9 / V.s + 1, 2.6), hit.sx, hit.sy); this.select(hit.b); return; }
    if (hit) { this.select(hit.b); G.haptics?.tick?.(); return; }
    this.select(this.ground(x, z));
  }
  // ------------------------------------------------------------ the keyboard
  keyboard() {
    if (typeof addEventListener !== 'function') return;
    const PAN = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS']);
    addEventListener('keydown', e => {
      if (this.map.hidden || e.target.closest?.('input,textarea,select,#raceEd')) return;
      const k = e.code; let used = true;
      if (PAN.has(k)) { this.keys.add(k); this.setMode('keys'); }
      else if (k === 'Equal' || k === 'NumpadAdd' || k === 'KeyE' || k === 'PageUp') { this.setMode('keys'); this.zoomAt(1.6); }
      else if (k === 'Minus' || k === 'NumpadSubtract' || k === 'KeyQ' || k === 'PageDown') { this.setMode('keys'); this.zoomAt(1 / 1.6); }
      else if ((k === 'Enter' || k === 'Space' || k === 'NumpadEnter') && !e.target.closest?.('button')) { this.setMode('keys'); this.padPrimary(); }
      else if (k === 'KeyF') { const b = this.shown(); b?.act?.run(); }
      else if (k === 'KeyL') this.toggleLegend();
      else if (k === 'KeyC' || k === 'Home') this.locate();
      else if (k === 'BracketLeft' || k === 'Comma') this.findNext(this.legCat, -1);
      else if (k === 'BracketRight' || k === 'Period') this.findNext(this.legCat, 1);
      else if (k === 'Escape') { if (this.sel) this.select(null); else this.H.toggleMap(false); }
      else used = false;
      if (used) { e.preventDefault(); e.stopPropagation(); }
    }, { capture: true });
    addEventListener('keyup', e => { if (this.keys.delete(e.code) && !this.map.hidden) e.stopPropagation(); }, { capture: true });
    addEventListener('blur', () => this.keys.clear());
  }
  locate() { const me = this.G.brothers.me; this.glide(me.x, me.z, Math.max(this.V.s, 0.6)); }
  padPrimary() {
    const G = this.G, H = this.H, c = this.cursor || { x: innerWidth / 2, y: innerHeight / 2 }, V = this.V;
    if (G.racing?.editor) { G.racing.editTap(V.x + (c.x - innerWidth / 2) / V.s, V.z + (c.y - innerHeight / 2) / V.s); H.raceEditor(true); H.drawMap(true); return; }
    const b = this.sel || this.hover || this.ground(V.x + (c.x - innerWidth / 2) / V.s, V.z + (c.y - innerHeight / 2) / V.s);
    this.primary(b);
  }
  // ------------------------------------------------------------ the controller (controller.js hands the map over)
  pad(dt, tap, axis, val) {
    const G = this.G, H = this.H, V = this.V, W = innerWidth, Hh = innerHeight;
    const lx = axis(0), ly = axis(1), rx = axis(2), ry = axis(3), zin = val(B.R2), zout = val(B.L2);
    const moved = Math.hypot(lx, ly) > 0.05 || Math.hypot(rx, ry) > 0.05 || zin > 0.05 || zout > 0.05 || [B.X, B.SQ, B.TRI, B.L1, B.R1, B.UP, B.DOWN, B.LEFT, B.RIGHT, B.R3, B.L3, B.PAD, B.SHARE].some(tap);
    if (moved) this.setMode('pad');
    if (this.mode !== 'pad') return;
    const c = this.cursor || (this.cursor = { x: W / 2, y: Hh / 2 });
    // the cursor: quicker the further the stick is pushed, slowed over an icon and drawn onto it
    const over = pick(this.drawn, c.x, c.y, 10), mag = Math.hypot(lx, ly);
    if (mag > 0.05) {
      this.sel = null;
      const sp = (160 + 820 * mag * mag) * (over ? 0.42 : 1) * dt;
      c.x += lx / mag * sp * mag; c.y += ly / mag * sp * mag;
    } else if (over) { const k = Math.min(1, dt * 7); c.x += (over.sx - c.x) * k; c.y += (over.sy - c.y) * k; }
    // at the edge the map moves under it
    const m = 64, top = 70, bot = Hh - 70; let ex = 0, ey = 0;
    if (c.x < m) ex = (c.x - m) / m; else if (c.x > W - m) ex = (c.x - W + m) / m;
    if (c.y < top) ey = (c.y - top) / m; else if (c.y > bot) ey = (c.y - bot) / m;
    if (ex || ey) { this.goal = null; V.x += ex * 700 * dt / V.s; V.z += ey * 700 * dt / V.s; }
    c.x = Math.max(m * 0.5, Math.min(W - m * 0.5, c.x)); c.y = Math.max(top - m * 0.5, Math.min(bot + m * 0.5, c.y));
    // the right stick pans; the triggers zoom about the cursor (L1/R1 in steps)
    if (Math.hypot(rx, ry) > 0.05) { this.goal = null; V.x += rx * 760 * dt / V.s; V.z += ry * 760 * dt / V.s; }
    if (zin > 0.05 || zout > 0.05) { this.goal = null; const Z = zoomAbout(V, Math.exp((zin - zout) * dt * 2.4), c.x, c.y, W, Hh, MIN_S, MAX_S); V.x = Z.x; V.z = Z.z; V.s = Z.s; }
    if (tap(B.R1)) this.zoomAt(1.8, c.x, c.y); if (tap(B.L1)) this.zoomAt(1 / 1.8, c.x, c.y);
    this.clamp(V);
    this.hoverAt(c.x, c.y, 10);
    // the buttons
    if (G.racing?.editor) {
      if (tap(B.X)) this.padPrimary();
      if (tap(B.TRI)) { G.racing.editUndo(); H.raceEditor(true); }
      if (tap(B.SQ)) G.racing.editSave(true);
      if (tap(B.O)) G.racing.editCancel();
      return;
    }
    if (tap(B.X)) this.padPrimary();
    if (tap(B.SQ)) { const b = this.sel || this.hover; if (b?.act) b.act.run(); else if (b?.ground || !b) this.padPrimary(); }
    if (tap(B.TRI)) this.locate();
    if (tap(B.L3) && H.nav.pin) this.glide(H.nav.pin.x, H.nav.pin.z);
    if (tap(B.PAD) || tap(B.SHARE)) this.toggleLegend();
    if (tap(B.UP) || tap(B.DOWN)) {
      const keys = CATS.map(c => c.key), i = keys.indexOf(this.legCat); this.legCat = keys[(i + (tap(B.UP) ? -1 : 1) + keys.length) % keys.length];
      if (!this.legendOpen) this.toggleLegend(true); else this.syncLegend();
      this.legend.querySelector('.lgRow.cur')?.scrollIntoView?.({ block: 'nearest' });
      G.haptics?.tick?.();
    }
    if (tap(B.LEFT) || tap(B.RIGHT)) this.findNext(this.legCat, tap(B.LEFT) ? -1 : 1);
    if (tap(B.R3)) this.setHidden(this.legCat, !this.isHidden(this.legCat));
    if (tap(B.O)) { if (this.sel) this.select(null); else H.toggleMap(false); }
  }
  // ------------------------------------------------------------ drawing (in the atlas's screen space)
  draw(c, X, Z, s, W, Hh, now) {
    const G = this.G, items = [], all = this.blips(), flash = Math.floor(now / 350) % 2, selId = this.sel?.id, hovId = this.hover?.id;
    for (const b of all) {
      const cat = CAT[b.cat], special = b.id === selId || b.id === hovId;
      if (!special && (this.isHidden(b.cat) || s < cat.minS)) continue;
      const sx = X(b.x), sy = Z(b.z); if (sx < -30 || sx > W + 30 || sy < -30 || sy > Hh + 30) continue;
      const big = cat.pri >= 56, r = b.drawn ? b.r : b.small ? (s < 0.1 ? 5.5 : 7.5) : s < 0.05 ? (big ? 8.5 : 6.5) : s < 0.3 ? (big ? 10.5 : 8.5) : (big ? 11.5 : 9.5);
      items.push({ b, sx, sy, r, pri: cat.pri + (b.id === selId ? 1000 : 0) + (b.id === hovId ? 500 : 0), keep: !!b.drawn });
    }
    const kept = declutter(items);
    this.drawn = kept;
    for (const k of kept) {
      if (k.b.drawn) continue;
      const acc = k.b.siren && flash ? '#b44751' : k.b.accent;
      siteIcon(c, k.sx, k.sy, k.b.icon, k.r, 0, acc);
      if (k.hid) {
        const bx = k.sx + k.r * 0.85, by = k.sy - k.r * 0.85, t = '+' + k.hid;
        c.font = '800 9.5px system-ui'; const w = Math.max(14, c.measureText(t).width + 7);
        c.fillStyle = '#fff6d8'; c.strokeStyle = '#162c37'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(bx - w / 2, by - 7, w, 14, 7); c.fill(); c.stroke();
        c.fillStyle = '#162c37'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, bx, by + 0.5);
      }
    }
    G.story?.markers?.drawMap(c, X, Z, s, W, Hh);   // the missions and drop-offs, in their own look (story/markers.js)
    // the names: the important ones as soon as there's room, the rest closer in; never on top of each other
    const boxes = this.labelBoxes = [];
    const free = (x, y, w, h) => { if (x < 4 || x + w > W - 4 || y - h / 2 < 64 || y + h / 2 > Hh - 60) return false; for (const q of boxes) if (x < q[0] + q[2] && x + w > q[0] && Math.abs(y - q[1]) * 2 < h + q[3]) return false; for (const k of kept) if (k.sx + k.r > x && k.sx - k.r < x + w && Math.abs(k.sy - y) < k.r + h / 2 - 2) return false; boxes.push([x, y, w, h]); return true; };
    c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (let i = kept.length - 1; i >= 0; i--) {
      const k = kept[i], b = k.b, cat = CAT[b.cat], special = b.id === selId || b.id === hovId;
      if (b.drawn && !special) continue;
      if (!special && !(s >= cat.label0 || (b.big && s >= cat.label0 * 0.5))) continue;
      const t = special || s >= 0.2 ? b.name : b.name.replace(/, .*/, '');
      c.font = `${special ? 800 : cat.pri >= 56 ? 800 : 700} ${special ? 13 : 11.5}px system-ui`;
      const w = c.measureText(t).width, x = k.sx + k.r + 4;
      if (!special && !free(x, k.sy, w + 2, 15)) continue;
      if (special) boxes.push([x, k.sy, w, 15]);
      c.strokeStyle = 'rgba(255,253,245,0.96)'; c.lineWidth = 3.6; c.strokeText(t, x, k.sy + 0.5);
      c.fillStyle = special ? '#0d1f1a' : b.cat === 'races' ? '#3a1d08' : b.cat === 'garage' ? '#073c52' : b.cat === 'beaches' ? '#6e4208' : '#1d2420'; c.fillText(t, x, k.sy + 0.5);
    }
    // the one you've picked, and the one under the cursor
    for (const [b, col, w] of [[this.hover, '#ffffff', 2.5], [this.sel, '#f5d772', 3.2]]) {
      const k = b && kept.find(q => q.b.id === b.id); if (!k) continue;
      c.beginPath(); c.arc(k.sx, k.sy, k.r + 5.5 + (b === this.sel ? Math.sin(now / 220) * 1.2 : 0), 0, 7); c.strokeStyle = '#162d29'; c.lineWidth = w + 3; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke();
    }
    if (this.sel?.ground) { const x = X(this.sel.x), y = Z(this.sel.z); c.beginPath(); c.arc(x, y, 9, 0, 7); c.strokeStyle = '#162d29'; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#f5d772'; c.lineWidth = 2.6; c.stroke(); c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fillStyle = '#f5d772'; c.fill(); }
  }
  // on top of everything: the way to the waypoint and to you when they're off the map, the controller's cursor
  drawTop(c, X, Z, s, W, Hh) {
    const G = this.G, pin = this.H.nav.pin, me = G.brothers.me;
    const edge = (x, y, col, label) => {
      const l = 18, r = W - 18, t = 76, b = Hh - 70; if (x > l && x < r && y > t && y < b) return;
      const cx = W / 2, cy = (t + b) / 2, dx = x - cx, dy = y - cy, k = Math.min(Math.abs((r - cx) / (dx || 1e-6)), Math.abs((b - cy) / (dy || 1e-6)));
      const ex = cx + dx * k, ey = cy + dy * k, a = Math.atan2(dy, dx);
      c.save(); c.translate(ex, ey); c.rotate(a);
      c.beginPath(); c.moveTo(10, 0); c.lineTo(-7, -8); c.lineTo(-4, 0); c.lineTo(-7, 8); c.closePath();
      c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#162d29'; c.stroke(); c.fillStyle = col; c.fill(); c.restore();
      c.font = '800 11px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3.4; c.strokeStyle = 'rgba(255,253,245,0.95)';
      const lx = ex - Math.cos(a) * 26, ly = ey - Math.sin(a) * 18; c.strokeText(label, lx, ly); c.fillStyle = '#162d29'; c.fillText(label, lx, ly);
    };
    if (pin) edge(X(pin.x), Z(pin.z), '#ffde88', 'Waypoint · ' + distanceLabel(Math.hypot(pin.x - me.x, pin.z - me.z)));
    edge(X(me.x), Z(me.z), '#2f8cff', 'You');
    const cur = this.cursor;
    if (cur && (this.mode === 'pad' || this.mode === 'keys')) {
      const h = this.hover && this.drawn.find(q => q.b.id === this.hover.id), r = h ? h.r + 7 : 15;
      c.save(); c.translate(cur.x, cur.y);
      c.beginPath(); c.arc(0, 0, r, 0, 7); c.lineWidth = 4.5; c.strokeStyle = 'rgba(14,26,22,0.7)'; c.stroke(); c.lineWidth = 2.2; c.strokeStyle = h ? '#f5d772' : '#ffffff'; c.stroke();
      for (let q = 0; q < 4; q++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(r + 2, 0); c.lineTo(r + 8, 0); c.lineWidth = 4.5; c.strokeStyle = 'rgba(14,26,22,0.7)'; c.stroke(); c.lineWidth = 2.2; c.strokeStyle = h ? '#f5d772' : '#ffffff'; c.stroke(); }
      if (!h) { c.beginPath(); c.arc(0, 0, 2.2, 0, 7); c.fillStyle = '#fff'; c.fill(); }
      c.restore();
    }
  }
  // boxes the street names should keep clear of (last frame's icons and names)
  avoid() { const a = []; for (const k of this.drawn) a.push([k.sx, k.sy, k.r * 2 + 4, k.r * 2 + 4]); for (const q of this.labelBoxes) a.push([q[0] + q[2] / 2, q[1], q[2] + 6, q[3] + 2]); return a; }
  hint() { return HINT[this.mode] || HINT.touch; }
  open() {
    this.refresh(true); this.select(null); this.hover = null; this.goal = null; this.fling = null; this.keys.clear(); this.found = null;
    if (this.G.padActive && (this.G.padInputT || 0) >= (this.H.lastTouch || 0)) { this.mode = ''; this.setMode('pad'); this.cursor = { x: innerWidth / 2, y: innerHeight / 2 }; }
    this.syncLegend();
  }
  // ------------------------------------------------------------ the minimap's icons (world units, already turned)
  // (v1.2.9) the minimap shows the roads, not every place there is: a place comes up on it only once you're right by
  // it (MINI_NEAR metres; the atlas and the full map still show them all). Before, every place in reach was looked
  // through and drawn some thirty times a second, which cost frame rate for a disc too small to read them on. The few
  // nearby are picked out twice a second, from the list as it was last made (remade every ten seconds, not three)
  mini(c, me, scale, reach, rot) {
    const now = performance.now();
    if (now - this.cacheT > 10000) this.refresh(true);
    const M = this._mini || (this._mini = { t: -1e9, x: 0, z: 0, list: [] });
    if (now - M.t > 500 || Math.hypot(me.x - M.x, me.z - M.z) > 6) {
      M.t = now; M.x = me.x; M.z = me.z; M.list.length = 0;
      const racing = !!this.G.racing?.race, droning = !!this.G.droneRace?.race, r = MINI_NEAR;
      for (const b of this.cache) {
        const dx = b.x - me.x, dz = b.z - me.z; if (dx > r || dx < -r || dz > r || dz < -r || dx * dx + dz * dz > r * r) continue;
        if (b.cat === 'houses' || b.cat === 'other' || b.cat === 'bus' || this.isHidden(b.cat) || (b.cat === 'races' && racing) || (b.cat === 'drone' && droning)) continue;
        M.list.push(b);
      }
    }
    for (const b of M.list) { const cat = CAT[b.cat]; siteIcon(c, b.x, b.z, b.icon, (cat.pri >= 56 ? 9 : 7.5) / scale, -rot); }
  }
}
