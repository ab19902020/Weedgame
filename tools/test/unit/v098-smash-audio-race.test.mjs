import test from 'node:test';
import assert from 'node:assert/strict';
import { smashK, holeSize, SMASH_MIN, SMASH_BIG, BuildingSmash } from '../../../src/buildingSmash.js';
import { readFileSync } from 'node:fs';

test('v0.98: a building only gives way to a hard hit, and the hole grows with the speed', () => {
  assert.equal(smashK(SMASH_MIN - 1), 0);
  assert.equal(smashK(5), 0);                       // a bump in a car park
  assert.ok(smashK(12) > 0 && smashK(12) < 1);      // ~27 mph
  assert.equal(smashK(SMASH_BIG + 10), 1);
  const [w1, h1] = holeSize(0.1), [w2, h2] = holeSize(1);
  assert.ok(w2 > w1 && h2 > h1);
  assert.ok(holeSize(1, 1.2)[1] <= 1.2);            // a garden wall: no taller than the wall
});

test('v0.98: a smash makes a hole, a second hit in the same place widens it, and a soft hit does nothing', () => {
  const bursts = [], sounds = [];
  const G = { tiles: { ground: () => 10 }, breakables: { debris: { burst: (...a) => bursts.push(a) } },
    audio: { on: true, shot: (n) => sounds.push(n), packShot: () => {} }, brothers: { cam: {} }, events: { emit() {} } };
  const S = new BuildingSmash(G), car = { y: 10, player: true, ph: { vx: 20, vz: 0 } };
  assert.equal(S.hit(car, 5, 0, 6, -1, 0, 18, 10), false);
  assert.equal(S.holes.length, 0);
  assert.equal(S.hit(car, 5, 0, 20, -1, 0, 18, 10), true);
  assert.equal(S.holes.length, 1);
  assert.ok(bursts.some(b => b[0] === 'brick') && sounds.includes('brick'));
  assert.ok(G.brothers.cam.shake > 0.4);
  const w = S.holes[0].w;
  S.cool = new WeakMap();
  S.hit(car, 5, 0.4, 20, -1, 0, 18, 10);
  assert.equal(S.holes.length, 1);
  assert.ok(S.holes[0].w > w);
});

test('v0.98: the audio engine wakes a sleeping context, and one failing part of the mix does not stop the rest', () => {
  const src = readFileSync(new URL('../../../src/audio.js', import.meta.url), 'utf8');
  assert.match(src, /wake\(now = false\)/);
  assert.match(src, /A\.resume\(\)\.then/);
  assert.match(src, /'touchend'/);
  assert.match(src, /this\.ctx\.state !== 'running'\) return;/);
  for (const part of ['mix', 'ambience', 'traffic', 'car', 'horn', 'steps', 'places']) assert.match(src, new RegExp(`this\\.guard\\('${part}'`));
  // (an engine bank that failed to load is tried again)
  assert.match(src, /delete this\.engines\[kind\]/);
});
