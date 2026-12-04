import test from 'node:test';
import assert from 'node:assert/strict';
import { plateFace } from '../../../src/bodyKits.js';
import { mirrorHousings } from '../../../src/carInterior.js';

// a box's 12 triangles (non-indexed positions)
function box(P, x0, x1, y0, y1, z0, z1) {
  const c = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
  const f = (a, b, d, e) => P.push(...c[a], ...c[b], ...c[d], ...c[a], ...c[d], ...c[e]);
  f(4, 5, 6, 7); f(3, 2, 1, 0); f(0, 1, 5, 4); f(1, 2, 6, 5); f(2, 3, 7, 6); f(3, 0, 4, 7);
  return P;
}

test('v0.99: a number plate goes flat on the car\'s own front and back, at plate height', () => {
  const P = box([], -2.2, 2.2, 0.25, 1.4, -0.9, 0.9);
  const f = plateFace(new Float32Array(P), 1, 0.25, { H: 1.4 }), r = plateFace(new Float32Array(P), -1, 0.25, { H: 1.4 });
  assert.ok(Math.abs(f.x - 2.212) < 0.01 && f.y > 0.3 && f.y < 0.8 && Math.abs(f.tilt) < 0.05);
  assert.ok(Math.abs(r.x + 2.212) < 0.01 && r.y > 0.3 && r.y < 1.0);
});

test('v0.99: a spare wheel on the tailgate doesn\'t get the plate: it goes on the bumper under it', () => {
  const P = box([], -2.0, 2.0, 0.3, 1.5, -0.9, 0.9);
  box(P, -2.28, -2.0, 0.62, 1.3, -0.33, 0.33);   // the spare, standing 28 cm out of the middle of the back
  const r = plateFace(new Float32Array(P), -1, 0.3, { H: 1.5 });
  assert.ok(r.y < 0.6, `plate at ${r.y}`);
  assert.ok(Math.abs(r.x + 2.012) < 0.01);
});

test('v0.99: a wing mirror\'s glass sits in its housing\'s back, inside the rim', () => {
  // a body (door and window side at z 0.85) and a housing standing out 18 cm beside the windscreen's foot
  const P = box([], -2.2, 2.2, 0.3, 1.4, -0.85, 0.85);
  box(P, 0.45, 0.6, 0.92, 1.04, 0.85, 1.03); box(P, 0.45, 0.6, 0.92, 1.04, -1.03, -0.85);
  const M = mirrorHousings(new Float32Array(P), null, { ws0: 0.9, belt: 0.8 });
  assert.equal(M.length, 2);
  for (const m of M) {
    assert.ok(m.x < 0.45 && m.x > 0.43, `x ${m.x}`);
    assert.ok(m.y - m.hy >= 0.92 && m.y + m.hy <= 1.04, `y ${m.y}±${m.hy}`);
    assert.ok(Math.abs(m.z) - m.hz >= 0.85 && Math.abs(m.z) + m.hz <= 1.03, `z ${m.z}±${m.hz}`);
    assert.ok(m.fit);
  }
});

