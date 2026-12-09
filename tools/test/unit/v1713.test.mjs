// v1.7.13: rivals matched to your car; pedestrians kept clear of walls (tiles.bodyClear)
import test from 'node:test'; import assert from 'node:assert/strict';
import { matchRivals, raceable, perfGap } from '../../../src/racing.js';
import { MODELS } from '../../../src/vehicles.js';
import { params } from '../../../src/carPhysics.js';
import { Tiles } from '../../../src/tiles.js';

const pool = Object.keys(MODELS).filter(raceable);
const perf = (m, t) => { const P = params(m, t); return { v: P.vmax, pw: P.kw / (P.m / 1000), mu: P.mu }; };
let k = 7; const rand = () => ((k = k * 16807 % 2147483647) / 2147483647);

test('race rivals are cars like yours, at your pace', () => {
  for (const m of ['hatch', 'bmwm3', 'porsche911', 'hyperw16'].filter(m => MODELS[m])) {
    const me = perf(m), R = matchRivals(m, null, 5, pool, rand);
    assert.equal(R.length, 5);
    for (const r of R) {
      const p = perf(r.model, r.tune);
      if (m !== 'hyperw16') assert.ok(perfGap(p, me) < 0.6,   // (nothing else is in the W16's class: checked below)
        `${m}: ${r.model} gap ${perfGap(p, me).toFixed(2)}`);
      assert.ok(p.v < me.v * 1.2, `${m}: ${r.model} not far quicker on top speed`);
    }
  }
  // a hatchback isn't lined up against supercars; a hypercar isn't raced by hatchbacks
  if (MODELS.hatch) for (const r of matchRivals('hatch', null, 5, pool, rand)) assert.ok(perf(r.model).v < perf('hatch').v * 1.3, r.model);
  if (MODELS.hyperw16) for (const r of matchRivals('hyperw16', null, 5, pool, rand)) assert.ok(perf(r.model, r.tune).v > perf('hyperw16').v * 0.85, r.model);
});

test('your garage tune counts: a fully tuned hatch gets quicker rivals than a stock one', () => {
  if (!MODELS.hatch) return;
  const T = { engine: 5, exhaust: 5, tyres: 5, suspension: 5, brakes: 5, transmission: 4, turbo: 1 };
  const avg = R => R.reduce((s, r) => s + perf(r.model, r.tune).v, 0) / R.length;
  assert.ok(avg(matchRivals('hatch', T, 5, pool, rand)) > avg(matchRivals('hatch', null, 5, pool, rand)) * 1.15);
});

test('a body clear of walls: inside a footprint or within its radius of an edge is a touch', () => {
  // one 10 x 10 building at the origin, in a stand-in collision grid
  const P = new Float32Array([0, 0, 10, 0, 10, 10, 0, 10]);
  const t = { col: { P, col: [0, 4, 20, 0], meta: null } };
  const fake = { colGrid: new Map([[0, [1, 0]]]), tiles: new Map([[1, t]]), razed: null, extraFootprints: null };
  const clear = (x, z, r) => Tiles.prototype.bodyClear.call(fake, x, z, r);
  assert.equal(clear(5, 5, 0.3), false, 'inside');
  assert.equal(clear(10.2, 5, 0.3), false, 'centre outside, shoulder in the wall');
  assert.equal(clear(10.5, 5, 0.3), true, 'clear of the wall');
  assert.equal(clear(-0.2, -0.2, 0.3), false, 'at the corner');
  assert.equal(clear(20, 20, 0.3), true, 'nowhere near');
});
