// Hillside building seating & plinth skirt logic (src/buildingSeat.js, v0.69):
// Perimeter + centroid ground elevation sampling ensures uphill doorways are never buried
// and downhill edges always extend a matching plinth skirt below minGroundY so nothing floats.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleBuildingGround, seatBuilding } from '../../../src/buildingSeat.js';

const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

test('flat ground seats building datum at ground level with solid subterranean plinth skirt', () => {
  const ring = rect(20, 20, 32, 30);
  const hAt = () => 45.0;
  const samples = sampleBuildingGround(ring, hAt);
  assert.ok(Array.isArray(samples) && samples.length >= 16, 'sampled perimeter and centroid');

  const seated = seatBuilding(45.0, 44.0, samples);
  assert.equal(seated.minGroundY, 45.0);
  assert.equal(seated.maxGroundY, 45.0);
  assert.equal(seated.medianGroundY, 45.0);
  assert.equal(seated.base, 45.0);
  assert.ok(seated.low <= seated.minGroundY - 1.2, `plinth skirt ${seated.low} extends >= 1.2 m below ground`);
});

test('buried datum mismatch lifts ground floor to at least median ground', () => {
  const ring = rect(50, 50, 62, 60);
  const hAt = () => 60.0;
  const samples = sampleBuildingGround(ring, hAt);
  // Tile bin originally reported base 1.8 m below actual terrain
  const seated = seatBuilding(58.2, 57.5, samples);
  assert.ok(seated.base >= 59.9, `lifted base ${seated.base} to ground 60.0`);
  assert.ok(seated.low <= 58.8, `plinth low ${seated.low} below ground`);
});

test('steep hillside building prevents uphill doorway burial (> 0.25 m) and downhill floating', () => {
  // 14 m wide building on a 25% grade (3.5 m height drop across footprint)
  const ring = rect(40, 40, 54, 52);
  const hAt = (x) => 30 + (x - 40) * 0.25;
  const samples = sampleBuildingGround(ring, hAt);

  // Original tile base was seated at the downhill edge (30.0)
  const seated = seatBuilding(30.0, 29.0, samples);
  assert.ok(seated.maxGroundY - seated.minGroundY > 3.4, 'captures full hillside slope range');
  // Uphill edge must never be buried by more than 0.25 m (well under the 0.50 m audit threshold)
  const uphillBurial = seated.maxGroundY - seated.base;
  assert.ok(uphillBurial <= 0.25 + 1e-6, `uphill burial ${uphillBurial.toFixed(3)} m <= 0.25 m`);
  // Downhill skirt must extend well below minGroundY so corners never float
  const skirtDepth = seated.minGroundY - seated.low;
  assert.ok(skirtDepth >= 1.5, `downhill skirt extends ${skirtDepth.toFixed(2)} m below minGroundY`);
  assert.ok(seated.plinthH >= 3.0, `plinth bridges full ${seated.plinthH.toFixed(2)} m slope`);
});

test('concave L-shaped footprint samples all walls and handles steep diagonal slope cleanly', () => {
  // L-shaped footprint (CCW in x-z)
  const ring = [[100, 100], [116, 100], [116, 106], [106, 106], [106, 118], [100, 118]];
  const hAt = (x, z) => 20 + (x - 100) * 0.18 + (z - 100) * 0.22;
  const samples = sampleBuildingGround(ring, hAt);
  const seated = seatBuilding(20.0, 19.0, samples);
  assert.ok(seated.maxGroundY - seated.base <= 0.25 + 1e-6, 'uphill edge clearance within 0.25 m');
  assert.ok(seated.low <= seated.minGroundY - 1.2, 'downhill skirt anchored below minGroundY');
  assert.ok(seated.base >= seated.medianGroundY, 'datum never below median ground');
});

test('winding order independence: CW and CCW rings produce identical seating', () => {
  const ccw = rect(80, 80, 92, 90);
  const cw = [...ccw].reverse();
  const hAt = (x, z) => 12 + (x - 80) * 0.3 - (z - 80) * 0.15;
  const s1 = sampleBuildingGround(ccw, hAt);
  const s2 = sampleBuildingGround(cw, hAt);
  const b1 = seatBuilding(12, 11, s1);
  const b2 = seatBuilding(12, 11, s2);
  assert.ok(Math.abs(b1.base - b2.base) < 1e-6, `base matches regardless of winding (${b1.base} vs ${b2.base})`);
  assert.ok(Math.abs(b1.low - b2.low) < 1e-6, `low matches regardless of winding (${b1.low} vs ${b2.low})`);
});
