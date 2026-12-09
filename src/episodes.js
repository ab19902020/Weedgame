// The story (v1.7.5). Episode One, "Hold Tight". A new game starts in free roam. After a minute or so Cal's phone goes:
// his cousin Ollie. Answer it, or decline it and carry on playing; he rings back a few minutes later, as often as it
// takes. On the call he's whispering, terrified: he's been bagged and thrown in the boot of a car, and they're going to
// kill him. He's shared his location. Cal goes after him:
//  - the blue dot on the map is Ollie's phone: two men in a grey saloon on a main road a couple of miles off, heading
//    away (planRoute: about three miles of driving from wherever Cal is when he answers)
//  - catch them, and stop the car without killing him: shoot the tyres out or ram it (rounds into the boot, a hard
//    hit, or the car catching fire, and Ollie doesn't make it)
//  - (v1.7.5 rework) the car stopped, the two of them bail out and leg it. Up to you: drop them, or let them run
//  - at the back of the car, Triangle: Cal shoots the lock off, the boot lid swings up and Ollie climbs out
//  - he gets in with you and you run him home to Whitley; he says he owes you, and he'll call you soon
// Ollie is the Tripo "man in a jacket" (green bomber, white tee, jeans) and the kidnappers the "man in a tracksuit",
// one in black and one in navy, each on his own Tripo rig (riggedPeople.js 'ollie', 'goonA', 'goonB';
// tools/characters/tripo_npc.sh).
// The lines are Fish Audio recordings (www/data/vo/ep1.json, www/audio/ep1/, tools/audio/fish_vo.py ep1) with lip
// sync tracks: the speaker's mouth moves with the line (riggedPeople.js lipSync; Cal's jaw is added to his rig at
// runtime). While a scene plays the screen is letterboxed, the subtitles name who's talking, and Cal's own chatter
// (playerVoice.js) keeps quiet.
import * as THREE from 'three/webgpu';
import { mouthAt } from './barks.js';
import { People } from './characters.js';

const SPEAKER = { CAL: { name: 'Cal', col: '#8fd0ff' }, OLLIE: { name: 'Ollie', col: '#ffcd6b' }, GOON1: { name: 'Kidnapper', col: '#ff8a7a' }, GOON2: { name: 'Kidnapper', col: '#ff8a7a' } };
const OLLIE_DOOR = { x: -6787, z: -209 };           // Ollie's mum's terrace in Whitley
export const EP1 = {
  firstRing: 50, savedRing: 75, recall: 200, ringFor: 24,   // seconds: the first call (a new game, a saved one), again after a no, unanswered
  near: [2500, 3200], len: [3800, 6500],                    // metres: where the dot starts (as the crow flies), how far it can run
  fleeFar: 85,          // a kidnapper this far off is away
  carHp: 100, ollieHp: 100,
  bullet: 1.4,          // the car's health per round (scaled by the weapon's damage)
  bootRound: 11,        // Ollie's health per round into the boot
  // (v1.7.5) ramming's the way to stop them (there's no shooting from the wheel): any solid knock counts (the closing
  // speed of the hit, so a nudge from behind at 4 m/s is a hit), counted once per contact; clip a back corner and
  // they spin (the PIT); only a hard smash square into the boot hurts Ollie
  ram: { min: 2, base: 7, k: 3.2, max: 26, cool: 0.5 }, ollieRam: { min: 14, k: 1.3 }, pit: { spin: 1.7, w: 2.6, hp: 55 },
  spawnR: 480,          // the real car takes over from the dot this close
  spotR: 80,            // close enough that they know they're being followed
  lostR: 520, lostT: 9, // this far off for this long in the chase: gone
  goonHp: 100,
  home: [1300, 2700], homeFar: 3200,   // metres from where the car was stopped: his mum's house (Whitley, if it's this near)
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// carPhysics.js: which way the yaw rate (ph.w) goes for a positive steer (checked: tools/test, v1.7.5)
const STEER_YAW = 1;
// Ollie sat in your passenger seat: his figure leant back this far (radians) from the rig's chair-sit, as a car seat reclines
const SEAT_RECLINE = 0.33;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

// the sun's height (radians) at a time, as weather.js works it out: for finding dusk on the day of the save
export function sunElevation(ms) {
  const d = new Date(ms), start = Date.UTC(d.getUTCFullYear(), 0, 0), doy = (d.getTime() - start) / 86400000, g = 2 * Math.PI / 365 * (doy - 1);
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const utcMin = d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60, tst = utcMin + eqt + 4 * -0.95, ha = (tst / 4 - 180) * Math.PI / 180, lat = 51.45 * Math.PI / 180;
  return Math.PI / 2 - Math.acos(clamp(Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha), -1, 1));
}
// the hour (local, as world.setHour takes it) just after sunset on that day: the light going, not yet night
export function duskHour(ms, below = -3.2) {
  const d = new Date(ms);
  for (let m = 14 * 60; m < 23 * 60; m += 2) { d.setHours(Math.floor(m / 60), m % 60, 0, 0); if (sunElevation(d.getTime()) < below * Math.PI / 180) return m / 60; }
  return 19.5;
}
// the points along a route of half-edges (network.js), every `step` metres: { x, z, d, h, s }
export function samplePath(net, hs, step = 15) {
  const out = [], o = [0, 0, 0, 0, 0]; let d = 0;
  for (const h of hs) {
    const L = net.len[h >> 1];
    for (let s = 0; s < L; s += step) { net.at(h, s, o); const p = out.at(-1); if (p) d += Math.hypot(o[0] - p.x, o[2] - p.z); out.push({ x: o[0], z: o[2], dx: o[3], dz: o[4], d, h, s }); }
  }
  return out;
}
// the point `d` metres along a sampled path
export function pathAt(P, d) {
  if (!P.length) return null;
  if (d <= 0) return { ...P[0], i: 0 };
  let lo = 0, hi = P.length - 1;
  if (d >= P[hi].d) return { ...P[hi], i: hi };
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m].d <= d) lo = m; else hi = m; }
  const a = P[lo], b = P[hi], t = (d - a.d) / Math.max(1e-6, b.d - a.d);
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: a.dx, dz: a.dz, d, h: a.h, s: a.s + (b.d - a.d) * t * (a.h === b.h ? 1 : 0), i: lo };
}
// how fast the dot runs ahead of you (metres a second): slowly while you're still getting going, and never away out
// of reach, so you catch it after about three miles of driving
export function dotSpeed(dist, started) {
  if (!started) return 2;
  return dist > 2500 ? 6 : dist > 1500 ? 9 : dist > 800 ? 12 : 16;
}
// Ollie's route, from where Cal is (x, z): the kidnappers' car on a main road `near` metres off, heading away from him,
// and the way on from there for `len` metres. The half-edges and the sampled points, or null
const MAJOR = /^(motorway|trunk|primary|secondary)$/;
export function planRoute(net, x, z, rand = Math.random, near = EP1.near, len = EP1.len) {
  const o = [0, 0, 0, 0, 0], starts = [], ends = [];
  for (let e = 0; e < net.len.length; e++) {
    if (net.dead?.[e] || !(net.flags[e] & 16) || !MAJOR.test(net.classes[net.cls[e]] || '') || net.len[e] < 40) continue;
    net.at(e * 2, net.len[e] / 2, o);
    const dx = o[0] - x, dz = o[2] - z, d = Math.hypot(dx, dz);
    if (d >= near[0] && d <= near[1]) {
      const dot = (o[3] * dx + o[4] * dz) / d, one = net.flags[e] & 1;
      if (dot > 0.35) starts.push(e * 2); else if (dot < -0.35 && !one) starts.push(e * 2 + 1);
    }
    if (d > near[0] + 1500 && d < near[1] + len[1]) ends.push({ e, x: o[0], z: o[2] });
  }
  for (let tries = 0; tries < 24 && starts.length; tries++) {
    const h0 = starts.splice(Math.floor(rand() * starts.length), 1)[0];
    net.at(h0, net.len[h0 >> 1] / 2, o);
    const sx = o[0], sz = o[2], ax = sx - x, az = sz - z, al = Math.hypot(ax, az);
    // an end further on, away from Cal, about the right distance on
    const far = ends.filter(q => { const qx = q.x - sx, qz = q.z - sz, d = Math.hypot(qx, qz); return d > len[0] * 0.6 && d < len[1] * 0.85 && (qx * ax + qz * az) / (d * al) > 0.2; });
    for (let k = 0; k < 4 && far.length; k++) {
      const q = far.splice(Math.floor(rand() * far.length), 1)[0], one = net.flags[q.e] & 1;
      const h1 = q.e * 2 + (one ? 0 : rand() < 0.5 ? 1 : 0);
      const mid = net.route(net.endNode(h0), net.startNode(h1), { noService: true });
      if (!mid) continue;
      const hs = [h0, ...mid, h1], P = samplePath(net, hs);
      const L = P.at(-1)?.d || 0;
      if (L >= len[0] && L <= len[1] * 1.3) return { hs, P };
    }
  }
  return null;
}

const STILL = {
  held: new Set(), pressed: new Set(), keys: new Set(), padRun: false, padBrake: true, assists: 1,
  consume: () => false, takeLook: () => ({ dx: 0, dy: 0 }), axis: () => ({ x: 0, y: 0 }),
  driveControls: () => ({ steer: 0, gas: 0, brake: 0, lean: 0, body: 0, clutch: false, tricks: 0 }),
};

export class Episodes {
  constructor(G) {
    this.G = G; this.st = null; this.t = 0; this.actors = []; this.q = []; this.cur = null; this.buf = new Map(); this.lines = null; this.lips = {};
    this.hold = false; this.cam = null; this.scene = false; this.flags = {};
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1);
    G.events?.on('impact', e => this.onImpact(e));
  }
  get speaking() { return !!this.cur?.src; }
  get active() { return !!this.st && this.st !== 'done'; }
  // ---------------------------------------------------------------- the lines
  load() {
    if (this._loading) return this._loading;
    return this._loading = Promise.all([
      fetch('data/vo/ep1.json').then(r => r.ok ? r.json() : null).catch(() => null),
      fetch('audio/ep1/index.json').then(r => r.ok ? r.json() : []).catch(() => []),
      fetch('audio/ep1/lipsync.json').then(r => r.ok ? r.json() : {}).catch(() => ({})),
    ]).then(([d, have, lips]) => {
      const H = new Set(have); this.lines = new Map(); this.lips = lips || {};
      for (const l of d?.lines || []) this.lines.set(l.id, { id: l.id, who: l.voice, text: l.text, rec: H.has(l.id), muffled: l.fx === 'boot', call: l.fx === 'call' });
      // the whole call and the first scenes decoded ahead, so nothing waits on the network once it starts
      for (const id of this.lines.keys()) if (/call_|go_|free_|end_/.test(id)) this.clip(id);
    });
  }
  clip(id) {
    if (this.buf.has(id)) return this.buf.get(id);
    const A = this.G.audio?.ctx, l = this.lines?.get(id);
    if (!A || !l?.rec) return Promise.resolve(null);
    const p = fetch('audio/ep1/' + id + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => A.decodeAudioData(b)).catch(() => null);
    this.buf.set(id, p); return p;
  }
  // queue lines to be said in turn; `gap` seconds before each. Returns a promise for when the last has been said
  say(ids, { gap = 0.35, first = 0 } = {}) {
    if (!Array.isArray(ids)) ids = [ids];
    let done; const p = new Promise(r => done = r);
    ids.forEach((id, k) => this.q.push({ id, gap: k ? gap : first, done: k === ids.length - 1 ? done : null }));
    if (!ids.length) done();
    return p;
  }
  // one line now, if nothing's being said (the chase's call-outs: they don't queue up behind each other)
  bark(id, cool = 6) {
    if (this.cur || this.q.length || (this.flags['b_' + id] || 0) > this.t) return false;
    this.flags['b_' + id] = this.t + cool; this.say(id); return true;
  }
  barkOne(ids, cool = 6, key = ids[0]) {
    if (this.cur || this.q.length || (this.flags['k_' + key] || 0) > this.t) return false;
    const fresh = ids.filter(i => !this.flags['said_' + i]), pick = (fresh.length ? fresh : ids)[Math.floor(Math.random() * (fresh.length || ids.length))];
    this.flags['k_' + key] = this.t + cool; this.flags['said_' + pick] = 1; this.say(pick); return true;
  }
  // lines still to come from someone who can't say them now (put down)
  drop(who) { for (let i = this.q.length - 1; i >= 0; i--) { const l = this.lines?.get(this.q[i].id); if (l?.who === who && !this.q[i].done) this.q.splice(i, 1); } if (this.cur?.line.who === who) { const c = this.cur; try { c.src?.stop(); } catch { } c.done?.(); this.endLine(c); } }
  hush() { for (const e of this.q) e.done?.(); this.q.length = 0; const c = this.cur; if (c) { try { c.src?.stop(); } catch { } c.done?.(); this.endLine(c); } }
  speaker(who) {
    const G = this.G;
    if (who === 'CAL') return G.brothers?.actor?.[0];
    if (who === 'OLLIE') return this.ollie && this.ollie.visible && !this.ollie.inBoot ? this.ollie : null;
    if (who === 'GOON1') return this.goons?.[0]; if (who === 'GOON2') return this.goons?.[1];
    return null;
  }
  lineStep(dt) {
    const G = this.G, A = G.audio?.ctx, c = this.cur;
    if (c) {
      // (still decoding its clip: held, for up to a few seconds, rather than cut short)
      if (c.wait && (c.waitT = (c.waitT || 0) + dt) < 4) return;
      const el = c.t0 != null && A ? A.currentTime - c.t0 : (c.el = (c.el || 0) + dt);
      const a = this.speaker(c.line.who);
      if (a) a.mouth = c.line.rec ? mouthAt(this.lips[c.line.id], el) : (el < c.dur ? 0.25 + 0.25 * Math.sin(el * 17) * Math.sin(el * 5.3) : 0);
      if (c.mouthOf && c.mouthOf !== a) c.mouthOf.mouth = 0;
      c.mouthOf = a;
      if (c.ended || el > c.dur + 0.15) { c.done?.(); this.endLine(c); }
      return;
    }
    const e = this.q[0]; if (!e) return;
    e.gap -= dt; if (e.gap > 0) return;
    this.q.shift();
    const line = this.lines?.get(e.id);
    if (!line) { e.done?.(); return; }
    const cur = this.cur = { line, done: e.done, dur: Math.max(1.4, line.text.length * 0.062), t0: null };
    this.sub(line);
    if (!line.rec || !A || !G.audio?.on) return;
    cur.wait = true;
    this.clip(line.id).then(b => {
      if (this.cur !== cur) return;
      cur.wait = false;
      if (!b || !A) return;
      const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; g.gain.value = line.who.startsWith('GOON') ? 0.92 : 1.05;
      s.connect(g); g.connect(G.audio.bus?.dialogue || G.audio.master);
      s.onended = () => { cur.ended = true; s.disconnect(); g.disconnect(); };
      cur.src = s; cur.dur = b.duration; cur.t0 = A.currentTime; s.start();
    });
  }
  endLine(c) {
    if (this.cur === c) this.cur = null;
    if (c.mouthOf) c.mouthOf.mouth = 0;
    const a = this.speaker(c.line.who); if (a) a.mouth = 0;
    this.sub(null);
  }
  // ---------------------------------------------------------------- the screen: bars, subtitles, the call, cards
  ui() {
    if (this.el) return this.el;
    const css = document.createElement('style');
    css.textContent = `
.ep-bar{position:fixed;left:0;right:0;height:11vh;background:#000;z-index:60;pointer-events:none;transition:transform .7s cubic-bezier(.2,.7,.2,1)}
.ep-bar.top{top:0;transform:translateY(-100%)}.ep-bar.bot{bottom:0;transform:translateY(100%)}
.ep-cine .ep-bar{transform:none}
body.ep-cine #hud,body.ep-cine #gcRadioButton,body.ep-cine #gcRadioNow,body.ep-cine .reticle,body.ep-cine #reticle,body.ep-cine #wheel,body.ep-cine #speedo,body.ep-cine #touch,body.ep-cine #btns,body.ep-cine #bSpecial,body.ep-cine #banner{display:none!important}
.ep-sub{position:fixed;left:50%;bottom:13vh;transform:translateX(-50%);max-width:min(760px,86vw);z-index:62;pointer-events:none;text-align:center;
 font:600 clamp(15px,2.3vw,21px)/1.35 'Segoe UI',Arial,sans-serif;color:#f4f4f2;text-shadow:0 2px 3px #000,0 0 10px rgba(0,0,0,.8);opacity:0;transition:opacity .18s}
.ep-sub b{font-weight:800;letter-spacing:.04em;margin-right:.45em}.ep-sub i{opacity:.75}
.ep-call{position:fixed;top:5vh;left:50%;transform:translate(-50%,-140%);z-index:63;width:min(360px,84vw);padding:14px 16px;border-radius:22px;
 background:linear-gradient(160deg,rgba(28,32,40,.94),rgba(12,14,18,.94));box-shadow:0 10px 40px rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.08);
 display:flex;align-items:center;gap:13px;font:500 14px/1.25 'Segoe UI',Arial,sans-serif;color:#eef;transition:transform .55s cubic-bezier(.2,.8,.2,1)}
.ep-call.on{transform:translate(-50%,0)}
.ep-call .av{width:50px;height:50px;border-radius:50%;flex:none;background:radial-gradient(circle at 35% 30%,#ffcd6b,#b06a12);display:grid;place-items:center;font:800 22px Arial;color:#2a1600}
.ep-call .nm{font-weight:800;font-size:17px;letter-spacing:.02em}.ep-call .st{opacity:.7;font-size:13px;margin-top:2px}
.ep-call .ans{margin-left:auto;flex:none;width:52px;height:52px;border-radius:50%;background:#1fb35a;border:0;color:#fff;font:800 12px Arial;cursor:pointer;box-shadow:0 0 0 0 rgba(31,179,90,.7);animation:epPulse 1.2s infinite}
.ep-call .dec{flex:none;width:52px;height:52px;border-radius:50%;background:#d8352a;border:0;color:#fff;font:800 10px Arial;cursor:pointer}
.ep-call .dec{margin-left:auto}.ep-call .ans{margin-left:8px!important}
.ep-call.live .ans,.ep-call.live .dec{display:none}
@keyframes epPulse{0%{box-shadow:0 0 0 0 rgba(31,179,90,.7)}70%{box-shadow:0 0 0 14px rgba(31,179,90,0)}100%{box-shadow:0 0 0 0 rgba(31,179,90,0)}}
.ep-card{position:fixed;inset:0;z-index:64;display:grid;place-items:center;pointer-events:none;opacity:0;transition:opacity 1.1s}
.ep-card.on{opacity:1}
.ep-card .in{text-align:center;color:#f2efe6;text-shadow:0 3px 14px rgba(0,0,0,.85)}
.ep-card .k{font:700 clamp(11px,1.5vw,14px)/1 'Segoe UI',Arial,sans-serif;letter-spacing:.55em;opacity:.8;margin-bottom:.9em}
.ep-card .t{font:800 clamp(30px,6.4vw,66px)/1 Georgia,'Times New Roman',serif;letter-spacing:.08em}
.ep-card .s{font:500 italic clamp(13px,1.8vw,17px)/1.4 Georgia,serif;opacity:.85;margin-top:.9em}
.ep-card .btns{margin-top:1.6em;display:flex;gap:12px;justify-content:center;pointer-events:auto}
.ep-card button{font:700 14px Arial;letter-spacing:.12em;padding:11px 20px;border-radius:24px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.45);color:#fff;cursor:pointer}
.ep-card.fail .t{color:#ff6a5a}
.ep-bars{position:fixed;top:92px;left:50%;transform:translateX(-50%);width:min(330px,62vw);z-index:30;pointer-events:none;font:700 10.5px/1 Arial,sans-serif;letter-spacing:.13em;color:#ffcd6b;text-shadow:0 1px 2px #000;display:none}
.ep-bars .row{display:flex;align-items:center;gap:8px;margin-bottom:6px}.ep-bars .lab{width:74px;text-align:right}
.ep-bars .bar{flex:1;height:8px;border:1.5px solid rgba(255,205,107,.85);border-radius:5px;background:rgba(10,14,22,.6);overflow:hidden}
.ep-bars .bar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#ffcd6b,#ffe3a1);transition:width .2s}
.ep-bars .car i{background:linear-gradient(90deg,#9aa3ad,#d3d8de)}.ep-bars .ty{margin-left:82px;color:#d3d8de}`;
    document.head.appendChild(css);
    const mk = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; document.body.appendChild(e); return e; };
    this.el = {
      top: mk('ep-bar top'), bot: mk('ep-bar bot'), sub: mk('ep-sub'),
      call: mk('ep-call', '<div class="av">O</div><div><div class="nm">Ollie</div><div class="st">Incoming call…</div></div><button class="dec">DECLINE</button><button class="ans">ANSWER</button>'),
      card: mk('ep-card', '<div class="in"><div class="k"></div><div class="t"></div><div class="s"></div><div class="btns"></div></div>'),
      bars: mk('ep-bars', '<div class="row"><span class="lab">OLLIE</span><span class="bar"><i></i></span></div><div class="row car"><span class="lab">THEIR CAR</span><span class="bar car"><i></i></span></div><div class="ty"></div>'),
    };
    this.el.call.querySelector('.ans').onclick = e => { e.stopPropagation(); if (this.st === 'ring') this.answer(); };
    this.el.call.querySelector('.dec').onclick = e => { e.stopPropagation(); this.decline(); };
    this.keys();
    return this.el;
  }
  cinema(on) { this.ui(); document.body.classList.toggle('ep-cine', !!on); this.scene = !!on || this.st === 'call'; }
  sub(line) {
    const E = this.ui().sub;
    if (!line) { E.style.opacity = 0; return; }
    const S = SPEAKER[line.who] || { name: line.who, col: '#fff' };
    E.innerHTML = `<b style="color:${S.col}">${S.name.toUpperCase()}</b>${line.muffled ? '<i>(from the boot) </i>' : line.call ? '<i>(on the phone) </i>' : ''}${line.text.replace(/</g, '&lt;')}`;
    E.style.opacity = 1;
  }
  card(kind, title, sub, buttons = []) {
    const C = this.ui().card, In = C.firstChild;
    if (!kind) { C.classList.remove('on'); return; }
    C.className = 'ep-card ' + (kind === 'fail' ? 'fail' : '');
    In.children[0].textContent = kind === 'fail' ? 'EPISODE ONE' : kind === 'done' ? 'EPISODE ONE · COMPLETE' : 'EPISODE ONE';
    In.children[1].textContent = title; In.children[2].textContent = sub || '';
    const B = In.children[3]; B.innerHTML = '';
    for (const [label, f] of buttons) { const b = document.createElement('button'); b.textContent = label; b.onclick = e => { e.stopPropagation(); f(); }; B.appendChild(b); }
    requestAnimationFrame(() => C.classList.add('on'));
  }
  // ---------------------------------------------------------------- the ringtone: a British double ring, made here
  ring(on) {
    const au = this.G.audio, A = au?.ctx;
    if (!on) { if (this.ringer) { try { this.ringer.g.gain.cancelScheduledValues(0); this.ringer.g.gain.setTargetAtTime(0, A.currentTime, 0.02); for (const o of this.ringer.o) o.stop(A.currentTime + 0.2); } catch { } this.ringer = null; } return; }
    if (!A || this.ringer) return;
    const g = A.createGain(), lp = A.createBiquadFilter(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 2600;
    const o = [400, 450].map(f => { const x = A.createOscillator(); x.type = 'sine'; x.frequency.value = f; x.connect(lp); x.start(); return x; });
    lp.connect(g); g.connect(au.bus?.dialogue || au.master);
    this.ringer = { g, o, next: A.currentTime + 0.1 };
  }
  ringStep() {
    const R = this.ringer, A = this.G.audio?.ctx; if (!R || !A) return;
    if (A.currentTime + 0.5 < R.next) return;
    const t = R.next, g = R.g.gain, v = 0.11;
    for (const [a, b] of [[0, 0.4], [0.6, 1.0]]) { g.setValueAtTime(0, t + a); g.linearRampToValueAtTime(v, t + a + 0.015); g.setValueAtTime(v, t + b - 0.02); g.linearRampToValueAtTime(0, t + b); }
    R.next = t + 3;
    this.G.haptics?.rumble?.(0.35, 0.2, 380);
  }
  // ---------------------------------------------------------------- the phone: free roam until Ollie rings
  // a new game: Ollie rings a minute or so in (a saved game that hasn't done the episode, a little later)
  newGame() { this.pending = true; this.fresh = true; }
  // free: not in a building, a race, the air, the garage, a menu or a scene of someone else's
  free(me) {
    const G = this.G;
    return !me.inside && !G.racing?.active && !G.flight?.active && !G.drone?.active && !G.fishing?.active && !G.garage?.open && !G.dealers?.open &&
      !G.shipment?.active && !G.parachute?.state && !G.wanted?.hold && !(G.wanted?.level > 0) && G.hud?.menu?.el?.hidden !== false && !G.loading?.active && !G._needGround;
  }
  // (the dev menu, or straight away) ring now
  start() {
    this.reset(); this.flags = {}; this.path = null; this.k = null;
    this.load(); this.ui();
    this.ringNow();
  }
  ringNow() {
    const G = this.G;
    this.go('ring'); this.ring(true); this.load();
    const C = this.ui().call; C.classList.remove('live'); C.querySelector('.st').textContent = 'Incoming call…'; C.classList.add('on');
    for (const r of ['ollie', 'goonA', 'goonB']) G.people?.rigs?.load(r);
    this.calls = (this.calls || 0) + 1;
  }
  reset() {
    const G = this.G;
    this.hush(); this.ring(false); this.cinema(false); this.hold = false; this.cam = null;
    if (this.car) { G.traffic.remove(this.car); G.carDyn?.loose?.delete(this.car); this.car = null; }
    for (const g of this.goons || []) if (!g.dead) g.gone = true; this.goons = null;
    this.ollie = null; this.actors.length = 0; this.home = undefined;
    if (this.boot) { this.boot.grp.removeFromParent(); this.boot = null; }
    G.hud?.nav?.set?.(null);
    if (this.el) { this.el.call.classList.remove('on', 'live'); this.el.bars.style.display = 'none'; this.card(null); }
    G.brothers.actor[0].phoneT = 0; this.phoneOn = false; this.phoneW = 0; if (this.phone) this.phone.visible = false;
  }
  ollieSite() {
    if (this.home !== undefined) return this.home;
    const S = this.G.interiors?.sites || []; let best = null, bd = 80;
    for (const s of S) { const d = Math.hypot(s.dx - OLLIE_DOOR.x, s.dz - OLLIE_DOOR.z); if (d < bd) { bd = d; best = s; } }
    return best;
  }
  // (v1.7.5) his mum's: the terrace in Whitley if that's a short run from where it ended, otherwise a house a mile or so
  // off (not a drive across the county after all that)
  pickHome(x, z) {
    const S = this.G.interiors?.sites || [], HOUSE = /^(terrace|semi|detached|bungalow|cottage)$/;
    this.home = undefined; const wh = this.ollieSite();
    if (wh && Math.hypot(wh.dx - x, wh.dz - z) < EP1.homeFar) { this.home = wh; return wh; }
    let best = null, bs = 1e9;
    for (const s of S) {
      if (!HOUSE.test(s.kind || '')) continue;
      const d = Math.hypot(s.dx - x, s.dz - z); if (d < EP1.home[0] || d > EP1.home[1]) continue;
      const sc = Math.abs(d - (EP1.home[0] + EP1.home[1]) / 2) + (s.kind === 'terrace' || s.kind === 'semi' ? 0 : 250);
      if (sc < bs) { bs = sc; best = s; }
    }
    this.home = best || wh || null; return this.home;
  }
  homeName() { const s = this.ollieSite(); return s?.district || 'Whitley'; }
  // a few metres out of a building's front door, facing away from it
  outside(s, k) { const nx = -s.ay[0], nz = -s.ay[1]; return { x: s.dx + nx * k, z: s.dz + nz * k, h: Math.atan2(nz, nx) }; }
  // ---------------------------------------------------------------- the route: Ollie's phone, a few miles off
  plan() {
    const G = this.G, me = G.brothers.me, at = (me.vehicle && G.brothers.vehicleOf(me)) || me;
    let r = planRoute(G.net, at.x, at.z);
    if (!r) r = planRoute(G.net, at.x, at.z, Math.random, [EP1.near[0] * 0.6, EP1.near[1] * 1.4], [EP1.len[0] * 0.6, EP1.len[1] * 1.5]);
    return r?.P || null;
  }
  // ---------------------------------------------------------------- each frame
  update(dt) {
    const G = this.G, me = G.brothers?.me; if (!me) return;
    // the world's in: Ollie will ring, unless the episode's done
    if (!this.st && !this.armed && !G.loading?.active && G.hud?.menu?.el?.hidden !== false && G.interiors?.ready && !G._needGround) {
      this.armed = true; this.pending = false;
      if (me.story?.ep1 !== 'done' && !location.search.includes('noStory')) { this.go('later'); this.laterT = this.fresh ? EP1.firstRing : EP1.savedRing; this.load(); }
    }
    if (!this.st) return;
    this.t += dt; this.stT += dt;
    for (const k in this.flags) if (k.startsWith('cool_')) this.flags[k] -= dt;
    this.lineStep(dt); this.ringStep();
    // (the episode's title card: up a few seconds, whatever state it's got to by then)
    if (this.flags.titleAt != null && this.t - this.flags.titleAt > 4.2) { this.flags.titleAt = null; this.card(null); }
    const fn = this['s_' + this.st]; fn?.call(this, dt, me);
    if (this.st && this.mission) this.checkFail(me, dt);
    if (this.goons) this.goonsStep(dt, me);
    this.ollieStep(dt, me);
    this.barsStep(me);
    this.flashT = (this.flashT || 0) - dt;
  }
  // under way (not waiting for the call, not done or failed)
  get mission() { return !!this.st && !['later', 'ring', 'done', 'failed'].includes(this.st); }
  go(st) { this.st = st; this.stT = 0; }
  // waiting to ring (the clock only runs while Cal's free to take it)
  s_later(dt, me) {
    if (this.free(me)) this.laterT -= dt;
    if (this.laterT <= 0) this.ringNow();
  }
  s_ring(dt, me) {
    if (this.stT > 2.5 && !this.flags['ringHint' + this.calls]) {
      this.flags['ringHint' + this.calls] = true;
      this.G.hud?.banner?.('Ollie’s calling — Triangle / F to answer, Circle / Backspace to decline', 'clear', 7);
    }
    // left to ring out: a missed call, he'll try again
    if (this.stT > EP1.ringFor) this.decline(true);
  }
  // no: back to it; he rings again in a few minutes
  decline(missed = false) {
    if (this.st !== 'ring') return;
    this.ring(false);
    const C = this.ui().call; C.classList.remove('on');
    this.go('later'); this.laterT = EP1.recall;
    this.G.hud?.banner?.(missed ? 'Missed call — Ollie. He’ll ring back.' : 'Call declined — Ollie. He’ll try you again.', 'clear', 4);
    this.G.haptics?.rumble?.(0.2, 0.1, 80);
  }
  promptFor(me) {
    if (this.st === 'ring') return { text: 'Answer the phone — Ollie (Circle / Backspace: decline)', act: 'ep1Answer', d: 0 };
    if ((this.st === 'flee' || this.st === 'boot') && this.car && !me.vehicle) {
      const [x, z] = this.rearPoint(this.car, 0.9);
      if (Math.hypot(x - me.x, z - me.z) < 3.4) return { text: 'Shoot the lock off the boot — get Ollie out', act: 'ep1Boot', d: 0 };
    }
    return null;
  }
  act(p) {
    if (p.act === 'ep1Answer') { this.answer(); return true; }
    if (p.act === 'ep1Boot') { this.bootScene(); return true; }
    return false;
  }
  // the keys for the call (in a car Triangle / F would otherwise be getting out)
  keys() {
    if (this._keys) return; this._keys = true;
    addEventListener('keydown', e => {
      if (this.st !== 'ring' || e.repeat) return;
      if (e.code === 'KeyF' || e.code === 'Enter') { this.G.input?.pressed?.delete('use'); this.G.input?.held?.delete('use'); this.answer(); }
      else if (e.code === 'Backspace') { e.preventDefault(); this.decline(); }
    });
  }
  // yes. On foot: Cal stands with the phone to his ear, the camera close on him. Driving: on the car's speaker, and he
  // keeps driving
  answer() {
    const G = this.G, me = G.brothers.me; if (this.st !== 'ring') return;
    this.ring(false); this.go('call'); this.flags = {}; this.path = null; this.k = null;
    const C = this.ui().call; C.classList.add('live', 'on'); C.querySelector('.st').textContent = 'On the call · 00:00';
    this.hands = !!me.vehicle || !!me.swimming;
    if (!this.hands) { this.hold = true; this.cinema(true); this.cam = { kind: 'face' }; this.phoneOn = true; }
    this.scene = true;
    this.say(['EP1_call_01', 'EP1_call_02', 'EP1_call_03', 'EP1_call_04', 'EP1_call_05', 'EP1_call_06', 'EP1_call_07', 'EP1_call_08'], { gap: 0.32, first: 0.6 }).then(() => {
      if (this.st !== 'call') return;
      this.phoneOn = false; this.ui().call.classList.remove('on');
      this.cam = null; this.hold = false; this.cinema(false);
      this.card('title', 'HOLD TIGHT', 'Find Ollie'); this.flags.titleAt = this.t;
      this.say(['EP1_go_01', 'EP1_go_02'], { gap: 0.5, first: 0.4 });
      this.track();
    });
  }
  s_call() { const C = this.el?.call; if (C) { const s = Math.floor(this.stT); C.querySelector('.st').textContent = 'On the call · ' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); } }
  // ---------------------------------------------------------------- tracking the dot
  track() {
    const G = this.G;
    this.path ||= this.plan();
    this.k = { d: this.k?.d ?? 0, started: false };
    this.go('track'); this.scene = true;
    if (!this.path) { G.hud?.banner?.('Ollie’s phone has gone dead — he’ll ring again', 'clear', 5); this.go('later'); this.laterT = 30; return; }
    const me = G.brothers.me;
    G.hud?.banner?.(me.vehicle ? 'Follow Ollie’s location — the blue dot on your map' : 'Get a car and follow Ollie’s location — the blue dot on your map', 'clear', 7);
    this.navT = 0;
  }
  dot() { return this.car ? { x: this.car.x, z: this.car.z } : this.path ? pathAt(this.path, this.k.d) : null; }
  s_track(dt, me) {
    const G = this.G, P = this.path; if (!P) { this.go('later'); this.laterT = 30; return; }
    const from = me.vehicle ? G.brothers.vehicleOf(me) : me, p = pathAt(P, this.k.d), dist = Math.hypot(p.x - from.x, p.z - from.z);
    if (me.vehicle) this.k.started = true;
    this.k.d = Math.min(P.at(-1).d, this.k.d + dotSpeed(dist, this.k.started) * dt);
    // the satnav to the dot (re-planned as it moves)
    if ((this.navT -= dt) <= 0) { this.navT = 4; const n = G.hud?.nav; if (n && (!n.pin || Math.hypot(n.pin.x - p.x, n.pin.z - p.z) > 150)) n.set({ x: p.x, z: p.z, name: 'Ollie’s location' }); }
    // what Cal says on the way
    if (me.vehicle && this.stT > 14) this.barkOne(['EP1_track_01', 'EP1_track_02', 'EP1_track_03', 'EP1_track_04'], 22, 'track');
    if (dist < 1400 && !this.flags.call2) { this.flags.call2 = true; this.say(['EP1_call2_01', 'EP1_call2_02'], { gap: 0.5 }); }
    if (dist < 900 && !this.flags.gain) { this.flags.gain = true; this.bark('EP1_track_05', 1); }
    if (dist < EP1.spawnR && me.vehicle) this.spawnCar(p);
  }
  spawnCar(p) {
    const G = this.G, T = G.traffic;
    const v = T.spawnAt(p.h, clamp(p.s, 0.5, G.net.len[p.h >> 1] - 0.5), { kind: 'kidnap', model: 'saloon', paint: 0x3a3d42, v: 24 });
    if (!v) return;
    T.byId.delete(v.id); v.id = 'ep1-kidnap'; T.byId.set(v.id, v);
    const end = this.path.at(-1);
    Object.assign(v, { persistent: true, occupied: true, v0f: 1.0, dest: G.net.endNode(end.h), lights: true });
    this.car = v; this.carHp = EP1.carHp; this.ollieHp ??= EP1.ollieHp; this.ollieHp = EP1.ollieHp;
    this.c = { v, armour: 100, L: null };
    this.go('near');
    G.hud?.banner?.('Not far now — a grey saloon, two men in the front', 'clear', 5);
  }
  s_near(dt, me) {
    const G = this.G, v = this.car, P = G.brothers.vehicleOf(me) || me, dist = Math.hypot(v.x - P.x, v.z - P.z);
    // the dot stays on it; they keep to the limit, easing off while you're well behind
    v.v0f = dist > 260 ? 0.72 : dist > 140 ? 0.92 : 1.12;
    if ((this.navT -= dt) <= 0) { this.navT = 2; G.hud?.nav?.set({ x: v.x, z: v.z, name: 'Ollie’s location' }); }
    if (dist < EP1.spotR) {
      if (!this.flags.spot) { this.flags.spot = true; this.say(Math.random() < 0.5 ? 'EP1_spot_01' : 'EP1_spot_02'); }
      if ((this.flags.close = (this.flags.close || 0) + dt) > 3.5 || dist < 30) this.chase('seen');
    }
    // a long way back again (the traffic held you up, a wrong turn): the dot again, a little way on
    if (dist > 900) { const near = this.nearestOnPath(v.x, v.z); G.traffic.remove(v); this.car = null; this.k.d = near; this.go('track'); }
  }
  nearestOnPath(x, z) { let bd = 1e9, d = 0; for (const p of this.path) { const q = Math.hypot(p.x - x, p.z - z); if (q < bd) { bd = q; d = p.d; } } return d; }
  // they've seen you: foot down. cashVans.js's getaway driver drives it (block you, swing into you, brake-check you)
  chase(why) {
    const G = this.G, v = this.car; if (!v || this.st === 'chase') return;
    this.go('chase'); this.flags.lostT = 0;
    this.c.L = { stuckT: 0, revT: 0, ramT: 0, ramCool: 0, brakeT: 0, brakeCool: 3, turns: new Map() };
    G.cashVans.takeWheel(v);
    G.hud?.nav?.set(null);
    G.hud?.banner?.('They’ve clocked you — ram them off the road! Clip a back corner to spin them out. Go easy on the boot, Ollie’s in it', 'pursuit', 7);
    this.say(why === 'shot' ? ['EP1_goon_01', 'EP1_chase_02'] : ['EP1_goon_01', 'EP1_goon_02', 'EP1_chase_03'], { gap: 0.3 });
    this.ui().bars.style.display = 'block';
  }
  s_chase(dt, me) {
    const G = this.G, v = this.car, c = this.c;
    const P = G.brothers.vehicleOf(me) || me, dist = Math.hypot(v.x - P.x, v.z - P.z), psp = Math.hypot(P.ph?.vx ?? 0, P.ph?.vz ?? 0);
    const ctl = G.cashVans.driver(c, dt);
    // spun by a ram (the PIT, onImpact): off the throttle, the tail gone, the assists no help, until he catches it
    if (c.spin > 0) { c.spin -= dt; ctl.throttle = 0; ctl.brake = 0.2; ctl.handbrake = c.spin > EP1.pit.spin * 0.45; ctl.steer = c.spinDir; ctl.assists = 0; }
    // never so far ahead you can't catch them: off the throttle while you're well back, flat out when you're on them
    if (dist > 90) ctl.throttle = Math.min(ctl.throttle, Math.abs(v.sp || 0) > psp * 0.92 + 3 ? 0.15 : ctl.throttle);
    G.carDyn.drive(v, dt, ctl); G.carDyn.flush(v);
    v.steerVis = v.steer; v.brake = ctl.brake > 0.1; v.reversing = v.sp < -0.5;
    { const e = this._sweep ||= { v: null, x: 0, z: 0, speed: 0 }; e.v = v; e.x = v.x; e.z = v.z; e.speed = Math.abs(v.sp); G.events.emit('vehicleSweep', e); }
    this.tyres();
    if (this.carHp <= 0 || (v.flat || []).filter(Boolean).length >= 3) { this.stopCar(this.carHp <= 0 ? 'wrecked' : 'rims'); return; }
    // spun out with the car half wrecked: he's lost it for good, off the road
    if (c.spin > 0 && this.carHp < EP1.pit.hp && c.spin < EP1.pit.spin * 0.6) { this.stopCar('spun'); return; }
    // stuck against something a good while: they're going nowhere either
    c.stillT = Math.abs(v.sp || 0) < 1 ? (c.stillT || 0) + dt : 0;
    if (c.stillT > 5 && dist < 60) { this.stopCar('stuck'); return; }
    if (dist > EP1.lostR) { this.flags.lostT += dt; if (this.flags.lostT > EP1.lostT) { this.fail('lost'); return; } } else this.flags.lostT = 0;
    if (dist < 120 && this.stT > 6) this.barkOne(['EP1_chase_01', 'EP1_chase_04', 'EP1_chase_05', 'EP1_chase_06', 'EP1_chase_03'], 9, 'chase');
  }
  tyres() {
    const v = this.car, n = (v.flat || []).filter(Boolean).length;
    if (n > (this.flags.flats || 0)) {
      this.flags.flats = n; this.carHp -= 8;
      this.G.audio?.shot?.('thud', v.x, v.z, 0.8, (v.y || 0) + 0.4);
      this.hush(); this.say(n >= 3 ? 'EP1_tyre_03' : n === 1 ? 'EP1_tyre_01' : 'EP1_tyre_02');
      this.G.hud?.banner?.(n >= 3 ? 'On the rims — they’re done' : `Tyre gone — ${n} of 4`, 'pursuit', 2.5);
      if (this.st === 'near') this.chase('shot');
    }
  }
  stopCar(how) {
    const G = this.G, v = this.car; this.go('stopping');
    v.smoking = this.carHp < 40; v.hazard = true;
    G.hud?.banner?.(how === 'rims' ? 'They’re on the rims — the car’s coming to a stop' : how === 'stuck' ? 'They’re stuck — get over there' : how === 'spun' ? 'You’ve spun them off the road!' : 'You’ve run them off the road — the car’s done', 'clear', 4);
    this.c.offSteer = this.c.spinDir || (Math.random() < 0.5 ? 1 : -1); this.c.how = how;
    if (how !== 'rims') { this.hush(); this.say(Math.random() < 0.5 ? 'EP1_chase_04' : 'EP1_chase_06'); }
    G.haptics?.rumble?.(0.8, 0.6, 260);
  }
  s_stopping(dt) {
    const G = this.G, v = this.car;
    // run off the road: the wheel gone one way, the back stepping out, then the brakes, to a stand on the verge
    const c = this.c, off = c && c.how !== 'rims' && c.how !== 'stuck', early = this.stT < 1.3;
    G.carDyn.drive(v, dt, off ? { throttle: early ? 0.25 : 0, brake: early ? 0.1 : 0.8, steer: (c.offSteer || 1) * (early ? 0.85 : 0.4), handbrake: this.stT > 0.35 && this.stT < 1.1, assists: 0 } : { throttle: 0, brake: 0.7, steer: 0, handbrake: false, assists: 1 }); G.carDyn.flush(v);
    v.steerVis = v.steer; v.brake = true;
    if (Math.abs(v.sp || 0) < 0.4 || this.stT > 7) this.stopped();
  }
  // at a stand: the two of them out of the front doors, and away on their toes. Cal's call: drop them, or let them go
  stopped() {
    const G = this.G, v = this.car, me = G.brothers.me;
    Object.assign(v, { driven: false, parked: true, v: 0, sp: 0, hazard: true, crashed: true, occupied: true, brake: false });
    G.carDyn.loose.delete(v); if (v.ph) { v.ph.vx = v.ph.vz = v.ph.w = 0; }
    const h = v.heading, fx = Math.cos(h), fz = Math.sin(h), rx = -fz, rz = fx, W = v.def.W;
    this.goons = [1, -1].map((side, k) => {
      const x = v.x + fx * 0.2 + rx * side * (W / 2 + 0.55), z = v.z + fz * 0.2 + rz * side * (W / 2 + 0.55);
      const p = G.peds.adopt({ x, y: G.tiles.ground(x, z, (v.y || 0) + 1) ?? v.y, z, look: this.goonLook(k), heading: Math.atan2(me.z - z, me.x - x) });
      // (out on a main road there may be no pavement for peds.js to put them on: they'd be dropped. They're kept)
      if (!G.peds.list.includes(p)) G.peds.list.push(p);
      Object.assign(p, { gone: false, rig: k ? 'goonB' : 'goonA', _rk: 1, foe: true, story: true, hp: EP1.goonHp, speed: 1.4,
        // running for it, each his own way off from Cal (peds.js runs a 'flee' away from reactHeading)
        reactPose: 'flee', reactT: 120, fleeSp: 4.7 - k * 0.35, fleeTurn: side, side, reactHeading: Math.atan2(me.z - z, me.x - x) });
      return p;
    });
    this.go('flee'); this.ui().bars.style.display = 'none';
    this.pickHome(v.x, v.z);   // (where he'll be run home to, from here)
    G.hud?.banner?.('They’ve bailed out and they’re legging it — drop them or let them run. Then get Ollie out of the boot', 'pursuit', 7);
    this.say(['EP1_goon_06', 'EP1_fight_02'], { gap: 0.3, first: 0.6 });
  }
  goonLook(k) {
    let s = 9 + k * 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const L = People.randomLook(r);
    return Object.assign(L, { female: false, citizen: null, top: k ? 0x1d2a44 : 0x222326, legs: 0x16171a, hood: false, cap: false, beanie: false, bag: false, backpack: false, headphones: false, umbrella: null, coat: false, skirt: false, tights: false, shorts: false, h: 1, build: 0.6 });   // (their heights are their roles', riggedPeople.js)
  }
  // a kidnapper dealt with: down, or away
  down(p) { return !p || p.dead || p.gone || (p.hp ?? 100) <= 0; }
  away(p) { return !p || p.gone || p.escaped; }
  // they run: away from Cal, each bearing off his own side, until they're out of it
  goonsStep(dt, me) {
    const G = this.G; if (!this.goons) return;
    for (const p of this.goons) {
      if (p.dead || p.gone || p.escaped) continue;
      if ((p.hp ?? 100) <= 0) continue;
      const d = Math.hypot(p.x - me.x, p.z - me.z);
      // (hit, they keep going: a limp or a stagger, peds.js; a fist fight if Cal gets hands on them, brawl.js)
      if (!p.fight && !p.impact && !p.react && p.fall == null) {
        p.reactPose = 'flee'; p.reactT = Math.max(p.reactT || 0, 20); p.fleeSp ||= 4.4;
        p.reactHeading = Math.atan2(me.z - p.z, me.x - p.x) + p.side * 0.55 * Math.min(1, d / 25);
      }
      if (d > EP1.fleeFar && !p.escaped) {
        p.escaped = true;
        if (!this.flags.gotAway) { this.flags.gotAway = true; G.hud?.banner?.('One of them’s got away', 'clear', 3); }
      }
      if (p.escaped && d > 160) p.gone = true;
    }
    for (const p of this.goons) {
      if (this.down(p) && !p.gone && !p._said) {
        p._said = true; this.drop(p === this.goons[0] ? 'GOON1' : 'GOON2');
        if (!this.flags.stay) { this.flags.stay = true; this.say('EP1_fight_03', { first: 0.5 }); }
      }
    }
  }
  s_flee(dt, me) {
    const G = this.G;
    const g0 = this.goons[0]; if (!this.flags.goon5 && !this.down(g0) && (g0.hp ?? 100) < EP1.goonHp) { this.flags.goon5 = true; this.bark('EP1_goon_05', 1); }
    if (this.goons.every(p => this.down(p) || this.away(p)) && !this.flags.clear) {
      this.flags.clear = true; this.go('boot');
      G.hud?.banner?.('Get Ollie out — go round to the boot', 'clear', 6);
    }
  }
  s_boot() {}
  rearPoint(v, k = 0.75) { const f = v.def.L / 2 + k; return [v.x - Math.cos(v.heading) * f, v.z - Math.sin(v.heading) * f]; }
  // ---------------------------------------------------------------- the boot: Cal shoots the lock off, Ollie climbs out
  bootScene() {
    const G = this.G, B = G.brothers, me = B.me, v = this.car; if (!v || (this.st !== 'boot' && this.st !== 'flee')) return;
    this.go('bootScene'); this.hold = true; this.cinema(true); this.hush();
    const [x, z] = this.rearPoint(v, 1.55);
    me.x = x; me.z = z; me.y = G.tiles.ground(x, z, (v.y || 0) + 1) ?? me.y; me.heading = v.heading; B.vel.x = B.vel.z = 0;
    B.cam.yaw = me.heading + Math.PI; B.cam.pitch = 0.12;
    G.combat.select('pistol');
    this.cam = { kind: 'shoulder' };
    this.buildBoot(v);
    this.say(['EP1_free_01', 'EP1_free_02', 'EP1_free_03'], { gap: 0.3, first: 0.3 }).then(() => { this.flags.aimAt = this.stT; });
  }
  s_bootScene(dt, me) {
    const G = this.G, v = this.car, F = this.flags;
    if (!F.opening) {
      // square on to the lock, the gun's aim along his look
      const [bx, bz] = this.rearPoint(v, 0.02), B = G.brothers; me.heading = Math.atan2(bz - me.z, bx - me.x);
      B.cam.yaw = me.heading + Math.PI; B.cam.pitch = 0.2;
    }
    if (F.aimAt != null && !F.fired) {
      G.input.aimLatch = true;
      if (this.stT - F.aimAt > 0.9) { F.fired = this.stT; this.shotNow = true; this.lockShot(); }
    }
    if (F.fired && !F.opening && this.stT - F.fired > 0.25) { F.opening = this.stT; G.input.aimLatch = false; G.audio?.play?.('Car_Trunk_Open', v.x, (v.y || 0) + 1, v.z, 0.5); }
    if (F.opening) {
      const k = this.stT - F.opening;
      this.boot.open = k < 0.8 ? ease(k / 0.8) : 1 + Math.sin((k - 0.8) * 10) * Math.exp(-(k - 0.8) * 4) * 0.04;
      if (k > 0.5 && !this.ollie) this.makeOllie();
      if (k > 0.6 && this.cam?.kind === 'shoulder') this.cam = { kind: 'boot' };   // once: the two-shot follows it
      if (k > 0.5 && this.ollie && this.ollie.climb == null && !this.ollie.climbDone) this.ollie.climb = 0;   // once: out he gets, and stays out
    }
    if (this.ollie?.climbDone && !F.freed) {
      F.freed = true; this.cam = { kind: 'two' };
      this.say(['EP1_free_04', 'EP1_free_05'], { gap: 0.35, first: 0.3 }).then(() => {
        this.hold = false; this.cam = null; this.cinema(false); G.combat.select(null);
        this.go('board'); this.ollie.mode = 'follow';
        G.hud?.banner?.('Get in a car — Ollie’s coming with you', 'clear', 5);
      });
    }
  }
  // the round into the lock: sparks and a bang at it (Cal's own shot goes there too, the camera's on it)
  lockShot() {
    const G = this.G, v = this.car, [x, z] = this.rearPoint(v, 0.02), y = (v.y || 0) + 0.86;
    G.breakables?.scrape?.(x, y, z, 0, 0, 10);
    G.audio?.shot?.('iron', x, z, 0.9, y);
    G.combat?.fx?.flash?.(new THREE.Vector3(x, y, z), new THREE.Vector3(Math.cos(v.heading), 0, Math.sin(v.heading)), 0.35);
    G.haptics?.rumble?.(0.6, 0.4, 160);
  }
  // the boot lid (in the car's paint) on its hinge at the foot of the rear window, and the dark of the boot under it
  buildBoot(v) {
    const G = this.G, L2 = v.def.L / 2, x0 = -L2 * 0.985, x1 = -L2 * 0.66, y0 = 0.96, y1 = 1.062, slope = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0), w = v.def.W * 0.79;
    const grp = new THREE.Group(); grp.matrixAutoUpdate = false;
    const paint = new THREE.MeshStandardMaterial({ color: v.paint ?? 0x3a3d42, metalness: 0.55, roughness: 0.32 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.95 }), carpet = new THREE.MeshStandardMaterial({ color: 0x1c1d21, roughness: 1 });
    const hole = new THREE.Group(); hole.position.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.008, 0); hole.rotation.z = slope;
    const box = new THREE.Mesh(new THREE.BoxGeometry(len * 0.97, 0.012, w * 0.97), dark); hole.add(box);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(len * 0.9, 0.02, w * 0.9), carpet); floor.position.y = -0.42; hole.add(floor);
    for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(len * 0.92, 0.42, 0.02), dark); side.position.set(0, -0.21, s * w * 0.46); hole.add(side); }
    grp.add(hole);
    const hinge = new THREE.Group(); hinge.position.set(x1, y1 + 0.012, 0);
    const lidG = new THREE.BoxGeometry(len, 0.038, w); lidG.translate(-len / 2, 0.019, 0);
    const lid = new THREE.Mesh(lidG, paint); hinge.add(lid);
    // its underside: the inner skin in the body colour (a shade darker, satin), a trim panel let into it, two pressed ribs
    const inner = new THREE.MeshStandardMaterial({ color: new THREE.Color(v.paint ?? 0x3a3d42).multiplyScalar(0.62), metalness: 0.35, roughness: 0.55 });
    const skin = new THREE.Mesh(new THREE.BoxGeometry(len * 0.98, 0.008, w * 0.98), inner); skin.position.set(-len / 2, -0.002, 0); hinge.add(skin);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(len * 0.62, 0.012, w * 0.6), new THREE.MeshStandardMaterial({ color: 0x2c2d33, roughness: 0.9 })); trim.position.set(-len * 0.52, -0.008, 0); hinge.add(trim);
    for (const s of [-1, 1]) { const rib = new THREE.Mesh(new THREE.BoxGeometry(len * 0.9, 0.022, 0.05), inner); rib.position.set(-len / 2, -0.012, s * w * 0.38); hinge.add(rib); }
    const lamp = new THREE.PointLight(0xffe2b0, 0, 2.2, 2); lamp.position.set(-len * 0.3, -0.05, 0); hinge.add(lamp);
    grp.add(hinge); G.scene.add(grp);
    this.boot = { grp, hinge, hole, slope, open: 0, lamp, y: y0 };
  }
  sync() {
    const G = this.G, b = this.boot, v = this.car; if (!b || !v) return;
    if (v._bm && v._bmF === G.vehicleRenderer?.frameNo) b.grp.matrix.copy(v._bm);
    else { this._e.set(v.roll || 0, -v.heading, v.pitch || 0, 'YXZ'); this._q.setFromEuler(this._e); b.grp.matrix.compose(this._v.set(v.x, v.y, v.z), this._q, this._s); }
    b.grp.matrixWorldNeedsUpdate = true;
    const k = b.open || 0; b.grp.visible = k > 0.001 && !v.hidden;
    b.hinge.rotation.z = b.slope - k * 1.72; b.lamp.intensity = Math.min(1, k) * 1.6;
  }
  // ---------------------------------------------------------------- Ollie
  ollieLook() {
    let s = 1234; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const L = People.randomLook(r), C = this.G.brothers.actor[0].look;
    // (as his model: a green bomber over a white tee, jeans, white trainers; drawn so when he's sat in the car)
    return Object.assign(L, { female: false, citizen: null, skin: C?.skin ?? L.skin, hair: 0x2e2018, top: 0x4f5332, legs: 0x34496b, hood: false, cap: false, beanie: false, bag: false, backpack: false, headphones: false, coat: false, skirt: false, tights: false, shorts: false, h: 1, build: 0.34, shoe: 1 });
  }
  makeOllie() {
    const v = this.car, h = v.heading, L2 = v.def.L / 2;
    const x = v.x - Math.cos(h) * L2 * 0.8, z = v.z - Math.sin(h) * L2 * 0.8;
    this.ollie = { id: 'ollie', rig: 'ollie', story: true, look: this.ollieLook(), x, y: (v.y || 0) + 0.52, z, heading: h + Math.PI, visible: true, alpha: 1, t: 0, phase: 0, speed: 0, speedNow: 0, gaitSpeed: 0, mouth: 0, mode: 'boot', climb: null, sitRig: true };
    this.actors.push(this.ollie);
  }
  hasClip(o, n) { return !!this.G.people?.rigs?.templates?.get(o.rig)?.animations?.some(c => c.name === n); }
  // his climb out, once through, from the clips his rig has (Tripo: no climb of its own): curled up in the boot ('sit'),
  // up and a step on to the sill ('run_upstairs', slowed), a hop down off the bumper ('jump'), stood ('standing_relax')
  climbStep(o, dt) {
    const v = this.car, h = v.heading, fx = Math.cos(h), fz = Math.sin(h), L2 = v.def.L / 2, vy = v.y || 0, gy = this.G.tiles.ground(o.x, o.z, vy + 1) ?? vy;
    o.climb += dt; const t = o.climb;
    const inX = v.x - fx * L2 * 0.78, inZ = v.z - fz * L2 * 0.78, sillX = v.x - fx * L2 * 0.98, sillZ = v.z - fz * L2 * 0.98, outX = v.x - fx * (L2 + 0.8), outZ = v.z - fz * (L2 + 0.8);
    o.heading = h + Math.PI; o.speedNow = 0; o.gaitSpeed = 0;
    const T = [1.1, 2.6, 3.35, 3.9];
    if (t < T[0]) { o.act = { clip: 'sit', id: 'o-sit', scale: 1, fade: 0.01 }; o.x = inX; o.z = inZ; o.y = vy + 0.4 - (1 - ease(t / T[0])) * 0.12; }
    else if (t < T[1]) {
      // up out of it and a foot on the sill: rising, and back towards the bumper
      const u = ease((t - T[0]) / (T[1] - T[0]));
      o.act = { clip: this.hasClip(o, 'run_upstairs') ? 'run_upstairs' : 'standing_relax', id: 'o-up', scale: 0.55, fade: 0.3 };
      o.x = inX + (sillX - inX) * u; o.z = inZ + (sillZ - inZ) * u; o.y = vy + 0.4 + u * 0.28;
    } else if (t < T[2]) {
      // the hop down to the road
      const u = (t - T[1]) / (T[2] - T[1]);
      o.act = { clip: this.hasClip(o, 'jump') ? 'jump' : 'standing_relax', id: 'o-hop', scale: 1.25, fade: 0.12 };
      o.x = sillX + (outX - sillX) * ease(u); o.z = sillZ + (outZ - sillZ) * ease(u); o.y = vy + 0.68 + (gy - vy - 0.68) * u + Math.sin(u * Math.PI) * 0.22;
    } else if (t < T[3]) { o.act = { clip: 'standing_relax', id: 'o-land', scale: 1, fade: 0.25 }; o.x = outX; o.z = outZ; o.y = gy; }
    else { o.act = null; o.x = outX; o.z = outZ; o.y = gy; o.climb = null; o.climbDone = true; o.mode = 'stand'; }
  }
  seat(o, v) {
    const h = v.heading, fx = Math.cos(h), fz = Math.sin(h), rx = -fz, rz = fx, L = v.def?.L || 4.4, W = v.def?.W || 1.8, H = v.def?.H || 1.45;
    const along = -L * 0.06, side = -W * 0.22, seatY = (v.y || 0) + Math.max(0.42, H * 0.3 + 0.12), k = o.look?.h || 1;
    o.heading = h; o.pose = 'seated'; o.speedNow = 0; o.act = null;
    o.visible = !v.hidden;
    if (o.sitRig) {
      // (v1.7.5) his own rigged figure in its 'sit' (so his lips move with what he says on the way home): the clip's a
      // chair, his hips 0.64 m up and just behind its feet (measured on the rig), so the figure's leant back about its
      // feet into a car seat's recline (knees and feet up off the floor, head under the roof) and set so the hips land
      // on the seat
      const th = SEAT_RECLINE, hf = -0.026 * k, hu = 0.64 * k, f2 = hf * Math.cos(th) - hu * Math.sin(th), u2 = hu * Math.cos(th) + hf * Math.sin(th);
      o.x = v.x + fx * (along - f2) + rx * side; o.z = v.z + fz * (along - f2) + rz * side;
      o.y = seatY + 0.04 - u2; o.tiltX = -th;
      return;
    }
    o.x = v.x + fx * along + rx * side; o.z = v.z + fz * along + rz * side;
    o.y = seatY - 0.87 * k;
  }
  ollieStep(dt, me) {
    const o = this.ollie; if (!o) return;
    const G = this.G, B = G.brothers;
    o.t += dt;
    if (o.climb != null) { this.climbStep(o, dt); return; }
    if (o.mode === 'seated') {
      const v = G.traffic.byId.get(o.car);
      if (!v || v.dead || v.burning || v.burnt) { o.mode = 'follow'; o.pose = null; o.car = null; o.tiltX = 0; return; }
      this.seat(o, v);
      // Cal into another car: Ollie gets out and goes to it
      if (me.vehicle && me.vehicle !== o.car) { this.unseat(o, v); o.mode = 'follow'; }
      return;
    }
    if (o.mode === 'gone') { o.alpha = Math.max(0, o.alpha - dt * 1.5); if (o.alpha <= 0) { o.visible = false; } return; }
    if (o.mode === 'walkTo') { this.walk(o, o.to.x, o.to.z, 1.4, dt); return; }
    if (o.mode !== 'follow') { o.speedNow = 0; o.pose = null; return; }
    // after Cal: to the passenger door of the car he's in, or at his shoulder on foot
    const v = me.vehicle ? B.vehicleOf(me) : null;
    if (v && !(v.def?.wheels === 2)) {
      const h = v.heading, sx = v.x + Math.sin(h) * (v.def.W / 2 + 0.55), sz = v.z - Math.cos(h) * (v.def.W / 2 + 0.55);
      const d = Math.hypot(sx - o.x, sz - o.z);
      if (d < 0.7 || (d < 2.2 && Math.abs(v.sp || 0) < 1)) { o.mode = 'seated'; o.car = v.id; G.audio?.play?.('Car_Door_Close', v.x, (v.y || 0) + 1, v.z, 0.35); this.seat(o, v); return; }
      this.walk(o, sx, sz, d > 6 ? 4.2 : 2.2, dt);
      if (Math.abs(v.sp || 0) > 3 && d > 3 && !this.flags.waitHint) { this.flags.waitHint = true; G.hud?.banner?.('Wait for Ollie to get in', 'clear', 3); }
    } else {
      const d = Math.hypot(me.x - o.x, me.z - o.z);
      if (d > 2.4) this.walk(o, me.x, me.z, d > 7 ? 4.2 : 1.6, dt, 2.2); else { o.speedNow = 0; o.heading = Math.atan2(me.z - o.z, me.x - o.x); }
      if (v && v.def?.wheels === 2 && !this.flags.bikeHint) { this.flags.bikeHint = true; G.hud?.banner?.('Ollie needs a car, not a bike', 'clear', 3); }
    }
  }
  unseat(o, v) {
    const h = v.heading, d = v.def.W / 2 + 0.7; o.x = v.x + Math.sin(h) * d; o.z = v.z - Math.cos(h) * d; o.y = this.G.tiles.ground(o.x, o.z, (v.y || 0) + 1) ?? v.y; o.pose = null; o.car = null; o.tiltX = 0;
  }
  walk(o, x, z, sp, dt, stopAt = 0.15) {
    const d = Math.hypot(x - o.x, z - o.z);
    if (d <= stopAt) { o.speedNow = 0; return true; }
    const a = Math.atan2(z - o.z, x - o.x), st = Math.min(d - stopAt, sp * dt);
    let nx = o.x + Math.cos(a) * st, nz = o.z + Math.sin(a) * st;
    if (this.G.brothers.collideCircle) [nx, nz] = this.G.brothers.collideCircle(nx, nz, 0.3, o.y);
    o.x = nx; o.z = nz; o.heading = a; o.speedNow = sp; o.gaitSpeed = sp; o.pose = null;
    o.y = this.G.tiles.ground(o.x, o.z, o.y + 1) ?? o.y;
    o.phase = (o.phase + dt * sp * 2.2) % 6.283;
    return false;
  }
  // ---------------------------------------------------------------- with Ollie in the car: home to Whitley
  s_board(dt, me) {
    const G = this.G, o = this.ollie;
    if (o.mode === 'stand' && o.climb == null) o.mode = 'follow';   // out of the boot and after Cal, whatever held him up
    if (o.mode === 'seated' && me.vehicle === o.car) {
      this.go('home');
      const s = this.ollieSite(), at = s ? this.outside(s, 2) : OLLIE_DOOR;
      G.hud?.nav?.set({ x: at.x, z: at.z, name: 'Ollie’s mum’s house, ' + this.homeName() });
      G.hud?.banner?.('Drive Ollie home — his mum’s in ' + this.homeName(), 'clear', 6);
      this.drive = { t: 0, beat: 0 };
    } else if (this.stT > 25 && !this.flags.wait1) { this.flags.wait1 = true; this.say('EP1_ollie_wait'); }
  }
  s_home(dt, me) {
    const G = this.G, o = this.ollie, D = this.drive, v = G.brothers.vehicleOf(me);
    const inIt = o.mode === 'seated' && me.vehicle === o.car;
    if (!inIt) { D.out = (D.out || 0) + dt; if (D.out > 12 && !this.flags['wait_' + Math.floor(this.stT / 60)]) { this.flags['wait_' + Math.floor(this.stT / 60)] = 1; this.bark('EP1_ollie_wait', 30); } return; }
    D.out = 0; D.t += dt;
    // the talk on the way: who those two were, his mum, and what Cal did back there
    const BEATS = [[5, ['EP1_home_01', 'EP1_home_02', 'EP1_home_03', 'EP1_home_04']], [40, ['EP1_home_05']], [62, ['EP1_home_06', 'EP1_home_07']], [95, ['EP1_home_08', 'EP1_home_09']], [150, ['EP1_hurry_01']]];
    const b = BEATS[D.beat]; if (b && D.t > b[0] && !this.cur && !this.q.length) { D.beat++; this.say(b[1], { gap: 0.45 }); }
    // there
    const s = this.ollieSite(), at = s ? this.outside(s, 2) : OLLIE_DOOR;
    const d = Math.hypot(v.x - at.x, v.z - at.z);
    if (d < 35 && !this.flags.slowHint) { this.flags.slowHint = true; G.hud?.banner?.('This is it — pull up outside', 'clear', 3); }
    if (d < 32 && Math.abs(v.sp || 0) < 2.2) this.arrive(v, s, at);
  }
  arrive(v, s, at) {
    const G = this.G, o = this.ollie;
    this.go('arrive'); this.hold = true; this.cinema(true); this.hush();
    G.hud?.nav?.set(null);
    this.unseat(o, v); o.mode = 'stand'; o.heading = Math.atan2(v.z - o.z, v.x - o.x);
    G.audio?.play?.('Car_Door_Close', v.x, (v.y || 0) + 1, v.z, 0.4);
    this.cam = { kind: 'goodbye', v };
    this.say(['EP1_end_01', 'EP1_end_02'], { gap: 0.5, first: 1.1 }).then(() => {
      o.mode = 'walkTo'; o.to = s ? { x: s.dx, z: s.dz } : at;
      this.flags.walkOff = this.stT;
    });
  }
  s_arrive(dt) {
    const o = this.ollie;
    if (o.mode === 'stand') {
      const v = this.G.brothers.vehicleOf(this.G.brothers.me); if (v) o.heading = Math.atan2(v.z - o.z, v.x - o.x);
      // on the pavement, wherever the ground's settled (the camera's set off his feet)
      const gy = this.G.tiles.ground(o.x, o.z, (v?.y ?? o.y) + 1.5); if (gy != null) o.y = gy;
    }
    if (this.flags.walkOff != null) {
      if (o.mode === 'walkTo' && Math.hypot(o.to.x - o.x, o.to.z - o.z) < 0.4) o.mode = 'gone';
      if (this.stT - this.flags.walkOff > 4.2 && !this.flags.card) { this.flags.card = true; this.complete(); }
    }
  }
  complete() {
    const G = this.G, me = G.brothers.me;
    me.story = { ...(me.story || {}), ep1: 'done' }; G.save?.now?.();
    this.go('done');
    this.card('done', 'HOLD TIGHT', 'Ollie’s home. He owes you one — and he’ll call you soon.', [['CONTINUE', () => this.finish()]]);
    this.flags.doneAt = this.t;
  }
  s_done() {
    const o = this.ollie;   // still on his way in when the card comes up: in through the door, then gone
    if (o?.mode === 'walkTo' && Math.hypot(o.to.x - o.x, o.to.z - o.z) < 0.4) o.mode = 'gone';
  }
  finish() {
    const G = this.G;
    this.card(null); this.hold = false; this.cam = null; this.cinema(false); this.scene = false;
    if (this.boot) { this.boot.grp.removeFromParent(); this.boot = null; }
    if (this.car) { G.traffic.retire?.(this.car); this.car.occupied = false; this.car = null; }
    this.ollie = null; this.actors.length = 0;
    for (const g of this.goons || []) g.story = false; this.goons = null;
    this.st = null;
    G.hud?.banner?.('Free roam — the world’s yours', 'clear', 4);
  }
  // ---------------------------------------------------------------- things going wrong
  checkFail(me, dt) {
    const G = this.G, H = G.wanted?.hold?.kind;
    if (H === 'wasted' || H === 'busted') { this.fail(H); return; }
    if (this.ollieHp <= 0) { this.fail('dead'); return; }
    const v = this.car;
    if (v && !this.ollie && (v.burnt || v.dead)) { this.fail('dead'); return; }
    if (v && !this.ollie && v.burning) { this.flags.fireT = (this.flags.fireT || 0) + dt; if (!this.flags.fireWarn) { this.flags.fireWarn = true; G.hud?.banner?.('Their car’s on fire — Ollie’s in the boot!', 'pursuit', 4); } if (this.flags.fireT > 7) this.fail('dead'); }
  }
  fail(why) {
    const G = this.G; if (this.st === 'failed') return;
    this.go('failed'); this.hold = false; this.cam = null; this.cinema(false); this.ring(false);
    this.hush();
    const line = why === 'dead' ? 'EP1_fail_dead' : why === 'lost' ? 'EP1_fail_lost' : null;
    if (line) this.say(line, { first: 0.4 });
    this.ui().bars.style.display = 'none';
    const reason = { dead: 'Ollie didn’t make it.', lost: 'They got away with him.', wasted: 'You were taken down.', busted: 'You got nicked.' }[why] || 'It went wrong.';
    this.card('fail', 'FAILED', reason, [['RETRY', () => this.retry()], ['QUIT', () => this.quit()]]);
  }
  // again, from wherever Cal is now: the dot a few miles off
  retry() {
    this.reset(); this.flags = {}; this.k = null; this.path = null;
    this.track(); this.scene = true;
  }
  // walked away from it: free roam, and Ollie rings again in a few minutes
  quit() {
    const G = this.G; this.reset(); this.scene = false; this.flags = {}; this.path = null;
    this.go('later'); this.laterT = EP1.recall;
    G.hud?.banner?.('Free roam — Ollie will ring again', 'clear', 5);
  }
  s_failed() { if (this.G.input?.pressed?.has('use')) { this.G.input.pressed.delete('use'); this.retry(); } }
  // ---------------------------------------------------------------- what hurts their car, and Ollie in the boot
  // combat.js: a round into a car
  carShot(v, zone, w, rel) {
    if (v !== this.car || !this.car) return;
    if (this.st === 'bootScene') return;   // (Cal's own round into the lock)
    const k = (w?.damage ?? 30) / 30;
    const boot = zone === 1 && rel > 0.42 && rel < 1.15;
    if (boot && !this.boot) {
      this.ollieHp -= EP1.bootRound * k; this.flashT = 0.35;
      this.hush(); this.say(['EP1_boot_03', 'EP1_boot_01', 'EP1_boot_02'][Math.floor(Math.random() * 3)]);
      if (!this.flags.bootWarn) { this.flags.bootWarn = true; this.G.hud?.banner?.('Not the boot — Ollie’s in there!', 'pursuit', 3); }
    } else this.carHp -= EP1.bullet * k;
    if (this.st === 'near') this.chase('shot');
  }
  onImpact(e) {
    const v = this.car, G = this.G, me = G.brothers?.me; if (!v || !e || !me) return;
    const mine = e.v?.player || (me.vehicle && e.v?.id === me.vehicle);
    // you into them
    if ((this.st === 'near' || this.st === 'chase') && mine && Math.hypot(e.x - v.x, e.z - v.z) < v.def.L / 2 + 2.4) {
      if (e.speed < EP1.ram.min || this.t - (this.flags.ramAt ?? -9) < EP1.ram.cool) return;   // (one knock, counted once)
      this.flags.ramAt = this.t; this.flags.rams = (this.flags.rams || 0) + 1;
      // where it landed on their car: along it (+ the nose, - the tail) and across it
      const h = v.heading, fx = Math.cos(h), fz = Math.sin(h), dx = e.x - v.x, dz = e.z - v.z, along = dx * fx + dz * fz, across = -dx * fz + dz * fx;
      const L2 = v.def.L / 2, W2 = v.def.W / 2, tail = along < -L2 * 0.25, corner = tail && Math.abs(across) > W2 * 0.35, square = along < -L2 * 0.55 && !corner;
      let hit = Math.min(EP1.ram.max, EP1.ram.base + (e.speed - EP1.ram.min) * EP1.ram.k);   // (no one smash does it: three good ones at least)
      if (corner || (!tail && Math.abs(across) > W2 * 0.6)) hit *= 1.3;   // (side-on hits do the most)
      this.carHp -= hit;
      const c = this.c;
      // the PIT: a back corner knocked sideways swings the tail round, and he loses it for a second or two
      if (corner && c && v.ph) {
        const P = me.vehicle ? G.brothers.vehicleOf(me) : null, pvx = P?.ph?.vx ?? 0, pvz = P?.ph?.vz ?? 0, pl = Math.hypot(pvx, pvz) || 1;
        const tq = clamp((dx * pvz - dz * pvx) / pl, -1.6, 1.6);
        v.ph.w += Math.sign(tq || across) * EP1.pit.w * (0.6 + Math.min(1, e.speed / 10) * 0.6);
        c.spin = EP1.pit.spin; c.spinDir = Math.sign(tq || across) * STEER_YAW;   // (the wheel turned with the spin: it keeps going)
        if (!this.flags.pitDone) { this.flags.pitDone = true; G.hud?.banner?.('Spun him! Keep on them', 'pursuit', 2.5); }
      }
      if (this.flags.rams === 1 && !corner) G.hud?.banner?.('That’s it — keep ramming! Clip a back corner to spin them', 'pursuit', 3.5);
      G.haptics?.rumble?.(0.5 + Math.min(0.4, e.speed / 30), 0.4, 140);
      // a hard smash square into the boot: Ollie feels it
      if (square && e.speed > EP1.ollieRam.min) { this.ollieHp -= (e.speed - EP1.ollieRam.min) * EP1.ollieRam.k; this.flashT = 0.35; if (Math.random() < 0.7) { this.hush(); this.say(Math.random() < 0.5 ? 'EP1_boot_02' : 'EP1_boot_04'); } }
      else if (this.flags.rams % 2 === 1) this.barkOne(['EP1_chase_01', 'EP1_chase_04', 'EP1_chase_05', 'EP1_chase_06'], 6, 'ram');
      if (this.st === 'near') this.chase('rammed');
      return;
    }
    // with Ollie in your car: a hard knock
    if (this.st === 'home' && mine && e.speed > 12 && this.ollie?.mode === 'seated') this.bark('EP1_ollie_hurt_01', 25);
  }
  barsStep(me) {
    const E = this.el; if (!E || E.bars.style.display === 'none' || !this.car) return;
    const o = clamp(this.ollieHp / EP1.ollieHp, 0, 1), c = clamp(this.carHp / EP1.carHp, 0, 1);
    const [a, b] = E.bars.querySelectorAll('.bar i'); a.style.width = (o * 100).toFixed(1) + '%'; b.style.width = (c * 100).toFixed(1) + '%';
    a.style.background = this.flashT > 0 ? '#ff4030' : o < 0.35 ? 'linear-gradient(90deg,#c41e1e,#ff5a3a)' : '';
    const ty = 'TYRES ' + (this.car.flat || [0, 0, 0, 0]).map(f => f ? '○' : '●').join(' ');
    if (E._ty !== ty) { E._ty = ty; E.bars.querySelector('.ty').textContent = ty; }
  }
  // ---------------------------------------------------------------- the cinematic hold: Cal still, the camera ours
  holdStep(dt) {
    const G = this.G, B = G.brothers;
    // (v1.7.9) the scene's camera is ours, off his shoulder or in his face: played in first person, walk() hid him from
    // his own eyes (and combat put the first-person arms up), so the phone at his ear floated with nobody holding it.
    // For the hold he's seen in third person, whatever the camera setting; the setting's back when the scene's done
    const fm = B.cam.foot; if (this.cam) B.cam.foot = 0;
    B.update(dt, STILL);
    const fire = !!this.shotNow; this.shotNow = false;
    G.combat.update(dt, fire, false);
    B.cam.foot = fm;
    if (this.cam) { B.firstPerson = false; B.scopeActive = false; G.combat?.fpArms?.hide?.(); const a = B.actor[B.active], slot = a && G.people?.rigs?.active?.get?.(a.id); if (a) a.visible = true; if (slot?.root) slot.root.visible = true; }
    this.camera(dt);
  }
  camera(dt) {
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[0], C = this.cam; if (!C) return;
    const cam = G.camera, h = me.heading, fx = Math.cos(h), fz = Math.sin(h), rx = -fz, rz = fx;
    let px, py, pz, lx, ly, lz;
    if (C.kind === 'room') {
      // the title: a slow drift in on him from across the room
      const k = ease(Math.min(1, this.stT / 6)), d = 3.1 - k * 1.1;
      px = me.x + fx * d + rx * (0.9 - k * 0.5); pz = me.z + fz * d + rz * (0.9 - k * 0.5); py = me.y + 1.75 - k * 0.15; lx = me.x; ly = me.y + 1.35; lz = me.z;
    } else if (C.kind === 'face') {
      // close on him, a little off to his left, the phone side away from us; slowly in
      const k = Math.min(1, this.stT / 30), d = 1.25 - k * 0.25;
      px = me.x + fx * d - rx * 0.42; pz = me.z + fz * d - rz * 0.42; py = me.y + 1.58; lx = me.x; ly = me.y + 1.5; lz = me.z;
    } else if (C.kind === 'mouth') {
      px = me.x + fx * 0.55; pz = me.z + fz * 0.55; py = me.y + 1.6; lx = me.x; ly = me.y + 1.6; lz = me.z;
    } else if (C.kind === 'shoulder') {
      // off the car, not off Cal: he turns to the aim, and a camera on his heading would turn with him
      const v = this.car, [bx, bz] = this.rearPoint(v, 0.02), cf = Math.cos(v.heading), cs = Math.sin(v.heading);
      px = me.x - cf * 1.05 - cs * 0.55; pz = me.z - cs * 1.05 + cf * 0.55; py = me.y + 1.62; lx = bx; ly = (v.y || 0) + 0.86; lz = bz;
    } else if (C.kind === 'boot') {
      const v = this.car, vh = v.heading, vf = [Math.cos(vh), Math.sin(vh)], vr = [-vf[1], vf[0]], L2 = v.def.L / 2;
      px = v.x - vf[0] * (L2 + 2.6) + vr[0] * 2.3; pz = v.z - vf[1] * (L2 + 2.6) + vr[1] * 2.3; py = (v.y || 0) + 1.7;
      lx = v.x - vf[0] * L2 * 0.9; lz = v.z - vf[1] * L2 * 0.9; ly = (v.y || 0) + 0.95;
    } else if (C.kind === 'two') {
      const o = this.ollie, mx = (me.x + o.x) / 2, mz = (me.z + o.z) / 2, dx = o.x - me.x, dz = o.z - me.z, l = Math.hypot(dx, dz) || 1;
      px = mx - dz / l * 2.4; pz = mz + dx / l * 2.4; py = me.y + 1.55; lx = mx; lz = mz; ly = me.y + 1.45;
      if (G.tiles.insideBuilding?.(px, pz)) { px = mx + dz / l * 2.4; pz = mz - dx / l * 2.4; }
    } else if (C.kind === 'goodbye') {
      const o = this.ollie, v = C.v, dx = o.x - v.x, dz = o.z - v.z, l = Math.hypot(dx, dz) || 1, oh = o.heading;
      px = o.x + Math.cos(oh) * 2.1 + Math.sin(oh) * 0.7; pz = o.z + Math.sin(oh) * 2.1 - Math.cos(oh) * 0.7;
      // over the car's roof at him, once he's walking off a wider shot
      if (this.flags.walkOff != null) { px = v.x - dx / l * 1.2; pz = v.z - dz / l * 1.2; py = (v.y || 0) + 2.0; lx = o.x; lz = o.z; ly = o.y + 1.2; }
      else { py = o.y + 1.55; lx = o.x; lz = o.z; ly = o.y + 1.5; }
    } else if (C.kind === 'look') { [px, py, pz] = C.at; [lx, ly, lz] = C.to; }
    else return;
    const k = 1 - Math.exp(-dt * (C.snap ? 30 : 4)); C.snap = false;
    if (!C.p) C.p = { x: px, y: py, z: pz, lx, ly, lz };
    const P = C.p; P.x += (px - P.x) * k; P.y += (py - P.y) * k; P.z += (pz - P.z) * k; P.lx += (lx - P.lx) * k; P.ly += (ly - P.ly) * k; P.lz += (lz - P.lz) * k;
    cam.position.set(P.x, P.y, P.z); cam.lookAt(P.lx, P.ly, P.lz);
    B.cam.x = P.x; B.cam.y = P.y; B.cam.z = P.z;
    a.visible = true;
  }
  // ---------------------------------------------------------------- Cal's phone at his ear (armIK.js on his own idle)
  phoneMesh() {
    if (this.phone) return this.phone;
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(0.071, 0.148, 0.0085), new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.6, roughness: 0.35 }));
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.138), new THREE.MeshStandardMaterial({ color: 0x0a0c10, emissive: 0x2a5a9a, emissiveIntensity: 0.6, roughness: 0.12, metalness: 0.2 }));
    glass.position.z = -0.0046; glass.rotation.y = Math.PI; g.add(body, glass);
    this.G.scene.add(g); return this.phone = g;
  }
  poseArms(slot, a, arms, dt = 1 / 60) {
    if (a.id !== 'brother0') return;
    // raised over half a second when he answers, down again at the end of the call
    this.phoneW = clamp((this.phoneW || 0) + (this.phoneOn ? dt : -dt) * 2, 0, 1);
    const w = ease(this.phoneW);
    if (w <= 0.001 || !arms?.ok || !slot.head) { if (this.phone) this.phone.visible = false; return; }
    slot.body.updateMatrixWorld(true);
    const S = slot._phSk ||= (() => { let r = null; slot.body.traverse(n => { if (!r && n.isSkinnedMesh) { const i = n.skeleton.bones.indexOf(slot.head); if (i >= 0) r = { sk: n.skeleton, i }; } }); return r; })();
    if (!S) return;
    // his head's frame as it was modelled (bind space: x his left, y up, z ahead), where it is now
    const M = this._m.multiplyMatrices(slot.head.matrixWorld, S.sk.boneInverses[S.i]);
    const P = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(M), D = (x, y, z) => new THREE.Vector3(x, y, z).transformDirection(M).normalize();
    const palm = P(-0.118, 1.585, 0.028), F = D(0.05, 1, -0.32), N = D(1, -0.05, 0.12), pole = D(-0.55, -0.85, 0.25);
    arms.reach('R', arms.wristFor('R', palm, F, N), F, N, pole, w);
    arms.curl('R', [0.55, 0.65, 0.4], [0.6, 0.7, 0.45], [0.35, 0.4, 0.3], w);
    // the phone in the hand, flat to his ear
    const ph = this.phoneMesh(), pl = arms.palm('R');
    ph.visible = w > 0.6;
    ph.position.copy(pl.p).addScaledVector(pl.N, 0.012).addScaledVector(pl.F, 0.01);
    ph.quaternion.setFromRotationMatrix(this._m.makeBasis(pl.X, pl.F, pl.N));
  }
  // ---------------------------------------------------------------- the minimap: Ollie's phone
  drawMini(c2, me, scale, reach, rot) {
    if (!this.mission) return;
    const p = this.st === 'track' || this.st === 'near' || this.st === 'chase' ? this.dot() : null;
    if (p) {
      let dx = p.x - me.x, dz = p.z - me.z; const d = Math.hypot(dx, dz), lim = reach * 0.88;
      if (d > lim) { dx *= lim / d; dz *= lim / d; }
      const x = me.x + dx, z = me.z + dz, r = 6.5 / scale, pulse = (performance.now() / 900) % 1;
      c2.beginPath(); c2.arc(x, z, r * (1 + pulse * 1.8), 0, 7); c2.fillStyle = `rgba(66,160,255,${0.4 * (1 - pulse)})`; c2.fill();
      c2.beginPath(); c2.arc(x, z, r, 0, 7); c2.fillStyle = '#2f8cff'; c2.fill(); c2.lineWidth = 2 / scale; c2.strokeStyle = '#fff'; c2.stroke();
    }
    if (this.goons && this.mission) for (const g of this.goons) {
      if (this.down(g) || this.away(g)) continue;
      c2.beginPath(); c2.arc(g.x, g.z, 4 / scale, 0, 7); c2.fillStyle = '#ff3b30'; c2.fill();
    }
  }
}
