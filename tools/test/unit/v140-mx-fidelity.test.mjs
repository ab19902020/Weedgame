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

test('a motocross race keeps the open world\'s graphics; (v1.4.3) so does a street race, a kart race as it was', () => {
  assert.match(src('src/motocross.js'), /dressDirt\(g, this\.G\.renderer\)/);
  assert.match(src('src/racing.js'), /full: !K \}/);
  // (v1.6.3) street races lightened a touch for the frame rate: the clutter at 92% at speed, the sky and its light
  // not re-baked mid-race (the shadows keep the open world's cadence)
  assert.match(src('src/perf.js'), /const fast = inRace \|\|/);
  assert.match(src('src/main.js'), /'racing' && !G\.racing\.race\.full/);
  assert.match(src('src/skybake.js'), /'racing' \? Math\.max\(every, 4\)/);
  assert.match(src('src/post.js'), /'racing'\) \{ t = 2; return; \}/);
  const app = src('src/app.js');
  assert.match(app, /else if \(fullRace\) G\.wildlife\.update\(dt\)/);
  assert.match(app, /if \(inRace && !fullRace\)/);
  assert.match(app, /G\.budget\.scale\[1\] : G\.budget\.pixelRatio\[1\]/);
});

test('walking indoors: the skatepark check is skipped with null, not false (false?.blocks() threw every frame inside)', () => {
  const p = src('src/player.js');
  assert.doesNotMatch(p, /const SP = !IN && G\.skatepark/);
  assert.match(p, /const SP = IN \? null : G\.skatepark/);
});

// ---- (v1.4.0) flips you can land, tricks pulled in for you, the commentary out of the way, quicker rivals
import { mxTakeoff, mxAir, mxLand, MX_G, TRICK_BIT } from '../../../src/mxTricks.js';
// a jump with T seconds of air: stick held (lean) until the flip's past half way, then let go (or held all the way)
function jump(T, lean, { assist = 0.75, holdAll = false, tricks = 0 } = {}) {
  const m = {}, vy0 = MX_G * T / 2, dt = 1 / 60;
  mxTakeoff(m, vy0, 13, 0.4, { throttle: 1, assist, jump: 1 }, null);
  let t = 0, vy = vy0;
  while (t < T) {
    const toLand = T - t, go = holdAll || Math.abs(m.rot || 0) < Math.PI * 0.75;
    mxAir(m, { lean: go ? lean : 0, throttle: 1, assist, tricks }, dt, 0, toLand);
    vy -= MX_G * dt; t += dt;
  }
  return mxLand(m, 0, vy, 13);
}
test('a backflip and a front flip go all the way round on a venue jump\'s air, and land', () => {
  for (const T of [1.15, 1.3, 1.5]) {
    const b = jump(T, -1), f = jump(T, 1);
    assert.equal(b.flips, 1, `backflip ${T}`); assert.notEqual(b.grade, 'crash', `backflip ${T} ${b.why} ${b.e}`); assert.ok(b.labels.includes('Backflip'));
    assert.equal(f.flips, 1, `front flip ${T}`); assert.notEqual(f.grade, 'crash', `front flip ${T} ${f.why} ${f.e}`); assert.ok(f.labels.includes('Front Flip'));
    assert.ok(b.points >= 500 && f.points >= 650);
  }
});
test('with the assists on a trick held into the ground is pulled in in time; on Realistic it is still yours to', () => {
  const easy = jump(1.2, 0, { tricks: TRICK_BIT.superman, holdAll: true });
  assert.notEqual(easy.grade, 'crash'); assert.ok(easy.labels.includes('Superman'));
  const real = jump(1.2, 0, { tricks: TRICK_BIT.superman, holdAll: true, assist: 0 });
  assert.equal(real.grade, 'crash');
});
test('the commentary sits on the right under the reset button, not over the riding or the standings; the rivals are quicker on the dirt', () => {
  const css = src('www/hud.css');
  assert.match(css, /#mxHud \.mxLive \{ position: absolute; top: calc\(104px[^}]*right: max\(14px/);
  assert.match(css, /#mxHud \.mxPop \{ position: absolute; top: calc\(104px[^}]*right: max\(14px/);
  const r = src('src/racing.js');
  assert.match(r, /V\.mx\?\.82:\.88/); assert.match(r, /V\.mx \? \.54/); assert.match(r, /MX \? tier\.brakeG \* 0\.7/);   // ((v1.7.5) of a harder-braking tier: about the same braking on the dirt as before)
});
