// (v1.7.8) Breaking in (src/breakInData.js, interiorPlan.js backDoor): which houses lock, the back doors, who's in a
// grow house (nobody one time in four), what a search turns up, what dying costs, the bank's sixty seconds.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { makePlan } from '../../../src/interiorPlan.js';
import { markGrowSites } from '../../../src/growSites.js';
import { breakable, growCrew, GROW_EMPTY, residentsHome, kicksFor, searchFind, LOOT, SEARCH_SPOT, deathLoss, POLICE_SECS, mulberry } from '../../../src/breakInData.js';
const raw = () => JSON.parse(fs.readFileSync(new URL('../../../www/world/interiors.json', import.meta.url))).sites;

test('every house locks (grows included), not home, not shops or banks', () => {
  const a = raw(); markGrowSites(a);
  const homes = a.filter(s => ['terrace', 'semi', 'detached', 'bungalow', 'cottage'].includes(s.kind));
  for (const s of homes) { s.brothersHome = s.id === 2 && s.district === 'Woodley'; assert.equal(breakable(s), !s.brothersHome, `${s.id} ${s.kind}`); }
  for (const s of a.filter(q => q.grow)) assert.ok(breakable(s));
  for (const s of a.filter(q => ['shop', 'bank', 'pub', 'food', 'trap', 'nice'].includes(q.kind))) assert.ok(!breakable(s), s.kind);
  assert.ok(homes.length > 150);
});

test('back doors: in the back wall, clear of windows and corners, and the furniture keeps clear', () => {
  const a = raw(); markGrowSites(a);
  let n = 0, homes = 0;
  for (const s of a.filter(q => breakable(q) && !(q.id === 2 && q.district === 'Woodley'))) {
    homes++;
    const P = makePlan(s); if (!P.back) continue; n++;
    const g = P.levels[0], w = g.walls.find(q => q.outer === 'y1' && q.open.some(o => o.kind === 'back'));
    assert.ok(w, `${s.id}: the opening is in the back wall`);
    const o = w.open.find(q => q.kind === 'back');
    assert.ok(o.a > w.a + (w.rooms[0].name === 'corridor' ? 0.04 : 0.25) && o.b < w.b - (w.rooms[0].name === 'corridor' ? 0.04 : 0.25), `${s.id}: clear of the corners`);
    for (const q of w.open) if (q !== o) assert.ok(o.b < q.a || o.a > q.b, `${s.id}: clear of the windows`);
    assert.ok(Math.abs(P.back.y - (P.D - 0.75)) < 1e-6 && P.back.x > 0 && P.back.x < P.W);
    // nothing solid in the way in: a free step inside the door
    const [cx, cy] = P.collide(P.back.x, P.back.y, 0.25, 0.1);
    assert.ok(Math.hypot(cx - P.back.x, cy - P.back.y) < 0.35, `${s.id}: room to stand inside the back door`);
    for (const it of P.items) if (it.lv === 0 && it.solid !== false && it.h > 0.3) {
      const c = Math.cos(it.rot || 0), sn = Math.sin(it.rot || 0), dx = P.back.x - it.x, dy = (P.D - 0.3) - it.y, u = dx * c + dy * sn, v = -dx * sn + dy * c;
      assert.ok(Math.abs(u) > (it.w || 0) / 2 + 0.05 || Math.abs(v) > (it.d || 0) / 2 + 0.05, `${s.id}: ${it.type} blocks the back door`);
    }
  }
  assert.ok(n > homes * 0.6, `most houses have a back door: ${n} of ${homes}`);
});

test('a grow house: nobody in one time in four, otherwise a crew that fights', () => {
  let empty = 0, pistols = 0, crews = 0; const N = 4000;
  for (let i = 0; i < N; i++) {
    const c = growCrew(i * 7 + 3, i % 5);
    if (!c.length) { empty++; continue; }
    crews++; assert.ok(c.length >= 1 && c.length <= 3); assert.equal(c[0].role, 'grower');
    pistols += c.some(m => m.weapon === 'pistol');
  }
  assert.ok(Math.abs(empty / N - GROW_EMPTY) < 0.03, `empty ${(empty / N).toFixed(3)}`);
  assert.ok(pistols > 0 && pistols < crews * 0.3, 'now and then a pistol');
  assert.deepEqual(growCrew(41, 2), growCrew(41, 2), 'the same house, the same visit, the same crew');
});

test('ordinary houses: the family in about a third of the time, more at night', () => {
  let day = 0, night = 0; const N = 3000;
  for (let i = 0; i < N; i++) { day += residentsHome(i, 0, 14) > 0; night += residentsHome(i, 0, 2) > 0; }
  assert.ok(day / N > 0.22 && day / N < 0.38, `day ${day / N}`);
  assert.ok(night > day * 1.5, 'more at night');
});

test('kicks: one to three, tougher doors take more', () => {
  const r = mulberry(5); let t = 0, d = 0;
  for (let i = 0; i < 2000; i++) { const a = kicksFor({ kind: 'terrace' }, false, r), b = kicksFor({ kind: 'detached' }, false, r); assert.ok(a >= 1 && a <= 3 && b >= 1 && b <= 3); t += a; d += b; }
  assert.ok(d > t);
});

test('searching: things where they belong, often nothing, cash goes in your pocket', () => {
  const r = mulberry(9); let none = 0, cash = 0, goods = 0;
  for (const w of new Set(Object.values(SEARCH_SPOT))) for (let i = 0; i < 400; i++) {
    const f = searchFind(w, r);
    if (!f.length) none++;
    for (const x of f) { assert.ok(LOOT[x.key].where.includes(w), `${x.key} in ${w}`); assert.ok(x.value > 0 && x.value % 5 === 0); x.cash ? cash++ : goods++; }
  }
  assert.ok(none > 0 && cash > 0 && goods > cash, `none ${none} cash ${cash} goods ${goods}`);
});

test('dying costs half the cash on you, to the penny', () => {
  assert.deepEqual(deathLoss(10000), { lost: 5000, left: 5000 });
  assert.deepEqual(deathLoss(0), { lost: 0, left: 0 });
  const r = deathLoss(123.45); assert.ok(Math.abs(r.lost + r.left - 123.45) < 1e-9);
  assert.equal(POLICE_SECS, 60);
});
