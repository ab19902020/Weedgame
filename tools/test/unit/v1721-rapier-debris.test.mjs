// (v1.7.21) physics.js: the solid debris as Rapier bodies: they stop at a building's walls, lie on the ground, and
// a car driving through them knocks them along
import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { Physics } from '../../../src/physics.js';

await RAPIER.init();

// a flat world at y = 0 with one building: a 10 m square, x 10..20, z 0..10, 6 m high
function world() {
  const car = { x: -10, y: 0, z: 30, heading: 0, def: { L: 4.4, W: 1.8, H: 1.45 } };
  const G = {
    tiles: {
      ground: () => 0,
      buildingsNear: (x, z, r, cb) => cb(new Float32Array([10, 0, 20, 0, 20, 10, 10, 10]), 0, 4, 6, 0, {}),
    },
    camera: { position: { x: 0, y: 2, z: 0 } },
    brothers: { me: { x: -60, y: 0, z: -60 }, vehicleOf: () => null },
    interiors: { at: () => null },
    traffic: { list: [] },
  };
  const ph = new Physics(G); ph.use(RAPIER);
  const N = 64, D = { P: new Float32Array(N * 3), Q: new Float32Array(N * 4), S: new Float32Array(N * 3), rest: new Uint8Array(N) };
  const add = (i, x, y, z, vx, vy, vz) => {
    const o = i * 3; D.P[o] = x; D.P[o + 1] = y; D.P[o + 2] = z; D.S[o] = 0.2; D.S[o + 1] = 0.065; D.S[o + 2] = 0.1;
    return ph.add(i, 'brick', x, y, z, vx, vy, vz, 0.3 * i, 0.7 * i, 0.1 * i, 3, -2, 5, 0.2, 0.065, 0.1, 0.18, 0.05);
  };
  return { G, ph, D, add, car };
}

test('bricks thrown hard at a wall bounce off it: none ends up inside the building, none under the ground', () => {
  const { ph, D, add } = world();
  for (let i = 0; i < 30; i++) assert.ok(add(i, 5 + (i % 3) * 0.3, 1.2 + (i % 5) * 0.3, 3 + (i % 6) * 0.8, 16, 2, 0), 'a body');
  for (let k = 0; k < 360; k++) ph.step(1 / 60, D);
  let inside = 0, under = 0, maxX = -1e9;
  for (let i = 0; i < 30; i++) {
    const x = D.P[i * 3], y = D.P[i * 3 + 1], z = D.P[i * 3 + 2];
    if (x > 10.05 && x < 20 && z > 0 && z < 10) inside++;
    if (y < -0.1) under++;
    maxX = Math.max(maxX, x);
  }
  assert.equal(inside, 0, 'through the wall: ' + inside + ' (furthest x ' + maxX.toFixed(2) + ')');
  assert.equal(under, 0, 'under the ground');
  // (and they've come to rest)
  let resting = 0; for (let i = 0; i < 30; i++) resting += D.rest[i];
  assert.ok(resting >= 20, 'at rest: ' + resting);
});

test('a car driving through a brick lying in the road knocks it along', () => {
  const { G, ph, D, add, car } = world();
  add(0, 0, 0.2, 30, 0, 0, 0);
  for (let k = 0; k < 90; k++) ph.step(1 / 60, D);
  const x0 = D.P[0];
  G.traffic.list.push(car);
  for (let k = 0; k < 150; k++) { car.x += 12 / 60; ph.step(1 / 60, D); }
  assert.ok(Math.abs(D.P[0] - x0) > 1, 'moved ' + (D.P[0] - x0).toFixed(2));
  assert.ok(ph.kin.size === 1, 'the car a moving box near the pieces');
});

test('only the solid kinds, and not past the cap', () => {
  const { ph, add } = world();
  assert.equal(ph.solid('glass'), false); assert.equal(ph.solid('leaf'), false); assert.equal(ph.solid('brick'), true);
  let made = 0; for (let i = 0; i < 64; i++) made += add(i, 0, 1, 0, 0, 0, 0) ? 1 : 0;
  assert.equal(made, 64);
  assert.ok(ph.pieces.size <= 170);
});
