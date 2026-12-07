// A whole field round a venue (node, no rendering): five rivals on their skill tiers plus a stand-in for you (the racing
// driver at a Clubman's pace), all through the real car physics on flat ground and touching each other, with the same
// catch-up, pack and form the game uses (racing.js tick). Counts the overtakes (confirmed when held 0.75 s, as the race
// screen's feed does), how far apart they finish, and the contacts. Prints JSON.
//   node tools/racing/field.mjs [venueId ...] [--seed N]
import { readFileSync } from 'node:fs';
import { CarDynamics } from '../../src/carPhysics.js';
import { MODELS } from '../../src/vehicles.js';
import { prepare, racingDriver, progress, AI_SKILLS } from '../../src/racing.js';
import * as feel from '../../src/raceFeel.js';
import { decode, inflate } from '../../src/data.js';
import { Network } from '../../src/network.js';
import { repairGaps } from '../../src/roadProfile.js';
let roadExtents = null; try { ({ roadExtents } = await import('../../src/raceDress.js')); } catch {}
const raw = readFileSync(new URL('../../www/world/network.bin', import.meta.url));
const nc = decode(await inflate(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))); repairGaps(nc);
const net = new Network(nc);

const args = process.argv.slice(2), seedI = args.indexOf('--seed');
let seed = seedI >= 0 ? +args[seedI + 1] : 7;
Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const ids = args.filter((a, i) => !a.startsWith('--') && (seedI < 0 || i !== seedI + 1));
const J = JSON.parse(readFileSync(new URL('../../www/world/races.json', import.meta.url), 'utf8'));
const venues = J.venues.map(prepare).filter(V => ids.length ? ids.includes(V.id) : V.loop);
const packBand = feel.packBand || (() => 1);
const out = {};
for (const V of venues) {
  const list = [];
  if (roadExtents) V.RX = roadExtents(net, V);
  const dyn = new CarDynamics({ world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 }, events: { emit: () => {} },
    tiles: { landcover: () => 1, ground: () => 0, tileAt: () => null, buildingsNear() {} }, traffic: { list } });
  // the grid as racing.js start() lays it: rivals in slots 0-4, you in 5
  const tiers = AI_SKILLS.map((t, i) => ({ t, k: -i + Math.random() * 2.2 })).sort((a, b) => a.k - b.k).map(x => x.t);
  const order = [0, 1, 2, 3, 5, 4], racers = [];
  for (let k = 0; k < 6; k++) {
    const g = V.grid[order[k]], me = k === 4, model = 'porsche911';
    const v = { id: 'c' + k, model, def: MODELS[model], x: g[0], y: 0, z: g[1], heading: g[2], sp: 0, v: 0, racer: !me, player: me };
    list.push(v); dyn.ph(v);
    const tier = me ? AI_SKILLS[2] : tiers[racers.filter(r => !r.player).length];
    racers.push({ v, player: me, name: me ? 'You' : tier.tier, i: g[3], lap: 0, done: null, grip: tier.grip, skill: tier.skill, brakeG: tier.brakeG,
      aggr: tier.aggr, slip: me ? 0 : tier.slip, formP: Math.random() * 6.28, formW: 2 * Math.PI / (40 + Math.random() * 30), pace: 1, lat: 0, latT: 0 });
  }
  const me = racers.find(r => r.player), dt = 1 / 60;
  let t = 0, passes = 0, aiPasses = 0, contacts = 0, offT = 0; const pending = new Map(); let ranked = racers.slice(), prevPos = null;
  while (t < 600 && racers.some(r => r.done == null)) {
    for (const r of racers) r._p = progress(V, r);
    for (const r of racers) {
      if (r.done != null) { dyn.drive(r.v, dt, { throttle: 0, brake: 0.6, steer: 0, handbrake: false, assists: 1 }); dyn.flush(r.v); continue; }
      if (!r.player) {
        const pos = ranked.indexOf(r), ahead = pos > 0 ? ranked[pos - 1] : null;
        if (feel.aiPower) { r.v.aiPow = feel.aiPower(r.skill, r._p - me._p); r.v.aiGrip = feel.aiGrip(r.skill, r._p - me._p); }
        r.pace = r.skill * Math.min(1.08, feel.rubberBand(r._p - me._p) * (ahead && !ahead.player ? packBand(ahead._p - r._p) : 1)) * (1 + 0.015 * Math.sin(t * r.formW + r.formP));
      } else r.pace = r.skill;
      const prev = r.i, ctl = racingDriver(V, r, r.v, dyn.ph(r.v), list, dt);
      dyn.drive(r.v, dt, ctl); if (dyn.flush(r.v) > 1.5) contacts++;
      if (r.off > (V.HW[r.i] || 4) + 5) offT += dt;
      // (the game's rescue, racing.js tick: a car well off the road or stuck for 3 s is put back on the line)
      r.offT = r.off > (V.HW[r.i] || 4) + 18 || r.unstuck > 3 ? (r.offT || 0) + dt : 0;
      if (r.offT > 3) { const n = V.n, j = (r.i - 4 + n) % n, a = (j + 1) % n, ph = dyn.ph(r.v); r.v.x = V.X[j]; r.v.z = V.Z[j]; r.v.heading = Math.atan2(V.Z[a] - V.Z[j], V.X[a] - V.X[j]); ph.vx = ph.vz = ph.w = 0; r.offT = 0; r.unstuck = 0; r.i = j; r.rescues = (r.rescues || 0) + 1; }
      if (r.i > V.n * 0.4 && r.i < V.n * 0.6) r.half = true;
      if (r.half && prev > V.n * 0.8 && r.i < V.n * 0.2) { r.lap++; r.half = false; if (r.lap >= V.laps) r.done = t; }
    }
    t += dt;
    ranked = racers.slice().sort((a, b) => (a.done != null || b.done != null) ? (a.done ?? 1e9) - (b.done ?? 1e9) : b._p - a._p);
    const pos = new Map(ranked.map((r, k) => [r, k]));
    if (prevPos && t > 3) for (const [a, ka] of pos) for (const [b, kb] of pos) if (a !== b && prevPos.get(a) > prevPos.get(b) && ka < kb && kb - ka <= 2 && a.done == null && b.done == null) pending.set(a.name + '>' + b.name, { a, b, t });
    for (const [k, e] of pending) { if (pos.get(e.a) > pos.get(e.b)) { pending.delete(k); continue; } if (t - e.t > 0.75) { pending.delete(k); passes++; if (!e.a.player && !e.b.player) aiPasses++; } }
    prevPos = pos;
  }
  const fin = racers.map(r => r.done ?? Infinity).sort((a, b) => a - b);
  out[V.id] = { km: +(V.total * V.laps / 1000).toFixed(1), winner: ranked[0].name, order: ranked.map(r => r.name).join(' > '), spreadS: +(fin[5] - fin[0]).toFixed(1),
    youGapS: +((me.done ?? t) - fin[0]).toFixed(1), dnf: racers.filter(r => r.done == null).map(r => `${r.name}@${r.i}/L${r.lap}`).join(' ') || undefined, passes, aiPasses, contacts, rescues: racers.reduce((a, r) => a + (r.rescues || 0), 0), offRoadS: +offT.toFixed(1), raceS: +t.toFixed(0) };
}
console.log(JSON.stringify(out, null, 1));
