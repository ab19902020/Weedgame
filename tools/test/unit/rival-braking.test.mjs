// Rivals brake like racers (src/racing.js racingDriver; v0.67 "early and gently", v1.7.5 late and hard: they were
// braking a long way before bends you could take flat out). Round the real race lines through the game's car
// physics: no more than one stab (off to over half in a quarter second) a race, no more than an eighth of the time
// over 0.6 g, and nothing past 3 g (a crash, not braking: the hairpins' handbrake turns run to 2-2.7 g).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
test('rivals brake late and hard, but cleanly, on every race', () => {
  const out = execFileSync(process.execPath, ['--no-warnings', new URL('../../racing/rivalBraking.mjs', import.meta.url).pathname], { encoding: 'utf8' });
  for (const line of out.trim().split('\n').filter(l => !l.startsWith('TOTAL'))) {
    const [id, , time, peakG, hardS, stabs] = line.split('\t');
    assert.ok(+stabs <= 1, `${id}: ${stabs} brake stabs`);
    assert.ok(+peakG < 3, `${id}: peak ${peakG} g`);
    assert.ok(+hardS < +time * 0.125, `${id}: ${hardS} s of ${time} s over 0.6 g`);
  }
});
