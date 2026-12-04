import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// (the v0.98 building smashes were replaced by v1.2's buildingDamage.js, which has its own tests)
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
