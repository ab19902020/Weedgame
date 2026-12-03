import test from 'node:test';
import assert from 'node:assert/strict';
import { isChallenger, aheadPoint, SPORTY } from '../../../src/streetRace.js';

test('v0.97: a sports car close by going your way is a challenger; others are not', () => {
  assert.ok(SPORTY.length > 0);
  const car = { x: 0, z: 0, heading: 0 }, m = SPORTY[0];
  const ok = { kind: 'traffic', model: m, x: 15, z: 3, heading: 0.1, v: 20 };
  assert.ok(isChallenger(ok, car));
  assert.ok(!isChallenger({ ...ok, heading: Math.PI }, car));          // oncoming
  assert.ok(!isChallenger({ ...ok, x: 80 }, car));                      // too far
  assert.ok(!isChallenger({ ...ok, kind: 'police' }, car));
  assert.ok(!isChallenger({ ...ok, parked: true }, car));
  assert.ok(!isChallenger({ ...ok, model: 'hatchback', sporty: false }, car) || SPORTY.includes('hatchback'));
  assert.ok(isChallenger({ ...ok, model: 'whatever', sporty: true }, car));
  const [x, z] = aheadPoint({ x: 10, z: 5, heading: Math.PI / 2 }, 100);
  assert.ok(Math.abs(x - 10) < 1e-9 && Math.abs(z - 105) < 1e-9);
});
