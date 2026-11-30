// Rivals brake early and gently (src/racing.js racingDriver, v0.67): round the real race lines through the game's
// car physics, no brake stabs (off to over half in a quarter second), peak braking under 1.2 g, and well under 10%
// of the time braking harder than 0.6 g.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
test('rivals brake early and gently on every race', () => {
  const out = execFileSync(process.execPath, ['--no-warnings', new URL('../../racing/rivalBraking.mjs', import.meta.url).pathname], { encoding: 'utf8' });
  for (const line of out.trim().split('\n').filter(l => !l.startsWith('TOTAL'))) {
    const [id, , time, peakG, hardS, stabs] = line.split('\t');
    assert.equal(+stabs, 0, `${id}: ${stabs} brake stabs`);
    assert.ok(+peakG < 1.2, `${id}: peak ${peakG} g`);
    assert.ok(+hardS < +time * 0.1, `${id}: ${hardS} s of ${time} s over 0.6 g`);
  }
});
