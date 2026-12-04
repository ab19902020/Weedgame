// Cal knocked off his feet (v1.1.3): blown back by a blast, flattened by a heavy blow, Tasered, tripped, or killed;
// then, unless that was the end of him, up again. Real clips from his rig (Meshy's library: a knock-down, a fall
// forward, a blast that throws him back, a fall on his backside, and three ways of getting up), in place of the old
// stiff tip over on to his back. The clips had their root motion taken out when the rig was built
// (tools/characters/prepare-meshy-hero.mjs) and printed as these paths: how far forward (+) or back (-) of where he
// was facing his hips went, in metres, at 17 even steps through the clip. Here he's turned to face what hit him and
// moved along the path, so a blast throws him away from it and a fall forward goes the way he was shoved.
// wanted.js runs it while it holds him (knocked, stunned or wasted); the camera drops with him (a.down).
export const PATHS = {
  knock_down: {dur: 2.5, f: [0, -0.022, -0.021, -0.241, -0.44, -0.612, -0.811, -0.822, -0.858, -0.858, -0.831, -0.794, -0.776, -0.786, -0.786, -0.783, -0.784]},
  knock_down1: {dur: 3.267, f: [0, 0.286, 0.561, 0.873, 0.965, 1.051, 1.001, 1.041, 1.02, 0.954, 1.002, 1.092, 1.107, 1.086, 1.092, 1.092, 1.089]},
  blown_back: {dur: 2.667, f: [0, 0.182, 0.362, 0.553, 0.87, 0.22, -1.619, -3.475, -4.069, -4.509, -4.644, -4.641, -4.638, -4.641, -4.64, -4.639, -4.641]},
  fly_up: {dur: 1.5, f: [0, -0.015, -0.016, -0.015, -0.015, -0.014, -0.015, -0.016, -0.016, -0.016, -0.016, -0.016, -0.016, -0.016, -0.016, -0.016, -0.016]},
  falling_down: {dur: 2.267, f: [0, -0.013, -0.069, -0.178, -0.306, -0.491, -0.61, -0.714, -0.818, -0.854, -0.872, -0.873, -0.853, -0.823, -0.795, -0.779, -0.777]},
  shot_back_fall: {dur: 4.667, f: [0, -0.024, 0.013, 0.075, 0.142, 0.205, 0.314, 0.468, 0.61, 0.724, 0.853, 0.95, 0.891, 0.895, 0.896, 0.894, 0.895]},
  stand_up1: {dur: 8.267, f: [0, -0.001, -0.001, -0.006, 0.058, 0.104, 0.146, 0.143, 0.145, 0.34, 0.537, 0.62, 0.73, 0.745, 0.742, 0.747, 0.748]},
  stand_up2: {dur: 3.067, f: [0, 0, 0.004, 0.045, -0.038, -0.12, -0.116, -0.072, -0.047, -0.05, -0.058, -0.057, -0.059, -0.065, -0.072, -0.076, -0.076]},
  stand_up3: {dur: 6.033, f: [0, 0, -0.01, -0.03, -0.008, 0.125, 0.231, 0.205, 0.147, 0.174, 0.152, 0.112, 0.104, 0.068, 0.066, 0.073, 0.068]},
  // (v1.3.1) Tasered (Meshy text-to-motion, on his rig): locked rigid, shaking, up on his toes, then over forward on
  // to his face
  // (v1.3.1) thrown off a motorbike (Meshy text-to-motion): launched forward off the pegs, over on landing and a roll
  // to a stop on his front (also mxRider.js, in a motocross race)
  bike_crash: {dur: 3.967, f: [0, 0.145, 0.39, 1.021, 2.029, 2.497, 2.737, 2.853, 2.974, 3.109, 3.187, 3.245, 3.268, 3.254, 3.237, 3.217, 3.205]},
  tased: {dur: 6.333, f: [0, -0.07, -0.089, -0.139, -0.205, -0.205, -0.109, -0.049, 0.036, 0.177, 0.43, 0.643, 0.957, 1.035, 0.995, 1.001, 0.999]},

};
// how each kind of fall goes: the clip, which way he faces (towards what hit him, or away), the getting up, and how
// long he lies there first
const PLAN = {
  blast:  { fall: 'blown_back', face: 'to', up: 'stand_up1', upStart: 1.3, upScale: 1.8 },
  close:  { fall: 'fly_up', face: 'to', up: 'stand_up1', upStart: 1.3, upScale: 1.8 },
  heavy:  { fall: 'knock_down', face: 'to', up: 'stand_up1', upStart: 1.3, upScale: 1.8 },
  shove:  { fall: 'knock_down1', face: 'away', up: 'stand_up2', upStart: 0, upScale: 1.15, upFade: 0.45 },
  trip:   { fall: 'falling_down', face: 'to', up: 'stand_up3', upStart: 0.9, upScale: 1.6 },
  // (v1.3.1) the Taser: 'tased' a little quick (5 s of it), facing the officer, so he pitches forward towards them
  stun:   { fall: 'tased', face: 'to', fallScale: 1.25, downFrom: 3.1, up: 'stand_up2', upStart: 0, upScale: 1.15, upFade: 0.45 },
  // (v1.3.1) off a motorbike in a crash (player.js): facing the way he was going, the clip from as he leaves the seat,
  // its path stretched for the speed (power: up to 2.6 times) and a higher arc the faster he was going
  bike:   { fall: 'bike_crash', face: 'away', fallStart: 0.2, fallScale: 1.05, kMax: 2.6, lift: true, downFrom: 0.5, up: 'stand_up2', upStart: 0, upScale: 1.6, upFade: 0.35 },
  dead:   { fall: 'knock_down', face: 'to', up: null },
  deadBack: { fall: 'shot_back_fall', face: 'away', up: null },
};
let ids = 0;
// how far forward the path is at time t
export function fAt(Pt, t) { const n = Pt.f.length - 1, u = Math.max(0, Math.min(1, t / Pt.dur)) * n, i = Math.min(n - 1, Math.floor(u)); return Pt.f[i] + (Pt.f[i + 1] - Pt.f[i]) * (u - i); }
export class Falls {
  constructor(G) { this.G = G; this.cur = null; }
  get active() { return !!this.cur; }
  // kind: a PLAN key; (fx, fz): where it came from; lie: seconds on the ground before getting up; power 0-1 scales a
  // throw's distance
  start(kind, fx, fz, { lie = 1, power = 1 } = {}) {
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[B.active];
    if (me.vehicle) return false;
    let P = PLAN[kind] || PLAN.heavy;
    if (kind === 'dead' && fx != null && Math.random() < 0.4) P = PLAN.deadBack;
    if (this.cur && !this.cur.up && P.up) return false;   // (already down: stays down)
    const src = fx == null ? me.heading : Math.atan2(fz - me.z, fx - me.x);
    me.heading = a.heading = P.face === 'away' ? src + Math.PI : src;
    G.parkour?.reset?.();
    this.cur = { P, t: 0, phase: 'fall', lie, k: Math.max(0.35, Math.min(P.kMax || 1, power)), x0: me.x, z0: me.z, h: me.heading, id: ++ids, done: false,
      lift: P.lift ? Math.max(0, Math.min(0.9, (power / 0.2 - 7) * 0.07)) : 0 };
    a.act = { clip: P.fall, start: P.fallStart || 0, scale: P.fallScale || 1, id: this.cur.id, owner: 'falls' };
    return true;
  }
  // forget it (respawned, arrested, or a cutscene took him)
  reset() { const a = this.G.brothers?.actor?.[this.G.brothers.active]; if (a?.act?.owner === 'falls') a.act = null; if (a) a.down = 0; this.cur = null; }
  // one step; returns true while he's still down or getting up
  update(dt) {
    const c = this.cur; if (!c) return false;
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[B.active], P = c.P;
    c.t += dt;
    const fs = P.fallScale || 1, f0 = P.fallStart || 0;
    let clip = P.fall, pathT = f0 + c.t * fs, scale = 1, start = 0;
    const fallDur = PATHS[P.fall].dur;
    if (c.phase === 'fall' && pathT > fallDur) { c.phase = 'lie'; c.t2 = 0; }
    if (c.phase === 'lie') {
      c.t2 += dt; pathT = fallDur;
      if (P.up && c.t2 > c.lie) { c.phase = 'up'; c.t3 = 0; c.ox = me.x; c.oz = me.z; a.act = { clip: P.up, start: P.upStart, scale: P.upScale, id: ++ids, owner: 'falls', fade: P.upFade }; }
    }
    if (c.phase === 'up') {
      c.t3 += dt; clip = P.up; scale = P.upScale; start = P.upStart;
      const U = PATHS[P.up], ut = start + c.t3 * scale;
      this.along(U, Math.min(ut, U.dur), c.ox, c.oz, c.h, 1, me, U.f[0] + (U.f.at(-1) - U.f[0]) * Math.min(1, start / U.dur));
      a.down = Math.max(0, 1 - ut / U.dur * 1.25);
      if (ut >= U.dur - 0.05) { if (a.act?.owner === 'falls') a.act = null; a.down = 0; this.cur = null; return false; }
      return true;
    }
    this.along(PATHS[P.fall], Math.min(pathT, fallDur), c.x0, c.z0, c.h, c.k, me, f0 ? fAt(PATHS[P.fall], f0) : 0);
    if (c.lift && c.phase === 'fall') me.y += c.lift * Math.sin(Math.PI * Math.min(1, c.t / 0.95));
    a.down = Math.min(1, Math.max(0, pathT - (P.downFrom || 0)) / Math.min(1.2, fallDur * 0.6));
    return true;
  }
  // put him where the path says at time t (from x0, z0 facing h), stopping at walls
  along(Pt, t, x0, z0, h, k, me, from) {
    const G = this.G, n = Pt.f.length - 1, u = Math.max(0, Math.min(1, t / Pt.dur)) * n, i = Math.min(n - 1, Math.floor(u));
    const f = ((Pt.f[i] + (Pt.f[i + 1] - Pt.f[i]) * (u - i)) - from) * k;
    const nx = x0 + Math.cos(h) * f, nz = z0 + Math.sin(h) * f;
    if (G.tiles?.insideBuilding?.(nx, nz)) return;
    me.x = nx; me.z = nz;
    const gy = G.tiles?.ground?.(nx, nz, (me.y || 0) + 0.8); if (gy != null) me.y = gy;
  }
}
