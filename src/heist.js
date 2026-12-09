// (v1.7.8) Robbing a bank, and the sixty seconds (the numbers: breakInData.js).
//
// Nothing goes to the police by itself. What brings them is someone in the branch raising the alarm: a teller you hold
// up reaches for the button under the counter, the guard or the manager hits theirs, a customer gets their phone out
// and rings 999. Each one who sees what you're doing (the hold-up, the vault, the safe, a shot fired, someone shot)
// takes a moment to do it (a red marker over them fills as they go for it): put them down first, or do it where
// nobody can see, and nobody knows. Kill everyone in there and nobody rings anyone.
//
// Once the alarm's gone, the police are SIXTY SECONDS out (the countdown on screen). Get out and get well away (and out
// of sight) before they get there, and they find an empty branch. Still inside, or close by, when they pull up, and
// they're on to you: two stars for a teller's drawer, three for the vault.
import * as THREE from 'three/webgpu';
import { POLICE_SECS, ALARM_REACT, CLEAR_DIST, SEE_R } from './breakInData.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const SHOUT = { staff: ['Hitting the alarm!', '…', 'Stay calm, everyone…'], customer: ['Police, please — there\'s a robbery at the bank!', 'Someone\'s robbing the bank!'], guard: ['Alarm! Alarm!', 'Code red, front of house!'] };

export class Heist {
  constructor(G) {
    this.G = G; this.alarm = null; this.watch = []; this._v = new THREE.Vector3();
    this.el = null; this.marks = [];
  }
  get active() { return !!this.alarm || this.watch.length > 0 || !!this.G.interiors?.bankJobs?.job; }
  I() { return this.G.interiors; }
  people(b) { return this.I()?.banks?.people(b) || []; }
  // someone in the branch can see Cal: on his floor, near enough, nothing in the way
  sees(b, a, me) {
    if (a.dead || a.gone || a.impact || a.down > 0.5 || (a.fall || 0) > 0.5) return false;
    const d = Math.hypot(a.x - me.x, a.z - me.z); if (d > SEE_R || Math.abs((a.floorY ?? a.y) - me.y) > 1.5) return false;
    const I = this.I(), [ax, ay] = I.toLocal(b.site, a.x, a.z), [mx, my] = I.toLocal(b.site, me.x, me.z);
    return b.plan.ray(ax, ay, mx, my, (a.floorY ?? a.y) - b.floor0 + 1.4) > 0.97;
  }
  role(a) { return a.guard ? 'guard' : a.manager ? 'manager' : a.staff ? 'staff' : 'customer'; }
  // a crime in a branch (bankJobs.js, indoorHurt.js): everyone who saw it goes for the alarm
  // (heard: a shot, which everyone in there hears, seen or not)
  crime(b, level, what, heard = false) {
    const G = this.G, me = G.brothers.me;
    if (this.alarm) { if (this.alarm.b === b && level > this.alarm.level) this.alarm.level = level; return; }
    let n = 0;
    for (const a of this.people(b)) {
      if (this.watch.some(w => w.a === a) || a.dead || a.gone || a.impact) continue;
      if (!(heard ? (a.fall || 0) < 0.5 : this.sees(b, a, me))) continue;
      const r = this.role(a);
      this.watch.push({ a, b, t: 0, at: ALARM_REACT[r === 'manager' ? 'manager' : r] * (0.8 + Math.random() * 0.45), level, what, role: r });
      n++;
    }
    for (const w of this.watch) if (w.b === b && w.level < level) { w.level = level; w.what = what; }
    if (n) G.hud?.toast?.(n === 1 ? 'Someone’s going for the alarm: stop them' : `${n} of them are going for the alarm: stop them`, 2.6);
  }
  // a killing in a branch (indoorHurt.js report): whoever saw it
  killing(b, victim) { void victim; this.crime(b, 3, 'a shooting'); }
  raise(b, level, what, by) {
    const G = this.G, s = b.site;
    this.watch = this.watch.filter(w => w.b !== b);
    if (this.alarm) return;
    this.alarm = { b, s, t: POLICE_SECS, level, what, x: s.dx, z: s.dz };
    if (by) G.hud?.toast?.(`${by.role === 'customer' ? 'Customer' : by.role === 'guard' ? 'Guard' : 'Staff'}: “${pick(SHOUT[by.role === 'manager' ? 'staff' : by.role] || SHOUT.staff)}”`, 3);
    G.hud?.banner?.(`The alarm’s gone at ${s.name || 'the bank'} · police in ${POLICE_SECS} seconds: get out and get away`, 'pursuit', 5);
    G.peds?.disturb?.(s.dx, s.dz, 50, 'gun');
    G.haptics?.rumble?.(0.6, 0.4, 300);
  }
  arrive() {
    const G = this.G, A = this.alarm, me = G.brothers.me, W = G.wanted; this.alarm = null;
    const d = Math.hypot(me.x - A.x, me.z - A.z), inside = me.inside === A.s.id;
    const seen = inside || d < CLEAR_DIST * 0.35 || (d < CLEAR_DIST && (W?.los?.(A.x, (G.tiles.ground(A.x, A.z) ?? me.y) + 1.6, A.z, me.x, me.y + 1.5, me.z) ?? true));
    if (seen) {
      W?.setLevel?.(Math.max(A.level, W.level || 0), `Police at ${A.s.name || 'the bank'}: they’re on to you`);
      W?.spotted?.(me);
    } else G.hud?.banner?.(`The police are at ${A.s.name || 'the bank'}. You’re long gone`, 'clear', 5);
  }
  update(dt) {
    const G = this.G, me = G.brothers.me;
    for (let i = this.watch.length - 1; i >= 0; i--) {
      const w = this.watch[i]; if (!w) continue;   // (raise() below drops the branch's other watchers from the list)
      const a = w.a;
      // put down, shot, run out of the door (they ring it in from the street: quicker), or the branch left behind
      if (a.dead || a.impact || (a.fall || 0) > 0.5 || this.I()?.built.get(w.b.site.id) !== w.b) { this.watch.splice(i, 1); continue; }
      if (a.gone) { w.t = Math.max(w.t, w.at - 1.5); }
      w.t += dt;
      if (!a.gone && !a.scared) { a.pose = w.role === 'customer' ? 'phone' : 'idle'; a.speedNow = 0; }
      if (w.t >= w.at) { this.watch.splice(i, 1); this.raise(w.b, w.level, w.what, w); }
    }
    if (this.alarm) { this.alarm.t -= dt; if (this.alarm.t <= 0) this.arrive(); }
    // a job going on (the drawer, the vault, the safe): anyone who comes into view of it goes for the alarm too
    const J = this.I()?.bankJobs?.job;
    if (J && !this.alarm && (this._jt = (this._jt || 0) - dt) <= 0) { this._jt = 0.8; this.crime(J.IN, J.kind === 'vault' ? 3 : 2, J.kind === 'vault' ? 'the vault' : J.kind === 'safe' ? 'the manager’s safe' : 'an armed hold-up'); }
    this.draw();
  }
  // the countdown, and a marker over each one going for the alarm
  draw() {
    if (typeof document === 'undefined') return;
    if (!this.el) {
      const el = this.el = document.createElement('div'); el.id = 'heistTimer'; el.hidden = true; el.innerHTML = '<small>POLICE ARRIVING</small><b>1:00</b><i></i>';
      (document.getElementById('hud') || document.body).appendChild(el);
    }
    const A = this.alarm;
    if (!A) { if (!this.el.hidden) this.el.hidden = true; }
    else {
      this.el.hidden = false; const t = Math.max(0, A.t), sec = Math.ceil(t), txt = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
      const b = this.el.querySelector('b'); if (b.textContent !== txt) b.textContent = txt;
      this.el.querySelector('i').style.transform = `scaleX(${(t / POLICE_SECS).toFixed(3)})`;
      this.el.classList.toggle('late', t < 15);
    }
    // markers: a red ring filling over whoever's going for the alarm
    const cam = this.G.camera;
    for (let k = 0; k < Math.max(this.watch.length, this.marks.length); k++) {
      const w = this.watch[k];
      let m = this.marks[k];
      if (!w) { if (m && !m.hidden) m.hidden = true; continue; }
      if (!m) { m = this.marks[k] = document.createElement('div'); m.className = 'alarmMark'; m.innerHTML = '<b>!</b>'; document.body.appendChild(m); }
      const v = this._v.set(w.a.x, (w.a.floorY ?? w.a.y) + 2.1, w.a.z).project(cam);
      if (v.z > 1) { m.hidden = true; continue; }
      m.hidden = false;
      m.style.transform = `translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(0)}px, ${((0.5 - v.y * 0.5) * innerHeight).toFixed(0)}px) translate(-50%, -100%)`;
      m.style.setProperty('--p', Math.min(1, w.t / w.at).toFixed(3));
    }
  }
}
