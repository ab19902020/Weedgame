// v1.4.0: motocross races drawn as the open world is: the dirt's surface found from its texture (mxDirt.js), and
// the race keeping the open world's distances, shadows, sky, wildlife and a resolution floor
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heightToNormal, dirtHeight } from '../../../src/mxDirt.js';

const src = f => readFileSync(new URL('../../../' + f, import.meta.url), 'utf8');

test('flat dirt faces straight up; a slope leans its normals away from the rise, and the map wraps', () => {
  const n = 8, flat = heightToNormal(new Float32Array(n * n).fill(0.5), n);
  for (let i = 0; i < n * n; i++) { assert.ok(Math.abs(flat[i * 4] - 127.5) <= 1); assert.ok(Math.abs(flat[i * 4 + 1] - 127.5) <= 1); assert.ok(flat[i * 4 + 2] >= 254); }
  // (a ridge along x = 4: on its left the ground rises to the right, so the normal leans left)
  const H = new Float32Array(n * n); for (let y = 0; y < n; y++) H[y * n + 4] = 1;
  const N = heightToNormal(H, n, 2);
  assert.ok(N[(2 * n + 3) * 4] < 120 && N[(2 * n + 5) * 4] > 135);
  // (the edge: x = 0's left neighbour is x = 7, so a ridge at x = 7 tilts x = 0 as x = 5 is tilted by x = 4)
  const W = new Float32Array(n * n); for (let y = 0; y < n; y++) W[y * n + 7] = 1;
  const M = heightToNormal(W, n, 2);
  assert.equal(M[(2 * n + 0) * 4], N[(2 * n + 5) * 4]);
});

test('the height comes from the dirt\'s colour: dark low, pale high, over 0..1', () => {
  const n = 8, px = new Uint8ClampedArray(n * n * 4), B = 2 * n + 2, far = 6 * n + 6;
  for (let i = 0; i < n * n; i++) { const v = i === B ? 220 : 60; px.set([v, v, v, 255], i * 4); }
  const H = dirtHeight(px, n);
  let lo = 1, hi = 0; for (let i = 0; i < n * n; i++) { lo = Math.min(lo, H[i]); hi = Math.max(hi, H[i]); }
  assert.ok(lo >= 0 && hi <= 1 && hi > lo);
  assert.equal(H[B], hi);
  assert.equal(H[far], lo);
});

test('a motocross race keeps the open world\'s graphics; other races are as they were', () => {
  assert.match(src('src/motocross.js'), /dressDirt\(g, this\.G\.renderer\)/);
  assert.match(src('src/perf.js'), /inRace && !G\.racing\.race\.V\?\.mx/);
  assert.match(src('src/main.js'), /'racing' && !G\.racing\.race\.V\?\.mx/);
  assert.match(src('src/skybake.js'), /!G\.racing\.race\.V\?\.mx/);
  assert.match(src('src/post.js'), /!G\.racing\.race\.V\?\.mx/);
  const app = src('src/app.js');
  assert.match(app, /else if \(mxRace\) G\.wildlife\.update\(dt\)/);
  assert.match(app, /if \(inRace && !mxRace\)/);
  assert.match(app, /G\.budget\.scale\[1\] : G\.budget\.pixelRatio\[1\]/);
});

test('walking indoors: the skatepark check is skipped with null, not false (false?.blocks() threw every frame inside)', () => {
  const p = src('src/player.js');
  assert.doesNotMatch(p, /const SP = !IN && G\.skatepark/);
  assert.match(p, /const SP = IN \? null : G\.skatepark/);
});
