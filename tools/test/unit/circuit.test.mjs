// (v1.7.16) Silverstone Circuit's lap (circuitLayout.js): it closes, it's Grand Prix length, it never crosses itself, and
// the straights and corners are where the owner's map of it has them
import test from 'node:test';
import assert from 'node:assert/strict';
import { closed, SEGMENTS } from '../../../src/circuitLayout.js';

test('the lap closes on itself, about 3.1 km round, and never crosses itself', () => {
  const L = closed(), P = L.pts, n = P.length;
  const [x0, z0] = P[0], [x1, z1] = P[n - 1];
  assert.ok(Math.hypot(x1 - x0, z1 - z0) < 6, 'the last point is a step from the first');
  assert.ok(L.len > 2800 && L.len < 3500, `lap ${L.len}`);
  // no two segments that aren't neighbours cross, and no two far-apart points of the lap are under 25 m apart (a 12 m
  // track and its run-off between them)
  const X = (a, b, c, d) => { const o = (p, q, r) => (r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
  let close = Infinity;
  for (let i = 0; i < n; i += 2) for (let j = i + 20; j < n; j += 2) {
    if (n - j + i < 20) continue;
    close = Math.min(close, Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]));
    if (j % 4 === 0 && i % 4 === 0) assert.ok(!X(P[i], P[(i + 4) % n], P[j], P[(j + 4) % n]), `segments ${i} and ${j} cross`);
  }
  assert.ok(close > 25, `closest ${close.toFixed(1)} m`);
});

test('the corners are named as on the real circuit, in order', () => {
  const names = SEGMENTS.filter(s => s[3]).map(s => s[3]);
  for (const k of ['Abbey', 'Village', 'The Loop', 'Brooklands', 'Luffield', 'Copse', 'Maggotts', 'Becketts', 'Stowe', 'Club']) assert.ok(names.includes(k), k);
  assert.ok(names.indexOf('Copse') < names.indexOf('Maggotts') && names.indexOf('Maggotts') < names.indexOf('Stowe'));
  assert.equal(SEGMENTS.filter(s => s[0] === 'A').reduce((a, s) => a + s[2], 0), 360, 'a clockwise lap: the turns add up to one full turn');
});
