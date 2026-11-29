// Lap-time bench (node, no rendering): the racing driver (racing.js racingDriver) takes each venue's car round one
// lap (circuits) or the whole route (sprints) through the real car physics on flat ground, no traffic. Prints JSON.
//   node tools/racing/bench.mjs [model]
import { readFileSync } from 'node:fs';
import { CarDynamics } from '../../src/carPhysics.js';
import { MODELS } from '../../src/vehicles.js';
import { prepare, racingDriver } from '../../src/racing.js';

const J = JSON.parse(readFileSync(new URL('../../www/world/races.json', import.meta.url), 'utf8'));
const model = process.argv[2] || 'porsche911', out = {};
for (const V of J.venues.map(prepare)) {
  const dyn = new CarDynamics({ world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 }, events: { emit: () => {} },
    tiles: { landcover: () => 1, ground: () => 0, tileAt: () => null, buildingsNear() {} }, traffic: { list: [] } });
  const g = V.grid[0], v = { id: 'r', model, def: MODELS[model], x: g[0], y: 0, z: g[1], heading: g[2], sp: 0, v: 0 };
  const r = { i: g[3], lap: 0, grip: 0.94, pace: 1, lat: 0, latT: 0 };
  let t = 0, prev = r.i, offT = 0, worst = 0, steerJerk = 0, lastSteer = 0;
  const endS = V.n - 3;
  while (t < 900) {
    const ctl = racingDriver(V, r, v, dyn.ph(v), [], 1 / 60);
    steerJerk += Math.abs(ctl.steer - lastSteer); lastSteer = ctl.steer;
    dyn.drive(v, 1 / 60, ctl); dyn.flush(v); t += 1 / 60;
    if (r.i > V.n * 0.4 && r.i < V.n * 0.6) r.half = true;
    if (V.loop && r.half && prev > V.n * 0.8 && r.i < V.n * 0.2) r.lap++;
    prev = r.i; worst = Math.max(worst, r.off); if (r.off > (V.HW[r.i] || 4) + 5) offT += 1 / 60;
    if (V.loop ? r.lap >= 1 : r.i >= endS) break;
  }
  out[V.id] = { kind: V.kind, km: +(V.total / 1000).toFixed(2), time: +t.toFixed(1), offRoadS: +offT.toFixed(1), worstOffM: +worst.toFixed(1), steerJerkPerS: +(steerJerk / t).toFixed(2) };
}
console.log(JSON.stringify({ model, venues: out }, null, 1));
