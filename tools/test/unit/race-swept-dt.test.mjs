// Swept race checkpoint detection & dt clamping stability (src/raceFeel.js, src/carPhysics.js, v0.69):
// High-speed passes during frame hitches never miss checkpoints, off-road/backwards passes are
// rejected, and CarDynamics stays stable under large dt spikes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clampDt, crossedGate, checkSweptCheckpoint } from '../../../src/raceFeel.js';
import { prepare } from '../../../src/racing.js';
import { CarDynamics } from '../../../src/carPhysics.js';
import { MODELS } from '../../../src/vehicles.js';

const venues = JSON.parse(readFileSync(new URL('../../../www/world/races.json', import.meta.url), 'utf8')).venues.map(prepare);

test('clampDt rejects non-positive/NaN values and caps frame hitches at maxDt', () => {
  assert.equal(clampDt(0), 0);
  assert.equal(clampDt(-0.02), 0);
  assert.equal(clampDt(NaN), 0);
  assert.equal(clampDt(undefined), 0);
  assert.equal(clampDt(0.016), 0.016);
  assert.equal(clampDt(0.05), 0.05);
  assert.equal(clampDt(0.25), 0.05);
  assert.equal(clampDt(2.5), 0.05);
  assert.equal(clampDt(0.1, 0.033), 0.033);
});

test('swept segment checkpoint detection catches high-speed hitch steps up to 50 m/frame', () => {
  const V = venues[0];
  for (const i of V.checkpoints) {
    const n = V.n, a = V.loop ? (i - 1 + n) % n : Math.max(0, i - 1), b = V.loop ? (i + 1) % n : Math.min(n - 1, i + 1);
    let tx = V.X[b] - V.X[a], tz = V.Z[b] - V.Z[a];
    const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const nx = -tz, nz = tx, hw = V.HW[i] || 4;

    // 50 m single-frame jump (e.g. 100 m/s car across a 0.5 s stutter) straddling the gate
    for (const lat of [0, hw * 0.85, -hw * 0.85]) {
      const px = V.X[i] - tx * 25 + nx * lat, pz = V.Z[i] - tz * 25 + nz * lat;
      const x = V.X[i] + tx * 25 + nx * lat, z = V.Z[i] + tz * 25 + nz * lat;
      assert.ok(crossedGate(V, i, px, pz, x, z), `swept 50 m pass at cp ${i} lat ${lat}`);
    }

    // Starting right on the gate plane and moving forward counts
    const px0 = V.X[i], pz0 = V.Z[i];
    assert.ok(crossedGate(V, i, px0, pz0, px0 + tx * 15, pz0 + tz * 15), `plane-start pass at cp ${i}`);

    // Passing backwards through the gate outside proximity radius does NOT count
    const bx0 = V.X[i] + tx * 18, bz0 = V.Z[i] + tz * 18;
    const bx1 = V.X[i] - tx * 18, bz1 = V.Z[i] - tz * 18;
    assert.ok(!crossedGate(V, i, bx0, bz0, bx1, bz1), `backwards pass rejected at cp ${i}`);

    // Already past the gate and moving away does NOT count
    const ax0 = V.X[i] + tx * 15, az0 = V.Z[i] + tz * 15;
    assert.ok(!crossedGate(V, i, ax0, az0, ax0 + tx * 20, az0 + tz * 20), `already-past rejected at cp ${i}`);

    // Way off to the side does NOT count
    const ox0 = V.X[i] - tx * 20 + nx * (hw + 25), oz0 = V.Z[i] - tz * 20 + nz * (hw + 25);
    assert.ok(!crossedGate(V, i, ox0, oz0, ox0 + tx * 40, oz0 + tz * 40), `off-road pass rejected at cp ${i}`);
  }
});

test('checkSweptCheckpoint advances cleanly on swept hit or bounded on-route pass', () => {
  const V = venues[0], cpIdx = 1, i = V.checkpoints[cpIdx];
  const a = (i - 1 + V.n) % V.n, b = (i + 1) % V.n;
  let tx = V.X[b] - V.X[a], tz = V.Z[b] - V.Z[a];
  const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  const me = { cp: cpIdx, i: (i + 2) % V.n, off: 2 };
  assert.ok(checkSweptCheckpoint(V, me, V.X[i] - tx * 15, V.Z[i] - tz * 15, V.X[i] + tx * 15, V.Z[i] + tz * 15));
  // Far before checkpoint and not crossing -> false
  const farBefore = { cp: cpIdx, i: (i - 15 + V.n) % V.n, off: 1 };
  assert.ok(!checkSweptCheckpoint(V, farBefore, V.X[farBefore.i] - tx * 5, V.Z[farBefore.i] - tz * 5, V.X[farBefore.i], V.Z[farBefore.i]));
});

test('CarDynamics remains stable and bounded under extreme dt spikes and kerb steps', () => {
  let kerb = 0;
  const dyn = new CarDynamics({
    world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 },
    events: { emit: () => {} },
    tiles: { landcover: () => 1, ground: (x) => (x > 30 ? kerb : 0), tileAt: () => null, buildingsNear() {} },
    traffic: { list: [] },
  });
  const v = { id: 'p', model: 'porsche911', def: MODELS.porsche911, x: 0, y: 0, z: 0, heading: 0, sp: 30, v: 30, player: true };
  dyn.ph(v);
  // Inject severe dt spikes (0.5 s, 1.5 s) plus a 14 cm kerb step
  kerb = 0.14;
  for (const spike of [0.5, 1.5, 0.3, 0.016, 0.016]) {
    dyn.drive(v, spike, { throttle: 0.8, brake: 0, steer: 0.15, assists: 1 });
    assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z), 'position remains finite');
    assert.ok(Number.isFinite(v.pitch) && Math.abs(v.pitch) <= 0.35, `pitch bounded (${v.pitch})`);
    assert.ok(Number.isFinite(v.roll) && Math.abs(v.roll) <= 0.30, `roll bounded (${v.roll})`);
    assert.ok(Math.abs(v.y) < 1.0, `car did not bounce violently off kerb (y=${v.y})`);
  }
});
