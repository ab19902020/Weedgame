// (v1.5.5) paint for the aircraft and the boats, the yacht you can take out, and what a crashing aircraft does to a building
import test from 'node:test';
import assert from 'node:assert/strict';
import { CRAFT_PAINTS, BODY, PAINT_PRICE, CRAFT_NAMES, paintName } from '../../../src/craftPaint.js';
import { CUSTOM_PAINTS, METAL_PAINTS } from '../../../src/carCustom.js';
import { HULLS, YACHT_HULL, YACHT_AT, MOORINGS, LEONIDA, BOAT } from '../../../src/boat.js';
import { YACHT } from '../../../src/yachts.js';
import { footprint, flattens, BIG_AREA } from '../../../src/wreckage.js';

test('every car colour is a craft colour, metals included', () => {
  for (const p of [...CUSTOM_PAINTS, ...METAL_PAINTS]) assert.ok(CRAFT_PAINTS.some(c => c.hex === p.hex && c.name === p.name), p.name);
  assert.equal(paintName(null), 'Factory finish');
  assert.equal(paintName(CUSTOM_PAINTS[0].hex), CUSTOM_PAINTS[0].name);
});

test('each painted craft has a name and a price; each Meshy model its body colour', () => {
  for (const k of ['lightplane', 'heli', 'jet', 'speedboat', 'leonida', 'yacht']) assert.ok(CRAFT_NAMES[k] && PAINT_PRICE[k] > 0, k);
  for (const k of ['lightplane', 'heli', 'jet', 'leonida', 'yacht']) {
    const B = BODY[k]; assert.ok(B && B.ref.length === 3 && B.tol > 0 && B.lo < 1 && B.hi > 1, k);
  }
  assert.equal(BOAT.kind, 'speedboat'); assert.equal(LEONIDA.kind, 'leonida'); assert.equal(YACHT_HULL.kind, 'yacht');
});

test('the Azure Odyssey is a third hull: the anchored yacht\'s model, moored off the resort beaches, slower to turn', () => {
  assert.equal(HULLS.yacht, YACHT_HULL);
  assert.equal(YACHT_HULL.file, YACHT.file); assert.equal(YACHT_HULL.keel, YACHT.keel);
  assert.ok(YACHT_HULL.bow - YACHT_HULL.stern >= YACHT.len - 0.01);
  for (const id of YACHT_AT) assert.ok(MOORINGS.includes(id), id);
  const vmax = D => Math.sqrt(D.thrust / D.drag);
  assert.ok(vmax(YACHT_HULL) < vmax(BOAT) && vmax(YACHT_HULL) * 1.944 > 25, 'a 30-odd knot motor yacht');
  assert.ok(YACHT_HULL.turn < 1 && YACHT_HULL.draft > LEONIDA.draft && YACHT_HULL.helm.y > 2, 'turns wide, draws more, helm up on the flybridge');
});

test('a crash flattens a house but holes a block of flats', () => {
  // a 10 x 8 m house, turned 30 degrees; and a 40 x 20 m block
  const ring = (cx, cz, L, W, a) => { const c = Math.cos(a), s = Math.sin(a), P = [];
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(cx + c * u * L / 2 - s * v * W / 2, cz + s * u * L / 2 + c * v * W / 2);
    return new Float32Array(P); };
  const h = footprint(ring(100, 50, 10, 8, Math.PI / 6), 0, 4);
  assert.ok(Math.abs(h.area - 80) < 0.5 && Math.abs(h.cx - 100) < 0.01 && Math.abs(h.cz - 50) < 0.01);
  assert.ok(Math.abs(h.hx - 5) < 0.01 && Math.abs(h.hz - 4) < 0.01 && Math.abs(Math.atan2(h.az, h.ax) - Math.PI / 6) < 0.01);
  assert.ok(flattens(h, 8, 0), 'a two-storey house comes down');
  const b = footprint(ring(0, 0, 40, 20, 0), 0, 4);
  assert.ok(b.area > BIG_AREA && !flattens(b, 24, 0), 'a block of flats takes a hole');
  assert.ok(!flattens(h, 30, 0), 'a narrow tower takes a hole too');
});
