// (v1.7.22) royale.js, Drop Zone: the squads, the ring's stages, and what's in the crates
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeTeams, planRing, crateLoot, LOOT, MODES } from '../../../src/royale.js';

test('v1.7.22: fifty in solo, duo and squad, your squad first', () => {
  for (const [k, M] of Object.entries(MODES)) {
    const T = makeTeams(M.size);
    assert.equal(T.reduce((a, t) => a + t.size, 0), 50, k);
    assert.equal(T[0].size, M.size, k);
    assert.equal(T.length, Math.ceil(50 / M.size), k);
  }
});

test('v1.7.22: each ring sits inside the one before and they close to nothing', () => {
  for (let s = 1; s < 30; s++) {
    let seed = s; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const P = planRing(100, -200, r);
    for (const p of P) {
      assert.ok(p.to.r <= p.from.r);
      assert.ok(Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z) + p.to.r <= p.from.r + 1e-6, 'next ring inside the last');
    }
    assert.equal(P.at(-1).to.r, 0);
  }
});

test('v1.7.22: the ring ends somewhere different from match to match', () => {
  const ends = new Set();
  for (let i = 0; i < 12; i++) { const P = planRing(0, 0); ends.add(Math.round(P.at(-1).to.x / 25) + ',' + Math.round(P.at(-1).to.z / 25)); }
  assert.ok(ends.size >= 8, 'final rings spread about: ' + ends.size);
});

test('v1.7.22: a crate holds a weapon (the same one every time for that house), sometimes kit as well', () => {
  const keys = new Set(LOOT.map(l => l.k)), seen = new Set();
  for (let id = 1; id < 400; id++) {
    const a = crateLoot(id), b = crateLoot(id);
    assert.deepEqual(a, b);
    assert.ok(keys.has(a[0].k)); seen.add(a[0].k);
    assert.ok(a.length === 1 || ['medkit', 'vest'].includes(a[1].k));
    assert.ok(!['pistol', 'knife'].includes(a[0].k), 'never the start kit');
  }
  assert.ok(seen.has('rpg') && seen.has('heavy'), 'rare and common both turn up');
});
