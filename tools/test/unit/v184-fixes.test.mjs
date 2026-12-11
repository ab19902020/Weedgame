import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SonningCare, LAWN_RECT, MOWER_HOME, WASH_BAY, WASH_STAGES } from '../../../src/sonningCare.js';
import { HANDLING, CarDynamics } from '../../../src/carPhysics.js';
import { MODELS } from '../../../src/vehicles.js';

const read = p => fs.readFileSync(new URL('../../../' + p, import.meta.url), 'utf8');

test('v1.8.4: SonningCare lawn & mower sit clear of Sonning House north wing and fence, on E.lawn()', () => {
  const estateJson = JSON.parse(read('www/assets/sonning/estate.json'));
  const [ex0, ez0, ex1, ez1] = estateJson.rect;
  assert.ok(LAWN_RECT.x0 >= 10, `LAWN_RECT.x0 (${LAWN_RECT.x0}) must be east of house wing (x <= 7)`);
  assert.ok(LAWN_RECT.z0 > ez0, `LAWN_RECT.z0 (${LAWN_RECT.z0}) must stay inside north fence (${ez0})`);
  assert.ok(LAWN_RECT.x1 < ex1, `LAWN_RECT.x1 (${LAWN_RECT.x1}) must stay inside east fence (${ex1})`);
  assert.ok(MOWER_HOME.lx >= LAWN_RECT.x0 && MOWER_HOME.lx <= LAWN_RECT.x1, 'MOWER_HOME inside lawn X');
  assert.ok(MOWER_HOME.lz >= LAWN_RECT.z0 && MOWER_HOME.lz <= LAWN_RECT.z1, 'MOWER_HOME inside lawn Z');
  assert.ok(WASH_BAY.lx > 30 && WASH_BAY.lz > 10 && WASH_BAY.lz < 29, 'WASH_BAY on courtyard apron near garage');

  const careSrc = read('src/sonningCare.js');
  assert.match(careSrc, /E\.lawn\?\.\(lx, lz\)|E\.lawn\(lx, lz\)/, 'SonningCare grounds props on E.lawn()');
});

test('v1.8.4: SonningCare mower drives via Input.axis(), mows stripes, updates actor + camera, and exits cleanly', () => {
  const actor = { x: 0, y: 0, z: 0, heading: 0, speed: 5, visible: false };
  let camCalls = 0;
  const me = { x: 0, y: 0, z: 0, heading: 0, cash: 0 };
  const pressed = new Set();
  const G = {
    scene: { add() {}, remove() {} },
    input: {
      axis: () => ({ x: 0, y: -1 }), // forward on WASD / DualShock left stick
      held: new Set(),
      consume: k => { if (pressed.has(k)) { pressed.delete(k); return true; } return false; },
    },
    controller: { padFire: false },
    brothers: { me, active: 0, actor: [actor], followCam: () => { camCalls++; } },
    hud: { toast() {}, banner() {} },
    traffic: { list: [] },
  };
  const estate = { G, owned: true, L: {}, baseY: 36, Y0: 36, lawn: () => 36, group: { add() {} } };
  const care = new SonningCare(estate);
  care.build();
  care.startMower();
  assert.equal(care.mode, 'mower');

  const startLx = care.mower.lx;
  for (let i = 0; i < 30; i++) care.update(1 / 30);

  assert.ok(care.mower.lx > startLx + 1.5, `Mower should move forward (lx ${startLx} -> ${care.mower.lx})`);
  assert.ok(care.mower.coverage > 0, `Mower should mow lawn coverage (${care.mower.coverage})`);
  assert.ok(camCalls >= 20, `Chase camera should track mower (${camCalls} calls)`);
  assert.equal(actor.visible, true, 'Driver actor visible on mower');

  // Press Triangle/E ('use') to exit mower
  pressed.add('use');
  care.update(1 / 30);
  assert.equal(care.mode, null, 'Mower exits cleanly on use');
});

test('v1.8.4: SonningCare PowerWash sprays with controller R2 / fire input and advances foam + stages', () => {
  const me = { x: 0, y: 0, z: 0, heading: 0, cash: 0 };
  const car = { id: 'c1', owner: 'Cal', model: 'sports', x: 0, y: 36, z: 0, heading: 0, dirt: 0.9, def: { L: 4.5, W: 1.9, H: 1.3 } };
  const G = {
    scene: { add() {}, remove() {} },
    input: { axis: () => ({ x: 0, y: 0 }), held: new Set(), consume: () => false },
    controller: { padFire: true },
    brothers: { me, active: 0, actor: [{ x: 0, y: 0, z: 0 }] },
    hud: { toast() {}, banner() {} },
    traffic: { list: [car] },
  };
  const estate = { G, owned: true, L: {}, baseY: 36, Y0: 36, lawn: () => 36, group: { add() {} } };
  const care = new SonningCare(estate);
  care.build();
  care.startWash();
  assert.equal(care.mode, 'wash');
  assert.equal(care.wash.car, car);

  // Spray through stage 0 (Pre-Rinse) into stage 1 (Snow Foam)
  for (let i = 0; i < 120; i++) care.update(0.1);
  assert.ok(care.wash.stageIdx >= 1, `Should advance past Pre-Rinse (stageIdx=${care.wash.stageIdx})`);
  assert.ok(car.dirt < 0.9, `Car dirt should drop while washing (${car.dirt})`);
  assert.equal(WASH_STAGES.length, 4);

  // player.js must exit SonningCare on Triangle/E before toggling a nearby vehicle
  const playerSrc = read('src/player.js');
  assert.match(playerSrc, /if \(G\.estate\?\.care\?\.mode\) \{ G\.estate\.care\.exit\(\); \}/);
});

test('v1.8.4: Motocross dirtbikes have boosted power, top speed, launch, and low off-road drag', () => {
  assert.ok(HANDLING.dirtbike.kw >= 45, `dirtbike kw (${HANDLING.dirtbike.kw}) should be >= 45`);
  assert.ok(HANDLING.dirtbike.vmax >= 44, `dirtbike vmax (${HANDLING.dirtbike.vmax}) should be >= 44`);
  assert.ok(HANDLING.dirtbike.launch >= 7, `dirtbike launch (${HANDLING.dirtbike.launch}) should be >= 7`);
  assert.ok(MODELS.dirtbike.max >= 42, `MODELS.dirtbike.max (${MODELS.dirtbike.max}) should be >= 42`);

  // Verify off-road speed in CarDynamics on soft grass (landcover 11)
  const G = {
    tiles: { landcover: () => 11, ground: () => 0, tileAt: () => null, buildingsNear: () => {}, waterLevel: () => null },
    world: { s: { wet: 0, ice: 0, puddle: 0 }, cur: { rain: 0 }, day: 1 },
    events: { emit() {} },
    traffic: { list: [] },
  };
  const dyn = new CarDynamics(G);
  const v = { id: 'mx1', model: 'dirtbike', def: MODELS.dirtbike, x: 0, y: 0, z: 0, heading: 0, sp: 0, v: 0, player: true, fuel: 1 };
  for (let i = 0; i < 300; i++) { dyn.drive(v, 1 / 60, { throttle: 1, brake: 0, steer: 0 }); dyn.update(1 / 60); }
  assert.ok(v.sp > 23, `Dirtbike should rip fast off-road after 5s (got ${v.sp.toFixed(1)} m/s)`);
  for (let i = 0; i < 300; i++) { dyn.drive(v, 1 / 60, { throttle: 1, brake: 0, steer: 0 }); dyn.update(1 / 60); }
  assert.ok(v.sp > 35, `Dirtbike should reach high off-road top speed after 10s (got ${v.sp.toFixed(1)} m/s)`);

  const mxSrc = read('src/motocross.js');
  assert.match(mxSrc, /loam:\s*\[0\.94,\s*0\.018\]/, 'Motocross loam grip boosted and crr lowered');
  const racingSrc = read('src/racing.js');
  assert.match(racingSrc, /V\.mx \? 28 : 95/, 'Motocross racing line VMAX cap raised to 28 m/s');
});

test('v1.8.4: Quitting F1 Grand Prix race resets RaceHud so GP standings never bleed into Motocross or other races', () => {
  const racingSrc = read('src/racing.js');
  assert.match(racingSrc, /reset\(\)\s*\{/, 'RaceHud must define reset()');
  assert.match(racingSrc, /this\.hud\.reset\(\);/, 'Racing.start() must call this.hud.reset()');
  assert.match(racingSrc, /close\(\)\s*\{\s*this\.reset\(\);/, 'RaceHud.close() must call this.reset()');
  assert.match(racingSrc, /this\.hide\('\.gpTower', true\); this\.hide\('\.gpTime', true\); this\.hide\('\.gpAero', true\); this\.hide\('\.gpErs', true\); this\.hide\('\.gpFl', true\);/, 'Non-GP update branch must explicitly hide all .gp* elements');
});
