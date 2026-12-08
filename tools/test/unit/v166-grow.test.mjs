// (v1.6.6) The cannabis grows (src/growSites.js, interiorPlan.js growRoom): thirty houses of every kind spread over
// the districts, the same ones every game, not the brothers' home; every bedroom on the top floor full of plants,
// inside the room, clear of the doorway and of a way in; foil on the windows; the plants within reach of a path.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { makePlan } from '../../../src/interiorPlan.js';
import { markGrowSites, plantSpots, GROW_COUNT, GROW_QUOTA } from '../../../src/growSites.js';
const raw = () => JSON.parse(fs.readFileSync(new URL('../../../www/world/interiors.json', import.meta.url))).sites;

test('thirty grow houses: every kind of house, many districts, the same every time, not home', () => {
  const a = raw(), ids = markGrowSites(a);
  assert.equal(ids.length, GROW_COUNT);
  assert.deepEqual(markGrowSites(raw()), ids, 'the same thirty every game');
  const grow = a.filter(s => s.grow);
  assert.equal(grow.length, GROW_COUNT);
  const kinds = {}; for (const s of grow) kinds[s.kind] = (kinds[s.kind] || 0) + 1;
  for (const k of Object.keys(GROW_QUOTA)) assert.ok(kinds[k] >= 1, 'some ' + k);
  assert.ok(new Set(grow.map(s => s.district)).size >= 24, 'spread over the county: ' + new Set(grow.map(s => s.district)).size);
  assert.ok(!grow.some(s => s.brothersHome || (s.id === 2 && s.district === 'Woodley') || s.kind === 'trap' || s.kind === 'nice'));
});

test('every bedroom on the grow floor is full of plants, none in a doorway, windows foiled', () => {
  const a = raw(); markGrowSites(a);
  let total = 0;
  for (const s of a.filter(q => q.grow)) {
    const P = makePlan(s), top = s.kind === 'bungalow' ? P.levels[0] : P.levels[P.levels.length - 1];
    const beds = top.rooms.filter(r => /^bed/.test(r.name));
    assert.ok(beds.length >= 2, `${s.id} has bedrooms`);
    const pots = P.items.filter(i => i.type === 'weedpot');
    assert.ok(pots.length >= 10, `${s.id} ${s.kind}: ${pots.length} plants`);
    total += pots.length;
    for (const r of beds) {
      assert.ok(r.grow && r.cover === 'foil', `${s.id} ${r.name} dressed`);
      const inRoom = pots.filter(i => i.lv === top.i && i.x > r.x0 && i.x < r.x1 && i.y > r.y0 && i.y < r.y1);
      assert.ok(inRoom.length >= 2, `${s.id} ${r.name}: ${inRoom.length} plants`);
      // no beds or wardrobes left in there
      assert.ok(!P.items.some(i => i.lv === top.i && /^(bed1|bed2|mattress|wardrobe)$/.test(i.type) && i.x > r.x0 && i.x < r.x1 && i.y > r.y0 && i.y < r.y1), `${s.id} ${r.name} cleared`);
      for (const i of inRoom) assert.ok(i.x - r.x0 > 0.3 && r.x1 - i.x > 0.3 && i.y - r.y0 > 0.3 && r.y1 - i.y > 0.3, 'off the walls');
    }
    // and the ground floor is still a house
    if (s.kind !== 'bungalow') assert.ok(!pots.some(i => i.lv === 0), 'nothing downstairs');
  }
  assert.ok(total > 30 * 14, 'plenty to cut: ' + total);
});

test('plant spots keep the doorway and a path in clear', () => {
  const r = { x0: 0, y0: 0, x1: 3.4, y1: 3.2 };
  const door = [1.2, 0];   // in the y0 wall
  const sp = plantSpots(r, door);
  assert.ok(sp.length >= 8);
  for (const [x, y] of sp) { assert.ok(Math.hypot(x - door[0], y - door[1]) >= 1.05); assert.ok(Math.abs(x - door[0]) >= 0.5, 'the path in'); }
  const side = plantSpots(r, [3.4, 1.5]);   // in the x1 wall: the path runs along x
  for (const [x, y] of side) assert.ok(Math.abs(y - 1.5) >= 0.5);
});
