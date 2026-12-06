// The dirt bike's handling measured, lap by lap, on each motocross venue's real surface (www/world/moto/<id>.json, the
// same rows the game rides on: motocross.js), with the game's own physics (carPhysics.js, mxMotion.js, mxTricks.js) and
// a steady test rider on your bike (v.player: the lean, the flight, the landings as yours are), following the race line
// at the speeds the rivals ride it (racing.js prepare). No browser, no three.js scene: a stub world round the venue.
//   node tools/racing/mx_handling.mjs [venue ...] [--laps 2] [--assists 1] [--json]
// Prints for each venue: the lap time, the time in the air and how many hops (an "air" under a fifth of a second, off no
// jump: a bump that threw the bike up and took the steering and throttle off it), landings by grade, crashes, the
// worst and mean distance off the line, the slide (the rear tyre's angle to its path), the weave (the yaw rate's swings)
// and how much of the lap was off the track.
import { CarDynamics } from '../../src/carPhysics.js';
import { MODELS } from '../../src/vehicles.js';
import { Motocross } from '../../src/motocross.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : Number(args[i + 1]); };
const LAPS = opt('laps', 2), ASSISTS = opt('assists', 1), JSONOUT = args.includes('--json');
const ids = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && args[i - 1] !== '--json'));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };

export function venueWorld(id) {
  const G = {
    time: 0, world: { s: { wet: 0, snowCover: 0 }, cur: { rain: 0 }, day: 1 }, events: { emit() {} },
    tiles: { landcover: () => 7, ground: () => null, tileAt: () => null, terrain: () => null, buildingsNear() {}, addDecks() {}, waterLevel: null },
    traffic: { list: [] }, brothers: { me: null },
  };
  G.motocross = new Motocross(G);
  const m = G.motocross.list.find(q => q.id === id);
  const J = JSON.parse(fs.readFileSync(path.join(ROOT, 'www/world/moto', id + '.json'), 'utf8'));
  m.index(J);
  // the land round the track: the foot of the skirt on that side of the nearest row (the venue is cut into the ground
  // there), so a bike run off the track rides on at the level it left it at, as it does on the world's terrain
  const foot = new Map(), K = J.off.length;
  const land = (x, z) => {
    const key = Math.round(x) * 100003 + Math.round(z); let y = foot.get(key);
    if (y !== undefined) return y;
    let bd = 1e18, bi = 0;
    for (let i = 0; i < m.n; i++) { const d = (m.X[i] - x) ** 2 + (m.Z[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    const h = J.rows[bi][2], side = -Math.sin(h) * (x - m.X[bi]) + Math.cos(h) * (z - m.Z[bi]);
    y = m.Y[bi * K + (side < 0 ? 0 : K - 1)]; foot.set(key, y); return y;
  };
  G.tiles.terrain = land; G.tiles.ground = land;
  m.buildWalls();
  G.carDyn = new CarDynamics(G);
  return { G, m, J };
}

// a steady rider: pure pursuit on the centreline (a look-ahead growing with the speed), at the speeds its bends and
// jumps allow (braking for what's coming), the bike left to the physics in the air
export function rider(m, v) {
  const { X, Z, n } = m, J = m.data, L = J.L;
  const S = J.rows.map(r => r[3]);
  // the speed profile: the centreline's own bends (the turn over 4 m either side) at 7 m/s2 across, at most 20 m/s
  const vmax = new Float32Array(n), H = J.rows.map(r => r[2]);
  for (let i = 0; i < n; i++) {
    const a = H[((i - 4) % n + n) % n], b = H[(i + 4) % n], k = Math.abs(wrap(b - a)) / 8;
    vmax[i] = Math.min(20, Math.sqrt(7 / Math.max(k, 1e-4)));
  }
  // each venue jump taken at the speed it's built for (motoTracks.js `v`), from 30 m before its lip to the lip, as a
  // rider who knows the track does (the race line's VMAX is the bends' alone)
  for (const Jp of m.jumps || []) {
    const lip = Math.round(Jp.lip.s * n / L);
    for (let k = -30; k <= 0; k++) { const i = ((lip + k) % n + n) % n; vmax[i] = Math.min(vmax[i], Jp.v + 0.3); }
  }
  // braking ahead: the most it can be going here to slow to what's coming at 6 m/s2
  for (let pass = 0; pass < 2; pass++) for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n; vmax[i] = Math.min(vmax[i], Math.sqrt(vmax[j] ** 2 + 2 * 6 * 1)); }
  let idx = 0;
  return (dt) => {
    const sp = Math.hypot(v.ph?.vx || 0, v.ph?.vz || 0);
    // nearest row, searched forward from the last
    let best = 1e18, bi = idx;
    for (let k = -3; k < 12; k++) { const i = ((idx + k) % n + n) % n, d = (X[i] - v.x) ** 2 + (Z[i] - v.z) ** 2; if (d < best) { best = d; bi = i; } }
    idx = bi;
    const look = Math.round(3 + sp * 0.42), t = (bi + look) % n;
    const want = Math.atan2(Z[t] - v.z, X[t] - v.x), err = wrap(want - v.heading);
    const steer = clamp(err * 2.2 - (v.ph?.w || 0) * 0.18, -1, 1);
    const vt = vmax[(bi + 2) % n];
    let throttle = clamp((vt - sp) * 0.6 + 0.35, 0, 1), brake = sp > vt + 0.6 ? clamp((sp - vt) * 0.7, 0, 1) : 0;
    if (brake > 0) throttle = 0;
    return { ctl: { throttle, brake, steer, handbrake: false, assists: ASSISTS, lean: 0, body: 0, clutch: false, tricks: 0 }, i: bi, s: S[bi] };
  };
}

export function ride(id, { laps = LAPS, tweak } = {}) {
  const { G, m, J } = venueWorld(id);
  const st = (m.T.start | 0) % m.n, r0 = J.rows[st];
  const v = { id: 'mx', model: 'dirtbike', def: MODELS.dirtbike, x: r0[0], z: r0[1], y: m.heightAt(r0[0], r0[1]) ?? 0, heading: r0[2], sp: 0, v: 0, player: true };
  tweak?.(v, G);
  G.brothers.me = v;
  const drive = rider(m, v), dt = 1 / 60, out = { id, laps: [], hops: 0, airs: 0, airT: 0, crashes: 0, land: {}, offT: 0, maxOff: 0, sumOff: 0, slide: 0, weave: 0, bob: 0, frames: 0, minSp: 99 };
  let y1 = v.y, y2 = v.y;
  let lapS = 0, last = null, lastW = 0, wasAir = false, airStart = 0, crashed = false, t = 0, prevS = r0[3], lapT0 = 0;
  const TMAX = laps * (J.L / 8) + 60;
  while (t < TMAX && out.laps.length < laps) {
    const { ctl, i, s } = drive(dt);
    G.time = t;
    G.carDyn.drive(v, dt, ctl); G.carDyn.flush?.(v);
    t += dt; out.frames++;
    // the lap: the distance round, crossing the start row
    const ds = s - prevS; if (ds < -J.L / 2) { lapS += J.L; if (t - lapT0 > 5) { out.laps.push(+(t - lapT0).toFixed(2)); lapT0 = t; } } prevS = s;
    const mx = v._mx || {};
    if (mx.crash > 0 && !crashed) { out.crashes++; crashed = true; }
    if (!(mx.crash > 0)) crashed = false;
    if (mx.air && !wasAir) { airStart = t; out.airs++; }
    if (!mx.air && wasAir) { const a = t - airStart; out.airT += a; if (a < 0.2) out.hops++; }
    wasAir = !!mx.air;
    if (mx.ev?.type === 'land') out.land[mx.ev.grade] = (out.land[mx.ev.grade] || 0) + 1;
    const q = m.nearest(v.x, v.z);
    if (q) { const off = Math.abs(q.off); out.maxOff = Math.max(out.maxOff, off); out.sumOff += off; if (off > m.T.hw) out.offT += dt; }
    const ph = v.ph || {}, sp = Math.hypot(ph.vx || 0, ph.vz || 0);
    if (sp > 4 && !mx.air) {
      const vl = -Math.sin(v.heading) * ph.vx + Math.cos(v.heading) * ph.vz, u = Math.cos(v.heading) * ph.vx + Math.sin(v.heading) * ph.vz;
      out.slide += Math.abs(Math.atan2(vl, Math.abs(u))) * dt;
      out.weave += Math.abs((ph.w || 0) - lastW) * 60 * dt;   // (the yaw acceleration's size: a twitchy bike's is large)
    }
    lastW = ph.w || 0;
    // the bob: the body's vertical acceleration on the ground (m/s2; the chase view rides it)
    if (!mx.air && !wasAir && sp > 4 && out.frames > 2) out.bob += Math.abs(v.y - 2 * y1 + y2) / (dt * dt) * dt;
    y2 = y1; y1 = v.y;
    if (t > 3) out.minSp = Math.min(out.minSp, sp);
  }
  const T = out.frames * dt;
  return {
    id, laps: out.laps, lap: out.laps.length ? +(out.laps.reduce((a, b) => a + b, 0) / out.laps.length).toFixed(2) : null,
    airs: out.airs, hops: out.hops, airT: +out.airT.toFixed(1), land: out.land, crashes: out.crashes,
    off: +(out.offT / T * 100).toFixed(1), maxOff: +out.maxOff.toFixed(1), meanOff: +(out.sumOff / out.frames).toFixed(2),
    slide: +(out.slide / T * 57.3).toFixed(2), weave: +(out.weave / T).toFixed(2), bob: +(out.bob / T).toFixed(2),
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const list = ids.length ? ids : ['hollowwood', 'winnersh', 'smallmead'];
  const res = list.map(id => ride(id));
  if (JSONOUT) console.log(JSON.stringify(res));
  else for (const r of res) console.log(r.id.padEnd(11), 'lap', r.lap, r.laps.join('/'), '| air', r.airs, 'hops', r.hops, 'airT', r.airT, '| land', JSON.stringify(r.land), 'crash', r.crashes, '| off%', r.off, 'maxOff', r.maxOff, 'meanOff', r.meanOff, '| slide°', r.slide, 'weave', r.weave, 'bob', r.bob);
}
