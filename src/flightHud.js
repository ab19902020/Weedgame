// (v1.5.4) Flying's screen and controls (flight.js flies; flightModel.js is the physics).
//   Touch: the left thumb is the stick (it appears where the thumb lands and springs back to the middle): pull down
//          to bring the nose up, push up for nose down, left and right to roll (the helicopter: the cyclic, tilting
//          it the way to go; let go and it hovers). The right side: in the aeroplanes a throttle lever that stays
//          where you leave it (the top notch on the jet is the afterburner); in the helicopter a second stick, up
//          and down the collective (climb and descend; centred holds the height), left and right the pedals.
//          Buttons: Engine, View (chase / cockpit), Brake (held), Exit. Rudder buttons in the aeroplanes.
//   Keyboard: W / S nose down / up (or the arrows), A / D roll, Q / E rudder, Shift / Ctrl throttle (or collective) up
//          and down, B or Space brakes, F afterburner, I engine, V view, G or Esc exit (in the air: bail out, v1.5.5).
//   Controller (controller.js hands the pad over): left stick pitch and roll, right stick left / right rudder (and up
//          / down the collective in the helicopter), R2 / L2 throttle up / down (the collective's up / down in the
//          helicopter), R1 afterburner, Cross brakes (held), Square engine, D-pad view, Triangle exit.
// The instruments, head-up style: airspeed (knots) and altitude (feet) tapes, the heading along the top, a horizon
// line and pitch ladder round the flight-path marker, the throttle and rpm, vertical speed, g, warnings (STALL, PULL
// UP, ENGINE OFF, LOW ROTOR).
import { SPECS, heading, pitchAngle, bankAngle } from './flightModel.js';

const STICK_R = 62;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  engine: svg('<circle cx="12" cy="12" r="8"/><path d="M12 4v8l5 3"/>'),
  view: svg('<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  exit: svg('<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>'),
  brake: svg('<circle cx="12" cy="12" r="8"/><path d="M8 12h8"/>'),
};

export class FlightHud {
  constructor(G) {
    this.G = G; this.F = G.flight;
    this.touch = { l: { id: null, ox: 0, oy: 0, x: 0, y: 0 }, r: { id: null, ox: 0, oy: 0, x: 0, y: 0 } };
    this.pad = { lx: 0, ly: 0, rx: 0, ry: 0, r2: 0, l2: 0, brake: 0, ab: false };
    this.throttle = 0; this.lever = null; this.keys = new Set(); this.btn = { brake: false, rl: false, rr: false }; this.taps = { engine: false, view: false, exit: false };
    const el = this.el = document.createElement('div');
    el.id = 'flightHud'; el.hidden = true;
    el.innerHTML = `<canvas id="fOSD"></canvas>
      <div class="fZone l"></div><div class="fZone r"></div>
      <div class="dStick fl rest"><i></i></div><div class="dStick fr rest"><i></i></div>
      <div class="fLever"><div class="track"><i class="ab"></i><b></b></div><span>Throttle</span></div>
      <div class="fTop"><button data-f="engine">${ICON.engine}<b>Engine</b></button><button data-f="view">${ICON.view}<b>View</b></button><button data-f="exit">${ICON.exit}<b>Exit</b></button></div>
      <button class="fBrake" data-h="brake">${ICON.brake}<span>Brake</span></button>
      <div class="fRud"><button data-h="rl">◀ Rudder</button><button data-h="rr">Rudder ▶</button></div>`;
    document.body.append(el);
    this.cv = el.querySelector('#fOSD'); this.cx = this.cv.getContext('2d');
    this.sticks = { l: el.querySelector('.dStick.fl'), r: el.querySelector('.dStick.fr') };
    this.leverEl = el.querySelector('.fLever'); this.knob = el.querySelector('.fLever b');
    const opts = { passive: false };
    for (const side of ['l', 'r']) el.querySelector('.fZone.' + side).addEventListener('pointerdown', e => this.down(e, side), opts);
    addEventListener('pointermove', e => this.move(e), opts);
    addEventListener('pointerup', e => this.up(e), opts); addEventListener('pointercancel', e => this.up(e), opts);
    for (const b of el.querySelectorAll('[data-f]')) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.taps[b.dataset.f] = true; try { navigator.vibrate?.(8); } catch { /* no haptics */ } });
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
      this.keys.add(e.code);
      if (!e.repeat) { if (e.code === 'KeyI') this.taps.engine = true; else if (e.code === 'KeyV') this.taps.view = true; else if (e.code === 'KeyG' || e.code === 'Escape') this.taps.exit = true; else if (e.code === 'KeyF') this.abLatch = !this.abLatch; }
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('resize', () => this.size()); this.size();
  }
  size() { const r = Math.min(2, devicePixelRatio || 1); this.cv.width = innerWidth * r; this.cv.height = innerHeight * r; this.dpr = r; }
  leverAt(y) { const r = this.leverEl.querySelector('.track').getBoundingClientRect(); this.throttle = clamp(1 - (y - r.top) / r.height, 0, 1); }
  // ---------------------------------------------------------------- touch sticks (as the drone's)
  down(e, side) {
    e.preventDefault(); const T = this.touch[side]; if (T.id != null) return;
    if (side === 'r' && this.F.type !== 'heli') return;   // (the aeroplanes' right side is the lever and the buttons)
    T.id = e.pointerId; T.ox = e.clientX; T.oy = e.clientY; T.x = T.y = 0;
    const s = this.sticks[side]; s.classList.remove('rest'); s.style.left = (e.clientX - 70) + 'px'; s.style.top = (e.clientY - 70) + 'px'; s.style.right = s.style.bottom = 'auto';
    s.firstChild.style.transform = 'translate(0,0)';
  }
  move(e) {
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
    for (const side of ['l', 'r']) {
      const T = this.touch[side]; if (e.pointerId !== T.id) continue;
      T.id = null; T.x = T.y = 0; const s = this.sticks[side]; s.classList.add('rest'); s.style.left = s.style.top = s.style.right = s.style.bottom = ''; s.firstChild.style.transform = '';
    }
  }
  // ---------------------------------------------------------------- the combined input for flight.js
  input(dt) {
    const k = this.keys, P = this.pad, T = this.touch, heli = this.F.type === 'heli';
    const key = (a, b) => (k.has(a) ? 1 : 0) - (k.has(b) ? 1 : 0);
    // the stick: back (down on the screen, S on the keys) is nose up; a light expo on the touch stick
    const ex = v => Math.sign(v) * (0.35 * Math.abs(v) + 0.65 * v * v);
    const inv = this.G.menu?.settings?.flightInvert === 'On' || this.G.hud?.menu?.settings?.flightInvert === 'On' ? -1 : 1;
    const pitch = clamp(-ex(T.l.y) * inv + P.ly * -1 * inv + key('KeyS', 'KeyW') + key('ArrowDown', 'ArrowUp'), -1, 1);
    const roll = clamp(ex(T.l.x) + P.lx + key('KeyD', 'KeyA') + key('ArrowRight', 'ArrowLeft'), -1, 1);
    let yaw = clamp(P.rx + key('KeyE', 'KeyQ') + (this.btn.rr ? 1 : 0) - (this.btn.rl ? 1 : 0), -1, 1);
    let throttle;
    if (heli) {
      yaw = clamp(yaw + T.r.x, -1, 1);
      throttle = clamp(T.r.y + P.ry * -1 + (P.r2 - P.l2) + key('ShiftLeft', 'ControlLeft') + key('ShiftRight', 'ControlRight') + key('KeyR', 'KeyF'), -1, 1);
    } else {
      const d = (P.r2 - P.l2) * 0.7 + key('ShiftLeft', 'ControlLeft') * 0.6 + key('ShiftRight', 'ControlRight') * 0.6 + key('KeyR', 'KeyF') * 0;
      this.throttle = clamp(this.throttle + d * dt, 0, 1);
      throttle = this.throttle;
    }
    const ab = !heli && this.F.type === 'jet' && throttle > 0.97 && (this.throttleTopAB() || P.ab || this.abLatch || k.has('ShiftLeft'));
    const out = { pitch, roll, yaw, throttle, ab, brake: Math.max(this.btn.brake ? 1 : 0, P.brake, k.has('KeyB') || k.has('Space') ? 1 : 0),
      engine: this.taps.engine, view: this.taps.view, exit: this.taps.exit };
    this.taps.engine = this.taps.view = this.taps.exit = false;
    return out;
  }
  throttleTopAB() { return this.throttle > 0.97; }
  // the controller (controller.js hands over the pad while flying)
  padInput(pad, tap, axis) {
    const P = this.pad;
    P.lx = axis(0); P.ly = -axis(1); P.rx = axis(2); P.ry = -axis(3);
    P.r2 = pad.buttons[7]?.value || 0; P.l2 = pad.buttons[6]?.value || 0;
    P.brake = pad.buttons[0]?.pressed ? 1 : 0;
    if (tap(5)) P.ab = !P.ab;          // R1: afterburner on / off
    if (tap(2)) this.taps.engine = true; // Square
    if (tap(3)) this.taps.exit = true;   // Triangle
    if (tap(12) || tap(13) || tap(14) || tap(15)) this.taps.view = true;
  }
  // ---------------------------------------------------------------- per frame
  update() {
    const G = this.G, F = this.F;
    document.body.classList.toggle('flight-on', F.active);
    if (this.el.hidden !== !F.active) {
      this.el.hidden = !F.active;
      if (F.active) { this.throttle = F.st?.throttle || 0; this.el.dataset.kind = F.type; this.abLatch = false; this.pad.ab = false; }
      else { for (const s of ['l', 'r']) this.up({ pointerId: this.touch[s].id }); this.keys.clear(); }
    }
    if (!G.padActive || !F.active) { const P = this.pad; P.lx = P.ly = P.rx = P.ry = P.r2 = P.l2 = P.brake = 0; }
    if (!F.active) return;
    this.el.dataset.kind = F.type;
    // (v1.5.5) up in the air, Exit is Bail out (parachute.js)
    const bail = !!F.canBail?.(), xb = this.exitB ||= this.el.querySelector('[data-f="exit"] b');
    if (xb && this._bail !== bail) { this._bail = bail; xb.textContent = bail ? 'Bail out' : 'Exit'; this.el.querySelector('[data-f="exit"]').classList.toggle('bail', bail); }
    if (F.type !== 'heli') { this.knob.style.bottom = (this.throttle * 100) + '%'; this.leverEl.classList.toggle('ab', F.type === 'jet' && this.throttle > 0.97); }
    this.draw();
  }
  // ---------------------------------------------------------------- the instruments
  draw() {
    const c = this.cx, F = this.F, st = F.st, S = st.spec, r = this.dpr, W = innerWidth, H = innerHeight;
    c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, H);
    const ink = '#8dffb2', dim = 'rgba(160,255,195,0.75)', warnC = '#ffcf3a', badC = '#ff5a4a';
    c.lineWidth = 1.6; c.textBaseline = 'middle';
    const text = (t, x, y, al = 'left', col = ink, f = '600 13px system-ui') => { c.font = f; c.textAlign = al; c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.55)'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); c.lineWidth = 1.6; };
    const V = st.v.length(), kt = V * 1.944, alt = st.p.y - (F.home.y || 0), agl = F.agl, ft = alt * 3.281, aglFt = agl * 3.281, vs = st.v.y * 196.85;
    const hdg = ((90 + heading(st) * 180 / Math.PI) % 360 + 360) % 360;   // 0 north (-z), clockwise
    const pitch = pitchAngle(st), bank = bankAngle(st), cxp = W / 2, cyp = H * 0.46;
    const ppd = H / (70 * Math.PI / 180);   // pixels a radian, near enough the camera's
    // ---- the horizon and pitch ladder, round the middle
    c.save(); c.beginPath(); c.rect(cxp - 170, cyp - 150, 340, 300); c.clip();
    c.translate(cxp, cyp); c.rotate(-bank); c.strokeStyle = ink; c.fillStyle = ink;
    const py = pitch * ppd;
    c.beginPath(); c.moveTo(-160, py); c.lineTo(-50, py); c.moveTo(50, py); c.lineTo(160, py); c.stroke();
    for (let d = -60; d <= 60; d += 10) {
      if (!d) continue; const y = py - d * Math.PI / 180 * ppd; if (Math.abs(y) > 150) continue;
      c.globalAlpha = 0.7; c.beginPath();
      if (d > 0) { c.moveTo(-60, y); c.lineTo(-25, y); c.moveTo(25, y); c.lineTo(60, y); } else { for (const sx of [-1, 1]) { for (let q = 0; q < 3; q++) { c.moveTo(sx * (25 + q * 12), y); c.lineTo(sx * (31 + q * 12), y); } } }
      c.stroke(); c.globalAlpha = 1; text(String(Math.abs(d)), 66, y, 'left', dim, '600 11px system-ui');
    }
    c.restore();
    // the aircraft's datum (a W) and the flight path marker
    c.strokeStyle = ink; c.beginPath(); c.moveTo(cxp - 24, cyp); c.lineTo(cxp - 12, cyp); c.lineTo(cxp - 6, cyp + 7); c.lineTo(cxp, cyp); c.lineTo(cxp + 6, cyp + 7); c.lineTo(cxp + 12, cyp); c.lineTo(cxp + 24, cyp); c.stroke();
    if (V > 5 && F.view === 'cockpit') {
      const gam = Math.asin(clamp(st.v.y / V, -1, 1)), fx = cxp, fy = cyp + (pitch - gam) * ppd;
      c.beginPath(); c.arc(fx, fy, 6, 0, 7); c.moveTo(fx - 6, fy); c.lineTo(fx - 15, fy); c.moveTo(fx + 6, fy); c.lineTo(fx + 15, fy); c.moveTo(fx, fy - 6); c.lineTo(fx, fy - 11); c.stroke();
    }
    // ---- the speed tape (left) and the altitude tape (right)
    const tape = (x, val, step, label, unit, al) => {
      const h = 220, y0 = cyp - h / 2; c.fillStyle = 'rgba(0,20,10,0.32)'; c.fillRect(x - 32, y0, 64, h);
      c.save(); c.beginPath(); c.rect(x - 32, y0, 64, h); c.clip();
      const px = 2.2 * 10 / step;
      for (let k = Math.floor((val - 60 * step / 10) / step) * step; k <= val + 60 * step / 10; k += step) {
        const y = cyp - (k - val) * px; c.strokeStyle = dim; c.beginPath();
        const big = Math.round(k / step) % 2 === 0; c.moveTo(al === 'l' ? x + 32 : x - 32, y); c.lineTo(al === 'l' ? x + (big ? 20 : 26) : x - (big ? 20 : 26), y); c.stroke();
        if (big && k >= 0) text(String(Math.round(k)), al === 'l' ? x + 14 : x - 14, y, al === 'l' ? 'right' : 'left', dim, '600 11px system-ui');
      }
      c.restore();
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(x - 36, cyp - 13, 72, 26); c.strokeStyle = ink; c.strokeRect(x - 36, cyp - 13, 72, 26);
      text(String(Math.round(val)), x, cyp, 'center', ink, '700 15px system-ui');
      text(label, x, y0 - 12, 'center', dim, '600 11px system-ui'); text(unit, x, y0 + h + 12, 'center', dim, '600 11px system-ui');
    };
    const sx = Math.max(60, cxp - 230), ax = Math.min(W - 60, cxp + 230);
    tape(sx, kt, 10, 'IAS', 'KT', 'l');
    tape(ax, ft, 100, 'ALT', 'FT', 'r');
    text(`VS ${vs >= 0 ? '+' : ''}${Math.round(vs / 10) * 10}`, ax, cyp + 142, 'center', vs < -1200 ? warnC : dim, '600 12px system-ui');
    text(`RA ${aglFt < 2500 ? Math.round(aglFt) : '----'}`, ax, cyp + 158, 'center', aglFt < 200 ? warnC : dim, '600 12px system-ui');
    if (S.kind === 'plane') { text(`G ${st.g.toFixed(1)}`, sx, cyp + 142, 'center', st.g > S.nMax * 0.9 ? warnC : dim, '600 12px system-ui'); text(`α ${(st.alpha * 57.3).toFixed(0)}°`, sx, cyp + 158, 'center', st.stall > 0.1 ? badC : dim, '600 12px system-ui'); }
    else text(`GS ${Math.round(Math.hypot(st.v.x, st.v.z) * 1.944)} KT`, sx, cyp + 142, 'center', dim, '600 12px system-ui');
    // ---- the heading tape along the top
    const tw = Math.min(360, W * 0.4), tx = cxp - tw / 2, ty = 34;
    c.fillStyle = 'rgba(0,20,10,0.32)'; c.fillRect(tx, ty - 14, tw, 28);
    c.save(); c.beginPath(); c.rect(tx, ty - 14, tw, 28); c.clip();
    for (let d = -60; d <= 60; d += 5) {
      const a = Math.round(hdg / 5) * 5 + d, x = cxp + (a - hdg) * tw / 120, n = ((a % 360) + 360) % 360;
      c.strokeStyle = dim; c.beginPath(); c.moveTo(x, ty + 14); c.lineTo(x, ty + (n % 10 === 0 ? 4 : 9)); c.stroke();
      if (n % 30 === 0) text(n % 90 === 0 ? DIRS[n / 45] : String(n / 10).padStart(2, '0'), x, ty - 4, 'center', ink, '600 11px system-ui');
    }
    c.restore();
    text(String(Math.round(hdg) % 360).padStart(3, '0'), cxp, ty + 26, 'center', ink, '700 13px system-ui');
    // the airfield's bearing on the tape (a little runway mark)
    const home = F.home, hb = ((Math.atan2(home.x - st.p.x, -(home.z - st.p.z)) * 180 / Math.PI) + 360) % 360, rel = ((hb - hdg + 540) % 360) - 180;
    const hx = cxp + clamp(rel, -58, 58) * tw / 120; c.fillStyle = '#5fd0ff'; c.fillRect(hx - 2, ty + 10, 4, 8);
    const dHome = Math.hypot(home.x - st.p.x, home.z - st.p.z);
    if (dHome > 300) text(`LODDON VALE ${(dHome / 1852).toFixed(1)} NM`, cxp, ty + 44, 'center', '#5fd0ff', '600 11px system-ui');
    // ---- the engine (bottom left, above the stick)
    const ex = 18, ey = H - 214;
    c.fillStyle = 'rgba(0,20,10,0.38)'; c.fillRect(ex - 6, ey - 16, 150, 58);
    if (S.kind === 'heli') {
      text(`ROTOR ${Math.round(st.rpm * 100)}%`, ex, ey, 'left', st.rpm < 0.9 && st.engine ? warnC : ink, '700 13px system-ui');
      text(`TORQUE ${Math.round(st.throttle * 100)}%`, ex, ey + 18, 'left', st.throttle > 0.95 ? warnC : dim, '600 12px system-ui');
    } else {
      const thr = st.throttle; c.strokeStyle = ink; c.strokeRect(ex, ey - 6, 120, 10); c.fillStyle = st.ab > 0.2 ? '#ff9a3a' : ink; c.fillRect(ex, ey - 6, 120 * thr, 10);
      text(st.ab > 0.2 ? 'A/B LIT' : `THR ${Math.round(thr * 100)}%`, ex, ey + 16, 'left', st.ab > 0.2 ? '#ffb070' : dim, '700 12px system-ui');
      text(`${S.ab ? 'N2' : 'RPM'} ${S.ab ? Math.round(st.rpm * 100) + '%' : Math.round(650 + 2050 * st.rpm)}`, ex + 78, ey + 16, 'left', dim, '600 11px system-ui');
    }
    text(st.engine ? (st.onGround ? 'ON THE GROUND' : 'AIRBORNE') : 'ENGINE OFF', ex, ey + 34, 'left', st.engine ? dim : badC, '600 11px system-ui');
    // ---- warnings
    const warn = [];
    if (!st.engine) warn.push(['ENGINE OFF · PRESS ENGINE', badC]);
    if (S.kind === 'plane' && st.stall > 0.15 && !st.onGround) warn.push(['STALL', badC]);
    if (S.kind === 'heli' && st.engine && st.rpm < 0.9) warn.push([st.rpm < 0.5 ? 'ROTOR SPOOLING UP' : 'LOW ROTOR RPM', warnC]);
    // terrain closure: falling towards the ground with under ~6 s to go
    if (!st.onGround && st.v.y < -4 && agl / -st.v.y < (S.kind === 'heli' ? 3.5 : 6) && agl < 300) warn.push(['PULL UP', badC]);
    if (st.onGround && V < 1 && st.engine && S.kind === 'plane' && (this.throttle < 0.05)) warn.push(['THROTTLE UP TO TAXI', 'rgba(140,255,190,0.95)']);
    if (st.onGround && S.kind === 'heli' && st.rpm > 0.9 && V < 1) warn.push(['COLLECTIVE UP TO LIFT OFF', 'rgba(140,255,190,0.95)']);
    const blink = Math.floor(performance.now() / 300) % 2;
    warn.slice(0, 3).forEach(([t, col], i) => { if (col === badC && !blink && t !== 'ENGINE OFF · PRESS ENGINE') return; c.font = '800 15px system-ui'; const w = c.measureText(t).width + 26; c.fillStyle = 'rgba(10,12,14,0.6)'; c.fillRect(cxp - w / 2, cyp - 118 + i * 30 - 12, w, 26); text(t, cxp, cyp - 118 + i * 30 + 1, 'center', col, '800 15px system-ui'); });
    if (st.engine && st.onGround && st.v.length() < 0.5 && this.btn.brake) text('BRAKES', cxp, cyp + 64, 'center', warnC, '700 12px system-ui');
  }
}
export { SPECS };
