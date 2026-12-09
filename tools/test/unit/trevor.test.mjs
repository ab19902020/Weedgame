import test from 'node:test';
import assert from 'node:assert/strict';
import { JOBS } from '../../../src/trevor.js';
import { COASTAL_YARDS } from '../../../src/island.js';

test('Trevor has twenty container jobs, every port used, harder and better paid as they go', () => {
  assert.equal(JOBS.length, 20);
  const yards = new Set(JOBS.map(j => j.yard));
  assert.equal(yards.size, COASTAL_YARDS.length, 'every port gets jobs');
  for (const j of JOBS) assert.ok(j.yard >= 0 && j.yard < COASTAL_YARDS.length && j.guards >= 3 && j.dogs >= 0 && j.what);
  for (let i = 1; i < JOBS.length; i++) {
    assert.ok(JOBS[i].pay > JOBS[i - 1].pay, `job ${i + 1} pays more than the one before`);
    assert.ok(JOBS[i].guards >= JOBS[i - 1].guards - 1 && JOBS[i].acc >= JOBS[i - 1].acc);
  }
  assert.equal(JOBS.slice(0, 3).every(j => j.dogs === 0), true, 'no dogs on the first jobs');
  assert.ok(JOBS[19].dogs >= 3 && JOBS[19].guards >= 8, 'the last is the hardest');
});
