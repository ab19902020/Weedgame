// v0.76 unit tests: 5-stage car tuning & performance ratings, colour gradients & custom rim styles,
// enterable 3D garage showrooms, and racing HUD fixes (no checkpoint popup + top-right padMode Nitro).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { loadNet } from './world.mjs';
import { params, carRatings } from '../../../src/carPhysics.js';
import { TWO_TONE_MODES, RIM_STYLES, TUNE_UPGRADES, sanitizeCustom, sanitizeTune } from '../../../src/carCustom.js';
import { Garage } from '../../../src/garage.js';
import { MODELS } from '../../../src/vehicles.js';

test('v0.76 5-stage Engine/Exhaust/Brakes/Suspension tuning upgrades physics params and carRatings cleanly', () => {
  assert.ok(TUNE_UPGRADES.length >= 4, 'expected at least 4 tuning upgrade categories (engine, exhaust, brakes, suspension, tyres)');
  // (v0.88: the original five keep Stock + 5 stages; the newer upgrades have their own ladders, priced part by part)
  for (const u of TUNE_UPGRADES) {
    if (['engine', 'exhaust', 'brakes', 'suspension', 'tyres'].includes(u.key)) assert.equal(u.stages.length, 6, `${u.key} must have Stock + 5 upgrade stages`);
    assert.equal(u.costs.length, u.stages.length, `${u.key} must have a price for every stage`);
    assert.equal(u.desc.length, u.stages.length, `${u.key} must describe every stage`);
  }

  const stockP = params('hatch', null);
  const tuned = sanitizeTune({ engine: 5, exhaust: 5, brakes: 5, suspension: 5 });
  const stage5P = params('hatch', tuned);
  assert.ok(stage5P.kw > stockP.kw * 1.6, 'Stage 5 engine+exhaust should substantially raise power');
  assert.ok(stage5P.vmax > stockP.vmax * 1.25, 'Stage 5 engine+exhaust should substantially raise top speed');
  assert.ok(stage5P.mu > stockP.mu * 1.2, 'Stage 5 suspension should substantially raise grip');
  assert.ok(stage5P.cg < stockP.cg * 0.85, 'Stage 5 suspension should lower centre of gravity');
  assert.ok(stage5P.brakeMult >= 1.65, 'Stage 5 brakes should boost braking multiplier');

  const rStock = carRatings('hatch', null);
  const rStage5 = carRatings('hatch', tuned);
  assert.ok(rStage5.speed > rStock.speed && rStage5.accel > rStock.accel && rStage5.handling > rStock.handling && rStage5.braking > rStock.braking);
  assert.ok(rStage5.overall > rStock.overall + 15, `expected Stage 5 overall (${rStage5.overall}) to beat stock (${rStock.overall}) by >15`);
  assert.ok(['D', 'C', 'B', 'A', 'S', 'S+'].includes(rStage5.cls));
});

test('v0.76 Colour gradients and custom rim styles are supported and sanitized cleanly', () => {
  assert.ok(TWO_TONE_MODES.length >= 7, 'expected Single + 4 Two-Tone + 2 Colour Gradient modes');
  assert.ok(TWO_TONE_MODES.some(m => /Gradient/i.test(m.name)), 'must include colour gradient modes');
  assert.ok(RIM_STYLES.length >= 6, 'expected >=6 custom rim styles');
  const c = sanitizeCustom({ paint: 0x00a8e8, secondary: 0xff1a9c, twoTone: 5, rimStyle: 4, wheel: 3, finish: 2 });
  assert.equal(c.twoTone, 5);
  assert.equal(c.rimStyle, 4);
});

test('v0.76 Enterable 3D garage showroom builds full workshop interior and persists tuning upgrades', async () => {
  const net = await loadNet();
  const car = { id: 'test-car', model: 'saloon', paint: 0x1552c8, x: 0, y: 40, z: 0, heading: 0, sp: 0, dmg: [0.4, 0, 0, 0], def: MODELS.saloon };
  const me = { x: 0, y: 40, z: 0, cash: 25000 };
  const G = { net, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), brothers: { me, vehicleOf: () => car } };
  const grg = new Garage(G);

  // Showroom bay interior mesh has chequered floor, walls, 2-post lift, tool chests, workbench, tyres, LED bars
  // (v0.88: the workshop's parts are merged per material, so it's checked by what's in it, not by mesh count)
  const bay = grg._buildBayMesh(grg.sites[0]);
  const names = new Set(bay.children.map(c => c.name));
  for (const k of ['clad', 'floor', 'turn', 'toolRed', 'tyre', 'chrome', 'steel', 'led', 'graphic', 'shutter', 'sign'])
    assert.ok(names.has('garage:' + k), `workshop must include ${k}`);
  // (v1.2.6: the 2-post lift is gone, its posts hid the car from the side)
  assert.ok(!names.has('garage:lift'), 'no lift posts beside the car');
  let tris = 0; for (const c of bay.children) tris += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3;
  assert.ok(tris > 3000, `expected a detailed workshop (>3000 triangles), got ${tris}`);
  assert.ok(bay.children.length <= 30, `workshop must stay cheap to draw (<=30 meshes), got ${bay.children.length}`);

  grg.at = grg.sites[0];
  assert.equal(grg.enter(), true);
  grg.draft.twoTone = 5;
  grg.draft.rimStyle = 4;
  grg.draftTune.engine = 4;
  grg.draftTune.brakes = 5;
  grg.draftTune.suspension = 3;
  grg.draftTune.exhaust = 4;
  grg.applyAndClose();
  assert.equal(car.tune.engine, 4);
  assert.equal(car.tune.brakes, 5);
  assert.equal(car.tune.suspension, 3);
  assert.equal(car.tune.exhaust, 4);
  assert.equal(car.custom.twoTone, 5);
  assert.equal(car.custom.rimStyle, 4);
});

test('v0.76 Racing HUD: no per-checkpoint popup banner and padMode Nitro is positioned top-right', () => {
  const racingSrc = fs.readFileSync('src/racing.js', 'utf8');
  assert.ok(!racingSrc.includes('CHECKPOINT ${me.cp}'), 'racing.js must not pop a CHECKPOINT banner on every checkpoint');
  const hudCss = fs.readFileSync('www/hud.css', 'utf8');
  const padLine = hudCss.split('\n').find(l => l.startsWith('body.padMode #race .rcNitro {')) || '';
  assert.ok(padLine.includes('top:') && padLine.includes('right:') && padLine.includes('bottom: auto'), `expected padMode .rcNitro at top-right, got: ${padLine}`);
});
