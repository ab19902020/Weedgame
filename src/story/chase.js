// The drop 6 police chase on the road (v0.60). chaseScript.js decides the beats; this puts the police cars in the
// world and drives them. Nothing here chooses a pursuit tactic: every car follows an authored line, first its entry
// (the drive route from its authored side road, www/data/story/chapter1_opening.json chase.spawnOptions, to where
// you're heading) and then your own trail, the exact way you went, at a speed set by the tuning table (the corner
// ahead, a cap a little over the basic car's top speed, and the rubber-banded pace from chaseScript.js). So the chase
// plays out the same readable way every time while you drive wherever you like. They're driven through the same car
// physics as yours (carPhysics.js, `driven`), so contact is a real bump, not a fail. Escape zones (a service lane, the
// garages) are places they're scripted to overshoot: once you're in one with a gap, they carry straight on past.
import { ChaseScript, chooseSpawn, policeCap } from './chaseScript.js';
import { Path, snapRoad, routePoints, keepLeft, routeLength } from './util.js';
import { params, paramsFor, steerLock, steerPrecision } from '../carPhysics.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// steering, throttle and brake to follow a path at up to `cap` m/s times `pace` (pure pursuit, the racing drivers'
// wheel mapping: racing.js)
// (opts.ref: take the bends at the speed this car's grip allows, the player's, not the police car's own; opts.accel:
// a share of the throttle, so they pull away no faster than the basic car does)
export function followPath(path, st, v, ph, cap, pace, dt, opts = null) {
  const P = paramsFor(v), G0 = opts?.ref || P, h = v.heading, fx = Math.cos(h), fz = Math.sin(h), sp = ph.vx * fx + ph.vz * fz;
  if (path.n < 2) return { throttle: 0, brake: 1, steer: 0, handbrake: false, assists: 1 };
  const loc = path.locate(st.i || 0, v.x, v.z, 80, 8); st.i = loc.i; st.off = loc.d;
  const la = clamp(6 + Math.max(0, sp) * 0.42, 8, 30), j = path.ahead(st.i, la);
  const ex = path.x[j] - v.x, ez = path.z[j] - v.z, Ld = Math.max(4, Math.hypot(ex, ez)), err = wrap(Math.atan2(ez, ex) - h);
  const delta = Math.atan(P.wb * 2 * Math.sin(err) / Ld), u = Math.max(0, sp);
  const q = clamp(delta / steerLock(P, u, ph.surf || 1, 1), -1, 1), p = steerPrecision(Math.abs(sp), 1);
  let steer = p > 1e-3 ? Math.sign(q) * (-(1 - p) + Math.sqrt((1 - p) ** 2 + 4 * p * Math.abs(q))) / (2 * p) : q;
  steer = clamp(steer, -1, 1);
  st.steerF = (st.steerF ?? steer) + (steer - (st.steerF ?? steer)) * (1 - Math.exp(-dt / (Math.abs(sp) > 8 ? 0.07 : 0.02))); steer = st.steerF;
  // the speed for the bend coming up (a wet road: a little under the grip), the cap, the pace
  const R = Math.min(path.radius(st.i, 16 + u * 0.9), path.radius(path.ahead(st.i, 10), 20));
  let want = Math.min(Math.sqrt(0.78 * 9.81 * G0.mu * Math.max(4, R)), cap) * pace;
  const left = path.length - path.s[st.i]; if (st.stopAtEnd && left < 30) want = Math.min(want, left * 0.4);
  if (opts?.maxSpeed != null) want = Math.min(want, opts.maxSpeed);
  // pointing well off the line (a junction, knocked sideways): slow right down to make the turn
  const ae = Math.abs(err); if (ae > 0.6) want = Math.min(want, Math.max(3, 14 - ae * 9));
  let thr = clamp((want - sp) * 0.5 + 0.05, -1, 1), brk = 0;
  if (thr < -0.05) { brk = clamp(-thr * 1.5, 0, 1); thr = 0; }
  if (opts?.accel && thr > 0) thr *= opts.accel;
  if (st.revT > 0) { st.revT -= dt; return { throttle: -0.8, brake: 0, steer: -st.revSteer, handbrake: false, assists: 1 }; }
  st.stuckT = thr > 0.4 && Math.abs(sp) < 1.2 ? (st.stuckT || 0) + dt : Math.max(0, (st.stuckT || 0) - dt);
  if (st.stuckT > 1.3) { st.stuckT = 0; st.revT = 1.0; st.revSteer = steer || 1; }
  return { throttle: thr, brake: brk, steer, handbrake: false, assists: 1 };
}

export class Chase {
  constructor(story, data) {
    this.S = story; this.G = story.G; this.D = data; this.T = data.tuning;
    this.script = new ChaseScript(this.T);
    this.cars = []; this.active = false; this.attempts = 0; this.log = [];
  }
  get playerCar() { const B = this.G.brothers; return B.vehicleOf(B.me); }
  // the chase begins (and again on a retry, from the same place)
  start(origin) {
    const G = this.G, car = this.playerCar; if (!car) return false;
    const keep = this.pre && this.cars[0] && !this.cars[0].v.dead ? this.cars[0] : null;
    if (!keep) this.clear();
    this.pre = false;
    this.origin = origin || this.origin || { x: car.x, z: car.z, heading: car.heading };
    this.active = true; this.attempts++; this.script.reset();
    this.trail = new Path(2.5); this.trail.push(car.x, car.z, true);
    this.last = { x: car.x, z: car.z }; this.used = new Set(); this.overshoot = 0; this.t = 0;
    this.attempt = { n: this.attempts, t: 0, beats: [1], result: null, spawns: [] };
    if (keep) { keep.st.stopAtEnd = false; this.attempt.spawns.push({ car: 1, why: 'behind (rolled up)', x: Math.round(keep.v.x), z: Math.round(keep.v.z) }); }
    else {
      // car 1: right behind you, on your road
      const back = { x: car.x - Math.cos(car.heading) * this.T.car1Behind, z: car.z - Math.sin(car.heading) * this.T.car1Behind };
      const p = snapRoad(G.net, back.x, back.z, G.roadName(car.x, car.z));
      this.spawn(0, { x: p.x, z: p.z }, { x: car.x, z: car.z }, 'behind');
    }
    G.hud.toast?.('Lose the police!', 3);
    return true;
  }
  // beat 1's lead-in, during drop 6's hand-over: car 1 rolls up from further back, lights on, and stops behind you
  prepare(origin) {
    const G = this.G, car = this.playerCar; if (!car) return;
    this.clear(); this.origin = origin; this.active = false; this.pre = true; this.t = 0;
    this.attempt = { n: this.attempts + 1, t: 0, beats: [], result: null, spawns: [] };
    const back = { x: car.x - Math.cos(car.heading) * (this.T.rollUpFrom ?? 70), z: car.z - Math.sin(car.heading) * (this.T.rollUpFrom ?? 70) };
    const p = snapRoad(G.net, back.x, back.z, G.roadName(car.x, car.z));
    const c = this.spawn(0, { x: p.x, z: p.z }, { x: car.x - Math.cos(car.heading) * 9, z: car.z - Math.sin(car.heading) * 9 }, 'behind');
    c.st.stopAtEnd = true; c.v.siren = false; c.v.lightsOnly = true;
    this.preT = 0;
  }
  // dev: straight to a chase beat (the cars that beat has)
  jumpTo(b) {
    if (!this.active) return;
    this.script.jumpTo(b);
    for (let k = 2; k <= Math.min(b, 4); k++) this.attempt.beats.push(k);
    if (b >= 3) this.spawnNext(1);
    if (b >= 4) this.spawnNext(2);
  }
  // a police car: on the road at `at`, its entry line the route to `to`, then your trail
  spawn(i, at, to, why) {
    const G = this.G, net = G.net, car = this.playerCar;
    // a car cutting in starts back up its side road (away from the road you're on), so it's seen coming out of it
    const cur = car ? G.roadName(car.x, car.z) : '';
    if (why !== 'behind' && car) {
      const name = G.roadName(at.x, at.z), sn = snapRoad(net, at.x, at.z, name), back = this.T.spawn.backUp ?? 45;
      // (only a point upstream of it: its way to you has to run back through the junction it was going to use)
      const La = routeLength(net, at, to); let best = null, bd = -1;
      for (const sg of [1, -1]) {
        const q = snapRoad(net, sn.x + Math.cos(sn.heading) * sg * back, sn.z + Math.sin(sn.heading) * sg * back, name); if (!(q.d < 20)) continue;
        const L = routeLength(net, q, to), d = Math.hypot(q.x - car.x, q.z - car.z);
        if (L > La + back * 0.5 && L < La + back + 20 && d > bd) { bd = d; best = q; }
      }
      if (best) at = { x: best.x, z: best.z };
    }
    const pts = keepLeft(routePoints(net, at, to), this.T.keepLeft ?? 1.8), entry = Path.from(pts, 2.5);
    // where its line comes onto your road: it waits short of there until you've gone by
    let stopI = 0;
    if (why !== 'behind' && cur) { for (let k = 0; k < entry.n; k += 2) if (G.roadName(entry.x[k], entry.z[k]) === cur) { stopI = Math.max(0, k - 5); break; } }
    const h0 = entry.n > 1 ? Math.atan2(entry.z[1] - entry.z[0], entry.x[1] - entry.x[0]) : 0;
    const y = G.tiles.ground(at.x, at.z) ?? 0;
    const v = G.traffic.add({ id: `ch1-police-${i + 1}-${this.attempts}`, kind: 'police', model: 'police', paint: 0xf2f2f2, x: entry.x[0] ?? at.x, y, z: entry.z[0] ?? at.z, heading: h0, v: 0, sp: 0, persistent: true });
    v.driven = true; v.parked = false; v.siren = true; v.lights = true; v.storyPolice = true; v.free = false;
    const ph = G.carDyn.ph(v); ph.vx = ph.vz = ph.w = 0;
    // a car cutting in comes in at speed; car 1 sets off from its standstill behind you
    if (why !== 'behind') { const s0 = 12; ph.vx = Math.cos(h0) * s0; ph.vz = Math.sin(h0) * s0; }
    const c = { i, v, mode: 'entry', path: entry, st: { i: 0 }, why, born: this.t, stopI };
    this.cars[i] = c;
    this.attempt.spawns.push({ car: i + 1, why, x: Math.round(at.x), z: Math.round(at.z) });
    return c;
  }
  // cars 2 and 3: from the authored side road ahead of you, or, if you've gone off the edge of them, from a side
  // road off the street ahead (the same rule, found from the map)
  spawnNext(i) {
    const G = this.G, car = this.playerCar, ph = G.carDyn.ph(car);
    const me = { x: car.x, z: car.z, vx: ph.vx, vz: ph.vz, heading: car.heading };
    // (not one on the road you're on: they'd come at you head-on)
    const cur0 = G.roadName(car.x, car.z), o = chooseSpawn(this.D.spawnOptions, me, this.T.spawn, new Set([...this.used, cur0]));
    let at, label;
    if (o) { const p = snapRoad(G.net, o.at[0], o.at[1], o.road); at = { x: p.x, z: p.z }; label = o.id; this.used.add(o.id); this.used.add(o.road); }
    else {
      const cur = G.roadName(car.x, car.z), sp = Math.max(8, Math.hypot(ph.vx, ph.vz)), ahead = Math.min(260, 120 + sp * 4);
      const fx = me.x + Math.cos(car.heading) * ahead, fz = me.z + Math.sin(car.heading) * ahead;
      const n = G.net.nearest(fx, fz, 160, e => (G.net.flags[e] & 16) && G.net.roadName(e) !== cur && !/motorway|trunk|service|track/.test(G.net.classes[G.net.cls[e]]));
      at = n ? { x: n.x, z: n.z } : { x: fx, z: fz }; label = 'side road ahead';
    }
    // its entry line runs to where you are now: it reaches your road as you go by, and pulls in behind you (not into
    // your side)
    return this.spawn(i, at, { x: car.x, z: car.z }, label);
  }
  clear() {
    for (const c of this.cars) if (c?.v && !c.v.dead) this.G.traffic.remove(c.v);
    this.cars = [];
  }
  // off altogether (a reset, a jump elsewhere, the end of the chapter): no cars, no script ticking on
  stop() { this.clear(); this.active = false; this.pre = false; }
  // the cars stand down (escaped): sirens off, and they're taken away once they're out of sight or far off
  standDown() { for (const c of this.cars) if (c) { c.mode = 'standdown'; c.v.siren = false; c.v.lightsOnly = false; c.downT = 0; } }
  gaps() { const car = this.playerCar; return this.cars.filter(c => c && c.mode !== 'standdown').map(c => Math.hypot(c.v.x - car.x, c.v.z - car.z)); }
  inZone() { const car = this.playerCar; for (const z of this.D.escapeZones) if (Math.hypot(z.at[0] - car.x, z.at[1] - car.z) < z.radius) return z; return null; }
  update(dt) {
    if (this.pre) { this.rollUp(dt); return; }
    if (!this.active) { this.tidy(dt); return; }
    const G = this.G, car = this.playerCar;
    if (!car) { this.fail('bailed'); return; }
    this.t += dt; this.attempt.t = this.t;
    const moved = Math.hypot(car.x - this.last.x, car.z - this.last.z); this.last.x = car.x; this.last.z = car.z;
    this.trail.push(car.x, car.z);
    const wrecked = !!(car.burning || car.burnt || car.dead || (car.eng || 0) >= 1);
    const zone = this.inZone(), gaps = this.gaps();
    const ev = this.script.step(dt, { moved: Math.min(moved, 60 * dt), speed: Math.abs(car.sp || 0), gaps, inZone: !!zone, wrecked });
    for (const e of ev) this.on(e, zone);
    if (!this.active) return;
    this.drive(dt);
  }
  on(e, zone) {
    const S = this.S, L = this.D.lines;
    this.log.push({ attempt: this.attempts, t: +this.t.toFixed(1), e });
    if (e === 'beat2') { this.attempt.beats.push(2); S.vo.play(L.beat2); }
    else if (e === 'beat3') { this.attempt.beats.push(3); this.spawnNext(1); S.vo.play(L.beat3); }
    else if (e === 'beat4') { this.attempt.beats.push(4); this.spawnNext(2); S.vo.play(L.beat4); }
    else if (e === 'peakDone') { this.attempt.beats.push(5); S.vo.play(L.hold); }
    else if (e === 'zone') { this.zone = zone; for (const c of this.cars) if (c) { c.mode = 'overshoot'; c.downT = 0; } S.vo.play(L.zone); }
    else if (e === 'escaped') { this.attempt.result = this.zone ? 'escaped (zone: ' + this.zone.id + ')' : 'escaped (distance)'; this.active = false; if (!this.zone) this.standDown(); S.onChaseEscaped(this); }
    else if (e === 'busted' || e === 'wrecked') this.fail(e);
  }
  fail(why) {
    this.attempt.result = why; this.active = false;
    this.S.onChaseFailed(this, why);
  }
  // drive each car: its line, its pace
  drive(dt) {
    const G = this.G, car = this.playerCar, cap = policeCap(paramsFor(car).vmax, this.T);
    for (const c of this.cars) {
      if (!c || c.v.dead) continue;
      const v = c.v, ph = G.carDyn.ph(v), gap = Math.hypot(v.x - car.x, v.z - car.z);
      // the entry line done (or your trail reached): on to your trail from the nearest point of it
      if (c.mode === 'entry') {
        const end = c.path.length - c.path.s[c.st.i || 0] < 12;
        if ((c.chk = (c.chk || 0) - dt) <= 0 || end) {
          c.chk = 0.25;
          const near = this.trail.nearestAll(v.x, v.z, Math.max(0, this.trail.n - 1500));
          if (near.d < 10 || end) { c.mode = 'trail'; c.path = this.trail; c.st = { i: near.i, steerF: c.st.steerF }; }
        }
      }
      let ctl;
      if (c.mode === 'overshoot') {
        // carried on past the escape zone: straight on, then they give up
        c.downT += dt;
        ctl = c.downT < this.T.escape.overshootSecs ? { throttle: 0.55, brake: 0, steer: 0, handbrake: false, assists: 1 } : { throttle: 0, brake: 0.8, steer: 0, handbrake: false, assists: 1 };
        if (c.downT > this.T.escape.overshootSecs) { v.siren = false; }
      } else {
        // right on your bumper: hold off a touch (they press, they don't shove you down the road)
        const cph = G.carDyn.ph(car), csp = Math.hypot(cph.vx, cph.vz), behind = (car.x - v.x) * Math.cos(v.heading) + (car.z - v.z) * Math.sin(v.heading) > 0;
        // (closing on you: no faster than your speed plus what it can stop in, down to a little under yours by holdOff)
        const hold = gap < 30 && behind ? Math.max(0, csp - 1.5 + Math.max(0, gap - (this.T.holdOff ?? 8)) * 0.6) : null;
        const entering = c.mode === 'entry' && c.why !== 'behind' ? (this.T.entrySpeed ?? 15) : null;
        // cutting in: wait at the junction while you're coming up to it (you're not behind it yet), then pull out
        // behind you (no head-ons, no T-bones)
        let yieldTo = null;
        if (c.mode === 'entry' && c.why !== 'behind' && gap < (this.T.yieldGap ?? 35)) { const passed = (v.x - car.x) * Math.cos(car.heading) + (v.z - car.z) * Math.sin(car.heading) < -3; if (!passed) yieldTo = c.stopI > (c.st.i || 0) ? Math.max(0, (c.path.s[c.stopI] - c.path.s[c.st.i || 0]) * 0.5) : 0; }
        ctl = followPath(c.path, c.st, v, ph, cap, this.script.pace(c.i, gap), dt, { ref: paramsFor(car), accel: this.T.policeAccel ?? 1, maxSpeed: yieldTo ?? hold ?? entering });
      }
      G.carDyn.drive(v, dt, ctl); G.carDyn.flush(v);
      v.sp = Math.hypot(ph.vx, ph.vz);
      // caught on a wall, a parked car or a kerb out of your sight: it's put a few metres on along its line
      const free = (c.mode === 'entry' || c.mode === 'trail') && ctl && ctl.brake < 0.5 && ctl.throttle > 0.05;
      c.stuckT = free && v.sp < 0.6 ? (c.stuckT || 0) + dt : 0;
      if (c.stuckT > (this.T.unstickSecs ?? 2.5) && gap > (this.T.unstickMinGap ?? 40)) {
        const P = c.path, i0 = c.st.i || 0, s1 = P.s[i0] + 12; let k = i0; while (k < P.n - 1 && P.s[k] < s1) k++;
        if (k > i0) {
          const k2 = Math.min(P.n - 1, k + 1), h = Math.atan2(P.z[k2] - P.z[k], P.x[k2] - P.x[k]);
          v.x = P.x[k]; v.z = P.z[k]; v.y = G.tiles.ground(v.x, v.z) ?? v.y; if (k2 > k) v.heading = h;
          ph.vx = ph.vz = ph.w = 0; c.st.i = k; c.unstuck = (c.unstuck || 0) + 1;
        }
        c.stuckT = 0;
      }
    }
  }
  rollUp(dt) {
    const G = this.G, c = this.cars[0]; if (!c || c.v.dead) return;
    this.preT += dt;
    const v = c.v, ph = G.carDyn.ph(v);
    // the siren comes on once it's close
    if (this.preT > 1.5 && !v.siren) { const car = this.playerCar; if (car && Math.hypot(v.x - car.x, v.z - car.z) < 40) { v.siren = true; v.lightsOnly = false; } }
    const ctl = followPath(c.path, c.st, v, ph, this.T.rollUpSpeed ?? 11, 1, dt);
    G.carDyn.drive(v, dt, ctl); G.carDyn.flush(v); v.sp = Math.hypot(ph.vx, ph.vz);
  }
  // after the chase: stood-down cars stop, and go once out of view (or after half a minute)
  tidy(dt) {
    const G = this.G, me = G.brothers.me;
    for (const c of this.cars) {
      if (!c || c.v.dead) continue;
      c.downT = (c.downT || 0) + dt;
      const v = c.v, ph = G.carDyn.ph(v);
      G.carDyn.drive(v, dt, { throttle: 0, brake: 0.9, steer: 0, handbrake: false, assists: 1 }); G.carDyn.flush(v);
      if (c.downT > 2) v.siren = false;
      if (c.downT > 30 || (Math.hypot(v.x - me.x, v.z - me.z) > 160)) G.traffic.remove(v);
    }
    this.cars = this.cars.filter(c => c && !c.v.dead);
  }
}
