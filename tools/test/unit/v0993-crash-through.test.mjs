// v0.99.3: driving into buildings. A medium hit lodges the car in the wall (reverse out); a hard one goes through it
// and on through the far wall if there's speed left; a gentle one just stops (src/carPhysics.js, src/buildingSmash.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { CarDynamics } from '../../../src/carPhysics.js';
import { BuildingSmash, breachMode, LODGE, THROUGH } from '../../../src/buildingSmash.js';
import { MODELS } from '../../../src/vehicles.js';

// a house 8 m deep from x = 20 to 28, 10 m wide, and its footprint kept (as the tiles keep theirs)
function world() {
  const ring = new Float32Array([20, -5, 28, -5, 28, 5, 20, 5]);
  const G = {
    world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 }, events: { emit() {}, on() {} }, time: 0,
    tiles: { landcover: () => 1, ground: () => 0, tileAt: () => null, buildingsNear(x, z, r, cb) { cb(ring, 0, 4, 8, 0); } },
    traffic: { list: [] },
  };
  G.buildingSmash = new BuildingSmash(G);
  return { G, dyn: new CarDynamics(G) };
}
const car = () => ({ id: 'me', model: 'hatch', def: MODELS.hatch, x: 14, y: 0, z: 0, heading: 0, sp: 0, v: 0, player: true });
function crash(speed, secs = 2.5, ctl = { throttle: 0.6, steer: 0 }) {
  const { G, dyn } = world(), v = car(); dyn.ph(v); v.ph.vx = speed;
  for (let t = 0; t < secs; t += 1 / 60) { G.time = t; dyn.drive(v, 1 / 60, typeof ctl === 'function' ? ctl(t) : ctl); }
  return { G, dyn, v };
}

test('v0.99.3: what a wall does at a speed', () => {
  assert.equal(breachMode(9), null);
  assert.equal(breachMode(LODGE + 0.5), 'lodge');
  assert.equal(breachMode(THROUGH + 0.5), 'through');
});

test('v0.99.3: a gentle knock just stops at the wall', () => {
  const { v } = crash(6, 2);
  assert.ok(v.x + v.def.L / 2 < 20.3, `nose at ${(v.x + v.def.L / 2).toFixed(2)}`);
});

test('v0.99.3: at about 30 mph the car lodges in the wall, and backs out of it', () => {
  const { G, dyn, v } = crash(13.5, 2.5);
  const nose = v.x + v.def.L / 2;
  assert.ok(nose > 20.4 && nose < 22.2, `nose ${nose.toFixed(2)} m in past the wall at 20`);
  assert.ok(Math.hypot(v.ph.vx, v.ph.vz) < 1.5, 'stuck');
  // reverse out
  for (let t = 0; t < 3; t += 1 / 60) dyn.drive(v, 1 / 60, { throttle: -0.8, steer: 0 });
  assert.ok(v.x + v.def.L / 2 < 19.5, `backed out to ${(v.x + v.def.L / 2).toFixed(2)}`);
  assert.equal(G.buildingSmash.holes[0].mode, 'lodge');
});

test('v0.99.3: at about 55 mph it goes through the house and out of the far side', () => {
  const { G, v } = crash(25, 2.5, { throttle: 1, steer: 0 });
  assert.ok(v.x - v.def.L / 2 > 28, `through to ${v.x.toFixed(1)}`);
  assert.ok(G.buildingSmash.holes.length >= 2 && G.buildingSmash.holes.every(h => h.mode === 'through'), JSON.stringify(G.buildingSmash.holes.map(h => h.mode)));
  assert.ok(v.dmg && v.dmg[0] > 0.2, 'the nose is smashed in');
});

test('v0.99.3: going through slows the car; at 40 mph it gets in but not out of the far side', () => {
  const { G, v } = crash(18.5, 3, { throttle: 0, steer: 0 });
  assert.ok(v.x + v.def.L / 2 > 21 && v.x - v.def.L / 2 < 28, `in the house at ${v.x.toFixed(1)}`);
  assert.equal(G.buildingSmash.holes[0].mode, 'through');
});

test('v0.99.3: a car on fire: the engine stutters and dies within a couple of seconds, and stays dead', async () => {
  const { VehicleFires } = await import('../../../src/vehicleFire.js');
  const vf = new VehicleFires({}), v = { fire: { t: 0, out: false, exploded: false } };
  assert.ok(vf.engineK(v) > 0.8, 'running when it catches');
  let low = 1; for (let t = 0; t < 1.5; t += 0.02) { v.fire.t = t; low = Math.min(low, vf.engineK(v)); }
  assert.ok(low < 0.2, 'coughing');
  v.fire.t = 2.5; assert.equal(vf.engineK(v), 0); assert.ok(v.engineDead);
  v.fire.out = true; assert.equal(vf.engineK(v), 0, 'and doesn’t come back when the fire’s out');
});
