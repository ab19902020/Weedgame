// Calibrated lamp layouts (src/lampMeasure.js, src/carLights.js, v0.69):
// G-Class, Jeep Renegade, and Lamborghini wedge have exact calibrated sockets for headlights,
// DRLs, brake lights, tail lights, and front/rear indicators that sit flush on the actual mesh.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CALIBRATED_LAMPS, calibratedLamps } from '../../../src/lampMeasure.js';
import { lampsOf } from '../../../src/carLights.js';
import { MODELS } from '../../../src/vehicles.js';

const meshes = new Map();
for (const name of ['carpack', 'realcars', 'sportcars', 'supercars']) {
  const J = JSON.parse(fs.readFileSync(new URL(`../../../www/vehicles/${name}.json`, import.meta.url)));
  const raw = fs.readFileSync(new URL(`../../../www/vehicles/${name}.bin`, import.meta.url));
  const buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const pos = new Float32Array(buf, J.layout.position.offset, J.vertices * 3);
  for (const c of J.cars) {
    const P = pos.subarray(c.vStart * 3, (c.vStart + c.vCount) * 3);
    let xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity, zmin = Infinity, zmax = -Infinity;
    for (let i = 0; i < P.length; i += 3) {
      if (P[i] < xmin) xmin = P[i]; if (P[i] > xmax) xmax = P[i];
      if (P[i + 1] < ymin) ymin = P[i + 1]; if (P[i + 1] > ymax) ymax = P[i + 1];
      if (P[i + 2] < zmin) zmin = P[i + 2]; if (P[i + 2] > zmax) zmax = P[i + 2];
    }
    meshes.set(c.name, { c, xmin, xmax, ymin, ymax, zmin, zmax, P });
  }
}

test('G-Class, Jeep Renegade, and Lambo wedge have exact calibrated lamp layouts with full socket sets', () => {
  for (const model of ['gclass', 'renegade', 'lambo']) {
    const L = calibratedLamps(model);
    assert.ok(L, `${model} should have calibrated lamps`);
    assert.equal(L, CALIBRATED_LAMPS[model]);
    assert.equal(L.calibrated, true);
    for (const k of ['fx', 'fy', 'fz', 'rx', 'ry', 'rz']) {
      assert.equal(typeof L[k], 'number', `${model}.${k} must be a number`);
      assert.ok(Number.isFinite(L[k]), `${model}.${k} must be finite`);
    }
    for (const sock of ['drl', 'brake', 'indF', 'indR']) {
      assert.ok(L[sock] && typeof L[sock] === 'object', `${model}.${sock} must be {x, y, z}`);
      for (const axis of ['x', 'y', 'z']) assert.ok(Number.isFinite(L[sock][axis]), `${model}.${sock}.${axis} must be finite`);
    }
    // (v1.3.3) the glows now come from the lamp table's lenses, read off these painted cars' own views: still marked
    // calibrated (their DRLs show by day), and within a few cm of the hand calibration's front socket
    const resolved = lampsOf(model, { ...MODELS[model], lamps: undefined });
    assert.equal(resolved.tab, true); assert.equal(resolved.calibrated, true);
    assert.ok(Math.abs(resolved.fz - L.fz) < 0.12 && Math.abs(resolved.fx - L.fx) < 0.12, `${model} head lamps near the calibration`);
  }
});

test('calibrated lamp sockets sit inside actual vehicle mesh bounds and flush on lens surfaces', () => {
  for (const model of ['gclass', 'renegade', 'lambo']) {
    const L = calibratedLamps(model);
    const M = meshes.get(model);
    assert.ok(M, `baked mesh for ${model} exists`);
    const halfW = (M.zmax - M.zmin) / 2;

    // Front headlights, DRLs, and front indicators sit near the front face, within height and half-width
    assert.ok(L.fx > M.xmax * 0.65 && L.fx <= M.xmax + 0.03, `${model} fx=${L.fx} within front face ${M.xmax.toFixed(2)}`);
    assert.ok(L.fy > 0.35 && L.fy < M.ymax * 0.85, `${model} fy=${L.fy} within body height ${M.ymax.toFixed(2)}`);
    assert.ok(L.fz > 0.35 && L.fz <= halfW + 0.02, `${model} fz=${L.fz} within half-width ${halfW.toFixed(2)}`);

    assert.ok(L.drl.x > M.xmax * 0.65 && L.drl.x <= M.xmax + 0.03, `${model} drl.x=${L.drl.x}`);
    assert.ok(L.drl.y > 0.30 && L.drl.y < M.ymax * 0.85, `${model} drl.y=${L.drl.y}`);
    assert.ok(L.drl.z > 0.30 && L.drl.z <= halfW + 0.02, `${model} drl.z=${L.drl.z}`);

    assert.ok(L.indF.x > M.xmax * 0.55 && L.indF.x <= M.xmax + 0.03, `${model} indF.x=${L.indF.x}`);
    assert.ok(L.indF.z > 0.30 && L.indF.z <= halfW + 0.03, `${model} indF.z=${L.indF.z}`);

    // Rear tail, brake, and rear indicators sit within rear bounds
    assert.ok(L.rx < M.xmin * 0.70 && L.rx >= M.xmin - 0.03, `${model} rx=${L.rx} within rear face ${M.xmin.toFixed(2)}`);
    assert.ok(L.ry > 0.35 && L.ry < M.ymax * 0.85, `${model} ry=${L.ry}`);
    assert.ok(L.rz > 0.30 && L.rz <= halfW + 0.02, `${model} rz=${L.rz}`);
    assert.ok(L.brake.x < M.xmin * 0.70 && L.brake.x >= M.xmin - 0.03, `${model} brake.x=${L.brake.x}`);
    assert.ok(L.indR.x < M.xmin * 0.70 && L.indR.x >= M.xmin - 0.03, `${model} indR.x=${L.indR.x}`);

    // Every calibrated headlight & taillight sits flush on actual mesh vertices (no floating offsets)
    const nearestDist = (sx, sy, sz) => {
      let best = Infinity;
      for (let i = 0; i < M.P.length; i += 3) {
        const dx = M.P[i] - sx, dy = M.P[i + 1] - sy, dz = M.P[i + 2] - sz;
        const d = Math.hypot(dx, dy, dz);
        if (d < best) best = d;
      }
      return best;
    };
    const dFront = nearestDist(L.fx, L.fy, L.fz);
    const dRear = nearestDist(L.rx, L.ry, L.rz);
    assert.ok(dFront < 0.22, `${model} headlight flush with body mesh (nearest vertex ${dFront.toFixed(3)} m)`);
    assert.ok(dRear < 0.22, `${model} taillight flush with body mesh (nearest vertex ${dRear.toFixed(3)} m)`);
  }

  // Specific check: G-Class taillights sit on the rear body (-2.14), not floating out at the rear spare wheel (-2.41)
  const gL = calibratedLamps('gclass');
  assert.ok(gL.rx > -2.22 && gL.rx < -2.08, `gclass rear tail sits on body (${gL.rx}), not spare wheel`);
});
