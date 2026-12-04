// The lamp glows sit on each imported car's own lamps (src/lampMeasure.js, carLights.js lampsOf): measured from the
// lamp triangles of the baked car sets, within the body, at both ends, and lampsOf uses them once a car has loaded.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { measureLamps } from '../../../src/lampMeasure.js';
import { lampsOf } from '../../../src/carLights.js';
import { MODELS } from '../../../src/vehicles.js';

const sets = ['carpack', 'realcars', 'sportcars', 'supercars'].map(name => {
  const J = JSON.parse(fs.readFileSync(new URL(`../../../www/vehicles/${name}.json`, import.meta.url))), raw = fs.readFileSync(new URL(`../../../www/vehicles/${name}.bin`, import.meta.url));
  const buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), L = J.layout;
  return { J, pos: new Float32Array(buf, L.position.offset, J.vertices * 3), pt: new Uint8Array(buf, L.part.offset, J.vertices) };
});

test('every imported car with lamps has them measured at both ends, on the body', () => {
  let n = 0;
  for (const { J, pos, pt } of sets) for (const c of J.cars) {
    const P = pos.subarray(c.vStart * 3, (c.vStart + c.vCount) * 3), r = measureLamps(P, pt.subarray(c.vStart, c.vStart + c.vCount), c.L, c.W);
    if (!r) continue; n++;
    let xmax = -9, xmin = 9; for (let i = 0; i < P.length; i += 3) { xmax = Math.max(xmax, P[i]); xmin = Math.min(xmin, P[i]); }
    assert.ok(r.fx > c.L * 0.25 && r.fx <= xmax + 1e-3, `${c.name}: head lamps at ${r.fx.toFixed(2)} of the front at ${xmax.toFixed(2)}`);
    assert.ok(r.rx < -c.L * 0.25 && r.rx >= xmin - 1e-3, `${c.name}: tail lamps at ${r.rx.toFixed(2)}`);
    for (const [k, v] of [['fy', r.fy], ['ry', r.ry]]) assert.ok(v > 0.25 && v < c.H, `${c.name}: ${k} ${v.toFixed(2)} within the body's height ${c.H}`);
    for (const [k, v] of [['fz', r.fz], ['rz', r.rz]]) assert.ok(v > 0.2 && v < c.W / 2, `${c.name}: ${k} ${v.toFixed(2)} within its half width`);
  }
  assert.ok(n >= 18, `${n} cars measured`);
});

test('the glows use the measured lamps once a car has them', () => {
  // (a car the lamp table hasn't got: the table's lenses come first since v1.3.3)
  const def = { ...MODELS.sedan, lamps: { fx: 2.01, fy: 0.66, fz: 0.66, rx: -2.1, ry: 0.69, rz: 0.59 } };
  assert.deepEqual(lampsOf('not-in-the-table', def), def.lamps);
});
