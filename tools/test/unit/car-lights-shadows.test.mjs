// v0.69.2 car lamps and shadows (src/carLights.js, src/vehicles.js, src/heroCars.js):
//   - the lamp glows ride on the sprung body as drawn (pitch, roll, the dip under braking), not on the ground pose
//   - the procedural cars' lamps sit on their bodies' ends (the wheel offset is not added to them)
//   - the Range Rover's shadow stand-in is car-shaped and inside the body, and the body doesn't take its shadow
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { lampsOf, lampWorld } from '../../../src/carLights.js';
import { MODELS } from '../../../src/vehicles.js';
import { heroShadowGeometry } from '../../../src/heroCars.js';

test('a lamp glow lands on the lamp of a pitched, rolled, dipped body (the matrix vehicles.js draws it with)', () => {
  const v = { x: 120, y: 3.2, z: -40, heading: 0.7 };
  const e = new THREE.Euler(0.04, -v.heading, -0.06, 'YXZ'), q = new THREE.Quaternion().setFromEuler(e);
  const M = new THREE.Matrix4().compose(new THREE.Vector3(v.x, v.y - 0.03, v.z), q, new THREE.Vector3(1, 1, 1));
  const L = { rx: -2.16, ry: 0.84, rz: 0.58 };
  for (const side of [-1, 1]) {
    const p = lampWorld(M.elements, v, Math.cos(v.heading), Math.sin(v.heading), v.y, L.rx, L.ry, side * L.rz);
    // the same corner of the body as the mesh puts it: the car's left (+lz) is the body's local -z
    const want = new THREE.Vector3(L.rx, L.ry, -side * L.rz).applyMatrix4(M);
    assert.ok(Math.hypot(p[0] - want.x, p[1] - want.y, p[2] - want.z) < 1e-6);
  }
  // nose down 0.06 rad under braking: the tail lamps are 13 cm higher than on the ground pose
  const flat = lampWorld(null, v, Math.cos(v.heading), Math.sin(v.heading), v.y, L.rx, L.ry, L.rz);
  const body = lampWorld(M.elements, v, Math.cos(v.heading), Math.sin(v.heading), v.y, L.rx, L.ry, L.rz);
  assert.ok(body[1] - flat[1] > 0.1, `tail lamp rose ${(body[1] - flat[1]).toFixed(3)} m`);
});

test('without a body matrix the glow keeps the ground pose, on the same side as before', () => {
  const v = { x: 0, y: 0, z: 0, heading: 0 }, p = lampWorld(null, v, 1, 0, 0, 2, 0.7, 0.6);
  assert.deepEqual(p.map(n => +n.toFixed(6)), [2, 0.7, -0.6]);
  // and with an unrotated body matrix, the same point
  const M = new THREE.Matrix4().makeRotationY(-0), b = lampWorld(M.elements, v, 1, 0, 0, 2, 0.7, 0.6);
  assert.deepEqual(b.map(n => +n.toFixed(6)), [2, 0.7, -0.6]);
});

test('procedural cars: head and tail glows on the body ends, not shifted by the wheels\' offset', () => {
  for (const [name, def] of Object.entries(MODELS)) {
    if (def.pack || def.glb || def.wheels === 2 || def.prof === 'decker' || def.prof === 'single' || !def.L) continue;
    const L = lampsOf(name, { ...def, lamps: undefined });
    if (L.calibrated) continue;
    assert.ok(L.fx <= def.L / 2 + 1e-6 && L.fx > def.L / 2 - 0.1, `${name}: head lamps at ${L.fx.toFixed(2)} of ${def.L / 2}`);
    assert.ok(L.rx >= -def.L / 2 - 1e-6 && L.rx < -def.L / 2 + 0.1, `${name}: tail lamps at ${L.rx.toFixed(2)} of ${-def.L / 2}`);
  }
});

test('Range Rover shadow stand-in: a lower body and a glasshouse, inside the car\'s box, and not shading the body', () => {
  const g = heroShadowGeometry(); g.computeBoundingBox();
  const b = g.boundingBox;
  assert.ok(b.min.x >= -0.5 && b.max.x <= 0.5 && b.min.z >= -0.5 && b.max.z <= 0.5, 'within the car\'s length and width');
  assert.ok(b.min.y >= 0.1 && b.max.y <= 0.95, `from the sills (${b.min.y}) to under the roof (${b.max.y})`);
  const src = fs.readFileSync(new URL('../../../src/heroCars.js', import.meta.url), 'utf8');
  assert.match(src, /mesh\.castShadow = false; mesh\.receiveShadow = false;/, 'the body does not receive its own stand-in\'s shadow');
});
