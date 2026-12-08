// (v1.6.1) The air round the cars in a race (src/raceAir.js): the tow's lines of air go round your car, not through
// it (the first cut ran straight back through the car behind and hid in its paint), each line's two pieces join up
// (the same point, the same streaks running on), and the nitro's flame is three tongues out of the pipe, fading to
// nothing at their tips.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { RaceAir } from '../../../src/raceAir.js';

const KIT = { xMin: -2.3, xMax: 2.3, roofY: 1.4, half: 0.95, rear: { y: 0.3, half: 0.9 } };
const car = (x, z, h = 0) => ({ def: { L: 4.6, W: 1.9, H: 1.4, kitFit: KIT }, x, z, y: 0, heading: h, sp: 31 });
// ribbon i as plain numbers (the instanced attributes: see raceAir.js)
function ribbons(air) {
  const [A, B, C, D, E, F] = air.attrs.map(a => a.array), out = [];
  for (let i = 0; i < air.n; i++) {
    const o = i * 4;
    out.push({ s: [A[o], A[o + 1], A[o + 2]], len: A[o + 3], d: [B[o], B[o + 1], B[o + 2]], w0: B[o + 3], c: [C[o], C[o + 1], C[o + 2]], tw: C[o + 3],
      mode: D[o + 3], phase: E[o], speed: E[o + 1], a0: E[o + 2], a1: E[o + 3], w1: F[o] });
  }
  return out;
}
// a point down a ribbon, its curl as the shader draws it
function at(r, t) {
  const [dx, dy, dz] = r.d, [ox, oy, oz] = r.c, th = t * r.tw, k = 1 - 0.45 * t;
  const cx = dy * oz - dz * oy, cy = dz * ox - dx * oz, cz = dx * oy - dy * ox;
  return [0, 1, 2].map(j => r.s[j] + r.d[j] * t * r.len + ([ox, oy, oz][j] * Math.cos(th) + [cx, cy, cz][j] * Math.sin(th)) * k);
}
const frac = x => x - Math.floor(x);

test('the tow streams round your car, not through it, its pieces joined', () => {
  for (const [lat, h] of [[0, 0], [0.6, 0.05], [-0.5, -0.04]]) {
    const air = new RaceAir({ scene: new THREE.Scene(), time: 0 });
    const me = car(0, lat, h), ahead = car(11, 0);
    air.begin(); air.tow(ahead, me, 0.9);
    const R = ribbons(air);
    assert.equal(R.length, 16, 'eight lines of air, two pieces each (v1.6.4: fainter again, ending at your tail)');
    const c = Math.cos(h), s = Math.sin(h);
    for (let i = 0; i < R.length; i++) {
      const r = R[i];
      assert.equal(r.mode, 0, 'air: streaks');
      for (let q = 0; q <= 40; q++) {
        const [x, y, z] = at(r, q / 40), ax = (x - me.x) * c + (z - me.z) * s, lz = -(x - me.x) * s + (z - me.z) * c;
        const inside = ax > KIT.xMin + 0.1 && ax < KIT.xMax - 0.1 && Math.abs(lz) < KIT.half - 0.1 && y > 0.1 && y < KIT.roofY - 0.1;
        assert.ok(!inside, `line ${i >> 1} piece ${i & 1} goes through the car at ${[ax, lz, y].map(v => v.toFixed(2))}`);
      }
      if (i & 1) {
        const p = R[i - 1], end = at(p, 1);
        for (let j = 0; j < 3; j++) assert.ok(Math.abs(end[j] - r.s[j]) < 1e-4, 'the second piece starts where the first leaves off');
        assert.ok(Math.abs(frac(p.phase + p.len / 2.6) - frac(r.phase)) < 1e-4, 'and its streaks run on from the first\'s');
        assert.equal(Math.floor(p.phase), 4, 'the first: no fade at its end');
        assert.equal(Math.floor(r.phase), 2, 'the second: no fade in at its start');
        assert.ok(Math.abs(p.w1 - r.w0) < 1e-6, 'the same width either side of the join');
        assert.ok(r.a1 === 0 && p.a1 === 1 && r.a0 === 1, 'brightest at the join, gone at the far end');
        // the second piece runs back past your car (its direction against the car's heading)
        assert.ok(r.d[0] * c + r.d[2] * s < -0.95);
      }
    }
  }
});

test('the tow is deeper the further in you are, and gone out of it', () => {
  const air = new RaceAir({ scene: new THREE.Scene(), time: 0 }), me = car(0, 0), ahead = car(11, 0);
  air.begin(); air.tow(ahead, me, 0.02); assert.equal(air.n, 0, 'no air drawn barely in the tow');
  // (the first line's green: its colour is its brightness)
  air.begin(); air.tow(ahead, me, 0.3); const lo = air.attrs[3].array[1];
  air.begin(); air.tow(ahead, me, 0.9); const hi = air.attrs[3].array[1];
  assert.ok(hi > lo * 2, `brighter deep in the tow (${lo.toFixed(3)} -> ${hi.toFixed(3)})`);
  // nose to tail, there's no air between them to draw
  air.begin(); air.tow(car(4.9, 0), me, 0.9); assert.equal(air.n, 0);
});

test('nitro flame: three tongues out of the pipe, blown back, fading to their tips', () => {
  const air = new RaceAir({ scene: new THREE.Scene(), time: 0 });
  air.begin(); air.flame(1, 0.4, 2, -1, 0, 2.2, 1);
  const R = ribbons(air);
  assert.equal(R.length, 3);
  for (const r of R) {
    assert.equal(r.mode, 2, 'lit as flame');
    assert.ok([1, 0.4, 2].every((v, j) => Math.abs(r.s[j] - v) < 1e-6), 'out of the pipe');
    assert.ok(r.d[0] < -0.95, 'blown back');
    assert.ok(r.len > 0.9 && r.len < 2.9);
    assert.equal(r.a1, 0, 'nothing at its tip');
    assert.ok(Math.floor(r.phase) === 2, 'bright from the pipe (no fade in)');
  }
  assert.ok(R[0].len > R[1].len * 0.9 && R[0].w0 > R[1].w0, 'the middle tongue the longest and widest');
});

test('the slingshot: pull out of a charged tow alongside the car and it pays out; drop back and it does not', async () => {
  const { slingOut, SLING_T } = await import('../../../src/raceFeel.js');
  assert.ok(SLING_T > 1 && SLING_T < 3);
  assert.equal(slingOut(6, 2.2, 1), 1, 'pulled out to one side, still close: the full charge');
  assert.equal(slingOut(1, -2.5, 0.7), 0.7, 'alongside: as strong as the charge');
  assert.equal(slingOut(6, 0.3, 1), 0, 'still in its wake: nothing yet');
  assert.equal(slingOut(20, 2.5, 1), 0, 'dropped back out of the tow: nothing');
  assert.equal(slingOut(6, 2.2, 0.3), 0, 'barely charged: nothing');
  assert.equal(slingOut(-6, 2.2, 1), 0, 'already past it: nothing');
});
