import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Garage } from '../../../src/garage.js';
import { MODELS } from '../../../src/vehicles.js';

test('v0.78 www/world/races.json has at least 20 distinct road-routed races with checkpoints and 8-car grids', () => {
  const data = JSON.parse(fs.readFileSync('www/world/races.json', 'utf8'));
  assert.ok(Array.isArray(data.venues) && data.venues.length >= 20, `Expected >=20 races, got ${data.venues?.length}`);
  const ids = new Set();
  for (const v of data.venues) {
    assert.ok(!ids.has(v.id), `Duplicate race id: ${v.id}`);
    ids.add(v.id);
    assert.ok(v.line && v.line.length >= 100, `Race ${v.id} line too short`);
    assert.ok(v.checkpoints && v.checkpoints.length >= 5, `Race ${v.id} needs >=5 checkpoints`);
    assert.ok(v.grid && v.grid.length === 8, `Race ${v.id} needs an 8-car grid`);
    assert.ok(v.prize >= 1000, `Race ${v.id} prize should be >= £1,000`);
  }
});

test('v0.78 Race victory UI features Congratulations trophy banner, falling confetti, and gap times', () => {
  const racingSrc = fs.readFileSync('src/racing.js', 'utf8');
  assert.ok(racingSrc.includes('CONGRATULATIONS'), 'Race results must display Congratulations banner');
  assert.ok(racingSrc.includes('rsConfetti'), 'Race results must render victory confetti');
  assert.ok(racingSrc.includes('rsTrophy'), 'Race results must render trophy badge');
  assert.ok(racingSrc.includes('rsGap'), 'Race leaderboard must show time gaps');
  const css = fs.readFileSync('www/hud.css', 'utf8');
  assert.ok(css.includes('@keyframes rsFall') && css.includes('#race .rcResults.won'), 'hud.css must style victory glow & confetti');
});

test('v0.78 Neon underglow uses smooth Gaussian rounded-capsule light spill (zero square box edges)', () => {
  const customSrc = fs.readFileSync('src/carCustom.js', 'utf8');
  assert.ok(!customSrc.includes('const boxD ='), 'Square Chebyshev boxD must be removed from neonMaterial');
  assert.ok(customSrc.includes('exp(dist.mul(dist)') && customSrc.includes('edgeFade'), 'neonMaterial must use smooth Gaussian falloff and edgeFade');
  const vehSrc = fs.readFileSync('src/vehicles.js', 'utf8');
  // (v0.89: the quad is 1.22 L x 1.4 W on the ground plane, the glow feathered to nothing before its edges)
  assert.ok(vehSrc.includes('def.L * 1.22, 1, def.W * 1.4'), 'Neon quad must be larger than the car so its glow never clips into a square');
  assert.ok(customSrc.includes('smoothstep(0.49, 0.33'), 'neon glow must fade out before the quad edge');
});

test('v0.78 Android APK & renderer WebGPU fixes: hardware WebView layer, adapter fallback, and stale WebGL reset', () => {
  const javaSrc = fs.readFileSync('tools/android/src/uk/greencounty/game/Main.java', 'utf8');
  assert.ok(javaSrc.includes('LAYER_TYPE_HARDWARE'), 'Main.java must enforce hardware WebView layer');
  assert.ok(javaSrc.includes('application/wasm'), 'Main.java must serve .wasm MIME type');
  const mainSrc = fs.readFileSync('src/main.js', 'utf8');
  assert.ok(mainSrc.includes('navigator.gpu.requestAdapter()'), 'main.js must retry default WebGPU adapter without high-performance flag');
  const appSrc = fs.readFileSync('src/app.js', 'utf8');
  assert.ok(appSrc.includes('greenCounty.webgpuReset'), 'app.js must reset stale WebGL lockouts once on v0.78');
});

test('v0.78 Garage camera is zoomed out for full-car view with zoom controls and Motorsport upgrade cards', () => {
  const garageSrc = fs.readFileSync('src/garage.js', 'utf8');
  assert.ok(garageSrc.includes('_nudgeZoom('), 'Garage must support zoom -/+ controls');
  assert.ok(garageSrc.includes('⚡ Performance'), 'Garage must use upgraded icon tabs');
  const car = { id: 'c1', model: 'saloon', paint: 0x2255cc, x: 0, y: 40, z: 0, heading: 0, sp: 0, def: MODELS.saloon };
  const G = { net: null, scene: { add() {} }, brothers: { me: { x: 0, y: 40, z: 0, cash: 50000 }, vehicleOf: () => car } };
  const gr = new Garage(G);
  gr.at = gr.sites[0];
  gr.enter();
  assert.ok(gr.orbitDist >= 5.8, `Expected zoomed-out garage camera (>=5.8 m), got ${gr.orbitDist}`);
});
