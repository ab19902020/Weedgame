// v0.75 unit tests: car customisation garages in every town, paint/finish/two-tone/neon/wheel customisation,
// all-car model audit, and updated graphics presets (High 1080p/60, Medium 720p/120, Low 480p/120).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { loadNet, manifest } from './world.mjs';
import { BUDGETS, outputRatio } from '../../../src/perf.js';
import {
  CUSTOM_PAINTS, PAINT_FINISHES, PEARL_COLOURS, TWO_TONE_MODES,
  WHEEL_PAINTS, WINDOW_TINTS, NEON_COLOURS, CUSTOM_SLOTS,
  defaultCustom, sanitizeCustom, resetCustomSlots, registerCustomSlot,
  neonGeometry, neonMaterial,
} from '../../../src/carCustom.js';
import { GARAGE_SEEDS, resolveGarages, Garage } from '../../../src/garage.js';
import { MODELS } from '../../../src/vehicles.js';
import { vehicleMaterial, wheelMaterial } from '../../../src/carModel.js';

test('Graphics presets: High 1080p@60, Balanced 1080p@60+ (v1.0), Medium 720p@60+ (120 flat out in v0.75), Low 480p@120', () => {
  assert.equal(BUDGETS.high.outH, 1080);
  assert.equal(BUDGETS.high.targetFps, 60);
  assert.equal(BUDGETS.medium.outH, 720);
  assert.equal(BUDGETS.medium.targetFps, 60);
  assert.equal(BUDGETS.medium.boost, true);
  assert.equal(BUDGETS.balanced.outH, 1080);
  assert.equal(BUDGETS.balanced.targetFps, 60);
  assert.ok(BUDGETS.balanced.ssr === null && BUDGETS.balanced.ao.scale === 0 && !BUDGETS.balanced.grass, 'none of the heat-heavy passes');
  // everything that scales sits between Medium and High
  for (const k of ['r0', 'r1', 'people', 'vehicles', 'treeDist', 'lampDist', 'vehicleDist', 'bushes'])
    assert.ok(BUDGETS.balanced[k] >= BUDGETS.medium[k] && BUDGETS.balanced[k] <= BUDGETS.high[k], k);
  assert.equal(BUDGETS.low.outH, 480);
  assert.equal(BUDGETS.low.targetFps, 120);
  // On a 2400x1080 (dpr=2.5) phone screen, Low should scale down to true 480p (< 0.5), Medium to 720p, High to 1080p
  const rLow = outputRatio(BUDGETS.low, 2400, 1080, 2.5);
  const rMed = outputRatio(BUDGETS.medium, 2400, 1080, 2.5);
  const rHigh = outputRatio(BUDGETS.high, 2400, 1080, 2.5);
  assert.ok(rLow < 0.48 && rLow >= 0.4, `expected Low 480p ratio ~0.444, got ${rLow}`);
  assert.ok(Math.abs(rMed - 720 / 1080) < 0.01, `expected Medium 720p ratio ~0.667, got ${rMed}`);
  assert.ok(Math.abs(rHigh - 1.0) < 0.01, `expected High 1080p ratio 1.0, got ${rHigh}`);
});

test('v0.75 Car customisation catalogue, sanitizer & GPU 16-slot allocator', () => {
  assert.ok(CUSTOM_PAINTS.length >= 30, `expected >=30 custom paints, got ${CUSTOM_PAINTS.length}`);
  // (v0.88: 11 paint types; the original six keep their ids)
  assert.ok(PAINT_FINISHES.length >= 6, 'expected at least the 6 original paint finishes');
  assert.deepEqual(PAINT_FINISHES.slice(0, 6).map(f => f.id), [0, 1, 2, 3, 4, 5]);
  assert.ok(PEARL_COLOURS.length >= 10, 'expected >=10 pearlescent sheen colours');
  assert.ok(TWO_TONE_MODES.length >= 5, 'expected >=5 two-tone modes');
  assert.ok(WHEEL_PAINTS.length >= 8, 'expected >=8 wheel paint finishes');
  assert.ok(WINDOW_TINTS.length >= 4, 'expected >=4 window tints');
  assert.ok(NEON_COLOURS.length >= 10 && NEON_COLOURS.some(n => n.rainbow), 'expected >=10 neon options including Rainbow Pulse');

  const clean = sanitizeCustom({ paint: 0x3a145c, secondary: 0xffd24c, twoTone: 99, finish: 2, pearl: 0x2ef2ff, wheel: 3, tint: 2, neon: 10 });
  assert.equal(clean.twoTone, TWO_TONE_MODES.length - 1);
  assert.equal(clean.finish, 2);
  assert.equal(clean.neon, 10);

  resetCustomSlots();
  const s1 = registerCustomSlot({ custom: defaultCustom(0xc8141c) });
  const s2 = registerCustomSlot({ custom: clean });
  assert.equal(s1, 1);
  assert.equal(s2, 2);
  // Filling beyond CUSTOM_SLOTS - 1 safely returns 0 instead of overflowing
  for (let i = 0; i < CUSTOM_SLOTS + 4; i++) registerCustomSlot({ custom: clean });
  assert.equal(registerCustomSlot({ custom: clean }), 0);

  // Underglow neon geometry & shader construct cleanly
  const ng = neonGeometry(), nm = neonMaterial();
  assert.ok(ng.attributes.position.count >= 4 && nm.isMaterial);
});

test('v0.75 All 11 town Customisation Garages snap cleanly to real roads on the island and apply customisation + repair', async () => {
  const net = await loadNet();
  const land = new Set(manifest().tiles);
  const garages = resolveGarages(net);
  assert.equal(garages.length, GARAGE_SEEDS.length);
  assert.ok(garages.length >= 10, `expected >=10 town garages, got ${garages.length}`);
  for (const g of garages) {
    assert.ok(Number.isFinite(g.x) && Number.isFinite(g.z) && Number.isFinite(g.y), `${g.name} must have finite coordinates`);
    const k = `${Math.floor(g.roadX / 256)}_${Math.floor(g.roadZ / 256)}`;
    assert.ok(land.has(k), `${g.name} road snap (${k}) must lie on the mapped island`);
  }

  // Test entering a garage bay, applying customisation (paint, pearlescent, two-tone, neon, wheels, tint), and repairing bodywork
  const car = { id: 'cal-car', model: 'rangerover', paint: 0x1e4d38, x: garages[0].x, y: garages[0].y, z: garages[0].z, heading: 0, sp: 0, dmg: [0.6, 0.3, 0.2, 0.1], def: MODELS.rangerover };
  const me = { x: car.x, y: car.y, z: car.z, cash: 5000 };
  const G = { net, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), brothers: { me, vehicleOf: () => car } };
  const grg = new Garage(G);
  grg.at = garages[0];
  assert.equal(grg.enter(), true);
  grg.draft.paint = 0x3a145c;
  grg.draft.finish = 2;
  grg.draft.pearl = 0x2ef2ff;
  grg.draft.twoTone = 1;
  grg.draft.secondary = 0xf4f5f0;
  grg.draft.neon = 1;
  grg.draft.wheel = 3;
  grg.draft.tint = 2;
  grg.applyAndClose();
  assert.equal(grg.open, false);
  assert.equal(car.paint, 0x3a145c);
  assert.equal(car.custom.finish, 2);
  assert.equal(car.custom.twoTone, 1);
  assert.equal(car.custom.neon, 1);
  assert.deepEqual(car.dmg, [0, 0, 0, 0], 'applying in garage should repair bodywork damage');
});

test('v0.75 Every car model has valid physical geometry specs and custom-ready shaders build cleanly', () => {
  const vm = vehicleMaterial(Object.entries(MODELS));
  const wm = wheelMaterial();
  assert.ok(vm.isMaterial && wm.isMaterial);
  for (const [k, d] of Object.entries(MODELS)) {
    if (d.retired) continue;
    assert.ok(d.L > 1 && d.W > 0.4 && d.H > 0.8, `${k}: invalid dimensions`);
    assert.ok(d.wb > 0.5 && d.wb < d.L, `${k}: wheelbase (${d.wb}) must fit inside length (${d.L})`);
    assert.ok(d.wr > 0.1 && d.wr < 0.7, `${k}: wheel radius (${d.wr}) out of range`);
  }
});
