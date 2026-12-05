// v1.3.8: the tracksuit man's climb, jump down and flip (source-assets) on Cal's rig and the officers', and the path
// moves that carry him up on to a low roof and down off a ledge
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PATHS, pathHeight, startFor, at } from '../../../src/parkour.js';

const root = new URL('../../../', import.meta.url);
const clips = f => { const b = readFileSync(new URL(f, root)), n = b.readUInt32LE(12); return JSON.parse(b.subarray(20, 20 + n).toString()).animations.map(a => a.name); };

test('Cal and the officers have the climb up and the jump down; Cal the front flip', () => {
  const c = clips('www/characters/cal.glb'), o = clips('www/characters/chase_rig.glb');
  for (const n of ['climb_up', 'jump_down', 'flip_front', 'wall_run', 'drop_wall', 'climb_down', 'ladder_on', 'hurdle', 'hurdle_quick']) assert.ok(c.includes(n), n);
  for (const n of ['climb_up', 'jump_down', 'hurdle_quick', 'drop_wall', 'climb_down', 'ladder_on']) assert.ok(o.includes(n), n);
  const R = readFileSync(new URL('src/riggedPeople.js', root), 'utf8');
  assert.match(R, /'climb_up', 'jump_down', 'flip_front'/);
});

test('a climb up ends on the roof whatever its height, and starts on the ground', () => {
  const P = PATHS.climb_up, u0 = 0.25;
  for (const top of [1.4, 2.0, 2.6]) {
    assert.ok(Math.abs(pathHeight(P, u0, u0, 10, 10 + top) - 10) < 1e-9);
    assert.ok(Math.abs(pathHeight(P, u0, 1, 10, 10 + top) - (10 + top)) < 1e-9);
  }
  // (up through the middle of it, not before he leaves the ground)
  assert.ok(pathHeight(P, u0, 0.3, 0, 2) < 0.2);
  assert.ok(pathHeight(P, u0, 0.6, 0, 2) > 0.8);
});

test('a jump down lands on the ground below, the crouch in the clip and the drop made up in the air', () => {
  const P = PATHS.jump_down, u0 = 0.36;
  assert.ok(Math.abs(pathHeight(P, u0, 1, 5, 2.5) - 2.5) < 1e-9);
  assert.ok(Math.abs(pathHeight(P, u0, 1, 5, 4.2) - 4.2) < 1e-9);
  // (the officers' rig, shorter: the same ends)
  assert.ok(Math.abs(pathHeight(P, u0, 1, 5, 2.5, 0.82) - 2.5) < 1e-9);
  // landed by the end of its air: no lower than the crouch below the ground
  assert.ok(pathHeight(P, u0, 0.63, 5, 2.5) > 2.5 - 0.6);
});

test('a climb up starts where it brings him to the wall', () => {
  const P = PATHS.climb_up, u = startFor(P, 1.2, 0, 0.32);
  assert.ok(at(P.f, u) >= 1.2 && at(P.f, u - 0.01) < 1.2);
  assert.equal(startFor(P, 99, 0, 0.32), 0.32);
});

test('the looping wall climb down is not played once and held', () => {
  const R = readFileSync(new URL('src/riggedPeople.js', root), 'utf8');
  const chase = R.match(/const CHASE = \[([^\]]*)\]/)[1];
  assert.ok(!chase.includes('climb_down'));
});

test('the hurdles run at a running pace, and the ladder mount ends up on the rungs', () => {
  const pace = P => at(P.f, 1) / P.dur;
  assert.ok(pace(PATHS.hurdle_quick) > 3.4 && pace(PATHS.hurdle) > 2.5);
  assert.ok(at(PATHS.ladder_on.y, 1) > 0.6);
});

test('the Meshy clips the owner made are not bought again', () => {
  const J = JSON.parse(readFileSync(new URL('tools/meshy/jobs/02-chase-anims.json', root)));
  const s = J.jobs.filter(j => j.supplied).map(j => j.action_id).sort();
  assert.deepEqual(s, [436, 445, 471, 493, 497]);
  for (const j of J.jobs) if (j.supplied) assert.ok(!j.approved);
  assert.match(readFileSync(new URL('tools/meshy/meshy_jobs.py', root), 'utf8'), /j\.get\('supplied'\)/);
});
