// (v1.7.19) autoSites.js: the ordinary houses, shops, offices and warehouses made enterable from the tile's own
// building data (tileWorker.js colMeta)
import test from 'node:test';
import assert from 'node:assert/strict';
import { siteFor, kindOf, inscribedIn } from '../../../src/autoSites.js';

// a footprint (x, z pairs) and its colMeta row: cls, floorH, door x, z, outward nx, nz, seed, front edge, wallH
const one = (pts, m) => ({ P: new Float32Array(pts), meta: new Float32Array(m) });

test('a two-storey house: a site with its door on the street front, the rooms inside the footprint', () => {
  // 6 m along the street (x), 9 m deep (z 0..9), the street at z < 0: door painted at (2, 0), facing -z
  const { P, meta } = one([0, 0, 6, 0, 6, 9, 0, 9], [1, 2.8, 2, 0, 0, -1, 1234, 0, 5.8]);
  const s = siteFor('3_-4', 0, P, 0, 4, 5.8, 40, meta, 0);
  assert.ok(s, 'made');
  assert.equal(s.auto, true); assert.equal(s.lv, 2);
  assert.ok(['detached', 'cottage'].includes(s.kind), s.kind);
  assert.ok(s.W > 4.5 && s.W <= 6 && s.D > 7 && s.D <= 9, s.W + 'x' + s.D);
  assert.ok(s.door.z < 0, 'the door outside, on the street side ' + s.door.z);
  // the interior's corners all inside the footprint
  for (const [u, v] of [[0, 0], [s.W, 0], [s.W, s.D], [0, s.D]]) {
    const x = s.o[0] + s.ax[0] * u + s.ay[0] * v, z = s.o[1] + s.ax[1] * u + s.ay[1] * v;
    assert.ok(x > -0.01 && x < 6.01 && z > -0.01 && z < 9.01, `corner ${x},${z}`);
  }
  // the same house is the same every time (its id and seed from the tile and the building)
  const s2 = siteFor('3_-4', 0, P, 0, 4, 5.8, 40, meta, 0);
  assert.equal(s.id, s2.id); assert.equal(s.seed, s2.seed); assert.ok(s.id >= 1e6);
});

test('terraces and semis by their neighbours; bungalows, shops, offices, warehouses by class and size', () => {
  assert.equal(kindOf(1, false, 60, 2, 2), 'terrace');
  assert.equal(kindOf(1, false, 60, 2, 1), 'semi');
  assert.equal(kindOf(1, false, 70, 1, 0), 'bungalow');
  assert.equal(kindOf(7, false, 120, 1, 0), 'shop');
  assert.equal(kindOf(6, false, 900, 3, 0), 'office');
  assert.equal(kindOf(8, false, 2000, 1, 0), 'warehouse');
  assert.equal(kindOf(1, false, 12, 1, 0), null, 'a shed');
  assert.equal(kindOf(3, false, 400, 2, 0), null, 'not a kind we open');
});

test('an L-shaped house: the biggest rectangle that fits, its front on the street', () => {
  const pts = [0, 0, 10, 0, 10, 5, 4, 5, 4, 11, 0, 11];
  const r = inscribedIn(new Float32Array(pts), 0, 6, 5, 0, [1, 0], [0, 1]);
  assert.ok(r && (r.u1 - r.u0) * (r.v1 - r.v0) >= 49, JSON.stringify(r));
});

test('a narrow two-storey house (3.8 m) is still opened, laid out as a terrace', () => {
  const { P, meta } = one([0, 0, 4.4, 0, 4.4, 9, 0, 9], [1, 2.8, 1.5, 0, 0, -1, 99, 0, 5.8]);
  const s = siteFor('0_0', 0, P, 0, 4, 5.8, 40, meta, 1);
  assert.ok(s, 'made'); assert.equal(s.kind, 'terrace'); assert.ok(s.W >= 3.4 && s.W < 4.6, String(s.W));
});
