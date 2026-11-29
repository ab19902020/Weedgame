// Crashing in a race: things give way more easily and cost less speed; open-world damage still bites.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPEC, breaks, carLoss } from '../../../src/breakSpec.js';

const prop = kind => ({ kind, S: SPEC[kind] });

test('street furniture gives way more easily than it did (a lamp post at 3 m/s, a telegraph pole at 7)', () => {
  assert.ok(breaks(prop(20), {}, 3.1, 0) && !breaks(prop(20), {}, 2.8, 0));
  assert.ok(breaks(prop(1), {}, 7.2, 0) && !breaks(prop(1), {}, 6.5, 0));
  assert.ok(!breaks(prop(23), {}, 60, 0, true), 'a mature tree still stops you, race or not');
});

test('in a race a prop breaks at seven-tenths of the speed and costs half the speed going through', () => {
  const lamp = prop(20);
  assert.ok(!breaks(lamp, {}, 2.5, 0) && breaks(lamp, {}, 2.5, 0, true));
  for (const k of [1, 5, 9, 20, 21]) {
    const open = carLoss(prop(k), {}, 30, 0), race = carLoss(prop(k), {}, 30, 0, true);
    assert.ok(Math.abs(race - open / 2) < 1e-9, `kind ${k}: ${open.toFixed(2)} -> ${race.toFixed(2)}`);
    assert.ok(open < 10, `kind ${k} costs ${open.toFixed(1)} m/s at 30 m/s (was up to 15.5)`);
  }
});
