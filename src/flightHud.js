// (v1.5.4) Flying's screen and controls (flight.js flies; flightModel.js is the physics).
// (v1.6.2) Laid out the way GTA V's are, and drawn in the game's own style: the dark glass pills of the car's speedo
// and the clock, the round buttons of the touch controls, nothing of the old green military HUD.
//   Controller: the left stick pitches and rolls (the helicopter's cyclic). R2 is the throttle, as far as it's pressed
//          (let go and she slows towards a glide; all the way down in the jet the afterburner lights). L2 slows you:
//          the brakes on the ground, the air brake up there. In the helicopter R2 climbs and L2 descends. L1 / R1 the
//          rudder (the tail rotor). The right stick looks round her, R3 held looks behind. L3 the landing gear. The
//          touchpad the camera, the same views as the cars' (Chase, Far chase, High, Cockpit, Cinematic). Triangle
//          gets out (up high: bails out). Square the engine. Cross the wheel brakes. Share the map.
//   Touch: the left thumb is the stick (it appears where the thumb lands and springs back to the middle): pull down to
//          bring the nose up, push up for nose down, left and right to roll (the helicopter: the cyclic, tilting it the
//          way to go; let go and it hovers). On the right the aeroplanes have a throttle lever that stays where it's
//          left (the top notch on the jet is the afterburner), a brake, the rudder and the jet's gear; the helicopter
//          has a second stick, up and down the collective (climb and descend; centred holds the height), left and
//          right the pedals. Drag anywhere else to look round. Along the top: Camera, Engine, Map, Menu, Exit.
//   Keyboard: W / S nose down / up (or the arrows), A / D roll, Q / E rudder, Shift / Ctrl throttle (or collective) up
//          and down, B or Space brakes, G gear, I engine, C or V camera, F (or Esc) gets out.
// The read-outs: the speed (mph, as the car's speedo) with the throttle under it, an attitude ball, the altitude
// (feet, and above the ground when low) with the climb or sink, the heading along the top with the airfield's bearing
// on it, chips for the gear, the afterburner, the brakes and the engine, and warnings (STALL, PULL UP, LOW ROTOR).
// In the cockpit a faint horizon line and flight-path marker over the view.
import { SPECS, heading, pitchAngle, bankAngle } from './flightModel.js';

const STICK_R = 62;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  cam: svg('<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>'),
  engine: svg('<circle cx="12" cy="12" r="8"/><path d="M12 4v8l5 3"/>'),
  map: svg('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  exit: svg('<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>'),
  chute: svg('<path d="M3 11a9 7 0 0118 0M3 11l9 9 9-9M8 11l4 9 4-9M3 11c1.5-1 3.5-1 5 0 1.5-1 2.5-1 4 0 1.5-1 2.5-1 4 0 1.5-1 3.5-1 5 0"/>'),
  brake: svg('<circle cx="12" cy="12" r="8"/><path d="M8 12h8"/><path d="M2.5 8a11 11 0 000 8M21.5 8a11 11 0 010 8"/>'),
  gear: svg('<circle cx="12" cy="17" r="3.2"/><path d="M12 13.8V4M8 6h8M12 4l-3 4M12 4l3 4"/>'),
  left: svg('<path d="M15 5l-7 7 7 7"/>'),
  right: svg('<path d="M9 5l7 7-7 7"/>'),
};

export class FlightHud {
  constructor(G) {
    this.G = G; this.F = G.flight;
    this.touch = { l: { id: null, ox: 0, oy: 0, x: 0, y: 0 }, r: { id: null, ox: 0, oy: 0, x: 0, y: 0 }, look: { id: null, lx: 0, ly: 0 } };
    this.pad = { lx: 0, ly: 0, rx: 0, ry: 0, r2: 0, l2: 0, l1: 0, r1: 0, cross: 0, back: false };
    this.throttle = 0; this.lever = null; this.keys = new Set(); this.drag = { x: 0, y: 0 };
    this.btn = { brake: false, rl: false, rr: false }; this.taps = { engine: false, view: false, exit: false, gear: false };
    this.shown = {};   // (what each read-out last showed: only a change touches the page)
    const el = this.el = document.createElement('div');
    el.id = 'flightHud'; el.hidden = true;
    el.innerHTML = `<canvas id="fOSD"></canvas>
      <div class="fZone look"></div><div class="fZone l"></div><div class="fZone r"></div>
      <div class="dStick fl rest"><i></i></div><div class="dStick fr rest"><i></i></div>
      <div class="fHead"><canvas></canvas></div>
      <div class="fWarn"></div>
      <div class="fChips"><span data-c="gear"></span><span data-c="ab">Afterburner</span><span data-c="brk">Brakes</span><span data-c="eng">Engine off</span><span data-c="rotor"></span></div>
      <div class="fInst">
        <div class="fPill spd"><div><b>0</b><small>MPH</small></div><span class="thr"><i></i></span><em class="thrT">THR 0%</em></div>
        <canvas class="fAtt"></canvas>
        <div class="fPill alt"><div><b>0</b><small>FT</small></div><em class="vs">LEVEL</em><em class="agl"></em></div>
      </div>
      <div class="fTop"><button data-f="view" aria-label="Camera">${ICON.cam}<b>Camera</b></button><button data-f="engine" aria-label="Engine">${ICON.engine}<b>Engine</b></button><button data-f="map" aria-label="Map">${ICON.map}<b>Map</b></button><button data-f="menu" aria-label="Menu">${ICON.menu}<b>Menu</b></button><button data-f="exit" class="xit" aria-label="Exit">${ICON.exit}<b>Exit</b></button></div>
      <div class="fLever"><div class="track"><i class="ab"></i><u></u><b></b></div><span>Throttle</span></div>
      <button class="fB brake" data-h="brake" aria-label="Brake">${ICON.brake}<b>Brake</b></button>
      <button class="fB gear" data-f="gear" aria-label="Landing gear">${ICON.gear}<b>Gear</b></button>
      <button class="fB rl" data-h="rl" aria-label="Rudder left">${ICON.left}<b>Rudder</b></button><button class="fB rr" data-h="rr" aria-label="Rudder right">${ICON.right}<b>Rudder</b></button>`;
    document.body.append(el);
    this.cv = el.querySelector('#fOSD'); this.cx = this.cv.getContext('2d');
    this.headCv = el.querySelector('.fHead canvas'); this.headCx = this.headCv.getContext('2d');
    this.attCv = el.querySelector('.fAtt'); this.attCx = this.attCv.getContext('2d');
    this.q = s => el.querySelector(s);
    this.sticks = { l: el.querySelector('.dStick.fl'), r: el.querySelector('.dStick.fr') };
    this.leverEl = el.querySelector('.fLever'); this.knob = el.querySelector('.fLever b'); this.fill = el.querySelector('.fLever u');
    const opts = { passive: false };
    for (const side of ['l', 'r']) el.querySelector('.fZone.' + side).addEventListener('pointerdown', e => this.down(e, side), opts);
    el.querySelector('.fZone.look').addEventListener('pointerdown', e => { e.preventDefault(); const L = this.touch.look; if (L.id != null) return; L.id = e.pointerId; L.lx = e.clientX; L.ly = e.clientY; }, opts);
    addEventListener('pointermove', e => this.move(e), opts);
    addEventListener('pointerup', e => this.up(e), opts); addEventListener('pointercancel', e => this.up(e), opts);
    for (const b of el.querySelectorAll('[data-f]')) b.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      const f = b.dataset.f;
      if (f === 'map') this.G.hud?.toggleMap?.(true); else if (f === 'menu') this.G.hud?.menu?.open?.(); else this.taps[f] = true;
      try { navigator.vibrate?.(8); } catch { /* no haptics */ }
    });
    for (const b of el.querySelectorAll('[data-h]')) {
      const k = b.dataset.h;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.btn[k] = true; b.classList.add('on'); }, opts);
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { this.btn[k] = false; b.classList.remove('on'); });
    }
    const tr = el.querySelector('.fLever .track');
    tr.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.lever = e.pointerId; this.leverAt(e.clientY); tr.setPointerCapture?.(e.pointerId); }, opts);
    tr.addEventListener('pointermove', e => { if (e.pointerId === this.lever) this.leverAt(e.clientY); });
    tr.addEventListener('pointerup', () => { this.lever = null; });
    addEventListener('keydown', e => {
      if (!this.F.active) return;
      this.keys.add(e.code); this.keyT = performance.now();
      if (!e.repeat) {
        if (e.code === 'KeyI') this.taps.engine = true; else if (e.code === 'KeyV' || e.code === 'KeyC') this.taps.view = true;
        else if (e.code === 'KeyF' || e.code === 'Escape') this.taps.exit = true; else if (e.code === 'KeyG') this.taps.gear = true;
      }
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('resize', () => this.size()); this.size();
  }
  size() {
    const r = Math.min(2, devicePixelRatio || 1); this.dpr = r;
    this.cv.width = innerWidth * r; this.cv.height = innerHeight * r;
    this.headW ||= 230; this.headCv.style.width = this.headW + 'px';
    this.headCv.width = this.headW * r; this.headCv.height = 34 * r; this.attCv.width = 60 * r; this.attCv.height = 60 * r;
  }
  // (v1.6.2) the read-outs fitted round whatever controls are showing: the heading strip in the room between the minimap
  // and the top row of buttons (centred on the screen if it fits there), the speed, ball and height in the gap between
  // the touch stick and the right-hand controls, made smaller on a narrow phone if they must be
  layout() {
    const W = innerWidth, r = this.dpr, rect = e => e && e.getClientRects().length ? e.getBoundingClientRect() : null;
    const top = rect(this.q('.fTop')), mini = rect(document.getElementById('mini'));
    const L = mini?.width ? mini.right + 8 : 12, R = top?.width ? top.left - 8 : W - 12;
    const w = Math.round(Math.max(110, Math.min(230, R - L - 18)));
    if (w !== this.headW) { this.headW = w; this.headCv.style.width = w + 'px'; this.headCv.width = w * r; }
    const hh = w / 2 + 9, hx = W / 2 - hh >= L && W / 2 + hh <= R ? W / 2 : (L + R) / 2;
    this.q('.fHead').style.left = this.q('.fWarn').style.left = hx + 'px';
    const inst = this.q('.fInst'), chips = this.q('.fChips');
    inst.style.transform = 'translateX(-50%)';
    const box = inst.getBoundingClientRect();
    let bl = 12, br = W - 12;
    const ls = rect(this.sticks.l); if (ls?.width) bl = Math.max(bl, ls.right + 8);
    for (const sel of ['.dStick.fr', '.fB.gear', '.fB.brake', '.fLever']) { const b = rect(this.q(sel)); if (b?.width) br = Math.min(br, b.left - 8); }
    const k = Math.max(0.6, Math.min(1, (br - bl) / box.width)), ih = box.width * k / 2;
    const ix = W / 2 - ih >= bl && W / 2 + ih <= br ? W / 2 : (bl + br) / 2;
    inst.style.left = chips.style.left = ix + 'px';
    inst.style.transform = `translateX(-50%) scale(${k.toFixed(3)})`;
    chips.style.bottom = Math.round(14 + box.height * k + 6) + 'px';
  }
  leverAt(y) { const r = this.leverEl.querySelector('.track').getBoundingClientRect(); this.throttle = clamp(1 - (y - r.top - 11) / Math.max(1, r.height - 22), 0, 1); }   // (the knob's centre under the thumb)
  // ---------------------------------------------------------------- touch sticks (as the drone's), and looking round
  down(e, side) {
    e.preventDefault(); const T = this.touch[side]; if (T.id != null) return;
    if (side === 'r' && this.F.type !== 'heli') return;   // (the aeroplanes' right side is the lever and the buttons)
    T.id = e.pointerId; T.ox = e.clientX; T.oy = e.clientY; T.x = T.y = 0;
    const s = this.sticks[side]; s.classList.remove('rest'); s.style.left = (e.clientX - 70) + 'px'; s.style.top = (e.clientY - 70) + 'px'; s.style.right = s.style.bottom = 'auto';
    s.firstChild.style.transform = 'translate(0,0)';
  }
  move(e) {
    const L = this.touch.look;
    if (e.pointerId === L.id) { e.preventDefault(); this.drag.x += e.clientX - L.lx; this.drag.y += e.clientY - L.ly; L.lx = e.clientX; L.ly = e.clientY; return; }
    for (const side of ['l', 'r']) {
      const T = this.touch[side]; if (e.pointerId !== T.id) continue;
      e.preventDefault();
      let dx = e.clientX - T.ox, dy = e.clientY - T.oy; const r = Math.hypot(dx, dy);
      if (r > STICK_R) { dx *= STICK_R / r; dy *= STICK_R / r; }
      const n = v => { const a = Math.abs(v) / STICK_R; return Math.sign(v) * (a < 0.07 ? 0 : (a - 0.07) / 0.93); };
      T.x = n(dx); T.y = -n(dy);
      this.sticks[side].firstChild.style.transform = `translate(${dx}px,${dy}px)`;
    }
  }
  up(e) {
    if (e.pointerId === this.touch.look.id) { this.touch.look.id = null; return; }
    for (const side of ['l', 'r']) {
      const T = this.touch[side]; if (e.pointerId !== T.id) continue;
      T.id = null; T.x = T.y = 0; const s = this.sticks[side]; s.classList.add('rest'); s.style.left = s.style.top = s.style.right = s.style.bottom = ''; s.firstChild.style.transform = '';
    }
  }
  // the controller in use rather than the screen (hud.js decides it the same way)
  padNow() { return !!this.G.padActive && (this.G.padInputT || 0) >= Math.max(this.G.hud?.lastTouch || 0, this.keyT || 0); }
  // ---------------------------------------------------------------- the combined input for flight.js
  input(dt) {
    const k = this.keys, P = this.pad, T = this.touch, heli = this.F.type === 'heli', pad = this.padNow();
    const key = (a, b) => (k.has(a) ? 1 : 0) - (k.has(b) ? 1 : 0);
    // the stick: back (down on the screen, S on the keys) is nose up; a light expo on the touch stick
    const ex = v => Math.sign(v) * (0.35 * Math.abs(v) + 0.65 * v * v);
    const pitch = clamp(-ex(T.l.y) - P.ly + key('KeyS', 'KeyW') + key('ArrowDown', 'ArrowUp'), -1, 1);
    const roll = clamp(ex(T.l.x) + P.lx + key('KeyD', 'KeyA') + key('ArrowRight', 'ArrowLeft'), -1, 1);
    // the rudder: L1 / R1 (GTA's), Q / E, the touch buttons; the helicopter's right stick too
    let yaw = clamp(P.r1 - P.l1 + key('KeyE', 'KeyQ') + (this.btn.rr ? 1 : 0) - (this.btn.rl ? 1 : 0), -1, 1);
    let throttle, brake = Math.max(this.btn.brake ? 1 : 0, P.cross, k.has('KeyB') || k.has('Space') ? 1 : 0);
    if (heli) {
      yaw = clamp(yaw + T.r.x, -1, 1);
      // the collective: R2 up, L2 down (as far as they're pressed); centred it holds the height
      throttle = clamp(T.r.y + (P.r2 - P.l2) + key('ShiftLeft', 'ControlLeft') + key('ShiftRight', 'ControlRight') + key('KeyR', 'KeyF'), -1, 1);
    } else {
      // GTA's throttle on the pad: as far as R2 is pressed. The lever and the keys set one that stays where it's left
      const d = key('ShiftLeft', 'ControlLeft') * 0.6 + key('ShiftRight', 'ControlRight') * 0.6;
      if (d) this.throttle = clamp(this.throttle + d * dt, 0, 1);
      if (pad) { this.throttle = P.r2; brake = Math.max(brake, P.l2); }
      throttle = this.throttle;
    }
    const ab = !heli && this.F.type === 'jet' && throttle > 0.97;   // (the afterburner: the throttle all the way)
    const look = { rx: pad ? P.rx : 0, ry: pad ? P.ry : 0, dx: this.drag.x, dy: this.drag.y, back: pad && P.back, held: pad ? Math.hypot(P.rx, P.ry) > 0.15 : T.look.id != null };
    this.drag.x = this.drag.y = 0;
    const out = { pitch, roll, yaw, throttle, ab, brake, look, engine: this.taps.engine, view: this.taps.view, exit: this.taps.exit, gear: this.taps.gear };
    this.taps.engine = this.taps.view = this.taps.exit = this.taps.gear = false;
    return out;
  }
  // the controller (controller.js hands over the pad while flying)
  padInput(pad, tap, axis) {
    const P = this.pad, b = pad.buttons;
    P.lx = axis(0); P.ly = -axis(1); P.rx = axis(2); P.ry = -axis(3);
    P.r2 = b[7]?.value || 0; P.l2 = b[6]?.value || 0;
    P.l1 = b[4]?.pressed ? 1 : 0; P.r1 = b[5]?.pressed ? 1 : 0;
    P.cross = b[0]?.pressed ? 1 : 0; P.back = !!b[11]?.pressed;   // (R3 held: looking behind)
    if (tap(10)) this.taps.gear = true;     // L3: the landing gear
    if (tap(2)) this.taps.engine = true;    // Square
    if (tap(3)) this.taps.exit = true;      // Triangle
    if (tap(17)) this.taps.view = true;     // the touchpad: the camera, as in the cars
  }
  // ---------------------------------------------------------------- per frame
  update() {
    const G = this.G, F = this.F;
    document.body.classList.toggle('flight-on', F.active);
    if (this.el.hidden !== !F.active) {
      this.el.hidden = !F.active;
      if (F.active) { this.throttle = F.st?.throttle || 0; this.el.dataset.kind = F.type; this.shown = {}; this._lev = null; }
      else { for (const s of ['l', 'r']) this.up({ pointerId: this.touch[s].id }); this.touch.look.id = null; this.keys.clear(); }
    }
    if (!G.padActive || !F.active) { const P = this.pad; P.lx = P.ly = P.rx = P.ry = P.r2 = P.l2 = P.l1 = P.r1 = P.cross = 0; P.back = false; }
    if (!F.active) return;
    if (this._st !== F.st) { this._st = F.st; this.throttle = F.st.throttle || 0; this.shown = {}; this._lev = null; }   // (a new flight: the lever where her throttle is)
    this.el.dataset.kind = F.type; this.el.dataset.view = F.view;
    this.el.classList.toggle('hasGear', !!F.hasGear?.());
    // (fit the read-outs round the controls again when the screen, the aircraft or the controls showing change; a frame
    // after, once the page has the change, and with the touch sticks back at rest)
    const lk = innerWidth + 'x' + innerHeight + F.type + document.body.classList.contains('padMode') + (G.hud?.menu?.settings?.size || '');
    if (lk !== this._lk) { this._lk = lk; this._lay = 2; }
    if (this._lay > 0 && --this._lay === 0) { if (this.touch.l.id == null && this.touch.r.id == null) this.layout(); else this._lay = 1; }
    // (v1.5.5) up in the air, Exit is Bail out (parachute.js)
    const bail = !!F.canBail?.(), xb = this.exitB ||= this.el.querySelector('[data-f="exit"]');
    if (this._bail !== bail) { this._bail = bail; xb.querySelector('b').textContent = bail ? 'Bail out' : 'Exit'; xb.classList.toggle('bail', bail); xb.querySelector('svg').outerHTML = bail ? ICON.chute : ICON.exit; }
    if (F.type !== 'heli' && this._lev !== this.throttle) {   // (the knob kept inside the track, the green fill up to it)
      const t = this._lev = this.throttle;
      this.knob.style.bottom = `calc(${(t * 100).toFixed(2)}% - ${(t * 22).toFixed(1)}px)`; this.fill.style.height = `calc(${(t * 100).toFixed(2)}% - ${(t * 22).toFixed(1)}px + 8px)`;
      this.leverEl.classList.toggle('ab', F.type === 'jet' && t > 0.97);
    }
    this.draw();
  }
  set(key, sel, v, attr) {   // a read-out, changed only when what it shows changes
    if (this.shown[key] === v) return; this.shown[key] = v;
    const e = this.q(sel); if (!e) return;
    if (attr === 'class') e.className = v; else if (attr) e.style.setProperty(attr, v); else e.textContent = v;
  }
  // ---------------------------------------------------------------- the read-outs
  draw() {
    const F = this.F, st = F.st, S = st.spec, W = innerWidth, H = innerHeight, r = this.dpr;
    const V = st.v.length(), mph = V * 2.237, alt = st.p.y - (this.G.island?.seaY ?? F.home.y ?? 0), agl = F.agl, ft = alt * 3.281, aglFt = agl * 3.281, fpm = st.v.y * 196.85;
    const hdg = ((90 + heading(st) * 180 / Math.PI) % 360 + 360) % 360;   // 0 north (-z), clockwise
    const pitch = pitchAngle(st), bank = bankAngle(st), heli = S.kind === 'heli';
    // ---- the speed, the throttle under it (the helicopter's collective about its middle)
    this.set('spd', '.spd b', String(Math.round(mph)));
    const thr = heli ? clamp(st.thrustN / Math.max(1, S.mass * 9.81 * S.twr), 0, 1) : st.throttle;
    this.set('thrW', '.spd .thr i', Math.round(thr * 100) + '%', '--w');
    this.set('thrC', '.spd .thr', st.ab > 0.2 ? 'thr ab' : 'thr');
    this.set('thrT', '.spd .thrT', heli ? `ROTOR ${Math.round(st.rpm * 100)}%` : st.ab > 0.2 ? 'AFTERBURNER' : `THR ${Math.round(thr * 100)}%`);
    // ---- the altitude: above the sea, and above the ground under her when that's near
    const ftR = Math.round(ft / 10) * 10;
    this.set('alt', '.alt b', ftR >= 1000 ? ftR.toLocaleString('en-GB') : String(Math.max(0, Math.round(ft))));
    const vsR = Math.round(fpm / 50) * 50;
    this.set('vs', '.alt .vs', Math.abs(vsR) < 50 ? 'LEVEL' : `${vsR > 0 ? '▲' : '▼'} ${Math.abs(vsR).toLocaleString('en-GB')} FPM`);
    this.set('vsC', '.alt .vs', 'vs' + (fpm < -1500 && agl < 300 ? ' bad' : fpm < -1200 ? ' warn' : ''), 'class');
    this.set('agl', '.alt .agl', aglFt < 1000 && !st.onGround && Math.abs(ft - aglFt) > 60 ? `${Math.round(aglFt / 10) * 10} FT ABOVE GROUND` : '');
    // ---- the chips
    const gear = F.gearState?.();   // ('down' | 'up' | 'moving' | null: fixed gear)
    this.set('gear', '[data-c="gear"]', gear ? (gear === 'down' ? 'Gear ▼' : gear === 'up' ? 'Gear ▲' : 'Gear …') : '');
    this.set('gearC', '[data-c="gear"]', gear ? 'on ' + gear : '', 'class');
    this.set('ab', '[data-c="ab"]', st.ab > 0.2 ? 'on' : '', 'class');
    const braking = !heli && (F.ctl?.brake || 0) > 0.05;
    this.set('brk', '[data-c="brk"]', braking ? 'on' : '', 'class');
    this.set('brkT', '[data-c="brk"]', st.onGround ? 'Brakes' : 'Air brake');
    this.set('eng', '[data-c="eng"]', st.engine ? '' : 'on bad', 'class');
    const rotorLow = heli && st.engine && st.rpm < 0.97;
    this.set('rot', '[data-c="rotor"]', rotorLow ? `Rotor ${Math.round(st.rpm * 100)}%` : '');
    this.set('rotC', '[data-c="rotor"]', rotorLow ? 'on warn' : '', 'class');
    // ---- the warnings, and a hint where there's something to do
    const warn = [];
    if (!st.engine) warn.push(['Engine off · press Engine', 'bad']);
    if (!heli && st.stall > 0.15 && !st.onGround) warn.push(['STALL', 'bad flash']);
    if (heli && st.engine && st.rpm < 0.9) warn.push([st.rpm < 0.5 ? 'Rotor spooling up' : 'Low rotor rpm', 'warn']);
    if (!st.onGround && st.v.y < -4 && agl / -st.v.y < (heli ? 3.5 : 6) && agl < 300) warn.push(['PULL UP', 'bad flash']);
    if (gear === 'up' && !st.onGround && agl < 80 && st.v.y < -1) warn.push([this.padNow() ? 'Gear up · L3 to lower it' : 'Gear up · tap Gear', 'warn']);
    const pad = this.padNow();
    if (st.onGround && V < 1 && st.engine && !heli && st.throttle < 0.05) warn.push([pad ? 'R2 to throttle up' : 'Throttle up to taxi', 'hint']);
    if (st.onGround && heli && st.rpm > 0.9 && V < 1) warn.push([pad ? 'R2 to lift off' : 'Collective up to lift off', 'hint']);
    if (st.onGround && !heli && V > (S.arc?.vRot || 30) * 0.92 && V < (S.arc?.vRot || 30) * 1.6 && pitch < 0.04) warn.push([pad ? 'Pull back on the left stick to take off' : 'Pull down on the stick to take off', 'hint']);
    const wk = warn.slice(0, 2).map(w => w.join('|')).join('/');
    if (this.shown.warn !== wk) { this.shown.warn = wk; this.q('.fWarn').innerHTML = warn.slice(0, 2).map(([t, c]) => `<span class="${c}">${t}</span>`).join(''); }
    // ---- the heading strip along the top, the airfield's bearing marked on it
    {
      const c = this.headCx, w = this.headW, h = 34;
      c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
      c.lineWidth = 1.5; c.textBaseline = 'middle'; c.textAlign = 'center';
      const pxd = w / 90;   // (90 degrees across)
      for (let d = Math.ceil((hdg - 47) / 5) * 5; d <= hdg + 47; d += 5) {
        const x = w / 2 + (d - hdg) * pxd, n = ((d % 360) + 360) % 360, edge = 1 - Math.min(1, Math.abs(x - w / 2) / (w / 2)) ** 3;
        c.globalAlpha = edge; c.strokeStyle = '#ffffffb0';
        c.beginPath(); c.moveTo(x, h - 2); c.lineTo(x, h - (n % 10 === 0 ? 9 : 5)); c.stroke();
        if (n % 30 === 0) { c.font = n % 90 === 0 ? '800 12px GCSans,system-ui' : '700 10.5px GCSans,system-ui'; c.fillStyle = n % 90 === 0 ? '#ffffff' : '#ffffffb8'; c.fillText(n % 90 === 0 ? DIRS[n / 45] : String(n / 10).padStart(2, '0'), x, 11); }
      }
      c.globalAlpha = 1;
      const home = F.home, hb = ((Math.atan2(home.x - st.p.x, -(home.z - st.p.z)) * 180 / Math.PI) + 360) % 360, rel = ((hb - hdg + 540) % 360) - 180;
      const hx = w / 2 + clamp(rel, -43, 43) * pxd; c.fillStyle = '#ffd36b'; c.beginPath(); c.moveTo(hx, h - 1); c.lineTo(hx - 4, h - 8); c.lineTo(hx + 4, h - 8); c.fill();
      c.fillStyle = '#0b0f12e6'; c.fillRect(w / 2 - 19, 3, 38, 17); c.strokeStyle = '#ffffff7a'; c.lineWidth = 1; c.strokeRect(w / 2 - 19 + 0.5, 3.5, 37, 16);
      c.font = '800 12px GCSans,system-ui'; c.fillStyle = '#fff'; c.fillText(String(Math.round(hdg) % 360).padStart(3, '0'), w / 2, 12);
    }
    // ---- the attitude ball: the horizon tilted and raised as she banks and pitches, her wings in gold
    {
      const c = this.attCx, s = 60, R = 27;
      c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, s, s);
      c.save(); c.beginPath(); c.arc(s / 2, s / 2, R, 0, Math.PI * 2); c.clip();
      c.translate(s / 2, s / 2); c.rotate(-bank);
      const py = clamp(pitch * 57.3 * 0.75, -R * 1.4, R * 1.4);
      c.fillStyle = '#3a6f9a'; c.fillRect(-R * 2, -R * 2, R * 4, R * 2 + py);
      c.fillStyle = '#5a4630'; c.fillRect(-R * 2, py, R * 4, R * 2);
      c.strokeStyle = '#ffffffd0'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-R * 2, py); c.lineTo(R * 2, py); c.stroke();
      c.lineWidth = 1; c.strokeStyle = '#ffffff70';
      for (const d of [-20, -10, 10, 20]) { const y = py - d * 0.75, l = Math.abs(d) === 10 ? 7 : 11; c.beginPath(); c.moveTo(-l, y); c.lineTo(l, y); c.stroke(); }
      c.restore();
      c.strokeStyle = '#ffd36b'; c.lineWidth = 2.5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s / 2 - 15, s / 2); c.lineTo(s / 2 - 6, s / 2); c.lineTo(s / 2, s / 2 + 4); c.lineTo(s / 2 + 6, s / 2); c.lineTo(s / 2 + 15, s / 2); c.stroke();
      c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(s / 2, s / 2, 1.8, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#ffffff40'; c.lineWidth = 1.5; c.beginPath(); c.arc(s / 2, s / 2, R + 0.5, 0, Math.PI * 2); c.stroke();
    }
    // ---- in the cockpit: a faint horizon line, the pitch ladder and where she's going, over the view
    const c = this.cx, cockpit = F.view === 'cockpit';
    if (cockpit || this._osd) {
      c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, H); this._osd = cockpit;
      if (cockpit) {
        const cxp = W / 2, cyp = H * 0.46, ppd = H / (74 * Math.PI / 180);
        c.save(); c.translate(cxp, cyp); c.rotate(-bank); c.strokeStyle = '#ffffff99'; c.fillStyle = '#ffffffb0'; c.lineWidth = 1.5;
        c.font = '600 10px GCSans,system-ui'; c.textBaseline = 'middle'; c.textAlign = 'left';
        const py = pitch * ppd;
        c.beginPath(); c.moveTo(-170, py); c.lineTo(-46, py); c.moveTo(46, py); c.lineTo(170, py); c.stroke();
        c.globalAlpha = 0.55;
        for (let d = -40; d <= 40; d += 10) {
          if (!d) continue; const y = py - d * Math.PI / 180 * ppd; if (Math.abs(y) > 140) continue;
          c.beginPath(); if (d > 0) { c.moveTo(-54, y); c.lineTo(-24, y); c.moveTo(24, y); c.lineTo(54, y); } else { for (const sx of [-1, 1]) for (let q = 0; q < 3; q++) { c.moveTo(sx * (24 + q * 11), y); c.lineTo(sx * (30 + q * 11), y); } }
          c.stroke(); c.fillText(String(Math.abs(d)), 60, y);
        }
        c.restore();
        if (V > 5) {
          const gam = Math.asin(clamp(st.v.y / V, -1, 1)), fy = cyp + (pitch - gam) * ppd;
          c.strokeStyle = '#ffd36be0'; c.lineWidth = 1.8;
          c.beginPath(); c.arc(cxp, fy, 6, 0, 7); c.moveTo(cxp - 6, fy); c.lineTo(cxp - 15, fy); c.moveTo(cxp + 6, fy); c.lineTo(cxp + 15, fy); c.moveTo(cxp, fy - 6); c.lineTo(cxp, fy - 11); c.stroke();
        }
      }
    }
  }
}
export { SPECS };
