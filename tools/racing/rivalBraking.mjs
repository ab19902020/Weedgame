// A rival driven alone round each race's line by racingDriver (src/racing.js) through the game's car physics on flat
// ground: how hard it brakes (the peak deceleration, the share of time above 0.6 g, how often the brake goes from off
// to more than half in a quarter of a second: a "stab"), and its lap time.
//   node tools/racing/rivalBraking.mjs [model]      (TIER='{"skill":1.12,"brakeG":0.98,...}' to drive as a tier)
import fs from 'node:fs';
import { prepare, racingDriver } from '../../src/racing.js';
import { CarDynamics } from '../../src/carPhysics.js';
import { MODELS } from '../../src/vehicles.js';
const model = process.argv[2] || 'porsche911';
const J = JSON.parse(fs.readFileSync(new URL('../../www/world/races.json', import.meta.url)));
const dyn = new CarDynamics({ world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 }, events: { emit: () => {} }, tiles: { landcover: () => 1, ground: () => 0, tileAt: () => null, buildingsNear() {} }, traffic: { list: [] } });
const out = [];
for (const raw of J.venues) {
  const V = prepare(raw); if (V.type === 'drag') continue;
  const i0 = V.start ?? 0, v = { id: 'r', model, def: MODELS[model], x: V.X[i0], y: 0, z: V.Z[i0], heading: Math.atan2(V.Z[i0 + 1] - V.Z[i0], V.X[i0 + 1] - V.X[i0]), sp: 0, v: 0 };
  const r = { i: i0, lap: 0, grip: 0.94, pace: 1, ...(process.env.TIER ? JSON.parse(process.env.TIER) : {}) }, ph = dyn.ph(v);
  let t = 0, peak = 0, hard = 0, stabs = 0, prevSp = 0, brkHist = [], dist = 0;
  const target = Math.min(V.total, 3000), dt = 1 / 60;
  while (dist < target && t < 400) {
    const c = racingDriver(V, r, v, ph, [], dt); dyn.drive(v, dt, c);
    const sp = Math.hypot(ph.vx, ph.vz), dec = (prevSp - sp) / dt; dist += sp * dt;
    if (t > 1 && dec > 0) { peak = Math.max(peak, dec); if (dec > 0.6 * 9.81) hard += dt; }
    brkHist.push(c.brake || 0); if (brkHist.length > 15) brkHist.shift();
    if (brkHist.length === 15 && brkHist[0] < 0.05 && brkHist[14] > 0.5) { stabs++; brkHist = []; }
    prevSp = sp; t += dt;
  }
  out.push({ id: V.id, km: (dist / 1000).toFixed(2), time: t.toFixed(1), peakG: (peak / 9.81).toFixed(2), hardS: hard.toFixed(1), stabs });
}
for (const o of out) console.log(Object.values(o).join('\t'));
const tot = out.reduce((a, o) => ({ hard: a.hard + +o.hardS, stabs: a.stabs + o.stabs, time: a.time + +o.time }), { hard: 0, stabs: 0, time: 0 });
console.log('TOTAL hard-braking s', tot.hard.toFixed(1), 'stabs', tot.stabs, 'time', tot.time.toFixed(1));
