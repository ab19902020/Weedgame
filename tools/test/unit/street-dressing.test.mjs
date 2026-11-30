// v0.69.2 town-centre dressing (src/streetDressing.js, built in src/tileWorker.js) and the new game's start
// (src/spawn.js): islands of planters, benches, street trees and stands down the middle of the precinct paving, clear
// of shop fronts, roads and the spawn; a capped number of bollards, pillar boxes and telephone boxes; nothing outside
// the four town centres; and the spawn itself in open paving, well away from any building.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decode, inflate } from '../../../src/data.js';
import { planDressing, distanceTo, coreLevel, TOWN_CORES, SPAWN_CLEAR } from '../../../src/streetDressing.js';
import { START } from '../../../src/spawn.js';

async function tile(ix, iz) {
  const raw = fs.readFileSync(new URL(`../../../www/world/tiles/${ix}_${iz}.bin`, import.meta.url));
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  let c; try { c = decode(ab); } catch { c = decode(await inflate(ab)); }
  return c.arrays.lc;
}
const ISLANDS = new Set(['planterBenches', 'treeSeat', 'treeStands', 'green', 'planterBin']);

test('the new game starts in open precinct paving, 6 m and more from any building', async () => {
  const ix = Math.floor(START.x / 256), iz = Math.floor(START.z / 256), lc = await tile(ix, iz);
  const dB = distanceTo(lc, new Set([3])), k = Math.floor((START.z - iz * 256) / 2) * 128 + Math.floor((START.x - ix * 256) / 2);
  assert.equal(lc[k], 12, 'on the precinct paving');
  assert.ok(dB[k] >= 6, `${dB[k]} m from the nearest building`);
  assert.ok(coreLevel(START.x, START.z) > 0, 'Woodley precinct is a dressed town centre');
});

test('Woodley precinct is dressed, every island clear of the shop fronts, the roads and the spawn', async () => {
  let n = 0, kinds = new Set();
  for (const [ix, iz] of [[-12, -9], [-12, -8], [-11, -9]]) {
    const lc = await tile(ix, iz), dB = distanceTo(lc, new Set([3])), dR = distanceTo(lc, new Set([1, 9, 4]));
    for (const it of planDressing(lc, ix * 256, iz * 256)) {
      const k = Math.floor(it.z / 2) * 128 + Math.floor(it.x / 2);
      assert.notEqual(lc[k], 3, `${it.kind} inside a building`);
      if (ISLANDS.has(it.kind)) { n++; kinds.add(it.kind); assert.ok(dB[k] >= 6.5 && dR[k] >= 5, `${it.kind} at ${it.x.toFixed(1)},${it.z.toFixed(1)}: ${dB[k]} m from a building, ${dR[k]} m from a road`); }
      for (const s of SPAWN_CLEAR) assert.ok(Math.hypot(it.x + ix * 256 - s.x, it.z + iz * 256 - s.z) > s.r, `${it.kind} on the spawn`);
    }
  }
  assert.ok(n >= 6 && kinds.size >= 3, `${n} islands of ${[...kinds]}`);
});

test('only town centres are dressed, and the edge furniture is capped per tile', async () => {
  assert.equal(planDressing(new Uint8Array(128 * 128).fill(12), 20 * 256, 20 * 256).length, 0, 'open country');
  const c = TOWN_CORES[0], ix = Math.floor(c.x / 256), iz = Math.floor(c.z / 256);
  const items = planDressing(await tile(ix, iz), ix * 256, iz * 256), count = k => items.filter(i => i.kind === k).length;
  assert.ok(count('bollard') <= 12 && count('pillarBox') <= 1 && count('phoneBox') <= 1);
});
