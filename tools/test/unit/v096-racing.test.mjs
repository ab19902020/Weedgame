// v0.96 racing: rivals racing each other (the pack, overtaking on the open side, the full road on a two-way street),
// generated circuits scored on their layout, and A to B races with no set route (coast to coast).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadNet } from './world.mjs';
import { packBand, layoutScore } from '../../../src/raceFeel.js';
import { mainNetwork } from '../../../src/raceTrack.js';
globalThis.document ??= { createElement: () => ({ getContext: () => null, style: {}, querySelector: () => null, append() {}, addEventListener() {} }), body: { append() {} } };
const { prepare, racingDriver, Racing, AI_SKILLS } = await import('../../../src/racing.js');

test('v0.96 the pack: a rival dropped by the car ahead closes up, never more than 3.5%', () => {
  assert.equal(packBand(0), 1); assert.equal(packBand(30), 1);
  let prev = 1; for (let g = 30; g < 3000; g += 25) { const p = packBand(g); assert.ok(p >= prev && p <= 1.035); prev = p; }
  assert.ok(packBand(400) > 1.02);
  for (const t of AI_SKILLS) assert.ok(t.aggr > 0 && t.aggr <= 1 && t.slip > 0 && t.slip < 0.05, t.tier);
});

test('v0.96 a generated circuit that runs back down its own roads scores worse than a clean loop', () => {
  const ring = [], spur = [];
  for (let i = 0; i < 800; i++) { const a = i / 800 * Math.PI * 2; ring.push([Math.cos(a) * 500, 0, Math.sin(a) * 500, 3]); }
  // out and back down the same road, then round
  for (let i = 0; i < 300; i++) spur.push([i * 4, 0, 0, 3]);
  for (let i = 300; i > 0; i--) spur.push([i * 4, 0, 1.5, 3]);
  for (let i = 0; i < 200; i++) { const a = i / 200 * Math.PI; spur.push([-Math.sin(a) * 300, 0, 300 - Math.cos(a) * 300, 3]); }
  assert.ok(layoutScore(ring, 3140) < 1, `clean ring ${layoutScore(ring, 3140)}`);
  assert.ok(layoutScore(spur, 3300) > layoutScore(ring, 3140) + 3, `out and back ${layoutScore(spur, 3300)}`);
});

test('v0.96 overtaking: a slower car ahead on the left is passed on the right, into the far half of a two-way road', () => {
  const line = []; for (let i = 0; i < 80; i++) line.push([i * 4, 0, 0, 2]);
  const V = prepare({ id: 't', name: 'T', kind: 'sprint', laps: 1, prize: 0, start: 4, line, checkpoints: [79], grid: [[0, 0, 0, 0]] });
  V.RX = new Float32Array(V.n).fill(6);   // (a two-way street: 2 m to the left of the line, 6 m to the right)
  const r = { i: 10, lat: 0, latT: 0, skill: 1.05, grip: 1.05, brakeG: 0.6, pace: 1, aggr: 0.8 };
  const v = { model: 'porsche911', x: 40, z: 0, heading: 0 }, ph = { vx: 30, vz: 0, surf: 1 };
  // heading +x, l (to the right) = +z: the car ahead 12 m on at z = -0.8 is on our left
  const ahead = { x: 52, z: -0.8, heading: 0, racer: true, ph: { vx: 20, vz: 0 } };
  racingDriver(V, r, v, ph, [v, ahead], 1 / 60);
  assert.ok(r.passT > 0 && r.latT < -2.5, `goes for the right-hand side, the far half (latT ${r.latT})`);
  // and alongside another rival, it edges away (lat to the left is +): rival on the right at z = +1.6
  const r2 = { i: 10, lat: 0, latT: 0, skill: 1.05, grip: 1.05, brakeG: 0.6, pace: 1, aggr: 0.8 };
  racingDriver(V, r2, v, ph, [v, { x: 40.3, z: 1.6, heading: 0, racer: true, ph: { vx: 30, vz: 0 } }], 1 / 60);
  assert.ok(r2.lat > 0, `away from the car alongside (lat ${r2.lat})`);
});

const net = await loadNet();
test('v0.96 A to B: coast to coast builds on the main road network, with other ways there for the rivals', () => {
  const main = mainNetwork(net), n = main.reduce((a, b) => a + b, 0);
  assert.ok(n > net.nNodes * 0.4, `main network ${n} of ${net.nNodes}`);
  const R = Object.create(Racing.prototype); R.G = { net };
  const V = R.buildP2P({ id: 'c2c', name: 'Coast to Coast', to: 'Palm Point Beach', wp: [[-15705, -1075], [10495, -8680]] });
  assert.ok(V, 'built');
  assert.equal(V.type, 'p2p'); assert.deepEqual(V.checkpoints, [V.n - 1]);
  assert.ok(V.crow > 20000 && V.total > V.crow && V.total < V.crow * 1.6, `${V.total} m by road, ${V.crow} m as the crow flies`);
  assert.ok(V.prize >= 5000 && V.dest && Number.isFinite(V.dest.x));
  for (const A of V.alts) assert.ok(A.total < V.total * 1.4 + 1);
  // the rivals' lines end at the same finish
  for (const A of V.alts) assert.ok(Math.hypot(A.X[A.n - 1] - V.dest.x, A.Z[A.n - 1] - V.dest.z) < 30);
});
