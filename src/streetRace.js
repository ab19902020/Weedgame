// Street races out of the traffic (v0.97). Driving about, a sports car in the traffic pulls alongside or sits in
// front going your way, flashes its headlights and gives you a couple of beeps: flash yours back (the Beam button,
// L, or D-pad right) within a few seconds and it's on. A finish is picked a couple of kilometres up the road the way
// you're both heading and set on the map and the sat nav; three beeps and you go, one on one, from where you are.
// Nothing's cleared for it: the traffic, the buses and the people stay where they are, so it's a street race, not a
// track day (racing.js startStreet). Win and there's cash in it.
// There are more sports cars about for it: a few of the cars that turn up on the bigger roads are quick ones.
import { MODELS } from './vehicles.js';
import { fromRoute } from './raceTrack.js';
import { prepare, CAR_NAMES, matchRivals, raceable } from './racing.js';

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
    // (v1.7.13) a challenger in a car like the one you're driving, at its pace (racing.js matchRivals): a quick car of
    // your sort if there's one, tuned up if it's a little slower; on foot or in nothing much, any sports car as before
    const mine = this.myCar(), RACE = this._pool ||= Object.keys(MODELS).filter(raceable);
    const mt = mine && raceable(mine.model) ? matchRivals(mine.model, mine.tune, 1, RACE)[0] : null;
    const m = mt?.model || SPORTY[Math.floor(Math.random() * SPORTY.length)], def = MODELS[m];
    if (!def) return;
    v.model = m; v.def = def; if (mt?.tune) v.tune = mt.tune; v.len = def.L; v.sporty = true; v.style = 'assertive'; v.v0f = Math.max(v.v0f || 1, 1.08 + Math.random() * 0.1); v.amax = Math.max(v.amax || 2, 2.6);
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
  // the finish: a couple of kilometres on down the road you're on. Followed junction by junction the way you're going
  // (the straightest way on, now and then a turn off, never back on yourself), then routed through as a race.
  walk(car, dist, R = Math.random) {
    const N = this.G.net, q = N.nearest(car.x, car.z, 60, e => N.flags[e] & 16); if (!q) return null;
    const fwd = q.dx * Math.cos(car.heading) + q.dz * Math.sin(car.heading) >= 0;
    let h = q.e * 2 + (fwd ? 0 : 1); const nodes = [N.endNode(h)], hs = [h]; let acc = fwd ? N.len[q.e] - q.s : q.s;
    const dirOut = h2 => { const e = h2 >> 1, s0 = N.pstart[e], n = N.pcount[e], a = (h2 & 1) ? s0 + n - 1 : s0, b = (h2 & 1) ? s0 + n - 2 : s0 + 1; return Math.atan2(N.pts[b * 3 + 2] - N.pts[a * 3 + 2], N.pts[b * 3] - N.pts[a * 3]); };
    const dirIn = h2 => { const e = h2 >> 1, s0 = N.pstart[e], n = N.pcount[e], a = (h2 & 1) ? s0 + 1 : s0 + n - 2, b = (h2 & 1) ? s0 : s0 + n - 1; return Math.atan2(N.pts[b * 3 + 2] - N.pts[a * 3 + 2], N.pts[b * 3] - N.pts[a * 3]); };
    for (let guard = 0; guard < 200 && acc < dist; guard++) {
      const node = N.endNode(h), into = dirIn(h), outs = (N.outD.get(node) || []).filter(o => (o >> 1) !== (h >> 1) && !/service|track|living_street/.test(N.clsName(o >> 1)));
      if (!outs.length) break;
      const scored = outs.map(o => ({ o, turn: Math.abs(wrap(dirOut(o) - into)), rank: this.G.traffic.rank?.[o >> 1] ?? 0 })).filter(c => c.turn < 1.9);
      if (!scored.length) break;
      scored.sort((a, b) => (a.turn - a.rank * 0.08) - (b.turn - b.rank * 0.08));
      const pick = scored.length > 1 && R() < 0.25 ? scored[1] : scored[0];
      h = pick.o; acc += N.len[h >> 1]; nodes.push(N.endNode(h)); hs.push(h);
    }
    return acc > 500 ? hs : null;
  }
  route(car) {
    const G = this.G, N = G.net, why = this.why = [];
    for (const d of [1800, 1800, 1300, 2500, 900]) {
      const hs = this.walk(car, d); if (!hs) { why.push('walk ' + d); continue; }
      const r = fromRoute(N, hs, [[car.x, car.z]], { loop: false, name: 'Street race', id: 'street-' + (++this.seq), maxLen: 1e6 });
      const v = r.venue; if (!v) { why.push('race ' + d + ' ' + r.error); continue; }
      // (the line cut to the race: from just behind you to `d` on, a long road being one long edge)
      let i0 = 0, bd = 1e18; v.line.forEach((p, i) => { const q2 = (p[0] - car.x) ** 2 + (p[2] - car.z) ** 2; if (q2 < bd) { bd = q2; i0 = i; } });
      const a = Math.max(0, i0 - 10); let i1 = i0, run = 0;
      while (i1 + 1 < v.line.length && run < d) { run += Math.hypot(v.line[i1 + 1][0] - v.line[i1][0], v.line[i1 + 1][2] - v.line[i1][2]); i1++; }
      if (run < 500) { why.push('short ' + d + ' ' + Math.round(run)); continue; }
      v.line = v.line.slice(a, i1 + 1); v.start = i0 - a; v.length = Math.round(run);
      const L = v.line;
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
    // (v1.2.9: not while you can see it)
    if (A.t > 60 || (me && Math.hypot(v.x - me.x, v.z - me.z) > 150)) { G.traffic.retire(v); this.after = null; }
  }
}
