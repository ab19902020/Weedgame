// Street races out of the traffic (v0.97). Driving about, a sports car in the traffic pulls alongside or sits in
// front going your way, flashes its headlights and gives you a couple of beeps: flash yours back (the Beam button,
// L, or D-pad right) within a few seconds and it's on. A finish is picked a couple of kilometres up the road the way
// you're both heading and set on the map and the sat nav; three beeps and you go, one on one, from where you are.
// Nothing's cleared for it: the traffic, the buses and the people stay where they are, so it's a street race, not a
// track day (racing.js startStreet). Win and there's cash in it.
// There are more sports cars about for it: a few of the cars that turn up on the bigger roads are quick ones.
import { MODELS } from './vehicles.js';
import { buildRace } from './raceTrack.js';
import { prepare, CAR_NAMES } from './racing.js';

export const SPORTY = Object.keys(MODELS).filter(k => { const d = MODELS[k]; return d.wheels !== 2 && !d.retired && !d.work && (d.set === 'sportcars' || d.set === 'supercars'); });
const BIG_ROADS = /^(motorway|trunk|primary|secondary)(_link)?$/;
const NAMES = ['Deano', 'Kez', 'Tyler', 'Shaz', 'Marcus', 'Robbo', 'Jodie', 'Big Al', 'Nads', 'Lauren', 'Fitz', 'Cass'];
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// is this car a challenger: a quick car in the ordinary traffic, close, going your way at a fair lick
export function isChallenger(o, car, maxD = 40) {
  if (!o || o === car || o.kind !== 'traffic' || o.parked || o.hidden || o.dead || o.crashed || o.player || o.owner) return false;
  if (!(o.sporty || SPORTY.includes(o.model))) return false;
  const d = Math.hypot(o.x - car.x, o.z - car.z); if (d > maxD || d < 3) return false;
  return Math.abs(wrap((o.heading ?? 0) - (car.heading ?? 0))) < 0.6 && Math.abs(o.v ?? o.sp ?? 0) > 4;
}
// where the race goes: a point `dist` up the road ahead (turned a little by `turn`)
export function aheadPoint(car, dist, turn = 0) { const h = car.heading + turn; return [car.x + Math.cos(h) * dist, car.z + Math.sin(h) * dist]; }

export class StreetRaces {
  constructor(G) {
    this.G = G; this.st = null; this.cool = 25; this.scanT = 0; this.seq = 0; this.after = null;
    const prev = G.traffic.onSpawn;
    G.traffic.onSpawn = v => { this.maybeSporty(v); prev?.(v); };
  }
  // a few of the cars on the bigger roads are sports cars (and drive like it)
  maybeSporty(v) {
    const G = this.G; if (v.kind !== 'traffic' || !SPORTY.length || MODELS[v.model]?.wheels === 2) return;
    const cls = v.h != null ? G.net.clsName(v.h >> 1) : ''; if (!BIG_ROADS.test(cls) || Math.random() > 0.08) return;
    const m = SPORTY[Math.floor(Math.random() * SPORTY.length)], def = MODELS[m];
    v.model = m; v.def = def; v.len = def.L; v.sporty = true; v.style = 'assertive'; v.v0f = Math.max(v.v0f || 1, 1.08 + Math.random() * 0.1); v.amax = Math.max(v.amax || 2, 2.6);
  }
  myCar() { const B = this.G.brothers, me = B?.me, car = me && B.vehicleOf(me); return car && car.def?.wheels !== 2 ? car : null; }
  toast(t, s = 3) { this.G.hud?.toast?.(t, s); }
  update(dt) {
    const G = this.G, R = G.racing; if (!R) return;
    this.tidy(dt);
    if (R.race) { if (this.st?.phase !== 'racing') this.st = null; return; }
    if (this.st?.phase === 'racing') this.done();
    const car = this.myCar();
    if (!car || G.wanted?.level > 0 || G.brothers.me.inside != null) { if (this.st) this.drop(); this.cool = Math.max(this.cool, 5); return; }
    const S = this.st;
    if (!S) {
      if ((this.cool -= dt) > 0 || (this.scanT -= dt) > 0) return;
      this.scanT = 0.5;
      if (Math.abs(car.sp ?? car.v ?? 0) < 6) return;
      let best = null, bd = 1e9;
      for (const o of G.traffic.list) if (isChallenger(o, car)) { const d = Math.hypot(o.x - car.x, o.z - car.z); if (d < bd) { bd = d; best = o; } }
      if (best) this.offer(best, car);
      return;
    }
    S.t += dt;
    const rv = S.rival;
    if (rv.dead || !G.traffic.byId.has(rv.id)) { this.drop(); return; }
    if (S.phase === 'offer') {
      // the flash and the beeps
      const k = Math.floor(S.t / 0.16), flashing = S.t < 1.3 || (S.t > 3.2 && S.t < 4.2);
      rv.lights = true; rv.fullBeam = flashing ? k % 2 === 0 : false;
      for (const at of [0.25, 0.6, 3.4]) if (S.t >= at && S.beeps < [0.25, 0.6, 3.4].indexOf(at) + 1) { S.beeps++; G.audio?.play?.('Car_Horn', rv.x, (rv.y ?? 0) + 0.8, rv.z, 0.55); }
      // your answer: a flash of your own
      if (!!car.fullBeam !== S.beam0) { this.accept(car); return; }
      if (S.t > 8 || Math.hypot(rv.x - car.x, rv.z - car.z) > 90) { this.toast(`The ${S.carName} pulls away`, 2); this.drop(); this.cool = 40; }
      return;
    }
    if (S.phase === 'count') {
      // three beeps, then go (you both keep rolling)
      const n = 3 - Math.floor(S.t);
      if (n !== S.shown && n >= 1) { S.shown = n; this.toast(String(n), 0.8); G.audio?.fishShot?.('beep', G.camera.position.x, G.camera.position.y, G.camera.position.z, 0.7, 1); }
      if (S.t >= 3) {
        G.audio?.fishShot?.('beep', G.camera.position.x, G.camera.position.y, G.camera.position.z, 0.9, 1.6);
        if (G.racing.startStreet(S.V, rv, { name: S.name, skill: S.skill })) { S.phase = 'racing'; this.toast(`GO! First to ${S.V.destName} · £${S.V.prize}`, 3); }
        else this.drop();
      }
    }
  }
  offer(rv, car) {
    const name = NAMES[Math.floor(Math.random() * NAMES.length)], carName = CAR_NAMES[rv.model] || 'sports car';
    this.st = { phase: 'offer', rival: rv, t: 0, beeps: 0, beam0: !!car.fullBeam, name, carName, lights0: rv.lights };
    rv.challenging = true;
    this.toast(`A ${carName} flashes you: flash your lights back (Beam / L) to race`, 5);
    this.G.events?.emit?.('streetChallenge', { v: rv });
  }
  // the finish: a couple of kilometres on, the way you're going (tried at a few distances and angles till a route is found)
  route(car) {
    const G = this.G, drive = e => (G.net.flags[e] & 16) && !/service|track|path|footway|living_street|residential/.test(G.net.clsName(e));
    const start = G.net.nearest(car.x, car.z, 60, e => G.net.flags[e] & 16); if (!start) return null;
    for (const [d, turn] of [[1800, 0], [1500, 0.35], [1500, -0.35], [2400, 0], [1100, 0.7], [1100, -0.7], [900, 0]]) {
      const [tx, tz] = aheadPoint(car, d, turn), q = G.net.nearest(tx, tz, 500, drive); if (!q) continue;
      const r = buildRace(G.net, [[start.x, start.z], [q.x, q.z]], { loop: false, name: 'Street race', id: 'street-' + (++this.seq), maxLen: 9000, limit: 150000 });
      const v = r.venue; if (!v || v.length < 700) continue;
      // (the line has to start the way you're going, not back behind you)
      const L = v.line, a = L[0], b = L[Math.min(L.length - 1, 6)], hd = Math.atan2(b[2] - a[2], b[0] - a[0]);
      if (Math.abs(wrap(hd - car.heading)) > 1.2) continue;
      v.type = 'p2p'; v.custom = false; v.checkpoints = [L.length - 1];
      const V = prepare(v);
      V.dest = { x: V.X[V.n - 1], z: V.Z[V.n - 1] }; V.destName = (V.roads?.at?.(-1)) || 'the flag'; V.alts = [];
      V.crow = Math.hypot(V.dest.x - car.x, V.dest.z - car.z); V.prize = Math.round((300 + V.total * 0.25) / 50) * 50; V.name = `Street race to ${V.destName}`; V.street = true;
      return V;
    }
    return null;
  }
  accept(car) {
    const S = this.st, V = this.route(car);
    if (!V) { this.toast('No road to race on from here', 2); this.drop(); this.cool = 20; return; }
    S.V = V; S.phase = 'count'; S.t = 0; S.shown = 0; S.skill = 1 + Math.floor(Math.random() * 3);
    S.rival.fullBeam = false;
    this.G.hud.nav?.set?.({ x: V.dest.x, z: V.dest.z, name: `Finish · ${V.destName}` });
    this.toast(`${S.name} in the ${S.carName}: first to ${V.destName} (${(V.total / 1000).toFixed(1)} km)`, 3);
  }
  drop() {
    const S = this.st; this.st = null; if (!S) return;
    const rv = S.rival; if (rv) { rv.fullBeam = false; rv.challenging = false; }
    if (S.phase === 'count') this.G.hud.nav?.set?.(null);
  }
  // the race over: the rival slows and pulls over, and goes once it's out of sight
  done() {
    const S = this.st; this.st = null; this.cool = 45;
    if (S?.rival && this.G.traffic.byId.has(S.rival.id)) this.after = { v: S.rival, t: 0 };
  }
  tidy(dt) {
    const A = this.after; if (!A) return;
    const G = this.G, v = A.v, me = G.brothers?.me; A.t += dt;
    if (!G.traffic.byId.has(v.id)) { this.after = null; return; }
    G.carDyn?.drive?.(v, dt, { throttle: 0, brake: 0.5, steer: 0, handbrake: false, assists: 1 }); G.carDyn?.flush?.(v);
    if (A.t > 60 || (me && Math.hypot(v.x - me.x, v.z - me.z) > 150)) { G.traffic.remove(v); this.after = null; }
  }
}
