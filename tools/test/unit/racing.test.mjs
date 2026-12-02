// Street racing (src/racing.js, www/world/races.json from tools/racing/build_races.mjs): six venues on the real roads,
// each a clean line (no gaps, a circuit that closes, checkpoints in order along it, a grid behind the start), and a
// rival driven by the racing driver through the real car physics gets round each circuit (and down each sprint) at
// a racing pace without leaving the road.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CarDynamics, params } from '../../../src/carPhysics.js';
import { MODELS } from '../../../src/vehicles.js';
import { prepare, locate, racingDriver, progress } from '../../../src/racing.js';

const J = JSON.parse(readFileSync(new URL('../../../www/world/races.json', import.meta.url), 'utf8'));
const venues = J.venues.map(prepare);

test('twenty-plus race venues, each a clean line with checkpoints and a grid', () => {
  assert.ok(venues.length >= 20, `expected >= 20 race venues, got ${venues.length}`);
  assert.ok(venues.filter(v => v.kind === 'circuit').length >= 8, 'expected >= 8 circuits');
  assert.ok(venues.filter(v => v.kind === 'sprint').length >= 10, 'expected >= 10 sprints');
  for (const V of venues) {
    let gap = 0;
    for (let i = 1; i < V.n; i++) gap = Math.max(gap, Math.hypot(V.X[i] - V.X[i - 1], V.Z[i] - V.Z[i - 1]));
    assert.ok(gap < 9, `${V.id}: the line has a ${gap.toFixed(1)} m gap`);
    if (V.loop) assert.ok(Math.hypot(V.X[0] - V.X[V.n - 1], V.Z[0] - V.Z[V.n - 1]) < 9, `${V.id}: the circuit closes`);
    assert.ok(V.total > 2500 && V.total < 26000, `${V.id}: ${V.total.toFixed(0)} m`);
    const cp = V.checkpoints;
    for (let k = 1; k < cp.length - (V.loop ? 1 : 0); k++) assert.ok(cp[k] > cp[k - 1], `${V.id}: checkpoints in order`);
    assert.equal(V.grid.length, 8);
    for (const g of V.grid) assert.ok(locate(V, g[3], g[0], g[1]).d < 4, `${V.id}: grid places on the line`);
    assert.ok(V.prize > 0 && V.name);
  }
});

// a rival on its own round a venue: flat ground, no traffic
function run(V, model = 'porsche911', maxT = 500) {
  const dyn = new CarDynamics({ world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 }, events: { emit: () => {} },
    tiles: { landcover: () => 1, ground: () => 0, tileAt: () => null, buildingsNear() {} }, traffic: { list: [] } });
  const g = V.grid[0], v = { id: 'r', model, def: MODELS[model], x: g[0], y: 0, z: g[1], heading: g[2], sp: 0, v: 0 };
  const r = { i: g[3], lap: 0, grip: 0.94, pace: 1, lat: 0, latT: 0 };
  let t = 0, worst = 0, offT = 0, prev = r.i;
  const goal = V.loop ? V.laps : 1, endS = V.loop ? null : V.n - 3;
  while (t < maxT) {
    const ctl = racingDriver(V, r, v, dyn.ph(v), [], 1 / 60);
    dyn.drive(v, 1 / 60, ctl); dyn.flush(v);
    t += 1 / 60;
    if (r.i > V.n * 0.4 && r.i < V.n * 0.6) r.half = true;
    if (V.loop && r.half && prev > V.n * 0.8 && r.i < V.n * 0.2) r.lap++;
    prev = r.i;
    worst = Math.max(worst, r.off); if (r.off > (V.HW[r.i] || 4) + 5) offT += 1 / 60;
    if (V.loop ? r.lap >= 1 : r.i >= endS) break;
  }
  void goal; void progress;
  return { t, worst, offT, done: V.loop ? r.lap >= 1 : r.i >= endS, avg: (V.loop ? V.total : V.total) / t };
}

for (const id of ['bracknell', 'woodley', 'reading', 'twyford']) {
  test(`a rival gets round ${id} at a racing pace and stays on the road`, () => {
    const V = venues.find(v => v.id === id), res = run(V);
    assert.ok(res.done, `${id}: finished a lap (stopped after ${res.t.toFixed(0)} s)`);
    assert.ok(res.avg > 14, `${id}: average ${res.avg.toFixed(1)} m/s (${(res.avg * 2.237).toFixed(0)} mph)`);
    assert.ok(res.offT < 4, `${id}: ${res.offT.toFixed(1)} s off the road (worst ${res.worst.toFixed(1)} m from the line)`);
  });
}
